/**
 * Continuously writes clearly marked demo sensor data to the local emulator only.
 * Start Firebase emulators and seed.mjs before running this script.
 */
import { createRequire } from 'node:module';

const PROJECT_ID = 'aquasentry-demo';
const FARM_ID = 'farm-01';
const INTERVAL_MS = 15_000;
const require = createRequire(new URL('./functions/package.json', import.meta.url));

function assertLocalEmulator() {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  if (!host) throw new Error('FIRESTORE_EMULATOR_HOST is required; refusing to write to cloud Firestore.');
  const [hostname] = host.split(':');
  if (!['127.0.0.1', 'localhost'].includes(hostname)) {
    throw new Error(`Refusing to write demo readings to non-local Firestore host: ${host}`);
  }
}

assertLocalEmulator();

const admin = require('firebase-admin');
admin.initializeApp({ projectId: PROJECT_ID });
const db = admin.firestore();

const PROFILES = [
  {
    pondId: 'pond-A1',
    temperature: 28.5,
    ph: 7.8,
    tds: 1240,
    salinity: 18.5,
    dissolvedOxygen: 5.4,
    turbidity: 3.2,
  },
  {
    pondId: 'pond-B2',
    temperature: 33.1,
    ph: 8.7,
    tds: 1950,
    salinity: 26.5,
    dissolvedOxygen: 4.0,
    turbidity: 8.4,
  },
  {
    pondId: 'pond-C3',
    temperature: 35.2,
    ph: 6.8,
    tds: 2300,
    salinity: 31,
    dissolvedOxygen: 2.2,
    turbidity: 18.6,
  },
];

let tick = 0;
let writing = false;

async function writeReadings() {
  if (writing) return;
  writing = true;
  try {
    const timestamp = new Date().toISOString();
    const batch = db.batch();
    for (const [index, profile] of PROFILES.entries()) {
      const variation = Math.sin((tick + index) / 3) * 0.15;
      const reading = {
        farmId: FARM_ID,
        pondId: profile.pondId,
        timestamp,
        temperature: Number((profile.temperature + variation).toFixed(2)),
        ph: Number((profile.ph + variation / 10).toFixed(2)),
        tds: Math.round(profile.tds + variation * 10),
        salinity: Number((profile.salinity + variation / 2).toFixed(2)),
        dissolvedOxygen: Number((profile.dissolvedOxygen - variation / 5).toFixed(2)),
        turbidity: Number((profile.turbidity + variation).toFixed(2)),
        simulated: true,
        deviceId: `firebase-demo-${profile.pondId.slice(-2).toLowerCase()}`,
      };
      const ref = db.collection('farms').doc(FARM_ID).collection('readings').doc();
      batch.set(ref, reading);
      if (profile.pondId === 'pond-A1') {
        batch.set(
          db.collection('farms').doc(FARM_ID),
          { latestReading: reading, lastReadingAt: timestamp },
          { merge: true }
        );
      }
    }
    await batch.commit();
    tick++;
    console.log(
      `Demo sensor readings written (${tick}); next batch in ${INTERVAL_MS / 1000}s.`
    );
  } catch (error) {
    console.error('Could not write emulator sensor readings:', error);
    process.exitCode = 1;
    clearInterval(timer);
  } finally {
    writing = false;
  }
}

const timer = setInterval(() => void writeReadings(), INTERVAL_MS);
await writeReadings();

async function shutdown() {
  clearInterval(timer);
  await admin.app().delete();
  process.exit();
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
