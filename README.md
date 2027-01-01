# SkyPulse Weather Dashboard

SkyPulse is a browser-based weather dashboard that lets users search for a city or use their current location to view current conditions, forecasts and air-quality information.

<p align="center">
  <img src="https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?auto=format&fit=crop&w=1400&q=85" alt="Illustrative sky and weather conditions" width="760" />
</p>

<p align="center">
  <a href="https://skypulse-weather-dashboard-three.vercel.app/">Live dashboard</a> ·
  <a href="https://github.com/Dhanabalaji-J/skypulse-weather-dashboard">Source code</a>
</p>

## Features

- Search for cities using location suggestions.
- Use browser geolocation to load weather for the current location.
- View current temperature, feels-like temperature and weather conditions.
- Switch between Celsius and Fahrenheit.
- View hourly and daily forecast information.
- Review humidity, precipitation, cloud cover, pressure and wind metrics.
- View air-quality indicators including US AQI, PM2.5, PM10, ozone and nitrogen dioxide when available.
- Explore forecast charts and weather-condition themes.
- Responsive dashboard layout for desktop and mobile.

## Data sources

- [Open-Meteo Forecast API](https://open-meteo.com/en/docs) — current, hourly and daily weather data.
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) — city search and coordinates.
- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) — air-quality measurements.
- [Chart.js](https://www.chartjs.org/) — forecast charts.

Weather and air-quality values depend on the upstream service and selected location. They are informational and should not replace official local warnings.

## Technology

- HTML5
- CSS3
- JavaScript (browser APIs and Fetch)
- Tailwind CSS via CDN
- Chart.js via CDN
- Lucide icons via CDN
- Open-Meteo APIs

## Run locally

**Prerequisites:** A modern browser and a local static web server.

```bash
git clone https://github.com/Dhanabalaji-J/skypulse-weather-dashboard.git
cd skypulse-weather-dashboard
```

Serve the project root using VS Code Live Server or another static HTTP server, then open the local address. The app uses external APIs and CDN resources, so an internet connection is required.

## Project structure

```text
skypulse-weather-dashboard/
├── index.html    # Dashboard markup and UI sections
├── script.js     # API requests, state and rendering
└── style.css     # Dashboard themes and responsive styles
```

## Deployment

The project is deployed on Vercel: [SkyPulse Weather Dashboard](https://skypulse-weather-dashboard-three.vercel.app/).

## Author

Dhanabalaji J
