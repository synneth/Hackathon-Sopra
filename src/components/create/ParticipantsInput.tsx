import { useState } from 'react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

type ParticipantsInputProps = {
  participants: string[];
  minParticipants: number;
  onChange: (participants: string[]) => void;
};

export function ParticipantsInput({ participants, minParticipants, onChange }: ParticipantsInputProps) {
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
    onChange(participants.filter((_, i) => i !== index));
  }

  const enough = participants.length >= minParticipants;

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
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"
            >
              <span className="min-w-0 truncate text-slate-100">
                <span className="mr-2 text-slate-400">{index + 1}.</span>
                {name}
              </span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Fjern ${name}`}
                onClick={() => removeParticipant(index)}
              >
                Fjern
              </Button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-slate-400">Ingen deltakere ennå. Rekkefølgen bestemmer seedingen.</p>
      )}
    </div>
  );
}
