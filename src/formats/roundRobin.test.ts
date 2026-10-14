import { describe, expect, it } from 'vitest';
import type { Participant, Tournament, TournamentSettings } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { roundRobin } from './roundRobin';

const settings: TournamentSettings = { ...DEFAULT_SETTINGS };

function people(names: string[]): Participant[] {
  return names.map((name, index) => ({ id: name, name, seed: index + 1 }));
}

describe('round robin', () => {
  it('creates one match between every pair', () => {
    const participants = people(['A', 'B', 'C', 'D']);
    const matches = roundRobin.generateMatches(participants, settings);
    const pairs = matches
      .filter((match) => !match.isBye)
      .map((match) => [match.participantAId, match.participantBId].sort().join('-'))
      .sort();
    expect(pairs).toEqual(['A-B', 'A-C', 'A-D', 'B-C', 'B-D', 'C-D']);
  });

  it('gives a bye each round when the field is odd and ranks by points', () => {
    const participants = people(['A', 'B', 'C']);
    const matches = roundRobin.generateMatches(participants, settings);
    expect(matches.filter((match) => match.isBye)).toHaveLength(3);
    const real = matches.filter((match) => !match.isBye);
    expect(real).toHaveLength(3);

    let current: Tournament = {
      id: 't',
      name: 'Serie',
      format: 'round-robin',
      status: 'ongoing',
      participants,
      matches,
      settings,
      winnerId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    for (const match of real) {
      const aWins = match.participantAId === 'A';
      const bWins = match.participantBId === 'A';
      current = roundRobin.recordResult(current, match.id, aWins ? 2 : bWins ? 0 : 1, aWins ? 0 : bWins ? 2 : 0);
    }
    expect(roundRobin.isComplete(current)).toBe(true);
    const table = roundRobin.getStandings(current);
    expect(table[0].participantId).toBe('A');
    expect(table[0].points).toBe(6);
    expect(roundRobin.getWinnerId(current)).toBe('A');
  });
});
