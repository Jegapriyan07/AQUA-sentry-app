import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Camera,
  CloudSun,
  ClipboardPlus,
  Droplets,
  Leaf,
  MapPin,
  Mic,
  Siren,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AquaSentryWordmark } from '../components/BrandMark';
import { HomeWeatherCard } from '../components/HomeWeatherCard';
import { LanguagePicker } from '../components/LanguagePicker';
import { TRANSLATIONS } from '../i18n/translations';
import { loc } from '../i18n/localize';
import { isSpeechRecognitionSupported, startVoiceRecognition } from '../services/speech';
import { useAppStore } from '../store/useAppStore';

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { language, speak, isSpeaking, showToast } = useAppStore();
  const t = TRANSLATIONS[language];
  const [listeningVoice, setListeningVoice] = useState(false);
  const [logoOpenKey, setLogoOpenKey] = useState(0);

  const handleTapSpeak = () => {
    setLogoOpenKey((key) => key + 1);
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
    <div className="relative flex-1 flex flex-col justify-between home-bg">
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 pt-3 pb-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <AquaSentryWordmark />
          <LanguagePicker compact />
        </div>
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
            <Siren className="w-5 h-5 text-risk-accent" />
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
          className="w-full hero-voice-card rounded-[26px] p-4 border border-white/80 flex items-center gap-4 text-left active:scale-[0.99] transition min-h-[104px]"
        >
          <div
            key={logoOpenKey}
            className={`voice-logo-shell w-16 h-16 rounded-full bg-teal-deep text-white flex items-center justify-center shrink-0 shadow-pill ${
              listeningVoice ? 'voice-logo-listening ring-4 ring-teal-action/40' : ''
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

        <HomeWeatherCard />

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

        <button
          type="button"
          onClick={() => navigate('/insights')}
          className="min-h-[54px] rounded-2xl bg-white/95 border border-teal-action/20 px-4 py-3 flex items-center justify-center gap-2 text-[14px] font-bold text-teal-deep shadow-sm active:scale-[0.98] transition"
        >
          <CloudSun className="w-5 h-5 text-teal-action shrink-0" />
          <span>{loc(language, 'Farm investments & market prices', 'వ్యవసాయ పెట్టుబడులు & మార్కెట్ ధరలు', 'फार्म निवेश और बाज़ार भाव')}</span>
        </button>
      </div>

    </div>
  );
};
