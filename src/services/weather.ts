/**
 * weather.ts
 * ---------------------------------------------------------------
 * This file handles weather data.
 * When internet is available: fetches live weather from OpenWeatherMap API.
 * When offline: loads last cached weather from MMKV storage.
 * ---------------------------------------------------------------
 */

import { storage } from './storage';

const WEATHER_CACHE_KEY = 'weather_cache';
const API_URL = 'https://api.openweathermap.org/data/2.5/weather';
const CACHE_DURATION = 1800; // 30 minutes in seconds
const HTTP_TIMEOUT_MS = 8000; // fetch has no timeout; at sea it would hang for minutes

export interface WeatherData {
  temp_c: number;
  feels_like_c: number;
  description: string;
  wind_speed_knots: number;
  wind_direction: number;
  humidity: number;
  visibility_km: number;
  city: string;
  timestamp: number;
  source: 'live' | 'cached';
  stale?: boolean;
}

export interface WeatherDisplay {
  line1: string;
  line2: string;
  icon: string;
}

/**
 * Gets current weather for a given location.
 * Tries online first, falls back to cache if offline.
 */
export async function fetchWeather(lat: number | null, lon: number | null, apiKey: string): Promise<WeatherData | null> {
  // Try to fetch live weather first (needs a GPS fix); no fix still allows the cache
  const live = lat !== null && lon !== null ? await fetchFromApi(lat, lon, apiKey) : null;
  if (live) {
    saveCache(live);
    return live;
  }

  // If offline, load from cache
  const cached = loadCache();
  if (cached) {
    cached.source = 'cached';
    return cached;
  }

  return null;
}

async function fetchFromApi(lat: number, lon: number, apiKey: string): Promise<WeatherData | null> {
  if (!apiKey || apiKey === 'your_openweathermap_api_key_here') {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT_MS);
  try {
    const response = await fetch(
      `${API_URL}?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`,
      { signal: controller.signal }
    );

    if (!response.ok) return null;

    const data = await response.json();

    return {
      temp_c: Math.round(data.main.temp * 10) / 10,
      feels_like_c: Math.round(data.main.feels_like * 10) / 10,
      description: data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1),
      wind_speed_knots: Math.round(data.wind.speed * 1.944 * 10) / 10,
      wind_direction: data.wind.deg || 0,
      humidity: data.main.humidity,
      visibility_km: Math.round((data.visibility || 0) / 1000 * 10) / 10,
      city: data.name || 'Ocean',
      timestamp: Date.now() / 1000,
      source: 'live',
    };
  } catch (error) {
    console.warn('Weather fetch failed (offline?):', error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function saveCache(weatherData: WeatherData): void {
  try {
    storage.set(WEATHER_CACHE_KEY, JSON.stringify(weatherData));
  } catch (e) {
    console.error('Could not save weather cache:', e);
  }
}

function loadCache(): WeatherData | null {
  try {
    const json = storage.getString(WEATHER_CACHE_KEY);
    if (!json) return null;

    const data: WeatherData = JSON.parse(json);

    const age = (Date.now() / 1000) - (data.timestamp || 0);
    if (age > CACHE_DURATION * 4) {
      data.stale = true;
    } else {
      data.stale = false;
    }

    return data;
  } catch (e) {
    return null;
  }
}

/**
 * Formats weather data into short strings for display in the UI.
 */
export function formatWeatherDisplay(weather: WeatherData | null): WeatherDisplay {
  if (!weather) {
    return {
      line1: 'Weather unavailable',
      line2: 'No internet / no cache',
      icon: '?',
    };
  }

  const desc = weather.description || 'Unknown';
  const temp = weather.temp_c ?? '--';
  const wind = weather.wind_speed_knots ?? '--';
  const wDir = weather.wind_direction || 0;
  const source = weather.source || '';
  const stale = source === 'cached' ? '(cached)' : '';

  const icon = getWeatherIcon(desc.toLowerCase());

  return {
    line1: `${icon} ${desc}  ${temp}°C ${stale}`,
    line2: `Wind: ${wind} kn  Dir: ${wDir}°`,
    icon: icon,
  };
}

function getWeatherIcon(description: string): string {
  if (description.includes('thunder')) return '⛈';
  if (description.includes('rain')) return '🌧';
  if (description.includes('drizzle')) return '🌦';
  if (description.includes('snow')) return '❄';
  if (description.includes('fog') || description.includes('mist')) return '🌫';
  if (description.includes('cloud')) return '☁';
  if (description.includes('clear')) return '☀';
  return '⛅';
}
