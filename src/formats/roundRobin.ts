// TODO(B): implementer. Denne filen eies av rolle B. Se AGENTS.md seksjon 5.

import type { FormatEngine, Match, Participant, Standing, Tournament, TournamentSettings } from '../types';

export const roundRobin: FormatEngine = {
  id: 'round-robin',
  label: 'Serie (alle mot alle)',
  description: 'Alle møter alle én gang. Flest poeng vinner.',
  view: 'table',
  minParticipants: 2,
  allowsDraws: true,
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
