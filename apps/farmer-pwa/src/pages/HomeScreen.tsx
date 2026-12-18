import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Camera,
  ChevronDown,
  ClipboardPlus,
  Droplets,
  Languages,
  Leaf,
  MapPin,
  Mic,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AquaSentryWordmark } from '../components/BrandMark';
import { TRANSLATIONS } from '../i18n/translations';
import { isSpeechRecognitionSupported, startVoiceRecognition } from '../services/speech';
import { useAppStore } from '../store/useAppStore';

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { language, toggleLanguage, speak, isSpeaking, showToast } = useAppStore();
  const t = TRANSLATIONS[language];
  const [listeningVoice, setListeningVoice] = useState(false);

  const handleTapSpeak = () => {
    if (!isSpeechRecognitionSupported()) {
      showToast(t.home.voiceNotSupported);
      speak(t.home.listenScript);
      return;
    }
    setListeningVoice(true);
    startVoiceRecognition(
      language,
      (parsed) => {
        setListeningVoice(false);
        if (parsed.route) {
          navigate(parsed.route);
        } else {
          showToast(`"${parsed.transcript}"`);
        }
      },
      () => {
        setListeningVoice(false);
        showToast(t.home.voiceNotSupported);
      }
    );
  };

  return (
    <div className="relative flex-1 flex flex-col justify-between bg-gradient-to-b from-[#f3fcfd] via-[#f8fdfe] to-[#dff3f7] overflow-hidden">
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 pt-3 pb-2">
        <AquaSentryWordmark />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => speak(t.home.listenScript)}
            aria-label={isSpeaking ? t.common.stopListening : t.common.listen}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isSpeaking ? 'bg-teal-action text-white' : 'bg-white/80 text-teal-deep shadow-sm'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate('/alerts')}
            aria-label={t.home.tiles.nearbyAlerts}
            className="w-10 h-10 rounded-full bg-white/80 text-ink shadow-sm flex items-center justify-center relative"
          >
            <Bell className="w-5 h-5" />
            <span className="w-2 h-2 rounded-full bg-risk-accent absolute top-2 right-2.5" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-5 space-y-4 z-10 flex-1 flex flex-col justify-center">
        {/* Tap & Speak Hero Voice Card */}
        <button
          type="button"
          onClick={handleTapSpeak}
          className="w-full hero-voice-card rounded-[26px] p-4 shadow-card border border-white/80 flex items-center gap-4 text-left active:scale-[0.99] transition min-h-[104px]"
        >
          <div
            className={`w-16 h-16 rounded-full bg-teal-deep text-white flex items-center justify-center shrink-0 shadow-pill ${
              listeningVoice ? 'ring-4 ring-teal-action/40 animate-pulse' : ''
            }`}
          >
            {listeningVoice ? (
              <Mic className="w-7 h-7" />
            ) : (
              <div className="flex items-center gap-1">
                <span className="w-1 h-3 rounded-full bg-white/85" />
                <span className="w-1 h-5 rounded-full bg-white" />
                <span className="w-1 h-7 rounded-full bg-white" />
                <span className="w-1 h-5 rounded-full bg-white" />
                <span className="w-1 h-3 rounded-full bg-white/85" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[22px] font-extrabold text-ink leading-tight">
              {t.home.tapAndSpeak}
            </div>
            <p className="text-[13.5px] font-medium text-ink-muted mt-0.5 leading-snug">
              {listeningVoice ? t.home.listeningNow : t.home.tapAndSpeakSub}
            </p>
          </div>
        </button>

        {/* 2x2 Core Action Grid matching Reference */}
        <div className="grid grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => navigate('/pond')}
            className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 flex flex-col items-center justify-center gap-2.5 min-h-[126px] active:scale-[0.98] transition"
          >
            <div className="w-12 h-12 rounded-2xl bg-healthy-bg flex items-center justify-center text-healthy-accent">
              <Droplets className="w-7 h-7" />
            </div>
            <span className="text-[15.5px] font-bold text-ink text-center leading-tight">
              {t.home.tiles.pondStatus}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/check')}
            className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 flex flex-col items-center justify-center gap-2.5 min-h-[126px] active:scale-[0.98] transition"
          >
            <div className="w-12 h-12 rounded-2xl bg-healthy-accent flex items-center justify-center text-white shadow-sm">
              <Camera className="w-7 h-7" />
            </div>
            <span className="text-[15.5px] font-bold text-ink text-center leading-tight">
              {t.home.tiles.checkShrimp}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/alerts')}
            className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 flex flex-col items-center justify-center gap-2.5 min-h-[126px] active:scale-[0.98] transition"
          >
            <div className="w-12 h-12 rounded-2xl bg-risk-bg flex items-center justify-center text-risk-accent">
              <MapPin className="w-7 h-7" />
            </div>
            <span className="text-[15.5px] font-bold text-ink text-center leading-tight">
              {t.home.tiles.nearbyAlerts}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/remedies')}
            className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 flex flex-col items-center justify-center gap-2.5 min-h-[126px] active:scale-[0.98] transition"
          >
            <div className="w-12 h-12 rounded-2xl bg-healthy-bg flex items-center justify-center text-healthy-text">
              <Leaf className="w-7 h-7" />
            </div>
            <span className="text-[15.5px] font-bold text-ink text-center leading-tight">
              {t.home.tiles.remedyGuide}
            </span>
          </button>
        </div>

        {/* R1 Quick Actions Row: Report Issue + Farm View */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate('/report')}
            className="min-h-[48px] rounded-2xl bg-white/95 border border-teal-action/20 px-3 py-2.5 flex items-center justify-center gap-2 text-[13.5px] font-bold text-teal-deep shadow-sm active:scale-[0.98] transition"
          >
            <ClipboardPlus className="w-4 h-4 text-teal-action shrink-0" />
            <span className="truncate">{t.home.tiles.reportIssue}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/farm')}
            className="min-h-[48px] rounded-2xl bg-white/95 border border-teal-action/20 px-3 py-2.5 flex items-center justify-center gap-2 text-[13.5px] font-bold text-teal-deep shadow-sm active:scale-[0.98] transition"
          >
            <Activity className="w-4 h-4 text-teal-action shrink-0" />
            <span className="truncate">{t.home.tiles.farmTrends}</span>
          </button>
        </div>
      </div>

      {/* Bottom Pond Silhouette Wave + Language Selector Pill */}
      <div className="relative pt-5 pb-5 flex items-center justify-center">
        <svg
          viewBox="0 0 390 90"
          className="absolute inset-x-0 bottom-0 w-full h-24 pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 40 Q95 16 195 40 T390 36 L390 90 L0 90 Z"
            fill="#bfe3ec"
            opacity="0.55"
          />
          <path
            d="M0 54 Q110 34 220 56 T390 48 L390 90 L0 90 Z"
            fill="#8ac9d6"
            opacity="0.45"
          />
        </svg>

        <button
          type="button"
          onClick={toggleLanguage}
          aria-label="Switch language"
          className="relative z-10 min-h-[48px] px-6 py-2.5 rounded-full bg-white shadow-card border border-teal-deep/10 flex items-center gap-2.5 text-[15px] font-bold text-ink active:scale-95 transition"
        >
          <Languages className="w-4 h-4 text-teal-deep" />
          <span>{t.home.languageLabel}</span>
          <ChevronDown className="w-4 h-4 text-ink-muted" />
        </button>
      </div>
    </div>
  );
};
