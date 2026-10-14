// Eies av rolle D. Se AGENTS.md.

import { Link, useParams } from 'react-router';
import { Bracket } from '../../components/bracket/Bracket';
import { Confetti } from '../../components/match/Confetti';
import { useWinnerCelebration } from '../../components/match/useWinnerCelebration';
import { WinnerBanner } from '../../components/match/WinnerBanner';
import { fallbackStandings } from '../../components/table/fallbackStandings';
import { MatchList } from '../../components/table/MatchList';
import { StandingsTable } from '../../components/table/StandingsTable';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { getEngine } from '../../formats';
import { useTournament } from '../../hooks/useTournament';
import { getParticipantName } from '../../lib/tournament';
import type { FormatEngine, Standing, Tournament, TournamentStatus } from '../../types';
import { ExportImageButton } from './ExportImageButton';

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

function getStandings(tournament: Tournament, engine: FormatEngine): Standing[] {
  const engineStandings = engine.getStandings(tournament);
  // TODO(mock): fallback in case a format's getStandings returns [].
  return engineStandings.length > 0 ? engineStandings : fallbackStandings(tournament);
}

function TableView({ tournament, standings }: { tournament: Tournament; standings: Standing[] }) {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-slate-100">Tabell</h2>
        <StandingsTable tournament={tournament} standings={standings} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-slate-100">Kamper</h2>
        <MatchList tournament={tournament} />
      </section>
    </div>
  );
}

export function TournamentPage() {
  const { id } = useParams();
  const { tournament, loading } = useTournament(id);
  const { celebrate, stop } = useWinnerCelebration(id, tournament?.status);

  if (loading) {
    return <p className="text-slate-400">Laster turnering…</p>;
  }

  if (!tournament) {
    return (
      <EmptyState
        title="Fant ikke turneringen"
        description="Den kan ha blitt slettet, eller lenken er feil."
        action={
          <Link to="/" className="rounded-md font-medium text-amber-400 hover:text-amber-300">
            Tilbake til turneringer
          </Link>
        }
      />
    );
  }

  const engine = getEngine(tournament.format);
  const standings = getStandings(tournament, engine);
  const winnerName = tournament.status === 'finished' && tournament.winnerId !== null
    ? getParticipantName(tournament, tournament.winnerId)
    : null;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link to="/" className="w-fit rounded-md text-sm text-slate-400 hover:text-amber-400">
          ← Alle turneringer
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-amber-400">{tournament.name}</h1>
          <Badge tone={statusTone[tournament.status]}>{statusLabel[tournament.status]}</Badge>
        </div>
        <p className="text-slate-400">
          {engine.label} · {tournament.participants.length} deltakere
        </p>
        {tournament.description ? <p className="text-slate-300">{tournament.description}</p> : null}
        {tournament.matches.length > 0 ? (
          <ExportImageButton tournament={tournament} engine={engine} standings={standings} />
        ) : null}
      </div>

      {winnerName ? <WinnerBanner name={winnerName} /> : null}
      {celebrate && winnerName ? <Confetti onDone={stop} /> : null}

      {engine.view === 'bracket' ? <Bracket tournament={tournament} /> : <TableView tournament={tournament} standings={standings} />}
    </section>
  );
}
