import { mulberry32, VILLAGES } from '../data/mockSeed';
import type { ClusterFarmDetail, EvaluationMetrics, OutbreakCluster, SignalKind } from '../types/domain';

/**
 * In-browser R2 outbreak engine: ST-DBSCAN (haversine distance + temporal constraint),
 * reporting-gap handling and a seeded simulator with injected outbreaks.
 * Mirrors analytics/aquasentry_analytics/clustering.py so results are comparable.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const EARTH_RADIUS_KM = 6371;
export const REGION_CENTER = { lat: 16.5449, lng: 81.5212 };
export const SIM_START = Date.UTC(2026, 11, 1);

export interface SignalEvent {
  id: string;
  farmId: string;
  lat: number;
  lng: number;
  eventTime: number;
  ingestedTime: number;
  mortalityUp: boolean;
  feedingDrop: boolean;
  phDrift: boolean;
  tempAnomaly: boolean;
  severity: number;
}

export function isAbnormal(e: SignalEvent): boolean {
  return e.mortalityUp || e.feedingDrop || e.phDrift || e.tempAnomaly || e.severity >= 0.55;
}

export interface SimFarm {
  id: string;
  name: string;
  nameTe: string;
  nameHi: string;
  village: string;
  lat: number;
  lng: number;
  baseline: number;
}

export interface GroundTruth {
  injected: boolean;
  epicenterFarmId?: string;
  onsetTime?: number;
  affectedFarmIds: string[];
}

export interface SimScenario {
  farms: SimFarm[];
  events: SignalEvent[];
  groundTruth: GroundTruth;
  silentFarmIds: string[];
  start: number;
  end: number;
  days: number;
}

export interface ScenarioOptions {
  seed: number;
  injectOutbreak?: boolean;
  days?: number;
  silentFraction?: number;
  lateReportHours?: number;
  noiseProbability?: number;
}

export interface DetectOptions {
  spatialEpsKm: number;
  temporalEpsHours: number;
  minSamples: number;
  minDistinctFarms: number;
  watermarkHours: number;
}

export const DEFAULT_DETECT_OPTIONS: DetectOptions = {
  spatialEpsKm: 3.5,
  temporalEpsHours: 36,
  minSamples: 3,
  minDistinctFarms: 3,
  watermarkHours: 6,
};

export interface GapAnalysis {
  expectedRate: number;
  observedRate: number;
  silentFraction: number;
  lateArrivalsBuffered: number;
  dataGapDetected: boolean;
  confidence: OutbreakCluster['confidence'];
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLng = (lng2 - lng1) * r;
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function generateFarms(rng: () => number, count = 40): SimFarm[] {
  const farms: SimFarm[] = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 0.5 + rng() * 15.5;
    const dLat = (dist * Math.cos(angle)) / 111;
    const dLng = (dist * Math.sin(angle)) / (111 * Math.cos((REGION_CENTER.lat * Math.PI) / 180));
    const village = VILLAGES[i % VILLAGES.length];
    farms.push({
      id: `farm-${String(i + 1).padStart(2, '0')}`,
      name: `${village.en} Pond #${i + 1}`,
      nameTe: `${village.te} చెరువు #${i + 1}`,
      nameHi: `${village.hi} तालाब #${i + 1}`,
      village: village.en,
      lat: Number((REGION_CENTER.lat + dLat).toFixed(5)),
      lng: Number((REGION_CENTER.lng + dLng).toFixed(5)),
      baseline: Number((0.78 + rng() * 0.18).toFixed(2)),
    });
  }
  return farms;
}

export function simulateScenario(opts: ScenarioOptions): SimScenario {
  const {
    seed,
    injectOutbreak = true,
    days = 14,
    silentFraction = 0,
    lateReportHours = 0,
    noiseProbability = 0.008,
  } = opts;
  const rng = mulberry32(seed * 7919 + 13);
  const uniform = (a: number, b: number) => a + (b - a) * rng();

  const farms = generateFarms(rng, 40);
  const start = SIM_START;
  const end = start + days * DAY;

  const silent = new Set<string>();
  if (silentFraction > 0) {
    const shuffled = farms.map((f) => f.id);
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    shuffled.slice(0, Math.round(farms.length * silentFraction)).forEach((id) => silent.add(id));
  }

  const events: SignalEvent[] = [];
  for (let day = 0; day < days; day++) {
    for (const f of farms) {
      if (silent.has(f.id) && day >= days - 2) continue;
      if (rng() > f.baseline) continue;
      const eventTime = start + day * DAY + uniform(6, 18) * HOUR;
      const delayed = silent.has(f.id) || lateReportHours > 0;
      const ingestedTime = eventTime + (delayed ? lateReportHours * HOUR : 0.1 * HOUR);
      const noisy = rng() < noiseProbability;
      events.push({
        id: `ev-b-${f.id}-${day}`,
        farmId: f.id,
        lat: f.lat,
        lng: f.lng,
        eventTime,
        ingestedTime,
        mortalityUp: noisy && rng() < 0.35,
        feedingDrop: noisy && rng() < 0.45,
        phDrift: noisy && rng() < 0.55,
        tempAnomaly: false,
        severity: noisy ? 0.62 : 0.1,
      });
    }
  }

  let groundTruth: GroundTruth = { injected: false, affectedFarmIds: [] };
  if (injectOutbreak) {
    let bestCenter = farms[0];
    let bestNeighbors: SimFarm[] = [];
    for (const c of farms) {
      const nbrs = farms.filter(
        (f) => !silent.has(f.id) && haversineKm(c.lat, c.lng, f.lat, f.lng) <= 4.2
      );
      if (nbrs.length > bestNeighbors.length) {
        bestNeighbors = nbrs;
        bestCenter = c;
      }
    }
    const onset = start + Math.max(4, days - 5) * DAY + 6 * HOUR;
    const chosen = bestNeighbors.slice(0, 6);
    groundTruth = {
      injected: true,
      epicenterFarmId: bestCenter.id,
      onsetTime: onset,
      affectedFarmIds: chosen.map((f) => f.id),
    };
    chosen.forEach((f, idx) => {
      for (let step = 0; step < 2; step++) {
        const eventTime = onset + (idx * 4.5 + step * 14 + uniform(0, 3)) * HOUR;
        if (eventTime > end) continue;
        events.push({
          id: `ev-ob-${f.id}-${step}`,
          farmId: f.id,
          lat: f.lat,
          lng: f.lng,
          eventTime,
          ingestedTime: eventTime + (lateReportHours > 0 ? lateReportHours : 0.05) * HOUR,
          mortalityUp: step === 1 || idx % 2 === 0,
          feedingDrop: true,
          phDrift: idx % 2 === 1,
          tempAnomaly: step === 1 && idx < 3,
          severity: 0.84,
        });
      }
    });
  }

  events.sort((a, b) => a.eventTime - b.eventTime);
  return { farms, events, groundTruth, silentFarmIds: [...silent], start, end, days };
}

export function assessReportingGaps(
  visible: SignalEvent[],
  farms: SimFarm[],
  ref: number,
  opts: DetectOptions
): GapAnalysis {
  const windowHours = 36;
  const cutoff = ref - windowHours * HOUR;
  const watermarkCutoff = ref - opts.watermarkHours * HOUR;
  const recent = visible.filter((e) => e.eventTime >= cutoff);
  const lateBuffered = visible.filter(
    (e) => (e.ingestedTime - e.eventTime) / HOUR > opts.watermarkHours
  ).length;
  const active = new Set(
    recent.filter((e) => e.eventTime <= watermarkCutoff || isAbnormal(e)).map((e) => e.farmId)
  );
  const observed = active.size / Math.max(1, farms.length);
  const expected = farms.reduce((s, f) => s + f.baseline, 0) / Math.max(1, farms.length);
  const dataGap = observed < Math.max(0.65, expected - 0.14);
  return {
    expectedRate: Number(expected.toFixed(3)),
    observedRate: Number(observed.toFixed(3)),
    silentFraction: Number(Math.max(0, 1 - observed).toFixed(3)),
    lateArrivalsBuffered: lateBuffered,
    dataGapDetected: dataGap,
    confidence: dataGap ? 'reduced_data_gap' : lateBuffered > 3 ? 'medium' : 'high',
  };
}

function dbscan(dist: number[][], eps: number, minSamples: number): number[] {
  const n = dist.length;
  const labels = new Array<number>(n).fill(-2);
  const neighbors = (i: number) => {
    const out: number[] = [];
    for (let j = 0; j < n; j++) if (dist[i][j] <= eps) out.push(j);
    return out;
  };
  let cluster = 0;
  for (let i = 0; i < n; i++) {
    if (labels[i] !== -2) continue;
    const nb = neighbors(i);
    if (nb.length < minSamples) {
      labels[i] = -1;
      continue;
    }
    labels[i] = cluster;
    const queue = [...nb];
    while (queue.length) {
      const j = queue.pop() as number;
      if (labels[j] === -1) labels[j] = cluster;
      if (labels[j] !== -2) continue;
      labels[j] = cluster;
      const nb2 = neighbors(j);
      if (nb2.length >= minSamples) queue.push(...nb2);
    }
    cluster++;
  }
  return labels;
}

export interface DetectionResult {
  clusters: OutbreakCluster[];
  gap: GapAnalysis;
}

/**
 * ST-DBSCAN at a reference time. Only events already ingested by `ref` are visible, so late
 * reports never count early and missing reports are never treated as abnormal evidence.
 */
export function detectAt(
  events: SignalEvent[],
  farms: SimFarm[],
  ref: number,
  options: Partial<DetectOptions> = {}
): DetectionResult {
  const opts = { ...DEFAULT_DETECT_OPTIONS, ...options };
  const visible = events.filter((e) => e.eventTime <= ref && e.ingestedTime <= ref);
  const gap = assessReportingGaps(visible, farms, ref, opts);
  const abnormal = visible.filter(isAbnormal);
  if (abnormal.length < opts.minSamples) return { clusters: [], gap };

  const n = abnormal.length;
  const dist: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(Infinity));
  for (let i = 0; i < n; i++) {
    dist[i][i] = 0;
    for (let j = i + 1; j < n; j++) {
      const dtHours = Math.abs(abnormal[i].eventTime - abnormal[j].eventTime) / HOUR;
      if (dtHours > opts.temporalEpsHours) continue;
      const d = haversineKm(abnormal[i].lat, abnormal[i].lng, abnormal[j].lat, abnormal[j].lng);
      dist[i][j] = d;
      dist[j][i] = d;
    }
  }
  const labels = dbscan(dist, opts.spatialEpsKm, opts.minSamples);
  const farmById = new Map(farms.map((f) => [f.id, f]));
  const clusters: OutbreakCluster[] = [];

  const uniqueLabels = [...new Set(labels.filter((l) => l >= 0))].sort((a, b) => a - b);
  uniqueLabels.forEach((label, idx) => {
    const members = abnormal.filter((_, i) => labels[i] === label);
    const farmFlags = new Map<string, { mort: boolean; feed: boolean; ph: boolean; temp: boolean }>();
    for (const m of members) {
      const cur = farmFlags.get(m.farmId) ?? { mort: false, feed: false, ph: false, temp: false };
      cur.mort ||= m.mortalityUp;
      cur.feed ||= m.feedingDrop;
      cur.ph ||= m.phDrift;
      cur.temp ||= m.tempAnomaly;
      farmFlags.set(m.farmId, cur);
    }
    if (farmFlags.size < opts.minDistinctFarms) return;

    const flags = [...farmFlags.values()];
    const mort = flags.filter((f) => f.mort).length;
    const feed = flags.filter((f) => f.feed).length;
    const ph = flags.filter((f) => f.ph).length;
    const temp = flags.filter((f) => f.temp).length;
    const multi = flags.filter((f) => [f.mort, f.feed, f.ph, f.temp].filter(Boolean).length >= 2).length;

    if (mort === 0 && multi < 2) return;
    if ((gap.dataGapDetected || gap.lateArrivalsBuffered > 5) && mort < 2 && multi < 3) return;

    const cLat = members.reduce((s, m) => s + m.lat, 0) / members.length;
    const cLng = members.reduce((s, m) => s + m.lng, 0) / members.length;
    const radius = Math.max(1.2, ...members.map((m) => haversineKm(cLat, cLng, m.lat, m.lng)));
    const tMin = Math.min(...members.map((m) => m.eventTime));
    const tMax = Math.max(...members.map((m) => m.eventTime));
    const farmIds = [...farmFlags.keys()].sort();
    const details: ClusterFarmDetail[] = farmIds.map((id) => {
      const f = farmFlags.get(id)!;
      const farm = farmById.get(id);
      const signals: SignalKind[] = [];
      if (f.mort) signals.push('mortality');
      if (f.feed) signals.push('feeding');
      if (f.ph) signals.push('ph');
      if (f.temp) signals.push('temperature');
      return {
        farmId: id,
        name: farm?.name ?? id,
        nameTe: farm?.nameTe ?? id,
        nameHi: farm?.nameHi ?? id,
        signals,
      };
    });
    const r1 = radius.toFixed(1);
    const day = new Date(tMax).toISOString().slice(0, 10).replace(/-/g, '');
    clusters.push({
      id: `CLU-ST-${day}-${String(idx + 1).padStart(2, '0')}`,
      windowStart: new Date(tMin).toISOString(),
      windowEnd: new Date(tMax).toISOString(),
      center: { lat: Number(cLat.toFixed(5)), lng: Number(cLng.toFixed(5)) },
      radiusKm: Number(radius.toFixed(2)),
      severity: farmIds.length >= 4 || mort >= 2 ? 'high' : 'watch',
      contributingFarmIds: farmIds,
      contributingFarms: details,
      signals: {
        mortalityUpFarms: mort,
        feedingDropFarms: feed,
        phDriftFarms: ph,
        tempAnomalyFarms: temp,
      },
      recommendedActionEn: `Inspect ${farmIds.length} farms within ${r1} km; advise zero water exchange and rapid WSSV/PCR sampling.`,
      recommendedActionTe: `${r1} కి.మీ పరిధిలోని ${farmIds.length} ఫామ్‌లను తనిఖీ చేయండి; నీటి మార్పిడి నిలిపివేసి PCR పరీక్షలు నిర్వహించండి.`,
      recommendedActionHi: `${r1} किमी के दायरे में ${farmIds.length} फार्मों का निरीक्षण करें; पानी बदलना रोकें और तेज़ WSSV/PCR नमूना जाँच करें।`,
      confidence: gap.confidence,
    });
  });

  return { clusters, gap };
}

export type FarmReportingState = 'reporting' | 'silent';

export interface FarmSnapshot {
  farm: SimFarm;
  signalStrength: number;
  riskLevel: 'healthy' | 'watch' | 'high';
  reporting: FarmReportingState;
  lastReportAt?: string;
  signals: SignalKind[];
}

export interface ScenarioSnapshot {
  day: number;
  ref: number;
  clusters: OutbreakCluster[];
  gap: GapAnalysis;
  farms: FarmSnapshot[];
}

export function snapshotAtDay(
  scenario: SimScenario,
  day: number,
  options: Partial<DetectOptions> = {}
): ScenarioSnapshot {
  const ref = scenario.start + day * DAY;
  const { clusters, gap } = detectAt(scenario.events, scenario.farms, ref, options);
  const visible = scenario.events.filter((e) => e.eventTime <= ref && e.ingestedTime <= ref);
  const clusterRisk = new Map<string, 'watch' | 'high'>();
  clusters.forEach((c) =>
    c.contributingFarmIds.forEach((id) => {
      if (clusterRisk.get(id) !== 'high') clusterRisk.set(id, c.severity === 'high' ? 'high' : 'watch');
    })
  );

  const farms = scenario.farms.map<FarmSnapshot>((farm) => {
    const mine = visible.filter((e) => e.farmId === farm.id);
    const last = mine[mine.length - 1];
    const recentAbnormal = mine.filter((e) => isAbnormal(e) && ref - e.eventTime <= 48 * HOUR);
    const signals = new Set<SignalKind>();
    recentAbnormal.forEach((e) => {
      if (e.mortalityUp) signals.add('mortality');
      if (e.feedingDrop) signals.add('feeding');
      if (e.phDrift) signals.add('ph');
      if (e.tempAnomaly) signals.add('temperature');
    });
    const inCluster = clusterRisk.get(farm.id);
    const strength = recentAbnormal.length
      ? Math.max(...recentAbnormal.map((e) => e.severity))
      : last
        ? 0.1
        : 0.05;
    return {
      farm,
      signalStrength: strength,
      riskLevel: inCluster ?? (recentAbnormal.length ? 'watch' : 'healthy'),
      reporting: last && ref - last.eventTime <= 48 * HOUR ? 'reporting' : 'silent',
      lastReportAt: last ? new Date(last.eventTime).toISOString() : undefined,
      signals: [...signals],
    };
  });
  return { day, ref, clusters, gap, farms };
}

export interface EvaluationConfig {
  positiveSeeds: number[];
  negativeSeeds: number[];
  silentFraction: number;
  lateReportHours: number;
  options: Partial<DetectOptions>;
}

export const HELD_OUT_POSITIVE_SEEDS = Array.from({ length: 50 }, (_, i) => 100 + i);
export const HELD_OUT_NEGATIVE_SEEDS = Array.from({ length: 50 }, (_, i) => 200 + i);

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Streaming replay: first hour after onset where a cluster overlaps the injected farms. */
function detectionDelayHours(scen: SimScenario, options: Partial<DetectOptions>): number | null {
  const gt = scen.groundTruth;
  if (!gt.injected || gt.onsetTime === undefined) return null;
  const truth = new Set(gt.affectedFarmIds);
  for (let t = gt.onsetTime; t <= scen.end + 3 * DAY; t += HOUR) {
    const { clusters } = detectAt(scen.events, scen.farms, t, options);
    const hit = clusters.some(
      (c) => c.contributingFarmIds.filter((id) => truth.has(id)).length >= 2
    );
    if (hit) return (t - gt.onsetTime) / HOUR;
  }
  return null;
}

function raisesFalseAlarm(scen: SimScenario, options: Partial<DetectOptions>): boolean {
  for (let t = scen.start + 2 * DAY; t <= scen.end + 3 * DAY; t += 6 * HOUR) {
    if (detectAt(scen.events, scen.farms, t, options).clusters.length > 0) return true;
  }
  return false;
}

export function runEvaluation(cfg: Partial<EvaluationConfig> = {}): EvaluationMetrics {
  const config: EvaluationConfig = {
    positiveSeeds: HELD_OUT_POSITIVE_SEEDS,
    negativeSeeds: HELD_OUT_NEGATIVE_SEEDS,
    silentFraction: 0,
    lateReportHours: 0,
    options: {},
    ...cfg,
  };
  const opts = { ...DEFAULT_DETECT_OPTIONS, ...config.options };
  let tp = 0;
  let fn = 0;
  let fp = 0;
  let tn = 0;
  const delays: number[] = [];

  for (const seed of config.positiveSeeds) {
    const scen = simulateScenario({
      seed,
      injectOutbreak: true,
      silentFraction: config.silentFraction,
      lateReportHours: config.lateReportHours,
    });
    const delay = detectionDelayHours(scen, opts);
    if (delay === null) fn++;
    else {
      tp++;
      delays.push(delay);
    }
  }
  for (const seed of config.negativeSeeds) {
    const scen = simulateScenario({
      seed,
      injectOutbreak: false,
      silentFraction: config.silentFraction,
      lateReportHours: config.lateReportHours,
    });
    if (raisesFalseAlarm(scen, opts)) fp++;
    else tn++;
  }

  const buckets = [6, 12, 18, 24, 36, 48, 72];
  return {
    runs: config.positiveSeeds.length + config.negativeSeeds.length,
    detectionRate: tp / Math.max(1, config.positiveSeeds.length),
    falseAlarmRate: fp / Math.max(1, config.negativeSeeds.length),
    medianDetectionDelayHours: Number(median(delays).toFixed(1)),
    truePositives: tp,
    falsePositives: fp,
    falseNegatives: fn,
    trueNegatives: tn,
    series: buckets.map((h) => ({
      day: `${h}h`,
      injected: config.positiveSeeds.length,
      detected: delays.filter((d) => d <= h).length,
    })),
    source: 'browser_st_dbscan',
    params: {
      spatialEpsKm: opts.spatialEpsKm,
      temporalEpsHours: opts.temporalEpsHours,
      minSamples: opts.minSamples,
      minDistinctFarms: opts.minDistinctFarms,
    },
    delayHoursSamples: delays,
    positiveRuns: config.positiveSeeds.length,
    negativeRuns: config.negativeSeeds.length,
    silentFraction: config.silentFraction,
    lateReportHours: config.lateReportHours,
  };
}
