const { onRequest } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');
const { geohashForLocation, distanceBetween } = require('geofire-common');

admin.initializeApp();
const db = admin.firestore();

const ANALYTICS_URL = process.env.ANALYTICS_API_URL || 'http://127.0.0.1:8000';
const DEVICE_SHARED_SECRET = process.env.DEVICE_SHARED_SECRET || 'demo-device-token';

/**
 * HTTPS endpoint called by ESP32 nodes (or firmware/tools/fake_node.py).
 * Validates per-device token, computes geohash, stores reading in Firestore.
 */
exports.ingestReading = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const token = req.get('X-Device-Token');
  if (!token) {
    res.status(401).json({ error: 'Missing X-Device-Token' });
    return;
  }

  const { farmId, pondId, timestamp, temperature, ph, tds, salinity, turbidity, dissolvedOxygen, simulated } =
    req.body || {};

  if (!farmId || !pondId || typeof temperature !== 'number' || typeof ph !== 'number') {
    res.status(400).json({ error: 'Invalid telemetry payload' });
    return;
  }

  // Validate token against devices/{farmId} or local emulator dev secret
  const deviceDoc = await db.collection('devices').doc(farmId).get();
  const validToken = deviceDoc.exists ? deviceDoc.data().token : DEVICE_SHARED_SECRET;
  if (token !== validToken) {
    res.status(403).json({ error: 'Invalid device token' });
    return;
  }

  const reading = {
    farmId,
    pondId,
    timestamp: timestamp || new Date().toISOString(),
    temperature,
    ph,
    tds: tds ?? 1200,
    salinity: salinity ?? 18.0,
    turbidity: turbidity ?? null,
    dissolvedOxygen: dissolvedOxygen ?? null,
    simulated: Boolean(simulated),
    ingestedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  const ref = await db.collection('farms').doc(farmId).collection('readings').add(reading);
  await db.collection('farms').doc(farmId).set(
    {
      latestReading: reading,
      lastReadingAt: reading.timestamp,
    },
    { merge: true }
  );

  res.status(201).json({ ok: true, id: ref.id });
});

/**
 * Triggered when a farmer submits a report.
 * Calls Python ST-DBSCAN /detect endpoint, writes detected clusters to Firestore,
 * and dispatches FCM alerts to nearby farmers within 10 km.
 */
exports.onReportCreated = onDocumentCreated('reports/{reportId}', async (event) => {
  const snap = event.data;
  if (!snap) return;

  const since = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
  const recentReportsSnap = await db.collection('reports').where('timestamp', '>=', since).get();
  const farmsSnap = await db.collection('farms').get();

  const farmCoords = {};
  const farmBaselines = {};
  const farmTokens = [];
  farmsSnap.forEach((doc) => {
    const d = doc.data();
    if (d.location) {
      farmCoords[doc.id] = [d.location.latitude, d.location.longitude];
    }
    farmBaselines[doc.id] = d.reportingRate || 0.85;
    if (d.fcmToken && d.location) {
      farmTokens.push({ farmId: doc.id, token: d.fcmToken, loc: [d.location.latitude, d.location.longitude] });
    }
  });

  const events = [];
  recentReportsSnap.forEach((doc) => {
    const r = doc.data();
    const coords = r.location ? [r.location.latitude, r.location.longitude] : farmCoords[r.farmId];
    if (!coords) return;
    events.push({
      event_id: doc.id,
      farm_id: r.farmId,
      lat: coords[0],
      lng: coords[1],
      event_time: r.timestamp,
      mortality_up: r.mortality === 'many' || r.mortality === 'few',
      feeding_drop: r.feeding === 'much_less' || r.feeding === 'slightly_less',
      ph_drift: false,
      temp_anomaly: false,
      severity_score: r.mortality === 'many' ? 0.9 : 0.65,
    });
  });

  const resp = await fetch(`${ANALYTICS_URL}/detect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ events, farm_baselines: farmBaselines }),
  });

  if (!resp.ok) return;
  const result = await resp.json();

  for (const cluster of result.clusters || []) {
    const geohash = geohashForLocation([cluster.center.lat, cluster.center.lng]);
    await db.collection('clusters').doc(cluster.id).set({
      ...cluster,
      geohash,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await db.collection('alerts').doc(cluster.id).set({
      ...cluster,
      geohash,
      createdAt: new Date().toISOString(),
    });

    // Notify nearby farmers within 10 km via FCM
    const nearbyTokens = farmTokens
      .filter((ft) => distanceBetween(ft.loc, [cluster.center.lat, cluster.center.lng]) <= 10)
      .map((ft) => ft.token);

    if (nearbyTokens.length > 0) {
      await admin.messaging().sendEachForMulticast({
        tokens: nearbyTokens,
        notification: {
          title: 'AquaSentry Nearby Farm Alert',
          body: cluster.recommendedActionEn,
        },
        data: { clusterId: cluster.id },
      });
    }
  }
});
