import type { Language } from '../types/domain';

export interface SimNotification {
  tone: 'risk' | 'watch';
  title: string;
  body: string;
}

export interface SimStep {
  id: string;
  /** Operator-facing label shown on the simulation chip. */
  label: string;
  route: string;
  durationMs: number;
  notification?: Record<Language, SimNotification>;
}

export const SIM_STEPS: SimStep[] = [
  {
    id: 'pond-alert',
    label: 'Current pond in alert',
    route: '/pond',
    durationMs: 6000,
  },
  {
    id: 'cluster-alert',
    label: 'Notification: pond is in a dangerous cluster',
    route: '/alerts',
    durationMs: 7000,
    notification: {
      en: {
        tone: 'risk',
        title: 'Dangerous cluster nearby',
        body: 'Your pond is inside a disease cluster. 4 farms within 10 km reported sick shrimp.',
      },
      te: {
        tone: 'risk',
        title: 'సమీపంలో ప్రమాదకర క్లస్టర్',
        body: 'మీ చెరువు వ్యాధి క్లస్టర్‌లో ఉంది. 10 కి.మీ లోపల 4 పొలాల్లో రొయ్యలు అనారోగ్యంగా ఉన్నాయి.',
      },
      hi: {
        tone: 'risk',
        title: 'पास में खतरनाक क्लस्टर',
        body: 'आपका तालाब रोग क्लस्टर के अंदर है। 10 किमी में 4 खेतों में झींगा बीमार हैं।',
      },
    },
  },
  {
    id: 'underperforming',
    label: 'Notification: pond is underperforming',
    route: '/pond',
    durationMs: 7000,
    notification: {
      en: {
        tone: 'watch',
        title: 'Pond is underperforming',
        body: 'Oxygen is low and feed intake has dropped. Growth will slow if this continues.',
      },
      te: {
        tone: 'watch',
        title: 'చెరువు పనితీరు తగ్గింది',
        body: 'ఆక్సిజన్ తక్కువగా ఉంది, మేత తీసుకోవడం తగ్గింది. ఇలాగే ఉంటే ఎదుగుదల తగ్గుతుంది.',
      },
      hi: {
        tone: 'watch',
        title: 'तालाब का प्रदर्शन कम है',
        body: 'ऑक्सीजन कम है और चारा कम खाया जा रहा है। ऐसा रहा तो वृद्धि धीमी होगी।',
      },
    },
  },
  {
    id: 'health-check',
    label: 'AI health check result',
    route: '/result',
    durationMs: 6000,
  },
  {
    id: 'remedies',
    label: 'Recommended actions',
    route: '/remedies',
    durationMs: 6000,
  },
];
