// -------------------------
// Initialize map
// -------------------------
const map = L.map("map", { zoomControl: false }).setView([0, 20], 3);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 6,
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

L.control.zoom({ position: "bottomright" }).addTo(map);

// -------------------------
// Migration data
// -------------------------
const stages = [
  {
    id: 1,
    country: "Nigeria",
    lat: 9.082,
    lon: 8.675,
    title: "Early Bantu Origins",
    era: "2000–1500 BCE",
    text: "The Bantu people originated in the grasslands near the Benue and Cross rivers of present-day Nigeria and Cameroon. Here they developed agriculture, ironworking, and early village life."
  },
  {
    id: 2,
    country: "Cameroon",
    lat: 7.3697,
    lon: 12.3547,
    title: "First Expansion",
    era: "1500–1000 BCE",
    text: "From Nigeria, the Bantu moved into Cameroon, developing iron-smelting technology and adapting to new ecological zones."
  },
  {
    id: 3,
    country: "Congo",
    lat: -0.228,
    lon: 15.8277,
    title: "Congo Basin Expansion",
    era: "1000–500 BCE",
    text: "Bantu-speaking groups migrated into the dense Congo rainforests, spreading agriculture and iron tools along river routes."
  },
  {
    id: 4,
    country: "Angola",
    lat: -11.2027,
    lon: 17.8739,
    title: "Southern Spread",
    era: "500 BCE–0 CE",
    text: "Communities reached southern savannas, trading along rivers and establishing new settlements."
  },
  {
    id: 5,
    country: "Zambia",
    lat: -13.1339,
    lon: 27.8493,
    title: "Eastern Migration",
    era: "0–500 CE",
    text: "Groups moved eastward toward Zambia and Tanzania, blending with local cultures and sharing agricultural knowledge."
  },
  {
    id: 6,
    country: "Mozambique",
    lat: -18.6657,
    lon: 35.5296,
    title: "Iron and Trade Expansion",
    era: "500–1000 CE",
    text: "Communities established trade along the Zambezi and Indian Ocean coast, linking inland Africa to maritime routes."
  },
  {
    id: 7,
    country: "South Africa",
    lat: -30.5595,
    lon: 22.9375,
    title: "Final Settlements",
    era: "1000–1500 CE",
    text: "Bantu peoples reached southern Africa, founding kingdoms like Mapungubwe and influencing the rise of Great Zimbabwe."
  }
];

// -------------------------
// UI elements
// -------------------------
const originSelect = document.getElementById("origin");
const destinationSelect = document.getElementById("destination");
const timeline = document.getElementById("timeline");
const stageCard = document.getElementById("stageCard");

// Populate dropdowns
stages.forEach((s) => {
  const optA = document.createElement("option");
  optA.value = s.country;
  optA.textContent = s.country;
  originSelect.appendChild(optA);

  const optB = document.createElement("option");
  optB.value = s.country;
  optB.textContent = s.country;
  destinationSelect.appendChild(optB);
});

// -------------------------
// Map markers
// -------------------------
let stageMarkers = [];

stages.forEach((stage) => {
  const marker = L.circleMarker([stage.lat, stage.lon], {
    radius: 7,
    color: "#ffb703",
    fillColor: "#fb8500",
    fillOpacity: 0.8,
  })
    .addTo(map)
    .bindPopup(`<b>${stage.title}</b><br><i>${stage.era}</i><br>${stage.text}`);

  stageMarkers.push({ id: stage.id, marker });
});

function getStageById(id) {
  return stages.find((s) => s.id === id);
}

// -------------------------
// Timeline control
// -------------------------
timeline.max = stages.length;

function updateTimeline(value) {
  const stage = getStageById(parseInt(value));
  if (!stage) return;

  map.flyTo([stage.lat, stage.lon], 5, { duration: 2 });
  stageCard.innerHTML = `
    <h3>${stage.title}</h3>
    <p class="muted">${stage.era}</p>
    <p>${stage.text}</p>
  `;
}

timeline.addEventListener("input", (e) => {
  updateTimeline(e.target.value);
});

// -------------------------
// Animated migration line
// -------------------------
let animatedSegment = null;

function drawAnimatedSegment(coords) {
  if (animatedSegment) map.removeLayer(animatedSegment);

  let index = 0;
  const line = L.polyline([], {
    color: "#ffb703",
    weight: 4,
    opacity: 0.8
  }).addTo(map);

  animatedSegment = line;
  const interval = setInterval(() => {
    if (index < coords.length) {
      line.addLatLng(coords[index]);
      index++;
    } else {
      clearInterval(interval);
    }
  }, 400);
}

// -------------------------
// Story mode (autoplay)
// -------------------------
let storyPlaying = false;

async function playStory() {
  if (storyPlaying) return;
  storyPlaying = true;
  document.getElementById("storyBtn").disabled = true;

  for (let i = 1; i <= stages.length; i++) {
    if (!storyPlaying) break;

    timeline.value = i;
    updateTimeline(i);

    const current = getStageById(i);
    const marker = stageMarkers.find((sm) => sm.id === i).marker;

    map.flyTo([current.lat, current.lon], 5, { duration: 2 });
    marker.openPopup();
    stageCard.innerHTML = `<h3>${current.title}</h3><p class="muted">${current.era}</p><p>${current.text}</p>`;

    if (i > 1) {
      const prev = getStageById(i - 1);
      drawAnimatedSegment([[prev.lat, prev.lon], [current.lat, current.lon]]);
    }

    await new Promise((resolve) => setTimeout(resolve, 7000)); // slower popup transition
  }

  document.getElementById("storyBtn").disabled = false;
  storyPlaying = false;
}

document.getElementById("storyBtn").addEventListener("click", playStory);
document.getElementById("pauseStoryBtn").addEventListener("click", () => {
  storyPlaying = false;
});

// -------------------------
// Distance & zoom controls + travel times
// -------------------------
const distanceEl = document.getElementById("distanceBox");
const zoomBtn = document.getElementById("zoomBtn");
const distanceBtn = document.getElementById("calcBtn");
const resetBtn = document.getElementById("resetBtn");

function getCountryData(name) {
  return stages.find((s) => s.country === name);
}

zoomBtn.addEventListener("click", () => {
  const originName = originSelect.value;
  const destName = destinationSelect.value;

  if (!originName || !destName || originName === destName) {
    alert("Please select two different countries.");
    return;
  }

  const origin = getCountryData(originName);
  const dest = getCountryData(destName);
  if (!origin || !dest) return;

  const bounds = L.latLngBounds([
    [origin.lat, origin.lon],
    [dest.lat, dest.lon],
  ]);
  map.flyToBounds(bounds, { padding: [100, 100], duration: 2 });

  drawAnimatedSegment([
    [origin.lat, origin.lon],
    [dest.lat, dest.lon],
  ]);
});

distanceBtn.addEventListener("click", () => {
  const originName = originSelect.value;
  const destName = destinationSelect.value;

  if (!originName || !destName || originName === destName) {
    alert("Please select two different countries.");
    return;
  }

  const origin = getCountryData(originName);
  const dest = getCountryData(destName);

  const R = 6371;
  const dLat = ((dest.lat - origin.lat) * Math.PI) / 180;
  const dLon = ((dest.lon - origin.lon) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(origin.lat * Math.PI / 180) *
      Math.cos(dest.lat * Math.PI / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  const speeds = { walk: 5, car: 80, train: 120, plane: 800, ship: 40 };
  const fmt = h => (h < 1 ? `${Math.round(h * 60)} min` : `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`);
  const times = Object.fromEntries(Object.entries(speeds).map(([m, s]) => [m, fmt(distance / s)]));

  distanceEl.innerHTML = `
    <p>🧭 Approx. <strong>${distance.toFixed(1)} km apart</strong></p>
    <p>🚶‍♂️ Walking: ${times.walk}</p>
    <p>🚗 Car: ${times.car}</p>
    <p>🚂 Train: ${times.train}</p>
    <p>✈️ Plane: ${times.plane}</p>
    <p>🚢 Ship: ${times.ship}</p>
  `;
  distanceEl.style.display = "block";
});

resetBtn.addEventListener("click", () => {
  map.flyTo([0, 20], 3, { duration: 2 });
  if (animatedSegment) map.removeLayer(animatedSegment);
  distanceEl.style.display = "none";
  originSelect.value = "";
  destinationSelect.value = "";
});

// -------------------------
// Idle auto-start (15s)
// -------------------------
let idleTimer;
function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!storyPlaying) playStory();
  }, 15000);
}
["mousemove", "mousedown", "keydown", "touchstart"].forEach(evt => window.addEventListener(evt, resetIdleTimer));
resetIdleTimer();
