import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import { ScreenHeader } from '../components/ScreenHeader';
import { loc } from '../i18n/localize';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';
import type { Language } from '../types/domain';

type QuoteKey = 'shrimp' | 'seed' | 'fertilizer';
type QuoteCopy = {
  title: string;
  note: string;
  edit: string;
  shrimp: string;
  seed: string;
  fertilizer: string;
  perKg: string;
  perThousand: string;
  priceLabel: string;
  saveError: string;
};

const COPY: Record<Language, QuoteCopy> = {
  en: {
    title: 'Farm investments & market prices',
    note: 'Planning quotes only — enter today’s prices from your shrimp buyer and input suppliers. These are not live market rates.',
    edit: 'Edit local quotes',
    shrimp: 'Shrimp market rate',
    seed: 'Shrimp seed (PL) rate',
    fertilizer: 'Fertilizer rate',
    perKg: '₹ / kg',
    perThousand: '₹ / 1,000 PL',
    priceLabel: 'Rate in rupees',
    saveError: 'Could not save your quotes on this device. Check browser storage and try again.',
  },
  hi: {
    title: 'फार्म निवेश और बाज़ार भाव',
    note: 'ये केवल योजना के लिए स्थानीय भाव हैं — आज के खरीदार और सप्लायर के भाव दर्ज करें। ये लाइव बाज़ार भाव नहीं हैं।',
    edit: 'स्थानीय भाव बदलें',
    shrimp: 'झींगा बाज़ार भाव',
    seed: 'झींगा बीज (PL) भाव',
    fertilizer: 'खाद का भाव',
    perKg: '₹ / किग्रा',
    perThousand: '₹ / 1,000 PL',
    priceLabel: 'रुपये में भाव',
    saveError: 'आपके भाव इस डिवाइस पर सेव नहीं हो पाए। ब्राउज़र स्टोरेज जाँचकर फिर कोशिश करें।',
  },
  te: {
    title: 'వ్యవసాయ పెట్టుబడులు & మార్కెట్ ధరలు',
    note: 'ప్రణాళిక కోసం స్థానిక ధరలు మాత్రమే — ఈరోజు కొనుగోలుదారు, సరఫరాదారుల ధరలను నమోదు చేయండి. ఇవి ప్రత్యక్ష మార్కెట్ ధరలు కావు.',
    edit: 'స్థానిక ధరలను మార్చండి',
    shrimp: 'రొయ్యల మార్కెట్ ధర',
    seed: 'రొయ్య పిల్లల (PL) ధర',
    fertilizer: 'ఎరువు ధర',
    perKg: '₹ / కిలో',
    perThousand: '₹ / 1,000 PL',
    priceLabel: 'రూపాయల్లో ధర',
    saveError: 'ధరలను ఈ పరికరంలో సేవ్ చేయలేకపోయాం. బ్రౌజర్ స్టోరేజ్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
  },
};

const PRICE_DEFAULTS: Record<QuoteKey, number> = { shrimp: 420, seed: 500, fertilizer: 35 };
const QUOTE_KEYS: QuoteKey[] = ['shrimp', 'seed', 'fertilizer'];
const STORAGE_KEY = 'aquasentry_local_quotes';

function readQuotes(): Record<QuoteKey, number> {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!stored || typeof stored !== 'object') return PRICE_DEFAULTS;
    const values = stored as Partial<Record<QuoteKey, unknown>>;
    return {
      shrimp: typeof values.shrimp === 'number' && Number.isFinite(values.shrimp) && values.shrimp >= 0 ? values.shrimp : PRICE_DEFAULTS.shrimp,
      seed: typeof values.seed === 'number' && Number.isFinite(values.seed) && values.seed >= 0 ? values.seed : PRICE_DEFAULTS.seed,
      fertilizer: typeof values.fertilizer === 'number' && Number.isFinite(values.fertilizer) && values.fertilizer >= 0 ? values.fertilizer : PRICE_DEFAULTS.fertilizer,
    };
  } catch {
    return PRICE_DEFAULTS;
  }
}

export const FarmInsightsScreen: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const t = COPY[language];
  const [quotes, setQuotes] = useState<Record<QuoteKey, number>>(readQuotes);
  const [saveError, setSaveError] = useState(false);
  const [publishedRate, setPublishedRate] = useState<number | null>(null);
  const [publishedRateError, setPublishedRateError] = useState('');
  React.useEffect(() => {
    let active = true;
    void getRepositories().adminSettings.getSettings().then(
      (settings) => {
        if (active) setPublishedRate(settings.marketRatePerKg);
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        console.error('Could not load published market rate.', message);
        if (active) setPublishedRateError(message);
      }
    );
    return () => {
      active = false;
    };
  }, []);
  const listenText = [
    t.title,
    t.note,
    ...QUOTE_KEYS.map((key) => `${t[key]}: ₹${quotes[key]} ${key === 'seed' ? t.perThousand : t.perKg}`),
  ].join('. ');

  const updateQuote = (key: QuoteKey, value: string) => {
    if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0)) return;
    const next = { ...quotes, [key]: value === '' ? 0 : Number(value) };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setSaveError(true);
      return;
    }
    setQuotes(next);
    setSaveError(false);
  };

  return (
    <div className="farm-insights-bg flex-1 pb-6">
      <ScreenHeader title={t.title} listenText={listenText} />
      <div className="space-y-4 px-4">
        <section className="rounded-[22px] border border-teal-deep/10 bg-white/95 p-4 shadow-card" aria-labelledby="investment-heading">
          <div className="flex items-center gap-2">
            <Sprout className="h-5 w-5 shrink-0 text-healthy-text" aria-hidden="true" />
            <h2 id="investment-heading" className="text-[16px] font-extrabold text-ink">{t.title}</h2>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">{t.note}</p>

          <div className="mt-4 rounded-xl border border-healthy-accent/20 bg-healthy-bg px-3 py-3">
            <p className="text-[12px] font-bold text-healthy-text">
              {loc(language, 'Administrator-published reference rate', 'నిర్వాహకుడు ప్రచురించిన సూచన ధర', 'प्रशासक द्वारा प्रकाशित संदर्भ भाव')}
            </p>
            {publishedRate !== null ? (
              <p className="mt-1 text-xl font-extrabold text-healthy-text">₹{publishedRate} {t.perKg}</p>
            ) : publishedRateError ? (
              <p role="alert" className="mt-1 text-xs font-semibold text-risk-text">{publishedRateError}</p>
            ) : (
              <p role="status" className="mt-1 text-xs text-ink-muted">{loc(language, 'Loading reference rate…', 'సూచన ధర లోడ్ అవుతోంది…', 'संदर्भ भाव लोड हो रहा है…')}</p>
            )}
          </div>

          <div className="mt-4 space-y-2">
            {QUOTE_KEYS.map((key) => (
              <div key={key} className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink">{t[key]}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">{key === 'seed' ? t.perThousand : t.perKg}</p>
                </div>
                <p className="shrink-0 text-[16px] font-extrabold text-teal-deep">₹{quotes[key]}</p>
              </div>
            ))}
          </div>

          <details className="mt-3">
            <summary className="min-h-[44px] cursor-pointer list-none rounded-full bg-aqua-mist px-4 py-3 text-center text-[13px] font-bold text-teal-deep">
              {t.edit}
            </summary>
            <div className="mt-2 space-y-2">
              {QUOTE_KEYS.map((key) => (
                <label key={key} className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2.5">
                  <span className="min-w-0 text-[12px] font-bold text-ink">{t[key]}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-[10px] text-ink-muted">{key === 'seed' ? t.perThousand : t.perKg}</span>
                    <input
                      type="number"
                      min="0"
                      inputMode="decimal"
                      aria-label={`${t[key]} (${key === 'seed' ? t.perThousand : t.perKg}): ${t.priceLabel}`}
                      value={quotes[key] || ''}
                      onChange={(event) => updateQuote(key, event.target.value)}
                      className="min-h-[42px] w-[82px] rounded-lg border border-teal-deep/20 bg-white px-2 text-right text-[14px] font-extrabold text-ink"
                    />
                  </span>
                </label>
              ))}
            </div>
          </details>
          {saveError && <p role="alert" className="mt-2 text-[12px] font-semibold text-risk-text">{t.saveError}</p>}
        </section>
      </div>
    </div>
  );
};
