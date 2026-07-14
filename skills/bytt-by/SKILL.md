---
name: bytt-by
description: "Tilpass Boligfinneren til en annen by eller region enn Oslo. Bruk denne skillen når noen ber om å 'gjøre appen for Bergen/Trondheim/Stavanger', støtte flere byer samtidig, eller sier at geocoder-søket/prisdataen er feil vektet mot Oslo."
---

# Utvide Boligfinneren til en annen by

Oslo er hardkodet tre steder i kodebasen. Alle tre må endres sammen for at
en ny by skal fungere – å bare endre én av dem gir stille feil (f.eks. treff
fra feil by i søket, eller en prisjustering som gjelder feil region).

## De tre stedene

1. **Geocoder-vekting** – `focus.point.lat`/`focus.point.lon` i
   `src/js/entur.js` (`geocode`-funksjonen). Dette er ikke et hardt filter –
   Enturs Geocoder søker i hele Norge – men uten riktig `focus.point` for
   den nye byen vil søkeresultatene ofte prioritere Oslo-treff foran
   relevante treff i den nye byen. Sett `focus.point` til sentrum av den nye
   byen.
2. **SSB-regionkode** – `src/js/ssb.js`, `Region`-filteret i spørringen mot
   tabell 07221. Koden "001" betyr i dag Oslo med Bærum. **Ikke gjett en ny
   kode** – slå opp riktig regionkode for målbyen ved å hente
   metadata for tabellen (f.eks. `GET https://data.ssb.no/api/v0/no/table/07221`
   uten body, eller se tabellens dokumentasjon på ssb.no) og finn koden som
   matcher byen/regionen du vil bruke. Noen mindre byer finnes kanskje ikke
   som egen kategori i akkurat denne tabellen – si ifra til brukeren hvis så
   er tilfelle, fremfor å velge nærmeste kode og late som den er riktig.
3. **Ny `areas`-liste** – bygg en tilsvarende liste over boligområder for
   den nye byen i en egen fil (eller ved å bytte ut `src/js/areas.js`), med
   ekte, verifiserte NSR-stoppesteder. Bruk `entur-data`- og
   `legg-til-boligomrade`-skillene for fremgangsmåten per område – samme
   krav om verifisert stoppested-ID gjelder uansett by.

## Skal appen støtte flere byer samtidig?

Hvis målet er å velge by i UI-et (ikke bare bytte ut Oslo), er dette en
større arkitekturendring enn de tre punktene over: `areas.js` må bli en
by→områder-struktur, `focus.point` og SSB-regionkode må velges dynamisk ut
fra valgt by, og `app.js` trenger et by-valg i skjemaet. Ikke gjør denne
utvidelsen stilltiende – bekreft med brukeren at det er dette de vil ha,
siden det er en god del mer arbeid enn å bytte ut én by med en annen.

## Verifisering

Kjør `npm test` (uendret – `logic.js` er by-agnostisk og trenger ingen
endring). Verifiser manuelt med `npm run dev`: søk med et reisemål i den
nye byen og sjekk at stedsforslag, reisetider og priser gir mening.
