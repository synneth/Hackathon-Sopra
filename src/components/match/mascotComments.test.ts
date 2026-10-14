import { describe, expect, it } from 'vitest';
import { getMascotComment, getMascotSituation, mascotCommentsBySituation } from './mascotComments';
import type { MascotInput, MascotSituation } from './mascotComments';

function input(partial: Partial<MascotInput> & Pick<MascotInput, 'scoreA' | 'scoreB'>): MascotInput {
  return { isDraw: partial.scoreA === partial.scoreB, ...partial };
}

describe('getMascotSituation', () => {
  it('detects a surprise only when seeds exist and the winner is clearly the lower seed', () => {
    expect(getMascotSituation(input({ scoreA: 2, scoreB: 1, winnerSeed: 5, loserSeed: 2 }))).toBe('surprise');
    expect(getMascotSituation(input({ scoreA: 2, scoreB: 1, winnerSeed: 3, loserSeed: 2 }))).toBe('close');
    expect(getMascotSituation(input({ scoreA: 2, scoreB: 1, winnerSeed: 1, loserSeed: 4 }))).toBe('close');
  });

  it('works without any seed data', () => {
    expect(getMascotSituation(input({ scoreA: 2, scoreB: 1 }))).toBe('close');
    expect(getMascotSituation(input({ scoreA: 2, scoreB: 1, winnerSeed: null, loserSeed: null }))).toBe('close');
  });

  it('detects a draw, and a draw is never a surprise', () => {
    expect(getMascotSituation(input({ scoreA: 1, scoreB: 1 }))).toBe('draw');
    expect(getMascotSituation(input({ scoreA: 0, scoreB: 0 }))).toBe('draw');
    expect(getMascotSituation(input({ scoreA: 1, scoreB: 1, winnerSeed: 8, loserSeed: 1 }))).toBe('draw');
  });

  it('detects zero points for one side, in either direction', () => {
    expect(getMascotSituation(input({ scoreA: 3, scoreB: 0 }))).toBe('shutout');
    expect(getMascotSituation(input({ scoreA: 0, scoreB: 1 }))).toBe('shutout');
  });

  it('detects a crushing win by difference or by doubling', () => {
    expect(getMascotSituation(input({ scoreA: 5, scoreB: 2 }))).toBe('crushing');
    expect(getMascotSituation(input({ scoreA: 2, scoreB: 5 }))).toBe('crushing');
    expect(getMascotSituation(input({ scoreA: 4, scoreB: 2 }))).toBe('crushing');
  });

  it('detects a close result', () => {
    expect(getMascotSituation(input({ scoreA: 1, scoreB: 2 }))).toBe('close');
    expect(getMascotSituation(input({ scoreA: 11, scoreB: 10 }))).toBe('close');
  });

  it('falls back to neutral', () => {
    expect(getMascotSituation(input({ scoreA: 10, scoreB: 8 }))).toBe('neutral');
  });
});

describe('getMascotComment', () => {
  it('returns a non-empty comment from the right list, for every random value', () => {
    const cases: [MascotInput, MascotSituation][] = [
      [input({ scoreA: 2, scoreB: 1, winnerSeed: 6, loserSeed: 1 }), 'surprise'],
      [input({ scoreA: 1, scoreB: 1 }), 'draw'],
      [input({ scoreA: 2, scoreB: 0 }), 'shutout'],
      [input({ scoreA: 6, scoreB: 1 }), 'crushing'],
      [input({ scoreA: 3, scoreB: 2 }), 'close'],
      [input({ scoreA: 10, scoreB: 8 }), 'neutral'],
    ];
    for (const [value, situation] of cases) {
      for (const random of [0, 0.3, 0.5, 0.99, 0.999999]) {
        const comment = getMascotComment(value, () => random);
        expect(comment.trim()).not.toBe('');
        expect(mascotCommentsBySituation[situation]).toContain(comment);
      }
    }
  });

  it('has 3-4 unique comments per situation', () => {
    for (const comments of Object.values(mascotCommentsBySituation)) {
      expect(comments.length).toBeGreaterThanOrEqual(3);
      expect(comments.length).toBeLessThanOrEqual(4);
      expect(new Set(comments).size).toBe(comments.length);
    }
  });

  it('uses Math.random by default', () => {
    const comment = getMascotComment(input({ scoreA: 1, scoreB: 1 }));
    expect(mascotCommentsBySituation.draw).toContain(comment);
  });
});
