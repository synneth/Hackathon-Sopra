import { useMemo, useState } from 'react';
import { useStrings } from '../../hooks/useLanguage';
import type { Translations } from '../../lib/i18n';
import type { Language, ViewType } from '../../types';
import { Button } from '../ui/Button';
import { createRandom, suggestNames } from './suggestNames';
import type { SportId } from './suggestNames';

type NameSuggestionsProps = {
  sport: SportId;
  participantCount: number;
  view: ViewType;
  participantNames: string[];
  description: string;
  language: Language;
  onPick: (name: string) => void;
};

const strings: Translations<{ prompt: string; more: string }> = {
  no: { prompt: 'Trenger du et navn? Prøv et av disse', more: 'Flere forslag' },
  en: { prompt: 'Need a name? Try one of these', more: 'More suggestions' },
};

export function NameSuggestions({
  sport,
  participantCount,
  view,
  participantNames,
  description,
  language,
  onPick,
}: NameSuggestionsProps) {
  const t = useStrings(strings);
  const [round, setRound] = useState(1);

  // Seeded by the round so the list does not jump around on every re-render
  const names = useMemo(
    () =>
      suggestNames(
        { sport, participantCount, view, participantNames, description, language },
        createRandom(round * 7919 + sport.length),
      ),
    [sport, participantCount, view, participantNames, description, language, round],
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-100">{t.prompt}</p>
        <Button variant="ghost" size="sm" onClick={() => setRound((r) => r + 1)}>
          {t.more}
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {names.map((name) => (
          <li key={name}>
            <button
              type="button"
              onClick={() => onPick(name)}
              className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-left text-sm text-slate-100 transition hover:border-amber-400 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
