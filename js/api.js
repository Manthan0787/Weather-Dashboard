/**
 * api.js - API Service Layer
 * Handles all API calls to OpenWeatherMap.
 * Abstracts fetch logic, error handling, and data transformation.
 */

import CONFIG from './config.js';

/**
 * Generic fetch wrapper with error handling.
 * @param {string} url - Full URL to fetch
 * @returns {Promise<Object>} - Parsed JSON data
 */
const fetchData = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 404) throw new Error('City not found. Please check the city name and try again.');
    if (response.status === 401) throw new Error('Invalid API key. Please update your API key in config.js');
    if (response.status === 429) throw new Error('Too many requests. Please wait a moment and try again.');
    throw new Error(`Weather data unavailable (Error ${response.status})`);
  }
  return response.json();
};

/**
 * Build a complete API URL with query parameters.
 * @param {string} endpoint - API endpoint path
 * @param {Object} params - Query parameters
 * @returns {string} - Full URL
 */
const buildUrl = (endpoint, params = {}) => {
  const url = new URL(`${CONFIG.BASE_URL}${endpoint}`);
  url.searchParams.set('appid', CONFIG.API_KEY);
  url.searchParams.set('units', CONFIG.DEFAULTS.UNIT);
  Object.entries(params).forEach(([key, val]) => url.searchParams.set(key, val));
  return url.toString();
};

/**
 * Fetch current weather for a city by name.
 * @param {string} city - City name
 * @param {string} unit - 'metric' or 'imperial'
 * @returns {Promise<Object>} - Current weather data
 */
export const fetchCurrentWeather = async (city, unit = CONFIG.DEFAULTS.UNIT) => {
  const url = buildUrl(CONFIG.ENDPOINTS.CURRENT, { q: city, units: unit });
  return fetchData(url);
};

/**
 * Fetch current weather by geographic coordinates.
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} unit - 'metric' or 'imperial'
 * @returns {Promise<Object>} - Current weather data
 */
export const fetchWeatherByCoords = async (lat, lon, unit = CONFIG.DEFAULTS.UNIT) => {
  const url = buildUrl(CONFIG.ENDPOINTS.CURRENT, { lat, lon, units: unit });
  return fetchData(url);
};

/**
 * Fetch 5-day / 3-hour forecast for a city.
 * @param {string} city - City name
 * @param {string} unit - 'metric' or 'imperial'
 * @returns {Promise<Object>} - Forecast data
 */
export const fetchForecast = async (city, unit = CONFIG.DEFAULTS.UNIT) => {
  const url = buildUrl(CONFIG.ENDPOINTS.FORECAST, { q: city, units: unit, cnt: 40 });
  return fetchData(url);
};

/**
 * Fetch forecast by coordinates.
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} unit - 'metric' or 'imperial'
 * @returns {Promise<Object>} - Forecast data
 */
export const fetchForecastByCoords = async (lat, lon, unit = CONFIG.DEFAULTS.UNIT) => {
  const url = buildUrl(CONFIG.ENDPOINTS.FORECAST, { lat, lon, units: unit, cnt: 40 });
  return fetchData(url);
};

/**
 * Fetch Air Quality Index data by coordinates.
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {Promise<Object>} - AQI data
 */
export const fetchAirQuality = async (lat, lon) => {
  const url = new URL(`${CONFIG.AIR_URL}${CONFIG.ENDPOINTS.AIR_QUALITY}`);
  url.searchParams.set('appid', CONFIG.API_KEY);
  url.searchParams.set('lat', lat);
  url.searchParams.set('lon', lon);
  return fetchData(url.toString());
};

/**
 * Parse and organize 5-day forecast into daily buckets.
 * Takes noon readings for each day as representative.
 * @param {Object} forecastData - Raw forecast API response
 * @returns {Array} - Array of daily forecast objects
 */
export const parseDailyForecast = (forecastData) => {
  const dailyMap = {};

  forecastData.list.forEach((item) => {
    const date = new Date(item.dt * 1000);
    const day = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const hour = date.getHours();

    // Prefer midday (12:00) reading for the day; fall back to first available
    if (!dailyMap[day] || Math.abs(hour - 12) < Math.abs(new Date(dailyMap[day].dt * 1000).getHours() - 12)) {
      dailyMap[day] = item;
    }
  });

  return Object.values(dailyMap).slice(0, CONFIG.DEFAULTS.FORECAST_DAYS);
};

/**
 * Parse hourly forecast for the next 24 hours.
 * @param {Object} forecastData - Raw forecast API response
 * @returns {Array} - Array of hourly items (next 8 slots = 24 hours)
 */
export const parseHourlyForecast = (forecastData) => {
  return forecastData.list.slice(0, 8);
};

/**
 * Get weather icon URL from OpenWeatherMap.
 * @param {string} iconCode - Icon code from API (e.g., '01d')
 * @param {string} size - '2x' or '4x'
 * @returns {string} - Icon URL
 */
export const getWeatherIconUrl = (iconCode, size = '2x') => {
  return `https://openweathermap.org/img/wn/${iconCode}@${size}.png`;
};

/**
 * Map AQI index value to human-readable label and CSS class.
 * @param {number} aqi - AQI index (1-5)
 * @returns {Object} - { label, className }
 */
export const getAQIInfo = (aqi) => {
  const map = {
    1: { label: 'Good', className: 'aqi-good' },
    2: { label: 'Fair', className: 'aqi-fair' },
    3: { label: 'Moderate', className: 'aqi-moderate' },
    4: { label: 'Poor', className: 'aqi-poor' },
    5: { label: 'Very Poor', className: 'aqi-very-poor' },
  };
  return map[aqi] || { label: 'Unknown', className: '' };
};
