import type {
  DeviceInfo,
  DiseaseRiskAssessment,
  EvaluationMetrics,
  Farm,
  FarmerReport,
  NearbySummary,
  OutbreakCluster,
  PondReading,
  RemedyItem,
  ShrimpSign,
} from '../types/domain';
import type { AdminSettings } from '../services/adminSettings';

export interface PondRepository {
  getLatestReading(farmId: string, pondId: string): Promise<PondReading>;
  getReadingHistory(farmId: string, pondId: string, hours: number): Promise<PondReading[]>;
  subscribeLatestReading(
    farmId: string,
    pondId: string,
    cb: (reading: PondReading) => void
  ): () => void;
  injectAnomaly?(enabled: boolean): void;
  listDevices?(): DeviceInfo[];
  getActiveDevice?(): DeviceInfo | null;
  connectDevice?(deviceId: string): Promise<DeviceInfo>;
  disconnectDevice?(): Promise<void>;
  connectUsbSensor?(): Promise<DeviceInfo>;
  isUsbSupported?(): boolean;
  subscribeDevice?(cb: (device: DeviceInfo | null) => void): () => void;
}

export interface ReportRepository {
  listReports(farmId?: string): Promise<FarmerReport[]>;
  submitReport(report: Omit<FarmerReport, 'id' | 'syncStatus'>): Promise<FarmerReport>;
  syncOfflineQueue(): Promise<number>;
}

export interface AlertRepository {
  getNearbySummary(farmId: string, radiusKm: number): Promise<NearbySummary>;
  getAllFarms(): Promise<Farm[]>;
  getRemedies(riskLevel: 'healthy' | 'watch' | 'high'): Promise<RemedyItem[]>;
  toggleRemedyDone(remedyId: string, done: boolean): Promise<void>;
}

export interface ClusterRepository {
  getClusters(dayOffset?: number): Promise<OutbreakCluster[]>;
  getFarmsAtDay(dayOffset: number): Promise<Farm[]>;
  runEvaluation(simulateGap: boolean): Promise<EvaluationMetrics>;
  setDataGapSimulation?(enabled: boolean): void;
}

export interface OfficerAuditRecord {
  id: string;
  actorUid: string;
  role: 'officer' | 'admin' | 'farmer' | 'system';
  action: string;
  resourceId: string | null;
  occurredAt: string | null;
}

export type AppRole = 'farmer' | 'officer' | 'admin';

export interface AuthRepository {
  subscribe(callback: (role: AppRole | null) => void): () => void;
  signIn(email: string, password: string, expectedRole: AppRole): Promise<AppRole>;
  signOut(): Promise<void>;
}

export interface AdminSettingsRepository {
  getSettings(): Promise<AdminSettings>;
  saveSettings(settings: AdminSettings): Promise<void>;
}

export interface OfficerWorkflowRepository {
  getClusters(): Promise<OutbreakCluster[]>;
  assignVisit(clusterId: string, assignedTo: string, visitAt: string): Promise<void>;
  recordLabResult(clusterId: string, result: string): Promise<void>;
  closeCase(clusterId: string, reason: string): Promise<void>;
  sendTeluguAdvisory(clusterId: string, messageTe: string): Promise<{ recipientCount: number }>;
  exportCaseHistory(): Promise<string>;
  getAuditLog(): Promise<OfficerAuditRecord[]>;
}

export interface HealthClassifier {
  assess(input: {
    reading: PondReading;
    signs: ShrimpSign[];
    nearbyHighRiskCount: number;
    imageDataUrl?: string;
  }): Promise<DiseaseRiskAssessment>;
}

export interface AquaSentryRepositories {
  auth: AuthRepository;
  ponds: PondRepository;
  reports: ReportRepository;
  alerts: AlertRepository;
  clusters: ClusterRepository;
  workflow: OfficerWorkflowRepository;
  adminSettings: AdminSettingsRepository;
  classifier: HealthClassifier;
  mode: 'mock' | 'firebase';
}
