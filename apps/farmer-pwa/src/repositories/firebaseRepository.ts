import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getAuth,
  signInWithEmailAndPassword,
  type Auth,
} from 'firebase/auth';
import {
  GeoPoint as FsGeoPoint,
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Firestore,
} from 'firebase/firestore';
import {
  connectStorageEmulator,
  getDownloadURL,
  getStorage,
  ref,
  uploadString,
  type FirebaseStorage,
} from 'firebase/storage';
import { CLUSTER_RADIUS_KM, DEFAULT_FARM_CENTER, DEFAULT_FARM_ID } from '../config/constants';
import { DEFAULT_REMEDIES, haversineKm } from '../data/mockSeed';
import { RuleBasedHealthClassifier } from '../services/classifier';
import {
  enqueueOfflineReport,
  getQueuedReports,
  removeQueuedReport,
} from '../services/offlineQueue';
import type {
  EvaluationMetrics,
  Farm,
  FarmerReport,
  NearbySummary,
  OutbreakCluster,
  PondReading,
  RemedyItem,
  RiskLevel,
} from '../types/domain';
import type {
  AlertRepository,
  AquaSentryRepositories,
  ClusterRepository,
  PondRepository,
  ReportRepository,
} from './types';

function initFirebaseClients(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
} {
  const app = initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'aquasentry-demo.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'aquasentry-demo',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'aquasentry-demo.appspot.com',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:123456789:web:demo',
  });
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);

  if (import.meta.env.VITE_USE_EMULATOR === 'true') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectStorageEmulator(storage, '127.0.0.1', 9199);
  }
  return { app, auth, db, storage };
}

export function createFirebaseRepositories(): AquaSentryRepositories {
  const { auth, db, storage } = initFirebaseClients();
  const analyticsUrl = import.meta.env.VITE_ANALYTICS_URL || 'http://127.0.0.1:8000';
  let localRemedies: RemedyItem[] = DEFAULT_REMEDIES.map((r) => ({ ...r }));
  let gapSimulated = false;

  async function ensureAuth(): Promise<string> {
    if (auth.currentUser) return auth.currentUser.uid;
    const email = import.meta.env.VITE_DEMO_FARMER_EMAIL || 'farmer@aquasentry.demo';
    const pass = import.meta.env.VITE_DEMO_FARMER_PASSWORD || 'demo-password';
    const cred = await signInWithEmailAndPassword(auth, email, pass);
    return cred.user.uid;
  }

  const ponds: PondRepository = {
    async getLatestReading(farmId, pondId) {
      const q = query(
        collection(db, 'farms', farmId, 'readings'),
        where('pondId', '==', pondId),
        orderBy('timestamp', 'desc'),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        return { id: d.id, ...(d.data() as Omit<PondReading, 'id'>) };
      }
      const farmSnap = await getDoc(doc(db, 'farms', farmId));
      const latest = farmSnap.data()?.latestReading;
      if (latest) return { id: 'latest', ...latest } as PondReading;
      throw new Error('No pond reading available in Firestore');
    },

    async getReadingHistory(farmId, pondId, hours) {
      const cutoff = new Date(Date.now() - hours * 3600 * 1000).toISOString();
      const q = query(
        collection(db, 'farms', farmId, 'readings'),
        where('pondId', '==', pondId),
        where('timestamp', '>=', cutoff),
        orderBy('timestamp', 'asc')
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PondReading, 'id'>) }));
    },

    subscribeLatestReading(farmId, pondId, cb) {
      const q = query(
        collection(db, 'farms', farmId, 'readings'),
        where('pondId', '==', pondId),
        orderBy('timestamp', 'desc'),
        limit(1)
      );
      return onSnapshot(q, (snap) => {
        if (!snap.empty) {
          const d = snap.docs[0];
          cb({ id: d.id, ...(d.data() as Omit<PondReading, 'id'>) });
        }
      });
    },
  };

  const reports: ReportRepository = {
    async listReports(farmId) {
      const queued = await getQueuedReports().catch(() => []);
      const q = farmId
        ? query(collection(db, 'reports'), where('farmId', '==', farmId), orderBy('timestamp', 'desc'))
        : query(collection(db, 'reports'), orderBy('timestamp', 'desc'));
      const snap = await getDocs(q);
      const remote: FarmerReport[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          farmId: data.farmId,
          pondId: data.pondId,
          timestamp: data.timestamp,
          mortality: data.mortality,
          mortalityCount: data.mortalityCount ?? 0,
          feeding: data.feeding,
          signs: data.signs ?? [],
          photoUrl: data.photoUrl,
          voiceNoteUrl: data.voiceNoteUrl,
          voiceTranscript: data.voiceTranscript,
          location: data.location
            ? { lat: data.location.latitude, lng: data.location.longitude }
            : DEFAULT_FARM_CENTER,
          syncStatus: 'synced',
          language: data.language ?? 'te',
        };
      });
      return [...queued, ...remote];
    },

    async submitReport(input) {
      const localId = `rep-${Date.now()}`;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const queued: FarmerReport = { ...input, id: localId, syncStatus: 'queued' };
        await enqueueOfflineReport(queued);
        return queued;
      }

      const uid = await ensureAuth();
      let photoUrl: string | undefined;
      let voiceNoteUrl: string | undefined;

      if (input.photoDataUrl) {
        const pRef = ref(storage, `reports/${input.farmId}/${localId}-photo.jpg`);
        await uploadString(pRef, input.photoDataUrl, 'data_url');
        photoUrl = await getDownloadURL(pRef);
      }
      if (input.voiceNoteDataUrl) {
        const aRef = ref(storage, `reports/${input.farmId}/${localId}-voice.webm`);
        await uploadString(aRef, input.voiceNoteDataUrl, 'data_url');
        voiceNoteUrl = await getDownloadURL(aRef);
      }

      const docRef = await addDoc(collection(db, 'reports'), {
        ownerUid: uid,
        farmId: input.farmId,
        pondId: input.pondId,
        timestamp: input.timestamp,
        mortality: input.mortality,
        mortalityCount: input.mortalityCount,
        feeding: input.feeding,
        signs: input.signs,
        photoUrl: photoUrl ?? null,
        voiceNoteUrl: voiceNoteUrl ?? null,
        voiceTranscript: input.voiceTranscript ?? null,
        location: new FsGeoPoint(input.location.lat, input.location.lng),
        language: input.language,
      });

      return { ...input, id: docRef.id, photoUrl, voiceNoteUrl, syncStatus: 'synced' };
    },

    async syncOfflineQueue() {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
      const queued = await getQueuedReports().catch(() => []);
      let count = 0;
      for (const item of queued) {
        await reports.submitReport(item);
        await removeQueuedReport(item.id);
        count++;
      }
      return count;
    },
  };

  async function fetchFarms(): Promise<Farm[]> {
    const snap = await getDocs(collection(db, 'farms'));
    return snap.docs.map((d) => {
      const data = d.data();
      const loc = data.location
        ? { lat: data.location.latitude, lng: data.location.longitude }
        : DEFAULT_FARM_CENTER;
      return {
        id: d.id,
        name: data.name ?? d.id,
        nameTe: data.nameTe ?? data.name ?? d.id,
        ownerName: data.ownerName ?? 'Farmer',
        ownerNameTe: data.ownerNameTe ?? 'రైతు',
        village: data.village ?? 'Bhimavaram',
        villageTe: data.villageTe ?? 'భీమవరం',
        location: loc,
        pondCount: data.pondCount ?? 2,
        riskLevel: (data.riskLevel as RiskLevel) ?? 'healthy',
        reportingRate: data.reportingRate ?? 0.9,
        signalStrength: data.riskLevel === 'high' ? 0.85 : data.riskLevel === 'watch' ? 0.5 : 0.1,
      };
    });
  }

  const alerts: AlertRepository = {
    async getNearbySummary(farmId, radiusKm = CLUSTER_RADIUS_KM): Promise<NearbySummary> {
      const all = await fetchFarms();
      const centerFarm = all.find((f) => f.id === farmId) ?? all[0];
      const center = centerFarm?.location ?? DEFAULT_FARM_CENTER;
      const nearby = all.filter(
        (f) => f.id !== (centerFarm?.id ?? DEFAULT_FARM_ID) && haversineKm(center, f.location) <= radiusKm
      );
      const cluSnap = await getDocs(collection(db, 'clusters'));
      const clus = cluSnap.docs.map((d) => d.data() as OutbreakCluster);
      return {
        radiusKm,
        highRiskCount: nearby.filter((f) => f.riskLevel === 'high').length,
        watchCount: nearby.filter((f) => f.riskLevel === 'watch').length,
        healthyCount: nearby.filter((f) => f.riskLevel === 'healthy').length,
        farms: nearby,
        clusters: clus,
      };
    },
    getAllFarms: fetchFarms,
    async getRemedies() {
      return localRemedies;
    },
    async toggleRemedyDone(remedyId, done) {
      localRemedies = localRemedies.map((r) => (r.id === remedyId ? { ...r, done } : r));
    },
  };

  const clusters: ClusterRepository = {
    async getClusters() {
      const snap = await getDocs(collection(db, 'clusters'));
      return snap.docs.map((d) => {
        const data = d.data() as OutbreakCluster;
        return gapSimulated ? { ...data, confidence: 'reduced_data_gap' } : data;
      });
    },
    async getFarmsAtDay() {
      return fetchFarms();
    },
    setDataGapSimulation(enabled) {
      gapSimulated = enabled;
    },
    async runEvaluation(simulateGap): Promise<EvaluationMetrics> {
      const resp = await fetch(`${analyticsUrl}/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulate_gap: simulateGap }),
      });
      if (!resp.ok) throw new Error(`Analytics /evaluate failed: ${resp.status}`);
      return (await resp.json()) as EvaluationMetrics;
    },
  };

  return {
    ponds,
    reports,
    alerts,
    clusters,
    classifier: new RuleBasedHealthClassifier(),
    mode: 'firebase',
  };
}
