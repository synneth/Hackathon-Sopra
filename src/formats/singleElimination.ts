import type { FormatEngine, Match, Participant, Standing, Tournament, TournamentSettings } from '../types';
import { clearSlot, emptyMatch, placeWinner } from './shared';

function nextPowerOfTwo(value: number): number {
  let size = 1;
  while (size < value) {
    size *= 2;
  }
  return size;
}

/** Standard bracket order: 1, 8, 4, 5, 2, 7, 3, 6 for eight slots. */
function bracketSeeds(size: number): number[] {
  let slots = [1];
  while (slots.length < size) {
    const sum = slots.length * 2 + 1;
    const next: number[] = [];
    for (const seed of slots) {
      next.push(seed, sum - seed);
    }
    slots = next;
  }
  return slots;
}

function byId(matches: Match[]): Map<string, Match> {
  return new Map(matches.map((match) => [match.id, match]));
}

export const singleElimination: FormatEngine = {
  id: 'single-elimination',
  label: 'Utslagsturnering',
  labelEn: 'Knockout',
  description: 'Taperen ryker ut. Vinneren går videre til neste runde.',
  descriptionEn: 'The loser is out. The winner goes through to the next round.',
  view: 'bracket',
  minParticipants: 2,
  allowsDraws: false,

  generateMatches(participants: Participant[], _settings: TournamentSettings): Match[] {
    if (participants.length < 2) {
      throw new Error('Utslagsturnering krever minst to deltakere.');
    }
    const ordered = [...participants].sort((a, b) => a.seed - b.seed);
    const size = nextPowerOfTwo(ordered.length);
    const rounds = Math.log2(size);
    const seeds = bracketSeeds(size);
    const bySeed = new Map(ordered.map((participant) => [participant.seed, participant]));

    const matches: Match[] = [];
    for (let round = 1; round <= rounds; round += 1) {
      const count = size / 2 ** round;
      for (let position = 0; position < count; position += 1) {
        matches.push(emptyMatch(round, position));
      }
    }

    for (let round = 1; round < rounds; round += 1) {
      const current = matches.filter((match) => match.round === round);
      const next = matches.filter((match) => match.round === round + 1);
      for (const match of current) {
        const target = next[Math.floor(match.position / 2)];
        match.nextMatchId = target.id;
        match.nextSlot = match.position % 2 === 0 ? 'A' : 'B';
      }
    }

    const firstRound = matches.filter((match) => match.round === 1);
    for (let index = 0; index < firstRound.length; index += 1) {
      const match = firstRound[index];
      const seedA = seeds[index * 2];
      const seedB = seeds[index * 2 + 1];
      match.participantAId = bySeed.get(seedA)?.id ?? null;
      match.participantBId = bySeed.get(seedB)?.id ?? null;
      const onlyA = match.participantAId !== null && match.participantBId === null;
      const onlyB = match.participantBId !== null && match.participantAId === null;
      if (onlyA || onlyB) {
        const winnerId = match.participantAId ?? match.participantBId;
        match.isBye = true;
        match.status = 'completed';
        match.winnerId = winnerId;
      }
    }

    let placed = matches;
    for (const match of matches) {
      if (match.isBye && match.winnerId) {
        placed = placeWinner(placed, match, match.winnerId);
      }
    }
    return placed;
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
    if (scoreA === scoreB) {
      throw new Error('Uavgjort er ikke tillatt i utslagsturnering.');
    }

    const lookup = byId(tournament.matches);
    if (match.nextMatchId) {
      const next = lookup.get(match.nextMatchId);
      if (next && next.status === 'completed' && !next.isBye) {
        throw new Error('Kan ikke endre resultatet fordi neste kamp allerede er spilt.');
      }
    }

    const winnerId = scoreA > scoreB ? match.participantAId : match.participantBId;
    let matches = tournament.matches.map((item) =>
      item.id === match.id
        ? {
            ...item,
            scoreA,
            scoreB,
            status: 'completed' as const,
            winnerId,
            isDraw: false,
          }
        : item,
    );

    if (match.winnerId && match.winnerId !== winnerId) {
      matches = clearSlot(matches, match, match.winnerId);
    }
    const updatedMatch = matches.find((item) => item.id === match.id);
    if (updatedMatch && winnerId) {
      matches = placeWinner(matches, updatedMatch, winnerId);
    }

    return { ...tournament, matches };
  },

  getStandings(tournament: Tournament): Standing[] {
    const maxRound = tournament.matches.reduce((highest, match) => Math.max(highest, match.round), 1);
    const reached = new Map<string, number>();
    for (const participant of tournament.participants) {
      reached.set(participant.id, 0);
    }
    for (const match of tournament.matches) {
      for (const id of [match.participantAId, match.participantBId]) {
        if (id) {
          reached.set(id, Math.max(reached.get(id) ?? 0, match.round));
        }
      }
    }

    const rows = tournament.participants.map((participant) => {
      const round = reached.get(participant.id) ?? 0;
      const wonFinal = tournament.matches.some(
        (match) => match.round === maxRound && match.winnerId === participant.id && match.status === 'completed',
      );
      const depth = wonFinal ? maxRound + 1 : round;
      const played = tournament.matches.filter(
        (match) =>
          !match.isBye &&
          match.status === 'completed' &&
          (match.participantAId === participant.id || match.participantBId === participant.id),
      );
      const wins = played.filter((match) => match.winnerId === participant.id).length;
      let scoreFor = 0;
      let scoreAgainst = 0;
      for (const match of played) {
        const own = match.participantAId === participant.id ? match.scoreA ?? 0 : match.scoreB ?? 0;
        const opp = match.participantAId === participant.id ? match.scoreB ?? 0 : match.scoreA ?? 0;
        scoreFor += own;
        scoreAgainst += opp;
      }
      return {
        participantId: participant.id,
        depth,
        played: played.length,
        wins,
        losses: played.length - wins,
        scoreFor,
        scoreAgainst,
      };
    });

    rows.sort((a, b) => b.depth - a.depth || b.wins - a.wins || a.participantId.localeCompare(b.participantId));
    let rank = 1;
    return rows.map((row, index) => {
      if (index > 0 && row.depth < rows[index - 1].depth) {
        rank = index + 1;
      }
      const eliminated = row.depth <= maxRound && !tournament.matches.some(
        (match) => match.round === maxRound && match.winnerId === row.participantId,
      );
      return {
        participantId: row.participantId,
        rank,
        played: row.played,
        wins: row.wins,
        draws: 0,
        losses: row.losses,
        scoreFor: row.scoreFor,
        scoreAgainst: row.scoreAgainst,
        points: row.wins,
        state: row.depth > maxRound ? 'advanced' : eliminated ? 'eliminated' : 'active',
      };
    });
  },

  isComplete(tournament: Tournament): boolean {
    const maxRound = tournament.matches.reduce((highest, match) => Math.max(highest, match.round), 0);
    const finalMatch = tournament.matches.find((match) => match.round === maxRound);
    return Boolean(finalMatch && finalMatch.status === 'completed' && finalMatch.winnerId);
  },

  getWinnerId(tournament: Tournament): string | null {
    if (!singleElimination.isComplete(tournament)) {
      return null;
    }
    const maxRound = tournament.matches.reduce((highest, match) => Math.max(highest, match.round), 0);
    return tournament.matches.find((match) => match.round === maxRound)?.winnerId ?? null;
  },
};
