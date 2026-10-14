// Eies av rolle E. Se AGENTS.md.

import { Link } from 'react-router';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { getEngine } from '../../formats';
import { useTournaments } from '../../hooks/useTournaments';
import { tournamentService } from '../../store/tournamentService';
import type { TournamentStatus } from '../../types';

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

export function HomePage() {
  const { tournaments, loading } = useTournaments();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-amber-400">Turneringer</h1>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/new"
            className="inline-flex items-center justify-center rounded-lg bg-amber-400 px-4 py-2 text-base font-medium text-slate-950 hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            Ny turnering
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              void tournamentService.seedDemoData();
            }}
          >
            Last inn demodata
          </Button>
        </div>
      </div>

      {loading ? <p className="text-slate-400">Laster turneringer…</p> : null}

      {!loading && tournaments.length === 0 ? (
        <EmptyState
          title="Ingen turneringer ennå"
          description="Opprett en ny turnering, eller last inn demodata for å se hvordan listen ser ut."
          action={
            <Button
              onClick={() => {
                void tournamentService.seedDemoData();
              }}
            >
              Last inn demodata
            </Button>
          }
        />
      ) : null}

      {!loading && tournaments.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {tournaments.map((tournament) => {
            const engine = getEngine(tournament.format);
            return (
              <li key={tournament.id}>
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <Link
                        to={`/t/${tournament.id}`}
                        className="rounded-md text-lg font-semibold text-amber-400 hover:text-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                      >
                        {tournament.name}
                      </Link>
                      <p className="mt-1 text-sm text-slate-400">{engine.label}</p>
                    </div>
                    <Badge tone={statusTone[tournament.status]}>{statusLabel[tournament.status]}</Badge>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
