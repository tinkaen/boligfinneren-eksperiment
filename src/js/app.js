import { areas } from "./areas.js";
import { geocode, findTrips, mapWithConcurrency } from "./entur.js";
import { fetchPriceAdjustment } from "./ssb.js";
import {
  typicalPrice,
  withinBudget,
  withinTime,
  sortResults,
  bestPattern,
  formatMinutes,
  formatKr,
  formatTime,
  nextWeekdayMorning,
} from "./logic.js";

const form = document.getElementById("search-form");
const destinationInput = document.getElementById("destination");
const suggestionsEl = document.getElementById("suggestions");
const maxMinutesInput = document.getElementById("max-minutes");
const budgetInput = document.getElementById("budget");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const priceNoteEl = document.getElementById("price-note");

let selectedDestination = null;
let priceAdjustment = { factor: 1, quarter: "2025K4", fromSsb: false };

const MODE_LABELS = {
  foot: { icon: "🚶", label: "Gange" },
  bus: { icon: "🚌", label: "Buss" },
  tram: { icon: "🚋", label: "Trikk" },
  metro: { icon: "🚇", label: "T-bane" },
  rail: { icon: "🚆", label: "Tog" },
  water: { icon: "⛴️", label: "Båt" },
};

// ---------- Autofullføring av reisemål ----------

let debounceTimer = null;
destinationInput.addEventListener("input", () => {
  selectedDestination = null;
  clearTimeout(debounceTimer);
  const text = destinationInput.value.trim();
  if (text.length < 2) {
    suggestionsEl.hidden = true;
    return;
  }
  debounceTimer = setTimeout(async () => {
    try {
      const hits = await geocode(text);
      renderSuggestions(hits);
    } catch {
      suggestionsEl.hidden = true;
    }
  }, 250);
});

document.addEventListener("click", (e) => {
  if (!suggestionsEl.contains(e.target) && e.target !== destinationInput) {
    suggestionsEl.hidden = true;
  }
});

function renderSuggestions(hits) {
  suggestionsEl.innerHTML = "";
  if (!hits.length) {
    suggestionsEl.hidden = true;
    return;
  }
  for (const hit of hits) {
    const li = document.createElement("li");
    li.textContent = hit.label;
    li.addEventListener("click", () => {
      selectedDestination = hit;
      destinationInput.value = hit.label;
      suggestionsEl.hidden = true;
    });
    suggestionsEl.appendChild(li);
  }
  suggestionsEl.hidden = false;
}

// ---------- Søk ----------

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const maxMinutes = Number(maxMinutesInput.value);
  const budgetKr = Number(budgetInput.value) * 1_000_000;
  if (!destinationInput.value.trim() || !maxMinutes || !budgetKr) return;

  resultsEl.innerHTML = "";
  setStatus("Finner reisemålet …", true);

  try {
    let destination = selectedDestination;
    if (!destination) {
      const hits = await geocode(destinationInput.value.trim(), 1);
      if (!hits.length) {
        setStatus(`Fant ikke stedet «${destinationInput.value.trim()}».`);
        return;
      }
      destination = hits[0];
    }

    // Filtrer på budsjett først – sparer reisesøk for områder som uansett ryker.
    const candidates = areas.filter((a) =>
      withinBudget(a, budgetKr, priceAdjustment.factor)
    );
    if (!candidates.length) {
      setStatus("Ingen boligområder har typiske priser innenfor budsjettet. Prøv et høyere budsjett.");
      return;
    }

    const departure = nextWeekdayMorning();
    let done = 0;
    setStatus(`Sjekker reisetid fra ${candidates.length} boligområder …`, true);

    const checked = await mapWithConcurrency(candidates, 6, async (area) => {
      let pattern = null;
      try {
        pattern = bestPattern(await findTrips(area.stop, destination, departure));
      } catch {
        // Enkeltfeil mot API-et skal ikke velte hele søket.
      }
      done++;
      setStatus(`Sjekker reisetid … ${done}/${candidates.length}`, true);
      if (!pattern || !withinTime(pattern.duration, maxMinutes)) return null;
      return {
        area,
        price: typicalPrice(area.sqmPrice, priceAdjustment.factor),
        durationSeconds: pattern.duration,
        pattern,
      };
    });

    const results = sortResults(checked.filter(Boolean));
    renderResults(results, destination, maxMinutes);
  } catch (err) {
    setStatus(`Noe gikk galt: ${err.message}`);
  }
});

function setStatus(text, busy = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("busy", busy);
}

// ---------- Resultater ----------

function renderResults(results, destination, maxMinutes) {
  if (!results.length) {
    setStatus(
      `Ingen boligområder innenfor budsjettet har et stoppested med reisetid under ${maxMinutes} min til ${destination.label}.`
    );
    return;
  }
  setStatus(
    `${results.length} boligområder oppfyller kravene – billigst øverst.`
  );

  resultsEl.innerHTML = "";
  results.forEach((r, i) => {
    resultsEl.appendChild(renderCard(r, destination, i === 0));
  });
}

function renderCard({ area, price, durationSeconds, pattern }, destination, cheapest) {
  const card = document.createElement("article");
  card.className = "card" + (cheapest ? " cheapest" : "");

  const header = document.createElement("div");
  header.className = "card-header";
  header.innerHTML = `
    <div>
      <h2>${area.name}${cheapest ? ' <span class="badge">💰 Billigst</span>' : ""}</h2>
      <p class="stop">Fra stoppested: ${area.stop.name}</p>
    </div>
    <div class="card-numbers">
      <p class="price">${formatKr(price)}</p>
      <p class="duration">🕐 ${formatMinutes(durationSeconds)}</p>
    </div>`;

  const meta = document.createElement("p");
  meta.className = "meta";
  meta.textContent = `Typisk 2-roms (55 m²) · ca. ${area.sqmPrice.toLocaleString("no-NO")} kr/m²`;

  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = `Vis reiserute til ${destination.label}`;
  details.appendChild(summary);
  details.appendChild(renderRoute(pattern));

  card.append(header, meta, details);
  return card;
}

function renderRoute(pattern) {
  const ol = document.createElement("ol");
  ol.className = "route";
  for (const leg of pattern.legs) {
    const mode = MODE_LABELS[leg.mode] ?? { icon: "🚌", label: leg.mode };
    const li = document.createElement("li");

    const icon = document.createElement("span");
    icon.className = "mode-icon";
    icon.textContent = mode.icon;

    // API-data (stoppestedsnavn, linjenummer) settes med textContent,
    // aldri innerHTML, så uventede tegn ikke tolkes som HTML.
    const line = document.createElement("strong");
    line.textContent = leg.line?.publicCode
      ? `${mode.label} ${leg.line.publicCode}`
      : mode.label;

    const legTime = document.createElement("span");
    legTime.className = "leg-time";
    legTime.textContent = `${formatTime(leg.expectedStartTime)}–${formatTime(leg.expectedEndTime)} (${formatMinutes(leg.duration)})`;

    const text = document.createElement("span");
    text.append(line, ` fra ${leg.fromPlace.name} til ${leg.toPlace.name} `, legTime);

    li.append(icon, text);
    ol.appendChild(li);
  }
  const total = document.createElement("li");
  total.className = "route-total";
  total.textContent = `Totalt ${formatMinutes(pattern.duration)} · avgang ${formatTime(pattern.expectedStartTime)}`;
  ol.appendChild(total);
  return ol;
}

// ---------- Init ----------

(async function init() {
  priceAdjustment = await fetchPriceAdjustment();
  priceNoteEl.textContent = priceAdjustment.fromSsb
    ? `Prisestimater justert med SSBs boligprisindeks for Oslo (${priceAdjustment.quarter}). Reisetider fra Entur, neste hverdag kl. 08.`
    : "Fikk ikke kontakt med SSB – viser prisestimater uten indeksjustering. Reisetider fra Entur, neste hverdag kl. 08.";
})();
