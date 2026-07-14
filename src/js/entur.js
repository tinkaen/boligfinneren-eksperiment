// Klient for Enturs åpne API-er (developer.entur.no).
// Geocoder v2 til stedsøk og Journey Planner v3 til reiseruter.

// Format {selskap}-{app}, jf. Enturs API-retningslinjer.
const CLIENT_NAME = "entur-boligfinneren";
const GEOCODER_URL = "https://api.entur.io/geocoder/v2/autocomplete";
const JOURNEY_PLANNER_URL = "https://api.entur.io/journey-planner/v3/graphql";

// Stedsøk med autofullføring. Returnerer [{id, label, lat, lon}].
export async function geocode(text, size = 5) {
  const url = new URL(GEOCODER_URL);
  url.searchParams.set("text", text);
  url.searchParams.set("size", String(size));
  url.searchParams.set("lang", "no");
  // Prioriter treff nær Oslo sentrum, der boligområdene ligger.
  url.searchParams.set("focus.point.lat", "59.9139");
  url.searchParams.set("focus.point.lon", "10.7522");

  const res = await fetch(url, { headers: { "ET-Client-Name": CLIENT_NAME } });
  if (!res.ok) throw new Error(`Geocoder svarte ${res.status}`);
  const data = await res.json();
  return (data.features ?? []).map((f) => ({
    id: f.properties.id,
    label: f.properties.label,
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
  }));
}

const TRIP_QUERY = `
query ($from: Location!, $to: Location!, $dateTime: DateTime) {
  trip(from: $from, to: $to, dateTime: $dateTime, numTripPatterns: 3) {
    tripPatterns {
      duration
      expectedStartTime
      expectedEndTime
      legs {
        mode
        duration
        distance
        expectedStartTime
        expectedEndTime
        line { publicCode name }
        fromPlace { name }
        toPlace { name }
      }
    }
  }
}`;

function toLocation(place) {
  // NSR-id gir mer presise ruter enn koordinater når vi har den.
  if (place.id?.startsWith("NSR:")) return { place: place.id };
  return { coordinates: { latitude: place.lat, longitude: place.lon } };
}

// Reisemønstre fra et sted til et annet på gitt tidspunkt.
export async function findTrips(from, to, dateTime) {
  const res = await fetch(JOURNEY_PLANNER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "ET-Client-Name": CLIENT_NAME,
    },
    body: JSON.stringify({
      query: TRIP_QUERY,
      variables: {
        from: toLocation(from),
        to: toLocation(to),
        dateTime: dateTime.toISOString(),
      },
    }),
  });
  if (!res.ok) throw new Error(`Journey Planner svarte ${res.status}`);
  const data = await res.json();
  if (data.errors?.length) throw new Error(data.errors[0].message);
  return data.data.trip.tripPatterns ?? [];
}

// Kjør oppgaver med begrenset samtidighet, så vi ikke hamrer API-et.
export async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker)
  );
  return results;
}
