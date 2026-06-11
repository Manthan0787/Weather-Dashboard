/**
 * app.js - Main Application Controller
 * Orchestrates the weather dashboard: search, geolocation,
 * history management, unit switching, and theme toggling.
 */

import CONFIG from './config.js';
import {
  fetchCurrentWeather,
  fetchWeatherByCoords,
  fetchForecast,
  fetchForecastByCoords,
  fetchAirQuality,
  parseDailyForecast,
  parseHourlyForecast,
} from './api.js';

import {
  DOM,
  showLoader,
  hideLoader,
  showError,
  hideError,
  showDashboard,
  renderCurrentWeather,
  renderForecast,
  renderHourlyForecast,
  renderAQI,
  renderUVIndex,
  renderHistory,
  renderTempChart,
  renderHumidChart,
  applyTheme,
  updateUnitLabel,
} from './ui.js';

// ─────────────────────────────────────────
// Application State
// ─────────────────────────────────────────
const state = {
  unit: localStorage.getItem(CONFIG.STORAGE_KEYS.UNIT) || CONFIG.DEFAULTS.UNIT,
  theme: localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || 'dark',
  history: JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.SEARCH_HISTORY) || '[]'),
  currentCity: null,
  currentCoords: null,
};

// ─────────────────────────────────────────
// History Management
// ─────────────────────────────────────────

/** Add a city to search history and persist to LocalStorage */
const addToHistory = (city) => {
  const normalized = city.trim();
  // Remove existing duplicate (case-insensitive)
  state.history = state.history.filter(c => c.toLowerCase() !== normalized.toLowerCase());
  // Add to front
  state.history.unshift(normalized);
  // Limit to max
  if (state.history.length > CONFIG.MAX_HISTORY) {
    state.history = state.history.slice(0, CONFIG.MAX_HISTORY);
  }
  localStorage.setItem(CONFIG.STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(state.history));
};

/** Clear the entire search history */
const clearHistory = () => {
  state.history = [];
  localStorage.removeItem(CONFIG.STORAGE_KEYS.SEARCH_HISTORY);
  DOM.historyDropdown.classList.add('hidden');
};

// ─────────────────────────────────────────
// Core Data Fetching
// ─────────────────────────────────────────

/**
 * Load all weather data for a city name.
 * @param {string} city - City to look up
 */
const loadWeatherForCity = async (city) => {
  if (!city || !city.trim()) return;
  showLoader();
  hideError();

  try {
    const [currentData, forecastData] = await Promise.all([
      fetchCurrentWeather(city, state.unit),
      fetchForecast(city, state.unit),
    ]);

    state.currentCity = city;
    state.currentCoords = { lat: currentData.coord.lat, lon: currentData.coord.lon };

    // Fetch AQI in parallel (non-blocking - don't fail if AQI errors)
    fetchAirQuality(currentData.coord.lat, currentData.coord.lon)
      .then(renderAQI)
      .catch(() => {
        if (DOM.aqiValue) DOM.aqiValue.textContent = '--';
        if (DOM.aqiLabel) DOM.aqiLabel.textContent = 'N/A';
      });

    // Render everything
    renderCurrentWeather(currentData, state.unit);
    renderForecast(parseDailyForecast(forecastData), state.unit);
    renderHourlyForecast(parseHourlyForecast(forecastData), state.unit);
    renderTempChart(parseHourlyForecast(forecastData), state.unit);
    renderHumidChart(parseHourlyForecast(forecastData));

    addToHistory(currentData.name); // Use canonical city name from API
    DOM.searchInput.value = currentData.name;

    hideLoader();
    showDashboard();
  } catch (err) {
    hideLoader();
    showError(err.message);
  }
};

/**
 * Load all weather data by geographic coordinates.
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 */
const loadWeatherByCoords = async (lat, lon) => {
  showLoader();
  hideError();

  try {
    const [currentData, forecastData] = await Promise.all([
      fetchWeatherByCoords(lat, lon, state.unit),
      fetchForecastByCoords(lat, lon, state.unit),
    ]);

    state.currentCity = currentData.name;
    state.currentCoords = { lat, lon };

    // Fetch AQI (non-blocking)
    fetchAirQuality(lat, lon)
      .then(renderAQI)
      .catch(() => {
        if (DOM.aqiValue) DOM.aqiValue.textContent = '--';
      });

    renderCurrentWeather(currentData, state.unit);
    renderForecast(parseDailyForecast(forecastData), state.unit);
    renderHourlyForecast(parseHourlyForecast(forecastData), state.unit);
    renderTempChart(parseHourlyForecast(forecastData), state.unit);
    renderHumidChart(parseHourlyForecast(forecastData));

    addToHistory(currentData.name);
    DOM.searchInput.value = currentData.name;

    hideLoader();
    showDashboard();
  } catch (err) {
    hideLoader();
    showError(err.message);
  }
};

// ─────────────────────────────────────────
// Geolocation
// ─────────────────────────────────────────

/** Request browser geolocation and load weather for the detected position */
const detectLocation = () => {
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser.');
    return;
  }

  showLoader();
  navigator.geolocation.getCurrentPosition(
    (position) => {
      loadWeatherByCoords(position.coords.latitude, position.coords.longitude);
    },
    (error) => {
      hideLoader();
      const messages = {
        1: 'Location access denied. Please allow location permission.',
        2: 'Location unavailable. Try searching manually.',
        3: 'Location request timed out. Try searching manually.',
      };
      showError(messages[error.code] || 'Unable to detect location.');
    },
    { timeout: 10000 }
  );
};

// ─────────────────────────────────────────
// Search Handler
// ─────────────────────────────────────────

/** Trigger a city search from the search input */
const handleSearch = () => {
  const query = DOM.searchInput.value.trim();
  if (!query) return;
  DOM.historyDropdown.classList.add('hidden');
  loadWeatherForCity(query);
};

// ─────────────────────────────────────────
// Unit Toggle
// ─────────────────────────────────────────

/** Switch between °C and °F, re-fetch data to update all values */
const toggleUnit = () => {
  state.unit = state.unit === 'metric' ? 'imperial' : 'metric';
  localStorage.setItem(CONFIG.STORAGE_KEYS.UNIT, state.unit);
  updateUnitLabel(state.unit);
  CONFIG.DEFAULTS.UNIT = state.unit;

  // Re-fetch with new unit
  if (state.currentCoords) {
    loadWeatherByCoords(state.currentCoords.lat, state.currentCoords.lon);
  } else if (state.currentCity) {
    loadWeatherForCity(state.currentCity);
  }
};

// ─────────────────────────────────────────
// Theme Toggle
// ─────────────────────────────────────────

/** Toggle between dark and light themes */
const toggleTheme = () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, state.theme);
  applyTheme(state.theme);
};

// ─────────────────────────────────────────
// Event Listeners
// ─────────────────────────────────────────

const bindEvents = () => {
  // Search button click
  DOM.searchBtn.addEventListener('click', handleSearch);

  // Enter key in search input
  DOM.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSearch();
  });

  // Show history when input is focused
  DOM.searchInput.addEventListener('focus', () => {
    if (state.history.length) {
      renderHistory(state.history, loadWeatherForCity);
    }
  });

  // Hide history on outside click
  document.addEventListener('click', (e) => {
    if (!DOM.searchInput.contains(e.target) && !DOM.historyDropdown.contains(e.target)) {
      DOM.historyDropdown.classList.add('hidden');
    }
  });

  // Filter history as user types
  DOM.searchInput.addEventListener('input', () => {
    const query = DOM.searchInput.value.toLowerCase();
    if (!query) {
      renderHistory(state.history, loadWeatherForCity);
      return;
    }
    const filtered = state.history.filter(c => c.toLowerCase().includes(query));
    if (filtered.length) {
      renderHistory(filtered, loadWeatherForCity);
    } else {
      DOM.historyDropdown.classList.add('hidden');
    }
  });

  // Location button
  DOM.locationBtn.addEventListener('click', detectLocation);

  // Unit toggle
  DOM.unitToggle.addEventListener('click', toggleUnit);

  // Theme toggle
  DOM.themeToggle.addEventListener('click', toggleTheme);

  // Clear history button
  const clearBtn = document.getElementById('clear-history');
  if (clearBtn) clearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearHistory();
  });

  // Dismiss error
  const dismissErr = document.getElementById('dismiss-error');
  if (dismissErr) dismissErr.addEventListener('click', hideError);
};

// ─────────────────────────────────────────
// Application Bootstrap
// ─────────────────────────────────────────

/** Initialize the application */
const init = () => {
  // Apply stored theme
  applyTheme(state.theme);
  updateUnitLabel(state.unit);
  CONFIG.DEFAULTS.UNIT = state.unit;

  // Bind all event listeners
  bindEvents();

  // Load weather: try geolocation first, fall back to default city
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => loadWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
      () => loadWeatherForCity(CONFIG.DEFAULTS.CITY) // fallback
    );
  } else {
    loadWeatherForCity(CONFIG.DEFAULTS.CITY);
  }
};

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
