import { MatchCard } from '../match/MatchCard';
import { getMatchesByRound } from '../../lib/tournament';
import type { Tournament } from '../../types';

type MatchListProps = {
  tournament: Tournament;
};

export function MatchList({ tournament }: MatchListProps) {
  const rounds = getMatchesByRound(tournament).filter((matches) => matches.length > 0);

  if (rounds.length === 0) {
    return <p className="text-slate-400">Ingen kamper ennå.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {rounds.map((matches) => {
        const roundNumber = matches[0].round;
        const done = matches.every((match) => match.status === 'completed');
        return (
          <section key={roundNumber}>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-amber-400">
              Runde {roundNumber}
              {done ? <span className="ml-2 normal-case tracking-normal text-emerald-400">✓ ferdig</span> : null}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((match) => (
                <MatchCard key={match.id} tournament={tournament} match={match} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
