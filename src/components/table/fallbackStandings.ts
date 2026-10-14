// TODO(mock): used only while the format engine's getStandings() returns []. Remove when B is done.

import type { Standing, Tournament } from '../../types';

export function fallbackStandings(tournament: Tournament): Standing[] {
  const { pointsForWin, pointsForDraw, pointsForLoss } = tournament.settings;
  const rows = new Map<string, Standing>(
    tournament.participants.map((participant) => [
      participant.id,
      { participantId: participant.id, rank: 0, played: 0, wins: 0, draws: 0, losses: 0, scoreFor: 0, scoreAgainst: 0, points: 0 },
    ]),
  );

  for (const match of tournament.matches) {
    if (match.status !== 'completed' || match.isBye) continue;
    if (match.participantAId === null || match.participantBId === null) continue;
    const a = rows.get(match.participantAId);
    const b = rows.get(match.participantBId);
    if (!a || !b) continue;
    const scoreA = match.scoreA ?? 0;
    const scoreB = match.scoreB ?? 0;

    const resultA = match.isDraw ? 'draw' : match.winnerId === a.participantId ? 'win' : 'loss';
    const resultB = match.isDraw ? 'draw' : match.winnerId === b.participantId ? 'win' : 'loss';
    rows.set(a.participantId, applyResult(a, resultA, scoreA, scoreB));
    rows.set(b.participantId, applyResult(b, resultB, scoreB, scoreA));
  }

  function applyResult(row: Standing, result: 'win' | 'draw' | 'loss', scored: number, conceded: number): Standing {
    return {
      ...row,
      played: row.played + 1,
      wins: row.wins + (result === 'win' ? 1 : 0),
      draws: row.draws + (result === 'draw' ? 1 : 0),
      losses: row.losses + (result === 'loss' ? 1 : 0),
      scoreFor: row.scoreFor + scored,
      scoreAgainst: row.scoreAgainst + conceded,
      points: row.points + (result === 'win' ? pointsForWin : result === 'draw' ? pointsForDraw : pointsForLoss),
    };
  }

  return [...rows.values()]
    .sort(
      (x, y) =>
        y.points - x.points ||
        y.scoreFor - y.scoreAgainst - (x.scoreFor - x.scoreAgainst) ||
        y.scoreFor - x.scoreFor,
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
