import React from 'react';

export const AquaSentryIconSvg: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 96 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="AquaSentry Shrimp Icon"
  >
    <defs>
      <linearGradient id="as-ring" x1="12" y1="84" x2="84" y2="12" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#2E9B56" />
        <stop offset="48%" stopColor="#038D93" />
        <stop offset="100%" stopColor="#0B5D5B" />
      </linearGradient>
      <linearGradient id="as-shrimp" x1="28" y1="62" x2="66" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0E9AA7" />
        <stop offset="100%" stopColor="#0B5D5B" />
      </linearGradient>
    </defs>

    {/* Outer crescent ring */}
    <path
      d="M28 24 A34 34 0 1 1 24 68"
      stroke="url(#as-ring)"
      strokeWidth="5.5"
      strokeLinecap="round"
    />
    <path
      d="M20 62 C12 45 18 26 34 18"
      stroke="#2E9B56"
      strokeWidth="4"
      strokeLinecap="round"
    />

    {/* Shrimp body silhouette */}
    <path
      d="M61 36 C55 34 48 37 44 41 C38 45 33 52 33 59 C33 63 36 65 39 64 C41 61 42 56 45 52 C49 48 56 46 62 41 C65 39 64 37 61 36 Z"
      fill="url(#as-shrimp)"
    />
    {/* Segment highlights */}
    <path d="M43 44 L47 50" stroke="#E2F6FA" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M38 50 L43 55" stroke="#E2F6FA" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M35 56 L41 60" stroke="#E2F6FA" strokeWidth="1.6" strokeLinecap="round" />
    {/* Eye */}
    <circle cx="58" cy="39" r="1.6" fill="#0B2E34" />
    {/* Antennae */}
    <path
      d="M62 37 C68 30 50 24 29 33"
      stroke="#038D93"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M59 42 C66 44 68 51 62 56"
      stroke="#038D93"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    {/* Legs */}
    <path d="M49 48 L52 55" stroke="#0B7A6A" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M45 52 L48 59" stroke="#0B7A6A" strokeWidth="1.6" strokeLinecap="round" />

    {/* Water wave strokes */}
    <path
      d="M24 72 C36 66 48 64 60 66 C67 67 74 69 79 72"
      stroke="url(#as-ring)"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M48 77 C58 74 67 74 75 77"
      stroke="#038D93"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';

export const AquaSentryWordmark: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const language = useAppStore((s) => s.language);
  const t = TRANSLATIONS[language];
  return (
    <div className="flex items-center gap-2">
      <img
        src="/brand/farmer-aquaculture-logo.png"
        alt="AquaSentry shrimp and fish logo"
        className={`${compact ? 'w-8 h-8' : 'w-10 h-10'} rounded-full object-contain`}
      />
      <span className="font-extrabold tracking-tight text-lg leading-none">
        {language === 'en' ? (
          <>
            <span className="text-teal-brand">Aqua</span>
            <span className="text-ink">Sentry</span>
          </>
        ) : (
          <span className="text-teal-brand">{t.appName}</span>
        )}
      </span>
    </div>
  );
};
