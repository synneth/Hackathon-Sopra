import type { FormatEngine, FormatSettingField, Language, StandingState, TournamentStatus } from '../types';

export type Translations<T> = Record<Language, T>;

export function engineLabel(engine: FormatEngine, language: Language): string {
  return language === 'en' ? engine.labelEn ?? engine.label : engine.label;
}

export function engineDescription(engine: FormatEngine, language: Language): string {
  return language === 'en' ? engine.descriptionEn ?? engine.description : engine.description;
}

export function settingFieldLabel(field: FormatSettingField, language: Language): string {
  return language === 'en' ? field.labelEn ?? field.label : field.label;
}

export function settingFieldHelp(field: FormatSettingField, language: Language): string | undefined {
  return language === 'en' ? field.helpEn ?? field.help : field.help;
}

const statusLabels: Translations<Record<TournamentStatus, string>> = {
  no: { draft: 'Utkast', ongoing: 'Pågår', finished: 'Ferdig' },
  en: { draft: 'Draft', ongoing: 'Ongoing', finished: 'Finished' },
};

export function statusLabel(status: TournamentStatus, language: Language): string {
  return statusLabels[language][status];
}

const standingStateLabels: Translations<Record<StandingState, string>> = {
  no: { active: 'Med', advanced: 'Videre', eliminated: 'Ute' },
  en: { active: 'In', advanced: 'Through', eliminated: 'Out' },
};

export function standingStateLabel(state: StandingState, language: Language): string {
  return standingStateLabels[language][state];
}

const engineErrors: Record<string, string> = {
  'Fant ikke kampen.': 'Match not found.',
  'Kampen mangler deltakere.': 'The match is missing participants.',
  'Kan ikke endre resultatet fordi neste kamp allerede er spilt.':
    'Cannot change the result because the next match has already been played.',
  'Kan ikke endre resultatet fordi neste runde allerede er satt opp.':
    'Cannot change the result because the next round has already been set up.',
  'Kan ikke registrere resultat på en walkover.': 'Cannot record a result for a walkover.',
  'Begge deltakere må være klare før resultatet kan registreres.':
    'Both participants must be known before the result can be recorded.',
  'Uavgjort er ikke tillatt i dette formatet.': 'Draws are not allowed in this format.',
  'Uavgjort er ikke tillatt i utslagsturnering.': 'Draws are not allowed in a knockout.',
  'Utslagsturnering krever minst to deltakere.': 'A knockout needs at least two participants.',
  'Serie krever minst to deltakere.': 'A round robin needs at least two participants.',
  'Liga krever minst to deltakere.': 'A league needs at least two participants.',
};

/** Translates a known Norwegian error thrown by a format engine. Unknown messages pass through unchanged. */
export function translateEngineError(message: string, language: Language): string {
  return language === 'en' ? engineErrors[message] ?? message : message;
}
