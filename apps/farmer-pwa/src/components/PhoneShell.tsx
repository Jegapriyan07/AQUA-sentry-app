import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FlaskConical, ShieldAlert, Smartphone, Wifi, WifiOff, Zap } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';

interface PhoneShellProps {
  children: React.ReactNode;
}

export const PhoneShell: React.FC<PhoneShellProps> = ({ children }) => {
  const {
    language,
    demoFastMode,
    toggleDemoFastMode,
    anomalyInjected,
    toggleAnomalyInjected,
    isOnline,
    toast,
  } = useAppStore();
  const t = TRANSLATIONS[language];
  const navigate = useNavigate();
  const location = useLocation();
  const isOfficer = location.pathname.startsWith('/officer');

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#e7f5f7] via-[#f2fafb] to-[#d9eff4] flex flex-col items-center justify-center sm:py-5 sm:px-4">
      {/* Subtle desktop control strip (outside phone bezel, hidden on small phones unless helpful) */}
      <div className="hidden sm:flex flex-wrap items-center justify-center gap-2 mb-3 px-4 py-2 rounded-full bg-white/85 backdrop-blur border border-teal-deep/10 shadow-sm text-xs">
        <div className="flex items-center gap-1 rounded-full bg-aqua-mist p-0.5 border border-teal-deep/10">
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`px-3 py-1 rounded-full font-semibold flex items-center gap-1.5 transition ${
              !isOfficer ? 'bg-teal-deep text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            {t.common.farmerMode}
          </button>
          <button
            type="button"
            onClick={() => navigate('/officer')}
            className={`px-3 py-1 rounded-full font-semibold flex items-center gap-1.5 transition ${
              isOfficer ? 'bg-teal-deep text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {t.common.officerConsole}
          </button>
        </div>

        <button
          type="button"
          onClick={toggleDemoFastMode}
          className={`px-3 py-1 rounded-full font-semibold flex items-center gap-1 border transition ${
            demoFastMode
              ? 'bg-teal-action text-white border-teal-action'
              : 'bg-white text-ink-muted border-teal-deep/15 hover:border-teal-action'
          }`}
          title="Toggle 2-second simulation tick"
        >
          <Zap className="w-3.5 h-3.5" />
          {t.demoFastMode}
        </button>

        <button
          type="button"
          onClick={toggleAnomalyInjected}
          className={`px-3 py-1 rounded-full font-semibold flex items-center gap-1 border transition ${
            anomalyInjected
              ? 'bg-risk-accent text-white border-risk-accent'
              : 'bg-white text-ink-muted border-teal-deep/15 hover:border-watch-accent'
          }`}
          title="Dev control: inject pH/temperature anomaly"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          {t.injectAnomaly}
        </button>

        <span className="px-2.5 py-1 rounded-full bg-watch-bg text-watch-text font-semibold">
          {t.simulatedBadge}
        </span>
      </div>

      {/* Device Frame: full-screen on mobile, centered phone frame on desktop */}
      <div
        className={`relative w-full sm:w-[392px] ${
          isOfficer ? 'lg:w-[440px]' : ''
        } min-h-screen sm:min-h-0 sm:h-[812px] bg-[#f8fdfe] sm:rounded-[44px] sm:border-[8px] sm:border-[#12262b] sm:shadow-phone flex flex-col overflow-x-hidden overflow-y-hidden`}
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

        {/* Offline / Toast status strip */}
        {!isOnline && (
          <div className="mx-3 mt-1 px-3 py-1.5 rounded-xl bg-watch-bg text-watch-text text-xs font-semibold text-center shrink-0">
            {t.offlineBanner}
          </div>
        )}
        {toast && (
          <div className="mx-3 mt-1 px-3 py-1.5 rounded-xl bg-teal-deep text-white text-xs font-semibold text-center shrink-0">
            {toast}
          </div>
        )}

        {/* Main scrollable viewport */}
        <main className="flex-1 overflow-y-auto phone-scroll flex flex-col">{children}</main>

        {/* Mobile bottom quick mode switcher for Officer / Dev controls */}
        <div className="sm:hidden flex items-center justify-between gap-1 px-2.5 py-1.5 bg-white/95 border-t border-teal-deep/10 text-[10.5px] shrink-0">
          <button
            type="button"
            onClick={() => navigate(isOfficer ? '/' : '/officer')}
            className="font-semibold text-teal-deep flex items-center gap-1 truncate"
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isOfficer ? t.common.farmerMode : t.common.officerConsole}
            </span>
          </button>
          <button
            type="button"
            onClick={toggleAnomalyInjected}
            className={`px-2 py-0.5 rounded-full font-semibold shrink-0 ${
              anomalyInjected ? 'bg-risk-accent text-white' : 'bg-aqua-tint text-teal-deep'
            }`}
          >
            {t.injectAnomaly}
          </button>
          <span className="px-2 py-0.5 rounded-full bg-watch-bg text-watch-text font-semibold shrink-0">
            {t.simulatedBadge}
          </span>
        </div>
      </div>
    </div>
  );
};
