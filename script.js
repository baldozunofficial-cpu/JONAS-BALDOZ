/* ============================================================
   script.js — Sulyap Langit · Full Website
   AJAX · OpenWeatherMap current + forecast API
   ============================================================ */

const API_KEY  = "1f34426559001c54502bf615b2497f7e";
const BASE_CUR = "https://api.openweathermap.org/data/2.5/weather";
const BASE_FC  = "https://api.openweathermap.org/data/2.5/forecast";

let currentUnit   = "C";
let rawData       = null;
let forecastData  = null;
let chartInstance = null;
let activeChart   = "temp";

const toF    = c => (c * 9 / 5 + 32);
const disp   = c => currentUnit === "C" ? Math.round(c) : Math.round(toF(c));
const uLabel = () => currentUnit === "C" ? "°C" : "°F";

function weatherEmoji(id) {
  if (id >= 200 && id < 300) return "⛈️";
  if (id >= 300 && id < 400) return "🌦️";
  if (id >= 500 && id < 600) return "🌧️";
  if (id >= 600 && id < 700) return "❄️";
  if (id >= 700 && id < 800) return "🌫️";
  if (id === 800)             return "☀️";
  if (id === 801)             return "🌤️";
  if (id <= 804)              return "☁️";
  return "🌡️";
}

function formatHour(dtUnix) {
  return new Date(dtUnix * 1000)
    .toLocaleTimeString("en-US", { hour: "numeric", hour12: true });
}

function formatDatetime(dtUnix) {
  const d = new Date(dtUnix * 1000);
  return d.toLocaleDateString("en-US", { weekday: "long" }) + " " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

function capitalize(s) {
  return s.split(" ").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
}

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
    link.classList.add("active");
  });
});

function switchUnit(u) {
  if (currentUnit === u) return;
  currentUnit = u;
  document.getElementById("unitC").classList.toggle("active", u === "C");
  document.getElementById("unitF").classList.toggle("active", u === "F");
  if (rawData && forecastData) renderAll();
}

function switchChart(type, btn) {
  activeChart = type;
  document.querySelectorAll(".wtab").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  buildChart();
}

async function fetchWeather() {
  const city = document.getElementById("cityInput").value.trim();
  if (!city) return;

  const btn = document.getElementById("searchBtn");
  btn.disabled = true;
  btn.innerHTML = `<span class="loader"></span>Searching…`;

  document.getElementById("weatherPanel").style.display = "none";
  document.getElementById("errorCard").style.display    = "none";

  try {
    const [resCur, resFc] = await Promise.all([
      fetch(`${BASE_CUR}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
      fetch(`${BASE_FC}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`)
    ]);

    if (!resCur.ok) { const e = await resCur.json().catch(()=>({})); throw new Error(e.message || `HTTP ${resCur.status}`); }
    if (!resFc.ok)  { const e = await resFc.json().catch(()=>({}));  throw new Error(e.message || `HTTP ${resFc.status}`); }

    rawData      = await resCur.json();
    forecastData = await resFc.json();

    renderAll();
    document.getElementById("weatherPanel").style.display = "block";

    if (window.innerWidth < 900) {
      document.getElementById("forecast").scrollIntoView({ behavior: "smooth", block: "start" });
    }

  } catch (err) {
    document.getElementById("errMsg").textContent      = err.message;
    document.getElementById("errorCard").style.display = "block";
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>Search`;
  }
}

function renderAll() {
  renderCurrent();
  buildChart();
  buildHourlyRow();
  buildDaily();
}

function renderCurrent() {
  const d = rawData;
  document.getElementById("curIcon").textContent      = weatherEmoji(d.weather[0].id);
  document.getElementById("curTemp").textContent      = disp(d.main.temp) + uLabel();
  document.getElementById("curCondition").textContent = capitalize(d.weather[0].description);
  document.getElementById("curLocation").textContent  = `${d.name}, ${d.sys.country}`;
  document.getElementById("curDatetime").textContent  = formatDatetime(d.dt);
  document.getElementById("curHumidity").textContent  = d.main.humidity + "%";
  document.getElementById("curWind").textContent      = (d.wind.speed * 3.6).toFixed(0) + " km/h";
  document.getElementById("curFeels").textContent     = disp(d.main.feels_like) + uLabel();
  document.getElementById("curVis").textContent       = ((d.visibility || 10000) / 1000).toFixed(1) + " km";
  document.getElementById("curPressure").textContent  = d.main.pressure + " hPa";
  document.getElementById("curPrecip").textContent    = d.rain ? (d.rain["1h"] || 0) + " mm" : "0 mm";
}

function buildChart() {
  const pts = forecastData.list.slice(0, 9);
  let values, borderColor, bgColor, yLabel;

  if (activeChart === "temp") {
    values = pts.map(p => disp(p.main.temp));
    borderColor = "#e6a817"; bgColor = "rgba(230,168,23,.20)"; yLabel = uLabel();
  } else if (activeChart === "precip") {
    values = pts.map(p => +(p.rain?.["3h"] || 0).toFixed(1));
    borderColor = "#38bdf8"; bgColor = "rgba(56,189,248,.18)"; yLabel = "mm";
  } else {
    values = pts.map(p => +(p.wind.speed * 3.6).toFixed(1));
    borderColor = "#34d399"; bgColor = "rgba(52,211,153,.18)"; yLabel = "km/h";
  }

  const ctx = document.getElementById("forecastChart").getContext("2d");
  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: pts.map(() => ""),
      datasets: [{
        data: values, borderColor, borderWidth: 2.5,
        pointRadius: 0, pointHoverRadius: 5,
        pointHoverBackgroundColor: borderColor,
        fill: true, backgroundColor: bgColor, tension: 0.45,
      }]
    },
    plugins: [{
      id: "valLabels",
      afterDatasetsDraw(chart) {
        const { ctx, data, scales } = chart;
        data.datasets[0].data.forEach((val, i) => {
          const x = scales.x.getPixelForValue(i);
          const y = scales.y.getPixelForValue(val);
          ctx.save();
          ctx.font = "600 11px Inter, sans-serif";
          ctx.fillStyle = "#fff";
          ctx.textAlign = "center";
          ctx.fillText(val, x, y - 8);
          ctx.restore();
        });
      }
    }],
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 350 },
      layout: { padding: { top: 26, left: 8, right: 8, bottom: 0 } },
      scales: { x: { display: false }, y: { display: false, grace: "18%" } },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: c => `${c.parsed.y} ${yLabel}` } }
      }
    }
  });
}

function buildHourlyRow() {
  const pts = forecastData.list.slice(0, 9);
  document.getElementById("hourlyRow").innerHTML =
    pts.map(p => `<span>${formatHour(p.dt)}</span>`).join("");
}

function buildDaily() {
  const byDay = {};
  forecastData.list.forEach(p => {
    const key = new Date(p.dt * 1000).toDateString();
    if (!byDay[key]) byDay[key] = { dt: p.dt, temps: [], ids: [] };
    byDay[key].temps.push(p.main.temp);
    byDay[key].ids.push(p.weather[0].id);
  });

  const days = Object.values(byDay).slice(0, 8);
  document.getElementById("dailyRow").innerHTML = days.map((day, i) => {
    const hi   = disp(Math.max(...day.temps));
    const lo   = disp(Math.min(...day.temps));
    const id   = day.ids[Math.floor(day.ids.length / 2)];
    const name = i === 0
      ? "Today"
      : new Date(day.dt * 1000).toLocaleDateString("en-US", { weekday: "short" });
    return `
      <div class="day-card ${i === 0 ? "active-day" : ""}" onclick="selectDay(this)">
        <div class="day-name">${name}</div>
        <div class="day-icon">${weatherEmoji(id)}</div>
        <div><span class="day-hi">${hi}°</span><span class="day-lo">${lo}°</span></div>
      </div>`;
  }).join("");
}

function selectDay(el) {
  document.querySelectorAll(".day-card").forEach(c => c.classList.remove("active-day"));
  el.classList.add("active-day");
}

document.getElementById("cityInput").addEventListener("keydown", e => {
  if (e.key === "Enter") fetchWeather();
});