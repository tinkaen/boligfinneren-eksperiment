// Ren forretningslogikk uten nettverk/DOM – testes med `npm test`.

// Typisk størrelse (m²) brukt til å regne om kvadratmeterpris til boligpris.
export const TYPICAL_SIZE_M2 = 55;

// Justeringsfaktor fra SSBs boligprisindeks: siste kvartal delt på baseline.
export function indexFactor(latestIndex, baselineIndex) {
  if (!latestIndex || !baselineIndex) return 1;
  return latestIndex / baselineIndex;
}

// Estimert pris for en typisk 2-roms i området, justert med indeksfaktoren.
export function typicalPrice(sqmPrice, factor = 1, sizeM2 = TYPICAL_SIZE_M2) {
  return Math.round((sqmPrice * factor * sizeM2) / 10000) * 10000;
}

// Et område kvalifiserer når typisk pris er innenfor budsjettet
// («boliger i den prisklassen og under»).
export function withinBudget(area, budgetKr, factor = 1) {
  return typicalPrice(area.sqmPrice, factor) <= budgetKr;
}

export function withinTime(durationSeconds, maxMinutes) {
  return durationSeconds <= maxMinutes * 60;
}

// Billigst først; ved lik pris kortest reisetid først.
export function sortResults(results) {
  return [...results].sort(
    (a, b) => a.price - b.price || a.durationSeconds - b.durationSeconds
  );
}

// Beste (raskeste) reisemønster fra Journey Planner.
export function bestPattern(patterns) {
  if (!patterns?.length) return null;
  return patterns.reduce((best, p) => (p.duration < best.duration ? p : best));
}

export function formatMinutes(seconds) {
  return `${Math.round(seconds / 60)} min`;
}

export function formatKr(kr) {
  if (kr >= 1_000_000) {
    const mill = kr / 1_000_000;
    const rounded = Math.round(mill * 10) / 10;
    return `${String(rounded).replace(".", ",")} mill. kr`;
  }
  return `${kr.toLocaleString("no-NO")} kr`;
}

export function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString("no-NO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Neste hverdag kl. 08:00 – representativt tidspunkt for arbeidsreise.
export function nextWeekdayMorning(now = new Date()) {
  const d = new Date(now);
  d.setHours(8, 0, 0, 0);
  do {
    d.setDate(d.getDate() + 1);
  } while (d.getDay() === 0 || d.getDay() === 6);
  return d;
}
