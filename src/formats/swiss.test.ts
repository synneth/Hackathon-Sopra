import { describe, expect, it } from 'vitest';
import type { Match, Participant, Tournament, TournamentSettings } from '../types';
import { swiss } from './swiss';

const settings: TournamentSettings = {
  pointsForWin: 3,
  pointsForDraw: 1,
  pointsForLoss: 0,
  swissWinsToAdvance: 3,
  swissLossesToEliminate: 3,
};

function makeParticipants(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Spiller ${index + 1}`,
    seed: index + 1,
  }));
}

function makeTournament(count: number, overrides?: Partial<TournamentSettings>): Tournament {
  const participants = makeParticipants(count);
  const tournamentSettings = { ...settings, ...overrides };
  return {
    id: 'test-swiss',
    name: 'Swiss-test',
    format: 'swiss',
    status: 'ongoing',
    participants,
    matches: swiss.generateMatches(participants, tournamentSettings),
    settings: tournamentSettings,
    winnerId: null,
    createdAt: '2026-10-14T00:00:00.000Z',
    updatedAt: '2026-10-14T00:00:00.000Z',
  };
}

function seedOf(tournament: Tournament, id: string | null): number | null {
  if (id === null) return null;
  return tournament.participants.find((participant) => participant.id === id)?.seed ?? null;
}

function scoresFor(tournament: Tournament, match: Match, lowerSeedWins: boolean): [number, number] {
  const seedA = seedOf(tournament, match.participantAId);
  const seedB = seedOf(tournament, match.participantBId);
  if (seedA === null || seedB === null) throw new Error('Kampen mangler deltakere.');
  const aWins = lowerSeedWins ? seedA < seedB : seedA > seedB;
  return aWins ? [1, 0] : [0, 1];
}

function playTournament(start: Tournament, mode: 'lower-seed' | 'alternate'): Tournament {
  let current = start;
  let played = 0;
  for (let guard = 0; guard < 40 && !swiss.isComplete(current); guard += 1) {
    const maxRound = Math.max(...current.matches.map((match) => match.round));
    const pending = current.matches.filter(
      (match) => match.round === maxRound && !match.isBye && match.status === 'scheduled',
    );
    if (pending.length === 0) break;
    for (const match of pending) {
      const lowerSeedWins = mode === 'lower-seed' ? true : played % 2 === 0;
      played += 1;
      const [scoreA, scoreB] = scoresFor(current, match, lowerSeedWins);
      current = swiss.recordResult(current, match.id, scoreA, scoreB);
    }
  }
  return current;
}

function assertFinishedShape(tournament: Tournament, winsToAdvance: number, lossesToEliminate: number): void {
  expect(swiss.isComplete(tournament)).toBe(true);
  const standings = swiss.getStandings(tournament);
  expect(standings.every((standing) => standing.state === 'advanced' || standing.state === 'eliminated')).toBe(true);
  expect(standings.every((standing) => standing.wins <= winsToAdvance && standing.losses <= lossesToEliminate)).toBe(true);

  const appearances = new Map<string, number>();
  for (const match of tournament.matches) {
    const key = `${match.round}`;
    for (const id of [match.participantAId, match.participantBId]) {
      if (!id) continue;
      const slot = `${key}:${id}`;
      appearances.set(slot, (appearances.get(slot) ?? 0) + 1);
    }
  }
  for (const count of appearances.values()) {
    expect(count).toBe(1);
  }
}

function byeSequence(tournament: Tournament): string[] {
  return tournament.matches
    .filter((match) => match.isBye)
    .sort((a, b) => a.round - b.round || a.position - b.position)
    .map((match) => match.winnerId ?? match.participantAId ?? '');
}

describe('swiss', () => {
  it('pairs the top half with the bottom half in round 1', () => {
    const tournament = makeTournament(8);
    const matches = tournament.matches;
    expect(matches).toHaveLength(4);
    const pairs = matches.map((match) => {
      const seeds = [seedOf(tournament, match.participantAId), seedOf(tournament, match.participantBId)].sort(
        (a, b) => (a ?? 0) - (b ?? 0),
      );
      return seeds.join('-');
    });
    expect(pairs).toEqual(['1-5', '2-6', '3-7', '4-8']);
    expect(matches.every((match) => match.round === 1 && match.nextMatchId === null && match.isDraw === false)).toBe(true);
  });

  it('finishes 8 players with no extra wins, losses, or double booking', () => {
    for (const mode of ['lower-seed', 'alternate'] as const) {
      const done = playTournament(makeTournament(8), mode);
      assertFinishedShape(done, 3, 3);
    }
  });

  it('advances exactly 8 of 16 players', () => {
    for (const mode of ['lower-seed', 'alternate'] as const) {
      const done = playTournament(makeTournament(16), mode);
      assertFinishedShape(done, 3, 3);
      const advanced = swiss.getStandings(done).filter((standing) => standing.state === 'advanced');
      expect(advanced).toHaveLength(8);
    }
  });

  it('gives one bye in round 1 for 5 players and does not repeat a bye early', () => {
    const start = makeTournament(5);
    const roundOne = start.matches.filter((match) => match.round === 1);
    expect(roundOne.filter((match) => !match.isBye)).toHaveLength(2);
    expect(roundOne.filter((match) => match.isBye)).toHaveLength(1);

    const done = playTournament(start, 'lower-seed');
    const seen = new Set<string>();
    for (const id of byeSequence(done)) {
      if (seen.has(id)) {
        expect(seen.size).toBe(done.participants.length);
      }
      seen.add(id);
    }
  });

  it('does not rematch anyone in rounds 2 and 3 of an 8-player event', () => {
    const done = playTournament(makeTournament(8), 'lower-seed');
    const earlier = (round: number, a: string, b: string) =>
      done.matches.some((match) => {
        if (match.round >= round || match.isBye) return false;
        const ids = [match.participantAId, match.participantBId];
        return ids.includes(a) && ids.includes(b);
      });

    for (const match of done.matches.filter((item) => item.round === 2 || item.round === 3)) {
      if (match.isBye || !match.participantAId || !match.participantBId) continue;
      expect(earlier(match.round, match.participantAId, match.participantBId)).toBe(false);
    }
  });

  it('rejects a round 1 edit after round 2 has been created', () => {
    let current = makeTournament(8);
    const roundOne = current.matches.filter((match) => match.round === 1 && !match.isBye);
    for (const match of roundOne) {
      const [scoreA, scoreB] = scoresFor(current, match, true);
      current = swiss.recordResult(current, match.id, scoreA, scoreB);
    }
    expect(current.matches.some((match) => match.round === 2)).toBe(true);
    const first = current.matches.find((match) => match.round === 1 && !match.isBye);
    expect(first).toBeDefined();
    expect(() => swiss.recordResult(current, first?.id ?? '', 2, 0)).toThrow(
      'Kan ikke endre resultatet fordi neste runde allerede er satt opp.',
    );
  });

  it('does not mutate the tournament passed to recordResult', () => {
    const original = makeTournament(8);
    const snapshot = structuredClone(original);
    const match = original.matches[0];
    const updated = swiss.recordResult(original, match.id, 1, 0);
    expect(original).toEqual(snapshot);
    expect(updated).not.toBe(original);
    expect(updated.matches.find((item) => item.id === match.id)?.scoreA).toBe(1);
    expect(original.matches.find((item) => item.id === match.id)?.scoreA).toBeNull();
  });
});
