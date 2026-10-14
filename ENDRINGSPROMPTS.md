# Prompts for endringer underveis

Rutinen står i `AGENTS.md` seksjon 11. Kort:
**Kunde → E logger og avklarer → E kjører prompt 1 → teamet bestemmer → A kjører prompt 2 → «pull nå» → eierne kjører prompt 3.**

---

## Prompt 1 – Konsekvensanalyse (E kjører, endrer ingen filer)

````
Les AGENTS.md, SPEC.md, src/types.ts, src/formats/index.ts, src/store/tournamentService.ts og filene under src/pages/.
IKKE endre, opprett eller slett noen filer. Dette er kun en analyse.

Kunden har kommet med dette kravet (ordrett):
"<LIM INN KRAVET>"

Klokka er nå <KLOKKESLETT>. Feature freeze er kl. <KLOKKESLETT>. Presentasjon kl. <KLOKKESLETT>.

Svar med disse punktene, kort og konkret:
1. TOLKNING: Hva betyr kravet konkret? List opp maks 3 uklarheter vi må avklare med kunden, formulert som spørsmål vi kan stille direkte.
2. KATEGORI (velg én):
   (a) nytt valgfritt felt eller innstilling
   (b) nytt format som passer en eksisterende visning ('bracket' eller 'table')
   (c) nytt format som krever ny visning eller ny datastruktur
   (d) ny side eller ny funksjon i service
   (e) endring av en grunnleggende antakelse (lagring/deling, brukere/innlogging, hvordan deltakere eller kamper fungerer)
   (f) kun UI, tekst eller utseende
3. KONTRAKT: Nøyaktig hvilke endringer i src/types.ts, FormatEngine eller tournamentService som trengs.
   Er de bakoverkompatible etter AGENTS.md seksjon 11? Hvis ikke: foreslå en bakoverkompatibel variant.
4. BERØRTE ROLLER: For hver rolle A–E som må gjøre noe: hvilke filer, og hva de må gjøre (2–3 setninger per rolle).
5. ESTIMAT: Minutter per rolle, og hvilke av dem som kan jobbe parallelt.
6. RISIKO: Hva som fungerer i dag og kan brekke.
7. ANBEFALING: nå / etter MVP / neste versjon, med begrunnelse ut fra tiden som er igjen.
8. ENKLERE VARIANT: Finnes det en løsning som gir kunden det meste av verdien for under halve kostnaden? Beskriv den.
````

---

## Prompt 2 – Gjennomføre kontraktsendring (A kjører)

````
Les AGENTS.md (spesielt seksjon 5 og 11) og src/types.ts. Jeg er rolle A.

Gjør KUN disse kontraktsendringene:
<LIM INN PUNKT 3 FRA KONSEKVENSANALYSEN, ELLER BESKRIV ENDRINGEN>

Krav:
- Bakoverkompatibelt etter AGENTS.md seksjon 11: kun tillegg, nye felt valgfrie, standardverdier der de leses.
- Endre kun filer A eier. Ikke endre filer eid av B–E, heller ikke for å «fikse» dem.
- Hvis API-et i AGENTS.md seksjon 6 eller reglene endres: oppdater AGENTS.md og kopier den IDENTISK til CLAUDE.md og .cursor/rules/project.mdc (behold frontmatteren i .mdc).
- Hvis mockdataene i src/mocks/ bør vise det nye feltet, oppdater dem.

Kjør npm run build og npm test. Commit "[A] kontrakt: <kort beskrivelse>", git pull --rebase, git push.

Avslutt med:
1. Endrede filer.
2. ÉN melding per berørt rolle (B, C, D, E) som jeg kan sende dem rett videre, på formen:
   «Rolle X: pull nå. <hva som er endret som angår deg>. Du må <konkret oppgave>.»
````

---

## Prompt 3 – Tilpasse egen kode etter kontraktsendring (hver rolle)

````
Jeg har nettopp pullet en kontraktsendring fra rolle A. Meldingen til meg:
"<LIM INN MELDINGEN FRA A>"

Les AGENTS.md og src/types.ts på nytt (de kan ha endret seg). Jeg er rolle <X>.
Tilpass KUN filer i mitt eierområde. Ikke endre types.ts eller andres filer. Trenger du mer i kontrakten: beskriv det og stopp.
Lag en kort plan først. Kjør npm run build når du er ferdig, og list opp hva jeg skal klikke gjennom.
````

---

## Prompt 4 – Små endringer som bare angår én rolle (kategori f)

Trengs ikke gjennom A. Eieren kjører:

````
Les AGENTS.md. Jeg er rolle <X>. Kunden ønsker: "<KRAVET>".
Endre KUN filer i mitt eierområde. Hvis det ikke går uten å endre andres filer eller types.ts: si hva som trengs og stopp.
Plan først. npm run build når du er ferdig.
````

---

## Huskeliste for E i kundedialogen

- Gjenta kravet med egne ord og få et «ja» før du går tilbake til teamet.
- Spør alltid: «Hvem bestemmer dette?» og «Hva skal ut hvis dette skal inn?»
- Etter feature freeze: «Det tar vi i neste versjon. Jeg noterer det.» Nye krav etter freeze går rett på «Neste steg»-sliden.
- Hvis Nome og innkjøp sier ulike ting: ikke velg selv. Si at dere trenger én beslutning, og spør hvem som eier den.
