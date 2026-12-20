import React, { useEffect, useState } from 'react';
import L from 'leaflet';
import { BookOpen, Volume2, X } from 'lucide-react';
import { Circle, MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { ScreenHeader } from '../components/ScreenHeader';
import { CLUSTER_RADIUS_KM, DEFAULT_FARM_CENTER, DEFAULT_FARM_ID } from '../config/constants';
import { loc } from '../i18n/localize';
import { TRANSLATIONS } from '../i18n/translations';
import { getRepositories } from '../repositories';
import { useAppStore } from '../store/useAppStore';
import type { NearbySummary, RiskLevel } from '../types/domain';

function createPinIcon(color: string, isCenter = false) {
  const size = isCenter ? 30 : 22;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="#ffffff" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="3" fill="#ffffff"/></svg>`,
  });
}

const PIN_COLORS: Record<RiskLevel, string> = {
  high: '#d9383a',
  watch: '#e59a1b',
  healthy: '#22a45d',
};

export const NearbyAlertsScreen: React.FC = () => {
  const { language, speak } = useAppStore();
  const t = TRANSLATIONS[language];
  const [summary, setSummary] = useState<NearbySummary | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    void getRepositories()
      .alerts.getNearbySummary(DEFAULT_FARM_ID, CLUSTER_RADIUS_KM)
      .then(setSummary);
  }, []);

  const highCount = summary?.highRiskCount ?? 3;
  const watchCount = summary?.watchCount ?? 5;
  const healthyCount = summary?.healthyCount ?? 12;

  const listenScript = `${t.nearbyAlerts.listenScriptPrefix} ${t.nearbyAlerts.highRiskFarms} ${highCount}, ${t.nearbyAlerts.underWatch} ${watchCount}, ${t.nearbyAlerts.noRisk} ${healthyCount}.`;

  return (
    <div className="flex-1 flex flex-col justify-between bg-paper pb-5">
      <div>
        <ScreenHeader
          title={t.nearbyAlerts.title}
          rightAction="bell"
          listenText={listenScript}
        />

        <div className="px-4 space-y-3.5">
          {/* Interactive Map with 10 km Red Risk Radius */}
          <div className="relative h-56 rounded-[22px] overflow-hidden shadow-card border border-teal-deep/10 bg-[#d8e8dc]">
            <MapContainer
              center={[DEFAULT_FARM_CENTER.lat, DEFAULT_FARM_CENTER.lng]}
              zoom={11}
              zoomControl={false}
              attributionControl={false}
              className="w-full h-full"
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Circle
                center={[DEFAULT_FARM_CENTER.lat, DEFAULT_FARM_CENTER.lng]}
                radius={CLUSTER_RADIUS_KM * 1000}
                pathOptions={{
                  color: '#d9383a',
                  weight: 1.5,
                  fillColor: '#d9383a',
                  fillOpacity: 0.16,
                }}
              />
              <Marker
                position={[DEFAULT_FARM_CENTER.lat, DEFAULT_FARM_CENTER.lng]}
                icon={createPinIcon('#0b5d5b', true)}
              >
                <Popup>{t.nearbyAlerts.yourPond}</Popup>
              </Marker>
              {summary?.farms.map((farm) => (
                <Marker
                  key={farm.id}
                  position={[farm.location.lat, farm.location.lng]}
                  icon={createPinIcon(PIN_COLORS[farm.riskLevel])}
                >
                  <Popup>
                    <div className="text-xs font-bold">
                      {loc(language, farm.name, farm.nameTe, farm.nameHi)}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          {/* Summary Card */}
          <div className="bg-white rounded-[22px] p-4 shadow-card border border-teal-deep/5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[16px] font-extrabold text-ink">{t.nearbyAlerts.inYourArea}</div>
              <button
                type="button"
                onClick={() => speak(listenScript)}
                aria-label={t.common.listen}
                className="w-9 h-9 rounded-full bg-aqua-mist text-teal-deep flex items-center justify-center"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2.5 text-[14.5px] font-semibold text-ink">
                <span className="w-3.5 h-3.5 rounded-full bg-risk-accent" />
                {t.nearbyAlerts.highRiskFarms}
              </div>
              <span className="text-[17px] font-extrabold text-ink">{highCount}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-t border-teal-deep/5">
              <div className="flex items-center gap-2.5 text-[14.5px] font-semibold text-ink">
                <span className="w-3.5 h-3.5 rounded-full bg-watch-accent" />
                {t.nearbyAlerts.underWatch}
              </div>
              <span className="text-[17px] font-extrabold text-ink">{watchCount}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-t border-teal-deep/5">
              <div className="flex items-center gap-2.5 text-[14.5px] font-semibold text-ink">
                <span className="w-3.5 h-3.5 rounded-full bg-healthy-accent" />
                {t.nearbyAlerts.noRisk}
              </div>
              <span className="text-[17px] font-extrabold text-ink">{healthyCount}</span>
            </div>

            {summary?.advisories && summary.advisories.length > 0 && (
              <div className="border-t border-teal-deep/5 pt-3 space-y-2">
                <h2 className="text-[14px] font-extrabold text-ink">{t.nearbyAlerts.advisoriesTitle}</h2>
                {summary.advisories.map((advisory) => (
                  <article key={advisory.id} className="rounded-xl bg-watch-bg p-3 text-[13px] text-watch-text">
                    <p lang="te" className="font-semibold">{advisory.messageTe}</p>
                    <button
                      type="button"
                      onClick={() => speak(advisory.messageTe)}
                      aria-label={t.common.listen}
                      className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white px-3 text-[12px] font-bold"
                    >
                      <Volume2 className="h-4 w-4" />
                      {t.common.listen}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* View Details Pill */}
      <div className="px-4 pt-3">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="w-full min-h-[50px] rounded-full btn-listen-pill px-5 py-3 flex items-center justify-center gap-2.5 font-semibold text-[16px]"
        >
          <BookOpen className="w-5 h-5" />
          <span>{t.common.viewDetails}</span>
        </button>
      </div>

      {/* Cluster Details Sheet */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-[380px] bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl max-h-[75vh] overflow-y-auto space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-extrabold text-ink">
                {t.nearbyAlerts.clusterDetailsTitle}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-9 h-9 rounded-full bg-aqua-mist flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {summary?.clusters.map((cluster) => (
              <div
                key={cluster.id}
                className="rounded-2xl bg-risk-bg/60 border border-risk-accent/20 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-risk-text">{cluster.id}</span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-risk-accent text-white">
                    {cluster.contributingFarmIds.length} {t.nearbyAlerts.farmsAffected}
                  </span>
                </div>
                <p className="text-xs font-medium text-ink">
                  {loc(
                    language,
                    cluster.recommendedActionEn,
                    cluster.recommendedActionTe,
                    cluster.recommendedActionHi
                  )}
                </p>
                <div className="text-[11px] font-semibold text-ink-muted">
                  {t.nearbyAlerts.signalsLabel}: ↑ mortality ({cluster.signals.mortalityUpFarms}), ↓
                  feed ({cluster.signals.feedingDropFarms}), pH drift ({cluster.signals.phDriftFarms})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
