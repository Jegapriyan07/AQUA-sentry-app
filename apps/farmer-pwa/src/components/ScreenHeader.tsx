import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Siren, Volume2, VolumeX } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';
import { useRegisterListen } from './IdleListenNudge';

interface ScreenHeaderProps {
  title: string;
  rightAction?: 'speaker' | 'bell';
  listenText?: string;
  backTo?: string;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  rightAction = 'speaker',
  listenText,
  backTo = '/',
}) => {
  const navigate = useNavigate();
  const { language, isSpeaking, speak } = useAppStore();
  const t = TRANSLATIONS[language];

  return (
    <header className="flex items-center justify-between px-4 pt-2 pb-2.5 shrink-0">
      <button
        type="button"
        onClick={() => navigate(backTo)}
        aria-label={t.common.back}
        className="w-11 h-11 rounded-full flex items-center justify-center text-ink hover:bg-aqua-tint/60 active:scale-95 transition"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <h1 className="text-[19px] font-bold text-ink tracking-tight text-center">{title}</h1>

      {rightAction === 'bell' ? (
        <button
          type="button"
          onClick={() => navigate('/alerts')}
          aria-label={t.home.tiles.nearbyAlerts}
          className="w-11 h-11 rounded-full flex items-center justify-center text-ink hover:bg-aqua-tint/60 active:scale-95 transition relative"
        >
          <Siren className="w-5 h-5 text-risk-accent" />
          <span className="w-2 h-2 rounded-full bg-risk-accent absolute top-2.5 right-2.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => speak(listenText || title)}
          aria-label={isSpeaking ? t.common.stopListening : t.common.listen}
          className={`w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition ${
            isSpeaking ? 'bg-teal-action text-white' : 'text-ink hover:bg-aqua-tint/60'
          }`}
        >
          {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      )}
    </header>
  );
};

interface ListenPillProps {
  label: string;
  script: string;
}

export const ListenPill: React.FC<ListenPillProps> = ({ label, script }) => {
  const { isSpeaking, speak, language } = useAppStore();
  const t = TRANSLATIONS[language];
  useRegisterListen(script);

  return (
    <button
      type="button"
      onClick={() => speak(script)}
      className="w-full min-h-[50px] rounded-full btn-listen-pill px-5 py-3 flex items-center justify-center gap-2.5 font-semibold text-[16px] transition"
    >
      {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      <span>{isSpeaking ? t.common.stopListening : label}</span>
    </button>
  );
};
