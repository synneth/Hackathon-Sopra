import { getEngine } from '../formats';
import { settingFieldLabel, translateEngineError } from '../lib/i18n';
import { createId } from '../lib/id';
import { getLanguage } from '../lib/language';
import { now } from '../lib/tournament';
import type { CreateTournamentInput, Result, Tournament, TournamentSettings } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { sampleTournaments } from '../mocks/sampleTournaments';
import { repository } from './index';

function errorMessage(err: unknown): string {
  return translateEngineError(err instanceof Error ? err.message : String(err), getLanguage());
}

function fail<T>(no: string, en: string): Result<T> {
  return { ok: false, error: getLanguage() === 'en' ? en : no };
}

function isWholeNumber(value: number): boolean {
  return Number.isInteger(value);
}

export async function createTournament(input: CreateTournamentInput): Promise<Result<Tournament>> {
  const name = input.name.trim();
  if (name.length === 0) {
    return fail('Turneringen må ha et navn.', 'The tournament needs a name.');
  }

  const participantNames = input.participantNames.map((participantName) => participantName.trim()).filter((participantName) => participantName.length > 0);
  const seen = new Set<string>();
  for (const participantName of participantNames) {
    const key = participantName.toLocaleLowerCase('nb');
    if (seen.has(key)) {
      return fail(`Deltakernavn må være unike: ${participantName}.`, `Participant names must be unique: ${participantName}.`);
    }
    seen.add(key);
  }

  const engine = getEngine(input.format);
  if (participantNames.length < engine.minParticipants) {
    return fail(
      `Formatet krever minst ${engine.minParticipants} deltakere.`,
      `This format needs at least ${engine.minParticipants} participants.`,
    );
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
      return fail(
        `${settingFieldLabel(field, 'no')} må være mellom ${field.min} og ${field.max}.`,
        `${settingFieldLabel(field, 'en')} must be between ${field.min} and ${field.max}.`,
      );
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
    return fail('Fant ikke turneringen.', 'Tournament not found.');
  }

  const match = tournament.matches.find((item) => item.id === matchId);
  if (!match) {
    return fail('Fant ikke kampen.', 'Match not found.');
  }
  if (match.isBye) {
    return fail('Kan ikke registrere resultat på en walkover.', 'Cannot record a result for a walkover.');
  }
  if (match.participantAId === null || match.participantBId === null) {
    return fail(
      'Begge deltakere må være klare før resultatet kan registreres.',
      'Both participants must be known before the result can be recorded.',
    );
  }
  if (!isWholeNumber(scoreA) || !isWholeNumber(scoreB) || scoreA < 0 || scoreB < 0) {
    return fail('Resultatet må være hele tall, 0 eller høyere.', 'Scores must be whole numbers, 0 or higher.');
  }

  const engine = getEngine(tournament.format);
  if (scoreA === scoreB && !engine.allowsDraws) {
    return fail('Uavgjort er ikke tillatt i dette formatet.', 'Draws are not allowed in this format.');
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
