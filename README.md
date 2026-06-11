# WeatherDash — Premium Weather Dashboard

A **professional-grade** weather dashboard built with **HTML, CSS, and Vanilla JavaScript** using the [OpenWeatherMap API](https://openweathermap.org/api). Features glassmorphism UI, animated weather backgrounds, AQI, UV Index, Chart.js visualizations, geolocation, and full responsive design.

---

## ✨ Features

### Core
- 🔍 **City Search** with autocomplete history
- 🌡️ **Current Weather** — temperature, feels-like, humidity, wind, visibility, pressure
- 📅 **5-Day Forecast** with daily high/low
- ⏰ **Hourly Forecast** (24-hour strip)
- 🌅 **Sunrise & Sunset** times
- 🔄 **Live Clock** synced to the searched city's timezone
- ⏳ **Loading animation** while fetching data
- ❌ **Error messages** for invalid cities / network errors

### Advanced
- 🌓 **Dark / Light mode toggle** (persisted in LocalStorage)
- 📍 **Geolocation** — auto-detect on first load
- 🕒 **Search history** stored in LocalStorage
- 🌡️ **°C / °F unit switch** with instant re-fetch
- 🎨 **Animated weather backgrounds** (sunny, rainy, cloudy, snowy, stormy, foggy)
- 🍃 **Air Quality Index (AQI)** with PM2.5, PM10, O₃, NO₂ components
- ☀️ **UV Index** with severity coloring
- 📊 **Chart.js charts** — temperature trend + humidity bar chart

### Design
- **Glassmorphism** cards with backdrop blur
- **Gradient backgrounds** that adapt to weather
- **Micro-animations** — floating weather icon, particle rain/snow, sun arc SVG
- **Fully responsive** — mobile (320px) → tablet → desktop (1400px+)
- Powered by [Remix Icons](https://remixicon.com/) + [Google Fonts (Outfit, Inter)](https://fonts.google.com/)

---

## 📁 Project Structure

```
weather-dashboard/
│
├── index.html              # Main HTML — semantic, accessible
│
├── css/
│   └── style.css           # Full design system + animations
│
├── js/
│   ├── config.js           # API key, endpoints, default settings
│   ├── api.js              # All API calls + data parsers
│   ├── ui.js               # DOM rendering, charts, animations
│   └── app.js              # Main controller — event handling + state
│
├── assets/
│   ├── icons/              # (Optional) custom icons
│   └── images/             # (Optional) background images
│
└── README.md
```

---

## 🚀 Setup Instructions

### 1. Get an API Key

1. Sign up at [https://openweathermap.org/api](https://openweathermap.org/api)
2. Go to **My API Keys** after logging in
3. Copy your API key (free tier works perfectly)

> ⚠️ New API keys may take up to 2 hours to activate.

### 2. Configure the API Key

Open `js/config.js` and replace the placeholder:

```js
const CONFIG = {
  API_KEY: 'YOUR_API_KEY_HERE',  // ← Paste your key here
  ...
};
```

### 3. Run Locally

Since the app uses **ES6 modules** (`type="module"`), you **must** serve it through a local web server — you cannot just open `index.html` directly.

#### Option A: VS Code Live Server (recommended)
1. Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension
2. Right-click `index.html` → **Open with Live Server**

#### Option B: Python HTTP Server
```bash
# Python 3
python -m http.server 8080

# Then open: http://localhost:8080
```

#### Option C: Node.js `serve`
```bash
npx serve .
```

#### Option D: VS Code with any local server
```bash
# Using http-server
npx http-server . -p 8080 -o
```

---

## 🔌 API Integration Guide

The app uses two OpenWeatherMap endpoints:

| Endpoint | URL | Used For |
|---|---|---|
| Current Weather | `/data/2.5/weather` | Main weather card |
| Forecast (5-day/3h) | `/data/2.5/forecast` | 5-day + hourly cards + charts |
| Air Pollution | `/data/2.5/air_pollution` | AQI section |

### Key Parameters

```
q       = City name (e.g., "London")
lat/lon = Coordinates (for geolocation)
units   = "metric" (°C, m/s) or "imperial" (°F, mph)
appid   = Your API key
cnt     = Number of time steps (forecast)
```

### Example API Call

```js
// Current weather
GET https://api.openweathermap.org/data/2.5/weather?q=London&units=metric&appid=YOUR_KEY

// 5-day forecast
GET https://api.openweathermap.org/data/2.5/forecast?q=London&units=metric&cnt=40&appid=YOUR_KEY
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Semantic structure + accessibility |
| CSS3 | Glassmorphism, animations, responsive grid |
| Vanilla JavaScript (ES6+) | Modules, async/await, DOM manipulation |
| OpenWeatherMap API | Weather data |
| Chart.js v4 | Temperature & humidity charts |
| Remix Icons | Icon set |
| Google Fonts | Typography (Outfit, Inter) |

---

## 🎨 Customization

### Change Default City
In `js/config.js`:
```js
DEFAULTS: {
  CITY: 'Mumbai',  // ← Change default city
}
```

### Change Color Theme
Edit CSS variables in `css/style.css` under `:root`:
```css
--accent-blue: #63b3ed;   /* Primary accent */
--accent-teal: #4fd1c5;   /* Secondary accent */
```

### Add More History Items
In `js/config.js`:
```js
MAX_HISTORY: 10,  // ← Increase from 8
```

---

## ⚡ Performance Notes

- All API calls are made in **parallel** using `Promise.all()`
- AQI fetch is **non-blocking** — the dashboard loads even if AQI fails
- Charts are **lazily initialized** and destroyed before re-render to prevent memory leaks
- History filtering is done **client-side** to avoid extra API calls

---

## 📱 Browser Support

| Browser | Support |
|---|---|
| Chrome 80+ | ✅ Full |
| Firefox 75+ | ✅ Full |
| Safari 14+ | ✅ Full |
| Edge 80+ | ✅ Full |

> Backdrop-filter (glassmorphism) requires modern browsers. Older browsers will gracefully fall back to semi-transparent backgrounds.

---

## 🔒 Security Note

> **Never commit your API key to a public repository.**
> For production deployments, use environment variables or a backend proxy.

---

## 📄 License

MIT License — free to use for personal and commercial projects.

---

*Built as a portfolio-level intermediate JavaScript project.*
