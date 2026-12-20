import { SAFE_RANGES, type MetricKey, type SafeRangeSettings } from '../config/constants';

export interface AdminSettings {
  marketRatePerKg: number;
  waterQualityRanges: SafeRangeSettings;
}

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  marketRatePerKg: 420,
  waterQualityRanges: {
    temperature: { min: SAFE_RANGES.temperature.min, max: SAFE_RANGES.temperature.max, warnMargin: SAFE_RANGES.temperature.warnMargin },
    ph: { min: SAFE_RANGES.ph.min, max: SAFE_RANGES.ph.max, warnMargin: SAFE_RANGES.ph.warnMargin },
    tds: { min: SAFE_RANGES.tds.min, max: SAFE_RANGES.tds.max, warnMargin: SAFE_RANGES.tds.warnMargin },
    salinity: { min: SAFE_RANGES.salinity.min, max: SAFE_RANGES.salinity.max, warnMargin: SAFE_RANGES.salinity.warnMargin },
  },
};

const METRIC_KEYS: MetricKey[] = ['temperature', 'ph', 'tds', 'salinity'];

export function validateAdminSettings(value: unknown): AdminSettings {
  if (!value || typeof value !== 'object') throw new Error('Admin settings are invalid.');
  const settings = value as Partial<AdminSettings>;
  if (
    typeof settings.marketRatePerKg !== 'number' ||
    !Number.isFinite(settings.marketRatePerKg) ||
    settings.marketRatePerKg <= 0 ||
    settings.marketRatePerKg > 100_000 ||
    !settings.waterQualityRanges
  ) {
    throw new Error('Enter a market rate from 0 to ₹100,000 per kg and valid water-quality ranges.');
  }

  const waterQualityRanges = {} as SafeRangeSettings;
  for (const key of METRIC_KEYS) {
    const range = settings.waterQualityRanges[key];
    if (
      !range ||
      !Number.isFinite(range.min) ||
      !Number.isFinite(range.max) ||
      !Number.isFinite(range.warnMargin) ||
      range.min < 0 ||
      range.max <= range.min ||
      range.warnMargin < 0
    ) {
      throw new Error(`The ${key} healthy range or warning margin is invalid.`);
    }
    waterQualityRanges[key] = {
      min: range.min,
      max: range.max,
      warnMargin: range.warnMargin,
    };
  }

  return { marketRatePerKg: settings.marketRatePerKg, waterQualityRanges };
}
