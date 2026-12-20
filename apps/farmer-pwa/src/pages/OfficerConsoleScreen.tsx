import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  Map as MapIcon,
  Pause,
  Play,
  ShieldCheck,
  Smartphone,
  Users,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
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
import { AquaSentryIconSvg } from '../components/BrandMark';
import { AccessibilityButton } from '../components/DeviceBar';
import { LanguagePicker } from '../components/LanguagePicker';
import { loc, speechLocale } from '../i18n/localize';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import { getRepositories } from '../repositories';
import {
  REGION_CENTER,
  SIM_START,
  runEvaluation as runLocalEvaluation,
  simulateScenario,
  snapshotAtDay,
  type FarmSnapshot,
} from '../services/outbreak';
import { useAppStore } from '../store/useAppStore';
import type { EvaluationMetrics, Farm, OutbreakCluster, SignalKind } from '../types/domain';

type OfficerTab = 'map' | 'alerts' | 'eval' | 'gap' | 'farms';
type InvestigatorRole = 'officer' | 'admin';

const DAY_MS = 24 * 3_600_000;
const DEMO_SEED = 100;
const TARGET_DETECTION = 0.85;
const TARGET_FALSE_ALARM = 0.1;
const MIN_EVALUATION_FEEDBACK_MS = 500;

// Leaflet default marker assets are never used; avoid broken icon lookups.
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;

const RISK_COLOR = { high: '#d9383a', watch: '#e59a1b', healthy: '#22a45d', silent: '#94a3b8' } as const;

function farmColor(f: FarmSnapshot): string {
  if (f.riskLevel === 'high') return RISK_COLOR.high;
  if (f.riskLevel === 'watch') return RISK_COLOR.watch;
  return f.reporting === 'silent' ? RISK_COLOR.silent : RISK_COLOR.healthy;
}

function signalLabels(t: Translations['officer']): Record<SignalKind, string> {
  return {
    mortality: t.signalMortality,
    feeding: t.signalFeeding,
    ph: t.signalPh,
    temperature: t.signalTemperature,
  };
}

const FlyTo: React.FC<{ target: { lat: number; lng: number; key: number } | null }> = ({ target }) => {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 12, { duration: 0.8 });
  }, [target, map]);
  return null;
};

const Kpi: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: React.ReactNode;
  tone?: 'default' | 'risk' | 'good' | 'watch';
}> = ({ icon, label, value, sub, tone = 'default' }) => {
  const toneCls = {
    default: 'bg-aqua-tint text-teal-deep',
    risk: 'bg-risk-bg text-risk-text',
    good: 'bg-healthy-bg text-healthy-text',
    watch: 'bg-watch-bg text-watch-text',
  }[tone];
  return (
    <div className="bg-white rounded-[20px] p-4 shadow-card border border-teal-deep/5 flex items-start gap-3.5">
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${toneCls}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[12.5px] font-semibold text-ink-muted leading-tight">{label}</div>
        <div className="text-[28px] font-extrabold text-ink leading-tight tracking-tight">{value}</div>
        {sub && <div className="text-[12px] font-semibold text-ink-muted mt-0.5">{sub}</div>}
      </div>
    </div>
  );
};

const TargetChip: React.FC<{ ok: boolean; pass: string; fail: string }> = ({ ok, pass, fail }) => (
  <span
    className={`inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-bold ${
      ok ? 'bg-healthy-bg text-healthy-text' : 'bg-risk-bg text-risk-text'
    }`}
  >
    {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
    {ok ? pass : fail}
  </span>
);

const EvalResults: React.FC<{ metrics: EvaluationMetrics; t: Translations['officer'] }> = ({
  metrics,
  t,
}) => {
  const detectionOk = metrics.detectionRate >= TARGET_DETECTION;
  const falseOk = metrics.falseAlarmRate <= TARGET_FALSE_ALARM;
  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl px-4 py-3 flex items-center gap-2.5 text-[14px] font-bold ${
          detectionOk && falseOk ? 'bg-healthy-bg text-healthy-text' : 'bg-risk-bg text-risk-text'
        }`}
      >
        {detectionOk && falseOk ? (
          <CheckCircle2 className="w-5 h-5 shrink-0" />
        ) : (
          <XCircle className="w-5 h-5 shrink-0" />
        )}
        {detectionOk && falseOk ? t.allTargetsMet : t.targetsMissed}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-[20px] p-4 shadow-card">
          <div className="text-[12.5px] font-semibold text-ink-muted">{t.detectionRate}</div>
          <div className="text-[34px] font-extrabold text-ink leading-tight">
            {(metrics.detectionRate * 100).toFixed(0)}%
          </div>
          <TargetChip ok={detectionOk} pass={`${t.targetPass} ≥ 85%`} fail={t.targetFail} />
        </div>
        <div className="bg-white rounded-[20px] p-4 shadow-card">
          <div className="text-[12.5px] font-semibold text-ink-muted">{t.falseAlarmRate}</div>
          <div className="text-[34px] font-extrabold text-ink leading-tight">
            {(metrics.falseAlarmRate * 100).toFixed(0)}%
          </div>
          <TargetChip ok={falseOk} pass={`${t.targetPass} ≤ 10%`} fail={t.targetFail} />
        </div>
        <div className="bg-white rounded-[20px] p-4 shadow-card">
          <div className="text-[12.5px] font-semibold text-ink-muted">{t.medianDelay}</div>
          <div className="text-[34px] font-extrabold text-ink leading-tight">
            {metrics.medianDetectionDelayHours} h
          </div>
          <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-bold bg-aqua-tint text-teal-deep">
            n = {metrics.positiveRuns ?? metrics.runs}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 bg-white rounded-[20px] p-4 shadow-card">
          <div className="text-[14px] font-extrabold text-ink mb-3">{t.confusionTitle}</div>
          <div className="grid grid-cols-2 gap-2 text-center">
            {[
              ['TP', metrics.truePositives, 'bg-healthy-bg text-healthy-text'],
              ['FP', metrics.falsePositives, 'bg-risk-bg text-risk-text'],
              ['FN', metrics.falseNegatives, 'bg-watch-bg text-watch-text'],
              ['TN', metrics.trueNegatives, 'bg-aqua-tint text-teal-deep'],
            ].map(([k, v, cls]) => (
              <div key={String(k)} className={`rounded-2xl py-4 ${cls}`}>
                <div className="text-[12px] font-bold opacity-80">{k}</div>
                <div className="text-[30px] font-extrabold leading-tight">{v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-[20px] p-4 shadow-card">
          <div className="text-[14px] font-extrabold text-ink mb-2">{t.chartTitle}</div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.series ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5f2f4" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} width={30} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="injected" fill="#0b5d5b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="detected" fill="#22a45d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const OfficerConsoleScreen: React.FC<{ role: InvestigatorRole }> = ({ role }) => {
  const navigate = useNavigate();
  const { language } = useAppStore();
  const t = TRANSLATIONS[language].officer;
  const labels = signalLabels(t);
  const repositories = useMemo(() => getRepositories(), []);

  const [tab, setTab] = useState<OfficerTab>('map');
  const [day, setDay] = useState(14);
  const [playing, setPlaying] = useState(false);
  const [gapOn, setGapOn] = useState(false);
  const [focus, setFocus] = useState<{ lat: number; lng: number; key: number } | null>(null);
  const [evalMetrics, setEvalMetrics] = useState<EvaluationMetrics | null>(null);
  const [gapMetrics, setGapMetrics] = useState<EvaluationMetrics | null>(null);
  const [runningEval, setRunningEval] = useState(false);
  const [runningGap, setRunningGap] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [gapError, setGapError] = useState('');
  const [clock, setClock] = useState(() => new Date());
  const workflowRole = role;
  const [workflowClusters, setWorkflowClusters] = useState<OutbreakCluster[]>([]);
  const [workflowFarms, setWorkflowFarms] = useState<Farm[]>([]);
  const [workflowClusterId, setWorkflowClusterId] = useState('');
  const [workflowAssignee, setWorkflowAssignee] = useState('');
  const [workflowVisitAt, setWorkflowVisitAt] = useState(
    () => new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [workflowLabResult, setWorkflowLabResult] = useState('');
  const [workflowAdvisory, setWorkflowAdvisory] = useState('');
  const [workflowCloseReason, setWorkflowCloseReason] = useState('');
  const [workflowStatus, setWorkflowStatus] = useState('');
  const [workflowError, setWorkflowError] = useState('');
  const [workflowBusy, setWorkflowBusy] = useState(false);
  const [auditLogs, setAuditLogs] = useState<Awaited<ReturnType<typeof repositories.workflow.getAuditLog>>>([]);

  const scenario = useMemo(
    () =>
      simulateScenario({
        seed: DEMO_SEED,
        injectOutbreak: true,
        silentFraction: gapOn ? 0.3 : 0,
        lateReportHours: gapOn ? 12 : 0,
      }),
    [gapOn]
  );
  const snapshot = useMemo(() => snapshotAtDay(scenario, day), [scenario, day]);
  const dashboardClusters =
    workflowRole && repositories.mode === 'firebase' ? workflowClusters : snapshot.clusters;

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (repositories.mode !== 'firebase') return;
    let active = true;
    void Promise.all([
      repositories.workflow.getClusters(),
      repositories.alerts.getAllFarms(),
    ]).then(
      ([clusters, farms]) => {
        if (!active) return;
        setWorkflowClusters(clusters);
        setWorkflowClusterId(clusters[0]?.id ?? '');
        setWorkflowAdvisory(clusters[0]?.recommendedActionTe ?? '');
        setWorkflowFarms(farms);
      },
      (error: unknown) => {
        if (active) setWorkflowError(error instanceof Error ? error.message : String(error));
      }
    );
    return () => {
      active = false;
    };
  }, [repositories]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setDay((d) => (d >= 14 ? 1 : d + 1)), 900);
    return () => window.clearInterval(id);
  }, [playing]);

  const runEval = useCallback(async (gap: boolean) => {
    const setRunning = gap ? setRunningGap : setRunningEval;
    const setMetrics = gap ? setGapMetrics : setEvalMetrics;
    const setError = gap ? setGapError : setEvalError;
    const startedAt = Date.now();
    setRunning(true);
    setError('');
    try {
      setMetrics(await getRepositories().clusters.runEvaluation(gap));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const backendUnavailable =
        /analytics service token is not configured|evaluation rate limit exceeded|analytics evaluation failed/i.test(
          message
        );
      if (repositories.mode === 'firebase' && backendUnavailable) {
        try {
          setMetrics(
            runLocalEvaluation(
              gap ? { silentFraction: 0.3, lateReportHours: 12 } : undefined
            )
          );
        } catch (fallbackError) {
          const fallbackMessage =
            fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
          console.error(`${gap ? 'Gap' : 'Standard'} local evaluation failed.`, fallbackMessage);
          setError(fallbackMessage);
        }
      } else {
        console.error(`${gap ? 'Gap' : 'Standard'} evaluation failed.`, message);
        setError(message);
      }
    } finally {
      const remainingFeedbackMs = MIN_EVALUATION_FEEDBACK_MS - (Date.now() - startedAt);
      if (remainingFeedbackMs > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, remainingFeedbackMs));
      }
      setRunning(false);
    }
  }, []);

  const runWorkflowAction = async (action: () => Promise<unknown>) => {
    setWorkflowError('');
    setWorkflowBusy(true);
    try {
      const result = await action();
      const recipientCount =
        result &&
        typeof result === 'object' &&
        'recipientCount' in result &&
        typeof result.recipientCount === 'number'
          ? result.recipientCount
          : null;
      setWorkflowStatus(
        recipientCount === null
          ? t.workflowSuccess
          : `${t.workflowSuccess} ${recipientCount} ${t.workflowRecipients}.`
      );
    } catch (error) {
      setWorkflowError(error instanceof Error ? error.message : String(error));
    } finally {
      setWorkflowBusy(false);
    }
  };

  const exportCases = async () => {
    await runWorkflowAction(async () => {
      const csv = await repositories.workflow.exportCaseHistory();
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'aquasentry-case-history.csv';
      link.click();
      URL.revokeObjectURL(url);
    });
  };

  const loadAudit = async () => {
    await runWorkflowAction(async () => {
      setAuditLogs(await repositories.workflow.getAuditLog());
    });
  };

  const farmName = (f: { name: string; nameTe: string; nameHi?: string }) =>
    loc(language, f.name, f.nameTe, f.nameHi);
  const clusterAction = (c: OutbreakCluster) =>
    loc(language, c.recommendedActionEn, c.recommendedActionTe, c.recommendedActionHi);
  const dateLabel = (d: number) =>
    new Date(SIM_START + (d - 1) * DAY_MS).toLocaleDateString(speechLocale(language), {
      day: 'numeric',
      month: 'short',
    });
  const confidenceLabel = (c: OutbreakCluster['confidence']) =>
    c === 'high' ? t.confidenceHigh : c === 'medium' ? t.confidenceMedium : t.confidenceGap;

  const goTab = (next: OfficerTab) => {
    setTab(next);
  };

  const showOnMap = (c: OutbreakCluster) => {
    setFocus({ lat: c.center.lat, lng: c.center.lng, key: Date.now() });
    setTab('map');
  };

  const flaggedFarms = snapshot.farms.filter((f) => f.riskLevel !== 'healthy').length;
  const reportingFarms = snapshot.farms.filter((f) => f.reporting === 'reporting').length;
  const reportingPct = Math.round((reportingFarms / Math.max(1, snapshot.farms.length)) * 100);

  const navItems: Array<[OfficerTab, React.ReactNode]> = [
    ['map', <MapIcon className="w-5 h-5" key="m" />],
    ['alerts', <AlertTriangle className="w-5 h-5" key="a" />],
    ['eval', <BarChart3 className="w-5 h-5" key="e" />],
    ['gap', <WifiOff className="w-5 h-5" key="g" />],
    ['farms', <Users className="w-5 h-5" key="f" />],
  ];

  const clusterCards = (compact: boolean) =>
    dashboardClusters.length === 0 ? (
      <div className="bg-healthy-bg rounded-[20px] p-5 text-center text-[14px] font-bold text-healthy-text">
        {t.noClusters}
      </div>
    ) : (
      dashboardClusters.map((c) => (
        <article
          key={c.id}
          className="bg-white rounded-[22px] p-5 shadow-card border border-risk-accent/25 space-y-3.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[12px] font-bold text-ink-muted">{t.clusterId}</div>
              <div className="text-[17px] font-extrabold text-ink">{c.id}</div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span
                className={`px-3 py-1 rounded-full text-[12px] font-extrabold uppercase ${
                  c.severity === 'high' ? 'bg-risk-bg text-risk-text' : 'bg-watch-bg text-watch-text'
                }`}
              >
                {c.severity === 'high' ? t.severityHigh : t.severityWatch}
              </span>
              <span className="text-[11.5px] font-semibold text-ink-muted">
                {confidenceLabel(c.confidence)}
              </span>
            </div>
          </div>

          <div className="text-[12.5px] text-ink-muted font-medium">
            <strong className="text-ink">{t.windowLabel}:</strong>{' '}
            {new Date(c.windowStart).toLocaleString(speechLocale(language), {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            →{' '}
            {new Date(c.windowEnd).toLocaleString(speechLocale(language), {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            · {c.radiusKm} km
          </div>

          <div className="bg-aqua-mist rounded-2xl p-3.5 space-y-2.5">
            <div className="text-[13px] font-extrabold text-teal-deep">
              {t.contributingFarms} ({c.contributingFarmIds.length})
            </div>
            <ul className="space-y-2">
              {c.contributingFarms
                ? c.contributingFarms.slice(0, compact ? 4 : 99).map((f) => (
                    <li key={f.farmId} className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13px] font-bold text-ink mr-1">{farmName(f)}</span>
                      {f.signals.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded-full bg-white border border-teal-deep/10 text-[11px] font-semibold text-ink"
                        >
                          {labels[s]}
                        </span>
                      ))}
                    </li>
                  ))
                : c.contributingFarmIds.slice(0, compact ? 4 : 99).map((farmId) => (
                    <li key={farmId} className="text-[13px] font-bold text-ink">
                      {farmId}
                    </li>
                  ))}
              {compact && (c.contributingFarms?.length ?? 0) > 4 && (
                <li className="text-[12px] font-semibold text-ink-muted">
                  +{(c.contributingFarms?.length ?? 0) - 4} {t.farmsUnit}
                </li>
              )}
            </ul>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              [t.signalMortality, c.signals.mortalityUpFarms],
              [t.signalFeeding, c.signals.feedingDropFarms],
              [t.signalPh, c.signals.phDriftFarms],
              [t.signalTemperature, c.signals.tempAnomalyFarms],
            ].map(([label, n]) => (
              <div key={String(label)} className="rounded-xl bg-white border border-teal-deep/10 py-2 px-1">
                <div className="text-[18px] font-extrabold text-ink leading-none">{n}</div>
                <div className="text-[10.5px] font-semibold text-ink-muted leading-tight mt-1">
                  {label}
                </div>
              </div>
            ))}
          </div>

          <div className="text-[13px]">
            <div className="font-extrabold text-ink mb-1">{t.recommendedOfficerAction}</div>
            <p className="text-ink-muted leading-snug">{clusterAction(c)}</p>
          </div>

          <button
            type="button"
            onClick={() => showOnMap(c)}
            className="min-h-[42px] px-4 rounded-full bg-teal-deep text-white text-[13px] font-bold flex items-center gap-2"
          >
            <MapIcon className="w-4 h-4" />
            {t.showOnMap}
          </button>
        </article>
      ))
    );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-[250px] shrink-0 bg-teal-deep text-white lg:min-h-screen p-4 lg:p-5 flex lg:flex-col gap-4">
        <div className="hidden lg:flex items-center gap-3 pb-4 border-b border-white/15">
          <span className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center">
            <AquaSentryIconSvg className="w-8 h-8" />
          </span>
          <div>
            <div className="text-[17px] font-extrabold leading-tight">AquaSentry</div>
            <div className="text-[12px] font-semibold text-white/75">{t.title}</div>
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto flex-1 lg:flex-none" aria-label={t.title}>
          {navItems.map(([key, icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => goTab(key)}
              aria-current={tab === key ? 'page' : undefined}
              className={`min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-[14.5px] font-bold whitespace-nowrap transition ${
                tab === key ? 'bg-white text-teal-deep' : 'text-white/90 hover:bg-white/10'
              }`}
            >
              {icon}
              {t.tabs[key]}
              {key === 'alerts' && dashboardClusters.length > 0 && (
                <span className="ml-auto px-2 py-0.5 rounded-full bg-risk-accent text-white text-[11px] font-extrabold">
                  {dashboardClusters.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="lg:mt-auto flex lg:flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-[44px] px-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-[13.5px] font-bold flex items-center gap-2.5"
          >
            <Smartphone className="w-5 h-5" />
            {t.farmerApp}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold text-ink tracking-tight leading-tight">
              {t.tabs[tab]}
            </h1>
            <p className="text-[14px] font-semibold text-ink-muted">
              {t.subtitle} · {t.region}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="min-h-[40px] px-3.5 rounded-full bg-white border border-teal-deep/15 shadow-sm flex items-center gap-2 text-[13px] font-bold text-ink">
              <span className="relative flex w-2.5 h-2.5">
                <span className="absolute inline-flex w-full h-full rounded-full bg-healthy-accent opacity-60 animate-ping" />
                <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-healthy-accent" />
              </span>
              <span className="uppercase tracking-wide text-healthy-text text-[12px]">
                {TRANSLATIONS[language].device.live}
              </span>
              <Clock className="w-4 h-4 text-ink-muted" />
              <span className="tabular-nums">{clock.toLocaleTimeString(speechLocale(language))}</span>
            </span>
            <AccessibilityButton />
            <LanguagePicker />
          </div>
        </header>

        <section className="rounded-[22px] border border-teal-deep/10 bg-white p-4 sm:p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-extrabold text-ink">{t.workflowTitle}</h2>
              <p className="mt-1 text-[13px] text-ink-muted">{t.workflowHint}</p>
            </div>
          </div>

          {repositories.mode !== 'firebase' ? (
            <p className="rounded-xl bg-aqua-mist p-3 text-[13px] text-ink-muted">
              {t.workflowRequiresFirebase}
            </p>
          ) : (
            <div className="space-y-4">
              <div className="text-[13px] font-bold text-healthy-text">
                {t.workflowSignedIn}: {workflowRole}
              </div>
              {workflowClusters.length === 0 ? (
                <p className="rounded-xl bg-watch-bg p-3 text-[13px] text-watch-text">{t.noClusters}</p>
              ) : (
                <>
                  <label className="grid max-w-xl gap-1 text-[12px] font-bold text-ink-muted">
                    {t.workflowCluster}
                    <select
                      value={workflowClusterId}
                      onChange={(event) => {
                        const nextId = event.target.value;
                        setWorkflowClusterId(nextId);
                        setWorkflowAdvisory(
                          workflowClusters.find((cluster) => cluster.id === nextId)?.recommendedActionTe ?? ''
                        );
                      }}
                      className="min-h-[42px] rounded-xl border border-teal-deep/15 bg-white px-3 text-[14px] text-ink"
                    >
                      {workflowClusters.map((cluster) => (
                        <option key={cluster.id} value={cluster.id}>
                          {cluster.id} · {cluster.severity}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void runWorkflowAction(() =>
                          repositories.workflow.assignVisit(
                            workflowClusterId,
                            workflowAssignee,
                            new Date(workflowVisitAt).toISOString()
                          )
                        );
                      }}
                      className="rounded-2xl bg-aqua-mist p-3 space-y-2"
                    >
                      <label className="grid gap-1 text-[12px] font-bold text-ink-muted">
                        {t.workflowAssignee}
                        <input
                          required
                          value={workflowAssignee}
                          onChange={(event) => setWorkflowAssignee(event.target.value)}
                          className="min-h-[38px] rounded-lg border border-teal-deep/15 px-2 text-[13px] text-ink"
                        />
                      </label>
                      <label className="grid gap-1 text-[12px] font-bold text-ink-muted">
                        {t.workflowVisitAt}
                        <input
                          required
                          type="datetime-local"
                          value={workflowVisitAt}
                          onChange={(event) => setWorkflowVisitAt(event.target.value)}
                          className="min-h-[38px] w-full rounded-lg border border-teal-deep/15 px-2 text-[12px] text-ink"
                        />
                      </label>
                      <button disabled={workflowBusy || !workflowClusterId} className="min-h-[38px] rounded-full bg-teal-deep px-3 text-[12px] font-bold text-white disabled:opacity-60">
                        {t.workflowAssignVisit}
                      </button>
                    </form>

                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void runWorkflowAction(() =>
                          repositories.workflow.recordLabResult(workflowClusterId, workflowLabResult)
                        );
                      }}
                      className="rounded-2xl bg-aqua-mist p-3 space-y-2"
                    >
                      <label className="grid gap-1 text-[12px] font-bold text-ink-muted">
                        {t.workflowLabResult}
                        <textarea
                          required
                          maxLength={2000}
                          value={workflowLabResult}
                          onChange={(event) => setWorkflowLabResult(event.target.value)}
                          className="min-h-[86px] rounded-lg border border-teal-deep/15 p-2 text-[13px] text-ink"
                        />
                      </label>
                      <button disabled={workflowBusy || !workflowClusterId} className="min-h-[38px] rounded-full bg-teal-deep px-3 text-[12px] font-bold text-white disabled:opacity-60">
                        <FileCheck2 className="mr-1 inline h-4 w-4" />
                        {t.workflowRecordLab}
                      </button>
                    </form>

                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void runWorkflowAction(async () => {
                          return repositories.workflow.sendTeluguAdvisory(
                            workflowClusterId,
                            workflowAdvisory
                          );
                        });
                      }}
                      className="rounded-2xl bg-aqua-mist p-3 space-y-2"
                    >
                      <label className="grid gap-1 text-[12px] font-bold text-ink-muted">
                        {t.workflowAdvisory}
                        <textarea
                          required
                          maxLength={2000}
                          value={workflowAdvisory}
                          onChange={(event) => setWorkflowAdvisory(event.target.value)}
                          className="min-h-[86px] rounded-lg border border-teal-deep/15 p-2 text-[13px] text-ink"
                        />
                      </label>
                      <button disabled={workflowBusy || !workflowClusterId} className="min-h-[38px] rounded-full bg-teal-deep px-3 text-[12px] font-bold text-white disabled:opacity-60">
                        {t.workflowSendAdvisory}
                      </button>
                    </form>

                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void runWorkflowAction(() =>
                          repositories.workflow.closeCase(workflowClusterId, workflowCloseReason)
                        );
                      }}
                      className="rounded-2xl bg-aqua-mist p-3 space-y-2"
                    >
                      <label className="grid gap-1 text-[12px] font-bold text-ink-muted">
                        {t.workflowCloseReason}
                        <textarea
                          maxLength={1000}
                          value={workflowCloseReason}
                          onChange={(event) => setWorkflowCloseReason(event.target.value)}
                          className="min-h-[86px] rounded-lg border border-teal-deep/15 p-2 text-[13px] text-ink"
                        />
                      </label>
                      <button disabled={workflowBusy || !workflowClusterId} className="min-h-[38px] rounded-full bg-risk-text px-3 text-[12px] font-bold text-white disabled:opacity-60">
                        {t.workflowCloseCase}
                      </button>
                    </form>
                  </div>
                </>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void exportCases()}
                  disabled={workflowBusy}
                  className="min-h-[40px] rounded-full border border-teal-deep/20 px-4 text-[12px] font-bold text-teal-deep inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {t.workflowExport}
                </button>
                {workflowRole === 'admin' && (
                  <button
                    type="button"
                    onClick={() => void loadAudit()}
                    disabled={workflowBusy}
                    className="min-h-[40px] rounded-full border border-teal-deep/20 px-4 text-[12px] font-bold text-teal-deep disabled:opacity-60"
                  >
                    {t.workflowAudit}
                  </button>
                )}
              </div>
              {auditLogs.length > 0 && (
                <div className="rounded-xl bg-aqua-mist p-3">
                  <h3 className="text-[13px] font-extrabold text-ink">{t.workflowAuditAction}</h3>
                  <ul className="mt-2 space-y-1 text-[12px] text-ink-muted">
                    {auditLogs.slice(0, 5).map((entry) => (
                      <li key={entry.id}>
                        {entry.action} · {entry.role} · {entry.occurredAt ?? ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          {workflowStatus && <p role="status" className="text-[13px] font-semibold text-healthy-text">{workflowStatus}</p>}
          {workflowError && <p role="alert" className="text-[13px] font-semibold text-risk-text">{workflowError}</p>}
        </section>

        {/* KPI row */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <Kpi
            icon={<AlertTriangle className="w-6 h-6" />}
            label={t.kpiClusters}
            value={String(dashboardClusters.length)}
            tone={dashboardClusters.length > 0 ? 'risk' : 'good'}
            sub={`D${day} · ${dateLabel(day)}`}
          />
          <Kpi
            icon={<Activity className="w-6 h-6" />}
            label={t.kpiFlaggedFarms}
            value={`${flaggedFarms}`}
            tone={flaggedFarms > 0 ? 'watch' : 'good'}
            sub={`/ ${snapshot.farms.length} ${t.farmsUnit}`}
          />
          <Kpi
            icon={<WifiOff className="w-6 h-6" />}
            label={t.kpiReporting}
            value={`${reportingPct}%`}
            tone={snapshot.gap.dataGapDetected ? 'watch' : 'good'}
            sub={snapshot.gap.dataGapDetected ? t.confidenceGap : t.gapStatusNormal}
          />
          <Kpi
            icon={<ShieldCheck className="w-6 h-6" />}
            label={t.kpiDetection}
            value={evalMetrics ? `${(evalMetrics.detectionRate * 100).toFixed(0)}%` : '—'}
            tone={evalMetrics && evalMetrics.detectionRate >= TARGET_DETECTION ? 'good' : 'default'}
            sub={
              evalMetrics
                ? `${t.falseAlarmRate}: ${(evalMetrics.falseAlarmRate * 100).toFixed(0)}%`
                : runningEval
                  ? t.runningEvaluation
                  : t.evaluationNotRun
            }
          />
        </section>

        {/* OVERVIEW: map + alerts */}
        {tab === 'map' && (
          <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            <div className="xl:col-span-2 space-y-4">
              <div className="bg-white rounded-[24px] shadow-card border border-teal-deep/5 overflow-hidden">
                <div className="px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[16px] font-extrabold text-ink">{t.mapTitle}</h2>
                  <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold text-ink-muted">
                    {(
                      [
                        [RISK_COLOR.healthy, t.legendHealthy],
                        [RISK_COLOR.watch, t.legendWatch],
                        [RISK_COLOR.high, t.legendHigh],
                        [RISK_COLOR.silent, t.legendSilent],
                      ] as const
                    ).map(([color, label]) => (
                      <span key={label} className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="h-[420px] lg:h-[540px] bg-[#d8e8dc]">
                  <MapContainer
                    center={[REGION_CENTER.lat, REGION_CENTER.lng]}
                    zoom={11}
                    scrollWheelZoom={false}
                    attributionControl={false}
                    className="w-full h-full"
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <FlyTo target={focus} />
                    {dashboardClusters.map((c) => (
                      <Circle
                        key={c.id}
                        center={[c.center.lat, c.center.lng]}
                        radius={c.radiusKm * 1000}
                        pathOptions={{
                          color: '#d9383a',
                          weight: 2.5,
                          dashArray: c.confidence === 'reduced_data_gap' ? '6 4' : undefined,
                          fillColor: '#d9383a',
                          fillOpacity: 0.18,
                        }}
                      >
                        <Popup>
                          <strong>{c.id}</strong>
                          <div>
                            {c.contributingFarmIds.length} {t.farmsUnit}
                          </div>
                        </Popup>
                      </Circle>
                    ))}
                    {workflowRole && repositories.mode === 'firebase'
                      ? workflowFarms.map((farm) => (
                          <CircleMarker
                            key={farm.id}
                            center={[farm.location.lat, farm.location.lng]}
                            radius={farm.riskLevel === 'high' ? 10 : farm.riskLevel === 'watch' ? 8 : 6}
                            pathOptions={{
                              color: '#ffffff',
                              weight: 2,
                              fillColor:
                                farm.riskLevel === 'high'
                                  ? RISK_COLOR.high
                                  : farm.riskLevel === 'watch'
                                    ? RISK_COLOR.watch
                                    : RISK_COLOR.healthy,
                              fillOpacity: 0.95,
                            }}
                          >
                            <Popup>
                              <div className="text-xs space-y-1">
                                <strong>{farmName(farm)}</strong>
                                <div>
                                  {farm.pondCount} {t.pondsUnit}
                                </div>
                                <div>
                                  {farm.riskLevel === 'high'
                                    ? t.severityHigh
                                    : farm.riskLevel === 'watch'
                                      ? t.severityWatch
                                      : t.legendHealthy}
                                </div>
                              </div>
                            </Popup>
                          </CircleMarker>
                        ))
                      : snapshot.farms.map((f) => (
                      <CircleMarker
                        key={f.farm.id}
                        center={[f.farm.lat, f.farm.lng]}
                        radius={f.riskLevel === 'high' ? 10 : f.riskLevel === 'watch' ? 8 : 6}
                        pathOptions={{
                          color: '#ffffff',
                          weight: 2,
                          fillColor: farmColor(f),
                          fillOpacity: 0.95,
                        }}
                      >
                        <Popup>
                          <div className="text-xs space-y-1">
                            <strong>{farmName(f.farm)}</strong>
                            {f.signals.length === 0 ? (
                              <div>
                                {f.reporting === 'silent' ? t.legendSilent : t.legendHealthy}
                              </div>
                            ) : (
                              f.signals.map((s) => <div key={s}>• {labels[s]}</div>)
                            )}
                          </div>
                        </Popup>
                      </CircleMarker>
                    ))}
                  </MapContainer>
                </div>
              </div>

              <div className="bg-white rounded-[22px] p-4 sm:p-5 shadow-card border border-teal-deep/5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15px] font-extrabold text-ink">
                    {t.daySliderLabel}: D{day} / D14 · {dateLabel(day)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="min-h-[42px] px-4 rounded-full bg-teal-deep text-white text-[13.5px] font-bold flex items-center gap-1.5"
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {playing ? t.pauseTimeline : t.playTimeline}
                  </button>
                </div>
                <input
                  type="range"
                  min={1}
                  max={14}
                  value={day}
                  onChange={(e) => setDay(Number(e.target.value))}
                  aria-label={t.daySliderLabel}
                  className="w-full accent-[#038d93] h-6"
                />
                <div className="flex justify-between text-[11.5px] font-semibold text-ink-muted">
                  <span>D1</span>
                  <span>D7</span>
                  <span>D14</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-[16px] font-extrabold text-ink">
                {t.alertsTitle} ({dashboardClusters.length})
              </h2>
              {clusterCards(true)}
            </div>
          </section>
        )}

        {/* ALERT DETAIL */}
        {tab === 'alerts' && (
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            {clusterCards(false)}
            <div className="bg-white rounded-[22px] p-5 shadow-card space-y-2">
              <div className="text-[14px] font-extrabold text-ink">
                {t.daySliderLabel}: D{day} · {dateLabel(day)}
              </div>
              <input
                type="range"
                min={1}
                max={14}
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                aria-label={t.daySliderLabel}
                className="w-full accent-[#038d93] h-6"
              />
            </div>
          </section>
        )}

        {/* EVALUATION */}
        {tab === 'eval' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void runEval(false)}
                disabled={runningEval}
                aria-busy={runningEval}
                className="min-h-[50px] px-6 rounded-full btn-listen-pill font-bold text-[15px] flex items-center gap-2.5 disabled:opacity-70"
              >
                <Activity className={`w-5 h-5 ${runningEval ? 'animate-spin' : ''}`} />
                {runningEval ? t.runningEvaluation : t.runEvaluation}
              </button>
              <span className="text-[13px] font-semibold text-ink-muted">{t.datasetNote}</span>
            </div>

            {runningEval && (
              <p role="status" aria-live="polite" className="text-sm font-semibold text-teal-deep">
                {t.runningEvaluation}
              </p>
            )}
            {evalError && (
              <p role="alert" className="rounded-xl bg-risk-bg p-3 text-sm font-semibold text-risk-text">
                {t.evaluationFailed}: {evalError}
              </p>
            )}
            {evalMetrics && <EvalResults metrics={evalMetrics} t={t} />}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-[20px] p-5 shadow-card space-y-2">
                <div className="text-[14px] font-extrabold text-ink">{t.methodTitle}</div>
                <p className="text-[13.5px] text-ink-muted leading-relaxed">{t.methodBody}</p>
              </div>
              {evalMetrics?.params && (
                <div className="bg-white rounded-[20px] p-5 shadow-card space-y-2">
                  <div className="text-[14px] font-extrabold text-ink">{t.paramsLabel}</div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
                    <dt className="text-ink-muted font-semibold">ε space</dt>
                    <dd className="font-bold text-ink">{evalMetrics.params.spatialEpsKm} km</dd>
                    <dt className="text-ink-muted font-semibold">ε time</dt>
                    <dd className="font-bold text-ink">{evalMetrics.params.temporalEpsHours} h</dd>
                    <dt className="text-ink-muted font-semibold">min samples</dt>
                    <dd className="font-bold text-ink">{evalMetrics.params.minSamples}</dd>
                    <dt className="text-ink-muted font-semibold">min farms</dt>
                    <dd className="font-bold text-ink">{evalMetrics.params.minDistinctFarms}</dd>
                    <dt className="text-ink-muted font-semibold">runs</dt>
                    <dd className="font-bold text-ink">
                      {evalMetrics.positiveRuns ?? '—'} + / {evalMetrics.negativeRuns ?? '—'} −
                    </dd>
                  </dl>
                </div>
              )}
            </div>
          </section>
        )}

        {/* GAP TEST */}
        {tab === 'gap' && (
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            <div className="bg-white rounded-[22px] p-5 shadow-card space-y-4">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[15px] font-extrabold text-ink leading-snug">
                  {t.gapToggleLabel}
                </span>
                <input
                  type="checkbox"
                  checked={gapOn}
                  onChange={(e) => setGapOn(e.target.checked)}
                  className="w-6 h-6 accent-[#038d93] shrink-0"
                />
              </label>

              <div
                className={`rounded-2xl p-3.5 flex items-center gap-2.5 text-[13.5px] font-bold ${
                  snapshot.gap.dataGapDetected
                    ? 'bg-watch-bg text-watch-text'
                    : 'bg-healthy-bg text-healthy-text'
                }`}
              >
                {snapshot.gap.dataGapDetected ? (
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                )}
                {snapshot.gap.dataGapDetected ? t.gapStatusActive : t.gapStatusNormal}
              </div>

              <dl className="grid grid-cols-3 gap-3 text-center">
                {[
                  [t.gapObserved, `${Math.round(snapshot.gap.observedRate * 100)}%`],
                  [t.gapExpected, `${Math.round(snapshot.gap.expectedRate * 100)}%`],
                  [t.gapLate, String(snapshot.gap.lateArrivalsBuffered)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-aqua-mist py-3 px-2">
                    <dd className="text-[22px] font-extrabold text-ink leading-none">{v}</dd>
                    <dt className="text-[11px] font-semibold text-ink-muted mt-1.5 leading-tight">{k}</dt>
                  </div>
                ))}
              </dl>

              <p className="text-[13px] text-ink-muted leading-relaxed">{t.gapExplanation}</p>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-[22px] p-5 shadow-card space-y-3">
                <div className="text-[14px] font-extrabold text-ink">{t.gapScenario}</div>
                <button
                  type="button"
                  onClick={() => void runEval(true)}
                  disabled={runningGap}
                  aria-busy={runningGap}
                  className="min-h-[50px] px-6 rounded-full btn-listen-pill font-bold text-[15px] flex items-center gap-2.5 disabled:opacity-70"
                >
                  <Activity className={`w-5 h-5 ${runningGap ? 'animate-spin' : ''}`} />
                  {runningGap ? t.runningGapTest : t.runGapTest}
                </button>
                {runningGap && (
                  <p role="status" aria-live="polite" className="text-sm font-semibold text-teal-deep">
                    {t.runningGapTest}
                  </p>
                )}
                {gapError && (
                  <p role="alert" className="rounded-xl bg-risk-bg p-3 text-sm font-semibold text-risk-text">
                    {t.evaluationFailed}: {gapError}
                  </p>
                )}
              </div>

              {gapMetrics && (
                <>
                  <div className="bg-white rounded-[20px] p-4 shadow-card flex items-center justify-between gap-3">
                    <span className="text-[13.5px] font-extrabold text-ink">{t.falseAlertsInGap}</span>
                    <span
                      className={`text-[24px] font-extrabold flex items-center gap-1.5 ${
                        gapMetrics.falsePositives === 0 ? 'text-healthy-text' : 'text-risk-text'
                      }`}
                    >
                      <ShieldCheck className="w-6 h-6" />
                      {gapMetrics.falsePositives} / {gapMetrics.negativeRuns ?? gapMetrics.runs}
                    </span>
                  </div>
                  <div className="text-[14px] font-extrabold text-ink">{t.gapResultTitle}</div>
                  <EvalResults metrics={gapMetrics} t={t} />
                </>
              )}
            </div>
          </section>
        )}

        {/* FARMS */}
        {tab === 'farms' && (
          <section className="bg-white rounded-[22px] shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-aqua-mist text-ink-muted text-[12px] uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 font-bold">{t.colFarm}</th>
                    <th className="px-4 py-3 font-bold">{t.colStatus}</th>
                    <th className="px-4 py-3 font-bold">{t.colSignals}</th>
                    <th className="px-4 py-3 font-bold">{t.colLastReport}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...snapshot.farms]
                    .sort(
                      (a, b) =>
                        Number(b.riskLevel === 'high') - Number(a.riskLevel === 'high') ||
                        Number(b.riskLevel === 'watch') - Number(a.riskLevel === 'watch') ||
                        a.farm.id.localeCompare(b.farm.id)
                    )
                    .map((f) => (
                      <tr key={f.farm.id} className="border-t border-teal-deep/5">
                        <td className="px-4 py-2.5 font-bold text-ink">{farmName(f.farm)}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-bold text-white"
                            style={{ backgroundColor: farmColor(f) }}
                          >
                            {f.riskLevel === 'high'
                              ? t.statusFlagged
                              : f.riskLevel === 'watch'
                                ? t.legendWatch
                                : f.reporting === 'silent'
                                  ? t.statusSilent
                                  : t.statusReporting}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1.5">
                            {f.signals.map((s) => (
                              <span
                                key={s}
                                className="px-2 py-0.5 rounded-full bg-aqua-tint text-[11.5px] font-semibold text-teal-deep"
                              >
                                {labels[s]}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-ink-muted font-medium">
                          {f.lastReportAt
                            ? new Date(f.lastReportAt).toLocaleString(speechLocale(language), {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : t.noReportYet}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
