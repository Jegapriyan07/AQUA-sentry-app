import React from 'react';
import { Languages } from 'lucide-react';
import { LANGUAGES } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';
import type { Language } from '../types/domain';

interface LanguagePickerProps {
  className?: string;
  compact?: boolean;
}

const LANGUAGE_SHORT_LABELS: Record<Language, string> = {
  en: 'EN',
  hi: 'हि',
  te: 'తె',
};

export const LanguagePicker: React.FC<LanguagePickerProps> = ({ className = '', compact = false }) => {
  const { language, setLanguage } = useAppStore();
  const activeLanguage = LANGUAGES.find((item) => item.code === language);

  if (compact) {
    return (
      <details className={`relative z-30 ${className}`}>
        <summary
          aria-label={`${TRANSLATIONS[language].a11y.language}: ${activeLanguage?.label ?? language}`}
          className="flex h-10 cursor-pointer list-none items-center gap-1 rounded-full border border-teal-deep/10 bg-white/90 px-2 text-teal-deep shadow-sm [&::-webkit-details-marker]:hidden"
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          <span className="text-[11px] font-extrabold">{LANGUAGE_SHORT_LABELS[language]}</span>
        </summary>
        <div
          role="radiogroup"
          aria-label={TRANSLATIONS[language].a11y.language}
          className="absolute left-0 top-full mt-2 flex min-w-max flex-col gap-1 rounded-2xl border border-teal-deep/10 bg-white p-2 shadow-lg"
        >
          {LANGUAGES.map((item) => {
            const active = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={(event) => {
                  setLanguage(item.code);
                  const picker = event.currentTarget.closest('details');
                  if (picker) picker.open = false;
                }}
                className={`min-h-[40px] rounded-xl px-3 text-left text-[14px] font-bold ${
                  active ? 'bg-teal-deep text-white' : 'text-ink hover:bg-aqua-tint'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </details>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={TRANSLATIONS[language].a11y.language}
      className={`inline-flex items-center gap-1 rounded-full bg-white p-1 shadow-card border border-teal-deep/10 ${className}`}
    >
      <Languages className="w-4 h-4 text-teal-deep ml-2 mr-0.5 shrink-0" aria-hidden="true" />
      {LANGUAGES.map((l) => {
        const active = l.code === language;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLanguage(l.code)}
            className={`min-h-[40px] px-3.5 rounded-full text-[14px] font-bold transition ${
              active ? 'bg-teal-deep text-white' : 'text-ink hover:bg-aqua-tint'
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
};
