import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  MapPin,
  Mic,
  Play,
  Send,
  Square,
  Utensils,
} from 'lucide-react';
import { ListenPill, ScreenHeader } from '../components/ScreenHeader';
import { DEFAULT_FARM_CENTER, DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { compressImageDataUrl } from '../services/imageCompress';
import { isSpeechRecognitionSupported, startVoiceRecognition } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import type { FeedingLevel, MortalityLevel, ShrimpSign } from '../types/domain';

const SIGN_OPTIONS: ShrimpSign[] = [
  'white_spots',
  'red_body',
  'loose_shell',
  'surface_swimming',
  'empty_gut',
  'black_gills',
];

export const ReportScreen: React.FC = () => {
  const navigate = useNavigate();
  const { language, showToast, activeDevice } = useAppStore();
  const pondId = activeDevice?.pondId ?? DEFAULT_POND_ID;
  const t = TRANSLATIONS[language];

  const [mortality, setMortality] = useState<MortalityLevel>('none');
  const [mortalityCount, setMortalityCount] = useState<number>(0);
  const [feeding, setFeeding] = useState<FeedingLevel>('normal');
  const [signs, setSigns] = useState<ShrimpSign[]>([]);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();
  const [voiceNoteUrl, setVoiceNoteUrl] = useState<string | undefined>();
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');
  const [gps, setGps] = useState(DEFAULT_FARM_CENTER);

  const [listeningFill, setListeningFill] = useState(false);
  const [recording, setRecording] = useState(false);
  const [waveBars, setWaveBars] = useState<number[]>([25, 45, 70, 50, 30, 60, 40]);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const waveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          setGps({
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          }),
        () => {
          // Keep default Bhimavaram farm coordinates if permission denied
        },
        { timeout: 3000 }
      );
    }
    return () => {
      if (waveTimerRef.current) window.clearInterval(waveTimerRef.current);
    };
  }, []);

  const handleVoiceFill = () => {
    if (!isSpeechRecognitionSupported()) {
      showToast(t.home.voiceNotSupported);
      return;
    }
    setListeningFill(true);
    startVoiceRecognition(
      language,
      (parsed) => {
        setListeningFill(false);
        setVoiceTranscript(parsed.transcript);
        if (parsed.mortality) {
          setMortality(parsed.mortality);
          setMortalityCount(parsed.mortality === 'many' ? 35 : parsed.mortality === 'few' ? 8 : 0);
        }
        if (parsed.feeding) setFeeding(parsed.feeding);
        if (parsed.signs.length > 0) {
          setSigns((prev) => Array.from(new Set([...prev, ...parsed.signs])));
        }
      },
      () => {
        setListeningFill(false);
        showToast(t.home.voiceNotSupported);
      }
    );
  };

  const toggleSign = (sign: ShrimpSign) => {
    setSigns((prev) => (prev.includes(sign) ? prev.filter((s) => s !== sign) : [...prev, sign]));
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageDataUrl(file);
    setPhotoDataUrl(compressed);
  };

  const toggleRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (waveTimerRef.current) window.clearInterval(waveTimerRef.current);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showToast(t.home.voiceNotSupported);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => setVoiceNoteUrl(String(reader.result));
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
      waveTimerRef.current = window.setInterval(() => {
        setWaveBars(Array.from({ length: 7 }, () => Math.floor(20 + Math.random() * 75)));
      }, 150);
    } catch {
      showToast(t.home.voiceNotSupported);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const saved = await getRepositories().reports.submitReport({
        farmId: DEFAULT_FARM_ID,
        pondId,
        timestamp: new Date().toISOString(),
        mortality,
        mortalityCount,
        feeding,
        signs,
        photoDataUrl,
        voiceNoteDataUrl: voiceNoteUrl,
        voiceTranscript: voiceTranscript || undefined,
        location: gps,
        language,
      });
      showToast(saved.syncStatus === 'queued' ? t.report.savedOfflineMsg : t.report.submittedMsg);
      navigate('/farm', { state: { newReportId: saved.id } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between bg-paper pb-5">
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <ScreenHeader
          title={t.report.title}
          rightAction="speaker"
          listenText={t.report.listenScript}
        />

        <div className="px-4 space-y-2.5">
          {/* Voice-fill Hero Pill */}
          <button
            type="button"
            onClick={handleVoiceFill}
            className={`w-full rounded-[18px] p-3 flex items-center gap-3 text-left border transition ${
              listeningFill
                ? 'bg-teal-action text-white border-teal-action'
                : 'hero-voice-card text-ink border-white'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-teal-deep text-white flex items-center justify-center shrink-0">
              <Mic className={`w-5 h-5 ${listeningFill ? 'animate-pulse' : ''}`} />
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-extrabold leading-tight">
                {listeningFill ? t.report.voiceFillListening : t.report.voiceFillBtn}
              </div>
              <div className="text-[11.5px] opacity-80 mt-0.5">
                {voiceTranscript ? `"${voiceTranscript}"` : t.report.voiceFillHint}
              </div>
            </div>
          </button>

          {/* Mortality Selector */}
          <div className="bg-white rounded-[20px] p-3.5 shadow-card border border-teal-deep/5 space-y-2.5">
            <div className="flex items-center gap-2 text-[14px] font-extrabold text-ink">
              <AlertTriangle className="w-4 h-4 text-risk-accent" />
              {t.report.mortalityLabel}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['none', t.report.mortalityNone, 0],
                  ['few', t.report.mortalityFew, 8],
                  ['many', t.report.mortalityMany, 35],
                ] as const
              ).map(([val, label, defaultCount]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setMortality(val);
                    setMortalityCount(defaultCount);
                  }}
                  className={`min-h-[48px] rounded-2xl text-xs font-bold border transition ${
                    mortality === val
                      ? val === 'many'
                        ? 'bg-risk-bg border-risk-accent text-risk-text'
                        : val === 'few'
                          ? 'bg-watch-bg border-watch-accent text-watch-text'
                          : 'bg-healthy-bg border-healthy-accent text-healthy-text'
                      : 'bg-aqua-mist border-transparent text-ink-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {mortality !== 'none' && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-ink-muted">
                  {t.report.mortalityCountLabel}
                </span>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={mortalityCount}
                  onChange={(e) => setMortalityCount(Math.max(0, Number(e.target.value)))}
                  className="w-24 px-3 py-1.5 rounded-xl border border-teal-deep/20 text-sm font-bold text-right"
                />
              </div>
            )}
          </div>

          {/* Feeding Level Selector */}
          <div className="bg-white rounded-[20px] p-3.5 shadow-card border border-teal-deep/5 space-y-2.5">
            <div className="flex items-center gap-2 text-[14px] font-extrabold text-ink">
              <Utensils className="w-4 h-4 text-teal-action" />
              {t.report.feedingLabel}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['normal', t.report.feedingNormal],
                  ['slightly_less', t.report.feedingSlightlyLess],
                  ['much_less', t.report.feedingMuchLess],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFeeding(val)}
                  className={`min-h-[48px] rounded-2xl text-xs font-bold px-1.5 border transition ${
                    feeding === val
                      ? 'bg-teal-deep text-white border-teal-deep'
                      : 'bg-aqua-mist text-ink-muted border-transparent'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Signs Multi-select Icon Chips */}
          <div className="bg-white rounded-[20px] p-3.5 shadow-card border border-teal-deep/5 space-y-2.5">
            <div className="text-[14px] font-extrabold text-ink">{t.report.signsLabel}</div>
            <div className="grid grid-cols-2 gap-2">
              {SIGN_OPTIONS.map((sign) => {
                const active = signs.includes(sign);
                return (
                  <button
                    key={sign}
                    type="button"
                    onClick={() => toggleSign(sign)}
                    className={`min-h-[48px] rounded-2xl px-3 py-2 text-xs font-bold flex items-center justify-between border transition ${
                      active
                        ? 'bg-watch-bg border-watch-accent text-watch-text'
                        : 'bg-aqua-mist border-transparent text-ink'
                    }`}
                  >
                    <span className="truncate">{t.report.signs[sign]}</span>
                    {active && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photo + Voice Note Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[52px] rounded-2xl bg-white border border-teal-deep/15 px-3 py-2 flex items-center justify-center gap-2 text-xs font-bold text-teal-deep shadow-sm"
            >
              <Camera className="w-4 h-4 text-teal-action shrink-0" />
              <span className="truncate">
                {photoDataUrl ? '✓ ' : ''}
                {t.report.attachPhoto}
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            <button
              type="button"
              onClick={toggleRecording}
              className={`min-h-[52px] rounded-2xl border px-3 py-2 flex items-center justify-center gap-2 text-xs font-bold shadow-sm ${
                recording
                  ? 'bg-risk-accent text-white border-risk-accent'
                  : 'bg-white text-teal-deep border-teal-deep/15'
              }`}
            >
              {recording ? (
                <Square className="w-4 h-4 shrink-0" />
              ) : (
                <Mic className="w-4 h-4 text-teal-action shrink-0" />
              )}
              <span className="truncate">
                {recording ? t.report.stopRecording : t.report.recordVoice}
              </span>
            </button>
          </div>

          {/* Waveform / Audio Playback Preview */}
          {(recording || voiceNoteUrl) && (
            <div className="bg-aqua-tint rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 h-7">
                {waveBars.map((h, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${recording ? h : 45}%` }}
                    className="w-1.5 rounded-full bg-teal-deep transition-all"
                  />
                ))}
              </div>
              {voiceNoteUrl && !recording && (
                <button
                  type="button"
                  onClick={() => new Audio(voiceNoteUrl).play()}
                  className="px-3 py-1.5 rounded-full bg-teal-deep text-white text-xs font-bold flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" />
                  {t.report.playVoice}
                </button>
              )}
            </div>
          )}

          {/* Auto-attached GPS & Pond ID */}
          <div className="flex items-center justify-center gap-1.5 text-[11.5px] font-semibold text-ink-muted">
            <MapPin className="w-3.5 h-3.5 text-healthy-accent" />
            <span>
              {t.report.gpsAttached} ({pondId} · {gps.lat.toFixed(3)}, {gps.lng.toFixed(3)})
            </span>
          </div>

          {/* Submit Report Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[52px] rounded-full btn-listen-pill px-5 py-3 flex items-center justify-center gap-2 font-bold text-[16px]"
          >
            {submitting ? <CheckCircle2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            <span>{t.report.submitBtn}</span>
          </button>
        </div>
      </form>

      <div className="px-4 pt-3">
        <ListenPill label={t.common.listen} script={t.report.listenScript} />
      </div>
    </div>
  );
};
