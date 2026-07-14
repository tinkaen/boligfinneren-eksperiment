---
name: utvid-boligfinneren
description: "Generell arbeidsmåte for å legge til eller endre en funksjon i Boligfinneren uten å bryte arkitekturen (ren logikk i logic.js, testdekning, feilhåndtering per område). Bruk denne skillen når noen ber om en ny funksjon, en UI-endring, en ny filtreringsregel, eller en generell kodeendring i appen som ikke dekkes av de mer spesifikke skillene (entur-data, legg-til-boligomrade, bytt-by, oppdater-prisbaseline)."
---

# Legge til en funksjon i Boligfinneren

Boligfinneren har ingen bygg-steg, ingen rammeverk og nesten ingen
automatiske tester utenom `logic.js`. Det som holder kodebasen ryddig over
tid er ikke verktøy, men et par konsekvent fulgte mønstre. Denne skillen
finnes for å holde de mønstrene ved like når noen (deg eller brukeren) legger
til noe nytt.

## Før du skriver kode

Sjekk om oppgaven faktisk hører hjemme i en av de mer spesifikke skillene
først:
- Involverer den reisetid, holdeplasser eller sanntid? → `entur-data`
- Legger den til/endrer et boligområde eller pris? → `legg-til-boligomrade`
- Handler den om å støtte en ny by? → `bytt-by`
- Handler den om å oppdatere prisindeksen? → `oppdater-prisbaseline`

Denne skillen er for alt annet: nye filtre, ny sortering, nye visningsfelt,
UI-endringer, nye beregninger.

## Arkitekturregelen som betyr mest

All logikk som kan uttrykkes som en ren funksjon – tar inn data, returnerer
et resultat, ingen `fetch`, ingen DOM – skal ligge i `src/js/logic.js`. Dette
gjelder prisberegning, filtrering, sortering, tidsberegning, formatering.
Grunnen: `logic.js` er den eneste fila med automatiske tester
(`test/logic.test.mjs`), og det er der en fremtidig endring trygt kan
verifiseres uten å starte dev-serveren og klikke gjennom UI-et manuelt.

Så: hvis du legger til en ny filtreringsregel eller beregning, spør deg selv
"kan denne skrives som en funksjon uten nettverk eller DOM?" – i så fall hører
den hjemme i `logic.js`, ikke i `app.js`.

`app.js`, `entur.js` og `ssb.js` skal forbli tynne: de henter data og kaller
funksjoner fra `logic.js`, men inneholder ikke selv forretningsregler.

## Når du endrer eller legger til noe i logic.js

Oppdater `test/logic.test.mjs` i samme endring – ikke som en separat
oppfølging. Se på eksisterende tester i fila som mal for stil (enkle
`assert.equal`/`assert.deepEqual`-kall, norsk beskrivelse av hva testen
sjekker). Kjør `npm test` før du er ferdig.

## Feilhåndteringsmønsteret

Et enkelt API-kall eller ett boligområde som feiler skal aldri velte hele
søket – se `try/catch`-en rundt `findTrips` i `app.js` som eksempel. Følg
samme mønster for nye nettverkskall: fang feilen lokalt, la resten av
søket fortsette, og vis eventuelt en generell feilmelding i `status`-teksten
fremfor å la hele appen krasje eller henge.

## Avhengigheter og rammeverk

Ikke legg til et npm-bibliotek, en bundler eller et frontend-rammeverk uten
å spørre brukeren først, selv om oppgaven ville vært raskere å løse med ett.
Boligfinneren er bevisst holdt som ren HTML/CSS/JS uten bygg-steg – dette er
en uttalt prioritet, ikke en forglemmelse.

## Verifisering

Det finnes ingen ende-til-ende-tester. Etter en endring: kjør `npm test`
(dekker `logic.js`), og verifiser resten manuelt med `npm run dev` – gjør et
faktisk søk i nettleseren og se at resultatet gir mening.
