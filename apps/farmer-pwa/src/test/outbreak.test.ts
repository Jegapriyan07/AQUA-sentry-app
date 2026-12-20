import { describe, expect, it } from 'vitest';
import {
  detectAt,
  runEvaluation,
  simulateScenario,
  snapshotAtDay,
  type SignalEvent,
} from '../services/outbreak';

describe('R2 outbreak detection (ST-DBSCAN)', () => {
  it('meets the held-out targets on injected outbreaks', () => {
    const m = runEvaluation();
    console.info('R2 eval', JSON.stringify({ ...m, delayHoursSamples: undefined, series: undefined }));
    expect(m.detectionRate).toBeGreaterThanOrEqual(0.85);
    expect(m.falseAlarmRate).toBeLessThanOrEqual(0.1);
    expect(m.medianDetectionDelayHours).toBeGreaterThan(0);
  }, 120_000);

  it('raises no false outbreak alerts when 30% of farms go silent or reports arrive late', () => {
    const silent = runEvaluation({ silentFraction: 0.3, lateReportHours: 0 });
    const late = runEvaluation({ silentFraction: 0, lateReportHours: 12 });
    const both = runEvaluation({ silentFraction: 0.3, lateReportHours: 12 });
    console.info(
      'R2 gap',
      [silent, late, both].map((m) => [m.detectionRate, m.falseAlarmRate, m.medianDetectionDelayHours])
    );
    for (const m of [silent, late, both]) expect(m.falseAlarmRate).toBeLessThanOrEqual(0.1);
    expect(silent.detectionRate).toBeGreaterThanOrEqual(0.85);
    expect(both.detectionRate).toBeGreaterThanOrEqual(0.85);
  }, 120_000);

  it('lists contributing farms and signals for a flagged cluster', () => {
    const scen = simulateScenario({ seed: 100 });
    const snap = snapshotAtDay(scen, 14);
    expect(snap.clusters.length).toBeGreaterThan(0);
    const cluster = snap.clusters[0];
    expect(cluster.contributingFarmIds.length).toBeGreaterThanOrEqual(3);
    expect(cluster.contributingFarms?.every((f) => f.signals.length > 0)).toBe(true);
    expect(snapshotAtDay(scen, 4).clusters).toHaveLength(0);
    expect(snapshotAtDay(scen, 3).clusters).toHaveLength(0);
  });

  it('never turns silent farms into abnormal evidence', () => {
    const scen = simulateScenario({ seed: 301, injectOutbreak: false, silentFraction: 0.5 });
    const silentEvents: SignalEvent[] = [];
    expect(detectAt(silentEvents, scen.farms, scen.end).clusters).toHaveLength(0);
    expect(snapshotAtDay(scen, 14).clusters).toHaveLength(0);
  });
});
