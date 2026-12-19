import type { Language } from '../types/domain';

export const LANGUAGES: Array<{ code: Language; label: string; speech: string }> = [
  { code: 'te', label: 'తెలుగు', speech: 'te-IN' },
  { code: 'en', label: 'English', speech: 'en-IN' },
  { code: 'hi', label: 'हिन्दी', speech: 'hi-IN' },
];

export function speechLocale(lang: Language): string {
  return LANGUAGES.find((l) => l.code === lang)?.speech ?? 'en-IN';
}

/** Picks the localized text, falling back to English when a translation is missing. */
export function loc(lang: Language, en: string, te?: string, hi?: string): string {
  if (lang === 'te') return te || en;
  if (lang === 'hi') return hi || en;
  return en;
}
