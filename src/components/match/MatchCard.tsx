import { useState } from 'react';
import { Button } from '../ui/Button';
import { ResultForm } from './ResultForm';
import { getParticipantName } from '../../lib/tournament';
import type { Match, Tournament } from '../../types';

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
        name={match.isBye ? 'Walkover' : getParticipantName(tournament, match.participantBId)}
        score={match.scoreB}
        isWinner={winnerB}
        isKnown={match.participantBId !== null || match.isBye}
      />

      {editing ? (
        <ResultForm tournament={tournament} match={match} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className={completed ? 'text-emerald-400' : 'text-slate-400'}>
            {match.isBye ? 'Går videre automatisk' : completed ? (match.isDraw ? 'Uavgjort' : 'Ferdig') : ready ? 'Ikke spilt' : 'Venter på motstander'}
          </span>
          {canRecord ? (
            <Button variant={completed ? 'ghost' : 'primary'} size="sm" onClick={() => setEditing(true)}>
              {completed ? 'Endre' : 'Registrer resultat'}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
