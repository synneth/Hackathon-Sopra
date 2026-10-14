// Eies av rolle D. Se AGENTS.md.

import { useParams } from 'react-router';
import { Badge } from '../../components/ui/Badge';
import { getEngine } from '../../formats';
import { useTournament } from '../../hooks/useTournament';
import { getMatchesByRound, getParticipantName } from '../../lib/tournament';
import type { Match, Tournament, TournamentStatus } from '../../types';

const statusLabel: Record<TournamentStatus, string> = {
  draft: 'Utkast',
  ongoing: 'Pågår',
  finished: 'Ferdig',
};

const statusTone: Record<TournamentStatus, 'neutral' | 'success' | 'warning'> = {
  draft: 'neutral',
  ongoing: 'warning',
  finished: 'success',
};

function matchSummary(tournament: Tournament, match: Match): string {
  const nameA = getParticipantName(tournament, match.participantAId);
  const nameB = getParticipantName(tournament, match.participantBId);
  if (match.isBye) return `${nameA} (walkover)`;
  if (match.status === 'completed') {
    const score = match.isDraw ? `${match.scoreA}–${match.scoreB}, uavgjort` : `${match.scoreA}–${match.scoreB}`;
    return `${nameA} – ${nameB}: ${score}`;
  }
  return `${nameA} – ${nameB} (ikke spilt)`;
}

export function TournamentPage() {
  const { id } = useParams();
  const { tournament, loading } = useTournament(id);

  if (loading) {
    return <p className="text-slate-400">Laster turnering…</p>;
  }

  if (!tournament) {
    return <p className="text-slate-100">Fant ikke turneringen.</p>;
  }

  const engine = getEngine(tournament.format);
  const rounds = getMatchesByRound(tournament);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold text-amber-400">{tournament.name}</h1>
        <Badge tone={statusTone[tournament.status]}>{statusLabel[tournament.status]}</Badge>
      </div>
      <p className="text-slate-400">{engine.label}</p>

      {/* TODO(D): erstatt debug-listen med bracket eller tabell ut fra engine.view */}
      <div className="flex flex-col gap-4">
        {rounds.map((matches, index) => (
          <section key={tournament.id + index} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="mb-2 font-semibold text-slate-100">Runde {index + 1}</h2>
            <ul className="flex flex-col gap-1 text-sm text-slate-300">
              {matches.map((match) => (
                <li key={match.id}>{matchSummary(tournament, match)}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
