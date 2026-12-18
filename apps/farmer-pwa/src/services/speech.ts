import type { FeedingLevel, Language, MortalityLevel, ShrimpSign } from '../types/domain';

export function speakText(text: string, lang: Language, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === 'te' ? 'te-IN' : 'en-IN';
  utterance.rate = 0.95;

  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'te' ? 'te' : 'en-in')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'te' ? 'te' : 'en'));
  if (preferred) {
    utterance.voice = preferred;
  }
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeechRecognitionResultParsed {
  transcript: string;
  route?: string;
  mortality?: MortalityLevel;
  feeding?: FeedingLevel;
  signs: ShrimpSign[];
}

export function parseVoiceInput(transcript: string): SpeechRecognitionResultParsed {
  const lower = transcript.toLowerCase();
  const signs: ShrimpSign[] = [];
  if (/(white\s*spot|wssv|తెల్ల\s*మచ్చ)/.test(lower)) signs.push('white_spots');
  if (/(red|ఎర్ర|ఎరుపు)/.test(lower)) signs.push('red_body');
  if (/(loose|shell|పొట్టు)/.test(lower)) signs.push('loose_shell');
  if (/(surface|float|పైకి|ఈదు)/.test(lower)) signs.push('surface_swimming');
  if (/(empty\s*gut|ఖాళీ\s*పేగు)/.test(lower)) signs.push('empty_gut');
  if (/(black\s*gill|నల్ల\s*మొప్ప)/.test(lower)) signs.push('black_gills');

  let mortality: MortalityLevel | undefined;
  if (/(many|lot|heavy|చాలా|ఎక్కువ|చనిపోయాయి)/.test(lower)) mortality = 'many';
  else if (/(few|some|కొన్ని|తక్కువ\s*మరణాలు)/.test(lower)) mortality = 'few';
  else if (/(no\s*dead|none|లేవు)/.test(lower)) mortality = 'none';

  let feeding: FeedingLevel | undefined;
  if (/(much\s*less|not\s*eating|stopped|మేత\s*తినడం\s*లేదు|చాలా\s*తక్కువ)/.test(lower)) {
    feeding = 'much_less';
  } else if (/(less|drop|reduced|కొంచెం\s*తక్కువ|తగ్గింది)/.test(lower)) {
    feeding = 'slightly_less';
  } else if (/(normal|good\s*feed|సాధారణం)/.test(lower)) {
    feeding = 'normal';
  }

  let route: string | undefined;
  if (/(pond|status|water|\bph\b|temp|చెరువు|స్థితి|నీరు)/.test(lower)) route = '/pond';
  else if (/(check|photo|camera|shrimp|పరీక్ష|ఫోటో|రొయ్య)/.test(lower)) route = '/check';
  else if (/(alert|nearby|map|cluster|హెచ్చరిక|సమీప)/.test(lower)) route = '/alerts';
  else if (/(remedy|action|step|fix|నివారణ|చర్య)/.test(lower)) route = '/remedies';
  else if (/(report|dead|mortality|నివేదిక|సమస్య)/.test(lower)) route = '/report';
  else if (/(farm|trend|history|గ్రాఫ్)/.test(lower)) route = '/farm';

  return { transcript, route, mortality, feeding, signs };
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startVoiceRecognition(
  lang: Language,
  onResult: (parsed: SpeechRecognitionResultParsed) => void,
  onError: (reason: string) => void
): () => void {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    onError('unsupported');
    return () => {};
  }
  const rec = new Ctor();
  rec.lang = lang === 'te' ? 'te-IN' : 'en-IN';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (event) => {
    const text = event.results?.[0]?.[0]?.transcript ?? '';
    onResult(parseVoiceInput(text));
  };
  rec.onerror = (e) => onError(e.error || 'error');
  rec.start();
  return () => {
    try {
      rec.stop();
    } catch {
      // ignore
    }
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results?: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start(): void;
  stop(): void;
}
