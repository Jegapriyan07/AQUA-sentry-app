import { speechLocale } from '../i18n/localize';
import type { FeedingLevel, Language, MortalityLevel, ShrimpSign } from '../types/domain';

const WORDS_PER_PHRASE = 3;
const SPEECH_RATE = 0.85;
const PHRASE_PAUSE_MS = 140;
const COMMA_PAUSE_MS = 320;
const SENTENCE_PAUSE_MS = 520;

let speechRun = 0;
let pauseTimer: number | null = null;

interface Phrase {
  text: string;
  pauseMs: number;
}

/** Splits text into short phrases so the voice leaves a clear gap between word groups. */
function toPhrases(text: string): Phrase[] {
  const phrases: Phrase[] = [];
  const segments = text.match(/[^.,;:!?।\n]+[.,;:!?।]*/g) ?? [];
  for (const segment of segments) {
    const words = segment.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    const last = words[words.length - 1];
    const endPause = /[.!?।]$/.test(last)
      ? SENTENCE_PAUSE_MS
      : /[,;:]$/.test(last)
        ? COMMA_PAUSE_MS
        : PHRASE_PAUSE_MS;
    for (let i = 0; i < words.length; i += WORDS_PER_PHRASE) {
      const group = words.slice(i, i + WORDS_PER_PHRASE);
      const isLast = i + WORDS_PER_PHRASE >= words.length;
      phrases.push({ text: group.join(' '), pauseMs: isLast ? endPause : PHRASE_PAUSE_MS });
    }
  }
  return phrases;
}

export function speakText(text: string, lang: Language, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  stopSpeaking();
  const run = ++speechRun;
  const phrases = toPhrases(text);
  const locale = speechLocale(lang);
  const base = locale.split('-')[0];
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => v.lang.toLowerCase().replace('_', '-') === locale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(base));

  const speakAt = (index: number) => {
    if (run !== speechRun) return;
    if (index >= phrases.length) {
      onEnd?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(phrases[index].text);
    utterance.lang = locale;
    utterance.rate = SPEECH_RATE;
    if (preferred) utterance.voice = preferred;
    const next = () => {
      if (run !== speechRun) return;
      pauseTimer = window.setTimeout(() => speakAt(index + 1), phrases[index].pauseMs);
    };
    utterance.onend = next;
    utterance.onerror = next;
    window.speechSynthesis.speak(utterance);
  };
  speakAt(0);
}

export function stopSpeaking(): void {
  speechRun++;
  if (pauseTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pauseTimer);
    pauseTimer = null;
  }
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
  if (/(white\s*spot|wssv|తెల్ల\s*మచ్చ|सफ़ेद\s*धब्बे|सफेद\s*धब्बे)/.test(lower)) signs.push('white_spots');
  if (/(red|ఎర్ర|ఎరుపు|लाल)/.test(lower)) signs.push('red_body');
  if (/(loose|shell|పొట్టు|खोल)/.test(lower)) signs.push('loose_shell');
  if (/(surface|float|పైకి|ఈదు|सतह|तैर)/.test(lower)) signs.push('surface_swimming');
  if (/(empty\s*gut|ఖాళీ\s*పేగు|खाली\s*आँत|खाली\s*आंत)/.test(lower)) signs.push('empty_gut');
  if (/(black\s*gill|నల్ల\s*మొప్ప|काले\s*गल)/.test(lower)) signs.push('black_gills');

  let mortality: MortalityLevel | undefined;
  if (/(many|lot|heavy|చాలా|ఎక్కువ|చనిపోయాయి|बहुत|ज़्यादा|ज्यादा)/.test(lower)) mortality = 'many';
  else if (/(few|some|కొన్ని|తక్కువ\s*మరణాలు|कुछ)/.test(lower)) mortality = 'few';
  else if (/(no\s*dead|none|లేవు|कोई\s*नहीं|नहीं\s*मर)/.test(lower)) mortality = 'none';

  let feeding: FeedingLevel | undefined;
  if (/(much\s*less|not\s*eating|stopped|మేత\s*తినడం\s*లేదు|చాలా\s*తక్కువ|बहुत\s*कम|नहीं\s*खा)/.test(lower)) {
    feeding = 'much_less';
  } else if (/(less|drop|reduced|కొంచెం\s*తక్కువ|తగ్గింది|थोड़ा\s*कम|कम\s*हुआ)/.test(lower)) {
    feeding = 'slightly_less';
  } else if (/(normal|good\s*feed|సాధారణం|सामान्य)/.test(lower)) {
    feeding = 'normal';
  }

  let route: string | undefined;
  if (/(pond|status|water|\bph\b|temp|చెరువు|స్థితి|నీరు|तालाब|स्थिति|पानी|तापमान)/.test(lower)) route = '/pond';
  else if (/(check|photo|camera|shrimp|పరీక్ష|ఫోటో|రొయ్య|जाँच|जांच|फ़ोटो|फोटो|झींगा|कैमरा)/.test(lower)) route = '/check';
  else if (/(alert|nearby|map|cluster|హెచ్చరిక|సమీప|चेतावनी|आस-पास|नक्शा)/.test(lower)) route = '/alerts';
  else if (/(remedy|action|step|fix|నివారణ|చర్య|उपचार|इलाज|कदम)/.test(lower)) route = '/remedies';
  else if (/(report|dead|mortality|నివేదిక|సమస్య|रिपोर्ट|समस्या|मृत्यु)/.test(lower)) route = '/report';
  else if (/(weather|climate|forecast|అంచనా|వాతావరణం|मौसम|जलवायु|पूर्वानुमान)/.test(lower)) route = '/weather';
  else if (/(market|rate|price|investment|insight|ధర|మార్కెట్|పెట్టుబడి|సమాచారం|बाज़ार|बाजार|भाव|कीमत|निवेश|जानकारी)/.test(lower)) route = '/insights';
  else if (/(farm|trend|history|గ్రాఫ్|फार्म|रुझान|ग्राफ)/.test(lower)) route = '/farm';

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
  rec.lang = speechLocale(lang);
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
