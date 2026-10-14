import { useState } from 'react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { getRankedNames, parseRanking, rankingKey } from './seeding';
import type { RankingTexts } from './seeding';

type ParticipantsInputProps = {
  participants: string[];
  minParticipants: number;
  rankings: RankingTexts;
  onChange: (participants: string[]) => void;
  onRankingChange: (name: string, text: string) => void;
};

export function ParticipantsInput({
  participants,
  minParticipants,
  rankings,
  onChange,
  onRankingChange,
}: ParticipantsInputProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  function addParticipant() {
    const name = draft.trim();
    if (name === '') {
      return;
    }
    const exists = participants.some((p) => p.toLocaleLowerCase('nb') === name.toLocaleLowerCase('nb'));
    if (exists) {
      setError(`«${name}» er allerede lagt til.`);
      return;
    }
    onChange([...participants, name]);
    setDraft('');
    setError(undefined);
  }

  function removeParticipant(index: number) {
    onRankingChange(participants[index], '');
    onChange(participants.filter((_, i) => i !== index));
  }

  const enough = participants.length >= minParticipants;
  const rankedNames = getRankedNames(participants, rankings);
  const unrankedCount = participants.length - rankedNames.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-100">Deltakere</h2>
        <Badge tone={enough ? 'success' : 'warning'}>
          {participants.length} lagt til (minst {minParticipants})
        </Badge>
      </div>

      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            label="Legg til deltaker"
            placeholder="Skriv et navn og trykk Enter"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(undefined);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addParticipant();
              }
            }}
            error={error}
            maxLength={60}
          />
        </div>
        <Button variant="secondary" onClick={addParticipant} disabled={draft.trim() === ''}>
          Legg til
        </Button>
      </div>

      {participants.length > 0 ? (
        <ol className="flex flex-col gap-2">
          {participants.map((name, index) => (
            <li
              key={name}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
            >
              <span className="min-w-0 truncate text-slate-100">
                <span className="mr-2 text-slate-400">{index + 1}.</span>
                {name}
              </span>
              <div className="flex items-center gap-2">
                <div className="w-40">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    placeholder="Rangering"
                    aria-label={`Rangering for ${name}`}
                    value={rankings[rankingKey(name)] ?? ''}
                    onChange={(e) => onRankingChange(name, e.target.value)}
                    error={
                      (rankings[rankingKey(name)] ?? '') !== '' && parseRanking(rankings[rankingKey(name)]) === null
                        ? 'Bruk et helt tall fra 1.'
                        : undefined
                    }
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Fjern ${name}`}
                  onClick={() => removeParticipant(index)}
                >
                  Fjern
                </Button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-slate-400">Ingen deltakere ennå.</p>
      )}

      <p className="text-sm text-slate-400">
        Rangering er valgfritt. Lavere tall er bedre (1 = best). Rangerte deltakere seedes først, og deltakere uten
        rangering trekkes tilfeldig når turneringen opprettes.
      </p>
      {participants.length > 0 ? (
        <p className="text-sm text-slate-100">
          <span className="text-slate-400">Seeding: </span>
          {rankedNames.map((name, index) => `${index + 1}. ${name}`).join(', ')}
          {rankedNames.length > 0 && unrankedCount > 0 ? ', ' : ''}
          {unrankedCount > 0
            ? rankedNames.length === 0
              ? 'tilfeldig rekkefølge'
              : `deretter ${unrankedCount} tilfeldig`
            : ''}
        </p>
      ) : null}
    </div>
  );
}
