const { createHash } = require('node:crypto');
const { onRequest } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');
const { distanceBetween, geohashForLocation } = require('geofire-common');
const {
  casesToCsv,
  hasRole,
  validId,
  validateReading,
  validateReport,
  validateWorkflowAction,
} = require('./workflow');

admin.initializeApp();
const db = admin.firestore();
const ANALYTICS_URL = process.env.ANALYTICS_API_URL || 'http://127.0.0.1:8000';
const RATE_WINDOW_MS = 60 * 1000;

async function authenticate(req) {
  const authorization = req.get('Authorization') || '';
  const token = authorization.match(/^Bearer (.+)$/i);
  if (!token) return null;
  try {
    return await admin.auth().verifyIdToken(token[1]);
  } catch {
    return null;
  }
}

async function allowRate(key, maximum) {
  const documentId = createHash('sha256').update(key).digest('hex');
  const ref = db.collection('rateLimits').doc(documentId);
  const now = Date.now();
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const current = snapshot.exists ? snapshot.data() : null;
    const active = current && now - current.windowStartedAt < RATE_WINDOW_MS;
    const count = active ? current.count + 1 : 1;
    if (count > maximum) return false;
    transaction.set(ref, { windowStartedAt: active ? current.windowStartedAt : now, count });
    return true;
  });
}

async function recordAudit(actor, action, resourceId) {
  await db.collection('auditLogs').add({
    actorUid: actor.uid,
    role: actor.role,
    action,
    resourceId: resourceId || null,
    occurredAt: FieldValue.serverTimestamp(),
  });
}

function respondError(res, status, message) {
  res.status(status).json({ error: message });
}

/**
 * ESP32 telemetry ingress. Device credentials are provisioned in devices/{farmId};
 * no shared fallback token is accepted by the deployed endpoint.
 */
exports.ingestReading = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') return respondError(res, 405, 'Method not allowed');

  try {
    const reading = req.body || {};
    if (Buffer.byteLength(JSON.stringify(reading)) > 8192) {
      return respondError(res, 413, 'Telemetry payload is too large');
    }
    if (!validateReading(reading)) return respondError(res, 400, 'Invalid telemetry payload');
    const token = req.get('X-Device-Token');
    if (!token) return respondError(res, 401, 'Missing device token');
    const deviceDoc = await db.collection('devices').doc(reading.farmId).get();
    const device = deviceDoc.exists ? deviceDoc.data() : null;
    if (!device || !device.token || token !== device.token || device.pondId !== reading.pondId) {
      return respondError(res, 403, 'Invalid device credentials');
    }
    if (!(await allowRate(`device:${reading.farmId}`, 5))) {
      return respondError(res, 429, 'Telemetry rate limit exceeded');
    }

    const stored = {
      farmId: reading.farmId,
      pondId: reading.pondId,
      timestamp: reading.timestamp || new Date().toISOString(),
      temperature: reading.temperature,
      ph: reading.ph,
      tds: reading.tds,
      salinity: Number.isFinite(reading.salinity) ? reading.salinity : null,
      turbidity: Number.isFinite(reading.turbidity) ? reading.turbidity : null,
      dissolvedOxygen: Number.isFinite(reading.dissolvedOxygen) ? reading.dissolvedOxygen : null,
      simulated: reading.simulated === true,
      ingestedAt: FieldValue.serverTimestamp(),
    };

    const ref = await db.collection('farms').doc(reading.farmId).collection('readings').add(stored);
    await db.collection('farms').doc(reading.farmId).set(
      { latestReading: stored, lastReadingAt: stored.timestamp },
      { merge: true }
    );
    return res.status(201).json({ ok: true, id: ref.id });
  } catch (error) {
    console.error('Telemetry ingest failed', { code: error.code || 'unknown' });
    return respondError(res, 500, 'Telemetry could not be stored');
  }
});

/**
 * Investigator API: case management, Telugu advisories, CSV export and audit review.
 * Every route requires a verified Firebase ID token and a server-verified custom role claim.
 */
exports.officerWorkflow = onRequest({ cors: true }, async (req, res) => {
  try {
    const actor = await authenticate(req);
    if (!actor) return respondError(res, 401, 'Authentication required');
    const path = (req.path || '').replace(/\/+$/, '');

    if (path.endsWith('/reports')) {
      if (req.method !== 'POST') return respondError(res, 405, 'Method not allowed');
      if (!hasRole(actor, ['farmer'])) return respondError(res, 403, 'Farmer role required');
      if (!(await allowRate(`report:${actor.uid}`, 10))) {
        return respondError(res, 429, 'Report rate limit exceeded');
      }
      const body = req.body || {};
      if (Buffer.byteLength(JSON.stringify(body)) > 16384) {
        return respondError(res, 413, 'Report payload is too large');
      }
      const farmId = actor.farmId;
      if (!validId(farmId)) {
        return respondError(res, 403, 'Farmer account is not linked to a farm');
      }
      if (!validateReport(body, farmId)) return respondError(res, 400, 'Invalid farmer report');
      const farm = await db.collection('farms').doc(farmId).get();
      if (!farm.exists || farm.data().ownerUid !== actor.uid || !farm.data().location) {
        return respondError(res, 403, 'Farmer account cannot report for this farm');
      }
      const created = await db.collection('reports').add({
        ownerUid: actor.uid,
        farmId,
        pondId: body.pondId,
        timestamp: new Date(body.timestamp).toISOString(),
        mortality: body.mortality,
        mortalityCount: body.mortalityCount,
        feeding: body.feeding,
        signs: body.signs,
        photoUrl: body.photoUrl || null,
        voiceNoteUrl: body.voiceNoteUrl || null,
        voiceTranscript: body.voiceTranscript || null,
        location: farm.data().location,
        language: body.language,
      });
      return res.status(201).json({ id: created.id });
    }

    if (path.endsWith('/nearby-summary')) {
      if (req.method !== 'GET') return respondError(res, 405, 'Method not allowed');
      if (!hasRole(actor, ['farmer'])) return respondError(res, 403, 'Farmer role required');
      if (!(await allowRate(`nearby-summary:${actor.uid}`, 60))) {
        return respondError(res, 429, 'Rate limit exceeded');
      }
      const farmId = actor.farmId;
      if (typeof farmId !== 'string' || farmId.length === 0) {
        return respondError(res, 403, 'Farmer account is not linked to a farm');
      }
      const ownFarm = await db.collection('farms').doc(farmId).get();
      if (!ownFarm.exists || ownFarm.data().ownerUid !== actor.uid || !ownFarm.data().location) {
        return respondError(res, 403, 'Farmer account cannot access this farm');
      }
      const ownLocation = ownFarm.data().location;
      const requestedRadius = Number(req.query.radiusKm || 5);
      if (!Number.isFinite(requestedRadius) || requestedRadius <= 0 || requestedRadius > 10) {
        return respondError(res, 400, 'Invalid summary radius');
      }
      const [farms, clusters, advisories] = await Promise.all([
        db.collection('farms').get(),
        db.collection('clusters').get(),
        ownFarm.ref.collection('advisories').orderBy('createdAt', 'desc').limit(20).get(),
      ]);
      const nearbyFarms = farms.docs.filter((farm) => {
        const location = farm.data().location;
        return (
          farm.id !== farmId &&
          location &&
          distanceBetween(
            [ownLocation.latitude, ownLocation.longitude],
            [location.latitude, location.longitude]
          ) <= requestedRadius
        );
      });
      const nearbyClusters = clusters.docs
        .map((doc) => doc.data())
        .filter(
          (cluster) =>
            cluster.center &&
            distanceBetween(
              [ownLocation.latitude, ownLocation.longitude],
              [cluster.center.lat, cluster.center.lng]
            ) <= 5
        );
      const farmCounts = nearbyFarms.reduce(
        (counts, farm) => {
          const risk = farm.data().riskLevel;
          if (risk === 'high') counts.highRiskCount++;
          else if (risk === 'watch') counts.watchCount++;
          else counts.healthyCount++;
          return counts;
        },
        { highRiskCount: 0, watchCount: 0, healthyCount: 0 }
      );
      return res.status(200).json({
        radiusKm: requestedRadius,
        ...farmCounts,
        farms: [],
        clusters: nearbyClusters.map((cluster, index) => ({
          id: `regional-alert-${index + 1}`,
          windowStart: cluster.windowStart,
          windowEnd: cluster.windowEnd,
          center: { lat: ownLocation.latitude, lng: ownLocation.longitude },
          radiusKm: 0,
          severity: cluster.severity,
          contributingFarmIds: [],
          signals: cluster.signals,
          recommendedActionEn: cluster.recommendedActionEn,
          recommendedActionTe: cluster.recommendedActionTe,
          recommendedActionHi: cluster.recommendedActionHi,
          confidence: cluster.confidence,
        })),
        advisories: advisories.docs.map((doc) => {
          const advisory = doc.data();
          return {
            id: doc.id,
            clusterId: advisory.clusterId,
            messageTe: advisory.messageTe,
            createdAt: advisory.createdAt ? advisory.createdAt.toDate().toISOString() : null,
          };
        }),
      });
    }

    if (path.endsWith('/evaluate')) {
      if (req.method !== 'POST') return respondError(res, 405, 'Method not allowed');
      if (!hasRole(actor, ['officer', 'admin'])) {
        return respondError(res, 403, 'Fisheries officer or admin role required');
      }
      if (!(await allowRate(`evaluate:${actor.uid}`, 5))) {
        return respondError(res, 429, 'Evaluation rate limit exceeded');
      }
      if (typeof req.body?.simulate_gap !== 'boolean') {
        return respondError(res, 400, 'Invalid evaluation request');
      }
      if (!process.env.ANALYTICS_API_TOKEN) {
        return respondError(res, 503, 'Analytics service token is not configured');
      }
      const analyticsResponse = await fetch(`${ANALYTICS_URL}/evaluate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.ANALYTICS_API_TOKEN,
        },
        body: JSON.stringify({ simulate_gap: req.body.simulate_gap }),
      });
      if (!analyticsResponse.ok) {
        return respondError(res, 502, 'Analytics evaluation failed');
      }
      await recordAudit(actor, 'outbreak_evaluation_run', null);
      return res.status(200).json(await analyticsResponse.json());
    }

    if (path.endsWith('/clusters')) {
      if (req.method !== 'GET') return respondError(res, 405, 'Method not allowed');
      if (!hasRole(actor, ['officer', 'admin'])) {
        return respondError(res, 403, 'Fisheries officer or admin role required');
      }
      if (!(await allowRate(`clusters:${actor.uid}`, 30))) {
        return respondError(res, 429, 'Rate limit exceeded');
      }
      const snapshot = await db.collection('clusters').limit(200).get();
      const clusters = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .sort((left, right) => (left.severity === 'high' ? -1 : 1) - (right.severity === 'high' ? -1 : 1));
      return res.status(200).json({ clusters });
    }

    if (path.endsWith('/audit')) {
      if (req.method !== 'GET') return respondError(res, 405, 'Method not allowed');
      if (!hasRole(actor, ['admin'])) return respondError(res, 403, 'Admin role required');
      if (!(await allowRate(`audit:${actor.uid}`, 30))) {
        return respondError(res, 429, 'Rate limit exceeded');
      }
      const snapshot = await db.collection('auditLogs').orderBy('occurredAt', 'desc').limit(200).get();
      const logs = snapshot.docs.map((doc) => {
        const { actorUid, role, action, resourceId, occurredAt } = doc.data();
        return {
          id: doc.id,
          actorUid,
          role,
          action,
          resourceId,
          occurredAt: occurredAt ? occurredAt.toDate().toISOString() : null,
        };
      });
      return res.status(200).json({ logs });
    }

    if (path.endsWith('/cases.csv')) {
      if (req.method !== 'GET') return respondError(res, 405, 'Method not allowed');
      if (!hasRole(actor, ['officer', 'admin'])) {
        return respondError(res, 403, 'Fisheries officer or admin role required');
      }
      if (!(await allowRate(`cases-export:${actor.uid}`, 10))) {
        return respondError(res, 429, 'Rate limit exceeded');
      }
      const snapshot = await db.collection('cases').orderBy('updatedAt', 'desc').limit(1000).get();
      const cases = snapshot.docs.map((doc) => ({ clusterId: doc.id, ...doc.data() }));
      await recordAudit(actor, 'case_history_exported', null);
      res.set('Content-Type', 'text/csv; charset=utf-8');
      res.set('Content-Disposition', 'attachment; filename="aquasentry-case-history.csv"');
      return res.status(200).send(casesToCsv(cases));
    }

    if (req.method !== 'POST') return respondError(res, 405, 'Method not allowed');
    if (!hasRole(actor, ['officer', 'admin'])) {
      return respondError(res, 403, 'Fisheries officer or admin role required');
    }
    if (!(await allowRate(`workflow:${actor.uid}`, 30))) {
      return respondError(res, 429, 'Rate limit exceeded');
    }

    const body = req.body || {};
    if (Buffer.byteLength(JSON.stringify(body)) > 16384) {
      return respondError(res, 413, 'Workflow payload is too large');
    }
    if (!validateWorkflowAction(body)) return respondError(res, 400, 'Invalid workflow request');
    const clusterRef = db.collection('clusters').doc(body.clusterId);
    const clusterSnapshot = await clusterRef.get();
    if (!clusterSnapshot.exists) return respondError(res, 404, 'Cluster not found');
    const caseRef = db.collection('cases').doc(body.clusterId);
    const now = new Date().toISOString();
    let response;

    if (body.action === 'assignVisit') {
      const assignedTo = body.assignedTo.trim();
      await caseRef.set(
        {
          clusterId: body.clusterId,
          status: 'visit_assigned',
          assignedTo,
          visitAt: new Date(body.visitAt).toISOString(),
          updatedBy: actor.uid,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      await recordAudit(actor, 'visit_assigned', body.clusterId);
      response = { status: 'visit_assigned', assignedTo, visitAt: new Date(body.visitAt).toISOString() };
    } else if (body.action === 'recordLab') {
      const result = body.result.trim();
      await caseRef.set(
        {
          clusterId: body.clusterId,
          status: 'lab_recorded',
          labResults: FieldValue.arrayUnion({
            result,
            recordedBy: actor.uid,
            recordedAt: now,
          }),
          updatedBy: actor.uid,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      await recordAudit(actor, 'lab_result_recorded', body.clusterId);
      response = { status: 'lab_recorded' };
    } else if (body.action === 'closeCase') {
      await caseRef.set(
        {
          clusterId: body.clusterId,
          status: 'closed',
          closeReason: body.reason ? body.reason.trim() : null,
          closedAt: now,
          updatedBy: actor.uid,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      await recordAudit(actor, 'case_closed', body.clusterId);
      response = { status: 'closed' };
    } else {
      const cluster = clusterSnapshot.data();
      const center = cluster.center;
      if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lng)) {
        return respondError(res, 400, 'Cluster location is unavailable');
      }
      const farms = await db.collection('farms').get();
      const advisoryRef = db.collection('advisories').doc();
      const recipients = [];
      for (const farmDoc of farms.docs) {
        const farm = farmDoc.data();
        if (
          !farm.location ||
          distanceBetween(
            [farm.location.latitude, farm.location.longitude],
            [center.lat, center.lng]
          ) > 5
        ) {
          continue;
        }
        recipients.push(farmDoc.id);
        await db
          .collection('farms')
          .doc(farmDoc.id)
          .collection('advisories')
          .doc(advisoryRef.id)
          .set({
            clusterId: body.clusterId,
            messageTe: body.messageTe.trim(),
            createdAt: FieldValue.serverTimestamp(),
          });
      }
      const tokens = farms.docs
        .filter((farm) => recipients.includes(farm.id) && farm.data().fcmToken)
        .map((farm) => farm.data().fcmToken);
      for (let offset = 0; offset < tokens.length; offset += 500) {
        await admin.messaging().sendEachForMulticast({
          tokens: tokens.slice(offset, offset + 500),
          notification: { title: 'ఆక్వాసెంట్రీ సమీప ఫామ్ హెచ్చరిక', body: body.messageTe.trim() },
          data: { clusterId: body.clusterId, advisoryId: advisoryRef.id },
        });
      }
      await advisoryRef.set({
        clusterId: body.clusterId,
        messageTe: body.messageTe.trim(),
        recipientCount: recipients.length,
        createdBy: actor.uid,
        createdAt: FieldValue.serverTimestamp(),
      });
      await recordAudit(actor, 'telugu_advisory_sent', body.clusterId);
      response = { advisoryId: advisoryRef.id, recipientCount: recipients.length, radiusKm: 5 };
    }

    return res.status(200).json(response);
  } catch (error) {
    console.error('Officer workflow request failed', { code: error.code || 'unknown' });
    return respondError(res, 500, 'Workflow request could not be completed');
  }
});

/**
 * Runs on each real farmer report, updates cluster records, and sends localized
 * Telugu advisories to farms within the required five-kilometre radius.
 */
exports.onReportCreated = onDocumentCreated('reports/{reportId}', async (event) => {
  const snap = event.data;
  if (!snap) return;

  const report = snap.data();
  await recordAudit(
    { uid: report.ownerUid || 'unknown', role: 'farmer' },
    'report_submitted',
    event.params.reportId
  );

  const since = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
  const [recentReportsSnap, farmsSnap] = await Promise.all([
    db.collection('reports').where('timestamp', '>=', since).get(),
    db.collection('farms').get(),
  ]);
  const farmCoords = {};
  const farmBaselines = {};
  farmsSnap.forEach((doc) => {
    const farm = doc.data();
    if (farm.location) farmCoords[doc.id] = [farm.location.latitude, farm.location.longitude];
    farmBaselines[doc.id] = farm.reportingRate || 0.85;
  });

  const events = [];
  recentReportsSnap.forEach((doc) => {
    const item = doc.data();
    const coords = item.location
      ? [item.location.latitude, item.location.longitude]
      : farmCoords[item.farmId];
    if (!coords) return;
    events.push({
      event_id: doc.id,
      farm_id: item.farmId,
      lat: coords[0],
      lng: coords[1],
      event_time: item.timestamp,
      mortality_up: item.mortality === 'many' || item.mortality === 'few',
      feeding_drop: item.feeding === 'much_less' || item.feeding === 'slightly_less',
      ph_drift: false,
      temp_anomaly: false,
      severity_score: item.mortality === 'many' ? 0.9 : 0.65,
    });
  });

  const resp = await fetch(`${ANALYTICS_URL}/detect`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': process.env.ANALYTICS_API_TOKEN || '',
    },
    body: JSON.stringify({ events, farm_baselines: farmBaselines }),
  });
  if (!resp.ok) throw new Error(`Analytics detector returned ${resp.status}`);
  const result = await resp.json();

  for (const cluster of result.clusters || []) {
    const geohash = geohashForLocation([cluster.center.lat, cluster.center.lng]);
    await db.collection('clusters').doc(cluster.id).set({
      ...cluster,
      geohash,
      updatedAt: FieldValue.serverTimestamp(),
    });
    await db.collection('alerts').doc(cluster.id).set({
      ...cluster,
      geohash,
      createdAt: FieldValue.serverTimestamp(),
    });

    const nearby = farmsSnap.docs.filter((farm) => {
      const location = farm.data().location;
      return (
        location &&
        distanceBetween(
          [location.latitude, location.longitude],
          [cluster.center.lat, cluster.center.lng]
        ) <= 5
      );
    });
    const advisoryRef = db.collection('advisories').doc();
    const tokens = [];
    for (const farmDoc of nearby) {
      const farm = farmDoc.data();
      await db
        .collection('farms')
        .doc(farmDoc.id)
        .collection('advisories')
        .doc(advisoryRef.id)
        .set({
          clusterId: cluster.id,
          messageTe: cluster.recommendedActionTe,
          createdAt: FieldValue.serverTimestamp(),
        });
      if (farm.fcmToken) tokens.push(farm.fcmToken);
    }
    await advisoryRef.set({
      clusterId: cluster.id,
      messageTe: cluster.recommendedActionTe,
      recipientCount: nearby.length,
      createdAt: FieldValue.serverTimestamp(),
    });
    await recordAudit(
      { uid: 'system', role: 'system' },
      'automatic_telugu_advisory_sent',
      cluster.id
    );
    for (let offset = 0; offset < tokens.length; offset += 500) {
      await admin.messaging().sendEachForMulticast({
        tokens: tokens.slice(offset, offset + 500),
        notification: {
          title: 'ఆక్వాసెంట్రీ సమీప ఫామ్ హెచ్చరిక',
          body: cluster.recommendedActionTe,
        },
        data: { clusterId: cluster.id, advisoryId: advisoryRef.id },
      });
    }
  }
});
