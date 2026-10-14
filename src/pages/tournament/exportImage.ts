// Builds a PNG image of a tournament from its data (SVG -> canvas -> PNG). No DOM capture, no extra packages.

import { getMatchesByRound, getParticipantName } from '../../lib/tournament';
import type { FormatEngine, Match, Standing, StandingState, Tournament } from '../../types';

const color = {
  bg: '#020617', // slate-950
  card: '#0f172a', // slate-900
  border: '#1e293b', // slate-800
  line: '#334155', // slate-700
  muted: '#64748b', // slate-500
  subtle: '#94a3b8', // slate-400
  body: '#cbd5e1', // slate-300
  text: '#f1f5f9', // slate-100
  accent: '#fbbf24', // amber-400
  win: '#6ee7b7', // emerald-300
  winStrong: '#34d399', // emerald-400
  winBg: '#022c22', // emerald-950
  winBorder: '#047857', // emerald-700
  danger: '#fb7185', // rose-400
};

const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const PAD = 40;

export type ExportedSvg = { svg: string; width: number; height: number };

type TextOptions = {
  size?: number;
  weight?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  italic?: boolean;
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

function text(x: number, y: number, content: string, options: TextOptions = {}): string {
  const { size = 14, weight = 400, fill = color.text, anchor = 'start', italic = false } = options;
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ''}>${esc(content)}</text>`;
}

function wrapSvg(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}"><rect width="100%" height="100%" fill="${color.bg}"/>${body}</svg>`;
}

function winnerName(tournament: Tournament): string | null {
  if (tournament.status !== 'finished' || tournament.winnerId === null) return null;
  return getParticipantName(tournament, tournament.winnerId);
}

function header(tournament: Tournament, engine: FormatEngine, width: number): { svg: string; height: number } {
  const parts = [
    text(PAD, 40, 'NOME GAMES', { size: 13, weight: 800, fill: color.accent }),
    text(PAD, 78, clip(tournament.name, 48), { size: 30, weight: 700, fill: color.accent }),
    text(PAD, 106, `${engine.label} · ${tournament.participants.length} deltakere`, { size: 15, fill: color.subtle }),
  ];
  const winner = winnerName(tournament);
  if (winner === null) return { svg: parts.join(''), height: 130 };

  parts.push(
    `<rect x="${PAD}" y="124" width="${width - PAD * 2}" height="48" rx="10" fill="${color.winBg}" stroke="${color.winBorder}"/>`,
    text(width / 2, 155, `🏆 Vinner: ${clip(winner, 40)}`, { size: 20, weight: 800, fill: color.win, anchor: 'middle' }),
  );
  return { svg: parts.join(''), height: 192 };
}

// ---------- Bracket ----------

const BOX_W = 220;
const ROW_H = 28;
const BOX_H = ROW_H * 2;
const COL_GAP = 56;
const V_GAP = 20;
const LABEL_H = 34;

function roundLabel(matches: Match[], roundNumber: number): string {
  if (matches.length === 1 && matches[0].nextMatchId === null) return 'Finale';
  return `Runde ${roundNumber}`;
}

function slotRow(tournament: Tournament, match: Match, slot: 'A' | 'B', x: number, y: number): string {
  const participantId = slot === 'A' ? match.participantAId : match.participantBId;
  const score = slot === 'A' ? match.scoreA : match.scoreB;
  const isWinner = match.winnerId !== null && match.winnerId === participantId;
  const baseline = y + ROW_H / 2 + 5;

  let name: string;
  let options: TextOptions;
  if (participantId === null) {
    name = match.isBye ? 'Walkover' : 'Ikke avgjort';
    options = { fill: color.muted, italic: true };
  } else {
    name = clip(getParticipantName(tournament, participantId), 22);
    options = isWinner ? { fill: color.win, weight: 700 } : { fill: color.text };
  }

  return (
    text(x + 12, baseline, name, options) +
    (score !== null
      ? text(x + BOX_W - 12, baseline, String(score), { anchor: 'end', weight: isWinner ? 700 : 400, fill: isWinner ? color.win : color.body })
      : '')
  );
}

function bracketToSvg(tournament: Tournament, engine: FormatEngine): ExportedSvg {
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
  const width = Math.max(640, PAD * 2 + rounds.length * BOX_W + Math.max(0, rounds.length - 1) * COL_GAP);
  const head = header(tournament, engine, width);
  const top = head.height + LABEL_H;

  const connectors: string[] = [];
  const boxes: string[] = [];
  const labels: string[] = [];

  rounds.forEach((matches, roundIndex) => {
    const x = colX(roundIndex);
    labels.push(text(x, head.height + 18, roundLabel(matches, matches[0].round).toUpperCase(), { size: 13, weight: 700, fill: color.accent }));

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
          connectors.push(`<path d="M${x1} ${y1} H${midX} V${y2} H${x2}" fill="none" stroke="${color.line}" stroke-width="2"/>`);
        }
      }

      const isFinalDone = match.nextMatchId === null && match.status === 'completed';
      boxes.push(
        `<rect x="${x}" y="${y}" width="${BOX_W}" height="${BOX_H}" rx="8" fill="${color.card}" stroke="${isFinalDone ? color.winBorder : color.border}" stroke-width="1.5"/>`,
        `<line x1="${x}" y1="${y + ROW_H}" x2="${x + BOX_W}" y2="${y + ROW_H}" stroke="${color.border}"/>`,
        slotRow(tournament, match, 'A', x, y),
        slotRow(tournament, match, 'B', x, y + ROW_H),
      );
    }
  });

  const height = top + bodyHeight + PAD;
  return { svg: wrapSvg(width, height, head.svg + labels.join('') + connectors.join('') + boxes.join('')), width, height };
}

// ---------- Table + match list ----------

const TABLE_W = 760;
const TABLE_ROW_H = 34;
const MATCH_LINE_H = 24;

const stateLabel: Record<StandingState, string> = {
  active: 'Med',
  advanced: 'Videre',
  eliminated: 'Ute',
};

const stateColor: Record<StandingState, string> = {
  active: color.subtle,
  advanced: color.winStrong,
  eliminated: color.danger,
};

function matchLine(tournament: Tournament, match: Match, x: number, y: number, colWidth: number): string {
  const center = x + colWidth / 2;
  const nameA = clip(getParticipantName(tournament, match.participantAId), 16);
  const nameB = match.isBye ? 'Walkover' : clip(getParticipantName(tournament, match.participantBId), 16);
  const winA = match.winnerId !== null && match.winnerId === match.participantAId;
  const winB = match.winnerId !== null && match.winnerId === match.participantBId;
  const done = match.status === 'completed' && !match.isBye;
  const score = done ? `${match.scoreA ?? ''}–${match.scoreB ?? ''}` : '–';

  return (
    text(center - 26, y, nameA, { anchor: 'end', fill: winA ? color.win : color.text, weight: winA ? 700 : 400 }) +
    text(center, y, score, { anchor: 'middle', fill: done ? color.body : color.muted, weight: 600 }) +
    text(center + 26, y, nameB, { fill: winB ? color.win : match.isBye ? color.muted : color.text, weight: winB ? 700 : 400, italic: match.isBye })
  );
}

function tableToSvg(tournament: Tournament, engine: FormatEngine, standings: Standing[]): ExportedSvg {
  const width = TABLE_W;
  const head = header(tournament, engine, width);
  const parts: string[] = [head.svg];

  const showTiebreak = standings.some((row) => row.tiebreak !== undefined);
  const showState = standings.some((row) => row.state !== undefined);

  // Numeric columns are right-aligned, laid out from the right edge.
  const right = width - PAD - 14;
  const stateX = right - 64;
  const numericRight = showState ? stateX - 24 : right;
  const columns: { label: string; value: (row: Standing) => string }[] = [
    { label: 'K', value: (row) => String(row.played) },
    { label: 'S', value: (row) => String(row.wins) },
    { label: 'U', value: (row) => String(row.draws) },
    { label: 'T', value: (row) => String(row.losses) },
    {
      label: '+/-',
      value: (row) => {
        const diff = row.scoreFor - row.scoreAgainst;
        return diff > 0 ? `+${diff}` : String(diff);
      },
    },
    ...(showTiebreak ? [{ label: 'TB', value: (row: Standing) => (row.tiebreak !== undefined ? String(row.tiebreak) : '') }] : []),
    { label: 'P', value: (row) => String(row.points) },
  ];
  const colStep = 46;
  const colRight = (index: number) => numericRight - (columns.length - 1 - index) * colStep;

  let y = head.height;
  parts.push(text(PAD, y + 10, 'TABELL', { size: 13, weight: 700, fill: color.accent }));
  y += 24;

  const tableHeight = TABLE_ROW_H * (standings.length + 1);
  parts.push(`<rect x="${PAD}" y="${y}" width="${width - PAD * 2}" height="${tableHeight}" rx="10" fill="${color.card}" stroke="${color.border}"/>`);

  const headerBaseline = y + TABLE_ROW_H / 2 + 5;
  parts.push(text(PAD + 14, headerBaseline, '#', { size: 12, weight: 700, fill: color.subtle }));
  parts.push(text(PAD + 48, headerBaseline, 'DELTAKER', { size: 12, weight: 700, fill: color.subtle }));
  columns.forEach((column, index) => {
    parts.push(text(colRight(index), headerBaseline, column.label, { size: 12, weight: 700, fill: column.label === 'P' ? color.accent : color.subtle, anchor: 'end' }));
  });
  if (showState) parts.push(text(stateX, headerBaseline, 'STATUS', { size: 12, weight: 700, fill: color.subtle }));

  standings.forEach((row, rowIndex) => {
    const rowTop = y + TABLE_ROW_H * (rowIndex + 1);
    const baseline = rowTop + TABLE_ROW_H / 2 + 5;
    const isLeader = row.rank === 1 && row.played > 0;
    parts.push(`<line x1="${PAD}" y1="${rowTop}" x2="${width - PAD}" y2="${rowTop}" stroke="${color.border}"/>`);
    parts.push(text(PAD + 14, baseline, String(row.rank), { fill: color.subtle }));
    parts.push(
      text(PAD + 48, baseline, clip(getParticipantName(tournament, row.participantId), 26), {
        fill: isLeader ? color.win : color.text,
        weight: isLeader ? 700 : 400,
      }),
    );
    columns.forEach((column, index) => {
      const isPoints = column.label === 'P';
      parts.push(text(colRight(index), baseline, column.value(row), { anchor: 'end', fill: isPoints ? color.text : color.body, weight: isPoints ? 700 : 400 }));
    });
    if (showState && row.state) {
      parts.push(text(stateX, baseline, stateLabel[row.state], { size: 13, weight: 700, fill: stateColor[row.state] }));
    }
  });
  y += tableHeight + 36;

  // Match results: rounds flow into two columns, each round placed in the shorter column.
  const rounds = getMatchesByRound(tournament).filter((matches) => matches.length > 0);
  if (rounds.length > 0) {
    parts.push(text(PAD, y, 'KAMPER', { size: 13, weight: 700, fill: color.accent }));
    y += 26;
    const colGap = 24;
    const colWidth = (width - PAD * 2 - colGap) / 2;
    const columnHeights = [y, y];

    for (const matches of rounds) {
      const column = columnHeights[0] <= columnHeights[1] ? 0 : 1;
      const x = PAD + column * (colWidth + colGap);
      let cursor = columnHeights[column];
      const blockHeight = 30 + matches.length * MATCH_LINE_H + 10;
      parts.push(`<rect x="${x}" y="${cursor}" width="${colWidth}" height="${blockHeight}" rx="10" fill="${color.card}" stroke="${color.border}"/>`);
      parts.push(text(x + 14, cursor + 22, `Runde ${matches[0].round}`, { size: 13, weight: 700, fill: color.subtle }));
      cursor += 30;
      for (const match of matches) {
        cursor += MATCH_LINE_H;
        parts.push(matchLine(tournament, match, x, cursor - 6, colWidth));
      }
      columnHeights[column] = cursor + 10 + 14;
    }
    y = Math.max(...columnHeights);
  }

  const height = y + PAD - 14;
  return { svg: wrapSvg(width, height, parts.join('')), width, height };
}

// ---------- Public API ----------

export function tournamentToSvg(tournament: Tournament, engine: FormatEngine, standings: Standing[]): ExportedSvg {
  return engine.view === 'bracket' ? bracketToSvg(tournament, engine) : tableToSvg(tournament, engine, standings);
}

export function svgToPngBlob({ svg, width, height }: ExportedSvg, scale = 2): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error('Kunne ikke lage bildet.'));
    const image = new Image();
    image.onload = () => {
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
    };
    image.onerror = fail;
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export function imageFileName(tournamentName: string): string {
  const safe = tournamentName.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim();
  return `${safe.length > 0 ? safe : 'turnering'}.png`;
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
