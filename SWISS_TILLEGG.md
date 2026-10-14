# Tillegg: sveitsisk turnering (Swiss stage)

Rekkefølge:
1. **E** stiller spørsmålene i del 1 til Nome (2–3 min) og oppdaterer `SPEC.md`.
2. **Del 2 skal IKKE kjøres** hvis arkitekten brukte versjon 2 av `ARKITEKT_PROMPT.md` (den har allerede gjort kontraktsendringen). Kun hvis arkitekten brukte versjon 1: A kjører del 2 så fort skjelettet er pushet.
3. **A** kjører prompt 3 (selve sveitsisk-logikken) mellom integrasjonssjekkene.
4. **C** og **D** limer inn tilleggene i del 4 i sin neste prompt.

---

## Del 1 – Spørsmål til Nome (E)

«Swiss» betyr to forskjellige ting, og de krever ulik logikk. Prompten under antar **e-sport-varianten**. Bekreft det.

1. **Variant:** E-sport-varianten (spill til man har X seire = videre, eller Y tap = ute, typisk 3 og 3)? Eller sjakkvarianten (fast antall runder, flest poeng vinner)?
2. **Etterpå:** Skal de som går videre automatisk inn i et sluttspill (utslagsturnering)?
3. **Rangering ved likt:** Holder det med «Buchholz» (summen av motstandernes seire)? Det er standard.
4. **Uavgjort:** Antatt ikke lov. Stemmer det?
5. **Prioritet:** Hvis vi bare rekker to formater, hvilke to skal det være? (Tving fram et valg. Ikke la svaret være «alle».)

Sier Nome sjakkvarianten: gi beskjed til A før prompt 3 kjøres. Da må `swissRounds` legges til i stedet for seier-/tapsgrensene.

---

## Del 2 – Prompt for A: kontraktsendring

> ⚠️ **HOPP OVER denne delen** hvis arkitekten kjørte versjon 2 av `ARKITEKT_PROMPT.md`. Da er alt under allerede gjort. Kjøres kun hvis versjon 1 ble brukt.

````
Les AGENTS.md (den er nettopp oppdatert) og src/types.ts. Jeg er rolle A.
Gjør NØYAKTIG disse endringene. Alle nye felt er valgfrie, så eksisterende kode skal fortsatt kompilere.

1. src/types.ts:
   a) FormatId blir: 'single-elimination' | 'round-robin' | 'swiss'
   b) Legg til i TournamentSettings:
        swissWinsToAdvance?: number;     // sveitsisk: antall seire for å gå videre
        swissLossesToEliminate?: number; // sveitsisk: antall tap før man er ute
   c) Ny type (plasser etter TournamentSettings):
        export interface FormatSettingField {
          key: keyof TournamentSettings;
          label: string;        // norsk
          help?: string;        // norsk hjelpetekst
          min: number;
          max: number;
          defaultValue: number;
        }
   d) Ny type:  export type StandingState = 'active' | 'advanced' | 'eliminated';
      Legg til i Standing:
        tiebreak?: number;     // f.eks. Buchholz
        state?: StandingState;
   e) I FormatEngine:
        - endre til: generateMatches(participants: Participant[], settings: TournamentSettings): Match[];
        - legg til: settingsFields?: FormatSettingField[];

2. src/formats/swiss.ts: lag en STUB på samme måte som de andre stubbene:
   export const swiss: FormatEngine med id 'swiss', label 'Sveitsisk (Swiss stage)',
   description 'Lag med lik rekord møtes hver runde. Nok seire = videre, nok tap = ute.',
   view 'table', minParticipants 4, allowsDraws false,
   settingsFields: [
     { key: 'swissWinsToAdvance', label: 'Seire for å gå videre', min: 1, max: 5, defaultValue: 3 },
     { key: 'swissLossesToEliminate', label: 'Tap før man er ute', min: 1, max: 5, defaultValue: 3 },
   ],
   og stub-metoder (generateMatches → [], recordResult → uendret, getStandings → [], isComplete → false, getWinnerId → null).
   Øverst: // TODO(A): implementer. Se SWISS_TILLEGG.md prompt 3.

3. src/formats/index.ts: registrer swiss i registry.

4. src/store/tournamentService.ts, createTournament:
   - Regn ut settings FØR generateMatches:
     settings = { ...DEFAULT_SETTINGS, ...<defaultValue for hvert felt i engine.settingsFields>, ...input.settings }
   - Valider hvert felt i engine.settingsFields: må være heltall mellom min og max,
     ellers { ok: false, error: '<label> må være mellom <min> og <max>.' }
   - Kall engine.generateMatches(participants, settings).
   - Lagre settings på turneringen.

5. Kopier den oppdaterte AGENTS.md IDENTISK til CLAUDE.md og .cursor/rules/project.mdc (behold frontmatteren i .mdc).

6. Ikke endre noe annet. Kjør npm run build og npm test. Commit "[A] kontrakt: sveitsisk format, formatinnstillinger, standing-state", git pull --rebase, git push.
   Avslutt med liste over endrede filer.
````

Etter push: si til alle **«Pull nå. Kontrakten er utvidet, ingenting skal brekke.»**

---

## Del 3 – Prompt for A: logikken for sveitsisk

````
Les AGENTS.md (spesielt seksjon 5 og 9), src/types.ts og src/formats/roundRobin.ts for stil.
Jeg er rolle A og eier src/formats/swiss.ts og src/formats/swiss.test.ts. Endre ingen andre filer.
Implementer swiss: FormatEngine (e-sport-varianten av Swiss stage). Behold metadata og settingsFields fra stubben.
Rene funksjoner, ingen mutasjon av input, id-er med createId(). Feil kastes som Error med norsk melding.

DEFINISJONER
- W = settings.swissWinsToAdvance ?? 3, L = settings.swissLossesToEliminate ?? 3.
- Rekord for en deltaker regnes fra alle kamper med status 'completed': seire (en bye teller som seier) og tap.
- En deltaker er 'advanced' når seire >= W, 'eliminated' når tap >= L, ellers 'active'.
- Buchholz (tiebreak) = summen av seirene til alle motstanderne deltakeren har møtt (byes teller 0).
- Alle kamper: nextMatchId null, nextSlot null, isDraw false.

generateMatches(participants, settings) – KUN runde 1:
- Sorter på seed. Topp halvdel møter bunn halvdel: seed 1 mot seed n/2+1, seed 2 mot n/2+2 osv.
- Odde antall: deltakeren med lavest seed (høyest tall) får bye: isBye true, status 'completed', winnerId = deltakeren, participantBId null, score null.
- round 1, position 0, 1, 2 … i rekkefølge.

recordResult(tournament, matchId, scoreA, scoreB):
- Finn kampen. Hvis det finnes kamper i en senere runde enn kampens runde:
  throw new Error('Kan ikke endre resultatet fordi neste runde allerede er satt opp.')
- Sett scoreA, scoreB, status 'completed', winnerId = den med høyest score (likt → throw new Error('Uavgjort er ikke tillatt i dette formatet.')).
- Hvis ALLE kamper i gjeldende runde nå er 'completed' og det finnes minst én 'active' deltaker: legg til neste runde (se under).
- Returner ny Tournament.

PARING AV NESTE RUNDE:
- Ta alle 'active' deltakere. Sorter: seire synkende, tap stigende, Buchholz synkende, seed stigende.
- Odde antall: den lavest rangerte aktive deltakeren som IKKE har hatt bye før, får bye (som i runde 1). Fjern den fra listen.
  (Har alle hatt bye, får den lavest rangerte bye igjen.)
- Grådig paring: ta første uparede deltaker, og par med den NÆRMESTE uparede deltakeren lenger ned i listen som har SAMME rekord (seire og tap) og som den ikke har møtt før. Finnes ingen med samme rekord: nærmeste som ikke er møtt før. Finnes ingen slik: nærmeste uansett (omkamp som siste utvei).
- Hvis grådig paring gjør at de to siste ikke kan pares uten omkamp, men en tidligere bytting ville løst det, er det greit å godta omkampen. Ikke implementer full backtracking.
- round = forrige runde + 1, position 0, 1, 2 …

getStandings(tournament):
- Én Standing per deltaker: played (kamper uten bye), wins (inkl. byes), draws 0, losses, scoreFor, scoreAgainst (byes teller ikke),
  points = wins * settings.pointsForWin + losses * settings.pointsForLoss, tiebreak = Buchholz, state som definert over.
- Sortering: seire synkende, tap stigende, Buchholz synkende, seed stigende. rank = 1, 2, 3 …

isComplete(tournament): ingen deltakere har state 'active'.

getWinnerId(tournament): deltakeren med rank 1 hvis isComplete, ellers null.
(Flere går videre i Swiss stage. UI viser alle med state 'advanced'. winnerId er bare den best rangerte.)

TESTER i src/formats/swiss.test.ts (Vitest). Lag en hjelpefunksjon som spiller en hel turnering ved å registrere resultater runde for runde, der deltakeren med lavest seed alltid vinner, og en variant der vinneren veksler deterministisk.
1. 8 deltakere, W=3, L=3: runde 1 har 4 kamper med riktige seed-par.
2. 8 deltakere spilt ferdig: isComplete true, alle deltakere er 'advanced' eller 'eliminated', ingen deltaker spiller mer enn én kamp per runde, ingen har seire > W eller tap > L.
3. 16 deltakere spilt ferdig med W=3, L=3: nøyaktig 8 'advanced'.
4. 5 deltakere: runde 1 har 2 kamper + 1 bye, og ingen deltaker får to byes før alle har hatt én (så langt turneringen varer).
5. Ingen omkamper i runde 2 og 3 for 8 deltakere.
6. Endring av resultat i runde 1 etter at runde 2 er satt opp kaster feil.
7. recordResult muterer ikke input (sammenlign med en dyp kopi).

Kjør npm test og npm run build til alt passerer. Commit "[A] sveitsisk format", git pull --rebase, git push.
Avslutt med endrede filer, testresultat og hva jeg bør klikke gjennom i appen.
````

**Valgfritt etterpå (hvis Nome sa ja til sluttspill i spørsmål 2):**
````
Les AGENTS.md seksjon 9 («Flere trinn»). Legg til tournamentService.createPlayoffFromTournament(id: string): Promise<Result<Tournament>>.
Den henter turneringen, krever status 'finished' (ellers 'Turneringen må være ferdig før sluttspillet kan opprettes.'),
tar deltakerne med state 'advanced' fra getStandings sortert på rank, og kaller createTournament med
name '<opprinnelig navn> – sluttspill', format 'single-elimination' og navnene i rangert rekkefølge (seed følger rekkefølgen).
Ikke endre andre filer enn tournamentService.ts. Build, commit "[A] sluttspill fra swiss", pull --rebase, push.
Si fra til E at forsiden/turneringssiden kan få en knapp for dette (D eier turneringssiden).
````

---

## Del 4 – Tillegg til C og D sine prompts

**C (opprett-skjema):**
```
Kontrakten er utvidet med engine.settingsFields (se AGENTS.md seksjon 6 og 9).
Når brukeren velger format: vis ett tall-felt per element i getEngine(format).settingsFields
(label, help som hjelpetekst, min/max, forhåndsutfylt med defaultValue), og send verdiene som input.settings.
Ikke skriv noe som er spesifikt for sveitsisk. Det skal fungere for alle fremtidige formater med settingsFields.
Vis format.description under nedtrekksmenyen.
```

**D (turneringsvisning):**
```
Kontrakten er utvidet. Les AGENTS.md seksjon 3 og 5 på nytt.
1. Ikke anta at alle runder finnes fra start. Vis «Runde N» for rundene som finnes (getMatchesByRound). Nye runder dukker opp når forrige runde er ferdig.
2. Hvis en Standing har state: vis Badge «Videre» (success) / «Ute» (danger) / ingenting for 'active'.
3. Hvis minst én Standing har tiebreak: vis en ekstra kolonne «Buchholz».
4. Når turneringen er ferdig og flere deltakere har state 'advanced': vis «Gikk videre: …» i stedet for én vinner.
5. Walkover-kamper (isBye) vises som «<navn> – walkover», uten resultatskjema.
Ikke skriv noe som sjekker format === 'swiss'. Alt over skal styres av dataene.
```
