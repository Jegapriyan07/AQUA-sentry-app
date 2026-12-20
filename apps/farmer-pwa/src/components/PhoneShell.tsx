import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { FlaskConical, LogOut, Wifi, WifiOff } from 'lucide-react';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import { DEFAULT_FARM_ID } from '../config/constants';
import { getRepositories } from '../repositories';
import { useAppStore, type TextScale } from '../store/useAppStore';
import { A11yPanel } from './A11yPanel';
import { DeviceBar, DeviceSheet } from './DeviceBar';
import { FarmerWalkthrough } from './FarmerWalkthrough';
import { SimulationOverlay } from './SimulationOverlay';
import { subscribeMqttSensor } from '../services/mqttSensor';
import type { AppRole } from '../repositories/types';

interface PhoneShellProps {
  children: React.ReactNode;
  role: AppRole | null;
  onSignOut: () => void;
}

const ROUTE_NAMES: Record<string, keyof Translations['nav']> = {
  '/': 'home',
  '/pond': 'pond',
  '/check': 'check',
  '/result': 'result',
  '/alerts': 'alerts',
  '/remedies': 'remedies',
  '/report': 'report',
  '/farm': 'farm',
  '/insights': 'insights',
  '/weather': 'weather',
  '/officer': 'officer',
};

const TEXT_ZOOM: Record<TextScale, number> = { normal: 1, large: 1.15, xlarge: 1.3 };

export const PhoneShell: React.FC<PhoneShellProps> = ({ children, role, onSignOut }) => {
  const { language, a11y, simStep, startSimulation, stopSimulation, isOnline, toast, activeDevice } = useAppStore();
  const setLatestReading = useAppStore((state) => state.setLatestReading);
  const setDeviceState = useAppStore((state) => state.setDeviceState);
  const showToast = useAppStore((state) => state.showToast);
  const t = TRANSLATIONS[language];
  const location = useLocation();
  const isOfficer = location.pathname.startsWith('/officer') || location.pathname.startsWith('/admin');
  const isLogin = location.pathname === '/login';
  const zoom = TEXT_ZOOM[a11y.textScale];
  const simRunning = simStep >= 0;
  const toggleSimulation = () => (simRunning ? stopSimulation() : void startSimulation());

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.bg = a11y.background;
    root.dataset.contrast = a11y.highContrast ? 'high' : 'normal';
    root.lang = language;
  }, [a11y.background, a11y.highContrast, language]);

  useEffect(() => {
    if (role !== 'farmer' || !activeDevice) return;
    const repositories = getRepositories();
    if (repositories.mode === 'firebase') {
      setDeviceState('connecting');
      return repositories.ponds.subscribeLatestReading(
        DEFAULT_FARM_ID,
        activeDevice.pondId,
        (reading) => {
          setLatestReading(reading);
          setDeviceState('live');
        }
      );
    }

    const isCustomNode = activeDevice.id.startsWith('custom-');
    let lastError = '';
    return subscribeMqttSensor(
      (state) => {
        if (state.status === 'error') {
          setDeviceState('disconnected');
          if (state.message !== lastError) {
            lastError = state.message;
            showToast(state.message);
          }
        } else if (isCustomNode) {
          setDeviceState(state.status === 'waiting' ? 'disconnected' : 'connecting');
        }
      },
      (reading) => {
        if (reading.pondId !== activeDevice.pondId) return;
        setLatestReading(reading);
        if (
          isCustomNode &&
          window.localStorage.getItem('aquasentry_sensor_walkthrough_seen') !== 'true'
        ) {
          window.localStorage.setItem('aquasentry_farmer_walkthrough_pending', 'true');
          window.dispatchEvent(new Event('aquasentry:walkthrough'));
        }
      },
      activeDevice.pondId
    );
  }, [activeDevice?.id, activeDevice?.pondId, role, setDeviceState, setLatestReading, showToast]);

  // Speak the name of every screen the user opens (skipped on first load: browsers block autoplay speech).
  const lastPath = useRef(location.pathname);
  useEffect(() => {
    if (lastPath.current === location.pathname) return;
    lastPath.current = location.pathname;
    const key = ROUTE_NAMES[location.pathname];
    if (!key || key === 'officer') return;
    const state = useAppStore.getState();
    if (state.simStep >= 0) return;
    state.announce(TRANSLATIONS[state.language].nav[key]);
  }, [location.pathname]);

  if (isOfficer) {
    return (
      <div className="min-h-screen w-full app-canvas text-ink">
        {toast && (
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[1100] px-4 py-2 rounded-full bg-teal-deep text-white text-sm font-semibold shadow-lg">
            {toast}
          </div>
        )}
        {role && (
          <div className="mx-4 mt-3 flex justify-end">
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-10 rounded-full border border-teal-deep/20 bg-white px-4 text-sm font-bold text-teal-deep inline-flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              {t.officer.workflowSignOut}
            </button>
          </div>
        )}
        <div style={{ zoom }}>{children}</div>
        <A11yPanel />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full app-canvas flex flex-col items-center justify-center sm:py-5 sm:px-4">
      {!isLogin && (
        <div className="hidden sm:flex flex-wrap items-center justify-center gap-2 mb-3 px-4 py-2 rounded-full bg-white/85 backdrop-blur border border-teal-deep/10 shadow-sm text-xs">
          {role && (
            <span className="px-3 py-1 font-semibold text-teal-deep">
              {role === 'farmer' ? t.common.farmerMode : role === 'admin' ? 'Admin controls' : t.common.officerConsole} · {role}
            </span>
          )}
          {role && (
            <button
              type="button"
              onClick={onSignOut}
              className="px-3 py-1 rounded-full font-semibold flex items-center gap-1.5 border border-teal-deep/15 text-ink-muted"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.officer.workflowSignOut}
            </button>
          )}
          <button
            type="button"
            onClick={toggleSimulation}
            className={`px-3 py-1 rounded-full font-semibold flex items-center gap-1 border transition ${
              simRunning
                ? 'bg-risk-accent text-white border-risk-accent'
                : 'bg-white text-ink-muted border-teal-deep/15 hover:border-watch-accent'
            }`}
            title="Run the step-by-step alert simulation"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {t.injectAnomaly}
          </button>
        </div>
      )}

      {/* Device Frame: full-screen on mobile, centered phone frame on desktop */}
      <div
        className="relative w-full sm:w-[392px] min-h-screen sm:min-h-0 sm:h-[812px] app-screen-background sm:rounded-[44px] sm:border-[8px] sm:border-[#12262b] sm:shadow-phone flex flex-col overflow-x-hidden overflow-y-hidden"
      >
        {/* Status bar + Notch on desktop/tablet */}
        <div className="hidden sm:flex items-center justify-between px-7 pt-2.5 pb-1.5 bg-transparent shrink-0 select-none z-20">
          <span className="text-[13px] font-bold text-ink tracking-tight">9:41</span>
          <div className="w-24 h-6 bg-[#12262b] rounded-full flex items-center justify-end pr-2.5">
            <span className="w-2 h-2 rounded-full bg-[#1f444c]" />
          </div>
          <div className="flex items-center gap-1.5 text-ink">
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-risk-accent" />}
            <div className="w-5 h-2.5 rounded-[3px] border border-ink/70 p-[1.5px] flex items-center">
              <div className="w-full h-full bg-ink rounded-[1px]" />
            </div>
          </div>
        </div>

        {!isLogin && <DeviceBar />}

        {/* Offline / Toast status strip */}
        {!isLogin && !isOnline && (
          <div className="mx-3 mt-1 px-3 py-1.5 rounded-xl bg-watch-bg text-watch-text text-xs font-semibold text-center shrink-0">
            {t.offlineBanner}
          </div>
        )}
        {!isLogin && toast && (
          <div className="mx-3 mt-1 px-3 py-1.5 rounded-xl bg-teal-deep text-white text-xs font-semibold text-center shrink-0">
            {toast}
          </div>
        )}

        {/* Main scrollable viewport */}
        <main className="flex-1 overflow-y-auto phone-scroll app-screen-background flex flex-col" style={{ zoom }}>
          {children}
        </main>

        {!isLogin && <SimulationOverlay />}

        {!isLogin && role && (
          <div className="sm:hidden flex items-center justify-between gap-2 px-3 py-2 bg-white/95 border-t border-teal-deep/10 text-xs shrink-0">
            <span className="font-semibold text-teal-deep">
              {role === 'farmer' ? t.common.farmerMode : role === 'admin' ? 'Admin controls' : t.common.officerConsole} · {role}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-9 rounded-full px-3 font-semibold text-teal-deep inline-flex items-center gap-1.5"
            >
              <LogOut className="h-4 w-4" />
              {t.officer.workflowSignOut}
            </button>
          </div>
        )}
      </div>

      <A11yPanel />
      {!isLogin && <DeviceSheet />}
      {!isLogin && <FarmerWalkthrough />}
    </div>
  );
};
