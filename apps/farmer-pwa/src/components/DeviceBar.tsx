import React, { useState } from 'react';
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
  const { language, activeDevice, deviceState, setDeviceSheetOpen } = useAppStore();
  const t = TRANSLATIONS[language].device;
  const connecting = deviceState === 'connecting';
  const disconnected = deviceState === 'disconnected';

  return (
    <div className="flex items-center justify-between gap-2 px-3 pt-1.5 pb-1 shrink-0">
      <AccessibilityButton />
      <button
        type="button"
        onClick={() => setDeviceSheetOpen(true)}
        aria-label={`${connecting ? t.connecting : disconnected ? t.disconnected : t.live}${
          activeDevice && !disconnected ? ` ${activeDevice.pondLabel}` : ''
        }. ${t.changeDevice}`}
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
        <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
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
    registerNode,
    selectDevice,
    connectUsb,
    disconnectDevice,
    showToast,
  } = useAppStore();
  const t = TRANSLATIONS[language].device;
  const [registering, setRegistering] = useState(false);
  const [nodeName, setNodeName] = useState('');
  const [pondId, setPondId] = useState('');
  const [pondLabel, setPondLabel] = useState('');
  const [nodeError, setNodeError] = useState('');

  if (!deviceSheetOpen) return null;
  const connecting = deviceState === 'connecting';
  const usbSupported = typeof navigator !== 'undefined' && 'serial' in navigator;

  const launchWalkthrough = (manual = false) => {
    const seen = window.localStorage.getItem('aquasentry_sensor_walkthrough_seen') === 'true';
    if (!manual && seen) return;
    window.localStorage.setItem('aquasentry_farmer_walkthrough_pending', 'true');
    window.dispatchEvent(new Event('aquasentry:walkthrough'));
  };

  const handleSelectDevice = async (deviceId: string) => {
    try {
      await selectDevice(deviceId);
      if (!deviceId.startsWith('custom-')) {
        launchWalkthrough();
      }
    } catch {
      showToast(t.connectFailed);
    }
  };

  const handleConnectUsb = async () => {
    await connectUsb();
    if (useAppStore.getState().activeDevice?.kind === 'usb') launchWalkthrough();
  };

  const handleCreateNode = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNodeError('');
    try {
      registerNode({ name: nodeName, pondId, pondLabel });
      setNodeName('');
      setPondId('');
      setPondLabel('');
      setRegistering(false);
      showToast(t.nodeRegistered);
    } catch (error) {
      setNodeError(
        error instanceof Error && error.message === 'node-id-taken'
          ? t.nodeIdTaken
          : error instanceof Error && error.message === 'node-save-failed'
            ? t.nodeSaveFailed
            : t.nodeFormError
      );
    }
  };

  const openWalkthrough = () => {
    setDeviceSheetOpen(false);
    launchWalkthrough(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.selectTitle}
      className="fixed inset-0 z-[1000] bg-ink/40 backdrop-blur-[1px] flex items-end sm:items-center justify-center"
      onClick={() => setDeviceSheetOpen(false)}
    >
      <div
        className="max-h-[92vh] w-full overflow-y-auto sm:max-w-[420px] bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-3"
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
                  onClick={() => void handleSelectDevice(d.id)}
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
          onClick={() => { setRegistering((open) => !open); setNodeError(''); }}
          className="w-full min-h-[48px] rounded-2xl bg-aqua-mist text-teal-deep font-bold text-[14px]"
        >
          {registering ? t.cancel : `+ ${t.registerNode}`}
        </button>

        {registering && (
          <form onSubmit={handleCreateNode} className="space-y-2 rounded-2xl border border-teal-deep/10 bg-paper p-3">
            <div>
              <h3 className="text-[14px] font-extrabold text-ink">{t.registerTitle}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{t.registerHint}</p>
            </div>
            <label className="block text-[12px] font-semibold text-ink">
              {t.nodeName}
              <input required value={nodeName} onChange={(event) => setNodeName(event.target.value)} className="mt-1 w-full min-h-[42px] rounded-xl border border-teal-deep/20 bg-white px-3 text-[14px]" />
            </label>
            <label className="block text-[12px] font-semibold text-ink">
              {t.pondIdLabel}
              <input required value={pondId} onChange={(event) => setPondId(event.target.value)} className="mt-1 w-full min-h-[42px] rounded-xl border border-teal-deep/20 bg-white px-3 text-[14px]" />
            </label>
            <label className="block text-[12px] font-semibold text-ink">
              {t.pondLabelField}
              <input required value={pondLabel} onChange={(event) => setPondLabel(event.target.value)} className="mt-1 w-full min-h-[42px] rounded-xl border border-teal-deep/20 bg-white px-3 text-[14px]" />
            </label>
            {nodeError && <p role="alert" className="text-[12px] font-semibold text-risk-text">{nodeError}</p>}
            <button type="submit" className="w-full min-h-[44px] rounded-full bg-teal-deep text-[13px] font-bold text-white">{t.createNode}</button>
          </form>
        )}

        <button
          type="button"
          disabled={connecting || !usbSupported}
          onClick={() => void handleConnectUsb()}
          className="w-full min-h-[52px] rounded-2xl border-2 border-dashed border-teal-deep/30 text-teal-deep font-bold text-[14.5px] flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {connecting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Usb className="w-5 h-5" />}
          {usbSupported ? t.usbConnect : t.usbUnsupported}
        </button>

        <button
          type="button"
          onClick={openWalkthrough}
          className="w-full min-h-[44px] rounded-full border border-teal-deep/20 text-[13px] font-bold text-teal-deep"
        >
          {t.walkthrough}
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
