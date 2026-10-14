// Eies av rolle E. Se AGENTS.md.

import { Link } from 'react-router';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { getEngine } from '../../formats';
import { useLanguage, useStrings } from '../../hooks/useLanguage';
import { useTournaments } from '../../hooks/useTournaments';
import { engineLabel, statusLabel, type Translations } from '../../lib/i18n';
import { tournamentService } from '../../store/tournamentService';
import type { TournamentStatus } from '../../types';

const strings: Translations<{
  title: string;
  newTournament: string;
  loadDemo: string;
  loading: string;
  emptyTitle: string;
  emptyDescription: string;
}> = {
  no: {
    title: 'Turneringer',
    newTournament: 'Ny turnering',
    loadDemo: 'Last inn demodata',
    loading: 'Laster turneringer…',
    emptyTitle: 'Ingen turneringer ennå',
    emptyDescription: 'Opprett en ny turnering, eller last inn demodata for å se hvordan listen ser ut.',
  },
  en: {
    title: 'Tournaments',
    newTournament: 'New tournament',
    loadDemo: 'Load demo data',
    loading: 'Loading tournaments…',
    emptyTitle: 'No tournaments yet',
    emptyDescription: 'Create a new tournament, or load demo data to see what the list looks like.',
  },
};

const statusTone: Record<TournamentStatus, 'neutral' | 'success' | 'warning'> = {
  draft: 'neutral',
  ongoing: 'warning',
  finished: 'success',
};

export function HomePage() {
  const { tournaments, loading } = useTournaments();
  const t = useStrings(strings);
  const { language } = useLanguage();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-amber-400">{t.title}</h1>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/new"
            className="inline-flex items-center justify-center rounded-lg bg-amber-400 px-4 py-2 text-base font-medium text-slate-950 hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {t.newTournament}
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              void tournamentService.seedDemoData();
            }}
          >
            {t.loadDemo}
          </Button>
        </div>
      </div>

      {loading ? <p className="text-slate-400">{t.loading}</p> : null}

      {!loading && tournaments.length === 0 ? (
        <EmptyState
          title={t.emptyTitle}
          description={t.emptyDescription}
          action={
            <Button
              onClick={() => {
                void tournamentService.seedDemoData();
              }}
            >
              {t.loadDemo}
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
                      <p className="mt-1 text-sm text-slate-400">{engineLabel(engine, language)}</p>
                    </div>
                    <Badge tone={statusTone[tournament.status]}>{statusLabel(tournament.status, language)}</Badge>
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
