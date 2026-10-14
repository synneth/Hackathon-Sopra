import { describe, expect, it } from 'vitest';
import type { Participant, Tournament, TournamentSettings } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { singleElimination } from './singleElimination';

const settings: TournamentSettings = { ...DEFAULT_SETTINGS };

function people(names: string[]): Participant[] {
  return names.map((name, index) => ({ id: name, name, seed: index + 1 }));
}

function tournament(participants: Participant[], matches: ReturnType<typeof singleElimination.generateMatches>): Tournament {
  return {
    id: 't',
    name: 'Test',
    format: 'single-elimination',
    status: 'ongoing',
    participants,
    matches,
    settings,
    winnerId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('single elimination', () => {
  it('builds a full bracket and gives a bye to the top seed when the field is not a power of two', () => {
    const participants = people(['A', 'B', 'C']);
    const matches = singleElimination.generateMatches(participants, settings);
    expect(matches).toHaveLength(3);
    const bye = matches.find((match) => match.isBye);
    expect(bye?.winnerId).toBe('A');
    expect(bye?.status).toBe('completed');
    const final = matches.find((match) => match.round === 2);
    expect(final?.participantAId === 'A' || final?.participantBId === 'A').toBe(true);
  });

  it('advances the winner and blocks edits after the next match is played', () => {
    const participants = people(['A', 'B', 'C', 'D']);
    let current = tournament(participants, singleElimination.generateMatches(participants, settings));
    const semi = current.matches.find((match) => match.round === 1 && match.participantAId === 'A');
    expect(semi).toBeTruthy();
    current = singleElimination.recordResult(current, semi!.id, 2, 0);
    const updatedSemi = current.matches.find((match) => match.id === semi!.id);
    expect(updatedSemi?.winnerId).toBe('A');
    const final = current.matches.find((match) => match.round === 2);
    expect(final?.participantAId === 'A' || final?.participantBId === 'A').toBe(true);

    const other = current.matches.find((match) => match.round === 1 && match.id !== semi!.id)!;
    current = singleElimination.recordResult(current, other.id, 1, 0);
    current = singleElimination.recordResult(current, final!.id, 3, 1);
    expect(singleElimination.isComplete(current)).toBe(true);
    expect(singleElimination.getWinnerId(current)).toBe(current.matches.find((match) => match.id === final!.id)?.winnerId);
    expect(() => singleElimination.recordResult(current, semi!.id, 0, 2)).toThrow(
      'Kan ikke endre resultatet fordi neste kamp allerede er spilt.',
    );
  });
});
