// Henter SSBs prisindeks for brukte boliger (tabell 07221, www.ssb.no/api)
// for Oslo med Bærum, blokkleiligheter. Brukes til å justere estimerte
// kvadratmeterpriser (baseline 2025K4) til siste publiserte kvartal.

import { PRICE_BASELINE_QUARTER } from "./areas.js";
import { indexFactor } from "./logic.js";

const SSB_URL = "https://data.ssb.no/api/v0/no/table/07221";

// Indeksverdi for baseline-kvartalet, hentet fra samme tabell.
// Brukes også som reserve hvis API-et er nede.
const BASELINE_INDEX = 172.9;

export async function fetchPriceAdjustment() {
  const query = {
    query: [
      { code: "Region", selection: { filter: "item", values: ["001"] } }, // Oslo med Bærum
      { code: "Boligtype", selection: { filter: "item", values: ["03"] } }, // Blokkleiligheter
      { code: "ContentsCode", selection: { filter: "item", values: ["Boligindeks"] } },
      { code: "Tid", selection: { filter: "top", values: ["6"] } },
    ],
    response: { format: "json-stat2" },
  };

  try {
    const res = await fetch(SSB_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(query),
    });
    if (!res.ok) throw new Error(`SSB svarte ${res.status}`);
    const data = await res.json();

    const quarters = Object.keys(data.dimension.Tid.category.index);
    const values = data.value;
    // Siste kvartal med publisert verdi.
    let latestQuarter = null;
    let latestValue = null;
    for (let i = values.length - 1; i >= 0; i--) {
      if (values[i] != null) {
        latestQuarter = quarters[i];
        latestValue = values[i];
        break;
      }
    }
    const baselineIdx = quarters.indexOf(PRICE_BASELINE_QUARTER);
    const baseline = baselineIdx >= 0 && values[baselineIdx] != null
      ? values[baselineIdx]
      : BASELINE_INDEX;

    return {
      factor: indexFactor(latestValue, baseline),
      quarter: latestQuarter,
      fromSsb: latestValue != null,
    };
  } catch {
    return { factor: 1, quarter: PRICE_BASELINE_QUARTER, fromSsb: false };
  }
}
