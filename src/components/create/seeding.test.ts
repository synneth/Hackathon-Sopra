import { describe, expect, it } from 'vitest';
import { hasAnyRanking, orderByRanking, parseRanking, rankingKey } from './seeding';

const key = rankingKey;

describe('parseRanking', () => {
  it('accepts whole numbers from 1', () => {
    expect(parseRanking('1')).toBe(1);
    expect(parseRanking(' 12 ')).toBe(12);
  });

  it('treats empty and invalid text as no ranking', () => {
    for (const text of [undefined, '', '  ', '0', '-1', '1.5', '1,5', 'a', '1e3', '99999999999999999999']) {
      expect(parseRanking(text)).toBeNull();
    }
  });
});

describe('orderByRanking', () => {
  it('keeps the entry order when nobody has a ranking', () => {
    expect(orderByRanking(['Kari', 'Ola', 'Per'], {})).toEqual(['Kari', 'Ola', 'Per']);
  });

  it('puts the best ranking first, 1 = best', () => {
    const rankings = { [key('Kari')]: '3', [key('Ola')]: '1', [key('Per')]: '2' };
    expect(orderByRanking(['Kari', 'Ola', 'Per'], rankings)).toEqual(['Ola', 'Per', 'Kari']);
  });

  it('puts unranked participants last, in entry order', () => {
    const rankings = { [key('Per')]: '1' };
    expect(orderByRanking(['Kari', 'Ola', 'Per', 'Eva'], rankings)).toEqual(['Per', 'Kari', 'Ola', 'Eva']);
  });

  it('keeps entry order for equal rankings', () => {
    const rankings = { [key('Kari')]: '2', [key('Ola')]: '2', [key('Per')]: '1' };
    expect(orderByRanking(['Kari', 'Ola', 'Per'], rankings)).toEqual(['Per', 'Kari', 'Ola']);
  });

  it('ignores invalid rankings and rankings for people who are not in the list', () => {
    const rankings = { [key('Kari')]: 'abc', [key('Ola')]: '0', [key('Ukjent')]: '1', [key('Per')]: '5' };
    expect(orderByRanking(['Kari', 'Ola', 'Per'], rankings)).toEqual(['Per', 'Kari', 'Ola']);
  });

  it('matches names without regard to case or surrounding spaces', () => {
    expect(orderByRanking(['Kari', 'Ola'], { [key(' OLA ')]: '1' })).toEqual(['Ola', 'Kari']);
  });

  it('handles 0 and 1 participants', () => {
    expect(orderByRanking([], { [key('Kari')]: '1' })).toEqual([]);
    expect(orderByRanking(['Kari'], { [key('Kari')]: '1' })).toEqual(['Kari']);
  });

  it('does not change the input', () => {
    const names = ['Kari', 'Ola'];
    orderByRanking(names, { [key('Ola')]: '1' });
    expect(names).toEqual(['Kari', 'Ola']);
  });
});

describe('hasAnyRanking', () => {
  it('is true only when at least one valid ranking belongs to someone in the list', () => {
    expect(hasAnyRanking(['Kari'], {})).toBe(false);
    expect(hasAnyRanking(['Kari'], { [key('Kari')]: 'x' })).toBe(false);
    expect(hasAnyRanking(['Kari'], { [key('Ola')]: '1' })).toBe(false);
    expect(hasAnyRanking(['Kari'], { [key('Kari')]: '2' })).toBe(true);
  });
});
