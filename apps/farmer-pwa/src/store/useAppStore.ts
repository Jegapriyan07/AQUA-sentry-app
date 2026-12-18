import { create } from 'zustand';
import { DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { speakText, stopSpeaking } from '../services/speech';
import type { DiseaseRiskAssessment, Language, PondReading } from '../types/domain';

const LANG_STORAGE_KEY = 'aquasentry_lang';

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  return saved === 'te' ? 'te' : 'en';
}

interface AppState {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;

  latestReading: PondReading | null;
  lastUpdatedAt: number;
  setLatestReading: (reading: PondReading) => void;

  lastAssessment: DiseaseRiskAssessment | null;
  setLastAssessment: (assessment: DiseaseRiskAssessment) => void;

  demoFastMode: boolean;
  toggleDemoFastMode: () => void;

  anomalyInjected: boolean;
  toggleAnomalyInjected: () => void;

  isOnline: boolean;
  setOnline: (online: boolean) => void;

  isSpeaking: boolean;
  speak: (text: string) => void;
  stopSpeak: () => void;

  toast: string | null;
  showToast: (msg: string) => void;

  initListeners: () => () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  language: getInitialLanguage(),
  setLanguage: (lang) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
    set({ language: lang });
  },
  toggleLanguage: () => {
    const next = get().language === 'en' ? 'te' : 'en';
    get().setLanguage(next);
  },

  latestReading: null,
  lastUpdatedAt: Date.now(),
  setLatestReading: (reading) => set({ latestReading: reading, lastUpdatedAt: Date.now() }),

  lastAssessment: null,
  setLastAssessment: (assessment) => set({ lastAssessment: assessment }),

  demoFastMode: false,
  toggleDemoFastMode: () => {
    const next = !get().demoFastMode;
    getRepositories().ponds.setDemoFastMode?.(next);
    set({ demoFastMode: next });
  },

  anomalyInjected: false,
  toggleAnomalyInjected: () => {
    const next = !get().anomalyInjected;
    getRepositories().ponds.injectAnomaly?.(next);
    set({ anomalyInjected: next });
  },

  isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
  setOnline: (online) => set({ isOnline: online }),

  isSpeaking: false,
  speak: (text) => {
    if (get().isSpeaking) {
      stopSpeaking();
      set({ isSpeaking: false });
      return;
    }
    set({ isSpeaking: true });
    speakText(text, get().language, () => set({ isSpeaking: false }));
  },
  stopSpeak: () => {
    stopSpeaking();
    set({ isSpeaking: false });
  },

  toast: null,
  showToast: (msg) => {
    set({ toast: msg });
    window.setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 3200);
  },

  initListeners: () => {
    const repos = getRepositories();
    void repos.ponds.getLatestReading(DEFAULT_FARM_ID, DEFAULT_POND_ID).then((reading) => {
      set({ latestReading: reading, lastUpdatedAt: Date.now() });
    });

    const unsubReading = repos.ponds.subscribeLatestReading(
      DEFAULT_FARM_ID,
      DEFAULT_POND_ID,
      (reading) => {
        set({ latestReading: reading, lastUpdatedAt: Date.now() });
      }
    );

    const handleOnline = async () => {
      set({ isOnline: true });
      const synced = await repos.reports.syncOfflineQueue();
      if (synced > 0) {
        const t = TRANSLATIONS[get().language];
        get().showToast(t.onlineSyncedBanner);
      }
    };
    const handleOffline = () => set({ isOnline: false });

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubReading();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  },
}));
