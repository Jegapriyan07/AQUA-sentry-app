const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const test = require('node:test');
const admin = require('firebase-admin');

const PROJECT_ID = 'aquasentry-demo';
const AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const FUNCTIONS_EMULATOR_HOST = process.env.FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001';
const runId = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
const center = { lat: 16.5449, lng: 81.5212 };

admin.initializeApp({ projectId: PROJECT_ID });
const auth = admin.auth();
const db = admin.firestore();
const createdUserIds = [];

async function createSignedInUser(role, suffix = role) {
  const uid = `test-${suffix}-${runId}`;
  const email = `${uid}@aquasentry.test`;
  const password = 'Local-emulator-only-password-123!';
  await auth.createUser({ uid, email, password });
  createdUserIds.push(uid);
  await auth.setCustomUserClaims(uid, { role });

  const response = await fetch(
    `http://${AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const payload = await response.json();
  assert.equal(response.status, 200, JSON.stringify(payload));
  return { uid, token: payload.idToken };
}

async function callFunction(name, route, { token, method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(
    `http://${FUNCTIONS_EMULATOR_HOST}/${PROJECT_ID}/us-central1/${name}${route}`,
    {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }
  );
  const text = await response.text();
  let payload = text;
  try {
    payload = JSON.parse(text);
  } catch {
    // CSV responses are intentionally returned as text.
  }
  return { response, payload, text };
}

test(
  'Firebase workflow enforces roles, records cases/advisories, exports history, and ingests telemetry under 10s',
  { timeout: 120_000 },
  async () => {
    const farmer = await createSignedInUser('farmer');
    const officer = await createSignedInUser('officer');
    const adminUser = await createSignedInUser('admin');
    const rateLimitedOfficer = await createSignedInUser('officer', 'rate-limited-officer');

    const clusterId = `cluster-${runId}`;
    const nearFarmId = `near-farm-${runId}`;
    const farFarmId = `far-farm-${runId}`;
    const telemetryFarmId = `sensor-farm-${runId}`;
    const deviceToken = `device-token-${runId}`;
    await db.collection('clusters').doc(clusterId).set({
      id: clusterId,
      center,
      severity: 'high',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    await db.collection('farms').doc(nearFarmId).set({
      ownerUid: farmer.uid,
      location: new admin.firestore.GeoPoint(center.lat + 0.02, center.lng),
      riskLevel: 'watch',
    });
    await db.collection('farms').doc(farFarmId).set({
      ownerUid: farmer.uid,
      location: new admin.firestore.GeoPoint(center.lat + 0.07, center.lng),
      riskLevel: 'healthy',
    });
    await db.collection('devices').doc(telemetryFarmId).set({
      token: deviceToken,
      pondId: 'pond-test',
    });

    const farmerDenied = await callFunction('officerWorkflow', '/clusters', {
      token: farmer.token,
    });
    assert.equal(farmerDenied.response.status, 403);

    const clusters = await callFunction('officerWorkflow', '/clusters', {
      token: officer.token,
    });
    assert.equal(clusters.response.status, 200);
    assert.ok(clusters.payload.clusters.some((cluster) => cluster.id === clusterId));

    const visit = await callFunction('officerWorkflow', '/workflow', {
      token: officer.token,
      method: 'POST',
      body: {
        action: 'assignVisit',
        clusterId,
        assignedTo: 'Officer Test',
        visitAt: new Date(Date.now() + 60_000).toISOString(),
      },
    });
    assert.equal(visit.response.status, 200, JSON.stringify(visit.payload));

    const lab = await callFunction('officerWorkflow', '/workflow', {
      token: officer.token,
      method: 'POST',
      body: { action: 'recordLab', clusterId, result: 'Test result' },
    });
    assert.equal(lab.response.status, 200, JSON.stringify(lab.payload));

    const close = await callFunction('officerWorkflow', '/workflow', {
      token: officer.token,
      method: 'POST',
      body: { action: 'closeCase', clusterId, reason: 'Investigation complete' },
    });
    assert.equal(close.response.status, 200, JSON.stringify(close.payload));

    const advisory = await callFunction('officerWorkflow', '/workflow', {
      token: officer.token,
      method: 'POST',
      body: {
        action: 'sendAdvisory',
        clusterId,
        messageTe: 'నీటి మార్పులను గమనించండి',
      },
    });
    assert.equal(advisory.response.status, 200, JSON.stringify(advisory.payload));
    assert.ok(advisory.payload.recipientCount >= 1);

    const nearInbox = await db
      .collection('farms')
      .doc(nearFarmId)
      .collection('advisories')
      .where('clusterId', '==', clusterId)
      .get();
    const farInbox = await db
      .collection('farms')
      .doc(farFarmId)
      .collection('advisories')
      .where('clusterId', '==', clusterId)
      .get();
    assert.equal(nearInbox.size, 1);
    assert.equal(farInbox.size, 0);

    const exportResult = await callFunction('officerWorkflow', '/cases.csv', {
      token: officer.token,
    });
    assert.equal(exportResult.response.status, 200);
    assert.match(exportResult.text, /clusterId/);
    assert.match(exportResult.text, new RegExp(clusterId));
    assert.match(exportResult.text, /closed/);

    const officerAuditDenied = await callFunction('officerWorkflow', '/audit', {
      token: officer.token,
    });
    assert.equal(officerAuditDenied.response.status, 403);
    const adminAudit = await callFunction('officerWorkflow', '/audit', {
      token: adminUser.token,
    });
    assert.equal(adminAudit.response.status, 200);
    assert.ok(adminAudit.payload.logs.some((entry) => entry.action === 'telugu_advisory_sent'));

    const invalidReading = await callFunction('ingestReading', '', {
      method: 'POST',
      body: { farmId: telemetryFarmId },
      headers: { 'X-Device-Token': deviceToken },
    });
    assert.equal(invalidReading.response.status, 400);

    const telemetryLatencies = [];
    for (let sample = 0; sample < 3; sample++) {
      const startedAt = performance.now();
      const result = await callFunction('ingestReading', '', {
        method: 'POST',
        body: {
          farmId: telemetryFarmId,
          pondId: 'pond-test',
          timestamp: new Date().toISOString(),
          temperature: 28.5,
          ph: 7.8,
          tds: 1200,
          simulated: true,
        },
        headers: { 'X-Device-Token': deviceToken },
      });
      telemetryLatencies.push(performance.now() - startedAt);
      assert.equal(result.response.status, 201, JSON.stringify(result.payload));
      const reading = await db
        .collection('farms')
        .doc(telemetryFarmId)
        .collection('readings')
        .doc(result.payload.id)
        .get();
      assert.equal(reading.exists, true);
    }
    console.log(
      `Sensor ingress emulator round trips: ${telemetryLatencies
        .map((latency) => `${latency.toFixed(0)}ms`)
        .join(', ')}`
    );
    assert.ok(
      telemetryLatencies.every((latency) => latency < 10_000),
      `Sensor ingress exceeded 10s: ${telemetryLatencies.join(', ')}ms`
    );

    for (let request = 0; request < 30; request++) {
      const allowed = await callFunction('officerWorkflow', '/clusters', {
        token: rateLimitedOfficer.token,
      });
      assert.equal(allowed.response.status, 200);
    }
    const rateLimited = await callFunction('officerWorkflow', '/clusters', {
      token: rateLimitedOfficer.token,
    });
    assert.equal(rateLimited.response.status, 429);

    const storedCase = await db.collection('cases').doc(clusterId).get();
    assert.equal(storedCase.data().status, 'closed');
    assert.equal(storedCase.data().assignedTo, 'Officer Test');
    assert.equal(storedCase.data().labResults[0].result, 'Test result');
  }
);
