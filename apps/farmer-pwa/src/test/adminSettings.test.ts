import { afterEach, describe, expect, it } from 'vitest';
import { getMetricStatus, SAFE_RANGES, setSafeRanges } from '../config/constants';
import { createMockRepositories } from '../repositories/mockRepository';
import { DEFAULT_ADMIN_SETTINGS, validateAdminSettings } from '../services/adminSettings';

afterEach(() => {
  setSafeRanges(DEFAULT_ADMIN_SETTINGS.waterQualityRanges);
});

describe('admin-managed settings', () => {
  it('applies saved water-quality ranges to risk status checks', () => {
    const customized = {
      ...DEFAULT_ADMIN_SETTINGS.waterQualityRanges,
      ph: { min: 6, max: 7, warnMargin: 0.5 },
    };

    setSafeRanges(customized);

    expect(getMetricStatus('ph', 7.5)).toBe('watch');
    expect(getMetricStatus('ph', 8)).toBe('high');
    expect(getMetricStatus('temperature', SAFE_RANGES.temperature.min)).toBe('healthy');
  });

  it('rejects invalid market rates and ranges before saving', () => {
    expect(() => validateAdminSettings({
      ...DEFAULT_ADMIN_SETTINGS,
      marketRatePerKg: 0,
    })).toThrow(/market rate/i);
    expect(() => validateAdminSettings({
      ...DEFAULT_ADMIN_SETTINGS,
      waterQualityRanges: {
        ...DEFAULT_ADMIN_SETTINGS.waterQualityRanges,
        ph: { min: 8, max: 7, warnMargin: 0.3 },
      },
    })).toThrow(/ph healthy range/i);
  });

  it('persists published settings in the mock repository', async () => {
    const repositories = createMockRepositories();
    const updated = { ...DEFAULT_ADMIN_SETTINGS, marketRatePerKg: 500 };

    await repositories.adminSettings.saveSettings(updated);

    await expect(repositories.adminSettings.getSettings()).resolves.toEqual(updated);
    window.localStorage.removeItem('aquasentry_admin_settings');
  });
});
