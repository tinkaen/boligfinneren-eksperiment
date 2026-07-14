---
name: entur-data
description: "Håndhever at all reise-, stoppested- og sanntidsdata i Boligfinneren kommer fra Enturs åpne API-er (Geocoder, Journey Planner, Real-Time, NeTEx, Mobility) – aldri hardkodet, gjettet eller hentet fra andre leverandører. Bruk denne skillen alltid når noen ber om en ny funksjon som involverer reisetid, holdeplasser, sanntidsavganger, ruteinfo, bysykkel/sparkesykkel, eller når et nytt boligområde trenger et NSR-stoppested-ID. Trigges også hvis noen foreslår Google Maps, en hardkodet reisetid, eller å 'bare gjette' en stoppested-ID."
---

# Entur er eneste datakilde for reise og holdeplasser

Boligfinnerens hele verdiforslag er at reisetidene er ekte. Så snart noen
legger inn en oppdiktet reisetid, en gjettet `NSR:StopPlace:...`-ID, eller
bytter til en annen kartleverandør for én funksjon, slutter tallene i appen
å bety noe – og det er ikke noe man ser med det blotte øye, det ser like
troverdig ut. Derfor: enhver funksjon som involverer hvor noe ligger, hvor
lang tid det tar å reise dit, eller når neste avgang går, skal gå via en av
Enturs åpne API-er under. Ingen unntak, ingen "det holder sikkert" –
spør brukeren heller enn å gjette hvis noe er uklart.

## Hvilket Entur-API for hvilket behov

Appen bruker allerede to av disse (se `src/js/entur.js`). Legg til flere
etter samme mønster – egen funksjon per API-kall, `ET-Client-Name`-header
alltid med, ingen API-nøkkel nødvendig.

- **Stedsøk / autofullføring** → Geocoder v2
  (`https://api.entur.io/geocoder/v2/autocomplete`). Brukes allerede for
  reisemål og er riktig verktøy for å slå opp en holdeplass' NSR-ID fra et
  stedsnavn (se under).
- **Reisetid mellom to punkter** → Journey Planner v3 GraphQL
  (`https://api.entur.io/journey-planner/v3/graphql`), brukt allerede i
  `findTrips`. Inkluderer sanntid i seg selv – den beste rute-oppslaget for
  "hvor lang tid tar reisen".
- **Sanntids avgangstavle** ("neste avgang fra X akkurat nå", uavhengig av
  en reise) → Entur Real-Time / Anshar (SIRI-ET/VM). Dette er noe annet enn
  Journey Planner-spørringen appen bruker i dag – bruk dette kun hvis noen
  eksplisitt vil vise en avgangstavle, ikke for reisetidsberegning. Se
  https://developer.entur.org/pages-real-time-intro/ for gjeldende endepunkt
  før du implementerer, ikke gjett URL-en.
- **Statiske rute-/holdeplassdata i bulk** (f.eks. offline-bruk, eller å
  slå opp alle holdeplasser i en bydel på én gang) → NeTEx-datasettet, se
  https://developer.entur.org/stops-and-timetable-data/.
- **Bysykkel/sparkesykkel som transportmiddel** → Mobility/Lamassu
  (GBFS-baserte feeds). Relevant først når noen ber om å inkludere
  mikromobilitet som eget reisealternativ.

Er du usikker på hvilket API en ny funksjon trenger: still spørsmålet
"er dette en rute mellom to punkter, en avgangstavle, eller et bulk-oppslag?"
– svaret peker på riktig API over.

## Aldri gjett en NSR-ID

`NSR:StopPlace:58289` *ser* ut som et gyldig format, og en språkmodell kan
lett dikte opp et tall som følger mønsteret uten at det peker på noe ekte
sted. Det er den farligste feilen å gjøre her, fordi den er usynlig i koden
og bare feiler i praksis (feil eller manglende reiserute).

Verifiser alltid en ny stoppested-ID med et faktisk Geocoder-kall før den
havner i `areas.js` eller andre steder i koden:

```bash
curl -s "https://api.entur.io/geocoder/v2/autocomplete?text=Majorstuen&size=3&lang=no" \
  -H "ET-Client-Name: tinka-boligfinneren" | jq '.features[].properties | {id,label}'
```

Sjekk at `label` faktisk matcher stedet du mener, og bruk den returnerte
`id`-verdien ordrett – ikke skriv den om eller anta at nabo-holdeplasser
har fortløpende ID-er.

Hvis API-et ikke er tilgjengelig i miljøet du jobber i (ingen nettverkstilgang),
si det til brukeren og be dem verifisere manuelt på
https://developer.entur.org, i stedet for å levere en ID du ikke har
bekreftet.

## Ingen andre kartleverandører

Ikke introduser Google Maps, Mapbox Directions, OpenRouteService eller
lignende for noen del av reise- eller stedsdata, selv midlertidig "for å
teste noe raskt". Hvis Enturs API-er ikke dekker et behov, si ifra til
brukeren i stedet for å plugge inn en annen kilde stille.
