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
const REGISTERED_NODES_KEY = 'aquasentry_registered_nodes';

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
  if (typeof window === 'undefined') return 'te';
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  return LANGUAGES.some((l) => l.code === saved) ? (saved as Language) : 'te';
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

function getRegisteredNodes(): DeviceInfo[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(REGISTERED_NODES_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (item): item is DeviceInfo =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.pondId === 'string' &&
        typeof item.pondLabel === 'string' &&
        item.kind === 'node'
    );
  } catch {
    return [];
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
  setDeviceState: (deviceState: DeviceState) => void;
  registerNode: (input: { name: string; pondId: string; pondLabel: string }) => DeviceInfo;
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

  devices: getRegisteredNodes(),
  activeDevice: null,
  deviceState: 'live',
  deviceSheetOpen: false,
  setDeviceSheetOpen: (open) => set({ deviceSheetOpen: open }),
  setDeviceState: (deviceState) => set({ deviceState }),
  registerNode: ({ name, pondId, pondLabel }) => {
    const normalizedPondId = pondId.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
    if (!name.trim() || !normalizedPondId || !pondLabel.trim()) {
      throw new Error('invalid-node');
    }
    const existing = get().devices.find((device) => device.pondId.toLowerCase() === normalizedPondId);
    if (existing) throw new Error('node-id-taken');

    const node: DeviceInfo = {
      id: `custom-${normalizedPondId}`,
      name: name.trim(),
      kind: 'node',
      pondId: normalizedPondId,
      pondLabel: pondLabel.trim(),
    };
    const devices = [...get().devices, node];
    try {
      window.localStorage.setItem(
        REGISTERED_NODES_KEY,
        JSON.stringify(devices.filter((item) => item.id.startsWith('custom-')))
      );
    } catch {
      throw new Error('node-save-failed');
    }
    set({ devices });
    return node;
  },
  selectDevice: async (deviceId) => {
    const ponds = getRepositories().ponds;
    const knownDevice = ponds.listDevices?.().find((device) => device.id === deviceId);
    const registeredDevice = get().devices.find((device) => device.id === deviceId);
    if (!knownDevice && !registeredDevice) return;
    set({ deviceState: 'connecting' });
    try {
      let device: DeviceInfo;
      if (knownDevice && ponds.connectDevice) {
        device = await ponds.connectDevice(deviceId);
      } else if (registeredDevice) {
        device = registeredDevice;
      } else {
        return;
      }
      if (!knownDevice) set({ latestReading: null });
      set({ activeDevice: device, deviceSheetOpen: false });
      const t = TRANSLATIONS[get().language];
      get().showToast(knownDevice ? `${t.device.connectedToast}: ${device.name}` : t.device.nodeSelected);
      get().announce(`${knownDevice ? t.device.connectedToast : t.device.nodeSelected}. ${device.pondLabel}`);
    } finally {
      set({ deviceState: get().activeDevice && knownDevice ? 'live' : 'disconnected' });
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
  setLatestReading: (reading) =>
    set({
      latestReading: reading,
      lastUpdatedAt: Date.now(),
      deviceState: get().activeDevice ? 'live' : get().deviceState,
    }),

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

  toast: null,
  showToast: (msg) => {
    set({ toast: msg });
    window.setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 3200);
  },

  initListeners: () => {
    const repos = getRepositories();
    const repoDevices = repos.ponds.listDevices?.() ?? [];
    const devices = [...repoDevices, ...getRegisteredNodes().filter((node) => !repoDevices.some((device) => device.id === node.id))];
    const initialDevice = repos.ponds.getActiveDevice?.() ?? null;
    // Without a sensor picker (live Firebase feed) the app is always live; otherwise wait for a connection.
    const hasPicker = devices.length > 0;
    set({
      devices,
      activeDevice: initialDevice,
      deviceState: !hasPicker || initialDevice ? 'live' : 'connecting',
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
        const selectedPondId = get().activeDevice?.pondId ?? DEFAULT_POND_ID;
        if (reading.pondId === selectedPondId) {
          set({ latestReading: reading, lastUpdatedAt: Date.now() });
        }
      }
    );

    if (!initialDevice && repoDevices[0]) {
      void get().selectDevice(repoDevices[0].id).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        console.error('Could not connect the default farmer node.', message);
        get().showToast(TRANSLATIONS[get().language].device.connectFailed);
      });
    }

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
