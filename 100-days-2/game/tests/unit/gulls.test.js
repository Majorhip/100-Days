// The gulls' rules and their year (src/game/gulls.js, src/data/gulls.js).
import { describe, it, expect } from 'vitest';
import { gullCount, gullPlace, gullDoes, gullMinds } from '../../src/game/gulls.js';
import { GULLS } from '../../src/data/gulls.js';

const many = o => Array.from({ length: 400 }, (_, n) => gullDoes(n % 10, n, 50, o)), part = (l, k) => l.filter(x => x === k).length / l.length;
describe('the gulls', () => {
  it('a few until day 45, then a crowd, with this year\'s young', () => { expect(gullCount(1)).toEqual({ all: 3, young: 0 }); expect(gullCount(44)).toEqual({ all: 3, young: 0 }); expect(gullCount(45)).toEqual({ all: 10, young: 3 }); expect(gullCount(100)).toEqual({ all: 10, young: 3 }); expect(GULLS.near).toBe(3); });
  it('where they are: as the week has it; on the sandbar at night; behind the dunes in a storm', () => { const at = o => gullPlace({ hour: 10, weather: 'clear', spell: 'beach', ...o }); expect(at()).toBe('beach'); expect(at({ hour: 21 })).toBe('bar'); expect(at({ hour: 4 })).toBe('bar'); expect(at({ weather: 'storm' })).toBe('dune'); expect(at({ spell: '' })).toBe('town'); });
  it('mostly they stand on one leg; a foot trembles only in wet sand; only the young beg', () => { expect(part(many(), 'leg')).toBeGreaterThan(0.45); expect(part(many(), 'paddle')).toBe(0); expect(part(many({ wet: true }), 'paddle')).toBeGreaterThan(0.2); expect(part(many(), 'beg')).toBe(0); expect(part(many({ young: true }), 'beg')).toBeGreaterThan(0.2); expect(new Set(many({ night: true }))).toEqual(new Set(['leg', 'preen'])); });
  it('4 metres: aside; 2 metres: up; at somebody running, up at 6', () => { expect(gullMinds(5, 2)).toBe(''); expect(gullMinds(3.5, 2)).toBe('aside'); expect(gullMinds(1.9, 0)).toBe('fly'); expect(gullMinds(5.5, 5)).toBe('fly'); expect(gullMinds(6.5, 5)).toBe(''); });
});
