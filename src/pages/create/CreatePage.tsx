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
import { tournamentService } from '../../store/tournamentService';
import type { FormatId, TournamentSettings } from '../../types';
import { orderByRanking, rankingKey } from '../../components/create/seeding';
import type { RankingTexts } from '../../components/create/seeding';

export function CreatePage() {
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

  const nameError = nameTouched && name.trim() === '' ? 'Navn må fylles ut.' : undefined;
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
      <h1 className="text-3xl font-bold text-amber-400">Ny turnering</h1>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <Input
            label="Navn"
            placeholder="F.eks. Nome Games 2026"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameTouched(true);
            }}
            error={nameError}
            maxLength={80}
          />
          <Select
            label="Sport (valgfritt, gir bedre navneforslag)"
            value={sport}
            onChange={(e) => {
              const next = SPORTS.find((item) => item.id === e.target.value);
              if (next) {
                setSport(next.id);
              }
            }}
            options={SPORTS.map((item) => ({ value: item.id, label: item.label }))}
          />
          <NameSuggestions
            sport={sport}
            participantCount={participants.length}
            view={engine.view}
            participantNames={participants}
            description={description}
            onPick={(picked) => {
              setName(picked);
              setNameTouched(true);
            }}
          />
          <Input
            label="Beskrivelse (valgfritt)"
            placeholder="F.eks. sted, dato eller regler"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
          />
        </Card>

        <Card className="flex flex-col gap-4">
          <Select
            label="Format"
            value={formatId}
            onChange={(e) => {
              const next = formatList.find((item) => item.id === e.target.value);
              if (next) {
                setFormatId(next.id);
                setSettingsText({});
              }
            }}
            options={formatList.map((item) => ({ value: item.id, label: item.label }))}
          />
          <p className="text-sm text-slate-400">{engine.description}</p>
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
            {submitting ? 'Oppretter…' : 'Opprett turnering'}
          </Button>
        </div>
      </form>
    </section>
  );
}
