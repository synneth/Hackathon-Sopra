import { MatchCard } from '../match/MatchCard';
import { useStrings } from '../../hooks/useLanguage';
import type { Translations } from '../../lib/i18n';
import { getMatchesByRound } from '../../lib/tournament';
import type { Match, Tournament } from '../../types';

type BracketProps = {
  tournament: Tournament;
};

const strings: Translations<{ none: string; final: string; round: (n: number) => string }> = {
  no: { none: 'Ingen kamper ennå.', final: 'Finale', round: (n) => `Runde ${n}` },
  en: { none: 'No matches yet.', final: 'Final', round: (n) => `Round ${n}` },
};

function isFinal(matches: Match[]): boolean {
  // Only the final has a single match with nowhere to advance to.
  return matches.length === 1 && matches[0].nextMatchId === null;
}

export function Bracket({ tournament }: BracketProps) {
  const t = useStrings(strings);
  const rounds = getMatchesByRound(tournament).filter((matches) => matches.length > 0);

  if (rounds.length === 0) {
    return <p className="text-slate-400">{t.none}</p>;
  }

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max gap-6">
        {rounds.map((matches) => {
          const roundNumber = matches[0].round;
          return (
            <section key={roundNumber} className="flex w-60 flex-col">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-amber-400">
                {isFinal(matches) ? t.final : t.round(roundNumber)}
              </h2>
              <div className="flex flex-1 flex-col justify-around gap-4">
                {matches.map((match) => (
                  <MatchCard key={match.id} tournament={tournament} match={match} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
