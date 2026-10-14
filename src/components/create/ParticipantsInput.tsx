import { useState } from 'react';
import { useStrings } from '../../hooks/useLanguage';
import type { Translations } from '../../lib/i18n';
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

const strings: Translations<{
  title: string;
  count: (added: number, min: number) => string;
  alreadyAdded: (name: string) => string;
  add: string;
  addLabel: string;
  addPlaceholder: string;
  ranking: string;
  rankingFor: (name: string) => string;
  rankingInvalid: string;
  remove: string;
  removeName: (name: string) => string;
  none: string;
  rankingHelp: string;
  seeding: string;
  randomOrder: string;
  thenRandom: (count: number) => string;
}> = {
  no: {
    title: 'Deltakere',
    count: (added, min) => `${added} lagt til (minst ${min})`,
    alreadyAdded: (name) => `«${name}» er allerede lagt til.`,
    add: 'Legg til',
    addLabel: 'Legg til deltaker',
    addPlaceholder: 'Skriv et navn og trykk Enter',
    ranking: 'Rangering',
    rankingFor: (name) => `Rangering for ${name}`,
    rankingInvalid: 'Bruk et helt tall fra 1.',
    remove: 'Fjern',
    removeName: (name) => `Fjern ${name}`,
    none: 'Ingen deltakere ennå.',
    rankingHelp:
      'Rangering er valgfritt. Lavere tall er bedre (1 = best). Rangerte deltakere seedes først, og deltakere uten rangering trekkes tilfeldig når turneringen opprettes.',
    seeding: 'Seeding: ',
    randomOrder: 'tilfeldig rekkefølge',
    thenRandom: (count) => `deretter ${count} tilfeldig`,
  },
  en: {
    title: 'Participants',
    count: (added, min) => `${added} added (at least ${min})`,
    alreadyAdded: (name) => `“${name}” has already been added.`,
    add: 'Add',
    addLabel: 'Add participant',
    addPlaceholder: 'Type a name and press Enter',
    ranking: 'Ranking',
    rankingFor: (name) => `Ranking for ${name}`,
    rankingInvalid: 'Use a whole number from 1.',
    remove: 'Remove',
    removeName: (name) => `Remove ${name}`,
    none: 'No participants yet.',
    rankingHelp:
      'Ranking is optional. Lower is better (1 = best). Ranked participants are seeded first, and participants without a ranking are drawn at random when the tournament is created.',
    seeding: 'Seeding: ',
    randomOrder: 'random order',
    thenRandom: (count) => `then ${count} at random`,
  },
};

export function ParticipantsInput({
  participants,
  minParticipants,
  rankings,
  onChange,
  onRankingChange,
}: ParticipantsInputProps) {
  const t = useStrings(strings);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  function addParticipant() {
    const name = draft.trim();
    if (name === '') {
      return;
    }
    const exists = participants.some((p) => p.toLocaleLowerCase('nb') === name.toLocaleLowerCase('nb'));
    if (exists) {
      setError(t.alreadyAdded(name));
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
        <h2 className="text-lg font-semibold text-slate-100">{t.title}</h2>
        <Badge tone={enough ? 'success' : 'warning'}>{t.count(participants.length, minParticipants)}</Badge>
      </div>

      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            id="add-participant"
            label={t.addLabel}
            placeholder={t.addPlaceholder}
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
          {t.add}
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
                    placeholder={t.ranking}
                    aria-label={t.rankingFor(name)}
                    value={rankings[rankingKey(name)] ?? ''}
                    onChange={(e) => onRankingChange(name, e.target.value)}
                    error={
                      (rankings[rankingKey(name)] ?? '') !== '' && parseRanking(rankings[rankingKey(name)]) === null
                        ? t.rankingInvalid
                        : undefined
                    }
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={t.removeName(name)}
                  onClick={() => removeParticipant(index)}
                >
                  {t.remove}
                </Button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-slate-400">{t.none}</p>
      )}

      <p className="text-sm text-slate-400">{t.rankingHelp}</p>
      {participants.length > 0 ? (
        <p className="text-sm text-slate-100">
          <span className="text-slate-400">{t.seeding}</span>
          {rankedNames.map((name, index) => `${index + 1}. ${name}`).join(', ')}
          {rankedNames.length > 0 && unrankedCount > 0 ? ', ' : ''}
          {unrankedCount > 0
            ? rankedNames.length === 0
              ? t.randomOrder
              : t.thenRandom(unrankedCount)
            : ''}
        </p>
      ) : null}
    </div>
  );
}
