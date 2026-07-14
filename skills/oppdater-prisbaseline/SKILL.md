---
name: oppdater-prisbaseline
description: "Oppdater prisbaseline-kvartalet (PRICE_BASELINE_QUARTER/BASELINE_INDEX) som Boligfinnerens boligprisestimater justeres ut fra. Bruk denne skillen når noen sier baseline er utdatert, ber om å oppdatere prisindeksen, nevner at SSB har publisert nye tall, eller lurer på hvorfor prisene i appen virker feil/gamle."
---

# Oppdatere prisbaseline

Boligfinneren viser ikke rå kvadratmeterpriser fra `areas.js` direkte – den
justerer dem med en faktor fra SSBs boligprisindeks (`ssb.js`,
`fetchPriceAdjustment`), regnet som `siste indeks / baseline-indeks`. Å
oppdatere "baseline" betyr å flytte hvilket kvartal denne faktoren regnes
fra – og det er et sted man lett kan innføre en stille prisfeil hvis man
bare bytter ett tall.

## Hvorfor dette er lurt å gjøre av og til

`BASELINE_INDEX = 172.9` i `ssb.js` er en reserveverdi som brukes *kun* hvis
SSB-kallet feiler – i normal drift henter appen alltid indeksverdien for
`PRICE_BASELINE_QUARTER` på nytt fra SSB. Å oppdatere baseline handler altså
mest om å holde reserveverdien riktig og oppdatert, ikke om at appen er
"gal" i det daglige.

## Fremgangsmåte

1. **Finn siste publiserte kvartal og indeksverdi** fra SSB tabell 07221
   (samme spørring som i `fetchPriceAdjustment`, med `Region: 001`,
   `Boligtype: 03`). Ikke gjett tallet – hent det faktisk, f.eks. med samme
   POST-spørring appen selv bruker.
2. **Vurder om `sqmPrice`-tallene i `areas.js` trenger å skaleres.**
   Dette er den delen som lett glemmes: `sqmPrice`-verdiene ble opprinnelig
   anslått for det *gamle* baseline-kvartalet. Hvis du bare bytter
   `PRICE_BASELINE_QUARTER`/`BASELINE_INDEX` til et nyere kvartal uten å
   røre `sqmPrice`, vil `factor` bli 1.0 ved neste baseline-kvartal – men
   `sqmPrice` representerer fortsatt prisnivået fra det gamle kvartalet, så
   estimatene blir da for lave for det nye baseline-punktet. To gyldige
   løsninger:
   - **Enkel:** la `sqmPrice` stå urørt og bare oppdater baseline til et
     kvartal der du samtidig oppdaterer alle `sqmPrice`-anslagene manuelt
     (f.eks. ved en generell gjennomgang av prisene, jf.
     `legg-til-boligomrade`-skillen).
   - **Matematisk:** skaler hver `sqmPrice` med
     `nyBaselineIndeks / gammelBaselineIndeks` slik at de fortsatt
     representerer samme reelle prisnivå relativt til den nye baselinen.
   Spør brukeren hvilken de vil ha hvis det ikke er åpenbart – dette er en
   reell avveining, ikke bare et implementasjonsdetalj.
3. **Oppdater konstantene** to steder:
   - `PRICE_BASELINE_QUARTER` i `src/js/areas.js`
   - `BASELINE_INDEX` i `src/js/ssb.js` (reserveverdien for samme kvartal)
4. **Verifiser** med `npm run dev`: sjekk at `price-note`-teksten nederst i
   appen viser riktig kvartal, og at et par kjente områder gir rimelige
   priser før og etter endringen.

`logic.js` og testene trenger ikke endres av dette – `indexFactor` er
allerede generisk og tar imot hvilke som helst to indeksverdier.
