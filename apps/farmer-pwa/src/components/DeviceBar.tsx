import React from 'react';
import { Accessibility, Check, ChevronDown, Cpu, Loader2, Unplug, Usb, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { useAppStore } from '../store/useAppStore';

export const AccessibilityButton: React.FC<{ className?: string; showLabel?: boolean }> = ({
  className = '',
  showLabel = true,
}) => {
  const { language, setA11yOpen } = useAppStore();
  const t = TRANSLATIONS[language].a11y;
  return (
    <button
      type="button"
      onClick={() => setA11yOpen(true)}
      aria-label={t.button}
      className={`min-h-[40px] px-3 rounded-full bg-white border border-teal-deep/15 text-teal-deep font-bold text-[13px] flex items-center gap-1.5 shadow-sm active:scale-95 transition ${className}`}
    >
      <Accessibility className="w-[18px] h-[18px]" />
      {showLabel && <span>{t.button}</span>}
    </button>
  );
};

/** Slim bar shown above every farmer screen: accessibility + live device selector. */
export const DeviceBar: React.FC = () => {
  const { language, activeDevice, deviceState, devices, setDeviceSheetOpen } = useAppStore();
  const t = TRANSLATIONS[language].device;
  const connecting = deviceState === 'connecting';
  const disconnected = deviceState === 'disconnected';
  const canSelect = devices.length > 0;

  return (
    <div className="flex items-center justify-between gap-2 px-3 pt-1.5 pb-1 shrink-0">
      <AccessibilityButton />
      <button
        type="button"
        disabled={!canSelect}
        onClick={() => setDeviceSheetOpen(true)}
        aria-label={t.changeDevice}
        className="min-h-[40px] max-w-[62%] px-3 rounded-full bg-white border border-teal-deep/15 shadow-sm flex items-center gap-2 text-[13px] font-bold text-ink active:scale-95 transition"
      >
        {connecting ? (
          <Loader2 className="w-4 h-4 animate-spin text-teal-action shrink-0" />
        ) : disconnected ? (
          <span className="inline-flex w-2.5 h-2.5 rounded-full bg-ink-muted/50 shrink-0" />
        ) : (
          <span className="relative flex w-2.5 h-2.5 shrink-0">
            <span className="absolute inline-flex w-full h-full rounded-full bg-healthy-accent opacity-60 animate-ping" />
            <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-healthy-accent" />
          </span>
        )}
        <span
          className={`uppercase tracking-wide text-[12px] shrink-0 ${
            disconnected ? 'text-ink-muted' : 'text-healthy-text'
          }`}
        >
          {connecting ? t.connecting : disconnected ? t.disconnected : t.live}
        </span>
        {activeDevice && !disconnected && (
          <span className="truncate text-ink-muted font-semibold">{activeDevice.pondLabel}</span>
        )}
        {canSelect && <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />}
      </button>
    </div>
  );
};

export const DeviceSheet: React.FC = () => {
  const {
    language,
    devices,
    activeDevice,
    deviceState,
    deviceSheetOpen,
    setDeviceSheetOpen,
    selectDevice,
    connectUsb,
    disconnectDevice,
  } = useAppStore();
  const t = TRANSLATIONS[language].device;

  if (!deviceSheetOpen) return null;
  const connecting = deviceState === 'connecting';
  const usbSupported = typeof navigator !== 'undefined' && 'serial' in navigator;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.selectTitle}
      className="fixed inset-0 z-[1000] bg-ink/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center"
      onClick={() => setDeviceSheetOpen(false)}
    >
      <div
        className="w-full sm:max-w-[420px] bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-extrabold text-ink">{t.selectTitle}</h2>
            <p className="text-[12.5px] text-ink-muted leading-snug mt-0.5">{t.selectHint}</p>
          </div>
          <button
            type="button"
            onClick={() => setDeviceSheetOpen(false)}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-aqua-mist flex items-center justify-center text-ink shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="space-y-2">
          {devices.map((d) => {
            const active = activeDevice?.id === d.id;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => void selectDevice(d.id)}
                  className={`w-full min-h-[60px] rounded-2xl border-2 p-3 flex items-center gap-3 text-left transition ${
                    active ? 'border-teal-deep bg-aqua-tint' : 'border-teal-deep/10 bg-white'
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-teal-deep text-white flex items-center justify-center shrink-0">
                    <Cpu className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-bold text-ink truncate">{d.name}</span>
                    <span className="block text-[12px] text-ink-muted">
                      {d.pondLabel}
                      {d.firmware ? ` · ${d.firmware}` : ''}
                    </span>
                  </span>
                  {active && <Check className="w-5 h-5 text-teal-deep shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          disabled={connecting || !usbSupported}
          onClick={() => void connectUsb()}
          className="w-full min-h-[52px] rounded-2xl border-2 border-dashed border-teal-deep/30 text-teal-deep font-bold text-[14.5px] flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {connecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Usb className="w-5 h-5" />}
          {usbSupported ? t.usbConnect : t.usbUnsupported}
        </button>

        {activeDevice && (
          <button
            type="button"
            disabled={connecting}
            onClick={() => void disconnectDevice()}
            className="w-full min-h-[48px] rounded-2xl bg-risk-bg text-risk-text font-bold text-[14.5px] flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Unplug className="w-5 h-5" />
            {t.disconnect}
          </button>
        )}
      </div>
    </div>
  );
};
