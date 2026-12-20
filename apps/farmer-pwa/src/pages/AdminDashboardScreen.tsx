import React, { useEffect, useState } from 'react';
import { Activity, BadgeIndianRupee, Droplets, Save, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { setSafeRanges } from '../config/constants';
import { loc } from '../i18n/localize';
import { getRepositories } from '../repositories';
import { DEFAULT_ADMIN_SETTINGS, validateAdminSettings, type AdminSettings } from '../services/adminSettings';
import type { MetricKey } from '../config/constants';
import { useAppStore } from '../store/useAppStore';

const METRICS: Array<{ key: MetricKey; label: string; unit: string }> = [
  { key: 'temperature', label: 'Water temperature', unit: '°C' },
  { key: 'ph', label: 'Water pH', unit: 'pH' },
  { key: 'tds', label: 'Total dissolved solids', unit: 'ppm' },
  { key: 'salinity', label: 'Salinity', unit: 'ppt' },
];

export const AdminDashboardScreen: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppStore((state) => state.language);
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_ADMIN_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    void getRepositories().adminSettings.getSettings().then(
      (nextSettings) => {
        if (!active) return;
        setSettings(nextSettings);
        setSafeRanges(nextSettings.waterQualityRanges);
        setLoading(false);
      },
      (reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : String(reason));
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const saveSettings = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const validSettings = validateAdminSettings(settings);
      await getRepositories().adminSettings.saveSettings(validSettings);
      setSafeRanges(validSettings.waterQualityRanges);
      setSaved(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
  };

  const updateRange = (key: MetricKey, field: 'min' | 'max' | 'warnMargin', value: string) => {
    const numberValue = value === '' ? 0 : Number(value);
    setSettings((current) => ({
      ...current,
      waterQualityRanges: {
        ...current.waterQualityRanges,
        [key]: { ...current.waterQualityRanges[key], [field]: numberValue },
      },
    }));
    setSaved(false);
  };

  const copy = {
    title: loc(language, 'Administrator dashboard', 'నిర్వాహక డ్యాష్‌బోర్డ్', 'प्रशासक डैशबोर्ड'),
    subtitle: loc(language, 'Manage published market rates and pond alert rules.', 'మార్కెట్ ధరలు మరియు చెరువు హెచ్చరిక నియమాలను నిర్వహించండి.', 'बाज़ार भाव और तालाब अलर्ट नियम प्रबंधित करें।'),
    profile: loc(language, 'AquaSentry administrator', 'AquaSentry నిర్వాహకుడు', 'AquaSentry प्रशासक'),
    market: loc(language, 'Published shrimp market rate', 'ప్రచురించిన రొయ్యల మార్కెట్ ధర', 'प्रकाशित झींगा बाज़ार भाव'),
    marketHint: loc(language, 'Reference price shown to farmers', 'రైతులకు చూపించే సూచన ధర', 'किसानों को दिखाया जाने वाला संदर्भ भाव'),
    perKg: loc(language, '₹ per kg', '₹ / కిలో', '₹ / किग्रा'),
    ranges: loc(language, 'Water-quality alert rules', 'నీటి నాణ్యత హెచ్చరిక నియమాలు', 'पानी की गुणवत्ता के अलर्ट नियम'),
    healthy: loc(language, 'Healthy min', 'ఆరోగ్యకరమైన కనిష్ఠం', 'स्वस्थ न्यूनतम'),
    maximum: loc(language, 'Healthy max', 'ఆరోగ్యకరమైన గరిష్ఠం', 'स्वस्थ अधिकतम'),
    warning: loc(language, 'Warning margin', 'హెచ్చరిక మార్జిన్', 'चेतावनी सीमा'),
    save: loc(language, 'Save controls', 'నియంత్రణలను సేవ్ చేయండి', 'नियंत्रण सहेजें'),
    saving: loc(language, 'Saving…', 'సేవ్ అవుతోంది…', 'सहेज रहा है…'),
    saved: loc(language, 'Settings saved. Farmer risk checks now use these thresholds.', 'సెట్టింగ్‌లు సేవ్ అయ్యాయి. రైతుల రిస్క్ తనిఖీలు ఈ పరిమితులను ఉపయోగిస్తాయి.', 'सेटिंग सहेजी गई। किसान जोखिम जाँच अब इन्हीं सीमाओं का उपयोग करेगी।'),
    loading: loc(language, 'Loading administrator settings…', 'నిర్వాహక సెట్టింగ్‌లు లోడ్ అవుతున్నాయి…', 'प्रशासक सेटिंग लोड हो रही हैं…'),
    officer: loc(language, 'Open investigator console', 'అధికారి కన్సోల్ తెరవండి', 'जांचकर्ता कंसोल खोलें'),
  };

  return (
    <main className="min-h-screen bg-paper px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-aqua-tint px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-teal-deep">
              <ShieldCheck className="h-4 w-4" />
              {copy.profile}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">{copy.title}</h1>
            <p className="mt-1 text-sm text-ink-muted">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/officer')}
            className="min-h-11 rounded-full border border-teal-deep/20 bg-white px-4 text-sm font-bold text-teal-deep"
          >
            {copy.officer}
          </button>
        </header>

        {loading ? (
          <p role="status" className="rounded-2xl bg-white p-5 text-sm font-semibold text-ink-muted shadow-card">{copy.loading}</p>
        ) : (
          <form onSubmit={(event) => void saveSettings(event)} className="space-y-5">
            <section className="rounded-[22px] border border-teal-deep/10 bg-white p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-healthy-bg text-healthy-text">
                  <BadgeIndianRupee className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-extrabold text-ink">{copy.market}</h2>
                  <p className="mt-1 text-sm text-ink-muted">{copy.marketHint}</p>
                  <label className="mt-4 flex max-w-sm items-center gap-3">
                    <span className="sr-only">{copy.market}</span>
                    <input
                      type="number"
                      min="0.01"
                      max="100000"
                      step="0.01"
                      required
                      value={settings.marketRatePerKg}
                      onChange={(event) => {
                        setSettings((current) => ({ ...current, marketRatePerKg: Number(event.target.value) }));
                        setSaved(false);
                      }}
                      className="min-h-12 w-full rounded-xl border border-teal-deep/20 px-3 text-lg font-extrabold text-ink"
                    />
                    <span className="shrink-0 text-sm font-bold text-ink-muted">{copy.perKg}</span>
                  </label>
                </div>
              </div>
            </section>

            <section className="rounded-[22px] border border-teal-deep/10 bg-white p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-watch-bg text-watch-text">
                  <Droplets className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-ink">{copy.ranges}</h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {loc(language, 'Changes apply to pond status and the rule-based disease risk assessment.', 'మార్పులు చెరువు స్థితి మరియు రూల్-బేస్డ్ వ్యాధి రిస్క్ అంచనాకు వర్తిస్తాయి.', 'बदल तालाब स्थिति और नियम-आधारित रोग जोखिम आकलन पर लागू होते हैं।')}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {METRICS.map(({ key, label, unit }) => (
                  <fieldset key={key} className="grid gap-2 rounded-2xl bg-paper p-3 sm:grid-cols-[minmax(130px,1fr)_repeat(3,minmax(100px,0.8fr))] sm:items-end">
                    <legend className="sr-only">{label}</legend>
                    <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
                      <Activity className="h-4 w-4 text-teal-deep" />
                      {loc(
                        language,
                        label,
                        key === 'temperature' ? 'నీటి ఉష్ణోగ్రత' : key === 'ph' ? 'నీటి pH' : key === 'tds' ? 'మొత్తం కరిగిన ఘనాలు' : 'లవణీయత',
                        key === 'temperature' ? 'पानी का तापमान' : key === 'ph' ? 'पानी का pH' : key === 'tds' ? 'कुल घुले ठोस' : 'लवणता'
                      )}
                    </div>
                    {([
                      ['min', copy.healthy],
                      ['max', copy.maximum],
                      ['warnMargin', copy.warning],
                    ] as const).map(([field, fieldLabel]) => (
                      <label key={field} className="grid gap-1 text-[11px] font-bold text-ink-muted">
                        {fieldLabel} ({unit})
                        <input
                          type="number"
                          min="0"
                          step={key === 'ph' || key === 'temperature' ? '0.1' : '1'}
                          required
                          value={settings.waterQualityRanges[key][field]}
                          onChange={(event) => updateRange(key, field, event.target.value)}
                          className="min-h-10 rounded-lg border border-teal-deep/15 bg-white px-2 text-sm font-bold text-ink"
                        />
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>
            </section>

            {error && <p role="alert" className="rounded-xl bg-risk-bg p-3 text-sm font-semibold text-risk-text">{error}</p>}
            {saved && <p role="status" className="rounded-xl bg-healthy-bg p-3 text-sm font-semibold text-healthy-text">{copy.saved}</p>}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-teal-deep px-6 text-sm font-bold text-white disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? copy.saving : copy.save}
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
