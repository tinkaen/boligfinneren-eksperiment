# Boligfinneren

## Hva dette er

Et lite web-eksperiment som hjelper folk å finne boligområder i Oslo som er
innenfor budsjettet *og* har kort kollektivreise til et sted de må reise til
ofte (f.eks. jobb). Brukeren skriver inn reisemål, maks reisetid (min) og
budsjett (mill. kr), og appen viser boligområder som oppfyller begge krav,
billigst først, med reiserute.

Status: fungerende prototype, ikke produksjonssatt. Ingen brukerkontoer,
ingen database, ingen bygg-steg – kjøres direkte som statiske filer.

## Arkitektur og dataflyt

`app.js` er dirigenten og eneste fil som rører DOM-en:

1. Bruker skriver reisemål → `entur.js` (`geocode`) henter stedsforslag fra
   Enturs Geocoder API (debounce 250ms).
2. Ved søk: `logic.js` (`withinBudget`) filtrerer `areas.js`-lista på pris
   *først* – billigst mulig filter før vi bruker API-kall på reisetid.
3. For hvert gjenværende område: `entur.js` (`findTrips`) spør Journey
   Planner v3 (GraphQL) om reisemønster neste hverdag kl. 08 (`nextWeekdayMorning`
   i `logic.js`). Kjøres med maks 6 samtidige kall (`mapWithConcurrency`) for
   å ikke overbelaste API-et.
4. `logic.js` (`bestPattern`, `withinTime`) plukker raskeste rute og filtrerer
   på maks reisetid.
5. Pris justeres med faktor fra `ssb.js` (`fetchPriceAdjustment`), som henter
   siste boligprisindeks fra SSB og skalerer estimatene i `areas.js` (baseline
   2025K4) opp/ned.
6. `logic.js` (`sortResults`) sorterer billigst først, deretter kortest reise.
7. `app.js` rendrer kort med pris, reisetid og utfoldbar reiserute.

Kjerneprinsipp: all ren logikk (prisberegning, sortering, tidsfiltrering,
formatering) ligger i `logic.js` uten nettverk eller DOM, nettopp for at den
skal være testbar med `npm test`. Nettverkskall og DOM-manipulasjon er
bevisst holdt utenfor `logic.js` – ikke legg forretningsregler i `app.js`,
`entur.js` eller `ssb.js`.

## Mappestruktur

```
src/
  index.html       – markup, ett skjema, ingen andre sider
  css/style.css     – ren CSS, CSS-variabler i :root for farger/radius
  js/
    app.js          – DOM, event-håndtering, rendring (eneste fil som rører DOM)
    entur.js        – klient mot Entur Geocoder + Journey Planner
    ssb.js          – klient mot SSB boligprisindeks
    areas.js        – statisk liste over boligområder + stoppested + kvm-pris
    logic.js        – ren forretningslogikk, ingen nettverk/DOM
test/
  logic.test.mjs    – tester kun logic.js (node:test, ingen testrammeverk)
tools/
  dev-server.mjs    – enkel statisk server uten avhengigheter, port 5173
```

## Kom i gang

```
npm install
npm run dev     # start dev-server på http://localhost:5173
npm test        # kjør logic.test.mjs (node --test)
```

Ingen bygg-steg. `npm install` trengs strengt tatt ikke (ingen
avhengigheter i package.json), men kjør den likevel for konsistens.
Krever Node 18+ (bruker native `node:test` og ES-moduler); testet med
Node 22.

Ingen `.env` eller secrets trengs – begge API-ene (Entur, SSB) er åpne og
krever ingen nøkkel. `PORT`-miljøvariabel kan valgfritt overstyre
dev-server-porten (default 5173).

## Tech stack

- Rent HTML/CSS/JS, ingen rammeverk, ingen bundler, ingen npm-avhengigheter.
- Reisedata: [Entur Journey Planner v3](https://developer.entur.no) (GraphQL)
  + Geocoder v2 (autofullføring). Krever header `ET-Client-Name` (satt til
  `tinka-boligfinneren` i `entur.js`) men ingen API-nøkkel.
- Boligprisdata: [SSB tabell 07221](https://www.ssb.no/api) (JSON-stat2),
  Oslo/Bærum, blokkleiligheter.

## Kjente begrensninger

- `areas.js` er en hardkodet liste med 42 Oslo-områder og manuelt anslåtte
  kvm-priser (ikke fra noen prisdatabase) – dette er den største svakheten
  og det mest sannsynlige stedet noen vil ønske å forbedre.
- Kun Oslo støttes. Geocoder-søket er vektet mot Oslo sentrum
  (`focus.point`), og SSB-spørringen er hardkodet til region "001"
  (Oslo med Bærum) i `ssb.js`.
- Prisbaseline (2025K4) er hardkodet i `areas.js` og `ssb.js`
  (`BASELINE_INDEX = 172.9` er reserveverdi hvis SSB-kallet feiler).
- Ingen caching – hvert søk gjør et fullt sett med API-kall på nytt.
- Ingen retry-logikk ved API-feil; enkeltfeil mot Entur svelges stille
  (se try/catch i `app.js`) slik at ett dødt område ikke velter hele søket.
- `entur.js`, `ssb.js` og `app.js` har ingen automatiske tester – kun
  `logic.js` er testdekket. Manuell verifisering skjer via `npm run dev`.
- Ingen tilgjengelighetstesting utover grunnleggende `aria-live`/`role="status"`.

## Konvensjoner

- Kommentarer og brukertekst er på norsk (bokmål).
- Forretningslogikk (alt som kan testes uten nettverk/DOM) hører hjemme i
  `logic.js` – hold `app.js`, `entur.js`, `ssb.js` tynne.
- Feil håndteres slik at enkeltfeil (ett API-kall, ett område) ikke stopper
  resten av søket – følg samme mønster ved nye tillegg.
- Ikke bytt rammeverk eller legg til store avhengigheter uten å spørre
  først.
- Når du forklarer eller oppsummerer en endring for brukeren (i chatten,
  ikke i kode): forklar først *hva det betyr for appen* i vanlig språk
  ("nå viser appen barnehager nær hvert boligområde"), ikke bare hvilke
  filer eller funksjoner som ble endret. Unngå eller forklar kort teknisk
  sjargong (API, CORS, "ren funksjon" osv.) i stedet for å bruke det uten
  forklaring. Tekniske detaljer (filnavn, funksjonsnavn) kan tas med som
  støtte etterpå, men skal ikke være hovedbudskapet – brukeren er ikke
  nødvendigvis teknisk. Selve koden, kommentarer og denne fila skal
  fortsatt være presise og tekniske der det trengs.


## Vanlige utvidelsespunkter

- **Legge til/endre boligområder eller priser** → `src/js/areas.js`. Hvert
  område trenger et reelt NSR-stoppested (`NSR:StopPlace:...`) fra Enturs
  stoppestedsregister for at reisesøk skal fungere.
- **Legge til nytt transportmiddel-ikon** → `MODE_LABELS` i `src/js/app.js`.
- **Endre hvilken avreisetid som brukes** → `nextWeekdayMorning` i
  `src/js/logic.js`.
- **Endre sorteringsrekkefølge på resultater** → `sortResults` i
  `src/js/logic.js` (har egen test, oppdater testen samtidig).
- **Støtte en annen by enn Oslo** → krever endring tre steder: `focus.point`
  i `entur.js` (geocoder-vekting), region-koden i `ssb.js` (per nå "001"),
  og en ny `areas`-liste med reelle stoppesteder for byen.
- **Justere hvor mange samtidige API-kall som gjøres** → `limit`-parameter
  til `mapWithConcurrency` i `app.js` (per nå 6).

## Skills

`skills/` inneholder Claude-skills for de vanligste videreutviklings-
oppgavene på Boligfinneren. Bruk dem fremfor å improvisere:

- `entur-data` – håndhever at all reise-/stoppested-/sanntidsdata kommer fra
  Enturs åpne API-er, aldri hardkodet eller gjettet. Relevant for enhver
  endring som rører reisetid, holdeplasser eller sanntidsavganger.
- `legg-til-boligomrade` – legge til, fjerne eller oppdatere et område i
  `areas.js` med et verifisert NSR-stoppested.
- `bytt-by` – tilpasse appen til en annen by enn Oslo (de tre stedene som må
  endres sammen: geocoder-vekting, SSB-regionkode, ny `areas`-liste).
- `utvid-boligfinneren` – generelt mønster for nye funksjoner: ren logikk i
  `logic.js`, testdekning, feilhåndtering per område, ingen nye
  avhengigheter uten å spørre.
- `oppdater-prisbaseline` – oppdatere prisindeks-baseline i `areas.js`/
  `ssb.js`, inkludert avveiningen rundt om `sqmPrice`-anslagene må skaleres.
- `caveman` – ultra-komprimert svarstil (droppe fyllord, artikler, høflighetsfraser)
  for kortere svar i chatten. Rører ikke kode/kommentarer/commits/PR-tekst, som
  fortsatt skal skrives normalt. **Auto-aktivert:** denne skal brukes som
  standard svarstil i chatten uten at brukeren trenger å be om det eksplisitt.
  Skru av med "stopp caveman" / "normal modus".
## Testing

`npm test` kjører `test/logic.test.mjs` med Node sin innebygde testrunner
(ingen Jest/Vitest). Testene dekker prisberegning, budsjett-/tidsfilter,
sortering, formatering og avreisetidspunkt. Ved endringer i `logic.js`:
oppdater eller legg til tester i samme fil. Endringer i `app.js`, `entur.js`
eller `ssb.js` verifiseres manuelt via `npm run dev` – det finnes ingen
automatiserte tester for disse.
