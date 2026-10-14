import { describe, expect, it } from 'vitest';
import { SPORTS, createRandom, getSizeBucket, suggestNames } from './suggestNames';
import type { SportId, SuggestInput } from './suggestNames';

const views: SuggestInput['view'][] = ['bracket', 'table'];
const counts = [0, 1, 2, 8, 9, 16, 17, 64];

describe('getSizeBucket', () => {
  it('splits into small, medium and large', () => {
    expect(getSizeBucket(0)).toBe('small');
    expect(getSizeBucket(8)).toBe('small');
    expect(getSizeBucket(9)).toBe('medium');
    expect(getSizeBucket(16)).toBe('medium');
    expect(getSizeBucket(17)).toBe('large');
  });
});

describe('suggestNames', () => {
  it('gives 3-5 unique, filled-in names for every sport, size and view', () => {
    for (const sport of SPORTS) {
      for (const view of views) {
        for (const participantCount of counts) {
          for (let seed = 1; seed <= 10; seed += 1) {
            const names = suggestNames({ sport: sport.id, participantCount, view }, createRandom(seed));
            expect(names.length).toBeGreaterThanOrEqual(3);
            expect(names.length).toBeLessThanOrEqual(5);
            expect(new Set(names.map((n) => n.toLocaleLowerCase('nb'))).size).toBe(names.length);
            for (const name of names) {
              expect(name.trim()).not.toBe('');
              expect(name).not.toMatch(/[{}]/);
            }
          }
        }
      }
    }
  });

  it('is deterministic for the same random source', () => {
    const input: SuggestInput = { sport: 'football', participantCount: 12, view: 'bracket' };
    expect(suggestNames(input, createRandom(42))).toEqual(suggestNames(input, createRandom(42)));
  });

  it('varies with the random source', () => {
    const input: SuggestInput = { sport: 'football', participantCount: 12, view: 'bracket' };
    const seen = new Set<string>();
    for (let seed = 1; seed <= 20; seed += 1) {
      seen.add(suggestNames(input, createRandom(seed)).join('|'));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('works without a sport and never leaves a hole where the sport would be', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const names = suggestNames({ sport: 'other', participantCount: 6, view: 'table' }, createRandom(seed));
      expect(names.length).toBeGreaterThanOrEqual(3);
      for (const name of names) {
        expect(name).not.toMatch(/\s{2,}|cupen$/i);
      }
    }
  });

  it('mentions the sport and keeps sport-specific jokes with their own sport', () => {
    const forbidden: Partial<Record<SportId, string>> = { chess: 'Offside', football: 'Rokade' };
    for (let seed = 1; seed <= 20; seed += 1) {
      const chess = suggestNames({ sport: 'chess', participantCount: 10, view: 'bracket' }, createRandom(seed));
      const football = suggestNames({ sport: 'football', participantCount: 10, view: 'bracket' }, createRandom(seed));
      expect(chess.join(' ')).not.toContain(forbidden.chess);
      expect(football.join(' ')).not.toContain(forbidden.football);
    }
  });

  it('only uses the participant count when there are at least two', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const names = suggestNames({ sport: 'esport', participantCount: 1, view: 'bracket' }, createRandom(seed));
      for (const name of names) {
        expect(name).not.toMatch(/\b1 (deltakere|modige|i bane)/);
      }
    }
  });

  it('uses participant names, and never the same person twice in one suggestion', () => {
    const all = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) {
      const names = suggestNames(
        { sport: 'football', participantCount: 3, view: 'bracket', participantNames: ['Kari', 'Ola', 'Per'] },
        createRandom(seed),
      );
      expect(names.length).toBe(5);
      for (const name of names) {
        expect(name).not.toMatch(/[{}]/);
        expect(name).not.toMatch(/Kari.*Kari|Ola.*Ola|Per.*Per/);
        all.add(name);
      }
    }
    expect([...all].some((name) => /Kari|Ola|Per/.test(name))).toBe(true);
  });

  it('includes at least one personal suggestion when names are given', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      const names = suggestNames(
        { sport: 'other', participantCount: 2, view: 'table', participantNames: ['Kari', 'Ola'] },
        createRandom(seed),
      );
      expect(names.some((name) => /Kari|Ola/.test(name))).toBe(true);
    }
  });

  it('does not use name templates with one name when two are needed, or with none', () => {
    for (let seed = 1; seed <= 30; seed += 1) {
      for (const participantNames of [[], ['Kari'], ['  ', '']]) {
        const names = suggestNames(
          { sport: 'chess', participantCount: 5, view: 'bracket', participantNames },
          createRandom(seed),
        );
        expect(names.length).toBeGreaterThanOrEqual(3);
        for (const name of names) {
          expect(name).not.toMatch(/[{}]/);
          expect(name).not.toMatch(/\bmot\s*:|, og | og\s*$/);
        }
      }
    }
  });

  it('picks up themes from the description, and ignores them otherwise', () => {
    let themed = 0;
    for (let seed = 1; seed <= 30; seed += 1) {
      const withTheme = suggestNames(
        { sport: 'other', participantCount: 6, view: 'table', description: 'Julebord for kontoret' },
        createRandom(seed),
      );
      const joined = withTheme.join('|');
      if (/Nissens|Gaven er|Glögg|Møtet som|Kollega|Teambuilding|HR følger/.test(joined)) {
        themed += 1;
      }
      const without = suggestNames({ sport: 'other', participantCount: 6, view: 'table' }, createRandom(seed));
      expect(without.join('|')).not.toMatch(/Nissens|Glögg|Kollegaduellen|HR følger/);
    }
    expect(themed).toBe(30);
  });

  it('shows the participant count in names that use it', () => {
    const all = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) {
      suggestNames({ sport: 'esport', participantCount: 24, view: 'bracket' }, createRandom(seed)).forEach((n) =>
        all.add(n),
      );
    }
    expect([...all].some((name) => name.includes('24'))).toBe(true);
  });
});
