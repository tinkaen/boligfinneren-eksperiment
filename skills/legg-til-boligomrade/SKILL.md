---
name: legg-til-boligomrade
description: "Legg til, fjern eller oppdater et boligområde (navn, stoppested eller kvadratmeterpris) i Boligfinnerens `src/js/areas.js`. Bruk denne skillen når noen ber om å legge til et nytt Oslo-område/bydel i lista, oppdatere prisen for et eksisterende område, eller nevner areas.js, kvm-pris, eller 'appen finner ikke [sted]'."
---

# Legge til eller endre et boligområde

`areas.js` er en flat, manuelt vedlikeholdt liste – det finnes ingen
validering eller test som fanger opp feil her, så nøyaktighet ved innlegging
er det som avgjør om søket faktisk fungerer for det området.

## Fremgangsmåte

1. **Finn et ekte, verifisert NSR-stoppested for området.** Bruk
   `entur-data`-skillen for hvordan – i korte trekk: kall Entur Geocoder med
   stedsnavnet, og bruk `id`/`label` fra et treff du har bekreftet matcher
   riktig sted. Ikke gjenbruk en ID du husker eller antar.
   - Velg et stoppested som er representativt for området – helst et
     knutepunkt nær sentrum av bydelen, ikke i utkanten, siden dette er
     stoppestedet reisetiden regnes fra.
2. **Sett en estimert kvadratmeterpris (`sqmPrice`).** Dette er et manuelt
   anslag, ikke hentet fra noen prisdatabase (se "Kjente begrensninger" i
   CLAUDE.md) – bruk beste skjønn, gjerne sammenlignet med tilstøtende
   områder i lista som allerede har et anslag, eller offentlig tilgjengelige
   referansepunkter (f.eks. Eiendomsverdi/Finn.no-annonser) hvis brukeren gir
   det. Presiser overfor brukeren at tallet er et anslag, ikke en fasit.
3. **Legg til en ny rad i `areas`-arrayen** i samme format som resten:
   ```js
   { id: "kort-id", name: "Visningsnavn", stop: { id: "NSR:StopPlace:XXXXX", name: "Stoppestedsnavn", lat: 59.xxx, lon: 10.xxx }, sqmPrice: 90000 },
   ```
   - `id` er en kort, url-vennlig slug (kebab-case, ingen mellomrom/æøå).
   - `lat`/`lon` skal være koordinatene til stoppestedet, ikke et anslag –
     hent dem fra samme Geocoder-treff som ga deg NSR-ID-en.
   - Hold rekkefølgen i fila om du kan (den er grovt sortert etter pris,
     dyrest øverst) – det gjør lista lettere å skumme for neste person, men
     er ikke en hard regel.
4. **Ikke rør `logic.js` eller testene** for denne oppgaven – prisberegning
   og filtrering er allerede generisk og trenger ingen endring når et nytt
   område legges til.
5. **Verifiser manuelt** med `npm run dev`: søk med et reisemål og budsjett
   som burde inkludere det nye området, og sjekk at det dukker opp med en
   rimelig reisetid.

## Å fjerne et område

Slett bare raden fra `areas`-arrayen. Ingen andre filer refererer til
enkeltområder ved navn, så dette er trygt uten videre opprydding.
