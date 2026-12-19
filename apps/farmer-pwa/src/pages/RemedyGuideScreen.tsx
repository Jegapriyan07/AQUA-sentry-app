import React, { useEffect, useState } from 'react';
import { Check, Leaf } from 'lucide-react';
import { ListenPill, ScreenHeader } from '../components/ScreenHeader';
import { loc } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';
import type { RemedyItem } from '../types/domain';

function RemedyArtwork({ kind }: { kind: RemedyItem['imageKind'] }) {
  if (kind === 'water') {
    return (
      <svg viewBox="0 0 80 64" className="w-20 h-14 rounded-xl shrink-0">
        <defs>
          <linearGradient id="rw" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9be2ea" />
            <stop offset="100%" stopColor="#0e7490" />
          </linearGradient>
        </defs>
        <rect width="80" height="64" rx="10" fill="url(#rw)" />
        <path d="M0 44 Q20 34 40 44 T80 44 L80 64 L0 64 Z" fill="#ffffff" opacity="0.35" />
        <circle cx="40" cy="24" r="10" fill="#ffffff" opacity="0.85" />
        <path d="M40 16 L45 27 H35 Z" fill="#038d93" />
      </svg>
    );
  }
  if (kind === 'feed') {
    return (
      <svg viewBox="0 0 80 64" className="w-20 h-14 rounded-xl shrink-0">
        <rect width="80" height="64" rx="10" fill="#7c4a2d" />
        <circle cx="22" cy="24" r="6" fill="#b7794e" />
        <circle cx="40" cy="20" r="6.5" fill="#c88c5e" />
        <circle cx="58" cy="26" r="5.5" fill="#a8683f" />
        <circle cx="30" cy="40" r="6" fill="#a8683f" />
        <circle cx="50" cy="42" r="6.5" fill="#b7794e" />
      </svg>
    );
  }
  if (kind === 'aeration') {
    return (
      <svg viewBox="0 0 80 64" className="w-20 h-14 rounded-xl shrink-0">
        <rect width="80" height="64" rx="10" fill="#bae6fd" />
        <rect y="36" width="80" height="28" fill="#0284c7" opacity="0.7" />
        <circle cx="40" cy="34" r="12" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.5" />
        <path d="M18 38 Q40 24 62 38" stroke="#ffffff" strokeWidth="3" fill="none" />
      </svg>
    );
  }
  return (
    <div className="w-20 h-14 rounded-xl bg-healthy-bg flex items-center justify-center shrink-0">
      <div className="w-10 h-10 rounded-full bg-healthy-accent text-white flex items-center justify-center font-extrabold text-xl">
        +
      </div>
    </div>
  );
}

export const RemedyGuideScreen: React.FC = () => {
  const { language, lastAssessment } = useAppStore();
  const t = TRANSLATIONS[language];
  const [items, setItems] = useState<RemedyItem[]>([]);

  useEffect(() => {
    const risk = lastAssessment?.riskLevel ?? 'high';
    void getRepositories().alerts.getRemedies(risk).then(setItems);
  }, [lastAssessment]);

  const toggleItem = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const nextDone = !target.done;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, done: nextDone } : i)));
    await getRepositories().alerts.toggleRemedyDone(id, nextDone);
  };

  const listenScript = items
    .map((item, idx) => `${idx + 1}. ${loc(language, item.titleEn, item.titleTe, item.titleHi)}.`)
    .join(' ');

  return (
    <div className="flex-1 flex flex-col justify-between bg-paper pb-5">
      <div>
        <ScreenHeader
          title={t.remedyGuide.title}
          rightAction="bell"
          listenText={listenScript}
        />

        <div className="px-4 space-y-3">
          {/* Sub-header */}
          <div className="flex items-center gap-3 px-1">
            <div className="w-11 h-11 rounded-2xl bg-healthy-bg text-healthy-text flex items-center justify-center shrink-0">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[16.5px] font-extrabold text-ink leading-tight">
                {t.remedyGuide.recommendedTitle}
              </div>
              <div className="text-[12.5px] font-medium text-ink-muted">
                {t.remedyGuide.basedOnRisk}
              </div>
            </div>
          </div>

          {/* 4 Illustrated Action Cards */}
          <div className="space-y-2.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="w-full bg-white rounded-[20px] p-2.5 shadow-card border border-teal-deep/5 flex items-center gap-3 text-left active:scale-[0.99] transition min-h-[76px]"
              >
                <RemedyArtwork kind={item.imageKind} />
                <div className="flex-1 min-w-0">
                  <div className="text-[15.5px] font-extrabold text-ink leading-snug">
                    {loc(language, item.titleEn, item.titleTe, item.titleHi)}
                  </div>
                  <div className="text-[11.5px] font-medium text-ink-muted leading-snug mt-0.5 line-clamp-2">
                    {loc(language, item.subtitleEn, item.subtitleTe, item.subtitleHi)}
                  </div>
                </div>
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition ${
                    item.done
                      ? 'bg-healthy-accent text-white shadow-sm'
                      : 'bg-white text-healthy-accent border-2 border-healthy-accent'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-4 pt-3">
        <ListenPill label={t.remedyGuide.listenToSteps} script={listenScript} />
      </div>
    </div>
  );
};
