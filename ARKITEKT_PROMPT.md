# Arkitektens prompt

## Før du limer inn
1. Klon det delte repoet og åpne det i VS Code (Claude Code eller Codex anbefales for dette, fordi det er en lang, agentisk oppgave).
2. Legg `AGENTS.md` i roten av repoet.
3. Lim inn **hele** prompten under i agenten.
4. Følg med underveis. Når den er ferdig: gå gjennom sjekklisten nederst **før** du sier ifra til resten av teamet.

Forventet tid: 10–20 minutter.

> **Versjon 2 (09:35):** Denne versjonen inkluderer kontraktsendringene for sveitsisk format.
> - Har arkitekten **ikke** kjørt noe ennå: kjør denne. Hopp over prompt 2 i `SWISS_TILLEGG.md`. Prompt 3 (sveitsisk-logikken) kjøres som før.
> - Har arkitekten **allerede** kjørt versjon 1: ikke kjør denne. Kjør prompt 2 i `SWISS_TILLEGG.md` i stedet.

---

## Prompten (kopier alt i blokken)

````
Du er rolle A (Arkitekt) i et team på 5 personer som har 2 timer på å bygge en webapp for å opprette og følge turneringer. Din oppgave nå er å lage prosjektskjelettet som de fire andre skal bygge videre på PARALLELT, hver i sine egne filer. Skjelettet må være ferdig og pushet så raskt som mulig. Riktig kontrakt (typer, API, filstruktur) er viktigere enn utseende.

Les først AGENTS.md i repo-roten. Den beskriver arkitekturen, mappestrukturen, eierskap og reglene. Alt du lager skal stemme nøyaktig med AGENTS.md. Som rolle A har du lov til å opprette alle filene i dette oppdraget.

Ikke vent på godkjenning mellom stegene. Kjør gjennom alle stegene i rekkefølge. Stopp og spør kun hvis noe feiler som du ikke klarer å løse selv.

=== STEG 1: Prosjektoppsett ===
- Repoet er allerede klonet, og du står i roten. Det kan finnes AGENTS.md, SPEC.md, README.md, andre .md-filer og .git der. Ikke slett eller overskriv noen av dem (README.md kan oppdateres i steg 9).
- Lag et Vite-prosjekt med malen react-ts DIREKTE i rotmappen (ikke i en undermappe). Hvis Vite nekter fordi mappen ikke er tom, lag det i en midlertidig mappe og flytt innholdet inn i roten.
- Installer disse og INGEN andre pakker:
  - avhengigheter: react-router
  - dev-avhengigheter: tailwindcss, @tailwindcss/vite, vitest
- Sett opp Tailwind v4 via @tailwindcss/vite-pluginen i vite.config.ts, og la src/index.css starte med: @import "tailwindcss";
  Hvis gjeldende Tailwind-dokumentasjon avviker fra dette, følg dokumentasjonen.
- scripts i package.json: "dev": "vite", "build": "tsc -b && vite build", "test": "vitest run", "preview": "vite preview"
- Behold strict: true i tsconfig.
- Slett Vite sitt demoinnhold: src/App.css, src/assets/, logoer i public/, demokoden i App.tsx.
- .gitignore skal inneholde node_modules og dist.
- index.html: lang="no", <title>Nome Games – Turneringer</title>.
- src/index.css: etter Tailwind-importen, sett body til mørkt tema (bakgrunn slate-950, tekst slate-100) og en lesbar sans-serif-font.

=== STEG 2: Kontrakten src/types.ts ===
Lag src/types.ts med NØYAKTIG dette innholdet. Du kan legge til korte JSDoc-kommentarer, men IKKE endre navn, felt eller typer:

// KONTRAKT – kun rolle A (Arkitekt) endrer denne filen. Se AGENTS.md seksjon 5.

export type FormatId = 'single-elimination' | 'round-robin' | 'swiss';

export type ViewType = 'bracket' | 'table';

export type TournamentStatus = 'draft' | 'ongoing' | 'finished';

export type MatchStatus = 'scheduled' | 'completed';

export interface Participant {
  id: string;
  name: string;
  seed: number; // 1 = første deltaker som ble lagt inn
}

export interface Match {
  id: string;
  round: number; // 1-indeksert
  position: number; // 0-indeksert rekkefølge innen runden
  participantAId: string | null; // null = ikke avgjort ennå
  participantBId: string | null;
  scoreA: number | null;
  scoreB: number | null;
  status: MatchStatus;
  winnerId: string | null;
  isDraw: boolean;
  isBye: boolean;
  nextMatchId: string | null; // utslag: kampen vinneren går videre til
  nextSlot: 'A' | 'B' | null;
  groupId?: string; // reservert for gruppespill (utvidelse)
}

export interface TournamentSettings {
  pointsForWin: number;
  pointsForDraw: number;
  pointsForLoss: number;
  swissWinsToAdvance?: number; // sveitsisk: antall seire for å gå videre
  swissLossesToEliminate?: number; // sveitsisk: antall tap før man er ute
}

export interface FormatSettingField {
  key: keyof TournamentSettings;
  label: string; // norsk
  help?: string; // norsk hjelpetekst
  min: number;
  max: number;
  defaultValue: number;
}

export const DEFAULT_SETTINGS: TournamentSettings = {
  pointsForWin: 3,
  pointsForDraw: 1,
  pointsForLoss: 0,
};

export interface Tournament {
  id: string;
  name: string;
  format: FormatId;
  status: TournamentStatus;
  participants: Participant[];
  matches: Match[];
  settings: TournamentSettings;
  winnerId: string | null;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  description?: string; // reservert utvidelse
}

export type StandingState = 'active' | 'advanced' | 'eliminated';

export interface Standing {
  participantId: string;
  rank: number; // 1 = best
  played: number;
  wins: number;
  draws: number;
  losses: number;
  scoreFor: number;
  scoreAgainst: number;
  points: number;
  tiebreak?: number; // f.eks. Buchholz
  state?: StandingState;
}

export interface FormatEngine {
  id: FormatId;
  label: string; // norsk, vises i UI
  description: string; // norsk, én setning
  view: ViewType;
  minParticipants: number;
  allowsDraws: boolean;
  settingsFields?: FormatSettingField[]; // vises generisk i opprett-skjemaet
  generateMatches(participants: Participant[], settings: TournamentSettings): Match[];
  recordResult(tournament: Tournament, matchId: string, scoreA: number, scoreB: number): Tournament;
  getStandings(tournament: Tournament): Standing[];
  isComplete(tournament: Tournament): boolean;
  getWinnerId(tournament: Tournament): string | null;
}

export interface CreateTournamentInput {
  name: string;
  format: FormatId;
  participantNames: string[];
  settings?: Partial<TournamentSettings>;
  description?: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

=== STEG 3: src/lib ===
- src/lib/id.ts: export function createId(): string. Bruk crypto.randomUUID() hvis tilgjengelig, ellers en fallback basert på Date.now() og Math.random().
- src/lib/tournament.ts:
  - export function now(): string  → new Date().toISOString()
  - export function getParticipantName(t: Tournament, id: string | null): string  → navnet; 'Ikke avgjort' hvis id er null; 'Ukjent' hvis id ikke finnes.
  - export function getMatchesByRound(t: Tournament): Match[][]  → kampene gruppert per runde (indeks 0 = runde 1), hver runde sortert på position.

=== STEG 4: Formater (stubs + register) ===
- src/formats/singleElimination.ts: export const singleElimination: FormatEngine med
  id 'single-elimination', label 'Utslagsturnering', description 'Taperen ryker ut. Vinneren går videre til neste runde.', view 'bracket', minParticipants 2, allowsDraws false.
- src/formats/roundRobin.ts: export const roundRobin: FormatEngine med
  id 'round-robin', label 'Serie (alle mot alle)', description 'Alle møter alle én gang. Flest poeng vinner.', view 'table', minParticipants 2, allowsDraws true.
- src/formats/swiss.ts: export const swiss: FormatEngine med
  id 'swiss', label 'Sveitsisk (Swiss stage)', description 'Lag med lik rekord møtes hver runde. Nok seire = videre, nok tap = ute.', view 'table', minParticipants 4, allowsDraws false,
  settingsFields: [
    { key: 'swissWinsToAdvance', label: 'Seire for å gå videre', min: 1, max: 5, defaultValue: 3 },
    { key: 'swissLossesToEliminate', label: 'Tap før man er ute', min: 1, max: 5, defaultValue: 3 },
  ].
- Metodene i alle tre skal være STUBS som kompilerer og ikke krasjer:
  generateMatches → [], recordResult → returnerer tournament uendret, getStandings → [], isComplete → false, getWinnerId → null.
  Øverst i singleElimination.ts og roundRobin.ts: // TODO(B): implementer. Denne filen eies av rolle B. Se AGENTS.md seksjon 5.
  Øverst i swiss.ts: // TODO(A): implementer. Denne filen eies av rolle A. Se SWISS_TILLEGG.md prompt 3.
- src/formats/index.ts:
  - const registry: Record<FormatId, FormatEngine> = { 'single-elimination': singleElimination, 'round-robin': roundRobin, swiss };
    (Record<FormatId, ...> gjør at TypeScript feiler hvis en ny FormatId mangler i registeret. Det er meningen.)
  - export function getEngine(format: FormatId): FormatEngine
  - export const formatList: FormatEngine[] = Object.values(registry);
- src/formats/registry.test.ts: én Vitest-test som sjekker at hver engine i formatList har ikke-tom label og description, og at getEngine(e.id) === e.

=== STEG 5: Store ===
- src/store/repository.ts:
  export interface TournamentRepository {
    list(): Promise<Tournament[]>;          // sortert på updatedAt, nyeste først
    get(id: string): Promise<Tournament | null>;
    save(tournament: Tournament): Promise<void>;   // opprett eller oppdater (upsert på id)
    remove(id: string): Promise<void>;
    subscribe(listener: () => void): () => void;   // returnerer unsubscribe
  }
- src/store/localStorageRepository.ts: export const localStorageRepository: TournamentRepository
  - Lagrer en array av Tournament under nøkkelen 'nome-games:tournaments:v1'.
  - Ødelagt eller manglende JSON → behandles som tom liste (ikke krasj).
  - subscribe: listeners i minnet, varsles etter save og remove. Lytt i tillegg på window-eventet 'storage' for samme nøkkel, slik at andre faner oppdateres live.
- src/store/index.ts: export const repository: TournamentRepository = localStorageRepository;
  Kommentar: dette er det ENESTE stedet som velger lagringsløsning. Bytt til apiRepository her når backend kommer.
- src/store/tournamentService.ts: export const tournamentService = { createTournament, recordResult, deleteTournament, seedDemoData }
  Alle feilmeldinger på norsk, returnert som { ok: false, error }.
  createTournament(input: CreateTournamentInput): Promise<Result<Tournament>>
    1. name.trim() tomt → 'Turneringen må ha et navn.'
    2. participantNames: trim hvert navn, fjern tomme. Duplikater (uten hensyn til store/små bokstaver) → 'Deltakernavn må være unike: <navn>.'
    3. Færre enn engine.minParticipants → 'Formatet krever minst <n> deltakere.'
    4. settings = { ...DEFAULT_SETTINGS, ...<{ [felt.key]: felt.defaultValue } for hvert felt i engine.settingsFields ?? []>, ...input.settings }.
       Valider hvert felt i engine.settingsFields: verdien i settings må være et heltall mellom min og max,
       ellers { ok: false, error: '<label> må være mellom <min> og <max>.' }
    5. Lag participants med createId() og seed = indeks + 1.
    6. matches = engine.generateMatches(participants, settings), inne i try/catch. Feil → { ok: false, error: err.message }.
    7. Tournament med status 'ongoing', winnerId null, settings, description, createdAt = updatedAt = now().
    8. repository.save, returner { ok: true, value }.
  recordResult(tournamentId: string, matchId: string, scoreA: number, scoreB: number): Promise<Result<Tournament>>
    1. Turnering finnes ikke → 'Fant ikke turneringen.'
    2. Kamp finnes ikke → 'Fant ikke kampen.'
    3. match.isBye → 'Kan ikke registrere resultat på en walkover.'
    4. participantAId eller participantBId er null → 'Begge deltakere må være klare før resultatet kan registreres.'
    5. scoreA/scoreB ikke heltall ≥ 0 → 'Resultatet må være hele tall, 0 eller høyere.'
    6. scoreA === scoreB og !engine.allowsDraws → 'Uavgjort er ikke tillatt i dette formatet.'
    7. updated = engine.recordResult(...) i try/catch. Feil → { ok: false, error: err.message }.
    8. Sett status = engine.isComplete(updated) ? 'finished' : 'ongoing', winnerId = ferdig ? engine.getWinnerId(updated) : null, updatedAt = now().
    9. repository.save, returner { ok: true, value }.
  deleteTournament(id: string): Promise<void>
  seedDemoData(): Promise<void>  → lagrer alle turneringene i sampleTournaments (faste id-er, så det er trygt å kjøre flere ganger).

=== STEG 6: Hooks ===
- src/hooks/useTournaments.ts: export function useTournaments(): { tournaments: Tournament[]; loading: boolean }
  Laster repository.list() ved mount og på nytt hver gang repository.subscribe varsler. Rydd opp ved unmount.
- src/hooks/useTournament.ts: export function useTournament(id: string | undefined): { tournament: Tournament | null; loading: boolean }
  Samme mønster med repository.get(id).

=== STEG 7: Mockdata (src/mocks/sampleTournaments.ts) ===
Lag håndskrevne, INTERNT KONSISTENTE turneringer med faste id-er (f.eks. 'demo-se-8', 'demo-se-5', 'demo-rr-4'). Konsistent betyr: alle participantId-er finnes i participants, round/position stemmer, nextMatchId/nextSlot peker riktig, ferdige kamper har score + winnerId + status 'completed', vinnere er flyttet inn i neste kamp.
- export const sampleSingleElimination8: utslag, 8 deltakere (kvartfinaler, semifinaler, finale = 7 kamper). Alle kvartfinaler ferdige, én semifinale ferdig, den andre ikke spilt, finalen har én kjent deltaker. status 'ongoing'.
- export const sampleSingleElimination5: utslag, 5 deltakere i en 8-bracket, dvs. 3 walkovers i runde 1 (isBye true, status completed, vinneren allerede flyttet videre). Ingen ordinære kamper spilt.
- export const sampleRoundRobin4: serie, 4 deltakere, 6 kamper (runde 1–3, 2 kamper per runde). 4 kamper ferdige, hvorav én uavgjort (isDraw true, winnerId null). status 'ongoing'.
- export const sampleRoundRobin4Standings: Standing[] som stemmer med kampene over (3 poeng seier, 1 uavgjort, 0 tap). D bruker denne før B er ferdig.
- export const sampleSwiss8: sveitsisk, 8 deltakere, settings med swissWinsToAdvance 3 og swissLossesToEliminate 3.
  Runde 1 ferdig (seed 1 mot 5, 2 mot 6, 3 mot 7, 4 mot 8, alle med resultat). Runde 2 satt opp men ikke spilt:
  de fire vinnerne fra runde 1 møter hverandre i to kamper, og de fire taperne møter hverandre i to kamper. Ingen runde 3 ennå. status 'ongoing'.
- export const sampleTournaments: Tournament[] = [alle fire turneringene].
- Bruk morsomme norske deltakernavn (f.eks. lag- eller spillernavn). Turneringsnavn: 'Fredagsturnering i bordtennis', 'Lunsj-FIFA', 'Sjakkserien', 'Esport-cupen – Swiss stage'.

=== STEG 8: UI-grunnmur ===
Stil: mørkt tema per AGENTS.md (slate-950/900 bakgrunn, slate-100 tekst, amber-400 aksent, emerald for vinner/ferdig, rose for feil/slett). Synlige fokusringer. Labels koblet til felt.
- src/components/ui/ (én komponent per fil, named exports, standard HTML-props videresendes):
  - Button: variant 'primary' | 'secondary' | 'danger' | 'ghost', size 'sm' | 'md'
  - Input: valgfri label og error-tekst
  - Select: label, options: { value: string; label: string }[]
  - Card: ramme rundt innhold (bg-slate-900, avrundede hjørner, kant)
  - Badge: tone 'neutral' | 'success' | 'warning' | 'danger'
  - EmptyState: title, description, valgfri action (ReactNode)
- src/components/layout/Layout.tsx: header med tekstlogoen 'NOME GAMES' i amber, kraftig font, og navigasjon: 'Turneringer' (/) og 'Ny turnering' (/new). Innhold i en sentrert container (max-w-6xl, padding). Rendrer <Outlet />.
- src/App.tsx: ruter med react-router, alle innenfor Layout:
  '/' → HomePage, '/new' → CreatePage, '/t/:id' → TournamentPage, '*' → NotFoundPage.
  BrowserRouter settes opp i main.tsx eller App.tsx.
- Plassholder-sider (de andre rollene overtar dem). Øverst i hver: // Eies av rolle X. Se AGENTS.md.
  - src/pages/home/HomePage.tsx (E): ENKEL, MEN FUNGERENDE: overskrift 'Turneringer', knapp 'Ny turnering' (lenke til /new), knapp 'Last inn demodata' (kaller tournamentService.seedDemoData), og liste over turneringer fra useTournaments med navn, format-label (via getEngine), status som Badge og lenke til /t/:id. EmptyState hvis ingen turneringer.
  - src/pages/create/CreatePage.tsx (C): kun overskrift 'Ny turnering' og en TODO(C)-kommentar.
  - src/pages/tournament/TournamentPage.tsx (D): useParams for id, useTournament(id). Vis loading, 'Fant ikke turneringen' hvis null, ellers navn, format-label, status-Badge, og en enkel debug-liste over kampene gruppert per runde (getMatchesByRound + getParticipantName). TODO(D)-kommentar.
  - src/pages/NotFoundPage.tsx (A): 'Siden finnes ikke' + lenke hjem.

=== STEG 9: AI-regelfiler og dokumenter ===
- CLAUDE.md: IDENTISK kopi av AGENTS.md.
- .cursor/rules/project.mdc: denne frontmatteren øverst, etterfulgt av IDENTISK innhold fra AGENTS.md:
  ---
  description: Felles prosjektregler for Nome Games turneringsapp
  alwaysApply: true
  ---
- SPEC.md (hvis den ikke finnes): mal med overskriftene 'Beslutningstaker', 'Må ha', 'Bør ha', 'Kan ha', 'Ikke nå', 'Antakelser', 'Endringslogg'. Øverst: 'Eies av rolle E.'
- README.md: 5–10 linjer: hva appen er, npm install, npm run dev, og at alle regler står i AGENTS.md.

=== STEG 10: Verifiser og push ===
1. npm run build må passere uten feil.
2. npm test må passere.
3. Start npm run dev og bekreft at den starter uten feil.
4. git add -A
5. git commit -m "[A] prosjektskjelett, kontrakt, mockdata og AI-regler"
6. git pull --rebase
7. git push

=== SLUTTRAPPORT ===
Avslutt med:
- Liste over alle filer du har opprettet.
- Eventuelle avvik fra denne prompten, med begrunnelse (det skal IKKE være avvik i src/types.ts).
- Resultat av build, test og dev.
- Hva mennesket skal klikke gjennom i nettleseren for å bekrefte at alt fungerer.
````

---

## Sjekkliste før du sier «kjør» til teamet

Ikke stol på sluttrapporten alene. Sjekk selv (3–4 minutter):

- [ ] `npm run dev` → åpne nettleseren → forsiden vises med mørkt tema og header
- [ ] «Last inn demodata» → fire turneringer dukker opp i listen (én av dem sveitsisk)
- [ ] Klikk inn på hver turnering → navn, format og kamper vises uten feil
- [ ] Åpne appen i to faner, last inn demodata i den ene → den andre oppdateres
- [ ] `src/types.ts` er identisk med prompten (sammenlign raskt)
- [ ] `CLAUDE.md` og `.cursor/rules/project.mdc` finnes og har samme innhold som `AGENTS.md`
- [ ] Siste commit ligger på `main` på remote (sjekk i nettleseren / git-klienten)

Så sier du til alle: **«Pull, `npm install`, `npm run dev`. Ingen andre installerer pakker.»**

---

## Arkitektens prompts etter skjelettet

**Integrasjonssjekk (minutt 50 og 75):**
```
Kjør git pull --rebase, npm install, npm run build og npm test. Ikke endre noen filer.
Rapporter hver feil med: fil, feilmelding, og hvilken rolle som eier filen ifølge AGENTS.md seksjon 4.
Start deretter npm run dev og list opp hva jeg bør klikke gjennom for å teste hele flyten:
opprett turnering → registrer resultater → vinner vises.
```

**Når noen trenger endring i en felles fil (f.eks. nytt felt):**
```
Les AGENTS.md og src/types.ts. Legg til feltet <navn>: <type> som VALGFRITT felt i <interface>.
Hvis det skal kunne settes ved opprettelse, legg det også valgfritt i CreateTournamentInput og send det gjennom i tournamentService.createTournament.
Ikke endre noe annet. Kjør npm run build, commit med "[A] <beskrivelse>", pull --rebase og push.
```

**Nytt turneringsformat (kun etter MVP fungerer):**
```
Les AGENTS.md seksjon 9. Legg til '<format-id>' i FormatId i src/types.ts.
Lag src/formats/<filnavn>.ts som en stub på samme måte som de eksisterende stubbene
(label '<norsk navn>', description '<én setning>', view '<bracket|table>', minParticipants <n>, allowsDraws <true|false>),
og registrer den i src/formats/index.ts. Ikke endre noe annet. Kjør npm run build, commit, pull --rebase, push.
```
