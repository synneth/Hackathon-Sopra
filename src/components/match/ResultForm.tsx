import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { getEngine } from '../../formats';
import { useStrings } from '../../hooks/useLanguage';
import type { Translations } from '../../lib/i18n';
import { getParticipantName } from '../../lib/tournament';
import { tournamentService } from '../../store/tournamentService';
import type { Match, Tournament } from '../../types';
import { announceResult } from './mascotEvents';

type ResultFormProps = {
  tournament: Tournament;
  match: Match;
  onDone: () => void;
};

const strings: Translations<{
  bothScores: string;
  noDraws: string;
  saving: string;
  save: string;
  cancel: string;
}> = {
  no: {
    bothScores: 'Fyll inn poeng for begge.',
    noDraws: 'Uavgjort er ikke lov i dette formatet.',
    saving: 'Lagrer…',
    save: 'Lagre resultat',
    cancel: 'Avbryt',
  },
  en: {
    bothScores: 'Enter a score for both.',
    noDraws: 'Draws are not allowed in this format.',
    saving: 'Saving…',
    save: 'Save result',
    cancel: 'Cancel',
  },
};

function toScore(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function ResultForm({ tournament, match, onDone }: ResultFormProps) {
  const [scoreA, setScoreA] = useState(match.scoreA !== null ? String(match.scoreA) : '');
  const [scoreB, setScoreB] = useState(match.scoreB !== null ? String(match.scoreB) : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const t = useStrings(strings);

  const engine = getEngine(tournament.format);
  const nameA = getParticipantName(tournament, match.participantAId);
  const nameB = getParticipantName(tournament, match.participantBId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const a = toScore(scoreA);
    const b = toScore(scoreB);
    if (a === null || b === null) {
      setError(t.bothScores);
      return;
    }
    setSaving(true);
    setError(null);
    const res = await tournamentService.recordResult(tournament.id, match.id, a, b);
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    announceResult({ tournament, match, scoreA: a, scoreB: b, finished: res.value.status === 'finished' });
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 border-t border-slate-800 pt-3">
      <div className="grid grid-cols-2 gap-3">
        <Input
          id={`${match.id}-score-a`}
          label={nameA}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={scoreA}
          onChange={(event) => setScoreA(event.target.value)}
          autoFocus
        />
        <Input
          id={`${match.id}-score-b`}
          label={nameB}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={scoreB}
          onChange={(event) => setScoreB(event.target.value)}
        />
      </div>
      {!engine.allowsDraws ? <p className="text-xs text-slate-400">{t.noDraws}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-rose-400">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? t.saving : t.save}
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone} disabled={saving}>
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}
