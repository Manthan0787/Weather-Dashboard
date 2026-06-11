/**
 * config.js - API Configuration
 * Store your API key and base URLs here.
 * Replace 'YOUR_API_KEY_HERE' with your actual OpenWeatherMap API key.
 * Get your free API key at: https://openweathermap.org/api
 */

const CONFIG = {
  // OpenWeatherMap API Key - Replace with your actual key
  API_KEY: '4aa54b719687c2c690ed52d7d0277a02',

  // Base URLs for OpenWeatherMap API
  BASE_URL: 'https://api.openweathermap.org/data/2.5',
  GEO_URL: 'https://api.openweathermap.org/geo/1.0',
  AIR_URL: 'https://api.openweathermap.org/data/2.5',

  // Endpoints
  ENDPOINTS: {
    CURRENT: '/weather',
    FORECAST: '/forecast',
    AIR_QUALITY: '/air_pollution',
    UV: '/uvi',
    GEO: '/direct',
  },

  // Default settings
  DEFAULTS: {
    UNIT: 'metric', // 'metric' (°C) or 'imperial' (°F)
    CITY: 'London',
    FORECAST_DAYS: 5,
  },

  // Local Storage keys
  STORAGE_KEYS: {
    SEARCH_HISTORY: 'weatherDash_searchHistory',
    UNIT: 'weatherDash_unit',
    THEME: 'weatherDash_theme',
  },

  // Max search history items
  MAX_HISTORY: 8,
};

export default CONFIG;
