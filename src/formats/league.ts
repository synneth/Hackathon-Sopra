import { createId } from '../lib/id';
import type { FormatEngine, Match, Participant, Tournament, TournamentSettings } from '../types';
import { roundRobin } from './roundRobin';

function secondLeg(firstLeg: Match[]): Match[] {
  const legLength = Math.max(0, ...firstLeg.map((match) => match.round));
  return firstLeg.map((match) => {
    const id = createId();
    if (match.isBye) {
      return { ...match, id, round: match.round + legLength };
    }
    return {
      ...match,
      id,
      round: match.round + legLength,
      participantAId: match.participantBId,
      participantBId: match.participantAId,
    };
  });
}

export const league: FormatEngine = {
  id: 'league',
  label: 'Liga (hjemme og borte)',
  labelEn: 'League (home and away)',
  description: 'Alle møter alle to ganger, én hjemme og én borte. Flest poeng vinner.',
  descriptionEn: 'Everyone meets everyone twice, once at home and once away. Most points wins.',
  view: 'table',
  minParticipants: 2,
  allowsDraws: true,
  generateMatches(participants: Participant[], settings: TournamentSettings): Match[] {
    if (participants.length < 2) {
      throw new Error('Liga krever minst to deltakere.');
    }
    const firstLeg = roundRobin.generateMatches(participants, settings);
    return [...firstLeg, ...secondLeg(firstLeg)];
  },
  recordResult(tournament: Tournament, matchId: string, scoreA: number, scoreB: number): Tournament {
    return roundRobin.recordResult(tournament, matchId, scoreA, scoreB);
  },
  getStandings(tournament: Tournament) {
    return roundRobin.getStandings(tournament);
  },
  isComplete(tournament: Tournament): boolean {
    return roundRobin.isComplete(tournament);
  },
  getWinnerId(tournament: Tournament): string | null {
    return roundRobin.getWinnerId(tournament);
  },
};
