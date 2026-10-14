// KONTRAKT – kun rolle A (Arkitekt) endrer denne filen. Se AGENTS.md seksjon 5.

export type FormatId = 'single-elimination' | 'round-robin' | 'league' | 'swiss';

export type ViewType = 'bracket' | 'table';

export type Language = 'no' | 'en';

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
  labelEn?: string; // engelsk, faller tilbake til label
  help?: string; // norsk hjelpetekst
  helpEn?: string; // engelsk hjelpetekst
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
  labelEn?: string; // engelsk, faller tilbake til label
  description: string; // norsk, én setning
  descriptionEn?: string; // engelsk, faller tilbake til description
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
