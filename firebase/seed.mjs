/**
 * Firebase Emulator Seed Script
 * Usage: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node seed.mjs
 */
import admin from 'firebase-admin';
import { geohashForLocation } from 'geofire-common';

admin.initializeApp({ projectId: 'aquasentry-demo' });
const db = admin.firestore();
const auth = admin.auth();

const BASE_LAT = 16.5449;
const BASE_LNG = 81.5212;

async function seedUsers() {
  const users = [
    { uid: 'farmer-01', email: 'farmer@aquasentry.demo', password: 'demo-password', claims: { role: 'farmer', farmId: 'farm-01' } },
    { uid: 'officer-01', email: 'officer@aquasentry.demo', password: 'demo-password', claims: { role: 'officer' } },
  ];
  for (const u of users) {
    try {
      await auth.createUser({ uid: u.uid, email: u.email, password: u.password });
    } catch {
      // ignore if exists
    }
    await auth.setCustomUserClaims(u.uid, u.claims);
  }
}

async function seedFarmsAndReports() {
  for (let i = 1; i <= 40; i++) {
    const farmId = `farm-${String(i).padStart(2, '0')}`;
    const angle = (i * 1.618) % (Math.PI * 2);
    const distKm = i === 1 ? 0 : (i % 20) * 0.45 + 1.2;
    const lat = Number((BASE_LAT + (distKm * Math.cos(angle)) / 111.0).toFixed(5));
    const lng = Number((BASE_LNG + (distKm * Math.sin(angle)) / (111.0 * Math.cos((BASE_LAT * Math.PI) / 180))).toFixed(5));
    const riskLevel = i >= 2 && i <= 4 ? 'high' : i >= 5 && i <= 9 ? 'watch' : 'healthy';

    await db.collection('farms').doc(farmId).set({
      id: farmId,
      ownerUid: i === 1 ? 'farmer-01' : `farmer-${i}`,
      name: `Bhimavaram Pond #${i}`,
      nameTe: `భీమవరం చెరువు #${i}`,
      location: new admin.firestore.GeoPoint(lat, lng),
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
}

await seedUsers();
await seedFarmsAndReports();
console.log('Seeded 40 farms, users, and device token to Firebase Emulator.');
