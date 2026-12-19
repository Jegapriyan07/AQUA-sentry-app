import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CloudSun, Droplets } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  applyWeatherTheme,
  fetchLocalWeather,
  getWeatherLocation,
  getWeatherCondition,
  type LocalWeather,
} from '../services/weather';
import { useAppStore } from '../store/useAppStore';

export const HomeWeatherCard: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppStore((state) => state.language);
  const t = TRANSLATIONS[language].weather;
  const [weather, setWeather] = useState<LocalWeather | null>(null);
  const [weatherError, setWeatherError] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchLocalWeather(getWeatherLocation())
      .then((result) => {
        if (!active) return;
        setWeather(result);
        setWeatherError(false);
        applyWeatherTheme(result);
      })
      .catch(() => {
        if (active) {
          setWeatherError(true);
          document.documentElement.dataset.weather = 'cloudy';
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const condition = weather
    ? t.conditions[getWeatherCondition(weather.current.weather_code)]
    : weatherError ? t.unavailable : t.loading;

  return (
    <button
      type="button"
      onClick={() => navigate('/weather')}
      aria-label={`${t.homeLabel}. ${weather ? `${Math.round(weather.current.temperature_2m)}°C. ${condition}.` : t.loading} ${t.openForecast}`}
      className="flex min-h-[64px] w-full items-center gap-3 rounded-[20px] border border-teal-deep/10 bg-white/90 px-4 py-3 text-left shadow-sm transition active:scale-[0.99]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-aqua-mist text-teal-action">
        <CloudSun className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold text-ink-muted">{t.homeLabel}</span>
        <span className="block truncate text-[14px] font-extrabold text-ink">
          {weather ? `${Math.round(weather.current.temperature_2m)}°C · ${condition}` : condition}
        </span>
      </span>
      {weather && (
        <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-teal-deep">
          <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
          {Math.round(weather.daily.precipitation_probability_max[0])}%
        </span>
      )}
      <span className="sr-only">{t.openForecast}</span>
    </button>
  );
};
