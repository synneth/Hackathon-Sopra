# AGENTS.md – Nome Games turneringsapp

> Felles regelverk for **alle AI-agenter** (Claude Code, Codex, Cursor) og **alle mennesker** i teamet.
> Identiske kopier ligger i `AGENTS.md` (Codex), `CLAUDE.md` (Claude Code) og `.cursor/rules/project.mdc` (Cursor).
> **Kun rolle A (Arkitekt) endrer denne filen.** Les hele filen før du gjør noe.

---

## 1. Hva vi bygger

En webapplikasjon for Nome Games AS der man kan **opprette turneringer** med ulike turneringsformater og **oppdatere fremdriften** (registrere resultater) til en vinner er kåret.

Kravene står i `SPEC.md`. Ved konflikt gjelder `SPEC.md` for **hva** som skal bygges, og denne filen for **hvordan**.

### MVP (bygges først, i denne rekkefølgen)
1. Opprette turnering: navn, format, deltakere.
2. Formater: cup / utslagsturnering (`single-elimination`), serie / alle mot alle (`round-robin`), liga / alle mot alle to ganger, hjemme og borte (`league`, gjenbruker serie-logikken) og sveitsisk (`swiss`, bestilt av kunden underveis). Prioritet står i `SPEC.md`.
3. Vise turneringen: bracket for utslag, kampliste + tabell for serie.
4. Registrere resultat for en kamp. Turneringen oppdateres automatisk (vinner går videre / tabellen oppdateres).
5. Vise vinner når turneringen er ferdig.
6. Forside med liste over alle turneringer.

Utvidelser bygges **kun etter at MVP fungerer på main**, og kun det `SPEC.md` prioriterer. Se seksjon 9.

---

## 2. Teknologi

- Vite + React + TypeScript (`strict`)
- Tailwind CSS v4
- `react-router` for navigering
- Vitest for tester
- **Ingen backend.** Data lagres i `localStorage` bak et asynkront repository-grensesnitt (seksjon 3), slik at en backend kan kobles på senere uten å endre UI.

Kommandoer:

| Kommando | Hva |
|---|---|
| `npm run dev` | Start appen lokalt |
| `npm run build` | Typesjekk + bygg. **Må passere før push.** |
| `npm test` | Kjør tester |

---

## 3. Arkitektur (lag)

Avhengigheter går **kun nedover**:

```
pages/ + components/          UI: viser data, kaller service
        │
        ├── hooks/            LESE: useTournaments, useTournament (reaktive)
        └── store/tournamentService.ts   SKRIVE: opprett, registrer resultat, slett
                │
                ├── store/ (repository)  LAGRING: localStorage i dag, API senere
                └── formats/             TURNERINGSLOGIKK: rene funksjoner
                        │
                        types.ts         KONTRAKTEN: alle bruker den
```

Regler:
- UI bruker **aldri** `localStorage` direkte og importerer **aldri** fra `store/localStorageRepository.ts`. Lese = hooks. Skrive = `tournamentService`.
- `formats/` importerer **aldri** React, hooks, store, components eller pages. Kun rene funksjoner: data inn, **nytt** objekt ut. Ingen mutasjon.
- UI skal **aldri** sjekke `format === 'single-elimination'` for å bestemme hva som vises. Bruk `getEngine(t.format)` og les `engine.view`, `engine.allowsDraws`, `engine.label` osv. Da kan nye formater legges til uten UI-endringer.
- UI skal **aldri** anta at alle runder finnes fra start, eller regne ut totalt antall runder fra kamplisten. Noen formater (sveitsisk) legger til nye runder etter hvert som resultater registreres. Vis rundene som finnes.

---

## 4. Mappestruktur og eierskap

**Hovedregel: Du (og din AI) redigerer KUN filer i ditt eget område.** Nye filer er lov så lenge de ligger i ditt område.

| Rolle | Navn | Eier |
|---|---|---|
| **A – Arkitekt / integrator** | ______ | `package.json`, `package-lock.json`, alle config-filer (`vite.config.ts`, `tsconfig*.json`, `index.html`), `AGENTS.md`, `CLAUDE.md`, `.cursor/`, `README.md`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/types.ts`, `src/formats/index.ts`, `src/formats/swiss.ts`, `src/formats/swiss.test.ts`, `src/formats/league.ts`, `src/formats/league.test.ts`, `src/store/**`, `src/hooks/**`, `src/lib/**`, `src/mocks/**`, `src/components/ui/**`, `src/components/layout/**`, `src/pages/NotFoundPage.tsx` |
| **B – Turneringslogikk** | ______ | `src/formats/**` **unntatt** `index.ts`, `swiss*.ts` og `league*.ts` (f.eks. `singleElimination.ts`, `roundRobin.ts`, `shared.ts`, `*.test.ts`) |
| **C – UI: opprett turnering** | ______ | `src/pages/create/**`, `src/components/create/**` |
| **D – UI: turneringsvisning** | ______ | `src/pages/tournament/**`, `src/components/bracket/**`, `src/components/table/**`, `src/components/match/**` |
| **E – PO / kunde** | ______ | `SPEC.md`, `src/pages/home/**`, `src/components/home/**`, presentasjonen |

### Trenger du en endring i en fil du ikke eier?
1. **Ikke gjør endringen.**
2. Skriv nøyaktig hva som trengs (fil, endring, hvorfor) og gi beskjed til eieren.
3. Jobb rundt det i egne filer i mellomtiden (lokal hjelpefunksjon eller mock), merket med `// TODO(mock):`.

### Struktur
```
src/
  main.tsx
  App.tsx                         # ruter (A)
  index.css                       # Tailwind + tema (A)
  types.ts                        # KONTRAKT (A)
  lib/
    id.ts                         # createId()
    tournament.ts                 # getParticipantName(), getMatchesByRound(), now()
  formats/
    index.ts                      # register: getEngine(), formatList (A)
    singleElimination.ts          # (B)
    roundRobin.ts                 # (B)
    swiss.ts                      # (A) sveitsisk
    league.ts                     # (A) liga: serie to ganger, bruker roundRobin
    *.test.ts                     # (B)
  store/
    repository.ts                 # interface TournamentRepository
    localStorageRepository.ts
    index.ts                      # velger aktivt repository (eneste sted)
    tournamentService.ts          # all skriving
  hooks/
    useTournaments.ts
    useTournament.ts
  mocks/
    sampleTournaments.ts          # testdata for UI før logikken er ferdig
  components/
    ui/                           # Button, Input, Select, Card, Badge, EmptyState (A)
    layout/Layout.tsx             # header + nav (A)
    create/                       # (C)
    bracket/  table/  match/      # (D)
    home/                         # (E)
  pages/
    home/HomePage.tsx             # (E)  rute: /
    create/CreatePage.tsx         # (C)  rute: /new
    tournament/TournamentPage.tsx # (D)  rute: /t/:id
    NotFoundPage.tsx              # (A)  rute: *
```

---

## 5. Kontrakten (`src/types.ts`)

Les selve filen. De viktigste typene er `Tournament`, `Participant`, `Match`, `Standing`, `FormatEngine`, `CreateTournamentInput` og `Result<T>`.

### Konvensjoner i datamodellen
- `round` starter på **1**. `position` (rekkefølge i runden) starter på **0**.
- `Match.status`: `'scheduled'` (ikke spilt) eller `'completed'`.
- En kamp der en eller begge deltakere ikke er kjent ennå (utslag, senere runder): `participantAId` / `participantBId` er `null`.
- **Walkover (bye):** `isBye: true`, `status: 'completed'`, `winnerId` = den ene deltakeren, score `null`.
- **Uavgjort:** `isDraw: true`, `winnerId: null`. Kun lov hvis `engine.allowsDraws`.
- Utslag: `nextMatchId` + `nextSlot` (`'A'` eller `'B'`) sier hvor vinneren går videre. Finalen har `nextMatchId: null`.
- Alle tidspunkter er ISO-strenger. Alle id-er lages med `createId()` fra `src/lib/id.ts`.

### Regler for `FormatEngine` (gjelder B)
- `generateMatches(participants, settings)` lager alle runder som kan bestemmes på forhånd (utslag: alle runder, senere runder med `null`-deltakere; serie: alle kamper). Byes løses og vinnerne flyttes videre allerede her.
- Formater der neste runde avhenger av resultatene (sveitsisk) lager **kun runde 1** i `generateMatches`, og legger til neste runde i `recordResult` når alle kamper i gjeldende runde er ferdige.
- Formatspesifikke innstillinger deklareres i `engine.settingsFields` og leses fra `tournament.settings`.
- `recordResult` returnerer et **nytt** `Tournament`, muterer aldri input. Ved ulovlig handling: `throw new Error('<forklaring på norsk>')`. Meldingen vises direkte til brukeren.
- Utslag: å endre et resultat er lov så lenge kampen vinneren gikk videre til ikke er spilt. Ellers: `throw new Error('Kan ikke endre resultatet fordi neste kamp allerede er spilt.')`
- Serie: poeng beregnes fra `tournament.settings` (standard 3 / 1 / 0).
- `getStandings` returnerer alle deltakere sortert etter `rank` (1 = best). Utslag: rangering etter hvor langt man kom.
- `Standing.state` (`'active' | 'advanced' | 'eliminated'`) og `Standing.tiebreak` er valgfrie. Formater som bruker dem fyller dem ut; UI viser dem når de finnes.
- `isComplete` / `getWinnerId` bestemmer når turneringen er ferdig og hvem som vant. Statusen settes av `tournamentService`, ikke av UI.

### Endringer i `types.ts`
Kun Arkitekt. Nye felt legges inn som **valgfrie** (`?`) slik at eksisterende kode ikke brekker.

---

## 6. API-et UI skal bruke

```ts
// LESE (reaktive: oppdateres automatisk ved endringer, også mellom faner)
import { useTournaments } from '../../hooks/useTournaments';
import { useTournament } from '../../hooks/useTournament';
useTournaments(): { tournaments: Tournament[]; loading: boolean }
useTournament(id: string | undefined): { tournament: Tournament | null; loading: boolean }

// SKRIVE
import { tournamentService } from '../../store/tournamentService';
tournamentService.createTournament(input: CreateTournamentInput): Promise<Result<Tournament>>
tournamentService.recordResult(tournamentId, matchId, scoreA, scoreB): Promise<Result<Tournament>>
tournamentService.deleteTournament(id): Promise<void>
tournamentService.seedDemoData(): Promise<void>

// FORMATER
import { getEngine, formatList } from '../../formats';
getEngine(format: FormatId): FormatEngine
formatList: FormatEngine[]               // til nedtrekksmeny i opprett-skjema
engine.settingsFields?: FormatSettingField[]  // formatspesifikke felt i opprett-skjema: vis generisk, send som input.settings

// HJELPERE
import { getParticipantName, getMatchesByRound } from '../../lib/tournament';
```

Bruk av `Result`:
```ts
const res = await tournamentService.recordResult(t.id, match.id, a, b);
if (!res.ok) { setError(res.error); return; }   // feilmelding er på norsk
```

---

## 7. Kodestil

- TypeScript `strict`. **Ingen `any`. Ingen `@ts-ignore`.** Bruk `import type` for typer.
- Funksjonelle komponenter, **named exports** (`export function Bracket() {}`), én komponent per fil, filnavn = komponentnavn i PascalCase.
- Immutabel oppdatering: aldri muter `Tournament` eller `Match`, lag nye objekter.
- Kode, variabelnavn og kommentarer på **engelsk**. All tekst brukeren ser finnes på **norsk (bokmål)** og **engelsk**. Se «Språk» under.

### Språk (norsk / engelsk)
Brukeren bytter språk i headeren. Ingen hardkodet brukertekst i JSX: legg tekstene i et `strings`-objekt i samme fil (eller en `strings.ts` i din egen mappe) og hent dem med `useStrings`.
```ts
import { useLanguage, useStrings } from '../../hooks/useLanguage';
import { engineLabel, engineDescription, settingFieldLabel, statusLabel, type Translations } from '../../lib/i18n';

const strings: Translations<{ title: string; count: (n: number) => string }> = {
  no: { title: 'Ny turnering', count: (n) => `${n} deltakere` },
  en: { title: 'New tournament', count: (n) => `${n} participants` },
};
const t = useStrings(strings);           // t.title, t.count(4)
const { language } = useLanguage();      // til hjelperne under
engineLabel(engine, language);           // ikke engine.label direkte
statusLabel(tournament.status, language);
```
- Feilmeldinger fra `tournamentService` kommer allerede på valgt språk. Vis `res.error` som før.
- Formater (B): legg til `labelEn` / `descriptionEn` på engine og `labelEn` på `settingsFields`. Nye feilmeldinger som kastes: be A legge dem inn i `translateEngineError` i `src/lib/i18n.ts`.
- Deltakernavn og turneringsnavn oversettes ikke.
- Styling **kun med Tailwind-klasser**. Ingen nye CSS-filer. Bruk komponentene i `src/components/ui/` for knapper, felt, kort og merkelapper, slik at appen ser enhetlig ut.
- Tema (inspirert av padelyard.dk): skoggrønn bakgrunn (`slate-950` / `slate-900`), lys tekst (`slate-100` / `slate-400`), aksent **`amber-400`** for handlinger og overskrifter, **`emerald`** for vinner/ferdig, **`rose`** for feil/slett. Ingen andre aksentfarger.
  - **NB:** I `src/index.css` er `slate-*` omdefinert til grønntonede nyanser og `amber-*` til lime (`amber-400` = `#E2F78B`). Bruk fortsatt klassenavnene `slate-*` og `amber-*`. Ikke bruk `green-*`, `lime-*` eller hex-farger direkte.
  - Stil: pille-knapper (`rounded-full`), kort med `rounded-2xl`, `h1` er automatisk fet og i store bokstaver. Font: Montserrat.
  - Lys modus: klassen `light` på `<html>` gir nye verdier til de samme fargevariablene i `src/index.css`. Skriv derfor aldri faste farger som `bg-white`, `text-black` eller hex. Da følger komponenten automatisk både mørk og lys modus.
- Må fungere både på storskjerm/projektor og mobil (responsivt, ingen horisontal scroll på siden).
- 2 mellomroms innrykk, enkle anførselstegn, semikolon.
- **Ingen nye npm-pakker. Ingen endring i `package.json`.**

---

## 8. Regler for AI-agenter (følg strengt)

1. Les `AGENTS.md`, `SPEC.md` og `src/types.ts` før du starter en oppgave.
2. Lag en kort plan (filer du vil lage/endre + tilnærming) og vent på godkjenning før du skriver kode, med mindre brukeren eksplisitt sier «kjør».
3. Rediger **kun** filer i brukerens eierområde (seksjon 4). Ikke rydd, refaktorer, reformater, gi nytt navn til eller flytt andre filer, selv om du ser forbedringer. Nevn dem heller i svaret.
4. Ikke endre `types.ts`, `package.json`, config-filer eller denne filen med mindre brukeren er rolle A.
5. Ikke installer pakker. Ikke kjør formattering på hele prosjektet.
6. Jobb i små steg. Appen skal alltid kunne startes med `npm run dev` etter hvert steg.
7. Før du sier at du er ferdig: kjør `npm run build` (og `npm test` hvis du har endret `formats/`). Fiks feil i egne filer. Feil i andres filer: rapporter, ikke fiks.
8. Avslutt alltid med: (a) liste over filer du har endret/opprettet, (b) hva du har kjørt/testet, (c) hva som gjenstår, (d) hva mennesket bør klikke gjennom i nettleseren.
9. Ikke si at noe fungerer hvis du ikke har kjørt det.
10. Mangler du noe fra en annen rolle: bruk `src/mocks/sampleTournaments.ts` eller lag en midlertidig mock i ditt eget område, merket `// TODO(mock):`.

---

## 9. Hvordan utvide

### Nytt turneringsformat (f.eks. dobbel utslag, sveitsisk, gruppespill + sluttspill)
1. **A:** legg til id i `FormatId` i `types.ts` og én linje i registeret i `formats/index.ts` som peker på en ny stub-fil. (TypeScript feiler hvis en `FormatId` mangler i registeret.)
2. **B:** implementer `FormatEngine` i den nye filen, med tester.
3. Kan formatet vises med en eksisterende `view` (`'bracket'` eller `'table'`)? Da trengs **ingen** UI-endring. Hvis ikke: A legger til ny `ViewType`, D lager visningen.

### Format med dynamiske runder (sveitsisk o.l.)
`generateMatches` lager runde 1, `recordResult` legger til neste runde når gjeldende runde er ferdig. UI trenger ingen endring så lenge regelen i seksjon 3 følges.

### Formatspesifikke innstillinger (f.eks. «antall seire for å gå videre»)
A legger feltet til som valgfritt i `TournamentSettings`. Formatet deklarerer det i `settingsFields` (label, min, max, standardverdi). C sitt skjema viser feltene generisk, så ingen UI-endring trengs.

### Flere trinn (f.eks. Swiss stage → sluttspill)
Ikke bygg et sammensatt format. A lager `tournamentService.createPlayoffFromTournament(id)`, som oppretter en ny utslagsturnering med deltakerne som har `state: 'advanced'`, seedet etter rangering.

### Formater som krever ny datastruktur (f.eks. dobbel utslag)
Krever nye valgfrie felt på `Match` (f.eks. `bracketSide`, `loserNextMatchId`, `loserNextSlot`) og en ny `ViewType` med egen visning. Dyrere enn de andre utvidelsene: vurder mot tiden som er igjen.

### Backend / deling mellom enheter
1. **A:** lag `src/store/apiRepository.ts` som implementerer `TournamentRepository` mot et API, og bytt eksporten i `src/store/index.ts`. Server-kode i `server/` (eies av A).
2. Ingen endringer i UI, hooks eller formats skal være nødvendig. Er det nødvendig, er arkitekturen brutt.

### Nye felt (f.eks. dato, sted, spill/kategori, beskrivelse)
A legger til som valgfritt felt i `types.ts` (og `CreateTournamentInput`) → C legger det til i skjemaet → D/E viser det.

### Ny side
A legger til rute i `App.tsx` og en tom side. Eieren fyller den.

---

## 10. Git

- Alle jobber på `main`. **Aldri force-push.**
- Før hver push:
  1. `npm run build` passerer
  2. `git diff --stat`: kun filer i ditt område? Hvis ikke: `git checkout -- <fil>` for filer du ikke eier
  3. `git pull --rebase`
  4. `git push`
- Commit ofte (minst hvert 15. minutt), små commits. Melding: `[rolle] hva`, f.eks. `[B] round robin: generering av kamper`.
- Mergekonflikt? Stopp. La ikke AI-en «løse» den blindt i andres filer. Hent rolle A.
- **Integrasjonssjekk** ved minutt 50 og 75: alle pusher, A verifiserer at `main` bygger og kjører.
- **Feature freeze** ved minutt 85: kun bugfiks etter dette.

---

## 11. Endringer underveis

Kunden kan endre eller legge til krav når som helst. Rutine:

1. **Kun E tar imot krav fra kunden.** Får du en beskjed direkte: send den til E, ikke start å bygge. E logger i `SPEC.md` under Endringslogg (klokkeslett, hvem, hva).
2. **E avklarer** med kunden: hva nøyaktig, hvorfor, hvem som bestemmer, og «hva skal ut hvis dette skal inn?».
3. **E kjører konsekvensanalysen** (prompt 1 i `ENDRINGSPROMPTS.md`). Den endrer ingen filer, så den kan kjøres når som helst uten konfliktrisiko.
4. **Teamet bestemmer:** nå / etter MVP / neste versjon. Etter feature freeze går alt til «neste versjon».
5. **Kontraktsendringer gjøres kun av A** (prompt 2), pushes, og A sier «pull nå» høyt. Deretter tilpasser eierne sine filer (prompt 3).

En AI-agent som får et nytt krav, skal **aldri** endre `types.ts` eller andre felles filer på eget initiativ. Den skal beskrive hvilken kontraktsendring som trengs, og stoppe.

### Regler for kontraktsendringer (bakoverkompatibilitet)
- Kun **legge til**. Aldri gi nytt navn til, fjerne eller endre typen på eksisterende felt eller metoder.
- Nye felt er valgfrie (`?`). Kode som leser dem må tåle at de mangler: `match.venue ?? ''`.
- Nye metoder på `FormatEngine` er valgfrie. Kode som bruker dem sjekker først om de finnes.
- Nye verdier i en union (`FormatId`, `ViewType`, `StandingState` …): kode som velger visning ut fra dem må ha en **standard-gren** som viser noe fornuftig i stedet for å krasje.
- Data lagret i `localStorage` før endringen må fortsatt fungere. Er en endring ikke bakoverkompatibel, bytter A lagringsnøkkelen til `...:v2` (gammel data ignoreres, demodata lastes på nytt).

---

## 12. Definition of done

- [ ] `npm run build` passerer
- [ ] `npm test` passerer (hvis `formats/` er endret)
- [ ] Klikket gjennom manuelt i nettleseren av et menneske
- [ ] Ingen filer utenfor eget område er endret
- [ ] Pushet til `main`
