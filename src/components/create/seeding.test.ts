import { describe, expect, it } from 'vitest';
import { createRandom } from './suggestNames';
import { getRankedNames, hasAnyRanking, orderByRanking, parseRanking, rankingKey, shuffle } from './seeding';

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

describe('shuffle', () => {
  it('returns a permutation and does not change the input', () => {
    const items = [1, 2, 3, 4, 5, 6];
    const result = shuffle(items, createRandom(7));
    expect([...result].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('is deterministic for the same random source and varies between sources', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    expect(shuffle(items, createRandom(3))).toEqual(shuffle(items, createRandom(3)));
    const seen = new Set<string>();
    for (let seed = 1; seed <= 20; seed += 1) {
      seen.add(shuffle(items, createRandom(seed)).join(''));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('handles empty and single-item lists', () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(['a'])).toEqual(['a']);
  });
});

describe('getRankedNames', () => {
  it('lists only ranked participants, best first, ties in entry order', () => {
    const rankings = { [key('Kari')]: '2', [key('Ola')]: '2', [key('Per')]: '1', [key('Eva')]: '' };
    expect(getRankedNames(['Kari', 'Ola', 'Per', 'Eva'], rankings)).toEqual(['Per', 'Kari', 'Ola']);
  });
});

describe('orderByRanking', () => {
  const names = ['Kari', 'Ola', 'Per', 'Eva', 'Siv', 'Jon'];

  it('is a fully random seeding when nobody has a ranking', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 30; seed += 1) {
      const order = orderByRanking(names, {}, createRandom(seed));
      expect([...order].sort()).toEqual([...names].sort());
      orders.add(order.join('|'));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it('puts the best ranking first, 1 = best', () => {
    const rankings = { [key('Kari')]: '3', [key('Ola')]: '1', [key('Per')]: '2' };
    expect(orderByRanking(['Kari', 'Ola', 'Per'], rankings, createRandom(1))).toEqual(['Ola', 'Per', 'Kari']);
  });

  it('puts ranked participants first and draws the unranked randomly after them', () => {
    const rankings = { [key('Per')]: '1', [key('Kari')]: '2' };
    const orders = new Set<string>();
    for (let seed = 1; seed <= 30; seed += 1) {
      const order = orderByRanking(names, rankings, createRandom(seed));
      expect(order.slice(0, 2)).toEqual(['Per', 'Kari']);
      expect([...order.slice(2)].sort()).toEqual(['Eva', 'Jon', 'Ola', 'Siv']);
      orders.add(order.slice(2).join('|'));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it('keeps entry order for equal rankings', () => {
    const rankings = { [key('Kari')]: '2', [key('Ola')]: '2', [key('Per')]: '1' };
    expect(orderByRanking(['Kari', 'Ola', 'Per'], rankings, createRandom(1))).toEqual(['Per', 'Kari', 'Ola']);
  });

  it('treats invalid rankings and rankings for people not in the list as no ranking', () => {
    const rankings = { [key('Kari')]: 'abc', [key('Ola')]: '0', [key('Ukjent')]: '1', [key('Per')]: '5' };
    const order = orderByRanking(['Kari', 'Ola', 'Per'], rankings, createRandom(1));
    expect(order[0]).toBe('Per');
    expect([...order].sort()).toEqual(['Kari', 'Ola', 'Per']);
  });

  it('matches names without regard to case or surrounding spaces', () => {
    expect(orderByRanking(['Kari', 'Ola'], { [key(' OLA ')]: '1' }, createRandom(1))).toEqual(['Ola', 'Kari']);
  });

  it('handles 0 and 1 participants', () => {
    expect(orderByRanking([], { [key('Kari')]: '1' })).toEqual([]);
    expect(orderByRanking(['Kari'], { [key('Kari')]: '1' })).toEqual(['Kari']);
  });

  it('does not change the input', () => {
    const input = ['Kari', 'Ola', 'Per'];
    orderByRanking(input, { [key('Ola')]: '1' }, createRandom(2));
    expect(input).toEqual(['Kari', 'Ola', 'Per']);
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
