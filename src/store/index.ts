import { localStorageRepository } from './localStorageRepository';
import type { TournamentRepository } from './repository';

// The only place that selects the storage implementation.
// Switch to apiRepository here when a backend is added.
export const repository: TournamentRepository = localStorageRepository;
