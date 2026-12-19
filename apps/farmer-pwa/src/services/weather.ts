import { DEFAULT_FARM_CENTER } from '../config/constants';

const WEATHER_LOCATION_KEY = 'aquasentry_weather_location';
const CACHE_DURATION_MS = 5 * 60 * 1000;

export interface WeatherLocation {
  latitude: number;
  longitude: number;
}

export interface LocalWeather {
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    weather_code: number[];
  };
}

export type WeatherTheme = 'sunny' | 'cloudy' | 'rainy' | 'storm';
export type WeatherCondition =
  | 'clear'
  | 'mostlyClear'
  | 'partlyCloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'showers'
  | 'storm'
  | 'changing';

let cache: { key: string; expiresAt: number; data: LocalWeather } | null = null;

export function getWeatherLocation(): WeatherLocation {
  try {
    const stored = JSON.parse(window.localStorage.getItem(WEATHER_LOCATION_KEY) ?? 'null') as Partial<WeatherLocation> | null;
    if (
      stored &&
      typeof stored.latitude === 'number' &&
      typeof stored.longitude === 'number' &&
      Number.isFinite(stored.latitude) &&
      Number.isFinite(stored.longitude) &&
      stored.latitude >= -90 &&
      stored.latitude <= 90 &&
      stored.longitude >= -180 &&
      stored.longitude <= 180
    ) {
      return { latitude: stored.latitude, longitude: stored.longitude };
    }
  } catch {
    // Use the farm's default coordinates when no valid saved location is available.
  }
  return { latitude: DEFAULT_FARM_CENTER.lat, longitude: DEFAULT_FARM_CENTER.lng };
}

export function saveWeatherLocation(location: WeatherLocation): void {
  window.localStorage.setItem(WEATHER_LOCATION_KEY, JSON.stringify(location));
}

export async function fetchLocalWeather(location: WeatherLocation, forceRefresh = false): Promise<LocalWeather> {
  const key = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
  if (!forceRefresh && cache?.key === key && cache.expiresAt > Date.now()) return cache.data;

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code',
    forecast_days: '5',
    timezone: 'auto',
  }).toString();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
  const data = (await response.json()) as LocalWeather;
  if (
    !Number.isFinite(data.current?.temperature_2m) ||
    !Array.isArray(data.daily?.time) ||
    !Array.isArray(data.daily?.temperature_2m_max) ||
    !Array.isArray(data.daily?.temperature_2m_min) ||
    !Array.isArray(data.daily?.precipitation_sum) ||
    !Array.isArray(data.daily?.precipitation_probability_max) ||
    !Array.isArray(data.daily?.weather_code)
  ) {
    throw new Error('Weather response is incomplete');
  }
  cache = { key, expiresAt: Date.now() + CACHE_DURATION_MS, data };
  return data;
}

export function getWeatherCondition(code: number): WeatherCondition {
  if (code === 0) return 'clear';
  if (code === 1) return 'mostlyClear';
  if (code === 2) return 'partlyCloudy';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code >= 61 && code <= 67) return 'rain';
  if (code >= 71 && code <= 77) return 'snow';
  if (code >= 80 && code <= 86) return 'showers';
  if (code >= 95) return 'storm';
  return 'changing';
}

export function getWeatherTheme(weather: LocalWeather): WeatherTheme {
  const code = weather.current.weather_code;
  const condition = getWeatherCondition(code);
  if (condition === 'storm') return 'storm';
  if (['drizzle', 'rain', 'showers'].includes(condition) || weather.current.precipitation >= 2) return 'rainy';
  if (['cloudy', 'fog', 'partlyCloudy'].includes(condition)) return 'cloudy';

  const rainLikely =
    (weather.daily.precipitation_probability_max[0] ?? 0) >= 60 ||
    (weather.daily.precipitation_sum[0] ?? 0) >= 10;
  return rainLikely ? 'cloudy' : 'sunny';
}

export function applyWeatherTheme(weather: LocalWeather): WeatherTheme {
  const theme = getWeatherTheme(weather);
  document.documentElement.dataset.weather = theme;
  return theme;
}
