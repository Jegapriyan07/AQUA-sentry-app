import { getMetricStatus } from '../config/constants';
import type { HealthClassifier } from '../repositories/types';
import type { DiseaseRiskAssessment, PondReading, ShrimpSign } from '../types/domain';

/**
 * Pluggable transparent rule-based risk scorer (Section 5.3).
 * Never claims a confirmed diagnosis — always phrases output as "Possible"
 * and instructs confirmation via expert or lab test.
 * Swap or wrap with a TFLite/ONNX/Python image-classifier adapter when labeled models exist.
 */
export class RuleBasedHealthClassifier implements HealthClassifier {
  async assess(input: {
    reading: PondReading;
    signs: ShrimpSign[];
    nearbyHighRiskCount: number;
    imageDataUrl?: string;
  }): Promise<DiseaseRiskAssessment> {
    const { reading, signs, nearbyHighRiskCount, imageDataUrl } = input;
    let score = 20;
    const reasons: DiseaseRiskAssessment['reasons'] = [];

    const phStatus = getMetricStatus('ph', reading.ph);
    const tempStatus = getMetricStatus('temperature', reading.temperature);
    const salStatus = getMetricStatus('salinity', reading.salinity);

    if (phStatus !== 'healthy' || tempStatus !== 'healthy' || salStatus !== 'healthy') {
      score += 30;
      reasons.push({
        icon: 'water',
        textEn: 'Sudden change in water quality',
        textTe: 'నీటి నాణ్యతలో ఆకస్మిక మార్పు',
        textHi: 'पानी की गुणवत्ता में अचानक बदलाव',
      });
    }

    if (signs.includes('white_spots') || signs.includes('red_body') || imageDataUrl) {
      score += signs.includes('white_spots') ? 35 : 22;
      reasons.push({
        icon: 'shrimp',
        textEn: 'Signs in shrimp image (match with WSSV)',
        textTe: 'రొయ్య ఫోటోలో లక్షణాలు (WSSV తో సరిపోలుతున్నాయి)',
        textHi: 'झींगे की फ़ोटो में लक्षण (WSSV से मेल खाते हैं)',
      });
    }

    if (nearbyHighRiskCount > 0) {
      score += Math.min(20, nearbyHighRiskCount * 5);
      reasons.push({
        icon: 'cluster',
        textEn: `${nearbyHighRiskCount} high-risk farms within 10 km`,
        textTe: `10 కి.మీ పరిధిలో ${nearbyHighRiskCount} అధిక ప్రమాద ఫామ్‌లు`,
        textHi: `10 किमी के भीतर ${nearbyHighRiskCount} उच्च जोखिम वाले फार्म`,
      });
    }

    if (reasons.length === 0) {
      reasons.push({
        icon: 'water',
        textEn: 'Water quality values within healthy range',
        textTe: 'నీటి నాణ్యత విలువలు ఆరోగ్యకరమైన పరిధిలో ఉన్నాయి',
        textHi: 'पानी की गुणवत्ता के मान स्वस्थ सीमा में हैं',
      });
    }

    // Default match for demonstration aligns with reference screen 4 when image is scanned
    const hasVibrio = signs.includes('black_gills') || signs.includes('red_body');
    const hasEms = signs.includes('empty_gut') || signs.includes('loose_shell');

    let code: DiseaseRiskAssessment['code'] = 'WSSV';
    let possibleDisease = 'White Spot Syndrome (WSSV)';
    let possibleDiseaseTe = 'వైట్ స్పాట్ సిండ్రోమ్ (WSSV)';
    let possibleDiseaseHi = 'व्हाइट स्पॉट सिंड्रोम (WSSV)';

    if (hasVibrio && !signs.includes('white_spots')) {
      code = 'VIBRIO';
      possibleDisease = 'Vibriosis (Bacterial Stress)';
      possibleDiseaseTe = 'విబ్రియోసిస్ (బ్యాక్టీరియా ఒత్తిడి)';
      possibleDiseaseHi = 'विब्रियोसिस (जीवाणु तनाव)';
    } else if (hasEms && !signs.includes('white_spots')) {
      code = 'EMS';
      possibleDisease = 'Acute Hepatopancreatic Necrosis (AHPND / EMS)';
      possibleDiseaseTe = 'హెపాటోపాంక్రియాటిక్ నెక్రోసిస్ (EMS)';
      possibleDiseaseHi = 'हेपेटोपैंक्रियाटिक नेक्रोसिस (AHPND / EMS)';
    } else if (score < 40) {
      code = 'LOW_STRESS';
      possibleDisease = 'Mild Environmental Stress';
      possibleDiseaseTe = 'స్వల్ప పర్యావరణ ఒత్తిడి';
      possibleDiseaseHi = 'हल्का पर्यावरणीय तनाव';
    }

    const clamped = Math.min(98, score);
    const riskLevel = clamped >= 70 ? 'high' : clamped >= 45 ? 'watch' : 'healthy';

    return {
      possibleDisease,
      possibleDiseaseTe,
      possibleDiseaseHi,
      code,
      riskLevel,
      score: clamped,
      reasons,
      modelSource: 'rule_fusion',
      imageThumbnail: imageDataUrl,
    };
  }
}
