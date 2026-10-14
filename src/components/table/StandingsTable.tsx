import { Badge } from '../ui/Badge';
import { useLanguage, useStrings } from '../../hooks/useLanguage';
import { standingStateLabel, type Translations } from '../../lib/i18n';
import { getParticipantName } from '../../lib/tournament';
import type { Standing, StandingState, Tournament } from '../../types';

type StandingsTableProps = {
  tournament: Tournament;
  standings: Standing[];
};

type Column = { short: string; title: string };

const strings: Translations<{
  participant: string;
  played: Column;
  wins: Column;
  draws: Column;
  losses: Column;
  diff: Column;
  points: string;
  status: string;
}> = {
  no: {
    participant: 'Deltaker',
    played: { short: 'K', title: 'Kamper spilt' },
    wins: { short: 'S', title: 'Seire' },
    draws: { short: 'U', title: 'Uavgjort' },
    losses: { short: 'T', title: 'Tap' },
    diff: { short: '+/-', title: 'Poengdifferanse' },
    points: 'P',
    status: 'Status',
  },
  en: {
    participant: 'Participant',
    played: { short: 'P', title: 'Played' },
    wins: { short: 'W', title: 'Wins' },
    draws: { short: 'D', title: 'Draws' },
    losses: { short: 'L', title: 'Losses' },
    diff: { short: '+/-', title: 'Score difference' },
    points: 'Pts',
    status: 'Status',
  },
};

const stateTone: Record<StandingState, 'neutral' | 'success' | 'danger'> = {
  active: 'neutral',
  advanced: 'success',
  eliminated: 'danger',
};

export function StandingsTable({ tournament, standings }: StandingsTableProps) {
  const t = useStrings(strings);
  const { language } = useLanguage();
  const showTiebreak = standings.some((row) => row.tiebreak !== undefined);
  const showState = standings.some((row) => row.state !== undefined);
  const cell = 'px-2 py-2 text-right tabular-nums';

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
      <table className="w-full text-sm">
        <thead className="border-b border-slate-800 text-xs uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-3 py-2 text-left">#</th>
            <th className="px-2 py-2 text-left">{t.participant}</th>
            {[t.played, t.wins, t.draws, t.losses, t.diff].map((column) => (
              <th key={column.title} className={cell} title={column.title}>
                {column.short}
              </th>
            ))}
            {showTiebreak ? <th className={cell} title="Tiebreak">TB</th> : null}
            <th className={`${cell} pr-3 text-amber-400`}>{t.points}</th>
            {showState ? <th className="px-3 py-2 text-left">{t.status}</th> : null}
          </tr>
        </thead>
        <tbody>
          {standings.map((row) => {
            const isLeader = row.rank === 1 && row.played > 0;
            const diff = row.scoreFor - row.scoreAgainst;
            return (
              <tr key={row.participantId} className="border-b border-slate-800 last:border-0">
                <td className="px-3 py-2 tabular-nums text-slate-400">{row.rank}</td>
                <td className={`px-2 py-2 ${isLeader ? 'font-semibold text-emerald-300' : 'text-slate-100'}`}>
                  {getParticipantName(tournament, row.participantId)}
                </td>
                <td className={cell}>{row.played}</td>
                <td className={cell}>{row.wins}</td>
                <td className={cell}>{row.draws}</td>
                <td className={cell}>{row.losses}</td>
                <td className={cell}>{diff > 0 ? `+${diff}` : diff}</td>
                {showTiebreak ? <td className={cell}>{row.tiebreak ?? ''}</td> : null}
                <td className={`${cell} pr-3 font-semibold text-slate-100`}>{row.points}</td>
                {showState ? (
                  <td className="px-3 py-2">
                    {row.state ? <Badge tone={stateTone[row.state]}>{standingStateLabel(row.state, language)}</Badge> : null}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
