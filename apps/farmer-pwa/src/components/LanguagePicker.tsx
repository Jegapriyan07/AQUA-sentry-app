import React from 'react';
import { Languages } from 'lucide-react';
import { LANGUAGES } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';

interface LanguagePickerProps {
  className?: string;
}

export const LanguagePicker: React.FC<LanguagePickerProps> = ({ className = '' }) => {
  const { language, setLanguage } = useAppStore();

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
