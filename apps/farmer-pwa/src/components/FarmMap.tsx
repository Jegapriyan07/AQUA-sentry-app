import React, { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import type { Translations } from '../i18n/translations';
import type { GeoPoint } from '../types/domain';

interface FarmMapProps {
  labels: Translations['farmView'];
  home: GeoPoint;
}

const PIN_HTML =
  '<svg width="30" height="30" viewBox="0 0 24 24" fill="#0b5d5b" stroke="#ffffff" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="3" fill="#ffffff"/></svg>';

const homeIcon = L.divIcon({
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  html: PIN_HTML,
});

const CenterOnFarm: React.FC<{ home: GeoPoint }> = ({ home }) => {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    map.setView([home.lat, home.lng], 14);
  }, [home.lat, home.lng, map]);

  return null;
};

export const FarmMap: React.FC<FarmMapProps> = ({ labels, home }) => (
  <MapContainer
    center={[home.lat, home.lng]}
    zoom={14}
    zoomControl={false}
    attributionControl={false}
    className="w-full h-full"
  >
    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <CenterOnFarm home={home} />
    <Marker position={[home.lat, home.lng]} icon={homeIcon}>
      <Popup>{labels.yourFarm}</Popup>
    </Marker>
  </MapContainer>
);
