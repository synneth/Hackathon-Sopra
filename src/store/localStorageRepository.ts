import type { Tournament } from '../types';
import type { TournamentRepository } from './repository';

const STORAGE_KEY = 'nome-games:tournaments:v1';

const listeners = new Set<() => void>();

function readAll(): Tournament[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Tournament[];
  } catch {
    return [];
  }
}

function writeAll(tournaments: Tournament[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tournaments));
}

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

export const localStorageRepository: TournamentRepository = {
  async list() {
    return readAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async get(id) {
    return readAll().find((tournament) => tournament.id === id) ?? null;
  },

  async save(tournament) {
    const tournaments = readAll();
    const index = tournaments.findIndex((item) => item.id === tournament.id);
    if (index === -1) {
      tournaments.push(tournament);
    } else {
      tournaments[index] = tournament;
    }
    writeAll(tournaments);
    notify();
  },

  async remove(id) {
    writeAll(readAll().filter((tournament) => tournament.id !== id));
    notify();
  },

  subscribe(listener) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  },
};
