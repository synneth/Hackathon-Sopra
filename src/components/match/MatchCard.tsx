import { useState } from 'react';
import { Button } from '../ui/Button';
import { ResultForm } from './ResultForm';
import { useStrings } from '../../hooks/useLanguage';
import type { Translations } from '../../lib/i18n';
import { getParticipantName } from '../../lib/tournament';
import type { Match, Tournament } from '../../types';

const strings: Translations<{
  walkover: string;
  autoAdvance: string;
  draw: string;
  completed: string;
  notPlayed: string;
  waiting: string;
  edit: string;
  record: string;
}> = {
  no: {
    walkover: 'Walkover',
    autoAdvance: 'Går videre automatisk',
    draw: 'Uavgjort',
    completed: 'Ferdig',
    notPlayed: 'Ikke spilt',
    waiting: 'Venter på motstander',
    edit: 'Endre',
    record: 'Registrer resultat',
  },
  en: {
    walkover: 'Walkover',
    autoAdvance: 'Advances automatically',
    draw: 'Draw',
    completed: 'Finished',
    notPlayed: 'Not played',
    waiting: 'Waiting for opponent',
    edit: 'Edit',
    record: 'Record result',
  },
};

type MatchCardProps = {
  tournament: Tournament;
  match: Match;
};

type SlotRowProps = {
  name: string;
  score: number | null;
  isWinner: boolean;
  isKnown: boolean;
};

function SlotRow({ name, score, isWinner, isKnown }: SlotRowProps) {
  const nameClass = !isKnown ? 'italic text-slate-500' : isWinner ? 'font-semibold text-emerald-300' : 'text-slate-100';
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={`min-w-0 truncate ${nameClass}`}>{name}</span>
      <span className={`shrink-0 tabular-nums ${isWinner ? 'font-semibold text-emerald-300' : 'text-slate-300'}`}>
        {score ?? ''}
      </span>
    </div>
  );
}

export function MatchCard({ tournament, match }: MatchCardProps) {
  const [editing, setEditing] = useState(false);
  const t = useStrings(strings);

  const completed = match.status === 'completed';
  const ready = match.participantAId !== null && match.participantBId !== null;
  const canRecord = ready && !match.isBye && tournament.status !== 'finished';

  const winnerA = match.winnerId !== null && match.winnerId === match.participantAId;
  const winnerB = match.winnerId !== null && match.winnerId === match.participantBId;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900 p-3 text-sm">
      <SlotRow
        name={getParticipantName(tournament, match.participantAId)}
        score={match.scoreA}
        isWinner={winnerA}
        isKnown={match.participantAId !== null}
      />
      <SlotRow
        name={match.isBye ? t.walkover : getParticipantName(tournament, match.participantBId)}
        score={match.scoreB}
        isWinner={winnerB}
        isKnown={match.participantBId !== null || match.isBye}
      />

      {editing ? (
        <ResultForm tournament={tournament} match={match} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className={completed ? 'text-emerald-400' : 'text-slate-400'}>
            {match.isBye ? t.autoAdvance : completed ? (match.isDraw ? t.draw : t.completed) : ready ? t.notPlayed : t.waiting}
          </span>
          {canRecord ? (
            <Button variant={completed ? 'ghost' : 'primary'} size="sm" onClick={() => setEditing(true)}>
              {completed ? t.edit : t.record}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
