import React from 'react';
import { Check, RotateCcw, Volume2, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  useAppStore,
  type BackgroundTheme,
  type TextScale,
} from '../store/useAppStore';
import { LanguagePicker } from './LanguagePicker';

const BACKGROUNDS: Array<{ id: BackgroundTheme; swatch: string }> = [
  { id: 'mint', swatch: '#f2faf5' },
  { id: 'aqua', swatch: '#e7f5f7' },
  { id: 'sand', swatch: '#fbf6ec' },
  { id: 'paper', swatch: '#ffffff' },
];

export const A11yPanel: React.FC = () => {
  const { language, a11y, updateA11y, resetA11y, a11yOpen, setA11yOpen, announce } = useAppStore();
  const t = TRANSLATIONS[language].a11y;

  if (!a11yOpen) return null;

  const sizes: Array<{ id: TextScale; label: string; className: string }> = [
    { id: 'normal', label: t.sizeNormal, className: 'text-[14px]' },
    { id: 'large', label: t.sizeLarge, className: 'text-[17px]' },
    { id: 'xlarge', label: t.sizeXLarge, className: 'text-[20px]' },
  ];
  const bgLabels: Record<BackgroundTheme, string> = {
    mint: t.bgMint,
    aqua: t.bgAqua,
    sand: t.bgSand,
    paper: t.bgPaper,
  };

  const toggleVoice = () => {
    const next = !a11y.voiceAnnounce;
    updateA11y({ voiceAnnounce: next });
    if (next) window.setTimeout(() => announce(t.voiceEnabledSpeech), 50);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
      className="fixed inset-0 z-[1000] bg-ink/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center"
      onClick={() => setA11yOpen(false)}
    >
      <div
        className="w-full sm:max-w-[440px] max-h-[92vh] overflow-y-auto bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-extrabold text-ink">{t.title}</h2>
          <button
            type="button"
            onClick={() => setA11yOpen(false)}
            aria-label={t.done}
            className="w-10 h-10 rounded-full bg-aqua-mist flex items-center justify-center text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <section className="space-y-2">
          <h3 className="text-[14px] font-bold text-ink-muted">{t.language}</h3>
          <LanguagePicker />
        </section>

        <section className="space-y-2">
          <h3 className="text-[14px] font-bold text-ink-muted">{t.textSize}</h3>
          <div className="grid grid-cols-3 gap-2">
            {sizes.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updateA11y({ textScale: s.id })}
                aria-pressed={a11y.textScale === s.id}
                className={`min-h-[52px] rounded-2xl border-2 font-bold ${s.className} ${
                  a11y.textScale === s.id
                    ? 'border-teal-deep bg-teal-deep text-white'
                    : 'border-teal-deep/15 bg-aqua-mist text-ink'
                }`}
              >
                Aa
                <span className="block text-[11px] font-semibold opacity-80">{s.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h3 className="text-[14px] font-bold text-ink-muted">{t.background}</h3>
          <div className="grid grid-cols-4 gap-2">
            {BACKGROUNDS.map((b) => {
              const active = a11y.background === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updateA11y({ background: b.id })}
                  aria-pressed={active}
                  className={`rounded-2xl border-2 p-2 flex flex-col items-center gap-1.5 ${
                    active ? 'border-teal-deep' : 'border-teal-deep/15'
                  }`}
                >
                  <span
                    className="w-full h-9 rounded-xl border border-black/10 flex items-center justify-center"
                    style={{ backgroundColor: b.swatch }}
                  >
                    {active && <Check className="w-4 h-4 text-teal-deep" />}
                  </span>
                  <span className="text-[11.5px] font-bold text-ink">{bgLabels[b.id]}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-2">
          <h3 className="text-[14px] font-bold text-ink-muted">{t.contrast}</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { high: false, label: t.contrastNormal },
              { high: true, label: t.contrastHigh },
            ].map((c) => (
              <button
                key={String(c.high)}
                type="button"
                onClick={() => updateA11y({ highContrast: c.high })}
                aria-pressed={a11y.highContrast === c.high}
                className={`min-h-[48px] rounded-2xl border-2 text-[14px] font-bold ${
                  a11y.highContrast === c.high
                    ? 'border-teal-deep bg-teal-deep text-white'
                    : 'border-teal-deep/15 bg-aqua-mist text-ink'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <button
            type="button"
            role="switch"
            aria-checked={a11y.voiceAnnounce}
            onClick={toggleVoice}
            className="w-full flex items-center justify-between gap-3 rounded-2xl bg-aqua-mist border border-teal-deep/10 p-3.5 text-left"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-teal-deep text-white flex items-center justify-center shrink-0">
                <Volume2 className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold text-ink">{t.voice}</span>
                <span className="block text-[12px] font-medium text-ink-muted leading-snug">
                  {t.voiceHint}
                </span>
              </span>
            </span>
            <span
              className={`shrink-0 px-3 py-1 rounded-full text-[12px] font-extrabold ${
                a11y.voiceAnnounce ? 'bg-healthy-accent text-white' : 'bg-white text-ink-muted border'
              }`}
            >
              {a11y.voiceAnnounce ? t.on : t.off}
            </span>
          </button>
        </section>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={resetA11y}
            className="min-h-[46px] px-4 rounded-full border border-teal-deep/20 text-[14px] font-bold text-teal-deep flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            {t.reset}
          </button>
          <button
            type="button"
            onClick={() => setA11yOpen(false)}
            className="min-h-[46px] px-8 rounded-full btn-listen-pill text-[15px] font-bold"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
};
