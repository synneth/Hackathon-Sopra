import type { Match, Tournament } from '../../types';

export type ResultAnnouncement = {
  tournament: Tournament; // as it was before the result was saved
  match: Match;
  scoreA: number;
  scoreB: number;
  finished: boolean; // true if this result finished the tournament
};

type Listener = (announcement: ResultAnnouncement) => void;

const listeners = new Set<Listener>();

// Lets the result form tell the mascot that a result was saved, without extra props on existing components
export function announceResult(announcement: ResultAnnouncement): void {
  for (const listener of listeners) {
    listener(announcement);
  }
}

export function subscribeResult(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
