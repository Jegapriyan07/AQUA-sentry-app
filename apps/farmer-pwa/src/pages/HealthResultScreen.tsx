import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  Image as ImageIcon,
  Leaf,
  MapPin,
  Thermometer,
} from 'lucide-react';
import { ListenPill, ScreenHeader } from '../components/ScreenHeader';
import { CLUSTER_RADIUS_KM, DEFAULT_FARM_ID, DEFAULT_POND_ID } from '../config/constants';
import { loc } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';

export const HealthResultScreen: React.FC = () => {
  const navigate = useNavigate();
  const { language, lastAssessment, setLastAssessment, latestReading } = useAppStore();
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (lastAssessment) return;
    let active = true;
    async function computeDefault() {
      const repos = getRepositories();
      const reading =
        latestReading ?? (await repos.ponds.getLatestReading(DEFAULT_FARM_ID, DEFAULT_POND_ID));
      const nearby = await repos.alerts.getNearbySummary(DEFAULT_FARM_ID, CLUSTER_RADIUS_KM);
      const res = await repos.classifier.assess({
        reading: { ...reading, ph: 7.1 }, // Show realistic risk analysis when navigated directly
        signs: ['white_spots'],
        nearbyHighRiskCount: nearby.highRiskCount,
      });
      if (active) setLastAssessment(res);
    }
    void computeDefault();
    return () => {
      active = false;
    };
  }, [lastAssessment, latestReading, setLastAssessment]);

  const assessment = lastAssessment ?? {
    possibleDisease: 'White Spot Syndrome (WSSV)',
    possibleDiseaseTe: 'వైట్ స్పాట్ సిండ్రోమ్ (WSSV)',
    possibleDiseaseHi: 'व्हाइट स्पॉट सिंड्रोम (WSSV)',
    code: 'WSSV',
    riskLevel: 'high',
    score: 78,
    reasons: [
      {
        icon: 'water' as const,
        textEn: 'Sudden change in water quality',
        textTe: 'నీటి నాణ్యతలో ఆకస్మిక మార్పు',
        textHi: 'पानी की गुणवत्ता में अचानक बदलाव',
      },
      {
        icon: 'shrimp' as const,
        textEn: 'Signs in shrimp image (match with WSSV)',
        textTe: 'రొయ్య ఫోటోలో లక్షణాలు (WSSV తో సరిపోలుతున్నాయి)',
        textHi: 'झींगे की फ़ोटो में लक्षण (WSSV से मेल खाते हैं)',
      },
    ],
    modelSource: 'rule_fusion' as const,
  };

  const diseaseName = loc(
    language,
    assessment.possibleDisease,
    assessment.possibleDiseaseTe,
    assessment.possibleDiseaseHi
  );
  const reasonText = (r: { textEn: string; textTe: string; textHi?: string }) =>
    loc(language, r.textEn, r.textTe, r.textHi);
  const riskChip =
    assessment.riskLevel === 'high'
      ? { label: t.healthResult.riskHigh, cls: 'bg-risk-bg text-risk-text' }
      : assessment.riskLevel === 'watch'
        ? { label: t.healthResult.riskWatch, cls: 'bg-watch-bg text-watch-text' }
        : { label: t.healthResult.riskHealthy, cls: 'bg-healthy-bg text-healthy-text' };

  const bannerText =
    assessment.riskLevel === 'high'
      ? t.healthResult.bannerHigh
      : assessment.riskLevel === 'watch'
        ? t.healthResult.bannerWatch
        : t.healthResult.bannerHealthy;

  const listenScript = `${bannerText}. ${t.healthResult.possiblePrefix} ${diseaseName}. ${t.healthResult.riskLevelLabel} ${riskChip.label}. ${assessment.reasons.map(reasonText).join('. ')}. ${t.common.confirmExpert}`;

  return (
    <div className="flex-1 flex flex-col justify-between bg-paper pb-5">
      <div>
        <ScreenHeader
          title={t.healthResult.title}
          rightAction="speaker"
          listenText={listenScript}
          backTo="/check"
        />

        <div className="px-4 space-y-3.5">
          {/* Amber Risk Banner */}
          <div
            className={`${
              assessment.riskLevel === 'healthy' ? 'bg-healthy-bg' : 'bg-watch-bg'
            } rounded-[20px] px-4 py-3.5 flex items-center gap-3`}
          >
            {assessment.riskLevel === 'healthy' ? (
              <CheckCircle2 className="w-8 h-8 text-healthy-accent shrink-0" />
            ) : (
              <AlertTriangle className="w-8 h-8 text-watch-accent shrink-0" />
            )}
            <div className="text-[18px] font-extrabold text-ink leading-tight">{bannerText}</div>
          </div>

          {/* Possible Disease Card */}
          <div className="bg-white rounded-[22px] p-3.5 shadow-card border border-teal-deep/5 flex items-center gap-3.5">
            <div className="w-20 h-20 rounded-2xl bg-aqua-mist overflow-hidden shrink-0 border border-teal-deep/10 flex items-center justify-center">
              {assessment.imageThumbnail ? (
                <img
                  src={assessment.imageThumbnail}
                  alt="Shrimp scan"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="w-8 h-8 text-teal-action" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[15.5px] font-extrabold text-ink leading-snug">
                {t.healthResult.possiblePrefix} {diseaseName}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[13px] font-semibold text-ink-muted">
                  {t.healthResult.riskLevelLabel}
                </span>
                <span className={`px-3 py-0.5 rounded-full text-xs font-extrabold ${riskChip.cls}`}>
                  {riskChip.label}
                </span>
              </div>
            </div>
          </div>

          {/* Why? Explanation List */}
          <div className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 space-y-2.5">
            <div className="text-[15px] font-extrabold text-ink">{t.healthResult.whyTitle}</div>
            {assessment.reasons.map((r, i) => (
              <div key={i} className="flex items-start gap-2.5 text-[13.5px] font-medium text-ink">
                <span className="w-7 h-7 rounded-xl bg-aqua-tint text-teal-deep flex items-center justify-center shrink-0">
                  {r.icon === 'water' ? (
                    <Thermometer className="w-4 h-4" />
                  ) : r.icon === 'cluster' ? (
                    <MapPin className="w-4 h-4 text-risk-accent" />
                  ) : (
                    <ImageIcon className="w-4 h-4" />
                  )}
                </span>
                <span className="pt-0.5 leading-snug">
                  {reasonText(r)}
                </span>
              </div>
            ))}
          </div>

          {/* Mandatory Expert / Lab Disclaimer */}
          <div className="bg-watch-bg/85 rounded-[18px] px-3.5 py-3 flex items-center gap-2.5 border border-watch-accent/25">
            <AlertCircle className="w-6 h-6 text-watch-accent shrink-0" />
            <p className="text-[13px] font-semibold text-watch-text leading-snug">
              {t.common.confirmExpert}
            </p>
          </div>

          {/* Quick next step links */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/remedies')}
              className="min-h-[48px] rounded-2xl bg-healthy-bg text-healthy-text font-bold text-xs px-3 flex items-center justify-center gap-1.5"
            >
              <Leaf className="w-4 h-4" />
              {t.healthResult.openRemedies}
            </button>
            <button
              type="button"
              onClick={() => navigate('/report')}
              className="min-h-[48px] rounded-2xl bg-aqua-tint text-teal-deep font-bold text-xs px-3 flex items-center justify-center gap-1.5"
            >
              <ClipboardPlus className="w-4 h-4" />
              {t.healthResult.reportToOfficer}
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 pt-3">
        <ListenPill label={t.healthResult.listenToDetails} script={listenScript} />
      </div>
    </div>
  );
};
