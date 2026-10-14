import { getEngine } from '../formats';
import { createId } from '../lib/id';
import { now } from '../lib/tournament';
import type { CreateTournamentInput, Result, Tournament, TournamentSettings } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { sampleTournaments } from '../mocks/sampleTournaments';
import { repository } from './index';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function isWholeNumber(value: number): boolean {
  return Number.isInteger(value);
}

export async function createTournament(input: CreateTournamentInput): Promise<Result<Tournament>> {
  const name = input.name.trim();
  if (name.length === 0) {
    return { ok: false, error: 'Turneringen må ha et navn.' };
  }

  const participantNames = input.participantNames.map((participantName) => participantName.trim()).filter((participantName) => participantName.length > 0);
  const seen = new Set<string>();
  for (const participantName of participantNames) {
    const key = participantName.toLocaleLowerCase('nb');
    if (seen.has(key)) {
      return { ok: false, error: `Deltakernavn må være unike: ${participantName}.` };
    }
    seen.add(key);
  }

  const engine = getEngine(input.format);
  if (participantNames.length < engine.minParticipants) {
    return { ok: false, error: `Formatet krever minst ${engine.minParticipants} deltakere.` };
  }

  const fieldDefaults: Partial<TournamentSettings> = {};
  for (const field of engine.settingsFields ?? []) {
    fieldDefaults[field.key] = field.defaultValue;
  }
  const settings: TournamentSettings = {
    ...DEFAULT_SETTINGS,
    ...fieldDefaults,
    ...input.settings,
  };

  for (const field of engine.settingsFields ?? []) {
    const value = settings[field.key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < field.min || value > field.max) {
      return { ok: false, error: `${field.label} må være mellom ${field.min} og ${field.max}.` };
    }
  }

  const participants = participantNames.map((participantName, index) => ({
    id: createId(),
    name: participantName,
    seed: index + 1,
  }));

  let matches;
  try {
    matches = engine.generateMatches(participants, settings);
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }

  const timestamp = now();
  const tournament: Tournament = {
    id: createId(),
    name,
    format: input.format,
    status: 'ongoing',
    participants,
    matches,
    settings,
    winnerId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...(input.description !== undefined ? { description: input.description } : {}),
  };

  await repository.save(tournament);
  return { ok: true, value: tournament };
}

export async function recordResult(
  tournamentId: string,
  matchId: string,
  scoreA: number,
  scoreB: number,
): Promise<Result<Tournament>> {
  const tournament = await repository.get(tournamentId);
  if (!tournament) {
    return { ok: false, error: 'Fant ikke turneringen.' };
  }

  const match = tournament.matches.find((item) => item.id === matchId);
  if (!match) {
    return { ok: false, error: 'Fant ikke kampen.' };
  }
  if (match.isBye) {
    return { ok: false, error: 'Kan ikke registrere resultat på en walkover.' };
  }
  if (match.participantAId === null || match.participantBId === null) {
    return { ok: false, error: 'Begge deltakere må være klare før resultatet kan registreres.' };
  }
  if (!isWholeNumber(scoreA) || !isWholeNumber(scoreB) || scoreA < 0 || scoreB < 0) {
    return { ok: false, error: 'Resultatet må være hele tall, 0 eller høyere.' };
  }

  const engine = getEngine(tournament.format);
  if (scoreA === scoreB && !engine.allowsDraws) {
    return { ok: false, error: 'Uavgjort er ikke tillatt i dette formatet.' };
  }

  let updated: Tournament;
  try {
    updated = engine.recordResult(tournament, matchId, scoreA, scoreB);
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }

  const finished = engine.isComplete(updated);
  const next: Tournament = {
    ...updated,
    status: finished ? 'finished' : 'ongoing',
    winnerId: finished ? engine.getWinnerId(updated) : null,
    updatedAt: now(),
  };

  await repository.save(next);
  return { ok: true, value: next };
}

export async function deleteTournament(id: string): Promise<void> {
  await repository.remove(id);
}

export async function seedDemoData(): Promise<void> {
  for (const tournament of sampleTournaments) {
    await repository.save(tournament);
  }
}

export const tournamentService = {
  createTournament,
  recordResult,
  deleteTournament,
  seedDemoData,
};
