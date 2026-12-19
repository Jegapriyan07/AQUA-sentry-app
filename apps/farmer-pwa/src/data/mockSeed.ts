import { DEFAULT_FARM_CENTER, DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import type {
  Farm,
  FarmerReport,
  OutbreakCluster,
  PondReading,
  RemedyItem,
  RiskLevel,
} from '../types/domain';

// Deterministic PRNG so screenshots, tests, and maps stay consistent
export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const VILLAGES: Array<{ en: string; te: string; hi: string }> = [
  { en: 'Bhimavaram', te: 'భీమవరం', hi: 'भीमावरम' },
  { en: 'Undi', te: 'ఉండి', hi: 'उंडी' },
  { en: 'Akividu', te: 'ఆకివీడు', hi: 'आकिवीडु' },
  { en: 'Mogaltur', te: 'మొగల్తూరు', hi: 'मोगलतूर' },
  { en: 'Kalla', te: 'కళ్ళ', hi: 'कल्ला' },
  { en: 'Palakollu', te: 'పాలకొల్లు', hi: 'पालकोल्लु' },
  { en: 'Veeravasaram', te: 'వీరవాసరం', hi: 'वीरवासरम' },
  { en: 'Narasapuram', te: 'నరసాపురం', hi: 'नरसापुरम' },
  { en: 'Kaikaluru', te: 'కైకలూరు', hi: 'कैकलूरु' },
  { en: 'Mandavalli', te: 'మండవల్లి', hi: 'मंडवल्ली' },
];

const OWNER_NAMES: Array<[string, string, string]> = [
  ['Rama Rao', 'రామారావు', 'रामा राव'],
  ['Venkatesh', 'వెంకటేష్', 'वेंकटेश'],
  ['Srinivasulu', 'శ్రీనివాసులు', 'श्रीनिवासुलु'],
  ['Nageswara Rao', 'నాగేశ్వరరావు', 'नागेश्वर राव'],
  ['Subba Raju', 'సుబ్బరాజు', 'सुब्बा राजू'],
  ['Lakshmi Narayana', 'లక్ష్మీనారాయణ', 'लक्ष्मी नारायण'],
  ['Satyanarayana', 'సత్యనారాయణ', 'सत्यनारायण'],
  ['Prasad', 'ప్రసాద్', 'प्रसाद'],
  ['Padmavathi', 'పద్మావతి', 'पद्मावती'],
  ['Koteswara Rao', 'కోటేశ్వరరావు', 'कोटेश्वर राव'],
];

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const c =
    2 *
    Math.asin(
      Math.sqrt(
        sinDLat * sinDLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng
      )
    );
  return R * c;
}

export function generateSeededFarms(): Farm[] {
  const rand = mulberry32(20261219);
  const farms: Farm[] = [];

  // Farm 01: primary farmer pond at center
  farms.push({
    id: DEFAULT_FARM_ID,
    name: 'Sri Sai Aqua Pond',
    nameTe: 'శ్రీ సాయి ఆక్వా చెరువు',
    nameHi: 'श्री साई एक्वा तालाब',
    ownerName: 'Rama Rao',
    ownerNameTe: 'రామారావు',
    ownerNameHi: 'रामा राव',
    village: 'Bhimavaram',
    villageTe: 'భీమవరం',
    villageHi: 'भीमावरम',
    location: { ...DEFAULT_FARM_CENTER },
    pondCount: 4,
    riskLevel: 'healthy',
    reportingRate: 0.95,
    signalStrength: 0.15,
    lastReportAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  });

  // 20 farms inside 10 km matching the reference counts: 3 High Risk, 5 Under Watch, 12 No Risk
  const innerRiskSlots: RiskLevel[] = [
    ...Array<RiskLevel>(3).fill('high'),
    ...Array<RiskLevel>(5).fill('watch'),
    ...Array<RiskLevel>(12).fill('healthy'),
  ];

  // Put the 3 high-risk farms in a tight NE cluster (~2.8–4.5 km away) for realistic ST-DBSCAN cluster
  for (let i = 0; i < 39; i++) {
    const isInner = i < innerRiskSlots.length;
    const riskLevel: RiskLevel = isInner
      ? innerRiskSlots[i]
      : rand() < 0.15
        ? 'high'
        : rand() < 0.35
          ? 'watch'
          : 'healthy';

    let angle = rand() * Math.PI * 2;
    let distKm = isInner ? 1.8 + rand() * 7.2 : 10.8 + rand() * 14.0;
    if (isInner && riskLevel === 'high') {
      // Cluster the 3 high-risk farms within ~2.2 km of each other northeast of center
      angle = 0.65 + (rand() - 0.5) * 0.45;
      distKm = 2.6 + rand() * 2.1;
    }

    const dLat = (distKm * Math.cos(angle)) / 111.0;
    const dLng = (distKm * Math.sin(angle)) / (111.0 * Math.cos((DEFAULT_FARM_CENTER.lat * Math.PI) / 180));
    const [ownerEn, ownerTe, ownerHi] = OWNER_NAMES[i % OWNER_NAMES.length];
    const village = VILLAGES[i % VILLAGES.length];
    const idx = i + 2;

    farms.push({
      id: `farm-${String(idx).padStart(2, '0')}`,
      name: `${village.en} Pond #${idx}`,
      nameTe: `${village.te} చెరువు #${idx}`,
      nameHi: `${village.hi} तालाब #${idx}`,
      ownerName: ownerEn,
      ownerNameTe: ownerTe,
      ownerNameHi: ownerHi,
      village: village.en,
      villageTe: village.te,
      villageHi: village.hi,
      location: {
        lat: Number((DEFAULT_FARM_CENTER.lat + dLat).toFixed(5)),
        lng: Number((DEFAULT_FARM_CENTER.lng + dLng).toFixed(5)),
      },
      pondCount: 2 + Math.floor(rand() * 5),
      riskLevel,
      reportingRate: Number((0.68 + rand() * 0.3).toFixed(2)),
      signalStrength:
        riskLevel === 'high'
          ? Number((0.76 + rand() * 0.22).toFixed(2))
          : riskLevel === 'watch'
            ? Number((0.42 + rand() * 0.26).toFixed(2))
            : Number((0.05 + rand() * 0.2).toFixed(2)),
      lastReportAt: new Date(Date.now() - Math.floor(rand() * 42 + 1) * 3600 * 1000).toISOString(),
    });
  }

  return farms;
}

export function generate14DayHistory(
  farmId = DEFAULT_FARM_ID,
  pondId = DEFAULT_POND_ID
): PondReading[] {
  const rand = mulberry32(9911);
  const readings: PondReading[] = [];
  const totalHours = 14 * 24;
  const now = Date.now();

  for (let h = totalHours; h >= 0; h -= 2) {
    const t = new Date(now - h * 3600 * 1000);
    const hourOfDay = t.getHours();
    const diurnal = Math.sin(((hourOfDay - 6) / 24) * Math.PI * 2);

    const temperature = Number((28.5 + diurnal * 1.1 + (rand() - 0.5) * 0.35).toFixed(1));
    const ph = Number((7.8 + diurnal * 0.16 + (rand() - 0.5) * 0.08).toFixed(2));
    const tds = Math.round(1240 + (rand() - 0.5) * 65);
    const salinity = Number((18.5 + (rand() - 0.5) * 0.6).toFixed(1));

    readings.push({
      id: `rd-${h}`,
      farmId,
      pondId,
      timestamp: t.toISOString(),
      temperature,
      ph,
      tds,
      salinity,
      turbidity: Number((26 + (rand() - 0.5) * 5).toFixed(1)),
      dissolvedOxygen: Number((5.6 + diurnal * 0.5 + (rand() - 0.5) * 0.25).toFixed(2)),
      simulated: true,
    });
  }
  // Ensure the most recent seeded reading matches reference screen 2 exact baseline values
  const last = readings[readings.length - 1];
  if (last) {
    last.temperature = 28.5;
    last.ph = 7.8;
    last.tds = 1240;
    last.salinity = 18.5;
  }
  return readings;
}

export function generateSeededReports(farms: Farm[]): FarmerReport[] {
  const highFarms = farms.filter((f) => f.riskLevel === 'high').slice(0, 4);
  const watchFarms = farms.filter((f) => f.riskLevel === 'watch').slice(0, 3);
  const now = Date.now();

  const reports: FarmerReport[] = [
    {
      id: 'rep-101',
      farmId: DEFAULT_FARM_ID,
      pondId: DEFAULT_POND_ID,
      timestamp: new Date(now - 5 * 3600 * 1000).toISOString(),
      mortality: 'none',
      mortalityCount: 0,
      feeding: 'normal',
      signs: [],
      voiceTranscript: 'Morning feed tray checked, shrimp active and gut full.',
      location: DEFAULT_FARM_CENTER,
      syncStatus: 'synced',
      language: 'en',
    },
    {
      id: 'rep-102',
      farmId: DEFAULT_FARM_ID,
      pondId: 'pond-B2',
      timestamp: new Date(now - 3 * 3600 * 1000).toISOString(),
      mortality: 'few',
      mortalityCount: 8,
      feeding: 'slightly_less',
      signs: ['loose_shell'],
      voiceTranscript: 'Water looks warm and cloudy, feed tray left over a little.',
      location: { lat: DEFAULT_FARM_CENTER.lat + 0.0012, lng: DEFAULT_FARM_CENTER.lng + 0.0016 },
      syncStatus: 'synced',
      language: 'en',
    },
    {
      id: 'rep-103',
      farmId: DEFAULT_FARM_ID,
      pondId: 'pond-B2',
      timestamp: new Date(now - 20 * 3600 * 1000).toISOString(),
      mortality: 'none',
      mortalityCount: 0,
      feeding: 'normal',
      signs: [],
      location: { lat: DEFAULT_FARM_CENTER.lat + 0.0012, lng: DEFAULT_FARM_CENTER.lng + 0.0016 },
      syncStatus: 'synced',
      language: 'en',
    },
    {
      id: 'rep-104',
      farmId: DEFAULT_FARM_ID,
      pondId: 'pond-C3',
      timestamp: new Date(now - 1 * 3600 * 1000).toISOString(),
      mortality: 'many',
      mortalityCount: 42,
      feeding: 'much_less',
      signs: ['white_spots', 'surface_swimming'],
      voiceTranscript: 'Shrimp gathering at the pond edge with white spots, almost no feeding.',
      location: { lat: DEFAULT_FARM_CENTER.lat - 0.0014, lng: DEFAULT_FARM_CENTER.lng - 0.0011 },
      syncStatus: 'synced',
      language: 'en',
    },
    {
      id: 'rep-105',
      farmId: DEFAULT_FARM_ID,
      pondId: 'pond-C3',
      timestamp: new Date(now - 9 * 3600 * 1000).toISOString(),
      mortality: 'few',
      mortalityCount: 15,
      feeding: 'slightly_less',
      signs: ['loose_shell'],
      location: { lat: DEFAULT_FARM_CENTER.lat - 0.0014, lng: DEFAULT_FARM_CENTER.lng - 0.0011 },
      syncStatus: 'synced',
      language: 'en',
    },
  ];

  highFarms.forEach((f, idx) => {
    reports.push({
      id: `rep-h-${idx}`,
      farmId: f.id,
      pondId: 'pond-1',
      timestamp: new Date(now - (idx + 2) * 3600 * 1000).toISOString(),
      mortality: 'many',
      mortalityCount: 35 + idx * 12,
      feeding: 'much_less',
      signs: ['white_spots', 'surface_swimming'],
      voiceTranscript: 'చెరువు అంచుల్లో తెల్ల మచ్చలతో రొయ్యలు కనిపిస్తున్నాయి, మేత తగ్గింది.',
      location: f.location,
      syncStatus: 'synced',
      language: 'te',
    });
  });

  watchFarms.forEach((f, idx) => {
    reports.push({
      id: `rep-w-${idx}`,
      farmId: f.id,
      pondId: 'pond-1',
      timestamp: new Date(now - (idx + 7) * 3600 * 1000).toISOString(),
      mortality: 'few',
      mortalityCount: 6 + idx * 2,
      feeding: 'slightly_less',
      signs: ['loose_shell'],
      location: f.location,
      syncStatus: 'synced',
      language: 'te',
    });
  });

  return reports;
}

export function generateSeededClusters(farms: Farm[]): OutbreakCluster[] {
  const highInner = farms.filter(
    (f) => f.riskLevel === 'high' && haversineKm(DEFAULT_FARM_CENTER, f.location) <= 10
  );
  const centerLat =
    highInner.reduce((s, f) => s + f.location.lat, 0) / Math.max(1, highInner.length);
  const centerLng =
    highInner.reduce((s, f) => s + f.location.lng, 0) / Math.max(1, highInner.length);

  return [
    {
      id: 'CLU-AP-2026-01',
      windowStart: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
      windowEnd: new Date().toISOString(),
      center: { lat: centerLat || 16.565, lng: centerLng || 81.54 },
      radiusKm: 3.4,
      severity: 'high',
      contributingFarmIds: highInner.map((f) => f.id),
      signals: {
        mortalityUpFarms: 4,
        feedingDropFarms: 5,
        phDriftFarms: 3,
        tempAnomalyFarms: 2,
      },
      recommendedActionEn:
        'Deploy rapid PCR field team to Bhimavaram NE sector, enforce zero water exchange advisory for 48h, and alert farms within 10 km.',
      recommendedActionTe:
        'భీమవరం ఈశాన్య ప్రాంతానికి PCR పరీక్ష బృందాన్ని పంపండి, 48 గంటల పాటు నీటి మార్పిడి నిలిపివేత సూచన జారీ చేయండి.',
      recommendedActionHi:
        'भीमावरम के उत्तर-पूर्वी क्षेत्र में तेज़ PCR जाँच दल भेजें, 48 घंटे तक पानी बदलना बंद रखने की सलाह दें और 10 किमी के भीतर के फार्मों को सतर्क करें।',
      confidence: 'high',
    },
  ];
}

export const DEFAULT_REMEDIES: RemedyItem[] = [
  {
    id: 'rem-water',
    titleEn: 'Improve water quality',
    titleTe: 'నీటి నాణ్యతను మెరుగుపరచండి',
    subtitleEn: 'Check pH & apply dolomite / probiotic',
    subtitleTe: 'pH పరీక్షించి డోలమైట్ / ప్రోబయోటిక్ వేయండి',
    titleHi: 'पानी की गुणवत्ता सुधारें',
    subtitleHi: 'pH जाँचें और डोलोमाइट / प्रोबायोटिक डालें',
    imageKind: 'water',
    done: false,
  },
  {
    id: 'rem-feed',
    titleEn: 'Adjust feed (reduce)',
    titleTe: 'మేతను తగ్గించండి',
    subtitleEn: 'Cut ration by 30–50% until gut check improves',
    subtitleTe: 'పరిస్థితి మెరుగుపడే వరకు మేత 30–50% తగ్గించండి',
    titleHi: 'चारा कम करें',
    subtitleHi: 'सुधार होने तक चारे की मात्रा 30–50% घटाएँ',
    imageKind: 'feed',
    done: false,
  },
  {
    id: 'rem-aeration',
    titleEn: 'Increase aeration',
    titleTe: 'ఏరేషన్ పెంచండి',
    subtitleEn: 'Run paddle-wheel aerators continuously at night',
    subtitleTe: 'రాత్రిపూట ప్యాడిల్ వీల్ ఏరేటర్లు నిరంతరం నడపండి',
    titleHi: 'एयरेशन बढ़ाएँ',
    subtitleHi: 'रात में पैडल-व्हील एयरेटर लगातार चलाएँ',
    imageKind: 'aeration',
    done: false,
  },
  {
    id: 'rem-biosecurity',
    titleEn: 'Follow biosecurity',
    titleTe: 'బయోసెక్యూరిటీ పాటించండి',
    subtitleEn: 'Disinfect nets, stop bird entry & pond water sharing',
    subtitleTe: 'వలలను శుభ్రపరచండి, పక్క చెరువు నీరు కలపకండి',
    titleHi: 'जैव-सुरक्षा का पालन करें',
    subtitleHi: 'जाल कीटाणुरहित करें, पक्षियों को रोकें और पड़ोसी तालाब का पानी न मिलाएँ',
    imageKind: 'biosecurity',
    done: false,
  },
];
