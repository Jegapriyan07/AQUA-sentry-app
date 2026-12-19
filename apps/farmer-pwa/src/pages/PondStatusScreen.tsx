import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Droplet,
  Radio,
  Thermometer,
  Waves,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ScreenHeader, ListenPill } from '../components/ScreenHeader';
import { DEFAULT_FARM_ID, DEFAULT_POND_ID, SAFE_RANGES, getMetricStatus, getPondOverallStatus, type MetricKey } from '../config/constants';
import { loc } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';
import type { PondReading, RiskLevel } from '../types/domain';

export const PondStatusScreen: React.FC = () => {
  const { language, latestReading, lastUpdatedAt, announce, deviceState, activeDevice } = useAppStore();
  const t = TRANSLATIONS[language];
  const hasData = latestReading !== null;
  const pondId = activeDevice?.pondId ?? DEFAULT_POND_ID;
  const dash = '--';
  const [selectedMetric, setSelectedMetric] = useState<MetricKey | null>(null);
  const [windowHours, setWindowHours] = useState<24 | 168>(24);
  const [history, setHistory] = useState<PondReading[]>([]);
  const [now, setNow] = useState(Date.now());
  const taskDate = new Date();
  const taskStorageKey = `aquasentry_pond_tasks_${taskDate.getFullYear()}-${String(taskDate.getMonth() + 1).padStart(2, '0')}-${String(taskDate.getDate()).padStart(2, '0')}`;
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(taskStorageKey) ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!selectedMetric) return;
    void getRepositories()
      .ponds.getReadingHistory(DEFAULT_FARM_ID, pondId, windowHours)
      .then(setHistory);
  }, [selectedMetric, windowHours, latestReading, pondId]);

  const reading: PondReading = latestReading ?? {
    id: 'init',
    farmId: DEFAULT_FARM_ID,
    pondId,
    timestamp: new Date().toISOString(),
    temperature: 28.5,
    ph: 7.8,
    tds: 1240,
    salinity: 18.5,
    simulated: true,
  };

  const overall = getPondOverallStatus(reading);

  const bannerConfig: Record<
    RiskLevel,
    { bg: string; iconBg: string; title: string; sub: string; textColor: string }
  > = {
    healthy: {
      bg: 'bg-healthy-bg',
      iconBg: 'bg-healthy-accent',
      title: t.pondStatus.healthyTitle,
      sub: t.pondStatus.healthySub,
      textColor: 'text-healthy-text',
    },
    watch: {
      bg: 'bg-watch-bg',
      iconBg: 'bg-watch-accent',
      title: t.pondStatus.watchTitle,
      sub: t.pondStatus.watchSub,
      textColor: 'text-watch-text',
    },
    high: {
      bg: 'bg-risk-bg',
      iconBg: 'bg-risk-accent',
      title: t.pondStatus.highTitle,
      sub: t.pondStatus.highSub,
      textColor: 'text-risk-text',
    },
  };

  const banner = hasData
    ? bannerConfig[overall]
    : {
        bg: 'bg-aqua-mist',
        iconBg: 'bg-ink-muted/60',
        title: deviceState === 'connecting' ? t.device.connecting : t.device.disconnected,
        sub: deviceState === 'live' ? t.device.waitingData : t.device.selectHint,
        textColor: 'text-ink',
      };

  const cards: Array<{
    key: MetricKey;
    label: string;
    value: string;
    unit: string;
    icon: React.ReactNode;
    iconBg: string;
  }> = [
    {
      key: 'temperature',
      label: t.pondStatus.temperature,
      value: hasData ? reading.temperature.toFixed(1) : dash,
      unit: hasData ? '°C' : '',
      icon: <Thermometer className="w-6 h-6 text-[#ea580c]" />,
      iconBg: 'bg-[#ffedd5]',
    },
    {
      key: 'ph',
      label: t.pondStatus.ph,
      value: hasData ? reading.ph.toFixed(1) : dash,
      unit: '',
      icon: <Droplet className="w-6 h-6 text-[#0284c7]" />,
      iconBg: 'bg-[#e0f2fe]',
    },
    {
      key: 'tds',
      label: t.pondStatus.tds,
      value: hasData ? reading.tds.toLocaleString('en-US') : dash,
      unit: hasData ? 'ppm' : '',
      icon: <Waves className="w-6 h-6 text-[#0b7a6a]" />,
      iconBg: 'bg-healthy-bg',
    },
    {
      key: 'salinity',
      label: t.pondStatus.salinity,
      value: hasData ? reading.salinity.toFixed(1) : dash,
      unit: hasData ? 'ppt' : '',
      icon: <Waves className="w-6 h-6 text-[#038d93]" />,
      iconBg: 'bg-aqua-tint',
    },
  ];

  const secondsAgo = Math.max(0, Math.round((now - lastUpdatedAt) / 1000));
  const updatedText = !hasData ? dash : secondsAgo < 2 ? t.common.justNow : `${secondsAgo}s`;

  const unitSpeech = (key: MetricKey, value: string, unit: string) =>
    `${cards.find((c) => c.key === key)?.label}: ${value} ${unit}`.trim();

  const openMetric = (key: MetricKey) => {
    if (!hasData) return;
    setSelectedMetric(key);
    const card = cards.find((c) => c.key === key);
    if (card) announce(unitSpeech(key, card.value, card.unit));
  };

  const changeWindow = (hours: 24 | 168) => {
    setWindowHours(hours);
    announce(hours === 24 ? t.pondStatus.trend24h : t.pondStatus.trend7d);
  };

  const readingSummary = !hasData
    ? `${banner.title}. ${banner.sub}`
    : loc(
    language,
    `${banner.title}. ${banner.sub}. Temperature is ${reading.temperature} degrees Celsius, pH is ${reading.ph}, TDS is ${reading.tds} ppm, and salinity is ${reading.salinity} ppt.`,
    `${banner.title}. ${banner.sub}. ఉష్ణోగ్రత ${reading.temperature} డిగ్రీలు, pH ${reading.ph}, TDS ${reading.tds} ppm, లవణీయత ${reading.salinity} ppt.`,
    `${banner.title}. ${banner.sub}. तापमान ${reading.temperature} डिग्री सेल्सियस, pH ${reading.ph}, TDS ${reading.tds} ppm और खारापन ${reading.salinity} ppt है।`
  );
  const primaryAction = !hasData
    ? { id: 'connect', label: t.pondStatus.actionConnect }
    : overall === 'healthy'
      ? { id: 'water', label: t.pondStatus.actionWater }
      : { id: 'review', label: t.pondStatus.actionReview };
  const pondTasks = [
    { id: 'feed', label: t.pondStatus.actionFeed },
    { id: 'aeration', label: t.pondStatus.actionAeration },
    primaryAction,
  ];
  const listenScript = `${readingSummary}. ${t.pondStatus.actionsTitle}. ${pondTasks.map((task) => task.label).join('. ')}`;
  const toggleTask = (taskId: string) => {
    const updated = { ...completedTasks, [taskId]: !completedTasks[taskId] };
    setCompletedTasks(updated);
    window.localStorage.setItem(taskStorageKey, JSON.stringify(updated));
    announce(updated[taskId] ? t.pondStatus.actionDone : t.pondStatus.actionOpen);
  };

  return (
    <div className="pond-status-bg flex-1 flex flex-col justify-between pb-5">
      <div>
        <ScreenHeader title={t.pondStatus.title} rightAction="speaker" listenText={listenScript} />

        <div className="px-4 space-y-4">
          {/* Status Banner */}
          <div className={`${banner.bg} rounded-[22px] p-4 flex items-center gap-3.5 shadow-sm`}>
            <div
              className={`w-12 h-12 rounded-full ${banner.iconBg} text-white flex items-center justify-center shrink-0`}
            >
              {!hasData ? (
                <Radio className="w-6 h-6" />
              ) : overall === 'healthy' ? (
                <Check className="w-7 h-7 stroke-[3]" />
              ) : (
                <AlertTriangle className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className={`text-[18px] font-extrabold leading-tight ${banner.textColor}`}>
                {banner.title}
              </div>
              <div className="text-[13px] font-medium text-ink/80 mt-0.5">{banner.sub}</div>
            </div>
          </div>

          {/* 2x2 Parameter Cards */}
          <div className="grid grid-cols-2 gap-3.5">
            {cards.map((card) => {
              const status = getMetricStatus(card.key, reading[card.key]);
              const badgeColor =
                status === 'healthy'
                  ? 'bg-healthy-accent'
                  : status === 'watch'
                    ? 'bg-watch-accent'
                    : 'bg-risk-accent';

              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => openMetric(card.key)}
                  className="relative bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 flex flex-col items-center text-center min-h-[146px] justify-between active:scale-[0.98] transition"
                >
                  <div className={`w-11 h-11 rounded-2xl ${card.iconBg} flex items-center justify-center`}>
                    {card.icon}
                  </div>
                  <div className="text-[14px] font-semibold text-ink-muted mt-1">{card.label}</div>
                  <div className="text-[25px] font-extrabold text-ink tracking-tight leading-none pr-4">
                    {card.value}
                    {card.unit && (
                      <span className="text-[13px] font-bold text-ink-muted ml-1">{card.unit}</span>
                    )}
                  </div>

                  {/* Corner status badge */}
                  {hasData && (
                    <span
                      className={`absolute bottom-2.5 right-2.5 w-5 h-5 rounded-full ${badgeColor} text-white flex items-center justify-center shadow-sm`}
                    >
                      {status === 'healthy' ? (
                        <Check className="w-3 h-3 stroke-[3]" />
                      ) : (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Last updated & hint */}
          <div className="text-center space-y-1 pt-1">
            <div className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted">
              <Radio className="w-4 h-4 text-teal-action" />
              <span>
                {t.common.lastUpdated}: <strong className="text-ink">{updatedText}</strong>
              </span>
            </div>
            <p className="text-[11.5px] text-ink-muted/80">{t.pondStatus.tapCardHint}</p>
          </div>

          <section className="rounded-[22px] border border-teal-deep/10 bg-white/95 p-4 shadow-card" aria-labelledby="pond-tasks-heading">
            <h2 id="pond-tasks-heading" className="text-[16px] font-extrabold text-ink">{t.pondStatus.actionsTitle}</h2>
            <div className="mt-3 space-y-2">
              {pondTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  role="checkbox"
                  aria-checked={Boolean(completedTasks[task.id])}
                  aria-label={`${task.label} — ${completedTasks[task.id] ? t.pondStatus.actionDone : t.pondStatus.actionOpen}`}
                  onClick={() => toggleTask(task.id)}
                  className="flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-paper px-3 py-2 text-left"
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${completedTasks[task.id] ? 'border-healthy-accent bg-healthy-accent text-white' : 'border-teal-deep/30 bg-white'}`}>
                    {completedTasks[task.id] && <Check className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  <span className={`text-[13px] font-semibold ${completedTasks[task.id] ? 'text-ink-muted line-through' : 'text-ink'}`}>{task.label}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Listen Pill */}
      <div className="px-4 pt-3">
        <ListenPill label={t.pondStatus.listenToSummary} script={listenScript} />
      </div>

      {/* Trend Modal Sheet */}
      {selectedMetric && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-[380px] bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-[18px] font-extrabold text-ink">
                  {cards.find((c) => c.key === selectedMetric)?.label}
                </h2>
                <p className="text-xs text-ink-muted">
                  {t.pondStatus.safeRangeLabel}: {SAFE_RANGES[selectedMetric].min}–
                  {SAFE_RANGES[selectedMetric].max} {SAFE_RANGES[selectedMetric].unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMetric(null)}
                aria-label={t.common.close}
                className="w-9 h-9 rounded-full bg-aqua-mist flex items-center justify-center text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => changeWindow(24)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                  windowHours === 24 ? 'bg-teal-deep text-white' : 'bg-aqua-mist text-ink-muted'
                }`}
              >
                {t.pondStatus.trend24h}
              </button>
              <button
                type="button"
                onClick={() => changeWindow(168)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                  windowHours === 168 ? 'bg-teal-deep text-white' : 'bg-aqua-mist text-ink-muted'
                }`}
              >
                {t.pondStatus.trend7d}
              </button>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={history.map((h) => ({
                    time: new Date(h.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                    val: h[selectedMetric],
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2f0f2" />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} minTickGap={18} />
                  <YAxis tick={{ fontSize: 10 }} domain={['auto', 'auto']} width={38} />
                  <Tooltip />
                  <ReferenceArea
                    y1={SAFE_RANGES[selectedMetric].min}
                    y2={SAFE_RANGES[selectedMetric].max}
                    fill="#dbf4dd"
                    fillOpacity={0.55}
                  />
                  <Area
                    type="monotone"
                    dataKey="val"
                    stroke="#038d93"
                    strokeWidth={2.5}
                    fill="#d1edf2"
                    fillOpacity={0.65}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
