const state = {
  unit: "C",
  lat: 11.0168,
  lon: 76.9558,
  locationLabel: "Coimbatore, India",
  weatherData: null,
  aqiData: null,
  activeTab: "temp",
  chartInstance: null,
};

const WMO_CODES = {
  0: { text: "Clear sky", icon: "sun", theme: "clear" },
  1: { text: "Mainly clear", icon: "sun", theme: "clear" },
  2: { text: "Partly cloudy", icon: "cloud-sun", theme: "cloudy" },
  3: { text: "Overcast", icon: "cloud", theme: "cloudy" },
  45: { text: "Foggy", icon: "cloud-fog", theme: "cloudy" },
  48: { text: "Depositing rime fog", icon: "cloud-fog", theme: "cloudy" },
  51: { text: "Light drizzle", icon: "cloud-drizzle", theme: "rain" },
  53: { text: "Moderate drizzle", icon: "cloud-drizzle", theme: "rain" },
  55: { text: "Dense drizzle", icon: "cloud-rain", theme: "rain" },
  61: { text: "Slight rain", icon: "cloud-rain", theme: "rain" },
  63: { text: "Moderate rain", icon: "cloud-rain", theme: "rain" },
  65: { text: "Heavy rain", icon: "cloud-rain-wind", theme: "rain" },
  71: { text: "Slight snow", icon: "snowflake", theme: "cloudy" },
  73: { text: "Moderate snow", icon: "snowflake", theme: "cloudy" },
  75: { text: "Heavy snow", icon: "snowflake", theme: "cloudy" },
  80: { text: "Slight rain showers", icon: "cloud-rain", theme: "rain" },
  81: { text: "Moderate rain showers", icon: "cloud-rain", theme: "rain" },
  82: { text: "Violent rain showers", icon: "cloud-rain-wind", theme: "storm" },
  95: { text: "Thunderstorm", icon: "cloud-lightning", theme: "storm" },
  96: { text: "Thunderstorm with hail", icon: "cloud-lightning", theme: "storm" },
  99: { text: "Severe thunderstorm with hail", icon: "cloud-lightning", theme: "storm" },
};

const el = (id) => document.getElementById(id);

function formatTemp(c) {
  if (c == null || Number.isNaN(c)) return "--°";
  const val = state.unit === "C" ? c : (c * 9) / 5 + 32;
  return `${Math.round(val)}°`;
}

function showStatus(msg) {
  const banner = el("statusBanner");
  if (!msg) {
    banner.classList.add("hidden");
    banner.textContent = "";
    return;
  }
  banner.textContent = msg;
  banner.classList.remove("hidden");
}

function riskStyle(level) {
  if (level === "High") return "bg-rose-500/25 text-rose-200 border-rose-400/40";
  if (level === "Moderate") return "bg-amber-500/25 text-amber-200 border-amber-400/40";
  return "bg-emerald-500/20 text-emerald-200 border-emerald-400/30";
}

function setBadge(element, level) {
  element.textContent = level;
  element.className = `badge ${riskStyle(level)}`;
}

async function fetchCityCoords(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Geocoding service unavailable");
  const data = await res.json();
  return data.results || [];
}

async function loadDashboard(lat, lon, label) {
  try {
    showStatus("");
    state.lat = lat;
    state.lon = lon;
    if (label) state.locationLabel = label;

    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_gusts_10m` +
      `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,uv_index` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max` +
      `&timezone=auto`;

    const aqiUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
      `&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&timezone=auto`;

    const [weatherRes, aqiRes] = await Promise.all([fetch(weatherUrl), fetch(aqiUrl)]);
    if (!weatherRes.ok) throw new Error("Failed to fetch weather data.");
    state.weatherData = await weatherRes.json();
    state.aqiData = aqiRes.ok ? await aqiRes.json() : null;

    renderAll();
  } catch (err) {
    showStatus(`Could not load weather data: ${err.message}`);
  }
}

function renderAll() {
  const w = state.weatherData;
  if (!w) return;
  const cur = w.current;
  const daily = w.daily;
  const info = WMO_CODES[cur.weather_code] || { text: "Unknown", icon: "cloud", theme: "default" };

  // Dynamic background theme
  document.body.className = `theme-${cur.is_day ? info.theme : "night"} min-h-screen text-white antialiased selection:bg-sky-400/30`;

  // Hero
  el("locationName").textContent = state.locationLabel;
  el("currentTime").textContent = `Updated: ${cur.time.replace("T", " ")} (${w.timezone_abbreviation || "Local"})`;
  el("weatherDesc").textContent = info.text;
  el("currentTemp").textContent = formatTemp(cur.temperature_2m);
  el("feelsLike").textContent = `Feels like ${formatTemp(cur.apparent_temperature)}`;
  el("heroIcon").innerHTML = `<i data-lucide="${info.icon}" class="w-10 h-10 text-amber-300"></i>`;

  // Quick metrics
  el("humidityVal").textContent = `${cur.relative_humidity_2m}%`;
  el("windVal").textContent = `${Math.round(cur.wind_speed_10m)} / ${Math.round(cur.wind_gusts_10m)} km/h`;
  el("pressureVal").textContent = `${Math.round(cur.surface_pressure)} hPa`;
  el("uvVal").textContent = `${daily.uv_index_max?.[0] ?? "--"}`;
  el("precipVal").textContent = `${cur.precipitation} mm`;
  el("cloudVal").textContent = `${cur.cloud_cover}%`;
  el("sunriseVal").textContent = daily.sunrise?.[0]?.split("T")[1] || "--:--";
  el("sunsetVal").textContent = daily.sunset?.[0]?.split("T")[1] || "--:--";

  renderHazards(cur, daily);
  renderAQI();
  renderChart();
  renderForecast(daily);
  lucide.createIcons();
}

function renderHazards(cur, daily) {
  // 1. Cyclone / Gale Risk
  let cyclone = "Low";
  let cycloneNote = "Stable pressure & moderate wind";
  if (cur.surface_pressure < 995 || cur.wind_gusts_10m >= 75) {
    cyclone = "High";
    cycloneNote = "Very low pressure or severe gusts";
  } else if (cur.surface_pressure < 1005 || cur.wind_gusts_10m >= 50) {
    cyclone = "Moderate";
    cycloneNote = "Falling pressure / strong gusts";
  }

  // 2. Thunderstorm Risk
  let storm = "Low";
  let stormNote = "No lightning codes active";
  if ([95, 96, 99].includes(cur.weather_code)) {
    storm = "High";
    stormNote = "Active thunderstorm reported";
  } else if ([82, 65].includes(cur.weather_code) || (cur.relative_humidity_2m > 80 && cur.cloud_cover > 85)) {
    storm = "Moderate";
    stormNote = "Convective rain conditions present";
  }

  // 3. Heavy Rain / Flood Risk
  const rainSum = daily.precipitation_sum?.[0] || 0;
  let flood = "Low";
  let floodNote = `Today's rain total: ${rainSum.toFixed(1)} mm`;
  if (rainSum >= 40) {
    flood = "High";
    floodNote = `Heavy rainfall (${rainSum.toFixed(1)} mm today)`;
  } else if (rainSum >= 15) {
    flood = "Moderate";
    floodNote = `Notable rainfall (${rainSum.toFixed(1)} mm today)`;
  }

  // 4. Heat Stress
  let heat = "Low";
  let heatNote = `Feels like ${formatTemp(cur.apparent_temperature)}`;
  if (cur.apparent_temperature >= 38) {
    heat = "High";
    heatNote = "Extreme heat index — stay hydrated";
  } else if (cur.apparent_temperature >= 32) {
    heat = "Moderate";
    heatNote = "Warm & humid discomfort";
  }

  setBadge(el("cycloneBadge"), cyclone);
  setBadge(el("stormBadge"), storm);
  setBadge(el("floodBadge"), flood);
  setBadge(el("heatBadge"), heat);

  el("cycloneNote").textContent = cycloneNote;
  el("stormNote").textContent = stormNote;
  el("floodNote").textContent = floodNote;
  el("heatNote").textContent = heatNote;

  const levels = [cyclone, storm, flood, heat];
  const overall = levels.includes("High") ? "High" : levels.includes("Moderate") ? "Moderate" : "Low";
  setBadge(el("overallRiskBadge"), overall);
}

function renderAQI() {
  const c = state.aqiData?.current;
  if (!c) {
    el("aqiValue").textContent = "--";
    el("aqiLabel").textContent = "Unavailable";
    return;
  }
  const aqi = c.us_aqi;
  let label = "Good";
  let cls = "bg-emerald-500/20 text-emerald-200 border-emerald-400/30";
  if (aqi > 150) {
    label = "Unhealthy";
    cls = "bg-rose-500/25 text-rose-200 border-rose-400/40";
  } else if (aqi > 100) {
    label = "Sensitive Groups";
    cls = "bg-orange-500/25 text-orange-200 border-orange-400/40";
  } else if (aqi > 50) {
    label = "Moderate";
    cls = "bg-amber-500/25 text-amber-200 border-amber-400/40";
  }

  el("aqiValue").textContent = aqi ?? "--";
  el("aqiLabel").textContent = label;
  el("aqiBadge").textContent = label;
  el("aqiBadge").className = `badge ${cls}`;

  el("pm25Val").textContent = `${c.pm2_5 ?? "--"} µg/m³`;
  el("pm10Val").textContent = `${c.pm10 ?? "--"} µg/m³`;
  el("o3Val").textContent = `${c.ozone ?? "--"} µg/m³`;
  el("no2Val").textContent = `${c.nitrogen_dioxide ?? "--"} µg/m³`;
}

function renderChart() {
  const h = state.weatherData?.hourly;
  if (!h) return;

  const labels = h.time.slice(0, 24).map((t) => t.split("T")[1]);
  let data = [];
  let label = "";
  let color = "#38bdf8";

  if (state.activeTab === "temp") {
    data = h.temperature_2m.slice(0, 24).map((c) => (state.unit === "C" ? c : (c * 9) / 5 + 32));
    label = `Temperature (°${state.unit})`;
    color = "#fbbf24";
  } else if (state.activeTab === "rain") {
    data = h.precipitation_probability.slice(0, 24);
    label = "Rain Probability (%)";
    color = "#60a5fa";
  } else if (state.activeTab === "wind") {
    data = h.wind_speed_10m.slice(0, 24);
    label = "Wind Speed (km/h)";
    color = "#34d399";
  } else {
    data = h.relative_humidity_2m.slice(0, 24);
    label = "Humidity (%)";
    color = "#a78bfa";
  }

  const ctx = el("hourlyChart").getContext("2d");
  if (state.chartInstance) state.chartInstance.destroy();

  state.chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label,
          data,
          borderColor: color,
          backgroundColor: `${color}28`,
          fill: true,
          tension: 0.35,
          pointRadius: 2,
          pointHoverRadius: 5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: "#e2e8f0" } },
      },
      scales: {
        x: { ticks: { color: "#cbd5e1", maxTicksLimit: 8 }, grid: { color: "rgba(255,255,255,0.06)" } },
        y: { ticks: { color: "#cbd5e1" }, grid: { color: "rgba(255,255,255,0.08)" } },
      },
    },
  });
}

function renderForecast(daily) {
  const container = el("forecastList");
  container.innerHTML = daily.time
    .map((dateStr, i) => {
      const d = new Date(dateStr);
      const dayName = i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      const info = WMO_CODES[daily.weather_code[i]] || { text: "Cloudy", icon: "cloud" };
      return `
        <div class="forecast-card flex flex-col justify-between gap-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-200">${dayName}</span>
            <i data-lucide="${info.icon}" class="w-5 h-5 text-sky-300"></i>
          </div>
          <p class="text-xs text-slate-300">${info.text}</p>
          <div class="flex items-baseline justify-between mt-1">
            <span class="text-base font-bold">${formatTemp(daily.temperature_2m_max[i])}</span>
            <span class="text-xs text-slate-300">${formatTemp(daily.temperature_2m_min[i])}</span>
          </div>
          <div class="text-[11px] text-sky-200/90 flex items-center justify-between">
            <span>Rain ${daily.precipitation_probability_max[i] ?? 0}%</span>
            <span>${Math.round(daily.wind_speed_10m_max[i] ?? 0)} km/h</span>
          </div>
        </div>
      `;
    })
    .join("");
}

// Event Listeners
el("searchBtn").addEventListener("click", async () => {
  const q = el("cityInput").value.trim();
  if (!q) return;
  try {
    const results = await fetchCityCoords(q);
    if (!results.length) {
      showStatus(`No city found for "${q}".`);
      return;
    }
    const c = results[0];
    el("suggestionsList").classList.add("hidden");
    loadDashboard(c.latitude, c.longitude, `${c.name}${c.country ? ", " + c.country : ""}`);
  } catch (err) {
    showStatus(err.message);
  }
});

el("cityInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") el("searchBtn").click();
});

let searchTimer;
el("cityInput").addEventListener("input", () => {
  clearTimeout(searchTimer);
  const q = el("cityInput").value.trim();
  const list = el("suggestionsList");
  if (q.length < 2) {
    list.classList.add("hidden");
    return;
  }
  searchTimer = setTimeout(async () => {
    try {
      const results = await fetchCityCoords(q);
      if (!results.length) {
        list.classList.add("hidden");
        return;
      }
      list.innerHTML = results
        .map(
          (c) =>
            `<li data-lat="${c.latitude}" data-lon="${c.longitude}" data-label="${c.name}${c.admin1 ? ", " + c.admin1 : ""}${c.country ? ", " + c.country : ""}" class="px-4 py-2 text-sm hover:bg-white/10 cursor-pointer">
              ${c.name}${c.admin1 ? ", " + c.admin1 : ""} <span class="text-slate-400">(${c.country || ""})</span>
            </li>`
        )
        .join("");
      list.classList.remove("hidden");
    } catch {
      list.classList.add("hidden");
    }
  }, 300);
});

el("suggestionsList").addEventListener("click", (e) => {
  const item = e.target.closest("li");
  if (!item) return;
  el("cityInput").value = item.dataset.label;
  el("suggestionsList").classList.add("hidden");
  loadDashboard(Number(item.dataset.lat), Number(item.dataset.lon), item.dataset.label);
});

// Close suggestions dropdown when clicking outside
document.addEventListener("click", (e) => {
  const list = el("suggestionsList");
  if (!el("cityInput").contains(e.target) && !list.contains(e.target)) {
    list.classList.add("hidden");
  }
});

el("geoBtn").addEventListener("click", () => {
  if (!navigator.geolocation) {
    showStatus("Geolocation is not supported by your browser.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => loadDashboard(pos.coords.latitude, pos.coords.longitude, "Current Location"),
    () => showStatus("Location access denied. Please search a city manually.")
  );
});

el("unitToggle").addEventListener("click", () => {
  state.unit = state.unit === "C" ? "F" : "C";
  el("unitToggle").textContent = `°${state.unit}`;
  renderAll();
});

el("chartTabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab-btn");
  if (!btn) return;
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  state.activeTab = btn.dataset.tab;
  renderChart();
});

// Initial Load
loadDashboard(state.lat, state.lon, state.locationLabel);