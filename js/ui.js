/**
 * ui.js - UI Rendering & DOM Manipulation
 * Responsible for all DOM updates, rendering weather cards,
 * managing animations, themes, and chart rendering.
 */

import { getWeatherIconUrl, getAQIInfo } from './api.js';

// ─────────────────────────────────────────
// DOM Element References
// ─────────────────────────────────────────
export const DOM = {
  // Search
  searchInput: document.getElementById('search-input'),
  searchBtn: document.getElementById('search-btn'),
  locationBtn: document.getElementById('location-btn'),
  historyDropdown: document.getElementById('history-dropdown'),

  // Toggle buttons
  themeToggle: document.getElementById('theme-toggle'),
  unitToggle: document.getElementById('unit-toggle'),

  // Sections
  loader: document.getElementById('loader'),
  errorBox: document.getElementById('error-box'),
  errorMsg: document.getElementById('error-msg'),
  dashboard: document.getElementById('dashboard'),

  // Current weather
  cityName: document.getElementById('city-name'),
  countryName: document.getElementById('country-name'),
  currentDate: document.getElementById('current-date'),
  currentTime: document.getElementById('current-time'),
  weatherIcon: document.getElementById('weather-icon'),
  temperature: document.getElementById('temperature'),
  feelsLike: document.getElementById('feels-like'),
  weatherDesc: document.getElementById('weather-desc'),
  humidity: document.getElementById('humidity'),
  windSpeed: document.getElementById('wind-speed'),
  visibility: document.getElementById('visibility'),
  pressure: document.getElementById('pressure'),

  // Sun info
  sunrise: document.getElementById('sunrise'),
  sunset: document.getElementById('sunset'),

  // AQI & UV
  aqiValue: document.getElementById('aqi-value'),
  aqiLabel: document.getElementById('aqi-label'),
  uvIndex: document.getElementById('uv-index'),

  // Forecast sections
  forecastContainer: document.getElementById('forecast-container'),
  hourlyContainer: document.getElementById('hourly-container'),

  // Background overlay
  bgOverlay: document.getElementById('bg-overlay'),

  // Charts canvas
  tempChartCanvas: document.getElementById('temp-chart'),
  humidChartCanvas: document.getElementById('humid-chart'),
};

// ─────────────────────────────────────────
// Loading & Error States
// ─────────────────────────────────────────

/** Show the loading spinner and hide everything else */
export const showLoader = () => {
  DOM.loader.classList.remove('hidden');
  DOM.dashboard.classList.add('hidden');
  DOM.errorBox.classList.add('hidden');
};

/** Hide the loading spinner */
export const hideLoader = () => {
  DOM.loader.classList.add('hidden');
};

/** Show an error message */
export const showError = (message) => {
  DOM.errorBox.classList.remove('hidden');
  DOM.errorMsg.textContent = message;
  DOM.dashboard.classList.add('hidden');
};

/** Hide the error box */
export const hideError = () => {
  DOM.errorBox.classList.add('hidden');
};

/** Reveal the main dashboard */
export const showDashboard = () => {
  DOM.dashboard.classList.remove('hidden');
  DOM.dashboard.classList.add('fade-in');
};

// ─────────────────────────────────────────
// Date & Time
// ─────────────────────────────────────────

/** Format a Unix timestamp to readable date string */
const formatDate = (unixTs, timezoneOffset = 0) => {
  const date = new Date((unixTs + timezoneOffset) * 1000);
  return date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
  });
};

/** Format a Unix timestamp to HH:MM AM/PM using city's timezone offset */
const formatTime = (unixTs, timezoneOffset = 0) => {
  const date = new Date((unixTs + timezoneOffset) * 1000);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
};

/** Start a live clock ticker for a given timezone offset (seconds) */
export const startClock = (timezoneOffsetSeconds) => {
  // Clear previous interval if any
  if (window._clockInterval) clearInterval(window._clockInterval);

  const tick = () => {
    const now = Math.floor(Date.now() / 1000);
    const localNow = now + timezoneOffsetSeconds - (new Date().getTimezoneOffset() * 60);
    const d = new Date(localNow * 1000);
    DOM.currentTime.textContent = d.toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC'
    });
  };
  tick();
  window._clockInterval = setInterval(tick, 1000);
};

// ─────────────────────────────────────────
// Current Weather Rendering
// ─────────────────────────────────────────

/**
 * Render the current weather data into the DOM.
 * @param {Object} data - Current weather API response
 * @param {string} unit - 'metric' or 'imperial'
 */
export const renderCurrentWeather = (data, unit) => {
  const unitSymbol = unit === 'metric' ? '°C' : '°F';
  const windUnit = unit === 'metric' ? 'm/s' : 'mph';

  DOM.cityName.textContent = data.name;
  DOM.countryName.textContent = data.sys.country;
  DOM.currentDate.textContent = formatDate(data.dt, data.timezone);
  DOM.temperature.textContent = `${Math.round(data.main.temp)}${unitSymbol}`;
  DOM.feelsLike.textContent = `Feels like ${Math.round(data.main.feels_like)}${unitSymbol}`;
  DOM.weatherDesc.textContent = data.weather[0].description
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  // Stats — chips
  DOM.humidity.textContent = `${data.main.humidity}%`;
  DOM.windSpeed.textContent = `${data.wind.speed} ${windUnit}`;
  DOM.visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
  DOM.pressure.textContent = `${data.main.pressure} hPa`;

  // Stats — large stat cards
  const setStatCard = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setStatCard('humidity-stat', `${data.main.humidity}%`);
  setStatCard('wind-stat', `${data.wind.speed} ${windUnit}`);
  setStatCard('visibility-stat', `${(data.visibility / 1000).toFixed(1)} km`);
  setStatCard('pressure-stat', `${data.main.pressure} hPa`);

  // Sunrise / Sunset
  DOM.sunrise.textContent = formatTime(data.sys.sunrise, data.timezone);
  DOM.sunset.textContent = formatTime(data.sys.sunset, data.timezone);

  // Weather Icon
  DOM.weatherIcon.src = getWeatherIconUrl(data.weather[0].icon, '4x');
  DOM.weatherIcon.alt = data.weather[0].description;

  // Start live clock
  startClock(data.timezone - new Date().getTimezoneOffset() * 60);

  // Set animated background based on weather condition
  setWeatherBackground(data.weather[0].main, data.weather[0].icon);
};

// ─────────────────────────────────────────
// Forecast Rendering
// ─────────────────────────────────────────

/**
 * Render 5-day forecast cards.
 * @param {Array} dailyData - Array of daily forecast items
 * @param {string} unit - 'metric' or 'imperial'
 */
export const renderForecast = (dailyData, unit) => {
  const unitSymbol = unit === 'metric' ? '°C' : '°F';
  DOM.forecastContainer.innerHTML = '';

  dailyData.forEach((item, index) => {
    const date = new Date(item.dt * 1000);
    const dayName = index === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const icon = getWeatherIconUrl(item.weather[0].icon, '2x');
    const desc = item.weather[0].description;
    const temp = Math.round(item.main.temp);
    const high = Math.round(item.main.temp_max);
    const low = Math.round(item.main.temp_min);

    const card = document.createElement('div');
    card.className = 'forecast-card glass-card';
    card.style.animationDelay = `${index * 0.1}s`;
    card.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-date">${dateStr}</div>
      <img src="${icon}" alt="${desc}" class="forecast-icon" />
      <div class="forecast-desc">${desc}</div>
      <div class="forecast-temp">
        <span class="forecast-high">${high}${unitSymbol}</span>
        <span class="forecast-low">${low}${unitSymbol}</span>
      </div>
      <div class="forecast-humidity">
        <i class="ri-drop-line"></i> ${item.main.humidity}%
      </div>
    `;
    DOM.forecastContainer.appendChild(card);
  });
};

/**
 * Render hourly forecast strip (next 24 hours).
 * @param {Array} hourlyData - Array of 3-hourly items
 * @param {string} unit - 'metric' or 'imperial'
 */
export const renderHourlyForecast = (hourlyData, unit) => {
  const unitSymbol = unit === 'metric' ? '°C' : '°F';
  DOM.hourlyContainer.innerHTML = '';

  hourlyData.forEach((item, index) => {
    const date = new Date(item.dt * 1000);
    const hour = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const icon = getWeatherIconUrl(item.weather[0].icon, '2x');
    const temp = Math.round(item.main.temp);

    const card = document.createElement('div');
    card.className = 'hourly-card glass-card';
    card.style.animationDelay = `${index * 0.05}s`;
    card.innerHTML = `
      <div class="hourly-time">${hour}</div>
      <img src="${icon}" alt="${item.weather[0].description}" class="hourly-icon" />
      <div class="hourly-temp">${temp}${unitSymbol}</div>
      <div class="hourly-wind">
        <i class="ri-windy-line"></i> ${item.wind.speed.toFixed(1)}
      </div>
    `;
    DOM.hourlyContainer.appendChild(card);
  });
};

// ─────────────────────────────────────────
// AQI & UV Rendering
// ─────────────────────────────────────────

/**
 * Render Air Quality Index data.
 * @param {Object} aqiData - Air pollution API response
 */
export const renderAQI = (aqiData) => {
  if (!aqiData || !aqiData.list || !aqiData.list[0]) return;

  const aqi = aqiData.list[0].main.aqi;
  const { label, className } = getAQIInfo(aqi);
  const components = aqiData.list[0].components;

  DOM.aqiValue.textContent = aqi;
  DOM.aqiLabel.textContent = label;
  DOM.aqiLabel.className = `aqi-badge ${className}`;

  // Update component values if elements exist
  const setEl = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val.toFixed(1);
  };
  setEl('pm25', components.pm2_5);
  setEl('pm10', components.pm10);
  setEl('o3', components.o3);
  setEl('no2', components.no2);
};

/**
 * Set UV Index display with color-coded severity.
 * @param {number} uvi - UV index value
 */
export const renderUVIndex = (uvi) => {
  if (!DOM.uvIndex) return;
  const val = uvi !== null ? Math.round(uvi) : null;
  DOM.uvIndex.textContent = val !== null ? val : '--';

  // Update sub label
  const uvSub = document.getElementById('uv-sub');
  if (uvSub && val !== null) {
    if (val <= 2)       uvSub.textContent = 'Low';
    else if (val <= 5)  uvSub.textContent = 'Moderate';
    else if (val <= 7)  uvSub.textContent = 'High';
    else if (val <= 10) uvSub.textContent = 'Very High';
    else                uvSub.textContent = 'Extreme';
  }

  // Color code UV severity
  const uvEl = document.getElementById('uv-card');
  if (!uvEl) return;

  uvEl.classList.remove('uv-low', 'uv-moderate', 'uv-high', 'uv-very-high', 'uv-extreme');
  if (uvi <= 2) uvEl.classList.add('uv-low');
  else if (uvi <= 5) uvEl.classList.add('uv-moderate');
  else if (uvi <= 7) uvEl.classList.add('uv-high');
  else if (uvi <= 10) uvEl.classList.add('uv-very-high');
  else uvEl.classList.add('uv-extreme');
};

// ─────────────────────────────────────────
// Animated Weather Background
// ─────────────────────────────────────────

/** Map weather condition → CSS class for animated backgrounds */
const WEATHER_BG_MAP = {
  Clear: 'bg-sunny',
  Clouds: 'bg-cloudy',
  Rain: 'bg-rainy',
  Drizzle: 'bg-rainy',
  Thunderstorm: 'bg-stormy',
  Snow: 'bg-snowy',
  Mist: 'bg-foggy',
  Smoke: 'bg-foggy',
  Haze: 'bg-foggy',
  Dust: 'bg-foggy',
  Fog: 'bg-foggy',
  Sand: 'bg-foggy',
  Ash: 'bg-foggy',
  Squall: 'bg-stormy',
  Tornado: 'bg-stormy',
};

/** Night time check using icon code (n = night) */
const isNight = (iconCode) => iconCode && iconCode.endsWith('n');

/**
 * Apply animated background class based on weather condition.
 * @param {string} condition - Main weather condition (e.g., 'Clear')
 * @param {string} iconCode - Icon code from API
 */
export const setWeatherBackground = (condition, iconCode) => {
  const body = document.body;
  // Remove all existing bg classes
  [...body.classList].forEach(cls => {
    if (cls.startsWith('bg-')) body.classList.remove(cls);
  });

  const bgClass = WEATHER_BG_MAP[condition] || 'bg-cloudy';
  body.classList.add(bgClass);
  if (isNight(iconCode)) body.classList.add('is-night');
  else body.classList.remove('is-night');
};

// ─────────────────────────────────────────
// Search History Dropdown
// ─────────────────────────────────────────

/**
 * Render the search history dropdown.
 * @param {Array<string>} history - List of past searched cities
 * @param {Function} onSelect - Callback when a history item is clicked
 */
export const renderHistory = (history, onSelect) => {
  DOM.historyDropdown.innerHTML = '';
  if (!history.length) {
    DOM.historyDropdown.classList.add('hidden');
    return;
  }

  history.forEach(city => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `<i class="ri-history-line"></i> <span>${city}</span>`;
    item.addEventListener('click', () => {
      onSelect(city);
      DOM.historyDropdown.classList.add('hidden');
    });
    DOM.historyDropdown.appendChild(item);
  });

  DOM.historyDropdown.classList.remove('hidden');
};

// ─────────────────────────────────────────
// Theme Toggle
// ─────────────────────────────────────────

/**
 * Apply a theme to the document.
 * @param {string} theme - 'dark' or 'light'
 */
export const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme);
  DOM.themeToggle.innerHTML = theme === 'dark'
    ? '<i class="ri-sun-line"></i>'
    : '<i class="ri-moon-line"></i>';
};

// ─────────────────────────────────────────
// Chart.js Rendering
// ─────────────────────────────────────────

let tempChartInstance = null;
let humidChartInstance = null;

/**
 * Render temperature trend chart using Chart.js.
 * @param {Array} hourlyData - Hourly forecast items
 * @param {string} unit - 'metric' or 'imperial'
 */
export const renderTempChart = (hourlyData, unit) => {
  const unitSymbol = unit === 'metric' ? '°C' : '°F';
  const labels = hourlyData.map(item => {
    const d = new Date(item.dt * 1000);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  });
  const temps = hourlyData.map(item => Math.round(item.main.temp));

  if (tempChartInstance) tempChartInstance.destroy();

  const ctx = DOM.tempChartCanvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 200);
  gradient.addColorStop(0, 'rgba(99, 179, 237, 0.5)');
  gradient.addColorStop(1, 'rgba(99, 179, 237, 0.0)');

  tempChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: `Temperature (${unitSymbol})`,
        data: temps,
        borderColor: '#63b3ed',
        backgroundColor: gradient,
        borderWidth: 2.5,
        pointBackgroundColor: '#63b3ed',
        pointRadius: 4,
        fill: true,
        tension: 0.4,
      }]
    },
    options: chartOptions(`Temperature (${unitSymbol})`),
  });
};

/**
 * Render humidity trend chart using Chart.js.
 * @param {Array} hourlyData - Hourly forecast items
 */
export const renderHumidChart = (hourlyData) => {
  const labels = hourlyData.map(item => {
    const d = new Date(item.dt * 1000);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  });
  const humids = hourlyData.map(item => item.main.humidity);

  if (humidChartInstance) humidChartInstance.destroy();

  const ctx = DOM.humidChartCanvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 200);
  gradient.addColorStop(0, 'rgba(154, 230, 180, 0.5)');
  gradient.addColorStop(1, 'rgba(154, 230, 180, 0.0)');

  humidChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Humidity (%)',
        data: humids,
        backgroundColor: gradient,
        borderColor: '#9ae6b4',
        borderWidth: 2,
        borderRadius: 6,
      }]
    },
    options: chartOptions('Humidity (%)'),
  });
};

/** Shared chart options factory */
const chartOptions = (yLabel) => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      titleColor: '#94a3b8',
      bodyColor: '#e2e8f0',
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      padding: 10,
      cornerRadius: 8,
    }
  },
  scales: {
    x: {
      grid: { color: 'rgba(255,255,255,0.05)' },
      ticks: { color: '#94a3b8', font: { size: 11 } },
    },
    y: {
      grid: { color: 'rgba(255,255,255,0.05)' },
      ticks: { color: '#94a3b8', font: { size: 11 } },
      title: { display: false },
    }
  }
});

// ─────────────────────────────────────────
// Unit Toggle Label
// ─────────────────────────────────────────

/** Update the unit toggle button label */
export const updateUnitLabel = (unit) => {
  DOM.unitToggle.textContent = unit === 'metric' ? '°F' : '°C';
};
