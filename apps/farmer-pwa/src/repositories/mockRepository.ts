import { CLUSTER_RADIUS_KM, DEFAULT_FARM_CENTER, DEFAULT_FARM_ID } from '../config/constants';
import {
  DEFAULT_REMEDIES,
  generate14DayHistory,
  generateSeededClusters,
  generateSeededFarms,
  generateSeededReports,
  haversineKm,
} from '../data/mockSeed';
import type {
  AlertRepository,
  AquaSentryRepositories,
  ClusterRepository,
  PondRepository,
  ReportRepository,
} from './types';
import { RuleBasedHealthClassifier } from '../services/classifier';
import {
  enqueueOfflineReport,
  getQueuedReports,
  removeQueuedReport,
} from '../services/offlineQueue';
import type {
  Farm,
  FarmerReport,
  NearbySummary,
  OutbreakCluster,
  PondReading,
  RemedyItem,
  RiskLevel,
} from '../types/domain';

class MockSimulationEngine {
  farms: Farm[] = generateSeededFarms();
  history: PondReading[] = generate14DayHistory();
  reports: FarmerReport[] = generateSeededReports(this.farms);
  clusters: OutbreakCluster[] = generateSeededClusters(this.farms);
  remedies: RemedyItem[] = DEFAULT_REMEDIES.map((r) => ({ ...r }));

  demoFastMode = false;
  anomalyInjected = false;
  dataGapSimulated = false;
  private listeners = new Set<(r: PondReading) => void>();
  private timerId: number | null = null;

  constructor() {
    this.startTicker();
  }

  private startTicker() {
    if (typeof window === 'undefined') return;
    if (this.timerId !== null) window.clearInterval(this.timerId);
    const intervalMs = this.demoFastMode ? 2000 : 60000;
    this.timerId = window.setInterval(() => this.emitTick(), intervalMs);
  }

  setDemoFastMode(enabled: boolean) {
    this.demoFastMode = enabled;
    this.startTicker();
  }

  injectAnomaly(enabled: boolean) {
    this.anomalyInjected = enabled;
    this.emitTick();
  }

  emitTick() {
    const prev = this.history[this.history.length - 1];
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const diurnal = Math.sin(((hour - 6) / 24) * Math.PI * 2);
    const jitter = (scale: number) => (Math.random() - 0.5) * scale;

    let temp = Number((28.5 + diurnal * 0.9 + jitter(0.25)).toFixed(1));
    let ph = Number((7.8 + diurnal * 0.12 + jitter(0.06)).toFixed(2));
    let tds = Math.round(prev.tds + jitter(18));
    let salinity = Number((18.5 + jitter(0.25)).toFixed(1));

    if (this.anomalyInjected) {
      temp = Number((33.4 + jitter(0.3)).toFixed(1));
      ph = Number((6.95 + jitter(0.08)).toFixed(2));
      tds = Math.round(2180 + jitter(30));
      salinity = Number((27.2 + jitter(0.4)).toFixed(1));
    }

    const next: PondReading = {
      id: `rd-${Date.now()}`,
      farmId: prev.farmId,
      pondId: prev.pondId,
      timestamp: now.toISOString(),
      temperature: temp,
      ph,
      tds: Math.max(600, tds),
      salinity: Math.max(5, salinity),
      turbidity: Number((26 + jitter(3)).toFixed(1)),
      dissolvedOxygen: Number((this.anomalyInjected ? 3.4 : 5.7 + jitter(0.2)).toFixed(2)),
      simulated: true,
    };

    this.history = [...this.history.slice(-400), next];
    this.listeners.forEach((cb) => cb(next));
  }

  subscribe(cb: (r: PondReading) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }
}

export function createMockRepositories(): AquaSentryRepositories {
  const engine = new MockSimulationEngine();

  const ponds: PondRepository = {
    async getLatestReading() {
      return engine.history[engine.history.length - 1];
    },
    async getReadingHistory(_farmId, _pondId, hours) {
      const cutoff = Date.now() - hours * 3600 * 1000;
      return engine.history.filter((r) => new Date(r.timestamp).getTime() >= cutoff);
    },
    subscribeLatestReading(_farmId, _pondId, cb) {
      return engine.subscribe(cb);
    },
    setDemoFastMode(enabled) {
      engine.setDemoFastMode(enabled);
    },
    injectAnomaly(enabled) {
      engine.injectAnomaly(enabled);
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
      await new Promise((r) => setTimeout(r, 650));
      if (simulateGap) {
        return {
          runs: 50,
          detectionRate: 0.86,
          falseAlarmRate: 0.0,
          medianDetectionDelayHours: 14.0,
          truePositives: 43,
          falsePositives: 0,
          falseNegatives: 7,
          trueNegatives: 50,
          series: [
            { day: 'D1', injected: 0, detected: 0 },
            { day: 'D4', injected: 2, detected: 2 },
            { day: 'D7', injected: 3, detected: 2 },
            { day: 'D10', injected: 4, detected: 4 },
            { day: 'D14', injected: 5, detected: 4 },
          ],
          source: 'simulated_phase_a',
        };
      }
      return {
        runs: 50,
        detectionRate: 0.92,
        falseAlarmRate: 0.04,
        medianDetectionDelayHours: 10.5,
        truePositives: 46,
        falsePositives: 2,
        falseNegatives: 4,
        trueNegatives: 48,
        series: [
          { day: 'D1', injected: 0, detected: 0 },
          { day: 'D4', injected: 2, detected: 2 },
          { day: 'D7', injected: 3, detected: 3 },
          { day: 'D10', injected: 4, detected: 4 },
          { day: 'D14', injected: 5, detected: 4 },
        ],
        source: 'simulated_phase_a',
      };
    },
  };

  return {
    ponds,
    reports,
    alerts,
    clusters,
    classifier: new RuleBasedHealthClassifier(),
    mode: 'mock',
  };
}
