import type { FormatSettingField, TournamentSettings } from '../../types';
import { Input } from '../ui/Input';

type SettingsText = Partial<Record<keyof TournamentSettings, string>>;

type FormatSettingsProps = {
  fields: FormatSettingField[];
  values: SettingsText;
  onChange: (key: keyof TournamentSettings, value: string) => void;
};

export function FormatSettings({ fields, values, onChange }: FormatSettingsProps) {
  if (fields.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-slate-100">Innstillinger</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.key} className="flex flex-col gap-1">
            <Input
              label={field.label}
              type="number"
              inputMode="numeric"
              min={field.min}
              max={field.max}
              value={values[field.key] ?? String(field.defaultValue)}
              onChange={(e) => onChange(field.key, e.target.value)}
            />
            {field.help ? <p className="text-sm text-slate-400">{field.help}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
