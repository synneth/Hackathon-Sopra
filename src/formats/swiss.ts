import { createId } from '../lib/id';
import type {
  FormatEngine,
  FormatSettingField,
  Match,
  Participant,
  Standing,
  StandingState,
  Tournament,
  TournamentSettings,
} from '../types';

const settingsFields: FormatSettingField[] = [
  { key: 'swissWinsToAdvance', label: 'Seire for å gå videre', labelEn: 'Wins to advance', min: 1, max: 5, defaultValue: 3 },
  { key: 'swissLossesToEliminate', label: 'Tap før man er ute', labelEn: 'Losses before elimination', min: 1, max: 5, defaultValue: 3 },
];

type PlayerRecord = {
  participant: Participant;
  wins: number;
  losses: number;
  played: number;
  scoreFor: number;
  scoreAgainst: number;
  opponentIds: string[];
  hadBye: boolean;
  buchholz: number;
};

function limits(settings: TournamentSettings): { winsToAdvance: number; lossesToEliminate: number } {
  return {
    winsToAdvance: settings.swissWinsToAdvance ?? 3,
    lossesToEliminate: settings.swissLossesToEliminate ?? 3,
  };
}

function playerState(record: PlayerRecord, settings: TournamentSettings): StandingState {
  const { winsToAdvance, lossesToEliminate } = limits(settings);
  if (record.wins >= winsToAdvance) return 'advanced';
  if (record.losses >= lossesToEliminate) return 'eliminated';
  return 'active';
}

function recordsOf(tournament: Tournament): PlayerRecord[] {
  const records = new Map<string, PlayerRecord>();
  for (const participant of tournament.participants) {
    records.set(participant.id, {
      participant,
      wins: 0,
      losses: 0,
      played: 0,
      scoreFor: 0,
      scoreAgainst: 0,
      opponentIds: [],
      hadBye: false,
      buchholz: 0,
    });
  }

  for (const match of tournament.matches) {
    if (match.status !== 'completed') continue;
    if (match.isBye) {
      const byeId = match.winnerId ?? match.participantAId;
      const bye = byeId ? records.get(byeId) : undefined;
      if (bye) {
        bye.wins += 1;
        bye.hadBye = true;
      }
      continue;
    }
    if (!match.participantAId || !match.participantBId || !match.winnerId) continue;
    const playerA = records.get(match.participantAId);
    const playerB = records.get(match.participantBId);
    if (!playerA || !playerB) continue;
    playerA.played += 1;
    playerB.played += 1;
    playerA.scoreFor += match.scoreA ?? 0;
    playerA.scoreAgainst += match.scoreB ?? 0;
    playerB.scoreFor += match.scoreB ?? 0;
    playerB.scoreAgainst += match.scoreA ?? 0;
    playerA.opponentIds.push(playerB.participant.id);
    playerB.opponentIds.push(playerA.participant.id);
    if (match.winnerId === playerA.participant.id) {
      playerA.wins += 1;
      playerB.losses += 1;
    } else {
      playerB.wins += 1;
      playerA.losses += 1;
    }
  }

  for (const record of records.values()) {
    record.buchholz = record.opponentIds.reduce((sum, id) => sum + (records.get(id)?.wins ?? 0), 0);
  }
  return [...records.values()];
}

function byRank(a: PlayerRecord, b: PlayerRecord): number {
  if (b.wins !== a.wins) return b.wins - a.wins;
  if (a.losses !== b.losses) return a.losses - b.losses;
  if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
  return a.participant.seed - b.participant.seed;
}

function scheduledMatch(round: number, position: number, participantAId: string, participantBId: string): Match {
  return {
    id: createId(),
    round,
    position,
    participantAId,
    participantBId,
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

function byeMatch(round: number, position: number, participantId: string): Match {
  return {
    id: createId(),
    round,
    position,
    participantAId: participantId,
    participantBId: null,
    scoreA: null,
    scoreB: null,
    status: 'completed',
    winnerId: participantId,
    isDraw: false,
    isBye: true,
    nextMatchId: null,
    nextSlot: null,
  };
}

function sameRecord(a: PlayerRecord, b: PlayerRecord): boolean {
  return a.wins === b.wins && a.losses === b.losses;
}

function hasMet(a: PlayerRecord, b: PlayerRecord): boolean {
  return a.opponentIds.includes(b.participant.id);
}

function generateRoundOne(participants: Participant[]): Match[] {
  const field = [...participants].sort((a, b) => a.seed - b.seed);
  const bye = field.length % 2 === 1 ? field.pop() ?? null : null;
  const half = field.length / 2;
  const matches: Match[] = [];
  for (let index = 0; index < half; index += 1) {
    matches.push(scheduledMatch(1, matches.length, field[index].id, field[index + half].id));
  }
  if (bye) matches.push(byeMatch(1, matches.length, bye.id));
  return matches;
}

function pairNextRound(tournament: Tournament, round: number): Match[] {
  const pool = recordsOf(tournament)
    .filter((record) => playerState(record, tournament.settings) === 'active')
    .sort(byRank);
  let bye: PlayerRecord | null = null;
  if (pool.length % 2 === 1) {
    let byeAt = pool.length - 1;
    for (let index = pool.length - 1; index >= 0; index -= 1) {
      if (!pool[index].hadBye) {
        byeAt = index;
        break;
      }
    }
    bye = pool.splice(byeAt, 1)[0] ?? null;
  }

  const matches: Match[] = [];
  let remaining = pool;
  while (remaining.length >= 2) {
    const first = remaining[0];
    const rest = remaining.slice(1);
    const opponent =
      rest.find((record) => sameRecord(first, record) && !hasMet(first, record)) ??
      rest.find((record) => !hasMet(first, record)) ??
      rest[0];
    if (!opponent) break;
    matches.push(scheduledMatch(round, matches.length, first.participant.id, opponent.participant.id));
    remaining = remaining.filter((record) => record !== first && record !== opponent);
  }
  if (bye) matches.push(byeMatch(round, matches.length, bye.participant.id));
  return matches;
}

function roundIsComplete(tournament: Tournament, round: number): boolean {
  const matches = tournament.matches.filter((match) => match.round === round);
  return matches.length > 0 && matches.every((match) => match.status === 'completed');
}

function standingsOf(tournament: Tournament): Standing[] {
  return recordsOf(tournament)
    .sort(byRank)
    .map((record, index) => ({
      participantId: record.participant.id,
      rank: index + 1,
      played: record.played,
      wins: record.wins,
      draws: 0,
      losses: record.losses,
      scoreFor: record.scoreFor,
      scoreAgainst: record.scoreAgainst,
      points: record.wins * tournament.settings.pointsForWin + record.losses * tournament.settings.pointsForLoss,
      tiebreak: record.buchholz,
      state: playerState(record, tournament.settings),
    }));
}

export const swiss: FormatEngine = {
  id: 'swiss',
  label: 'Sveitsisk (Swiss stage)',
  labelEn: 'Swiss stage',
  description: 'Lag med lik rekord møtes hver runde. Nok seire = videre, nok tap = ute.',
  descriptionEn: 'Teams with the same record meet each round. Enough wins and you advance, enough losses and you are out.',
  view: 'table',
  minParticipants: 4,
  allowsDraws: false,
  settingsFields,
  generateMatches(participants: Participant[], _settings: TournamentSettings): Match[] {
    return generateRoundOne(participants);
  },
  recordResult(tournament: Tournament, matchId: string, scoreA: number, scoreB: number): Tournament {
    const match = tournament.matches.find((item) => item.id === matchId);
    if (!match) throw new Error('Fant ikke kampen.');
    if (tournament.matches.some((item) => item.round > match.round)) {
      throw new Error('Kan ikke endre resultatet fordi neste runde allerede er satt opp.');
    }
    if (scoreA === scoreB) throw new Error('Uavgjort er ikke tillatt i dette formatet.');
    if (match.participantAId === null || match.participantBId === null) {
      throw new Error('Begge deltakere må være klare før resultatet kan registreres.');
    }

    const winnerId = scoreA > scoreB ? match.participantAId : match.participantBId;
    let next: Tournament = {
      ...tournament,
      matches: tournament.matches.map((item) =>
        item.id === matchId
          ? { ...item, scoreA, scoreB, status: 'completed', winnerId, isDraw: false }
          : item,
      ),
    };

    let round = match.round;
    while (roundIsComplete(next, round)) {
      const stillActive = standingsOf(next).some((standing) => standing.state === 'active');
      if (!stillActive) break;
      const following = round + 1;
      if (next.matches.some((item) => item.round === following)) break;
      const created = pairNextRound(next, following);
      if (created.length === 0) break;
      next = { ...next, matches: [...next.matches, ...created] };
      round = following;
    }
    return next;
  },
  getStandings(tournament: Tournament): Standing[] {
    return standingsOf(tournament);
  },
  isComplete(tournament: Tournament): boolean {
    return standingsOf(tournament).every((standing) => standing.state !== 'active');
  },
  getWinnerId(tournament: Tournament): string | null {
    if (!standingsOf(tournament).every((standing) => standing.state !== 'active')) return null;
    return standingsOf(tournament)[0]?.participantId ?? null;
  },
};
