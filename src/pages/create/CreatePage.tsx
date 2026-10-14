// Eies av rolle C. Se AGENTS.md.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { FormatSettings } from '../../components/create/FormatSettings';
import { NameSuggestions } from '../../components/create/NameSuggestions';
import { ParticipantsInput } from '../../components/create/ParticipantsInput';
import { SPORTS } from '../../components/create/suggestNames';
import type { SportId } from '../../components/create/suggestNames';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { formatList } from '../../formats';
import { useLanguage, useStrings } from '../../hooks/useLanguage';
import { engineDescription, engineLabel, type Translations } from '../../lib/i18n';
import { tournamentService } from '../../store/tournamentService';
import type { FormatId, TournamentSettings } from '../../types';
import { orderByRanking, rankingKey } from '../../components/create/seeding';
import type { RankingTexts } from '../../components/create/seeding';

const strings: Translations<{
  title: string;
  name: string;
  namePlaceholder: string;
  nameRequired: string;
  sport: string;
  description: string;
  descriptionPlaceholder: string;
  format: string;
  creating: string;
  create: string;
}> = {
  no: {
    title: 'Ny turnering',
    name: 'Navn',
    namePlaceholder: 'F.eks. Nome Games 2026',
    nameRequired: 'Navn må fylles ut.',
    sport: 'Sport (valgfritt, gir bedre navneforslag)',
    description: 'Beskrivelse (valgfritt)',
    descriptionPlaceholder: 'F.eks. sted, dato eller regler',
    format: 'Format',
    creating: 'Oppretter…',
    create: 'Opprett turnering',
  },
  en: {
    title: 'New tournament',
    name: 'Name',
    namePlaceholder: 'E.g. Nome Games 2026',
    nameRequired: 'Name is required.',
    sport: 'Sport (optional, gives better name suggestions)',
    description: 'Description (optional)',
    descriptionPlaceholder: 'E.g. venue, date or rules',
    format: 'Format',
    creating: 'Creating…',
    create: 'Create tournament',
  },
};

export function CreatePage() {
  const t = useStrings(strings);
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [sport, setSport] = useState<SportId>('other');
  const [formatId, setFormatId] = useState<FormatId>(formatList[0].id);
  const [participants, setParticipants] = useState<string[]>([]);
  const [rankings, setRankings] = useState<RankingTexts>({});
  // Settings are kept as text so the user can clear a number field while typing
  const [settingsText, setSettingsText] = useState<Partial<Record<keyof TournamentSettings, string>>>({});
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const engine = formatList.find((item) => item.id === formatId) ?? formatList[0];
  const fields = engine.settingsFields ?? [];

  const nameError = nameTouched && name.trim() === '' ? t.nameRequired : undefined;
  const canSubmit = name.trim() !== '' && participants.length >= engine.minParticipants && !submitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setSubmitting(true);

    const settings: Partial<TournamentSettings> = {};
    for (const field of fields) {
      const text = settingsText[field.key];
      settings[field.key] = text === undefined ? field.defaultValue : Number(text);
    }

    const res = await tournamentService.createTournament({
      name,
      format: engine.id,
      // TODO(mock): ranking is not in the contract yet, so it only decides the seed order
      participantNames: orderByRanking(participants, rankings),
      settings,
      ...(description.trim() !== '' ? { description: description.trim() } : {}),
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    void navigate(`/t/${res.value.id}`);
  }

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold text-amber-400">{t.title}</h1>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <Input
            id="tournament-name"
            label={t.name}
            placeholder={t.namePlaceholder}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameTouched(true);
            }}
            error={nameError}
            maxLength={80}
          />
          <Select
            id="tournament-sport"
            label={t.sport}
            value={sport}
            onChange={(e) => {
              const next = SPORTS.find((item) => item.id === e.target.value);
              if (next) {
                setSport(next.id);
              }
            }}
            options={SPORTS.map((item) => ({ value: item.id, label: language === 'en' ? item.labelEn : item.label }))}
          />
          <NameSuggestions
            sport={sport}
            participantCount={participants.length}
            view={engine.view}
            participantNames={participants}
            description={description}
            language={language}
            onPick={(picked) => {
              setName(picked);
              setNameTouched(true);
            }}
          />
          <Input
            id="tournament-description"
            label={t.description}
            placeholder={t.descriptionPlaceholder}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
          />
        </Card>

        <Card className="flex flex-col gap-4">
          <Select
            id="tournament-format"
            label={t.format}
            value={formatId}
            onChange={(e) => {
              const next = formatList.find((item) => item.id === e.target.value);
              if (next) {
                setFormatId(next.id);
                setSettingsText({});
              }
            }}
            options={formatList.map((item) => ({ value: item.id, label: engineLabel(item, language) }))}
          />
          <p className="text-sm text-slate-400">{engineDescription(engine, language)}</p>
          <FormatSettings
            fields={fields}
            values={settingsText}
            onChange={(key, value) => setSettingsText((prev) => ({ ...prev, [key]: value }))}
          />
        </Card>

        <Card>
          <ParticipantsInput
            participants={participants}
            minParticipants={engine.minParticipants}
            rankings={rankings}
            onChange={setParticipants}
            onRankingChange={(name, text) => setRankings((prev) => ({ ...prev, [rankingKey(name)]: text }))}
          />
        </Card>

        {error ? (
          <p role="alert" className="rounded-lg border border-rose-500 bg-slate-900 px-3 py-2 text-rose-400">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button type="submit" disabled={!canSubmit}>
            {submitting ? t.creating : t.create}
          </Button>
        </div>
      </form>
    </section>
  );
}
