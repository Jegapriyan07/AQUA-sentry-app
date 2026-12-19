import React, { useEffect, useState } from 'react';
import { BookOpen, CloudSun, Droplets, Sprout, Volume2, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Language } from '../types/domain';

const COPY: Record<Language, {
  title: string;
  subtitle: string;
  close: string;
  previous: string;
  next: string;
  finish: string;
  listen: string;
  videoLabel: string;
  videoUnavailable: string;
  steps: { title: string; text: string }[];
}> = {
  en: {
    title: 'Farmer walkthrough',
    subtitle: 'A short guided tour in English, Hindi or Telugu',
    close: 'Close',
    previous: 'Back',
    next: 'Next',
    finish: 'Finish',
    listen: 'Listen',
    videoLabel: 'Walkthrough video',
    videoUnavailable: 'Add a language-specific walkthrough video to enable video playback. The narrated guide below remains available.',
    steps: [
      { title: 'Your pond at a glance', text: 'Open Pond Status to follow live water readings and trends. Connect an available sensor from the device bar.' },
      { title: 'Check health early', text: 'Take a clear shrimp photo or report changes in feeding, swimming or mortality. Possible disease results need expert confirmation.' },
      { title: 'Plan each day', text: 'Use local weather, pond actions and editable local price quotes to plan. Quotes are examples until you enter rates from your supplier and buyer.' },
    ],
  },
  hi: {
    title: 'किसान मार्गदर्शिका',
    subtitle: 'अंग्रेज़ी, हिंदी या तेलुगु में छोटा परिचय',
    close: 'बंद करें',
    previous: 'पीछे',
    next: 'आगे',
    finish: 'समाप्त',
    listen: 'सुनें',
    videoLabel: 'मार्गदर्शिका वीडियो',
    videoUnavailable: 'वीडियो चलाने के लिए भाषा के अनुसार मार्गदर्शिका वीडियो जोड़ें। नीचे बोली जाने वाली मार्गदर्शिका उपलब्ध है।',
    steps: [
      { title: 'तालाब की स्थिति एक नज़र में', text: 'लाइव पानी की रीडिंग और रुझान देखने के लिए तालाब स्थिति खोलें। डिवाइस बार से सेंसर जोड़ें।' },
      { title: 'स्वास्थ्य की जल्दी जाँच', text: 'झींगे की साफ़ तस्वीर लें या खाने, तैरने और मृत्यु में बदलाव दर्ज करें। संभावित बीमारी की पुष्टि विशेषज्ञ से कराएँ।' },
      { title: 'हर दिन की योजना', text: 'योजना के लिए स्थानीय मौसम, तालाब के काम और बदले जा सकने वाले स्थानीय भाव देखें। सप्लायर और खरीदार से आज के भाव लें।' },
    ],
  },
  te: {
    title: 'రైతు మార్గదర్శకం',
    subtitle: 'ఇంగ్లీష్, హిందీ లేదా తెలుగులో చిన్న పరిచయం',
    close: 'మూసివేయండి',
    previous: 'వెనుకకు',
    next: 'తర్వాత',
    finish: 'పూర్తి',
    listen: 'వినండి',
    videoLabel: 'మార్గదర్శక వీడియో',
    videoUnavailable: 'వీడియో ప్లేబ్యాక్ కోసం భాషకు తగిన మార్గదర్శక వీడియోను జోడించండి. క్రింది వాయిస్ మార్గదర్శకం అందుబాటులో ఉంటుంది.',
    steps: [
      { title: 'చెరువు స్థితి ఒక్క చూపులో', text: 'లైవ్ నీటి రీడింగ్‌లు, ట్రెండ్‌ల కోసం చెరువు స్థితి తెరవండి. డివైస్ బార్ నుంచి సెన్సర్‌ను కనెక్ట్ చేయండి.' },
      { title: 'ఆరోగ్యాన్ని ముందుగానే తనిఖీ చేయండి', text: 'రొయ్యల స్పష్టమైన ఫోటో తీయండి లేదా ఆహారం, ఈత, మరణాల్లో మార్పులను నమోదు చేయండి. వ్యాధి అనుమానాన్ని నిపుణులతో నిర్ధారించండి.' },
      { title: 'రోజువారీ ప్రణాళిక', text: 'స్థానిక వాతావరణం, చెరువు పనులు, మార్చగల స్థానిక ధరలను ఉపయోగించండి. సరఫరాదారు, కొనుగోలుదారు నుంచి ఈరోజు ధరలు నమోదు చేయండి.' },
    ],
  },
};

const VIDEO_URLS: Record<Language, string | undefined> = {
  en: import.meta.env.VITE_FARMER_TUTORIAL_VIDEO_EN,
  hi: import.meta.env.VITE_FARMER_TUTORIAL_VIDEO_HI,
  te: import.meta.env.VITE_FARMER_TUTORIAL_VIDEO_TE,
};

const STEP_ICONS = [<Droplets className="h-8 w-8" />, <Sprout className="h-8 w-8" />, <CloudSun className="h-8 w-8" />];

export const FarmerWalkthrough: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const speak = useAppStore((state) => state.speak);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const copy = COPY[language];

  useEffect(() => {
    const showPending = () => {
      if (window.localStorage.getItem('aquasentry_farmer_walkthrough_pending') !== 'true') return;
      window.localStorage.removeItem('aquasentry_farmer_walkthrough_pending');
      window.localStorage.setItem('aquasentry_sensor_walkthrough_seen', 'true');
      setStep(0);
      setOpen(true);
    };
    showPending();
    window.addEventListener('aquasentry:walkthrough', showPending);
    return () => window.removeEventListener('aquasentry:walkthrough', showPending);
  }, []);

  if (!open) return null;

  const current = copy.steps[step];
  const videoUrl = VIDEO_URLS[language];
  const close = () => setOpen(false);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="tour-heading" className="fixed inset-0 z-[1200] flex items-end justify-center bg-ink/50 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-t-[26px] bg-white p-5 shadow-2xl sm:rounded-[26px]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-teal-deep" aria-hidden="true" />
            <h2 id="tour-heading" className="text-[18px] font-extrabold text-ink">{copy.title}</h2>
          </div>
          <button type="button" aria-label={copy.close} onClick={close} className="flex h-10 w-10 items-center justify-center rounded-full bg-aqua-mist"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-1 text-[12px] text-ink-muted">{copy.subtitle}</p>
        <div className="mt-3 flex gap-2" aria-label={copy.subtitle}>
          {(['en', 'hi', 'te'] as Language[]).map((lang) => (
            <button key={lang} type="button" aria-pressed={language === lang} onClick={() => { setLanguage(lang); setStep(0); }} className={`min-h-[40px] flex-1 rounded-full text-[13px] font-bold ${language === lang ? 'bg-teal-deep text-white' : 'bg-aqua-mist text-ink'}`}>
              {lang === 'en' ? 'English' : lang === 'hi' ? 'हिन्दी' : 'తెలుగు'}
            </button>
          ))}
        </div>
        {videoUrl ? (
          <video className="mt-4 aspect-video w-full rounded-2xl bg-ink" controls playsInline aria-label={copy.videoLabel}>
            <source src={videoUrl} />
          </video>
        ) : (
          <div className="mt-4 rounded-2xl bg-aqua-mist p-3 text-[12px] text-ink-muted">{copy.videoUnavailable}</div>
        )}
        <div className="mt-4 rounded-2xl bg-paper p-4" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-healthy-bg text-healthy-text">{STEP_ICONS[step]}</span>
            <p className="text-[12px] font-bold text-ink-muted">{step + 1} / {copy.steps.length}</p>
          </div>
          <h3 className="mt-3 text-[17px] font-extrabold text-ink">{current.title}</h3>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{current.text}</p>
          <button type="button" onClick={() => speak(`${current.title}. ${current.text}`)} className="mt-3 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-4 text-[13px] font-bold text-teal-deep">
            <Volume2 className="h-4 w-4" aria-hidden="true" /> {copy.listen}
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" disabled={step === 0} onClick={() => setStep((value) => Math.max(0, value - 1))} className="min-h-[44px] rounded-full border border-teal-deep/20 px-4 text-[13px] font-bold text-teal-deep disabled:opacity-40">
            {copy.previous}
          </button>
          {step < copy.steps.length - 1 ? (
            <button type="button" onClick={() => setStep((value) => Math.min(copy.steps.length - 1, value + 1))} className="min-h-[44px] rounded-full bg-teal-deep px-5 text-[13px] font-bold text-white">{copy.next}</button>
          ) : (
            <button type="button" onClick={close} className="min-h-[44px] rounded-full bg-teal-deep px-5 text-[13px] font-bold text-white">{copy.finish}</button>
          )}
        </div>
      </div>
    </div>
  );
};
