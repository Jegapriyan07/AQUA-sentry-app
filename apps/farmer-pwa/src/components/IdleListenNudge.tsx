import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';

export const IDLE_NUDGE_MS = 25_000;

/** Registers the voice-over script of the current screen so the idle nudge can read it. */
export function useRegisterListen(script: string) {
  const setPageListenScript = useAppStore((s) => s.setPageListenScript);
  useEffect(() => {
    setPageListenScript(script);
    return () => setPageListenScript(null);
  }, [script, setPageListenScript]);
}

/**
 * After 25 s without any tap or key press, the whole screen fades out and a single
 * "Listen" button pops out, recommending the voice-over. Mount inside the phone frame.
 */
export const IdleListenNudge: React.FC = () => {
  const { pathname } = useLocation();
  const language = useAppStore((s) => s.language);
  const isSpeaking = useAppStore((s) => s.isSpeaking);
  const blocked = useAppStore((s) => s.a11yOpen || s.deviceSheetOpen || s.simStep >= 0);
  const script = useAppStore((s) => s.pageListenScript);
  const speak = useAppStore((s) => s.speak);
  const t = TRANSLATIONS[language];

  const [idle, setIdle] = useState(false);
  const timer = useRef<number | null>(null);
  const idleRef = useRef(false);
  idleRef.current = idle;

  const arm = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIdle(true), IDLE_NUDGE_MS);
  }, []);

  const dismiss = useCallback(() => {
    setIdle(false);
    arm();
  }, [arm]);

  useEffect(() => {
    if (blocked || isSpeaking) {
      setIdle(false);
      if (timer.current) window.clearTimeout(timer.current);
      return;
    }
    setIdle(false);
    arm();
    const onActivity = () => {
      if (!idleRef.current) arm();
    };
    const onKey = () => {
      if (idleRef.current) dismiss();
      else arm();
    };
    window.addEventListener('pointerdown', onActivity, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onActivity, true);
      window.removeEventListener('keydown', onKey, true);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [pathname, blocked, isSpeaking, arm, dismiss]);

  if (!idle) return null;

  return (
    <div
      className="idle-nudge absolute inset-0 z-40 flex flex-col items-center justify-end px-6 pb-8 gap-4 bg-paper/90 backdrop-blur-[3px]"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
      role="dialog"
      aria-live="polite"
    >
      <p className="idle-nudge-text text-center text-[15px] font-bold text-ink max-w-[270px]">
        {t.common.idleHint}
      </p>
      <button
        type="button"
        autoFocus
        onClick={() => {
          setIdle(false);
          speak(script || t.common.idleHint);
        }}
        className="idle-nudge-pop relative w-full max-w-[300px] min-h-[58px] rounded-full btn-listen-pill px-6 py-3 flex items-center justify-center gap-2.5 font-extrabold text-[18px]"
      >
        {isSpeaking ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
        <span>{t.common.listen}</span>
      </button>
    </div>
  );
};
