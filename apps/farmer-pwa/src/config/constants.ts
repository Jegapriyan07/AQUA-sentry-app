import type { PondReading, RiskLevel } from '../types/domain';

export const SAFE_RANGES = {
  temperature: { min: 26, max: 32, warnMargin: 1.5, unit: '°C' },
  ph: { min: 7.5, max: 8.5, warnMargin: 0.3, unit: '' },
  tds: { min: 900, max: 1800, warnMargin: 250, unit: 'ppm' },
  salinity: { min: 12, max: 25, warnMargin: 3, unit: 'ppt' },
} as const;

export type MetricKey = keyof typeof SAFE_RANGES;

export type SafeRangeSettings = Record<MetricKey, { min: number; max: number; warnMargin: number }>;

let activeSafeRanges: Record<
  MetricKey,
  { min: number; max: number; warnMargin: number; unit: string }
> = {
  temperature: { ...SAFE_RANGES.temperature },
  ph: { ...SAFE_RANGES.ph },
  tds: { ...SAFE_RANGES.tds },
  salinity: { ...SAFE_RANGES.salinity },
};

export function setSafeRanges(ranges: SafeRangeSettings): void {
  activeSafeRanges = {
    temperature: { ...ranges.temperature, unit: SAFE_RANGES.temperature.unit },
    ph: { ...ranges.ph, unit: SAFE_RANGES.ph.unit },
    tds: { ...ranges.tds, unit: SAFE_RANGES.tds.unit },
    salinity: { ...ranges.salinity, unit: SAFE_RANGES.salinity.unit },
  };
}

export function getMetricStatus(key: MetricKey, value: number): RiskLevel {
  const cfg = activeSafeRanges[key];
  if (value >= cfg.min && value <= cfg.max) return 'healthy';
  if (value >= cfg.min - cfg.warnMargin && value <= cfg.max + cfg.warnMargin) {
    return 'watch';
  }
  return 'high';
}

export function getPondOverallStatus(reading: PondReading): RiskLevel {
  const statuses: RiskLevel[] = [
    getMetricStatus('temperature', reading.temperature),
    getMetricStatus('ph', reading.ph),
    getMetricStatus('tds', reading.tds),
    getMetricStatus('salinity', reading.salinity),
  ];
  if (statuses.includes('high')) return 'high';
  if (statuses.includes('watch')) return 'watch';
  return 'healthy';
}

// Primary farmer's pond in Bhimavaram / Coastal Andhra Pradesh aquaculture belt
export const DEFAULT_FARM_ID = 'farm-01';
export const DEFAULT_POND_ID = 'pond-A1';
export const DEFAULT_FARM_CENTER = { lat: 16.5449, lng: 81.5212 }; // Bhimavaram, AP
export const CLUSTER_RADIUS_KM = 10;
