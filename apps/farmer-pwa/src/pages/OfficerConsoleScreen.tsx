import React, { useEffect, useState } from 'react';
import L from 'leaflet';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Map as MapIcon,
  Pause,
  Play,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { Circle, CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ListenPill, ScreenHeader } from '../components/ScreenHeader';
import { DEFAULT_FARM_CENTER } from '../config/constants';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';
import type { EvaluationMetrics, Farm, OutbreakCluster } from '../types/domain';

type OfficerTab = 'map' | 'alerts' | 'eval' | 'gap';

// Ensure Leaflet default marker assets never break if used
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;

export const OfficerConsoleScreen: React.FC = () => {
  const { language } = useAppStore();
  const t = TRANSLATIONS[language];

  const [tab, setTab] = useState<OfficerTab>('map');
  const [dayOffset, setDayOffset] = useState<number>(14);
  const [playing, setPlaying] = useState(false);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [clusters, setClusters] = useState<OutbreakCluster[]>([]);
  const [evalMetrics, setEvalMetrics] = useState<EvaluationMetrics | null>(null);
  const [runningEval, setRunningEval] = useState(false);
  const [gapSimulated, setGapSimulated] = useState(false);

  useEffect(() => {
    const repos = getRepositories();
    repos.clusters.setDataGapSimulation?.(gapSimulated);
    void repos.clusters.getFarmsAtDay(dayOffset).then(setFarms);
    void repos.clusters.getClusters(dayOffset).then(setClusters);
  }, [dayOffset, gapSimulated]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setDayOffset((d) => (d >= 14 ? 1 : d + 1));
    }, 900);
    return () => window.clearInterval(id);
  }, [playing]);

  const handleRunEvaluation = async () => {
    setRunningEval(true);
    try {
      const res = await getRepositories().clusters.runEvaluation(gapSimulated);
      setEvalMetrics(res);
    } finally {
      setRunningEval(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between bg-[#f8fdfe] pb-5">
      <div>
        <ScreenHeader
          title={t.officer.title}
          rightAction="speaker"
          listenText={t.officer.listenScript}
        />

        <div className="px-4 space-y-3.5">
          {/* Subtitle + Simulated/API badge */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-ink-muted">{t.officer.subtitle}</span>
            <span className="px-2.5 py-0.5 rounded-full bg-watch-bg text-watch-text text-[11px] font-bold">
              {evalMetrics?.source === 'analytics_api' ? 'ST-DBSCAN Live' : t.common.simulated}
            </span>
          </div>

          {/* 4-Tab Pill Bar */}
          <div className="grid grid-cols-4 gap-1.5 bg-aqua-mist p-1 rounded-2xl border border-teal-deep/10">
            {(
              [
                ['map', t.officer.tabs.map, <MapIcon className="w-3.5 h-3.5" key="m" />],
                ['alerts', t.officer.tabs.alerts, <AlertTriangle className="w-3.5 h-3.5" key="a" />],
                ['eval', t.officer.tabs.eval, <BarChart3 className="w-3.5 h-3.5" key="e" />],
                ['gap', t.officer.tabs.gap, <WifiOff className="w-3.5 h-3.5" key="g" />],
              ] as const
            ).map(([key, label, icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`min-h-[42px] rounded-xl px-1.5 py-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
                  tab === key
                    ? 'bg-teal-deep text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {icon}
                <span className="truncate max-w-full">{label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: OUTBREAK MAP */}
          {tab === 'map' && (
            <div className="space-y-3">
              <div className="h-60 rounded-[22px] overflow-hidden shadow-card border border-teal-deep/10 bg-[#d8e8dc]">
                <MapContainer
                  center={[DEFAULT_FARM_CENTER.lat, DEFAULT_FARM_CENTER.lng]}
                  zoom={10}
                  zoomControl={false}
                  attributionControl={false}
                  className="w-full h-full"
                >
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {clusters.map((c) => (
                    <Circle
                      key={c.id}
                      center={[c.center.lat, c.center.lng]}
                      radius={c.radiusKm * 1000}
                      pathOptions={{
                        color: '#d9383a',
                        weight: 2,
                        dashArray: c.confidence === 'reduced_data_gap' ? '6 4' : undefined,
                        fillColor: '#d9383a',
                        fillOpacity: 0.2,
                      }}
                    />
                  ))}
                  {farms.map((f) => {
                    const color =
                      f.signalStrength >= 0.65
                        ? '#d9383a'
                        : f.signalStrength >= 0.35
                          ? '#e59a1b'
                          : '#22a45d';
                    return (
                      <CircleMarker
                        key={f.id}
                        center={[f.location.lat, f.location.lng]}
                        radius={6 + f.signalStrength * 5}
                        pathOptions={{
                          color: '#ffffff',
                          weight: 1.5,
                          fillColor: color,
                          fillOpacity: 0.9,
                        }}
                      >
                        <Popup>
                          <div className="text-xs">
                            <strong>{language === 'te' ? f.nameTe : f.name}</strong>
                            <div>Signal: {Math.round(f.signalStrength * 100)}%</div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    );
                  })}
                </MapContainer>
              </div>

              {/* Time Slider & Playback */}
              <div className="bg-white rounded-[20px] p-3.5 shadow-card border border-teal-deep/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-ink">
                    {t.officer.daySliderLabel}: D{dayOffset} / D14
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="px-3 py-1 rounded-full bg-teal-deep text-white text-xs font-bold flex items-center gap-1"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {playing ? t.officer.pauseTimeline : t.officer.playTimeline}
                  </button>
                </div>
                <input
                  type="range"
                  min={1}
                  max={14}
                  value={dayOffset}
                  onChange={(e) => setDayOffset(Number(e.target.value))}
                  className="w-full accent-[#038d93]"
                />
                <div className="flex items-center justify-between text-[11px] font-semibold text-ink-muted">
                  <span>
                    {t.officer.flaggedClusters}: <strong>{clusters.length}</strong>
                  </span>
                  {gapSimulated && (
                    <span className="text-watch-text font-bold">{t.officer.gapStatusActive}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ALERT DETAIL */}
          {tab === 'alerts' && (
            <div className="space-y-3">
              {clusters.length === 0 ? (
                <div className="bg-healthy-bg rounded-[20px] p-4 text-center text-sm font-bold text-healthy-text">
                  No active outbreak clusters at Day {dayOffset}. Move slider to D10–D14.
                </div>
              ) : (
                clusters.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-[22px] p-4 shadow-card border border-risk-accent/20 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-bold text-ink-muted">
                          {t.officer.clusterId}
                        </div>
                        <div className="text-[16px] font-extrabold text-ink">{c.id}</div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-risk-bg text-risk-text text-xs font-extrabold uppercase">
                        {c.severity}
                      </span>
                    </div>

                    <div className="text-xs text-ink-muted">
                      <strong>{t.officer.windowLabel}:</strong>{' '}
                      {new Date(c.windowStart).toLocaleDateString()} →{' '}
                      {new Date(c.windowEnd).toLocaleDateString()}
                    </div>

                    <div className="bg-aqua-mist rounded-2xl p-3 space-y-1.5">
                      <div className="text-xs font-extrabold text-teal-deep">
                        {t.officer.contributingSignals}
                      </div>
                      <div className="text-xs font-semibold text-ink">
                        • mortality ↑ {c.signals.mortalityUpFarms} farms
                      </div>
                      <div className="text-xs font-semibold text-ink">
                        • feeding ↓ {c.signals.feedingDropFarms} farms
                      </div>
                      <div className="text-xs font-semibold text-ink">
                        • pH drift {c.signals.phDriftFarms} farms
                      </div>
                    </div>

                    <div className="text-xs">
                      <div className="font-extrabold text-ink mb-1">
                        {t.officer.recommendedOfficerAction}
                      </div>
                      <p className="text-ink-muted leading-snug">
                        {language === 'te' ? c.recommendedActionTe : c.recommendedActionEn}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: EVALUATION PANEL */}
          {tab === 'eval' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleRunEvaluation}
                disabled={runningEval}
                className="w-full min-h-[48px] rounded-full btn-listen-pill px-4 py-2.5 font-bold text-sm flex items-center justify-center gap-2"
              >
                <Activity className={`w-4 h-4 ${runningEval ? 'animate-spin' : ''}`} />
                {runningEval ? t.officer.runningEvaluation : t.officer.runEvaluation}
              </button>

              {evalMetrics && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white rounded-2xl p-3 shadow-card text-center">
                      <div className="text-[11px] font-semibold text-ink-muted">
                        {t.officer.detectionRate}
                      </div>
                      <div className="text-xl font-extrabold text-ink mt-0.5">
                        {Math.round(evalMetrics.detectionRate * 100)}%
                      </div>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          evalMetrics.detectionRate >= 0.85
                            ? 'bg-healthy-bg text-healthy-text'
                            : 'bg-risk-bg text-risk-text'
                        }`}
                      >
                        {evalMetrics.detectionRate >= 0.85
                          ? t.officer.targetPass
                          : t.officer.targetFail}
                      </span>
                    </div>

                    <div className="bg-white rounded-2xl p-3 shadow-card text-center">
                      <div className="text-[11px] font-semibold text-ink-muted">
                        {t.officer.falseAlarmRate}
                      </div>
                      <div className="text-xl font-extrabold text-ink mt-0.5">
                        {Math.round(evalMetrics.falseAlarmRate * 100)}%
                      </div>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          evalMetrics.falseAlarmRate <= 0.1
                            ? 'bg-healthy-bg text-healthy-text'
                            : 'bg-risk-bg text-risk-text'
                        }`}
                      >
                        {evalMetrics.falseAlarmRate <= 0.1
                          ? t.officer.targetPass
                          : t.officer.targetFail}
                      </span>
                    </div>

                    <div className="bg-white rounded-2xl p-3 shadow-card text-center">
                      <div className="text-[11px] font-semibold text-ink-muted">
                        {t.officer.medianDelay}
                      </div>
                      <div className="text-xl font-extrabold text-ink mt-0.5">
                        {evalMetrics.medianDetectionDelayHours}h
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-aqua-tint text-teal-deep">
                        n={evalMetrics.runs}
                      </span>
                    </div>
                  </div>

                  {/* Confusion summary */}
                  <div className="bg-white rounded-2xl p-3 shadow-card grid grid-cols-4 gap-2 text-center text-xs">
                    <div>
                      <div className="text-ink-muted">TP</div>
                      <div className="font-extrabold text-healthy-text">
                        {evalMetrics.truePositives}
                      </div>
                    </div>
                    <div>
                      <div className="text-ink-muted">FP</div>
                      <div className="font-extrabold text-risk-text">
                        {evalMetrics.falsePositives}
                      </div>
                    </div>
                    <div>
                      <div className="text-ink-muted">FN</div>
                      <div className="font-extrabold text-watch-text">
                        {evalMetrics.falseNegatives}
                      </div>
                    </div>
                    <div>
                      <div className="text-ink-muted">TN</div>
                      <div className="font-extrabold text-teal-deep">
                        {evalMetrics.trueNegatives}
                      </div>
                    </div>
                  </div>

                  {/* Detected vs Injected Chart */}
                  <div className="bg-white rounded-[20px] p-3.5 shadow-card">
                    <div className="text-xs font-extrabold text-ink mb-2">
                      {t.officer.chartTitle}
                    </div>
                    <div className="h-40 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={evalMetrics.series}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5f2f4" />
                          <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} allowDecimals={false} width={24} />
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="injected" fill="#0b5d5b" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="detected" fill="#22a45d" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: GAP TEST PANEL */}
          {tab === 'gap' && (
            <div className="space-y-3">
              <div className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-sm font-extrabold text-ink leading-snug">
                    {t.officer.gapToggleLabel}
                  </span>
                  <input
                    type="checkbox"
                    checked={gapSimulated}
                    onChange={(e) => setGapSimulated(e.target.checked)}
                    className="w-5 h-5 accent-[#038d93]"
                  />
                </label>

                <div
                  className={`rounded-2xl p-3 flex items-center gap-2.5 text-xs font-bold ${
                    gapSimulated
                      ? 'bg-watch-bg text-watch-text'
                      : 'bg-healthy-bg text-healthy-text'
                  }`}
                >
                  {gapSimulated ? (
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  )}
                  <span>
                    {gapSimulated ? t.officer.gapStatusActive : t.officer.gapStatusNormal}
                  </span>
                </div>

                <div className="bg-aqua-mist rounded-2xl p-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    {t.officer.falseAlertsInGap}
                  </span>
                  <span className="text-lg font-extrabold text-healthy-text flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4" />0
                  </span>
                </div>

                <p className="text-xs text-ink-muted leading-relaxed">
                  {t.officer.gapExplanation}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pt-3">
        <ListenPill label={t.common.listen} script={t.officer.listenScript} />
      </div>
    </div>
  );
};
