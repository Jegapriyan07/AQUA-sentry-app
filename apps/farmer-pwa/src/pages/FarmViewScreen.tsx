import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Camera, CheckCircle2, Clock, MapPin, Mic, Radar } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FarmMap } from '../components/FarmMap';
import { ListenPill, ScreenHeader } from '../components/ScreenHeader';
import { DEFAULT_FARM_CENTER, DEFAULT_FARM_ID, DEFAULT_POND_ID, SAFE_RANGES } from '../config/constants';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';
import type {
  EvaluationMetrics,
  Farm,
  FarmerReport,
  OutbreakCluster,
  PondReading,
} from '../types/domain';

export const FarmViewScreen: React.FC = () => {
  const { language, latestReading, activeDevice } = useAppStore();
  const pondId = activeDevice?.pondId ?? DEFAULT_POND_ID;
  const t = TRANSLATIONS[language];
  const navState = useLocation().state as { newReportId?: string } | null;
  const newReportId = navState?.newReportId;
  const [windowHours, setWindowHours] = useState<24 | 168>(24);
  const [history, setHistory] = useState<PondReading[]>([]);
  const [reports, setReports] = useState<FarmerReport[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [flagged, setFlagged] = useState<OutbreakCluster[]>([]);
  const [metrics, setMetrics] = useState<EvaluationMetrics | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const repos = getRepositories();
    if (activeDevice) {
      void repos.ponds.getReadingHistory(DEFAULT_FARM_ID, pondId, windowHours).then(setHistory);
    } else {
      setHistory([]);
    }
    void repos.reports
      .listReports(DEFAULT_FARM_ID)
      .then((all) => setReports(all.filter((r) => r.pondId === pondId)));
  }, [windowHours, latestReading, activeDevice, pondId]);

  useEffect(() => {
    void getRepositories().alerts.getAllFarms().then(setFarms);
  }, []);

  const home = farms.find((f) => f.id === DEFAULT_FARM_ID)?.location ?? DEFAULT_FARM_CENTER;
  const mapReports = reports.slice(0, 6);

  const runEvaluation = async () => {
    setRunning(true);
    try {
      const repos = getRepositories();
      const [result, clusters] = await Promise.all([
        repos.clusters.runEvaluation(false),
        repos.clusters.getClusters(14),
      ]);
      setMetrics(result);
      setFlagged(clusters);
    } finally {
      setRunning(false);
    }
  };

  const chartData = history.map((h) => ({
    label:
      windowHours === 24
        ? new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : new Date(h.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }),
    temp: h.temperature,
    ph: h.ph,
    tds: h.tds,
  }));

  return (
    <div className="flex-1 flex flex-col justify-between bg-paper pb-5">
      <div>
        <ScreenHeader
          title={t.farmView.title}
          rightAction="speaker"
          listenText={t.farmView.listenScript}
        />

        <div className="px-4 space-y-4">
          {newReportId && (
            <div className="rounded-2xl bg-healthy-bg text-healthy-text px-3.5 py-2.5 flex items-center gap-2 text-[13px] font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {t.farmView.savedBanner}
            </div>
          )}

          {/* Farm map with report locations and flagged outbreak clusters */}
          <div className="bg-white rounded-[22px] p-3 shadow-card border border-teal-deep/5 space-y-2.5">
            <div className="flex items-center gap-2 px-1 text-[15px] font-extrabold text-ink">
              <MapPin className="w-4 h-4 text-teal-action" />
              {t.farmView.mapTitle}
            </div>
            <div className="relative h-52 rounded-2xl overflow-hidden border border-teal-deep/10 bg-[#d8e8dc]">
              <FarmMap
                language={language}
                labels={t.farmView}
                home={home}
                farms={farms}
                reports={mapReports}
                highlightReportId={newReportId}
                flaggedClusters={flagged}
              />
            </div>
            <button
              type="button"
              onClick={() => void runEvaluation()}
              disabled={running}
              className="w-full min-h-[46px] rounded-full bg-teal-deep text-white px-4 py-2.5 flex items-center justify-center gap-2 text-[14px] font-bold disabled:opacity-70"
            >
              <Radar className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
              {running ? t.farmView.runningEvaluation : t.farmView.runEvaluation}
            </button>
            {metrics && (
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-extrabold ${
                    flagged.length > 0 ? 'bg-risk-bg text-risk-text' : 'bg-healthy-bg text-healthy-text'
                  }`}
                >
                  {flagged.length > 0
                    ? `${t.farmView.flaggedCluster}: ${flagged
                        .map((c) => `${c.id} · ${c.contributingFarmIds.length} ${t.farmView.farmsAffected}`)
                        .join(', ')}`
                    : t.farmView.noFlagged}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-aqua-tint text-teal-deep text-[11.5px] font-bold">
                  {t.farmView.detection} {(metrics.detectionRate * 100).toFixed(0)}%
                </span>
                <span className="px-2.5 py-1 rounded-full bg-aqua-tint text-teal-deep text-[11.5px] font-bold">
                  {t.farmView.falseAlarms} {(metrics.falseAlarmRate * 100).toFixed(0)}%
                </span>
              </div>
            )}
          </div>
          {/* Sensor Trends Card */}
          <div className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-extrabold text-ink">{t.farmView.sensorTrends}</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setWindowHours(24)}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    windowHours === 24 ? 'bg-teal-deep text-white' : 'bg-aqua-mist text-ink-muted'
                  }`}
                >
                  {t.pondStatus.trend24h}
                </button>
                <button
                  type="button"
                  onClick={() => setWindowHours(168)}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    windowHours === 168 ? 'bg-teal-deep text-white' : 'bg-aqua-mist text-ink-muted'
                  }`}
                >
                  {t.pondStatus.trend7d}
                </button>
              </div>
            </div>

            {/* Temperature + pH chart */}
            <div className="h-44 w-full relative">
              {chartData.length === 0 && (
                <div className="absolute inset-0 z-10 flex items-center justify-center text-[13px] font-bold text-ink-muted">
                  --
                </div>
              )}
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5f2f4" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} minTickGap={20} />
                  <YAxis yAxisId="left" tick={{ fontSize: 10 }} domain={[24, 35]} width={32} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 10 }}
                    domain={[6.5, 9]}
                    width={30}
                  />
                  <Tooltip />
                  <ReferenceArea
                    yAxisId="left"
                    y1={SAFE_RANGES.temperature.min}
                    y2={SAFE_RANGES.temperature.max}
                    fill="#dbf4dd"
                    fillOpacity={0.45}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="temp"
                    name={t.pondStatus.temperature}
                    stroke="#ea580c"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="ph"
                    name={t.pondStatus.ph}
                    stroke="#038d93"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Reports Timeline */}
          <div className="space-y-2.5">
            <div className="text-[15px] font-extrabold text-ink px-1">
              {t.farmView.recentReports}
            </div>
            {reports.length === 0 ? (
              <div className="bg-white rounded-[20px] p-4 text-center text-xs text-ink-muted">
                {t.farmView.noReports}
              </div>
            ) : (
              reports.slice(0, 6).map((rep) => (
                <div
                  key={rep.id}
                  className={`bg-white rounded-[20px] p-3.5 shadow-card border space-y-2 ${
                    rep.id === newReportId ? 'border-teal-action ring-2 ring-teal-action/30' : 'border-teal-deep/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink-muted">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(rep.timestamp).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        rep.syncStatus === 'queued'
                          ? 'bg-watch-bg text-watch-text'
                          : 'bg-healthy-bg text-healthy-text'
                      }`}
                    >
                      {rep.syncStatus === 'queued' ? t.farmView.queuedChip : t.farmView.syncedChip}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-risk-bg/70 text-risk-text text-[11px] font-bold">
                      {t.report.mortalityLabel}: {rep.mortalityCount || rep.mortality}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-aqua-tint text-teal-deep text-[11px] font-bold">
                      {t.report.feedingLabel}: {rep.feeding}
                    </span>
                    {rep.photoDataUrl && (
                      <span className="px-2 py-1 rounded-full bg-aqua-mist text-ink text-[11px] font-bold inline-flex items-center gap-1">
                        <Camera className="w-3 h-3" /> Photo
                      </span>
                    )}
                    {rep.voiceNoteDataUrl && (
                      <span className="px-2 py-1 rounded-full bg-aqua-mist text-ink text-[11px] font-bold inline-flex items-center gap-1">
                        <Mic className="w-3 h-3" /> Audio
                      </span>
                    )}
                  </div>

                  {rep.voiceTranscript && (
                    <p className="text-xs text-ink-muted italic">“{rep.voiceTranscript}”</p>
                  )}
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
                    <MapPin className="w-3 h-3 text-healthy-accent" />
                    {t.farmView.location}: {rep.location.lat.toFixed(4)}, {rep.location.lng.toFixed(4)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pt-3">
        <ListenPill label={t.common.listen} script={t.farmView.listenScript} />
      </div>
    </div>
  );
};
