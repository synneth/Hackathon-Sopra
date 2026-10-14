import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../types';
import type { Participant, Tournament } from '../types';
import { league } from './league';

function makeParticipants(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Lag ${index + 1}`,
    seed: index + 1,
  }));
}

function makeTournament(count: number): Tournament {
  const participants = makeParticipants(count);
  return {
    id: 'test-league',
    name: 'Liga-test',
    format: 'league',
    status: 'ongoing',
    participants,
    matches: league.generateMatches(participants, DEFAULT_SETTINGS),
    settings: DEFAULT_SETTINGS,
    winnerId: null,
    createdAt: '2026-10-14T00:00:00.000Z',
    updatedAt: '2026-10-14T00:00:00.000Z',
  };
}

function realMatches(tournament: Tournament) {
  return tournament.matches.filter((match) => !match.isBye);
}

describe('league', () => {
  it('lets every pair meet twice, once with each side at home', () => {
    const tournament = makeTournament(4);
    const real = realMatches(tournament);
    expect(real).toHaveLength(12);

    const homeAway = new Set(real.map((match) => `${match.participantAId}>${match.participantBId}`));
    expect(homeAway.size).toBe(12);
    for (const match of real) {
      expect(homeAway.has(`${match.participantBId}>${match.participantAId}`)).toBe(true);
    }
  });

  it('plays the second leg after the first leg with unique ids', () => {
    const tournament = makeTournament(4);
    const rounds = [...new Set(tournament.matches.map((match) => match.round))].sort((a, b) => a - b);
    expect(rounds).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new Set(tournament.matches.map((match) => match.id)).size).toBe(tournament.matches.length);
  });

  it('gives each participant one bye per leg with an odd field', () => {
    const tournament = makeTournament(5);
    const byes = tournament.matches.filter((match) => match.isBye);
    expect(byes).toHaveLength(10);
    for (const participant of tournament.participants) {
      expect(byes.filter((match) => match.winnerId === participant.id)).toHaveLength(2);
    }
    expect(realMatches(tournament)).toHaveLength(20);
  });

  it('finishes only after both legs and crowns the leader', () => {
    let tournament = makeTournament(3);
    const real = realMatches(tournament);
    for (const [index, match] of real.entries()) {
      expect(league.isComplete(tournament)).toBe(false);
      const homeWins = match.participantAId === 'p1' || (match.participantBId !== 'p1' && index % 2 === 0);
      tournament = league.recordResult(tournament, match.id, homeWins ? 2 : 0, homeWins ? 0 : 2);
    }
    expect(league.isComplete(tournament)).toBe(true);
    const table = league.getStandings(tournament);
    expect(table.every((row) => row.played === 4)).toBe(true);
    expect(league.getWinnerId(tournament)).toBe(table[0].participantId);
  });

  it('allows draws', () => {
    const tournament = makeTournament(2);
    const [first] = realMatches(tournament);
    const updated = league.recordResult(tournament, first.id, 1, 1);
    const saved = updated.matches.find((match) => match.id === first.id);
    expect(saved?.isDraw).toBe(true);
    expect(saved?.winnerId).toBeNull();
    expect(league.allowsDraws).toBe(true);
  });
});
