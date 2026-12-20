export type Language = 'en' | 'te' | 'hi';

export type RiskLevel = 'healthy' | 'watch' | 'high';

export type MortalityLevel = 'none' | 'few' | 'many';
export type FeedingLevel = 'normal' | 'slightly_less' | 'much_less';

export type ShrimpSign =
  | 'white_spots'
  | 'red_body'
  | 'loose_shell'
  | 'surface_swimming'
  | 'empty_gut'
  | 'black_gills';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface PondReading {
  id: string;
  farmId: string;
  pondId: string;
  timestamp: string; // ISO-8601
  temperature: number; // °C
  ph: number;
  tds: number; // ppm
  salinity: number; // ppt
  turbidity?: number; // NTU
  dissolvedOxygen?: number; // mg/L
  simulated?: boolean;
  deviceId?: string;
}

export interface DeviceInfo {
  id: string;
  name: string;
  kind: 'node' | 'usb';
  pondId: string;
  pondLabel: string;
  firmware?: string;
}

export interface Farm {
  id: string;
  name: string;
  nameTe: string;
  nameHi?: string;
  ownerName: string;
  ownerNameTe: string;
  ownerNameHi?: string;
  village: string;
  villageTe: string;
  villageHi?: string;
  location: GeoPoint;
  pondCount: number;
  riskLevel: RiskLevel;
  reportingRate: number; // 0..1 baseline for gap logic
  lastReportAt?: string;
  signalStrength: number; // 0..1 for R2 map
}

export interface FarmerReport {
  id: string;
  farmId: string;
  pondId: string;
  timestamp: string;
  mortality: MortalityLevel;
  mortalityCount: number;
  feeding: FeedingLevel;
  signs: ShrimpSign[];
  photoDataUrl?: string;
  photoUrl?: string;
  voiceNoteDataUrl?: string;
  voiceNoteUrl?: string;
  voiceTranscript?: string;
  location: GeoPoint;
  syncStatus: 'synced' | 'queued';
  language: Language;
}

export interface DiseaseRiskAssessment {
  possibleDisease: string;
  possibleDiseaseTe: string;
  possibleDiseaseHi?: string;
  code: 'WSSV' | 'EMS' | 'VIBRIO' | 'LOW_STRESS';
  riskLevel: RiskLevel;
  score: number; // 0..100
  reasons: Array<{
    icon: 'water' | 'shrimp' | 'cluster' | 'feed';
    textEn: string;
    textTe: string;
    textHi?: string;
  }>;
  modelSource: 'rule_fusion' | 'image_adapter';
  imageThumbnail?: string;
}

export type SignalKind = 'mortality' | 'feeding' | 'ph' | 'temperature';

export interface ClusterFarmDetail {
  farmId: string;
  name: string;
  nameTe: string;
  nameHi: string;
  signals: SignalKind[];
}

export interface OutbreakCluster {
  id: string;
  windowStart: string;
  windowEnd: string;
  center: GeoPoint;
  radiusKm: number;
  severity: RiskLevel;
  contributingFarmIds: string[];
  signals: {
    mortalityUpFarms: number;
    feedingDropFarms: number;
    phDriftFarms: number;
    tempAnomalyFarms: number;
  };
  recommendedActionEn: string;
  recommendedActionTe: string;
  recommendedActionHi?: string;
  contributingFarms?: ClusterFarmDetail[];
  confidence: 'high' | 'medium' | 'reduced_data_gap';
}

export interface NearbySummary {
  radiusKm: number;
  highRiskCount: number;
  watchCount: number;
  healthyCount: number;
  farms: Farm[];
  clusters: OutbreakCluster[];
  advisories?: Array<{
    id: string;
    clusterId: string;
    messageTe: string;
    createdAt: string | null;
  }>;
}

export interface RemedyItem {
  id: string;
  titleEn: string;
  titleTe: string;
  subtitleEn: string;
  subtitleTe: string;
  titleHi?: string;
  subtitleHi?: string;
  imageKind: 'water' | 'feed' | 'aeration' | 'biosecurity';
  done: boolean;
}

export interface EvaluationMetrics {
  runs: number;
  detectionRate: number; // 0..1
  falseAlarmRate: number; // 0..1
  medianDetectionDelayHours: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  series: Array<{
    day: string;
    injected: number;
    detected: number;
  }>;
  source: 'simulated_phase_a' | 'analytics_api' | 'browser_st_dbscan';
  params?: {
    spatialEpsKm: number;
    temporalEpsHours: number;
    minSamples: number;
    minDistinctFarms: number;
  };
  delayHoursSamples?: number[];
  positiveRuns?: number;
  negativeRuns?: number;
  silentFraction?: number;
  lateReportHours?: number;
}
