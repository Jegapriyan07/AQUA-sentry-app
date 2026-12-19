import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellRing, FlaskConical, Siren, X } from 'lucide-react';
import { SIM_STEPS } from '../services/alertSimulation';
import { useAppStore } from '../store/useAppStore';

/** Labelled step tracker plus a push-style notification for the Test Alert simulation. */
export const SimulationOverlay: React.FC = () => {
  const navigate = useNavigate();
  const simStep = useAppStore((s) => s.simStep);
  const language = useAppStore((s) => s.language);
  const stopSimulation = useAppStore((s) => s.stopSimulation);

  useEffect(() => {
    if (simStep >= 0) navigate(SIM_STEPS[simStep].route);
  }, [simStep, navigate]);

  if (simStep < 0) return null;
  const step = SIM_STEPS[simStep];
  const note = step.notification?.[language];

  return (
    <div className="absolute top-0 inset-x-0 z-50 pointer-events-none px-2.5 pt-2 space-y-2">
      <div className="pointer-events-auto rounded-2xl bg-ink text-white px-3 py-2 shadow-lg flex items-center gap-2.5">
        <FlaskConical className="w-4 h-4 shrink-0 text-watch-accent" />
        <div className="flex-1 min-w-0">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-white/60">
            Simulation · Step {simStep + 1}/{SIM_STEPS.length}
          </div>
          <div className="text-[13px] font-bold leading-tight">{step.label}</div>
        </div>
        <button
          type="button"
          onClick={() => stopSimulation()}
          aria-label="Stop simulation"
          className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex gap-1 px-1">
        {SIM_STEPS.map((s, i) => (
          <span
            key={s.id}
            className={`h-1 flex-1 rounded-full ${i <= simStep ? 'bg-risk-accent' : 'bg-ink/20'}`}
          />
        ))}
      </div>
      {note && (
        <div
          key={step.id}
          className={`pointer-events-auto sim-notification rounded-2xl px-3.5 py-3 shadow-xl flex items-start gap-3 border ${
            note.tone === 'risk'
              ? 'bg-risk-bg text-risk-text border-risk-accent/40'
              : 'bg-watch-bg text-watch-text border-watch-accent/40'
          }`}
          role="alert"
        >
          <span
            className={`w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 ${
              note.tone === 'risk' ? 'bg-risk-accent' : 'bg-watch-accent'
            }`}
          >
            {note.tone === 'risk' ? <Siren className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
          </span>
          <div className="min-w-0">
            <div className="text-[14.5px] font-extrabold leading-tight">{note.title}</div>
            <div className="text-[12.5px] font-medium mt-0.5 leading-snug">{note.body}</div>
          </div>
        </div>
      )}
    </div>
  );
};
