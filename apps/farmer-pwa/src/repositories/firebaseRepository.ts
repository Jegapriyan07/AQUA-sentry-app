import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectAuthEmulator,
  getIdTokenResult,
  getAuth,
  onIdTokenChanged,
  signOut,
  signInWithEmailAndPassword,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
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
import { CLUSTER_RADIUS_KM, DEFAULT_FARM_CENTER } from '../config/constants';
import { DEFAULT_REMEDIES } from '../data/mockSeed';
import { RuleBasedHealthClassifier } from '../services/classifier';
import {
  enqueueOfflineReport,
  getQueuedReports,
  removeQueuedReport,
} from '../services/offlineQueue';
import type {
  DeviceInfo,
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
  AppRole,
  AuthRepository,
  AquaSentryRepositories,
  ClusterRepository,
  OfficerWorkflowRepository,
  PondRepository,
  ReportRepository,
} from './types';
import { DEFAULT_ADMIN_SETTINGS, validateAdminSettings } from '../services/adminSettings';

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
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'aquasentry-demo';
  const workflowUrl =
    import.meta.env.VITE_FUNCTIONS_URL ||
    (import.meta.env.VITE_USE_EMULATOR === 'true'
      ? `http://127.0.0.1:5001/${projectId}/us-central1/officerWorkflow`
      : `https://us-central1-${projectId}.cloudfunctions.net/officerWorkflow`);
  let localRemedies: RemedyItem[] = DEFAULT_REMEDIES.map((r) => ({ ...r }));
  let gapSimulated = false;
  let pendingSignInRole: AppRole | null = null;
  const demoDevices: DeviceInfo[] = [
    {
      id: 'firebase-demo-a1',
      name: 'AquaNode Demo · A1',
      kind: 'node',
      pondId: 'pond-A1',
      pondLabel: 'Pond A1 · Healthy',
      firmware: 'simulated',
    },
    {
      id: 'firebase-demo-b2',
      name: 'AquaNode Demo · B2',
      kind: 'node',
      pondId: 'pond-B2',
      pondLabel: 'Pond B2 · Watch',
      firmware: 'simulated',
    },
    {
      id: 'firebase-demo-c3',
      name: 'AquaNode Demo · C3',
      kind: 'node',
      pondId: 'pond-C3',
      pondLabel: 'Pond C3 · High risk',
      firmware: 'simulated',
    },
  ];

  function ensureAuth(): Promise<string> {
    if (!auth.currentUser) {
      return Promise.reject(new Error('Sign in before accessing AquaSentry data.'));
    }
    return Promise.resolve(auth.currentUser.uid);
  }

  const authentication: AuthRepository = {
    subscribe(callback) {
      let active = true;
      const unsubscribe = onIdTokenChanged(auth, (user) => {
        if (!user) {
          callback(null);
          return;
        }
        void getIdTokenResult(user).then(
          (token) => {
            const role = token.claims.role;
            if (role === 'farmer' || role === 'officer' || role === 'admin') {
              if (active) callback(pendingSignInRole && role !== pendingSignInRole ? null : role);
              return;
            }
            if (active) callback(null);
            if (!pendingSignInRole) {
              void signOut(auth).catch((error: unknown) => {
                console.error(
                  'Could not sign out an account without a valid role.',
                  error instanceof Error ? error.message : 'unknown error'
                );
              });
            }
          },
          (error: unknown) => {
            console.error(
              'Could not verify the signed-in user role.',
              error instanceof Error ? error.message : 'unknown error'
            );
            if (active) callback(null);
          }
        );
      });
      return () => {
        active = false;
        unsubscribe();
      };
    },
    async signIn(email, password, expectedRole) {
      pendingSignInRole = expectedRole;
      try {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        const token = await getIdTokenResult(credential.user, true);
        const role = token.claims.role;
        if (role !== 'farmer' && role !== 'officer' && role !== 'admin') {
          await signOut(auth);
          throw new Error('This account does not have an AquaSentry role.');
        }
        if (role !== expectedRole) {
          await signOut(auth);
          throw new Error(`This account does not have ${expectedRole} access.`);
        }
        return role;
      } finally {
        pendingSignInRole = null;
      }
    },
    async signOut() {
      await signOut(auth);
    },
  };

  async function workflowRequest<T>(
    path: string,
    method: 'GET' | 'POST',
    body?: unknown
  ): Promise<T> {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in with an officer or admin account first.');
    const token = await user.getIdToken();
    const response = await fetch(`${workflowUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      let message = `Investigator API returned ${response.status}`;
      try {
        const error = (await response.json()) as { error?: string };
        if (error.error) message = error.error;
      } catch {
        // Keep the HTTP status when an error response is not JSON.
      }
      throw new Error(message);
    }
    return (await response.json()) as T;
  }

  const workflow: OfficerWorkflowRepository = {
    async getClusters() {
      const response = await workflowRequest<{ clusters: OutbreakCluster[] }>('/clusters', 'GET');
      return response.clusters;
    },
    async assignVisit(clusterId, assignedTo, visitAt) {
      await workflowRequest('/cases/assign', 'POST', {
        action: 'assignVisit',
        clusterId,
        assignedTo,
        visitAt,
      });
    },
    async recordLabResult(clusterId, result) {
      await workflowRequest('/cases/lab', 'POST', { action: 'recordLab', clusterId, result });
    },
    async closeCase(clusterId, reason) {
      await workflowRequest('/cases/close', 'POST', { action: 'closeCase', clusterId, reason });
    },
    async sendTeluguAdvisory(clusterId, messageTe) {
      return workflowRequest('/advisories', 'POST', { action: 'sendAdvisory', clusterId, messageTe });
    },
    async exportCaseHistory() {
      const user = auth.currentUser;
      if (!user) throw new Error('Sign in with an officer or admin account first.');
      const response = await fetch(`${workflowUrl}/cases.csv`, {
        headers: { Authorization: `Bearer ${await user.getIdToken()}` },
      });
      if (!response.ok) throw new Error(`Case history export returned ${response.status}`);
      return response.text();
    },
    async getAuditLog() {
      const response = await workflowRequest<{ logs: Awaited<ReturnType<OfficerWorkflowRepository['getAuditLog']>> }>(
        '/audit',
        'GET'
      );
      return response.logs;
    },
  };

  const adminSettings = {
    async getSettings() {
      await ensureAuth();
      const snapshot = await getDoc(doc(db, 'appConfig', 'public'));
      if (!snapshot.exists()) return DEFAULT_ADMIN_SETTINGS;
      return validateAdminSettings(snapshot.data());
    },
    async saveSettings(settings: Parameters<typeof validateAdminSettings>[0]) {
      await ensureAuth();
      await setDoc(doc(db, 'appConfig', 'public'), {
        ...validateAdminSettings(settings),
        updatedAt: serverTimestamp(),
      });
    },
  };

  const ponds: PondRepository = {
    listDevices() {
      return demoDevices;
    },
    async connectDevice(deviceId) {
      const device = demoDevices.find((item) => item.id === deviceId);
      if (!device) throw new Error(`Unknown Firebase demo device: ${deviceId}`);
      return device;
    },
    async getLatestReading(farmId, pondId) {
      await ensureAuth();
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
      await ensureAuth();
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
      let unsubscribe: (() => void) | undefined;
      let cancelled = false;
      void ensureAuth()
        .then(() => {
          if (cancelled) return;
          const q = query(
            collection(db, 'farms', farmId, 'readings'),
            where('pondId', '==', pondId),
            orderBy('timestamp', 'desc'),
            limit(1)
          );
          unsubscribe = onSnapshot(q, (snap) => {
            if (!snap.empty) {
              const d = snap.docs[0];
              cb({ id: d.id, ...(d.data() as Omit<PondReading, 'id'>) });
            }
          }, (error) => {
            console.error('Pond readings subscription failed', error.code);
          });
        })
        .catch((error: unknown) => {
          console.error('Pond readings authentication failed', error instanceof Error ? error.message : 'unknown error');
        });
      return () => {
        cancelled = true;
        unsubscribe?.();
      };
    },
  };

  const reports: ReportRepository = {
    async listReports(farmId) {
      await ensureAuth();
      const user = auth.currentUser;
      if (!user) throw new Error('Authentication is required to load farmer reports.');
      const { claims } = await getIdTokenResult(user);
      const queued = await getQueuedReports().catch(() => []);
      let q;
      if (claims.role === 'farmer' && typeof claims.farmId === 'string') {
        if (farmId && farmId !== claims.farmId) throw new Error('Farm reports are only available to their registered owner.');
        q = query(
          collection(db, 'reports'),
          where('farmId', '==', claims.farmId),
          where('ownerUid', '==', user.uid),
          orderBy('timestamp', 'desc')
        );
      } else if (claims.role === 'officer' || claims.role === 'admin') {
        q = farmId
          ? query(collection(db, 'reports'), where('farmId', '==', farmId), orderBy('timestamp', 'desc'))
          : query(collection(db, 'reports'), orderBy('timestamp', 'desc'));
      } else {
        throw new Error('The signed-in account does not have a report-reading role.');
      }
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

      await ensureAuth();
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Farmer authentication is required to submit a report.');
      const tokenResult = await getIdTokenResult(currentUser);
      if (tokenResult.claims.role !== 'farmer' || tokenResult.claims.farmId !== input.farmId) {
        throw new Error('The signed-in account is not authorized to report for this farm.');
      }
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

      const response = await workflowRequest<{ id: string }>('/reports', 'POST', {
        pondId: input.pondId,
        timestamp: input.timestamp,
        mortality: input.mortality,
        mortalityCount: input.mortalityCount,
        feeding: input.feeding,
        signs: input.signs,
        photoUrl: photoUrl ?? null,
        voiceNoteUrl: voiceNoteUrl ?? null,
        voiceTranscript: input.voiceTranscript ?? null,
        language: input.language,
      });

      return { ...input, id: response.id, photoUrl, voiceNoteUrl, syncStatus: 'synced' };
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
    await ensureAuth();
    const user = auth.currentUser;
    if (!user) throw new Error('Authentication is required to load farm data.');
    const { claims } = await getIdTokenResult(user);
    const role = claims.role;
    let docs;
    if (role === 'officer' || role === 'admin') {
      const snap = await getDocs(collection(db, 'farms'));
      docs = snap.docs;
    } else if (role === 'farmer' && typeof claims.farmId === 'string') {
      const snap = await getDoc(doc(db, 'farms', claims.farmId));
      docs = snap.exists() ? [snap] : [];
    } else {
      throw new Error('The signed-in account does not have a farm-data role.');
    }
    return docs.map((d) => {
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
    async getNearbySummary(_farmId, radiusKm = CLUSTER_RADIUS_KM): Promise<NearbySummary> {
      await ensureAuth();
      return workflowRequest<NearbySummary>(
        `/nearby-summary?radiusKm=${encodeURIComponent(String(radiusKm))}`,
        'GET'
      );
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
      await ensureAuth();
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
      return workflowRequest<EvaluationMetrics>('/evaluate', 'POST', { simulate_gap: simulateGap });
    },
  };

  return {
    auth: authentication,
    ponds,
    reports,
    alerts,
    clusters,
    workflow,
    adminSettings,
    classifier: new RuleBasedHealthClassifier(),
    mode: 'firebase',
  };
}
