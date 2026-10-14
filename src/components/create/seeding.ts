// TODO(mock): rankings are kept in the form only. When A adds `ranking` to the contract
// (see the message to A), send them to tournamentService instead of only using them for ordering.

export type RankingTexts = Record<string, string>; // keyed by rankingKey(name), raw input text

export function rankingKey(name: string): string {
  return name.trim().toLocaleLowerCase('nb');
}

// Returns a whole number >= 1, or null for empty or invalid text
export function parseRanking(text: string | undefined): number | null {
  if (text === undefined || text.trim() === '') {
    return null;
  }
  if (!/^\d+$/.test(text.trim())) {
    return null;
  }
  const value = Number(text.trim());
  return value >= 1 && Number.isSafeInteger(value) ? value : null;
}

// Ranked participants first (1 = best), then the unranked in the order they were added.
// Equal rankings keep the order they were added. Never mutates the input.
export function orderByRanking(names: string[], rankings: RankingTexts): string[] {
  const entries = names.map((name, index) => ({
    name,
    index,
    ranking: parseRanking(rankings[rankingKey(name)]),
  }));
  entries.sort((a, b) => {
    if (a.ranking === null && b.ranking === null) {
      return a.index - b.index;
    }
    if (a.ranking === null) {
      return 1;
    }
    if (b.ranking === null) {
      return -1;
    }
    return a.ranking - b.ranking || a.index - b.index;
  });
  return entries.map((entry) => entry.name);
}

export function hasAnyRanking(names: string[], rankings: RankingTexts): boolean {
  return names.some((name) => parseRanking(rankings[rankingKey(name)]) !== null);
}
