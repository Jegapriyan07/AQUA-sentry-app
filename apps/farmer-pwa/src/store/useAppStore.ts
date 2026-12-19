import { create } from 'zustand';
import { DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import { LANGUAGES } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { speakText, stopSpeaking } from '../services/speech';
import { SIM_STEPS } from '../services/alertSimulation';
import type { DeviceInfo, DiseaseRiskAssessment, Language, PondReading } from '../types/domain';

const LANG_STORAGE_KEY = 'aquasentry_lang';
const A11Y_STORAGE_KEY = 'aquasentry_a11y';

export type TextScale = 'normal' | 'large' | 'xlarge';
export type BackgroundTheme = 'mint' | 'aqua' | 'sand' | 'paper';

export interface A11ySettings {
  textScale: TextScale;
  highContrast: boolean;
  background: BackgroundTheme;
  voiceAnnounce: boolean;
}

export const DEFAULT_A11Y: A11ySettings = {
  textScale: 'normal',
  highContrast: false,
  background: 'mint',
  voiceAnnounce: true,
};

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  return LANGUAGES.some((l) => l.code === saved) ? (saved as Language) : 'en';
}

function getInitialA11y(): A11ySettings {
  if (typeof window === 'undefined') return DEFAULT_A11Y;
  try {
    const raw = window.localStorage.getItem(A11Y_STORAGE_KEY);
    return raw ? { ...DEFAULT_A11Y, ...(JSON.parse(raw) as Partial<A11ySettings>) } : DEFAULT_A11Y;
  } catch {
    return DEFAULT_A11Y;
  }
}

export type DeviceState = 'disconnected' | 'connecting' | 'live';

let simTimer: number | null = null;

function clearSimTimer() {
  if (simTimer !== null) {
    window.clearTimeout(simTimer);
    simTimer = null;
  }
}

interface AppState {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;

  a11y: A11ySettings;
  updateA11y: (patch: Partial<A11ySettings>) => void;
  resetA11y: () => void;
  a11yOpen: boolean;
  setA11yOpen: (open: boolean) => void;

  devices: DeviceInfo[];
  activeDevice: DeviceInfo | null;
  deviceState: DeviceState;
  deviceSheetOpen: boolean;
  setDeviceSheetOpen: (open: boolean) => void;
  selectDevice: (deviceId: string) => Promise<void>;
  connectUsb: () => Promise<void>;
  disconnectDevice: () => Promise<void>;

  latestReading: PondReading | null;
  lastUpdatedAt: number;
  setLatestReading: (reading: PondReading) => void;

  lastAssessment: DiseaseRiskAssessment | null;
  setLastAssessment: (assessment: DiseaseRiskAssessment) => void;

  anomalyInjected: boolean;
  toggleAnomalyInjected: () => void;

  /** Index of the running alert-simulation step, or -1 when idle. */
  simStep: number;
  startSimulation: () => Promise<void>;
  stopSimulation: (completed?: boolean) => void;

  isOnline: boolean;
  setOnline: (online: boolean) => void;

  isSpeaking: boolean;
  speak: (text: string) => void;
  announce: (text: string) => void;
  stopSpeak: () => void;

  pageListenScript: string | null;
  setPageListenScript: (script: string | null) => void;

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
    const codes = LANGUAGES.map((l) => l.code);
    const next = codes[(codes.indexOf(get().language) + 1) % codes.length];
    get().setLanguage(next);
  },

  a11y: getInitialA11y(),
  updateA11y: (patch) => {
    const next = { ...get().a11y, ...patch };
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(next));
    }
    set({ a11y: next });
  },
  resetA11y: () => get().updateA11y(DEFAULT_A11Y),
  a11yOpen: false,
  setA11yOpen: (open) => set({ a11yOpen: open }),

  devices: [],
  activeDevice: null,
  deviceState: 'live',
  deviceSheetOpen: false,
  setDeviceSheetOpen: (open) => set({ deviceSheetOpen: open }),
  selectDevice: async (deviceId) => {
    const ponds = getRepositories().ponds;
    if (!ponds.connectDevice) return;
    set({ deviceState: 'connecting' });
    try {
      const device = await ponds.connectDevice(deviceId);
      set({ activeDevice: device, deviceSheetOpen: false });
      const t = TRANSLATIONS[get().language];
      get().showToast(`${t.device.connectedToast}: ${device.name}`);
      get().announce(`${t.device.connectedToast}. ${device.pondLabel}`);
    } finally {
      set({ deviceState: get().activeDevice ? 'live' : 'disconnected' });
    }
  },
  connectUsb: async () => {
    const ponds = getRepositories().ponds;
    const t = TRANSLATIONS[get().language];
    if (!ponds.connectUsbSensor || !ponds.isUsbSupported?.()) {
      get().showToast(t.device.usbUnsupported);
      return;
    }
    set({ deviceState: 'connecting' });
    try {
      const device = await ponds.connectUsbSensor();
      set({ activeDevice: device, latestReading: null, deviceSheetOpen: false });
      get().showToast(`${t.device.connectedToast}: ${t.device.usbLabel}`);
    } catch {
      get().showToast(t.device.usbFailed);
    } finally {
      set({ deviceState: get().activeDevice ? 'live' : 'disconnected' });
    }
  },
  disconnectDevice: async () => {
    await getRepositories().ponds.disconnectDevice?.();
    set({ deviceSheetOpen: false });
  },

  latestReading: null,
  lastUpdatedAt: Date.now(),
  setLatestReading: (reading) => set({ latestReading: reading, lastUpdatedAt: Date.now() }),

  lastAssessment: null,
  setLastAssessment: (assessment) => set({ lastAssessment: assessment }),

  anomalyInjected: false,
  toggleAnomalyInjected: () => {
    const next = !get().anomalyInjected;
    getRepositories().ponds.injectAnomaly?.(next);
    set({ anomalyInjected: next });
  },

  simStep: -1,
  startSimulation: async () => {
    clearSimTimer();
    if (!get().activeDevice) {
      const first = get().devices[0];
      if (first) await get().selectDevice(first.id);
    }
    getRepositories().ponds.injectAnomaly?.(true);
    set({ anomalyInjected: true });

    const run = (index: number) => {
      if (index >= SIM_STEPS.length) {
        get().stopSimulation(true);
        return;
      }
      const step = SIM_STEPS[index];
      set({ simStep: index });
      const note = step.notification?.[get().language];
      if (note) get().announce(`${note.title}. ${note.body}`);
      simTimer = window.setTimeout(() => run(index + 1), step.durationMs);
    };
    run(0);
  },
  stopSimulation: (completed = false) => {
    clearSimTimer();
    if (get().simStep < 0) return;
    stopSpeaking();
    getRepositories().ponds.injectAnomaly?.(false);
    set({ simStep: -1, anomalyInjected: false, isSpeaking: false });
    if (completed) get().showToast('Simulation complete');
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
  announce: (text) => {
    if (!get().a11y.voiceAnnounce || !text) return;
    speakText(text, get().language);
  },
  stopSpeak: () => {
    stopSpeaking();
    set({ isSpeaking: false });
  },

  pageListenScript: null,
  setPageListenScript: (script) => set({ pageListenScript: script }),

  toast: null,
  showToast: (msg) => {
    set({ toast: msg });
    window.setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 3200);
  },

  initListeners: () => {
    const repos = getRepositories();
    const devices = repos.ponds.listDevices?.() ?? [];
    const initialDevice = repos.ponds.getActiveDevice?.() ?? null;
    // Without a sensor picker (live Firebase feed) the app is always live; otherwise wait for a connection.
    const hasPicker = devices.length > 0;
    set({
      devices,
      activeDevice: initialDevice,
      deviceState: !hasPicker || initialDevice ? 'live' : 'disconnected',
    });
    if (!hasPicker || initialDevice) {
      void repos.ponds.getLatestReading(DEFAULT_FARM_ID, DEFAULT_POND_ID).then((reading) => {
        set({ latestReading: reading, lastUpdatedAt: Date.now() });
      });
    }

    const unsubDevice = repos.ponds.subscribeDevice?.((device) => {
      if (device) {
        set({ activeDevice: device });
        return;
      }
      get().stopSimulation();
      set({ activeDevice: null, latestReading: null, deviceState: 'disconnected' });
      get().showToast(TRANSLATIONS[get().language].device.disconnectedToast);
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
      unsubDevice?.();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  },
}));
