// TODO(B): implementer. Denne filen eies av rolle B. Se AGENTS.md seksjon 5.

import type { FormatEngine, Match, Participant, Standing, Tournament, TournamentSettings } from '../types';

export const singleElimination: FormatEngine = {
  id: 'single-elimination',
  label: 'Utslagsturnering',
  description: 'Taperen ryker ut. Vinneren går videre til neste runde.',
  view: 'bracket',
  minParticipants: 2,
  allowsDraws: false,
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
