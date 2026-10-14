// Builds a PNG image of a tournament from its data (SVG -> canvas -> PNG). No DOM capture, no extra packages.
// Colours come from the app theme (Tailwind classes resolved at export time), so the image follows the
// current design and light/dark mode. The Montserrat font is embedded, since SVG images cannot load web fonts.

import { engineLabel, standingStateLabel, type Translations } from '../../lib/i18n';
import { getLanguage } from '../../lib/language';
import { getMatchesByRound, getParticipantName } from '../../lib/tournament';
import type { FormatEngine, Match, Standing, StandingState, Tournament } from '../../types';

const imageStrings: Translations<{
  participants: (n: number) => string;
  winner: (name: string) => string;
  walkover: string;
  undecided: string;
  final: string;
  round: (n: number) => string;
  table: string;
  participant: string;
  status: string;
  matches: string;
  columns: { played: string; wins: string; draws: string; losses: string; points: string };
  fileFallback: string;
  fontError: string;
  imageError: string;
}> = {
  no: {
    participants: (n) => `${n} deltakere`,
    winner: (name) => `🏆 Vinner: ${name}`,
    walkover: 'Walkover',
    undecided: 'Ikke avgjort',
    final: 'Finale',
    round: (n) => `Runde ${n}`,
    table: 'TABELL',
    participant: 'DELTAKER',
    status: 'STATUS',
    matches: 'KAMPER',
    columns: { played: 'K', wins: 'S', draws: 'U', losses: 'T', points: 'P' },
    fileFallback: 'turnering',
    fontError: 'Kunne ikke lese fonten.',
    imageError: 'Kunne ikke lage bildet.',
  },
  en: {
    participants: (n) => `${n} participants`,
    winner: (name) => `🏆 Winner: ${name}`,
    walkover: 'Walkover',
    undecided: 'To be decided',
    final: 'Final',
    round: (n) => `Round ${n}`,
    table: 'STANDINGS',
    participant: 'PARTICIPANT',
    status: 'STATUS',
    matches: 'MATCHES',
    columns: { played: 'P', wins: 'W', draws: 'D', losses: 'L', points: 'Pts' },
    fileFallback: 'tournament',
    fontError: 'Could not read the font.',
    imageError: 'Could not create the image.',
  },
};

function s() {
  return imageStrings[getLanguage()];
}

// ---------- Theme ----------

// Tailwind classes whose text colour is read at export time. Keep them as full class names so Tailwind generates them.
const themeClasses = {
  bg: 'text-slate-950',
  card: 'text-slate-900',
  border: 'text-slate-800',
  line: 'text-slate-700',
  muted: 'text-slate-500',
  subtle: 'text-slate-400',
  body: 'text-slate-300',
  text: 'text-slate-100',
  accent: 'text-amber-400',
  win: 'text-emerald-300',
  winStrong: 'text-emerald-400',
  winBg: 'text-emerald-950',
  winBorder: 'text-emerald-700',
  danger: 'text-rose-400',
} as const;

export type Palette = Record<keyof typeof themeClasses, string>;

// Resolves theme classes to plain rgb() values (theme colours may be oklch, which SVG-as-image may not support).
export function resolvePalette(): Palette {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });

  const toRgb = (cssColor: string): string => {
    if (!context) return cssColor;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = cssColor;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return `rgb(${r}, ${g}, ${b})`;
  };

  const entries = Object.entries(themeClasses).map(([key, className]) => {
    probe.className = className;
    return [key, toRgb(getComputedStyle(probe).color)];
  });
  probe.remove();
  return Object.fromEntries(entries) as Palette;
}

// ---------- Font ----------

const FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap';
const FONT = 'Montserrat, system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
let fontCssPromise: Promise<string> | null = null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(s().fontError));
    reader.readAsDataURL(blob);
  });
}

async function buildFontCss(): Promise<string> {
  const css = await (await fetch(FONT_CSS_URL)).text();
  // Only the latin subset (covers æøå and –), so the image stays small.
  const blocks = css.match(/\/\* latin \*\/\s*@font-face\s*\{[^}]*\}/g) ?? [];
  // Montserrat is a variable font: every weight points to the same file, so embed each file once.
  const byUrl = new Map<string, string>();
  for (const block of blocks) {
    const url = /url\((https:[^)]+)\)/.exec(block)?.[1];
    if (url && !byUrl.has(url)) byUrl.set(url, block.replace(/font-weight:[^;]+;/, 'font-weight: 100 900;'));
  }
  const embedded = await Promise.all(
    [...byUrl].map(async ([url, block]) => {
      const dataUrl = await blobToDataUrl(await (await fetch(url)).blob());
      return block.replace(url, dataUrl);
    }),
  );
  return embedded.join('\n');
}

// Returns @font-face CSS with the font inlined, or '' if offline (the image then uses a system font).
export function loadEmbeddedFont(): Promise<string> {
  fontCssPromise ??= buildFontCss().catch(() => {
    fontCssPromise = null;
    return '';
  });
  return fontCssPromise;
}

// ---------- SVG helpers ----------

const PAD = 40;

export type ExportedSvg = { svg: string; width: number; height: number };

type TextOptions = {
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  italic?: boolean;
  spacing?: number;
};

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function clip(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function makeText(c: Palette) {
  return (x: number, y: number, content: string, options: TextOptions = {}): string => {
    const { size = 14, weight = 500, fill = c.text, anchor = 'start', italic = false, spacing = 0 } = options;
    return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''}${spacing ? ` letter-spacing="${spacing}"` : ''}>${esc(content)}</text>`;
  };
}

function wrapSvg(c: Palette, fontCss: string, width: number, height: number, body: string): string {
  const style = fontCss ? `<defs><style><![CDATA[${fontCss}]]></style></defs>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}">${style}<rect width="100%" height="100%" fill="${c.bg}"/>${body}</svg>`;
}

function winnerName(tournament: Tournament): string | null {
  if (tournament.status !== 'finished' || tournament.winnerId === null) return null;
  return getParticipantName(tournament, tournament.winnerId);
}

function header(c: Palette, tournament: Tournament, engine: FormatEngine, width: number): { svg: string; height: number } {
  const text = makeText(c);
  const parts = [
    text(PAD, 40, 'NOME GAMES', { size: 13, weight: 800, fill: c.accent, spacing: 1.5 }),
    text(PAD, 80, clip(tournament.name, 34).toLocaleUpperCase('nb'), { size: 30, weight: 800, fill: c.accent }),
    text(PAD, 108, `${engineLabel(engine, getLanguage())} · ${s().participants(tournament.participants.length)}`, { size: 15, fill: c.subtle }),
  ];
  const winner = winnerName(tournament);
  if (winner === null) return { svg: parts.join(''), height: 132 };

  parts.push(
    `<rect x="${PAD}" y="126" width="${width - PAD * 2}" height="52" rx="16" fill="${c.winBg}" stroke="${c.winBorder}"/>`,
    text(width / 2, 159, s().winner(clip(winner, 40)), { size: 20, weight: 800, fill: c.win, anchor: 'middle' }),
  );
  return { svg: parts.join(''), height: 198 };
}

// ---------- Bracket ----------

const BOX_W = 220;
const ROW_H = 30;
const BOX_H = ROW_H * 2;
const COL_GAP = 56;
const V_GAP = 20;
const LABEL_H = 34;

function roundLabel(matches: Match[], roundNumber: number): string {
  if (matches.length === 1 && matches[0].nextMatchId === null) return s().final;
  return s().round(roundNumber);
}

function slotRow(c: Palette, tournament: Tournament, match: Match, slot: 'A' | 'B', x: number, y: number): string {
  const text = makeText(c);
  const participantId = slot === 'A' ? match.participantAId : match.participantBId;
  const score = slot === 'A' ? match.scoreA : match.scoreB;
  const isWinner = match.winnerId !== null && match.winnerId === participantId;
  const baseline = y + ROW_H / 2 + 5;

  let name: string;
  let options: TextOptions;
  if (participantId === null) {
    name = match.isBye ? s().walkover : s().undecided;
    options = { fill: c.muted, italic: true };
  } else {
    name = clip(getParticipantName(tournament, participantId), 20);
    options = isWinner ? { fill: c.win, weight: 700 } : { fill: c.text };
  }

  return (
    text(x + 14, baseline, name, options) +
    (score !== null
      ? text(x + BOX_W - 14, baseline, String(score), { anchor: 'end', weight: isWinner ? 700 : 500, fill: isWinner ? c.win : c.body })
      : '')
  );
}

function bracketToSvg(c: Palette, fontCss: string, tournament: Tournament, engine: FormatEngine): ExportedSvg {
  const text = makeText(c);
  const rounds = getMatchesByRound(tournament).filter((matches) => matches.length > 0);
  const columnIndex = new Map<number, number>(rounds.map((matches, index) => [matches[0].round, index]));
  const colX = (index: number) => PAD + index * (BOX_W + COL_GAP);

  // Vertical centre of each match: first round evenly spaced, later rounds between their feeder matches.
  const centers = new Map<string, number>();
  rounds.forEach((matches, roundIndex) => {
    matches.forEach((match, index) => {
      const feeders = roundIndex === 0 ? [] : tournament.matches.filter((item) => item.nextMatchId === match.id && centers.has(item.id));
      const center =
        feeders.length > 0
          ? feeders.reduce((sum, item) => sum + (centers.get(item.id) ?? 0), 0) / feeders.length
          : index * (BOX_H + V_GAP) + BOX_H / 2;
      centers.set(match.id, center);
    });
  });

  const bodyHeight = Math.max(BOX_H, ...[...centers.values()].map((center) => center + BOX_H / 2));
  const width = Math.max(680, PAD * 2 + rounds.length * BOX_W + Math.max(0, rounds.length - 1) * COL_GAP);
  const head = header(c, tournament, engine, width);
  const top = head.height + LABEL_H;

  const connectors: string[] = [];
  const boxes: string[] = [];
  const labels: string[] = [];

  rounds.forEach((matches, roundIndex) => {
    const x = colX(roundIndex);
    labels.push(text(x, head.height + 18, roundLabel(matches, matches[0].round).toUpperCase(), { size: 13, weight: 700, fill: c.accent, spacing: 1 }));

    for (const match of matches) {
      const center = centers.get(match.id) ?? 0;
      const y = top + center - BOX_H / 2;

      if (match.nextMatchId !== null) {
        const target = tournament.matches.find((item) => item.id === match.nextMatchId);
        const targetIndex = target ? columnIndex.get(target.round) : undefined;
        const targetCenter = target ? centers.get(target.id) : undefined;
        if (targetIndex !== undefined && targetCenter !== undefined) {
          const x1 = x + BOX_W;
          const y1 = top + center;
          const x2 = colX(targetIndex);
          const y2 = top + targetCenter;
          const midX = x1 + COL_GAP / 2;
          connectors.push(`<path d="M${x1} ${y1} H${midX} V${y2} H${x2}" fill="none" stroke="${c.line}" stroke-width="2"/>`);
        }
      }

      const isFinalDone = match.nextMatchId === null && match.status === 'completed';
      boxes.push(
        `<rect x="${x}" y="${y}" width="${BOX_W}" height="${BOX_H}" rx="14" fill="${c.card}" stroke="${isFinalDone ? c.winBorder : c.border}" stroke-width="1.5"/>`,
        `<line x1="${x}" y1="${y + ROW_H}" x2="${x + BOX_W}" y2="${y + ROW_H}" stroke="${c.border}"/>`,
        slotRow(c, tournament, match, 'A', x, y),
        slotRow(c, tournament, match, 'B', x, y + ROW_H),
      );
    }
  });

  const height = top + bodyHeight + PAD;
  return { svg: wrapSvg(c, fontCss, width, height, head.svg + labels.join('') + connectors.join('') + boxes.join('')), width, height };
}

// ---------- Table + match list ----------

const TABLE_W = 760;
const TABLE_ROW_H = 36;
const MATCH_LINE_H = 26;

function stateColor(c: Palette, state: StandingState): string {
  return state === 'advanced' ? c.winStrong : state === 'eliminated' ? c.danger : c.subtle;
}

function matchLine(c: Palette, tournament: Tournament, match: Match, x: number, y: number, colWidth: number): string {
  const text = makeText(c);
  const center = x + colWidth / 2;
  const nameA = clip(getParticipantName(tournament, match.participantAId), 15);
  const nameB = match.isBye ? s().walkover : clip(getParticipantName(tournament, match.participantBId), 15);
  const winA = match.winnerId !== null && match.winnerId === match.participantAId;
  const winB = match.winnerId !== null && match.winnerId === match.participantBId;
  const done = match.status === 'completed' && !match.isBye;
  const score = done ? `${match.scoreA ?? ''}–${match.scoreB ?? ''}` : '–';

  return (
    text(center - 26, y, nameA, { anchor: 'end', fill: winA ? c.win : c.text, weight: winA ? 700 : 500 }) +
    text(center, y, score, { anchor: 'middle', fill: done ? c.body : c.muted, weight: 700 }) +
    text(center + 26, y, nameB, { fill: winB ? c.win : match.isBye ? c.muted : c.text, weight: winB ? 700 : 500, italic: match.isBye })
  );
}

function tableToSvg(c: Palette, fontCss: string, tournament: Tournament, engine: FormatEngine, standings: Standing[]): ExportedSvg {
  const text = makeText(c);
  const width = TABLE_W;
  const head = header(c, tournament, engine, width);
  const parts: string[] = [head.svg];

  const showTiebreak = standings.some((row) => row.tiebreak !== undefined);
  const showState = standings.some((row) => row.state !== undefined);

  // Numeric columns are right-aligned, laid out from the right edge.
  const right = width - PAD - 16;
  const stateX = right - 64;
  const numericRight = showState ? stateX - 24 : right;
  const labels = s();
  const pointsLabel = labels.columns.points;
  const columns: { label: string; value: (row: Standing) => string }[] = [
    { label: labels.columns.played, value: (row) => String(row.played) },
    { label: labels.columns.wins, value: (row) => String(row.wins) },
    { label: labels.columns.draws, value: (row) => String(row.draws) },
    { label: labels.columns.losses, value: (row) => String(row.losses) },
    {
      label: '+/-',
      value: (row) => {
        const diff = row.scoreFor - row.scoreAgainst;
        return diff > 0 ? `+${diff}` : String(diff);
      },
    },
    ...(showTiebreak ? [{ label: 'TB', value: (row: Standing) => (row.tiebreak !== undefined ? String(row.tiebreak) : '') }] : []),
    { label: pointsLabel, value: (row) => String(row.points) },
  ];
  const colStep = 46;
  const colRight = (index: number) => numericRight - (columns.length - 1 - index) * colStep;

  let y = head.height;
  parts.push(text(PAD, y + 10, labels.table, { size: 13, weight: 700, fill: c.accent, spacing: 1 }));
  y += 24;

  const tableHeight = TABLE_ROW_H * (standings.length + 1);
  parts.push(`<rect x="${PAD}" y="${y}" width="${width - PAD * 2}" height="${tableHeight}" rx="16" fill="${c.card}" stroke="${c.border}"/>`);

  const headerBaseline = y + TABLE_ROW_H / 2 + 5;
  parts.push(text(PAD + 16, headerBaseline, '#', { size: 12, weight: 700, fill: c.subtle }));
  parts.push(text(PAD + 50, headerBaseline, labels.participant, { size: 12, weight: 700, fill: c.subtle }));
  columns.forEach((column, index) => {
    parts.push(text(colRight(index), headerBaseline, column.label, { size: 12, weight: 700, fill: column.label === pointsLabel ? c.accent : c.subtle, anchor: 'end' }));
  });
  if (showState) parts.push(text(stateX, headerBaseline, labels.status, { size: 12, weight: 700, fill: c.subtle }));

  standings.forEach((row, rowIndex) => {
    const rowTop = y + TABLE_ROW_H * (rowIndex + 1);
    const baseline = rowTop + TABLE_ROW_H / 2 + 5;
    const isLeader = row.rank === 1 && row.played > 0;
    parts.push(`<line x1="${PAD}" y1="${rowTop}" x2="${width - PAD}" y2="${rowTop}" stroke="${c.border}"/>`);
    parts.push(text(PAD + 16, baseline, String(row.rank), { fill: c.subtle }));
    parts.push(
      text(PAD + 50, baseline, clip(getParticipantName(tournament, row.participantId), 24), {
        fill: isLeader ? c.win : c.text,
        weight: isLeader ? 700 : 500,
      }),
    );
    columns.forEach((column, index) => {
      const isPoints = column.label === pointsLabel;
      parts.push(text(colRight(index), baseline, column.value(row), { anchor: 'end', fill: isPoints ? c.text : c.body, weight: isPoints ? 800 : 500 }));
    });
    if (showState && row.state) {
      parts.push(text(stateX, baseline, standingStateLabel(row.state, getLanguage()), { size: 13, weight: 700, fill: stateColor(c, row.state) }));
    }
  });
  y += tableHeight + 36;

  // Match results: rounds flow into two columns, each round placed in the shorter column.
  const rounds = getMatchesByRound(tournament).filter((matches) => matches.length > 0);
  if (rounds.length > 0) {
    parts.push(text(PAD, y, labels.matches, { size: 13, weight: 700, fill: c.accent, spacing: 1 }));
    y += 26;
    const colGap = 24;
    const colWidth = (width - PAD * 2 - colGap) / 2;
    const columnHeights = [y, y];

    for (const matches of rounds) {
      const column = columnHeights[0] <= columnHeights[1] ? 0 : 1;
      const x = PAD + column * (colWidth + colGap);
      let cursor = columnHeights[column];
      const blockHeight = 32 + matches.length * MATCH_LINE_H + 10;
      parts.push(`<rect x="${x}" y="${cursor}" width="${colWidth}" height="${blockHeight}" rx="16" fill="${c.card}" stroke="${c.border}"/>`);
      parts.push(text(x + 16, cursor + 24, labels.round(matches[0].round), { size: 13, weight: 700, fill: c.subtle }));
      cursor += 32;
      for (const match of matches) {
        cursor += MATCH_LINE_H;
        parts.push(matchLine(c, tournament, match, x, cursor - 7, colWidth));
      }
      columnHeights[column] = cursor + 10 + 14;
    }
    y = Math.max(...columnHeights);
  }

  const height = y + PAD - 14;
  return { svg: wrapSvg(c, fontCss, width, height, parts.join('')), width, height };
}

// ---------- Public API ----------

export function tournamentToSvg(
  tournament: Tournament,
  engine: FormatEngine,
  standings: Standing[],
  palette: Palette,
  fontCss = '',
): ExportedSvg {
  return engine.view === 'bracket'
    ? bracketToSvg(palette, fontCss, tournament, engine)
    : tableToSvg(palette, fontCss, tournament, engine, standings);
}

export function svgToPngBlob({ svg, width, height }: ExportedSvg, scale = 2): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error(s().imageError));
    const image = new Image();
    image.onload = () => {
      // Give embedded fonts a moment to be applied before drawing.
      void image
        .decode()
        .catch(() => undefined)
        .then(() => {
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          const context = canvas.getContext('2d');
          if (!context) {
            fail();
            return;
          }
          context.scale(scale, scale);
          context.drawImage(image, 0, 0, width, height);
          canvas.toBlob((blob) => (blob ? resolve(blob) : fail()), 'image/png');
        });
    };
    image.onerror = fail;
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export function imageFileName(tournamentName: string): string {
  const safe = tournamentName.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();
  return `${safe.length > 0 ? safe : s().fileFallback}.png`;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
