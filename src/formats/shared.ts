import { createId } from '../lib/id';
import type { Match } from '../types';

export function emptyMatch(round: number, position: number): Match {
  return {
    id: createId(),
    round,
    position,
    participantAId: null,
    participantBId: null,
    scoreA: null,
    scoreB: null,
    status: 'scheduled',
    winnerId: null,
    isDraw: false,
    isBye: false,
    nextMatchId: null,
    nextSlot: null,
  };
}

export function placeWinner(matches: Match[], match: Match, winnerId: string): Match[] {
  if (match.nextMatchId === null || match.nextSlot === null) {
    return matches;
  }
  return matches.map((item) => {
    if (item.id !== match.nextMatchId) {
      return item;
    }
    if (match.nextSlot === 'A') {
      return { ...item, participantAId: winnerId };
    }
    return { ...item, participantBId: winnerId };
  });
}

export function clearSlot(matches: Match[], match: Match, participantId: string): Match[] {
  if (match.nextMatchId === null || match.nextSlot === null) {
    return matches;
  }
  return matches.map((item) => {
    if (item.id !== match.nextMatchId) {
      return item;
    }
    if (match.nextSlot === 'A' && item.participantAId === participantId) {
      return { ...item, participantAId: null };
    }
    if (match.nextSlot === 'B' && item.participantBId === participantId) {
      return { ...item, participantBId: null };
    }
    return item;
  });
}
