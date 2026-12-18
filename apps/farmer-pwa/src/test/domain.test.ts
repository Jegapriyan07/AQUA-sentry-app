import { describe, expect, it } from 'vitest';
import { getMetricStatus, getPondOverallStatus } from '../config/constants';
import { createMockRepositories } from '../repositories/mockRepository';
import { RuleBasedHealthClassifier } from '../services/classifier';
import { parseVoiceInput } from '../services/speech';
import type { PondReading } from '../types/domain';

describe('AquaSentry Phase A domain logic', () => {
  const baseReading: PondReading = {
    id: 'r1',
    farmId: 'farm-01',
    pondId: 'pond-A1',
    timestamp: new Date().toISOString(),
    temperature: 28.5,
    ph: 7.8,
    tds: 1240,
    salinity: 18.5,
    simulated: true,
  };

  it('classifies safe-range readings as healthy', () => {
    expect(getMetricStatus('temperature', 28.5)).toBe('healthy');
    expect(getMetricStatus('ph', 7.8)).toBe('healthy');
    expect(getPondOverallStatus(baseReading)).toBe('healthy');
  });

  it('detects out-of-range anomaly as high risk', () => {
    const anomalous = { ...baseReading, temperature: 34.0, ph: 6.8 };
    expect(getPondOverallStatus(anomalous)).toBe('high');
  });

  it('parses Telugu and English voice commands cleanly', () => {
    const teRes = parseVoiceInput('చెరువులో తెల్ల మచ్చలు ఉన్నాయి మేత తగ్గింది');
    expect(teRes.signs).toContain('white_spots');
    expect(teRes.feeding).toBe('slightly_less');

    const enRes = parseVoiceInput('Check shrimp photo');
    expect(enRes.route).toBe('/check');
  });

  it('classifier returns Possible wording and reasons without claiming diagnosis', async () => {
    const classifier = new RuleBasedHealthClassifier();
    const res = await classifier.assess({
      reading: { ...baseReading, ph: 7.0 },
      signs: ['white_spots'],
      nearbyHighRiskCount: 3,
    });
    expect(res.riskLevel).toBe('high');
    expect(res.possibleDisease).toContain('White Spot');
    expect(res.reasons.length).toBeGreaterThanOrEqual(2);
  });

  it('mock repository returns 3 high risk, 5 watch, 12 healthy within 10km', async () => {
    const repos = createMockRepositories();
    const summary = await repos.alerts.getNearbySummary('farm-01', 10);
    expect(summary.highRiskCount).toBe(3);
    expect(summary.watchCount).toBe(5);
    expect(summary.healthyCount).toBe(12);
  });
});
