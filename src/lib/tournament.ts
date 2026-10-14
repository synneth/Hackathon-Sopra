import type { Match, Tournament } from '../types';
import { getLanguage } from './language';

export function now(): string {
  return new Date().toISOString();
}

export function getParticipantName(t: Tournament, id: string | null): string {
  const en = getLanguage() === 'en';
  if (id === null) return en ? 'To be decided' : 'Ikke avgjort';
  const participant = t.participants.find((item) => item.id === id);
  return participant ? participant.name : en ? 'Unknown' : 'Ukjent';
}

export function getMatchesByRound(t: Tournament): Match[][] {
  if (t.matches.length === 0) return [];
  const maxRound = Math.max(...t.matches.map((match) => match.round));
  const rounds: Match[][] = Array.from({ length: maxRound }, () => []);
  for (const match of t.matches) {
    if (match.round >= 1) {
      rounds[match.round - 1].push(match);
    }
  }
  for (const round of rounds) {
    round.sort((a, b) => a.position - b.position);
  }
  return rounds;
}
