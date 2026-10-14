// Eies av rolle D. Se AGENTS.md.

import { Link, useParams } from 'react-router';
import { Bracket } from '../../components/bracket/Bracket';
import { Confetti } from '../../components/match/Confetti';
import { Mascot } from '../../components/match/Mascot';
import { useWinnerCelebration } from '../../components/match/useWinnerCelebration';
import { WinnerBanner } from '../../components/match/WinnerBanner';
import { fallbackStandings } from '../../components/table/fallbackStandings';
import { MatchList } from '../../components/table/MatchList';
import { StandingsTable } from '../../components/table/StandingsTable';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { getEngine } from '../../formats';
import { useLanguage, useStrings } from '../../hooks/useLanguage';
import { useTournament } from '../../hooks/useTournament';
import { engineLabel, statusLabel, type Translations } from '../../lib/i18n';
import { getParticipantName } from '../../lib/tournament';
import type { FormatEngine, Standing, Tournament, TournamentStatus } from '../../types';
import { ExportImageButton } from './ExportImageButton';

const strings: Translations<{
  table: string;
  matches: string;
  loading: string;
  notFoundTitle: string;
  notFoundDescription: string;
  backToList: string;
  allTournaments: string;
  participants: (n: number) => string;
}> = {
  no: {
    table: 'Tabell',
    matches: 'Kamper',
    loading: 'Laster turnering…',
    notFoundTitle: 'Fant ikke turneringen',
    notFoundDescription: 'Den kan ha blitt slettet, eller lenken er feil.',
    backToList: 'Tilbake til turneringer',
    allTournaments: '← Alle turneringer',
    participants: (n) => `${n} deltakere`,
  },
  en: {
    table: 'Standings',
    matches: 'Matches',
    loading: 'Loading tournament…',
    notFoundTitle: 'Tournament not found',
    notFoundDescription: 'It may have been deleted, or the link is wrong.',
    backToList: 'Back to tournaments',
    allTournaments: '← All tournaments',
    participants: (n) => `${n} participants`,
  },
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
  const t = useStrings(strings);
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-slate-100">{t.table}</h2>
        <StandingsTable tournament={tournament} standings={standings} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold text-slate-100">{t.matches}</h2>
        <MatchList tournament={tournament} />
      </section>
    </div>
  );
}

export function TournamentPage() {
  const { id } = useParams();
  const { tournament, loading } = useTournament(id);
  const { celebrate, stop } = useWinnerCelebration(id, tournament?.status);
  const t = useStrings(strings);
  const { language } = useLanguage();

  if (loading) {
    return <p className="text-slate-400">{t.loading}</p>;
  }

  if (!tournament) {
    return (
      <EmptyState
        title={t.notFoundTitle}
        description={t.notFoundDescription}
        action={
          <Link to="/" className="rounded-md font-medium text-amber-400 hover:text-amber-300">
            {t.backToList}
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
          {t.allTournaments}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-amber-400">{tournament.name}</h1>
          <Badge tone={statusTone[tournament.status]}>{statusLabel(tournament.status, language)}</Badge>
        </div>
        <p className="text-slate-400">
          {engineLabel(engine, language)} · {t.participants(tournament.participants.length)}
        </p>
        {tournament.description ? <p className="text-slate-300">{tournament.description}</p> : null}
        {tournament.matches.length > 0 ? (
          <ExportImageButton tournament={tournament} engine={engine} standings={standings} />
        ) : null}
      </div>

      {winnerName ? <WinnerBanner name={winnerName} /> : null}
      {celebrate && winnerName ? <Confetti onDone={stop} /> : null}
      <Mascot />

      {engine.view === 'bracket' ? <Bracket tournament={tournament} /> : <TableView tournament={tournament} standings={standings} />}
    </section>
  );
}
