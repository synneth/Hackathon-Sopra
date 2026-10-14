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

// Fisher-Yates. Returns a new array and never mutates the input.
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Ranked participants in ranking order (1 = best). Equal rankings keep the order they were added.
export function getRankedNames(names: string[], rankings: RankingTexts): string[] {
  return names
    .map((name, index) => ({ name, index, ranking: parseRanking(rankings[rankingKey(name)]) }))
    .filter((entry): entry is { name: string; index: number; ranking: number } => entry.ranking !== null)
    .sort((a, b) => a.ranking - b.ranking || a.index - b.index)
    .map((entry) => entry.name);
}

// Seed order: ranked participants first (1 = best), then everyone without a ranking in random order.
// With no rankings at all this is a fully random seeding. Never mutates the input.
export function orderByRanking(
  names: string[],
  rankings: RankingTexts,
  random: () => number = Math.random,
): string[] {
  const ranked = getRankedNames(names, rankings);
  const unranked = shuffle(
    names.filter((name) => parseRanking(rankings[rankingKey(name)]) === null),
    random,
  );
  return [...ranked, ...unranked];
}

export function hasAnyRanking(names: string[], rankings: RankingTexts): boolean {
  return names.some((name) => parseRanking(rankings[rankingKey(name)]) !== null);
}
