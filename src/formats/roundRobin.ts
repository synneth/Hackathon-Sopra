import type { FormatEngine, Match, Participant, Standing, Tournament, TournamentSettings } from '../types';
import { emptyMatch } from './shared';

/**
 * Circle method. With an odd field, one participant has a bye each round.
 * Returns rounds of [aIndex, bIndex] pairs. A null index is a bye.
 */
function circleRounds(count: number): Array<Array<[number, number | null]>> {
  const ids = Array.from({ length: count }, (_, index) => index);
  const ghost = count % 2 === 1;
  if (ghost) {
    ids.push(-1);
  }
  const n = ids.length;
  const rounds: Array<Array<[number, number | null]>> = [];
  const rotation = [...ids];
  for (let round = 0; round < n - 1; round += 1) {
    const pairs: Array<[number, number | null]> = [];
    for (let i = 0; i < n / 2; i += 1) {
      const a = rotation[i];
      const b = rotation[n - 1 - i];
      if (a === -1) {
        pairs.push([b, null]);
      } else if (b === -1) {
        pairs.push([a, null]);
      } else {
        pairs.push([a, b]);
      }
    }
    rounds.push(pairs);
    const fixed = rotation[0];
    const rest = rotation.slice(1);
    rest.unshift(rest.pop() as number);
    rotation.splice(0, rotation.length, fixed, ...rest);
  }
  return rounds;
}

function stats(tournament: Tournament): Standing[] {
  const { pointsForWin, pointsForDraw, pointsForLoss } = tournament.settings;
  const rows = tournament.participants.map((participant) => {
    const played = tournament.matches.filter(
      (match) =>
        !match.isBye &&
        match.status === 'completed' &&
        (match.participantAId === participant.id || match.participantBId === participant.id),
    );
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let scoreFor = 0;
    let scoreAgainst = 0;
    for (const match of played) {
      const own = match.participantAId === participant.id ? match.scoreA ?? 0 : match.scoreB ?? 0;
      const opp = match.participantAId === participant.id ? match.scoreB ?? 0 : match.scoreA ?? 0;
      scoreFor += own;
      scoreAgainst += opp;
      if (match.isDraw) {
        draws += 1;
      } else if (match.winnerId === participant.id) {
        wins += 1;
      } else {
        losses += 1;
      }
    }
    return {
      participantId: participant.id,
      rank: 0,
      played: played.length,
      wins,
      draws,
      losses,
      scoreFor,
      scoreAgainst,
      points: wins * pointsForWin + draws * pointsForDraw + losses * pointsForLoss,
    };
  });

  rows.sort(
    (a, b) =>
      b.points - a.points ||
      b.scoreFor - b.scoreAgainst - (a.scoreFor - a.scoreAgainst) ||
      b.scoreFor - a.scoreFor ||
      a.participantId.localeCompare(b.participantId),
  );

  let rank = 1;
  return rows.map((row, index) => {
    if (index > 0) {
      const prev = rows[index - 1];
      const tied =
        row.points === prev.points &&
        row.scoreFor - row.scoreAgainst === prev.scoreFor - prev.scoreAgainst &&
        row.scoreFor === prev.scoreFor;
      if (!tied) {
        rank = index + 1;
      }
    }
    return { ...row, rank };
  });
}

export const roundRobin: FormatEngine = {
  id: 'round-robin',
  label: 'Serie (alle mot alle)',
  labelEn: 'Round robin',
  description: 'Alle møter alle én gang. Flest poeng vinner.',
  descriptionEn: 'Everyone meets everyone once. Most points wins.',
  view: 'table',
  minParticipants: 2,
  allowsDraws: true,

  generateMatches(participants: Participant[], _settings: TournamentSettings): Match[] {
    if (participants.length < 2) {
      throw new Error('Serie krever minst to deltakere.');
    }
    const ordered = [...participants].sort((a, b) => a.seed - b.seed);
    const rounds = circleRounds(ordered.length);
    const matches: Match[] = [];
    rounds.forEach((pairs, roundIndex) => {
      let position = 0;
      for (const [a, b] of pairs) {
        const match = emptyMatch(roundIndex + 1, position);
        match.participantAId = ordered[a].id;
        if (b === null) {
          match.participantBId = null;
          match.isBye = true;
          match.status = 'completed';
          match.winnerId = ordered[a].id;
        } else {
          match.participantBId = ordered[b].id;
          position += 1;
          matches.push(match);
          continue;
        }
        position += 1;
        matches.push(match);
      }
    });
    return matches;
  },

  recordResult(tournament: Tournament, matchId: string, scoreA: number, scoreB: number): Tournament {
    const match = tournament.matches.find((item) => item.id === matchId);
    if (!match) {
      throw new Error('Fant ikke kampen.');
    }
    if (match.isBye) {
      throw new Error('Kan ikke registrere resultat på en walkover.');
    }
    if (match.participantAId === null || match.participantBId === null) {
      throw new Error('Begge deltakere må være klare før resultatet kan registreres.');
    }
    const isDraw = scoreA === scoreB;
    const winnerId = isDraw ? null : scoreA > scoreB ? match.participantAId : match.participantBId;
    const matches = tournament.matches.map((item) =>
      item.id === match.id
        ? {
            ...item,
            scoreA,
            scoreB,
            status: 'completed' as const,
            winnerId,
            isDraw,
          }
        : item,
    );
    return { ...tournament, matches };
  },

  getStandings(tournament: Tournament): Standing[] {
    return stats(tournament);
  },

  isComplete(tournament: Tournament): boolean {
    const real = tournament.matches.filter((match) => !match.isBye);
    return real.length > 0 && real.every((match) => match.status === 'completed');
  },

  getWinnerId(tournament: Tournament): string | null {
    if (!roundRobin.isComplete(tournament)) {
      return null;
    }
    const table = stats(tournament);
    const leaders = table.filter((row) => row.rank === 1);
    return leaders.length === 1 ? leaders[0].participantId : null;
  },
};
