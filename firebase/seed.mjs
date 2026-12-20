/**
 * Firebase Emulator Seed Script
 * Usage: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node seed.mjs
 */
import { createRequire } from 'node:module';

const require = createRequire(new URL('./functions/package.json', import.meta.url));
const admin = require('firebase-admin');
const { FieldValue, GeoPoint } = require('firebase-admin/firestore');
const { geohashForLocation } = require('geofire-common');

admin.initializeApp({ projectId: 'aquasentry-demo' });
const db = admin.firestore();
const auth = admin.auth();

const BASE_LAT = 16.5449;
const BASE_LNG = 81.5212;

async function seedUsers() {
  const users = [
    { uid: 'farmer-01', email: 'farmer@aquasentry.demo', password: 'demo-password', claims: { role: 'farmer', farmId: 'farm-01' } },
    { uid: 'officer-01', email: 'officer@aquasentry.demo', password: 'demo-password', claims: { role: 'officer' } },
    { uid: 'admin-01', email: 'admin@aquasentry.demo', password: 'demo-password', claims: { role: 'admin' } },
  ];
  for (const u of users) {
    try {
      await auth.createUser({ uid: u.uid, email: u.email, password: u.password });
    } catch (error) {
      if (!['auth/uid-already-exists', 'auth/email-already-exists'].includes(error.code)) throw error;
    }
    await auth.setCustomUserClaims(u.uid, u.claims);
  }
}

async function seedFarmsAndReports() {
  const outbreakFarmLocations = [];
  for (let i = 1; i <= 40; i++) {
    const farmId = `farm-${String(i).padStart(2, '0')}`;
    const angle = (i * 1.618) % (Math.PI * 2);
    const distKm = i === 1 ? 0 : (i % 20) * 0.45 + 1.2;
    const lat = Number((BASE_LAT + (distKm * Math.cos(angle)) / 111.0).toFixed(5));
    const lng = Number((BASE_LNG + (distKm * Math.sin(angle)) / (111.0 * Math.cos((BASE_LAT * Math.PI) / 180))).toFixed(5));
    if (i >= 2 && i <= 4) outbreakFarmLocations.push([lat, lng]);
    const riskLevel = i >= 2 && i <= 4 ? 'high' : i >= 5 && i <= 9 ? 'watch' : 'healthy';

    await db.collection('farms').doc(farmId).set({
      id: farmId,
      ownerUid: i === 1 ? 'farmer-01' : `farmer-${i}`,
      name: `Bhimavaram Pond #${i}`,
      nameTe: `భీమవరం చెరువు #${i}`,
      location: new GeoPoint(lat, lng),
      geohash: geohashForLocation([lat, lng]),
      riskLevel,
      reportingRate: 0.9,
      pondCount: 3,
      latestReading: {
        farmId,
        pondId: 'pond-A1',
        timestamp: new Date().toISOString(),
        temperature: 28.5,
        ph: 7.8,
        tds: 1240,
        salinity: 18.5,
        simulated: true,
      },
    });
  }

  await db.collection('devices').doc('farm-01').set({
    token: 'demo-device-token',
    pondId: 'pond-A1',
  });

  const center = {
    lat: outbreakFarmLocations.reduce((sum, point) => sum + point[0], 0) / outbreakFarmLocations.length,
    lng: outbreakFarmLocations.reduce((sum, point) => sum + point[1], 0) / outbreakFarmLocations.length,
  };
  await db.collection('clusters').doc('CLU-AP-2026-01').set({
    id: 'CLU-AP-2026-01',
    windowStart: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    windowEnd: new Date().toISOString(),
    center,
    radiusKm: 3.4,
    severity: 'high',
    contributingFarmIds: ['farm-02', 'farm-03', 'farm-04'],
    signals: { mortalityUpFarms: 3, feedingDropFarms: 3, phDriftFarms: 2, tempAnomalyFarms: 1 },
    recommendedActionEn: 'Visit the affected farms and collect samples for laboratory testing.',
    recommendedActionTe: 'ప్రభావిత ఫామ్‌లను సందర్శించి ప్రయోగశాల పరీక్ష కోసం నమూనాలను సేకరించండి.',
    recommendedActionHi: 'प्रभावित फार्मों का दौरा करें और प्रयोगशाला जाँच के लिए नमूने लें।',
    confidence: 'high',
    updatedAt: FieldValue.serverTimestamp(),
  });
}

await seedUsers();
await seedFarmsAndReports();
console.log('Seeded 40 farms, users, and device token to Firebase Emulator.');
