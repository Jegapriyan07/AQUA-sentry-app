import React, { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { Circle, CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { DEFAULT_FARM_ID } from '../config/constants';
import { loc } from '../i18n/localize';
import type { Translations } from '../i18n/translations';
import type { Farm, FarmerReport, GeoPoint, Language, OutbreakCluster } from '../types/domain';

interface FarmMapProps {
  language: Language;
  labels: Translations['farmView'];
  home: GeoPoint;
  farms: Farm[];
  reports: FarmerReport[];
  highlightReportId?: string;
  flaggedClusters: OutbreakCluster[];
}

const PIN_HTML = (color: string, size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="#ffffff" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="3" fill="#ffffff"/></svg>`;

const homeIcon = L.divIcon({
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  html: PIN_HTML('#0b5d5b', 30),
});

function clusterBounds(c: OutbreakCluster): [number, number][] {
  const dLat = c.radiusKm / 111.32;
  const dLng = c.radiusKm / (111.32 * Math.cos((c.center.lat * Math.PI) / 180));
  return [
    [c.center.lat - dLat, c.center.lng - dLng],
    [c.center.lat + dLat, c.center.lng + dLng],
  ];
}

const FitView: React.FC<{ points: [number, number][]; fitKey: string }> = ({ points, fitKey }) => {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }
    map.flyToBounds(L.latLngBounds(points), { padding: [24, 24], maxZoom: 14, duration: 0.9 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  return null;
};

export const FarmMap: React.FC<FarmMapProps> = ({
  language,
  labels,
  home,
  farms,
  reports,
  highlightReportId,
  flaggedClusters,
}) => {
  const flaggedFarmIds = useMemo(
    () => new Set(flaggedClusters.flatMap((c) => c.contributingFarmIds)),
    [flaggedClusters]
  );

  const points = useMemo(() => {
    const pts: [number, number][] = [[home.lat, home.lng]];
    reports.forEach((r) => pts.push([r.location.lat, r.location.lng]));
    flaggedClusters.forEach((c) => pts.push(...clusterBounds(c)));
    return pts;
  }, [home, reports, flaggedClusters]);

  const fitKey = `${reports.length}:${flaggedClusters.map((c) => c.id).join(',')}`;

  return (
    <MapContainer
      center={[home.lat, home.lng]}
      zoom={12}
      zoomControl={false}
      attributionControl={false}
      className="w-full h-full"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitView points={points} fitKey={fitKey} />

      {flaggedClusters.map((c) => (
        <Circle
          key={c.id}
          center={[c.center.lat, c.center.lng]}
          radius={c.radiusKm * 1000}
          pathOptions={{
            color: '#d9383a',
            weight: 2,
            dashArray: '6 4',
            fillColor: '#d9383a',
            fillOpacity: 0.2,
          }}
        >
          <Popup>
            <div className="text-xs font-bold">
              {labels.flaggedCluster} {c.id}
              <div className="font-medium mt-0.5">
                {c.contributingFarmIds.length} {labels.farmsAffected}
              </div>
            </div>
          </Popup>
        </Circle>
      ))}

      {farms
        .filter((f) => f.id !== DEFAULT_FARM_ID)
        .map((f) => {
          const flagged = flaggedFarmIds.has(f.id);
          return (
            <CircleMarker
              key={f.id}
              center={[f.location.lat, f.location.lng]}
              radius={flagged ? 7 : 4}
              pathOptions={{
                color: '#ffffff',
                weight: 1.5,
                fillColor: flagged ? '#d9383a' : '#7aa7ae',
                fillOpacity: flagged ? 1 : 0.7,
              }}
            >
              <Popup>
                <div className="text-xs font-bold">{loc(language, f.name, f.nameTe, f.nameHi)}</div>
              </Popup>
            </CircleMarker>
          );
        })}

      {reports.map((r) => (
        <CircleMarker
          key={r.id}
          center={[r.location.lat, r.location.lng]}
          radius={r.id === highlightReportId ? 11 : 7}
          pathOptions={{
            color: r.id === highlightReportId ? '#038d93' : '#ffffff',
            weight: r.id === highlightReportId ? 3 : 2,
            fillColor:
              r.mortality === 'many' ? '#d9383a' : r.mortality === 'few' ? '#e59a1b' : '#22a45d',
            fillOpacity: 0.95,
          }}
        >
          <Popup>
            <div className="text-xs font-bold">
              {labels.reportHere}
              <div className="font-medium mt-0.5">
                {r.location.lat.toFixed(4)}, {r.location.lng.toFixed(4)}
              </div>
            </div>
          </Popup>
        </CircleMarker>
      ))}

      <Marker position={[home.lat, home.lng]} icon={homeIcon}>
        <Popup>{labels.yourFarm}</Popup>
      </Marker>
    </MapContainer>
  );
};
