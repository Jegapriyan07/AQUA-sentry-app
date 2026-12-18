import React, { useEffect, useState } from 'react';
import { Camera, Clock, Mic } from 'lucide-react';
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
import { ListenPill, ScreenHeader } from '../components/ScreenHeader';
import { DEFAULT_FARM_ID, DEFAULT_POND_ID, SAFE_RANGES } from '../config/constants';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';
import type { FarmerReport, PondReading } from '../types/domain';

export const FarmViewScreen: React.FC = () => {
  const { language, latestReading } = useAppStore();
  const t = TRANSLATIONS[language];
  const [windowHours, setWindowHours] = useState<24 | 168>(24);
  const [history, setHistory] = useState<PondReading[]>([]);
  const [reports, setReports] = useState<FarmerReport[]>([]);

  useEffect(() => {
    const repos = getRepositories();
    void repos.ponds.getReadingHistory(DEFAULT_FARM_ID, DEFAULT_POND_ID, windowHours).then(setHistory);
    void repos.reports.listReports(DEFAULT_FARM_ID).then(setReports);
  }, [windowHours, latestReading]);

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
    <div className="flex-1 flex flex-col justify-between bg-[#f8fdfe] pb-5">
      <div>
        <ScreenHeader
          title={t.farmView.title}
          rightAction="speaker"
          listenText={t.farmView.listenScript}
        />

        <div className="px-4 space-y-4">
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
            <div className="h-44 w-full">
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
                  className="bg-white rounded-[20px] p-3.5 shadow-card border border-teal-deep/5 space-y-2"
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
