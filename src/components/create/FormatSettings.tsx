import { useLanguage, useStrings } from '../../hooks/useLanguage';
import { settingFieldHelp, settingFieldLabel, type Translations } from '../../lib/i18n';
import type { FormatSettingField, TournamentSettings } from '../../types';
import { Input } from '../ui/Input';

type SettingsText = Partial<Record<keyof TournamentSettings, string>>;

type FormatSettingsProps = {
  fields: FormatSettingField[];
  values: SettingsText;
  onChange: (key: keyof TournamentSettings, value: string) => void;
};

const strings: Translations<{ title: string }> = {
  no: { title: 'Innstillinger' },
  en: { title: 'Settings' },
};

export function FormatSettings({ fields, values, onChange }: FormatSettingsProps) {
  const t = useStrings(strings);
  const { language } = useLanguage();

  if (fields.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-slate-100">{t.title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const help = settingFieldHelp(field, language);
          return (
            <div key={field.key} className="flex flex-col gap-1">
              <Input
                id={`setting-${field.key}`}
                label={settingFieldLabel(field, language)}
                type="number"
                inputMode="numeric"
                min={field.min}
                max={field.max}
                value={values[field.key] ?? String(field.defaultValue)}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
              {help ? <p className="text-sm text-slate-400">{help}</p> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
