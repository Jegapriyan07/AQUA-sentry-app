import { describe, expect, it } from 'vitest';
import { getMetricStatus, getPondOverallStatus } from '../config/constants';
import { createMockRepositories } from '../repositories/mockRepository';
import { RuleBasedHealthClassifier } from '../services/classifier';
import { parseVoiceInput } from '../services/speech';
import { parseSensorLine } from '../services/serialDevice';
import { getWeatherCondition, getWeatherTheme, type LocalWeather } from '../services/weather';
import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';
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

  it('parses ESP32 serial samples and JSON lines from a hardware node', () => {
    expect(parseSensorLine('[SAMPLE] T=28.5C pH=7.80 TDS=1240ppm Sal=18.5ppt')).toEqual({
      temperature: 28.5,
      ph: 7.8,
      tds: 1240,
      salinity: 18.5,
    });
    expect(parseSensorLine('{"temperature":29,"ph":7.6,"tds":1300,"salinity":17}')?.ph).toBe(7.6);
    expect(parseSensorLine('[STATUS] WiFi=1')).toBeNull();
  });

  it('routes Hindi voice commands and ships complete Hindi strings', () => {
    expect(parseVoiceInput('तालाब की स्थिति').route).toBe('/pond');
    expect(parseVoiceInput('झींगा जाँच').route).toBe('/check');
    expect(parseVoiceInput('farm investments').route).toBe('/insights');
    expect(parseVoiceInput('weather forecast').route).toBe('/weather');
    expect(parseVoiceInput('मौसम पूर्वानुमान').route).toBe('/weather');
    expect(parseVoiceInput('निवेश').route).toBe('/insights');
    expect(parseVoiceInput('మంచి వాతావరణం').route).toBe('/weather');
    expect(parseVoiceInput('మార్కెట్ ధర').route).toBe('/insights');
    expect(Object.keys(TRANSLATIONS.hi.nav)).toEqual(Object.keys(TRANSLATIONS.en.nav));
  });

  it('maps current and forecast weather to the expected accessible themes', () => {
    const sample: LocalWeather = {
      current: { temperature_2m: 28, relative_humidity_2m: 70, precipitation: 0, weather_code: 0 },
      daily: {
        time: ['2026-06-10'],
        temperature_2m_max: [30],
        temperature_2m_min: [22],
        precipitation_sum: [0],
        precipitation_probability_max: [0],
        weather_code: [0],
      },
    };
    expect(getWeatherCondition(95)).toBe('storm');
    expect(getWeatherTheme(sample)).toBe('sunny');
    expect(getWeatherTheme({
      ...sample,
      current: { ...sample.current, weather_code: 61 },
    })).toBe('rainy');
    expect(getWeatherTheme({
      ...sample,
      daily: { ...sample.daily, precipitation_probability_max: [80] },
    })).toBe('cloudy');
  });

  it('registers custom pond nodes locally and rejects duplicate pond IDs', () => {
    const pondId = `test-pond-${Date.now()}`;
    const initialDevices = useAppStore.getState().devices;
    const node = useAppStore.getState().registerNode({
      name: 'Test sensor',
      pondId,
      pondLabel: 'Test pond',
    });

    expect(node.id).toBe(`custom-${pondId}`);
    expect(useAppStore.getState().devices).toContainEqual(node);
    expect(() => useAppStore.getState().registerNode({
      name: 'Duplicate sensor',
      pondId,
      pondLabel: 'Duplicate pond',
    })).toThrow('node-id-taken');

    window.localStorage.removeItem('aquasentry_registered_nodes');
    useAppStore.setState({ devices: initialDevices });
  });

  it('streams live readings from the selected device without an explicit simulate toggle', async () => {
    const repos = createMockRepositories();
    const received: PondReading[] = [];
    const unsub = repos.ponds.subscribeLatestReading('farm-01', 'pond-A1', (r) => received.push(r));
    const device = await repos.ponds.connectDevice!('node-b2');
    expect(device.pondId).toBe('pond-B2');
    expect(received.at(-1)?.deviceId).toBe('node-b2');
    expect(repos.ponds.getActiveDevice?.()?.id).toBe('node-b2');
    const history = await repos.ponds.getReadingHistory('farm-01', 'pond-B2', 24);
    expect(history.length).toBeGreaterThanOrEqual(12);
    unsub();
  });
});
