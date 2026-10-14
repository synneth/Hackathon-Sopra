// TODO(A): implementer. Denne filen eies av rolle A. Se SWISS_TILLEGG.md prompt 3.

import type { FormatEngine, FormatSettingField, Match, Participant, Standing, Tournament, TournamentSettings } from '../types';

const settingsFields: FormatSettingField[] = [
  { key: 'swissWinsToAdvance', label: 'Seire for å gå videre', min: 1, max: 5, defaultValue: 3 },
  { key: 'swissLossesToEliminate', label: 'Tap før man er ute', min: 1, max: 5, defaultValue: 3 },
];

export const swiss: FormatEngine = {
  id: 'swiss',
  label: 'Sveitsisk (Swiss stage)',
  description: 'Lag med lik rekord møtes hver runde. Nok seire = videre, nok tap = ute.',
  view: 'table',
  minParticipants: 4,
  allowsDraws: false,
  settingsFields,
  generateMatches(_participants: Participant[], _settings: TournamentSettings): Match[] {
    return [];
  },
  recordResult(tournament: Tournament, _matchId: string, _scoreA: number, _scoreB: number): Tournament {
    return tournament;
  },
  getStandings(_tournament: Tournament): Standing[] {
    return [];
  },
  isComplete(_tournament: Tournament): boolean {
    return false;
  },
  getWinnerId(_tournament: Tournament): string | null {
    return null;
  },
};
