import { CLUSTER_RADIUS_KM, DEFAULT_FARM_CENTER, DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import {
  DEFAULT_REMEDIES,
  generate14DayHistory,
  generateSeededClusters,
  generateSeededFarms,
  generateSeededReports,
  haversineKm,
} from '../data/mockSeed';
import type {
  AppRole,
  AlertRepository,
  AuthRepository,
  AquaSentryRepositories,
  ClusterRepository,
  OfficerWorkflowRepository,
  PondRepository,
  ReportRepository,
} from './types';
import { DEFAULT_ADMIN_SETTINGS, validateAdminSettings } from '../services/adminSettings';
import { RuleBasedHealthClassifier } from '../services/classifier';
import {
  enqueueOfflineReport,
  getQueuedReports,
  removeQueuedReport,
} from '../services/offlineQueue';
import { runEvaluation as runBrowserEvaluation } from '../services/outbreak';
import {
  isSerialSupported,
  openSerialSensor,
  type SerialSensorHandle,
} from '../services/serialDevice';
import type {
  DeviceInfo,
  Farm,
  FarmerReport,
  NearbySummary,
  OutbreakCluster,
  PondReading,
  RemedyItem,
  RiskLevel,
} from '../types/domain';

const TICK_MS = 3000;
const LIVE_BUFFER_SIZE = 1200;
const CHART_POINTS = 160;

export const SIM_DEVICES: DeviceInfo[] = [
  {
    id: 'node-a1',
    name: 'AquaNode ESP32 · A1',
    kind: 'node',
    pondId: DEFAULT_POND_ID,
    pondLabel: 'Pond A1',
    firmware: 'v1.2.0',
  },
  {
    id: 'node-b2',
    name: 'AquaNode ESP32 · B2',
    kind: 'node',
    pondId: 'pond-B2',
    pondLabel: 'Pond B2',
    firmware: 'v1.2.0',
  },
  {
    id: 'node-c3',
    name: 'AquaNode ESP32 · C3',
    kind: 'node',
    pondId: 'pond-C3',
    pondLabel: 'Pond C3',
    firmware: 'v1.1.4',
  },
];

// A1 reads healthy, B2 sits in the watch band, C3 is in the high-risk band.
const DEVICE_OFFSETS: Record<
  string,
  { temp: number; ph: number; tds: number; sal: number; doxy: number }
> = {
  'node-a1': { temp: 0, ph: 0, tds: 0, sal: 0, doxy: 0 },
  'node-b2': { temp: 4.1, ph: 0.9, tds: 410, sal: 3.5, doxy: -1.1 },
  'node-c3': { temp: 5.6, ph: -0.7, tds: 900, sal: 9, doxy: -2.1 },
};
const NO_OFFSET = { temp: 0, ph: 0, tds: 0, sal: 0, doxy: 0 };

function downsample<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  const stride = Math.ceil(items.length / max);
  const out = items.filter((_, i) => i % stride === 0);
  const last = items[items.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

class MockSimulationEngine {
  farms: Farm[] = generateSeededFarms();
  reports: FarmerReport[] = generateSeededReports(this.farms);
  clusters: OutbreakCluster[] = generateSeededClusters(this.farms);
  remedies: RemedyItem[] = DEFAULT_REMEDIES.map((r) => ({ ...r }));

  anomalyInjected = false;
  dataGapSimulated = false;

  activeDevice: DeviceInfo = SIM_DEVICES[0];
  private seedHistory: PondReading[] = this.buildSeed(SIM_DEVICES[0]);
  private live: PondReading[] = [];
  private walk = this.walkFromSeed();
  private hardware: SerialSensorHandle | null = null;
  private listeners = new Set<(r: PondReading) => void>();
  private deviceListeners = new Set<(d: DeviceInfo | null) => void>();
  connected = false;
  private timerId: number | null = null;

  constructor() {
    this.startTicker();
  }

  private buildSeed(device: DeviceInfo): PondReading[] {
    const off = DEVICE_OFFSETS[device.id] ?? NO_OFFSET;
    return generate14DayHistory(DEFAULT_FARM_ID, device.pondId).map((r) => ({
      ...r,
      deviceId: device.id,
      temperature: Number((r.temperature + off.temp).toFixed(1)),
      ph: Number((r.ph + off.ph).toFixed(2)),
      tds: Math.round(r.tds + off.tds),
      salinity: Number((r.salinity + off.sal).toFixed(1)),
      dissolvedOxygen:
        r.dissolvedOxygen === undefined
          ? undefined
          : Number((r.dissolvedOxygen + off.doxy).toFixed(2)),
    }));
  }

  private walkFromSeed() {
    const last = this.seedHistory[this.seedHistory.length - 1];
    return { temp: last.temperature, ph: last.ph, tds: last.tds, sal: last.salinity };
  }

  private startTicker() {
    if (typeof window === 'undefined') return;
    if (this.timerId !== null) window.clearInterval(this.timerId);
    this.timerId = window.setInterval(() => this.emitTick(), TICK_MS);
  }

  latest(): PondReading {
    return this.live[this.live.length - 1] ?? this.seedHistory[this.seedHistory.length - 1];
  }

  history(hours: number): PondReading[] {
    const cutoff = Date.now() - hours * 3600 * 1000;
    const liveStart = this.live.length ? new Date(this.live[0].timestamp).getTime() : Infinity;
    const merged = [
      ...this.seedHistory.filter((r) => {
        const t = new Date(r.timestamp).getTime();
        return t >= cutoff && t < liveStart;
      }),
      ...this.live.filter((r) => new Date(r.timestamp).getTime() >= cutoff),
    ];
    return downsample(merged, CHART_POINTS);
  }

  injectAnomaly(enabled: boolean) {
    this.anomalyInjected = enabled;
    this.emitTick();
  }

  private publish(reading: PondReading) {
    this.live = [...this.live.slice(-(LIVE_BUFFER_SIZE - 1)), reading];
    this.listeners.forEach((cb) => cb(reading));
  }

  emitTick() {
    if (!this.connected || this.hardware) return;
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const diurnal = Math.sin(((hour - 6) / 24) * Math.PI * 2);
    const jitter = (scale: number) => (Math.random() - 0.5) * scale;
    const off = DEVICE_OFFSETS[this.activeDevice.id] ?? NO_OFFSET;

    const target = this.anomalyInjected
      ? { temp: 33.4, ph: 6.95, tds: 2180, sal: 27.2 }
      : {
          temp: 28.5 + off.temp + diurnal * 0.9,
          ph: 7.8 + off.ph + diurnal * 0.12,
          tds: 1240 + off.tds,
          sal: 18.5 + off.sal,
        };
    const pull = this.anomalyInjected ? 0.4 : 0.15;
    const w = this.walk;
    w.temp += (target.temp - w.temp) * pull + jitter(0.16);
    w.ph += (target.ph - w.ph) * pull + jitter(0.04);
    w.tds += (target.tds - w.tds) * pull + jitter(22);
    w.sal += (target.sal - w.sal) * pull + jitter(0.22);

    this.publish({
      id: `rd-${Date.now()}`,
      farmId: DEFAULT_FARM_ID,
      pondId: this.activeDevice.pondId,
      timestamp: now.toISOString(),
      temperature: Number(w.temp.toFixed(1)),
      ph: Number(w.ph.toFixed(2)),
      tds: Math.max(600, Math.round(w.tds)),
      salinity: Math.max(5, Number(w.sal.toFixed(1))),
      turbidity: Number((26 + jitter(3)).toFixed(1)),
      dissolvedOxygen: Number(
        (this.anomalyInjected ? 3.4 : 5.7 + off.doxy + jitter(0.2)).toFixed(2)
      ),
      simulated: true,
      deviceId: this.activeDevice.id,
    });
  }

  private async releaseHardware() {
    const handle = this.hardware;
    this.hardware = null;
    await handle?.close();
  }

  async connectDevice(deviceId: string): Promise<DeviceInfo> {
    const device = SIM_DEVICES.find((d) => d.id === deviceId);
    if (!device) throw new Error(`Unknown device ${deviceId}`);
    await new Promise((r) => setTimeout(r, 900));
    await this.releaseHardware();
    this.activeDevice = device;
    this.connected = true;
    this.seedHistory = this.buildSeed(device);
    this.live = [];
    this.walk = this.walkFromSeed();
    this.emitTick();
    this.deviceListeners.forEach((cb) => cb(device));
    return device;
  }

  async disconnectDevice(): Promise<void> {
    await this.releaseHardware();
    this.connected = false;
    this.live = [];
    this.deviceListeners.forEach((cb) => cb(null));
  }

  async connectUsbSensor(): Promise<DeviceInfo> {
    if (!isSerialSupported()) throw new Error('Web Serial is not supported in this browser');
    const usbDevice: DeviceInfo = {
      id: 'usb-serial',
      name: 'USB sensor node',
      kind: 'usb',
      pondId: this.activeDevice.pondId,
      pondLabel: this.activeDevice.pondLabel,
    };
    const handle = await openSerialSensor(
      (sample) => {
        this.publish({
          id: `hw-${Date.now()}`,
          farmId: DEFAULT_FARM_ID,
          pondId: usbDevice.pondId,
          timestamp: new Date().toISOString(),
          ...sample,
          simulated: false,
          deviceId: usbDevice.id,
        });
      },
      () => {
        this.hardware = null;
        this.connected = false;
        this.live = [];
        this.deviceListeners.forEach((cb) => cb(null));
      }
    );
    await this.releaseHardware();
    this.hardware = handle;
    this.connected = true;
    this.live = [];
    this.activeDevice = usbDevice;
    this.deviceListeners.forEach((cb) => cb(usbDevice));
    return usbDevice;
  }

  subscribe(cb: (r: PondReading) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  subscribeDevice(cb: (d: DeviceInfo | null) => void): () => void {
    this.deviceListeners.add(cb);
    return () => {
      this.deviceListeners.delete(cb);
    };
  }
}

export function createMockRepositories(): AquaSentryRepositories {
  const engine = new MockSimulationEngine();

  const ponds: PondRepository = {
    async getLatestReading() {
      return engine.latest();
    },
    async getReadingHistory(_farmId, _pondId, hours) {
      return engine.history(hours);
    },
    subscribeLatestReading(_farmId, _pondId, cb) {
      return engine.subscribe(cb);
    },
    injectAnomaly(enabled) {
      engine.injectAnomaly(enabled);
    },
    listDevices() {
      return SIM_DEVICES;
    },
    getActiveDevice() {
      return engine.connected ? engine.activeDevice : null;
    },
    connectDevice(deviceId) {
      return engine.connectDevice(deviceId);
    },
    disconnectDevice() {
      return engine.disconnectDevice();
    },
    connectUsbSensor() {
      return engine.connectUsbSensor();
    },
    isUsbSupported() {
      return isSerialSupported();
    },
    subscribeDevice(cb) {
      return engine.subscribeDevice(cb);
    },
  };

  const reports: ReportRepository = {
    async listReports(farmId) {
      const queued = await getQueuedReports().catch(() => []);
      const combined = [...queued, ...engine.reports];
      const filtered = farmId ? combined.filter((r) => r.farmId === farmId) : combined;
      return filtered.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    },
    async submitReport(input) {
      const id = `rep-${Date.now()}`;
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      const item: FarmerReport = {
        ...input,
        id,
        syncStatus: isOnline ? 'synced' : 'queued',
      };
      if (!isOnline) {
        await enqueueOfflineReport(item);
        return item;
      }
      engine.reports = [item, ...engine.reports];
      return item;
    },
    async syncOfflineQueue() {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
      const queued = await getQueuedReports().catch(() => []);
      for (const item of queued) {
        const synced: FarmerReport = { ...item, syncStatus: 'synced' };
        engine.reports = [synced, ...engine.reports.filter((r) => r.id !== item.id)];
        await removeQueuedReport(item.id);
      }
      return queued.length;
    },
  };

  const alerts: AlertRepository = {
    async getNearbySummary(farmId, radiusKm = CLUSTER_RADIUS_KM): Promise<NearbySummary> {
      const centerFarm = engine.farms.find((f) => f.id === farmId) ?? engine.farms[0];
      const center = centerFarm?.location ?? DEFAULT_FARM_CENTER;
      const nearby = engine.farms.filter(
        (f) => f.id !== centerFarm.id && haversineKm(center, f.location) <= radiusKm
      );
      return {
        radiusKm,
        highRiskCount: nearby.filter((f) => f.riskLevel === 'high').length,
        watchCount: nearby.filter((f) => f.riskLevel === 'watch').length,
        healthyCount: nearby.filter((f) => f.riskLevel === 'healthy').length,
        farms: nearby,
        clusters: engine.clusters,
      };
    },
    async getAllFarms() {
      return engine.farms;
    },
    async getRemedies(riskLevel: RiskLevel) {
      // Prioritize items based on risk level while keeping the 4 illustrated actions
      return engine.remedies.map((item) => ({
        ...item,
        subtitleEn:
          riskLevel === 'high' && item.id === 'rem-feed'
            ? 'URGENT: Cut feed by 50% immediately'
            : item.subtitleEn,
      }));
    },
    async toggleRemedyDone(remedyId, done) {
      engine.remedies = engine.remedies.map((r) => (r.id === remedyId ? { ...r, done } : r));
    },
  };

  const clusters: ClusterRepository = {
    async getClusters(dayOffset = 14) {
      if (engine.dataGapSimulated) {
        // Explicit gap rule: missing/late reports NEVER create new false clusters;
        // existing cluster confidence drops to reduced_data_gap
        return engine.clusters.map((c) => ({ ...c, confidence: 'reduced_data_gap' }));
      }
      if (dayOffset < 10) {
        return [];
      }
      return engine.clusters;
    },
    async getFarmsAtDay(dayOffset) {
      // Simulate outbreak progression across days 1..14
      return engine.farms.map((f, idx) => {
        if (engine.dataGapSimulated && idx % 3 === 0 && f.id !== DEFAULT_FARM_ID) {
          return { ...f, signalStrength: 0.05 };
        }
        if (dayOffset < 8 && f.riskLevel === 'high') {
          return { ...f, riskLevel: 'healthy', signalStrength: 0.12 };
        }
        if (dayOffset >= 8 && dayOffset < 11 && f.riskLevel === 'high') {
          return { ...f, riskLevel: 'watch', signalStrength: 0.48 };
        }
        return f;
      });
    },
    setDataGapSimulation(enabled) {
      engine.dataGapSimulated = enabled;
    },
    async runEvaluation(simulateGap) {
      // Yield once so the UI can paint its running state before the synchronous replay starts.
      await new Promise((r) => setTimeout(r, 30));
      return runBrowserEvaluation(
        simulateGap ? { silentFraction: 0.3, lateReportHours: 12 } : undefined
      );
    },
  };

  const workflowUnavailable = async (): Promise<never> => {
    throw new Error('Investigator actions require VITE_DATA_MODE=firebase and the Firebase Functions emulator.');
  };
  let mockRole: AppRole | null = null;
  const authListeners = new Set<(role: AppRole | null) => void>();
  const publishMockRole = () => authListeners.forEach((listener) => listener(mockRole));
  const mockAccounts: Record<AppRole, string> = {
    farmer: 'farmer@aquasentry.demo',
    officer: 'officer@aquasentry.demo',
    admin: 'admin@aquasentry.demo',
  };
  const auth: AuthRepository = {
    subscribe(callback) {
      authListeners.add(callback);
      callback(mockRole);
      return () => authListeners.delete(callback);
    },
    async signIn(email, password, expectedRole) {
      if (password !== 'demo-password') throw new Error('Invalid email or password.');
      const role = (Object.keys(mockAccounts) as AppRole[]).find(
        (accountRole) => mockAccounts[accountRole] === email
      );
      if (!role) throw new Error('Invalid email or password.');
      if (role !== expectedRole) throw new Error(`This account does not have ${expectedRole} access.`);
      mockRole = role;
      publishMockRole();
      return role;
    },
    async signOut() {
      mockRole = null;
      publishMockRole();
    },
  };
  const workflow: OfficerWorkflowRepository = {
    async getClusters() {
      return workflowUnavailable();
    },
    async assignVisit() {
      return workflowUnavailable();
    },
    async recordLabResult() {
      return workflowUnavailable();
    },
    async closeCase() {
      return workflowUnavailable();
    },
    async sendTeluguAdvisory() {
      return workflowUnavailable();
    },
    async exportCaseHistory() {
      return workflowUnavailable();
    },
    async getAuditLog() {
      return workflowUnavailable();
    },
  };
  const adminSettings = {
    async getSettings() {
      const saved = window.localStorage.getItem('aquasentry_admin_settings');
      return saved ? validateAdminSettings(JSON.parse(saved)) : DEFAULT_ADMIN_SETTINGS;
    },
    async saveSettings(settings: Parameters<typeof validateAdminSettings>[0]) {
      window.localStorage.setItem(
        'aquasentry_admin_settings',
        JSON.stringify(validateAdminSettings(settings))
      );
    },
  };

  return {
    auth,
    ponds,
    reports,
    alerts,
    clusters,
    workflow,
    adminSettings,
    classifier: new RuleBasedHealthClassifier(),
    mode: 'mock',
  };
}
