import React, { useEffect, useMemo, useState } from 'react';
import { Cloud, CloudLightning, CloudRain, CloudSun, MapPin, RefreshCw, Sun } from 'lucide-react';
import { ScreenHeader } from '../components/ScreenHeader';
import { DEFAULT_FARM_CENTER } from '../config/constants';
import { TRANSLATIONS } from '../i18n/translations';
import {
  applyWeatherTheme,
  fetchLocalWeather,
  getWeatherLocation,
  getWeatherCondition,
  getWeatherTheme,
  saveWeatherLocation,
  type LocalWeather,
  type WeatherLocation,
} from '../services/weather';
import { useAppStore } from '../store/useAppStore';

function WeatherIcon({ code }: { code: number }) {
  const condition = getWeatherCondition(code);
  if (condition === 'clear') return <Sun className="h-9 w-9 text-amber-500" aria-hidden="true" />;
  if (condition === 'mostlyClear' || condition === 'partlyCloudy') return <CloudSun className="h-9 w-9 text-teal-action" aria-hidden="true" />;
  if (condition === 'storm') return <CloudLightning className="h-9 w-9 text-watch-accent" aria-hidden="true" />;
  if (condition === 'rain' || condition === 'drizzle' || condition === 'showers') return <CloudRain className="h-9 w-9 text-teal-action" aria-hidden="true" />;
  return <Cloud className="h-9 w-9 text-ink-muted" aria-hidden="true" />;
}

export const WeatherScreen: React.FC = () => {
  const language = useAppStore((state) => state.language);
  const t = TRANSLATIONS[language].weather;
  const locale = language === 'hi' ? 'hi-IN' : language === 'te' ? 'te-IN' : 'en-IN';
  const [location, setLocation] = useState<WeatherLocation>(() => getWeatherLocation());
  const [customLocation, setCustomLocation] = useState(() => {
    const saved = getWeatherLocation();
    return saved.latitude !== DEFAULT_FARM_CENTER.lat || saved.longitude !== DEFAULT_FARM_CENTER.lng;
  });
  const [weather, setWeather] = useState<LocalWeather | null>(null);
  const [loading, setLoading] = useState(false);
  const [weatherError, setWeatherError] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setWeatherError(false);
    void fetchLocalWeather(location, refreshVersion > 0)
      .then((result) => {
        if (!active) return;
        setWeather(result);
        applyWeatherTheme(result);
      })
      .catch(() => {
        if (active) setWeatherError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [location, refreshVersion]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const next = { latitude: coords.latitude, longitude: coords.longitude };
        saveWeatherLocation(next);
        setCustomLocation(true);
        setLocationError(false);
        setLocation(next);
      },
      () => setLocationError(true),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const conditionText = weather ? t.conditions[getWeatherCondition(weather.current.weather_code)] : '';
  const advice = useMemo(() => {
    if (!weather) return t.clearAdvice;
    const theme = getWeatherTheme(weather);
    if (theme === 'storm') return t.stormAdvice;
    if (theme === 'rainy' || weather.daily.precipitation_sum.some((amount) => amount >= 10)) return t.rainAdvice;
    if (Math.max(...weather.daily.temperature_2m_max) >= 35) return t.hotAdvice;
    return t.clearAdvice;
  }, [t.clearAdvice, t.hotAdvice, t.rainAdvice, t.stormAdvice, weather]);

  const listenText = weather
    ? `${t.title}. ${t.current}. ${conditionText}. ${Math.round(weather.current.temperature_2m)} degrees. ${t.humidity}: ${weather.current.relative_humidity_2m}%. ${advice}`
    : `${t.title}. ${loading ? t.loading : t.unavailable}`;

  return (
    <div className="weather-responsive-bg flex-1 pb-6">
      <ScreenHeader title={t.title} listenText={listenText} />
      <div className="space-y-4 px-4">
        <section className="rounded-[22px] border border-teal-deep/10 bg-white/95 p-4 shadow-card" aria-labelledby="weather-location">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p id="weather-location" className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{customLocation ? `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}` : t.locationDefault}</span>
              </p>
              {weather && (
                <>
                  <h2 className="mt-2 text-[18px] font-extrabold text-ink">{t.current}</h2>
                  <p className="mt-1 text-[14px] font-semibold text-ink-muted">{conditionText}</p>
                </>
              )}
            </div>
            {weather && <WeatherIcon code={weather.current.weather_code} />}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={requestLocation} className="min-h-[40px] rounded-full bg-aqua-mist px-3 text-[12px] font-bold text-teal-deep">
              {t.useLocation}
            </button>
            <button type="button" onClick={() => setRefreshVersion((version) => version + 1)} className="min-h-[40px] rounded-full border border-teal-deep/20 px-3 text-[12px] font-bold text-teal-deep">
              <RefreshCw className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />{t.refresh}
            </button>
          </div>
          {locationError && <p role="status" className="mt-2 text-[12px] font-semibold text-watch-text">{t.permissionError}</p>}
          {loading && <p role="status" className="mt-3 text-[13px] text-ink-muted">{t.loading}</p>}
          {weatherError && <p role="alert" className="mt-3 text-[13px] font-semibold text-risk-text">{t.unavailable}</p>}
          {weather && (
            <div className="mt-4 flex items-end justify-between gap-3 border-t border-teal-deep/10 pt-3">
              <p className="text-[36px] font-extrabold leading-none text-ink">{Math.round(weather.current.temperature_2m)}°C</p>
              <div className="text-right text-[12px] font-semibold text-ink-muted">
                <p>{t.humidity}: {weather.current.relative_humidity_2m}%</p>
                <p>{t.rainfall}: {weather.current.precipitation} mm</p>
              </div>
            </div>
          )}
        </section>

        {weather && (
          <>
            <section className="rounded-[22px] border border-teal-deep/10 bg-white/95 p-4 shadow-card" aria-labelledby="forecast-heading">
              <h2 id="forecast-heading" className="text-[16px] font-extrabold text-ink">{t.forecast}</h2>
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {weather.daily.time.map((day, index) => (
                  <div key={day} className="rounded-xl bg-paper p-2 text-center">
                    <p className="text-[10px] font-bold text-ink-muted">
                      {index === 0 ? t.today : new Date(`${day}T12:00:00`).toLocaleDateString(locale, { weekday: 'short' })}
                    </p>
                    <p className="mt-2 flex justify-center"><WeatherIcon code={weather.daily.weather_code[index]} /></p>
                    <p className="mt-1 text-[12px] font-extrabold text-ink">{Math.round(weather.daily.temperature_2m_max[index])}°</p>
                    <p className="text-[10px] text-ink-muted">{Math.round(weather.daily.temperature_2m_min[index])}°</p>
                    <p className="mt-1 text-[9px] font-semibold text-teal-deep">{Math.round(weather.daily.precipitation_probability_max[index] ?? 0)}%</p>
                    <p className="text-[9px] text-ink-muted">{Math.round(weather.daily.precipitation_sum[index])}mm</p>
                  </div>
                ))}
              </div>
            </section>

            <section className={`rounded-[22px] border p-4 shadow-card ${getWeatherTheme(weather) === 'storm' || getWeatherTheme(weather) === 'rainy' ? 'border-watch-accent/20 bg-watch-bg/80' : 'border-teal-deep/10 bg-white/95'}`} aria-labelledby="climate-heading">
              <h2 id="climate-heading" className="text-[15px] font-extrabold text-ink">{t.climate}</h2>
              <p className="mt-2 text-[13px] font-semibold leading-relaxed text-ink">{advice}</p>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
