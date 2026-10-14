import type { Language, ViewType } from '../../types';

export type SportId = 'chess' | 'football' | 'table-tennis' | 'esport' | 'other';

export type SportOption = {
  id: SportId;
  label: string; // shown in the sport dropdown
  labelEn: string;
  noun: string; // used inside names, e.g. "fotball"
  nounEn: string;
};

export const SPORTS: SportOption[] = [
  { id: 'other', label: 'Annet / ingen bestemt sport', labelEn: 'Other / no particular sport', noun: '', nounEn: '' },
  { id: 'chess', label: 'Sjakk', labelEn: 'Chess', noun: 'sjakk', nounEn: 'chess' },
  { id: 'football', label: 'Fotball', labelEn: 'Football', noun: 'fotball', nounEn: 'football' },
  { id: 'table-tennis', label: 'Bordtennis', labelEn: 'Table tennis', noun: 'bordtennis', nounEn: 'table tennis' },
  { id: 'esport', label: 'E-sport', labelEn: 'Esports', noun: 'e-sport', nounEn: 'esports' },
];

export type SizeBucket = 'small' | 'medium' | 'large';

export function getSizeBucket(participantCount: number): SizeBucket {
  if (participantCount <= 8) {
    return 'small';
  }
  if (participantCount <= 16) {
    return 'medium';
  }
  return 'large';
}

type Template = {
  // {S} = capitalised sport, {s} = lowercase sport, {n} = participant count,
  // {navn} / {navn2} = two different participants
  text: string;
  sizes?: SizeBucket[];
  views?: ViewType[];
  sports?: SportId[]; // only for these sports (sport-specific jokes)
  keywords?: string[]; // only when the description contains one of these
};

// Suffixes that start with the same letter the sport ends with are avoided
// (sjakk+kamp, fotball+liga, bordtennis+sesong) so the compounds stay correct.
const TEMPLATES: Template[] = [
  // Works for anything, with or without a sport
  { text: 'Turneringen som ingen ba om, men alle trengte' },
  { text: 'Hvem trenger søvn når man har konkurranse?' },
  { text: 'Taperen koker kaffe' },
  { text: 'Stolthet står på spill' },
  { text: 'Vi lover ingenting, men vinneren får æren' },
  { text: 'Kampen om det fiktive gullet' },
  { text: 'Siste mann står (eller sitter)' },
  { text: 'Nome Games: Det er alvor nå' },
  { text: 'Bare pokalen kan redde oss' },
  { text: '{n} deltakere, én vinner, null unnskyldninger', sizes: ['medium', 'large'] },
  { text: '{n} modige sjeler', sizes: ['small', 'medium'] },

  // Needs a sport
  { text: '{S}cupen' },
  { text: 'Det store {s}oppgjøret' },
  { text: 'Fra {s} med kjærlighet' },
  { text: 'Ingen tåler tap i {s}' },
  { text: 'Hvem er best i {s}? Vi finner det ut' },
  { text: '{S}-sjefen skal kåres' },
  { text: 'Nå skal det spilles {s}' },

  // Size
  { text: 'Kosekveld med {s}', sizes: ['small'] },
  { text: 'Liten, men rå: {S}-edition', sizes: ['small'] },
  { text: 'Bare for de utvalgte i {s}', sizes: ['small'] },
  { text: 'Mellomstore egoer i {s}', sizes: ['medium'] },
  { text: 'Stor stemning i {s}', sizes: ['medium'] },
  { text: 'Når {n} personer tror de er best i {s}', sizes: ['medium'] },
  { text: 'Det store {s}mesterskapet', sizes: ['large'] },
  { text: '{S}-kaoset er et faktum', sizes: ['large'] },
  { text: '{n} i bane, ingen i søvnrommet', sizes: ['large'] },

  // Bracket formats
  { text: 'Utslag i {s}: Overlev eller gå hjem', views: ['bracket'] },
  { text: 'Gå videre eller gå hjem', views: ['bracket'] },
  { text: 'Taperen tar oppvasken', views: ['bracket'] },
  { text: 'Sudden death i {s}', views: ['bracket'] },

  // Table formats
  { text: 'Alle møter alle', views: ['table'] },
  { text: 'Maraton i {s}', views: ['table'] },
  { text: 'Serien som aldri tar slutt', views: ['table'] },
  { text: 'Poengjakten i {s}', views: ['table'] },

  // Sport-specific
  { text: 'Bonden som ble dronning', sports: ['chess'] },
  { text: 'Rokade eller dø', sports: ['chess'] },
  { text: 'Matt, men fortsatt smilende', sports: ['chess'] },
  { text: 'Hesten tar alt', sports: ['chess'] },
  { text: 'Offside er et livsstilsvalg', sports: ['football'] },
  { text: 'VAR ser deg', sports: ['football'] },
  { text: 'Straffesparkkonkurransen av en turnering', sports: ['football'] },
  { text: 'Dommeren er alltid blind', sports: ['football'] },
  { text: 'Ping pong, ingen pardon', sports: ['table-tennis'] },
  { text: 'Smash og grin', sports: ['table-tennis'] },
  { text: 'Ballen er liten, egoene store', sports: ['table-tennis'] },
  { text: 'Nettball og ingen nåde', sports: ['table-tennis'] },
  { text: 'Respawn og revansje', sports: ['esport'] },
  { text: 'GG, ingen EZ', sports: ['esport'] },
  { text: 'Lav ping, høy puls', sports: ['esport'] },
  { text: 'Press F for å fortsette', sports: ['esport'] },

  // Uses participant names
  { text: '{navn} mot resten av verden' },
  { text: 'Jakten på {navn}' },
  { text: 'Kan noen stoppe {navn}?' },
  { text: 'Bli ikke sist, {navn}' },
  { text: '{navn} tar oppvasken hvis det går galt' },
  { text: 'Hevnen til {navn}' },
  { text: '{navn} mot {navn2}: Oppgjøret ingen ba om' },
  { text: '{navn} tror de vinner. {navn2} vet bedre' },
  { text: '{navn}, {navn2} og alle de andre', sizes: ['small', 'medium'] },
  { text: '{navn} lover å vinne {s}. Vi har hørt det før' },
  { text: '{S}-sjefen {navn} forsvarer tronen' },
  { text: 'Alle mot {navn}', views: ['bracket'] },
  { text: 'Poengkongen {navn} jaktes av {navn2}', views: ['table'] },

  // Picks up words from the description
  { text: 'Nissens hevn', keywords: ['jul', 'nisse', 'pepperkake', 'nyttår', 'desember'] },
  { text: 'Gaven er æren', keywords: ['jul', 'nisse', 'pepperkake', 'nyttår', 'desember'] },
  { text: 'Glögg og gull', keywords: ['jul', 'nisse', 'pepperkake', 'nyttår', 'desember'] },
  { text: 'Julebordet som endte i {s}', keywords: ['jul', 'nisse', 'desember'] },
  { text: 'Møtet som kunne vært en e-post', keywords: ['firma', 'kontor', 'jobb', 'avdeling', 'kollega', 'team', 'møte'] },
  { text: 'Kollegaduellen', keywords: ['firma', 'kontor', 'jobb', 'avdeling', 'kollega', 'team', 'møte'] },
  { text: 'Teambuilding med skarpe albuer', keywords: ['firma', 'kontor', 'jobb', 'avdeling', 'kollega', 'team', 'møte'] },
  { text: 'HR følger med', keywords: ['firma', 'kontor', 'jobb', 'avdeling', 'kollega', 'team', 'møte'] },
  { text: 'Fredagsfeber', keywords: ['fredag', 'helg', 'kveld', 'pils', 'øl', 'fest', 'bursdag'] },
  { text: 'Vi tar en pils etterpå', keywords: ['fredag', 'helg', 'kveld', 'pils', 'øl', 'fest', 'bursdag'] },
  { text: 'Festen før kampen', keywords: ['fredag', 'helg', 'kveld', 'pils', 'øl', 'fest', 'bursdag'] },
  { text: 'Solbrent og seiersglad', keywords: ['sommer', 'sol', 'utendørs', 'strand', 'hage', 'camping'] },
  { text: 'Grillkull og gull', keywords: ['sommer', 'sol', 'utendørs', 'strand', 'hage', 'camping'] },
  { text: 'Sommerslaget', keywords: ['sommer', 'sol', 'utendørs', 'strand', 'hage', 'camping'] },
  { text: 'Friminuttet som gikk av hengslene', keywords: ['skole', 'klasse', 'elev', 'lærer', 'student', 'kantine'] },
  { text: 'Lærerne ser på', keywords: ['skole', 'klasse', 'elev', 'lærer', 'student', 'kantine'] },
  { text: 'Familiefeiden', keywords: ['familie', 'venner', 'kompis', 'gjeng', 'onkel', 'bestemor'] },
  { text: 'Bestemor stiller til start', keywords: ['familie', 'venner', 'kompis', 'gjeng', 'onkel', 'bestemor'] },
  { text: 'Venner til kampen begynner', keywords: ['familie', 'venner', 'kompis', 'gjeng', 'onkel', 'bestemor'] },
];

const TEMPLATES_EN: Template[] = [
  // Works for anything, with or without a sport
  { text: 'The tournament nobody asked for, but everyone needed' },
  { text: 'Who needs sleep when there is a competition?' },
  { text: 'Loser makes the coffee' },
  { text: 'Pride is on the line' },
  { text: 'No promises, but the winner gets the glory' },
  { text: 'The battle for the imaginary gold' },
  { text: 'Last one standing (or sitting)' },
  { text: 'Nome Games: This is serious now' },
  { text: 'Only the trophy can save us' },
  { text: '{n} players, one winner, zero excuses', sizes: ['medium', 'large'] },
  { text: '{n} brave souls', sizes: ['small', 'medium'] },

  // Needs a sport
  { text: 'The {S} Cup' },
  { text: 'The great {s} showdown' },
  { text: 'From {s} with love' },
  { text: 'Who is the best at {s}? Let us find out' },
  { text: 'Crowning the {s} boss' },

  // Size
  { text: 'Cosy {s} night', sizes: ['small'] },
  { text: 'Small but fierce: {S} edition', sizes: ['small'] },
  { text: 'Medium-sized egos in {s}', sizes: ['medium'] },
  { text: 'When {n} people think they are the best at {s}', sizes: ['medium'] },
  { text: 'The great {s} championship', sizes: ['large'] },
  { text: '{S} chaos is a fact', sizes: ['large'] },

  // Bracket formats
  { text: '{S} knockout: survive or go home', views: ['bracket'] },
  { text: 'Advance or go home', views: ['bracket'] },
  { text: 'Loser does the dishes', views: ['bracket'] },
  { text: 'Sudden death in {s}', views: ['bracket'] },

  // Table formats
  { text: 'Everyone against everyone', views: ['table'] },
  { text: 'The {s} marathon', views: ['table'] },
  { text: 'The league that never ends', views: ['table'] },
  { text: 'The {s} points hunt', views: ['table'] },

  // Sport-specific
  { text: 'The pawn who became queen', sports: ['chess'] },
  { text: 'Castle or die', sports: ['chess'] },
  { text: 'Checkmate, but still smiling', sports: ['chess'] },
  { text: 'Offside is a lifestyle choice', sports: ['football'] },
  { text: 'VAR is watching you', sports: ['football'] },
  { text: 'The referee is always blind', sports: ['football'] },
  { text: 'Ping pong, no mercy', sports: ['table-tennis'] },
  { text: 'Smash and grin', sports: ['table-tennis'] },
  { text: 'Small ball, big egos', sports: ['table-tennis'] },
  { text: 'Respawn and revenge', sports: ['esport'] },
  { text: 'GG, no EZ', sports: ['esport'] },
  { text: 'Low ping, high pulse', sports: ['esport'] },
  { text: 'Press F to continue', sports: ['esport'] },

  // Uses participant names
  { text: '{navn} against the world' },
  { text: 'The hunt for {navn}' },
  { text: 'Can anyone stop {navn}?' },
  { text: 'Revenge of {navn}' },
  { text: '{navn} vs {navn2}: The showdown nobody asked for' },
  { text: '{navn} thinks they will win. {navn2} knows better' },
  { text: '{navn}, {navn2} and everyone else', sizes: ['small', 'medium'] },
  { text: 'Everyone against {navn}', views: ['bracket'] },

  // Picks up words from the description
  { text: 'Revenge of the elves', keywords: ['christmas', 'xmas', 'december', 'new year'] },
  { text: 'Mulled wine and gold', keywords: ['christmas', 'xmas', 'december', 'new year'] },
  { text: 'The meeting that could have been an email', keywords: ['office', 'work', 'company', 'team', 'colleague', 'meeting'] },
  { text: 'Team building with sharp elbows', keywords: ['office', 'work', 'company', 'team', 'colleague', 'meeting'] },
  { text: 'HR is watching', keywords: ['office', 'work', 'company', 'team', 'colleague', 'meeting'] },
  { text: 'Friday fever', keywords: ['friday', 'weekend', 'evening', 'beer', 'party', 'birthday'] },
  { text: 'Sunburnt and victorious', keywords: ['summer', 'sun', 'outdoor', 'beach', 'garden', 'camping'] },
  { text: 'The teachers are watching', keywords: ['school', 'class', 'student', 'teacher', 'canteen'] },
  { text: 'The family feud', keywords: ['family', 'friends', 'mates', 'uncle', 'grandma'] },
];

export type SuggestInput = {
  sport: SportId;
  participantCount: number;
  view: ViewType;
  participantNames?: string[];
  description?: string;
  language?: Language;
};

const MAX_SUGGESTIONS = 5;

// Small seeded generator so the suggestions stay stable between renders
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function capitalise(text: string): string {
  return text.length > 0 ? text.charAt(0).toLocaleUpperCase('nb') + text.slice(1) : text;
}

function fill(
  template: string,
  noun: string,
  participantCount: number,
  names: string[],
  random: () => number,
): string {
  // A fresh pair per template so the same person is not in every suggestion
  const [first = '', second = ''] = shuffle(names, random);
  return template
    .replaceAll('{S}', capitalise(noun))
    .replaceAll('{s}', noun)
    .replaceAll('{n}', String(participantCount))
    .replaceAll('{navn2}', second)
    .replaceAll('{navn}', first);
}

function cleanNames(names: string[] | undefined): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names ?? []) {
    const name = raw.trim();
    const key = name.toLocaleLowerCase('nb');
    if (name !== '' && !seen.has(key)) {
      seen.add(key);
      result.push(name);
    }
  }
  return result;
}

function isUsable(
  template: Template,
  input: SuggestInput,
  noun: string,
  size: SizeBucket,
  nameCount: number,
): boolean {
  if (template.keywords) {
    const description = (input.description ?? '').toLocaleLowerCase('nb');
    if (!template.keywords.some((keyword) => description.includes(keyword))) {
      return false;
    }
  }
  if (template.text.includes('{navn2}') ? nameCount < 2 : template.text.includes('{navn}') && nameCount < 1) {
    return false;
  }
  if (template.sizes && !template.sizes.includes(size)) {
    return false;
  }
  if (template.views && !template.views.includes(input.view)) {
    return false;
  }
  if (template.sports && !template.sports.includes(input.sport)) {
    return false;
  }
  if (noun === '' && (template.text.includes('{s}') || template.text.includes('{S}'))) {
    return false;
  }
  if (input.participantCount < 2 && template.text.includes('{n}')) {
    return false;
  }
  return true;
}

// Returns up to 5 unique name suggestions in the given language (default Norwegian). No network calls.
export function suggestNames(input: SuggestInput, random: () => number = Math.random): string[] {
  const english = input.language === 'en';
  const sport = SPORTS.find((item) => item.id === input.sport);
  const noun = (english ? sport?.nounEn : sport?.noun) ?? '';
  const size = getSizeBucket(input.participantCount);
  const people = cleanNames(input.participantNames);
  const usable = (english ? TEMPLATES_EN : TEMPLATES).filter((template) => isUsable(template, input, noun, size, people.length));

  // Personal touches (description, names, sport) first, then the general ones
  const themed = shuffle(usable.filter((template) => template.keywords), random);
  const named = shuffle(usable.filter((template) => !template.keywords && template.text.includes('{navn')), random);
  const specific = shuffle(usable.filter((template) => template.sports), random);
  const general = shuffle(
    usable.filter((template) => !template.keywords && !template.sports && !template.text.includes('{navn')),
    random,
  );
  const ordered = [
    ...[themed[0], named[0], specific[0], named[1], specific[1], themed[1]].filter(
      (template): template is Template => template !== undefined,
    ),
    ...general,
    ...themed.slice(2),
    ...named.slice(2),
    ...specific.slice(2),
  ];

  const seen = new Set<string>();
  const names: string[] = [];
  for (const template of ordered) {
    const name = fill(template.text, noun, input.participantCount, people, random);
    const key = name.toLocaleLowerCase('nb');
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    names.push(name);
    if (names.length === MAX_SUGGESTIONS) {
      break;
    }
  }
  return names;
}
