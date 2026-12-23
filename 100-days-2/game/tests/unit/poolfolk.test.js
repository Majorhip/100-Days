// The rules of the hermit crabs and the gobies (src/game/poolfolk.js, src/data/poolfolk.js).
import { describe, it, expect } from 'vitest';
import { hermitsOut, hermitHides, hermitShell, hermitDoes, hermitMinds, gobyPool } from '../../src/game/poolfolk.js';
import { tideRange } from '../../src/game/tide.js';
import { GAITS, gaitSpeed } from '../../src/data/gaits.js';
import { HERMIT } from '../../src/data/poolfolk.js';

describe('the hermit crabs', () => {
  it('there is always one; at the big tides more, after a storm fewer; never more than four', () => {
    let big = 0, small = 0, nb = 0, ns = 0; for (let d = 1; d <= 100; d++) for (let i = 0; i < 8; i++) { const r = tideRange(d), n = hermitsOut(i, d, r, false); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(4); expect(hermitsOut(i, d, r, true)).toBeGreaterThanOrEqual(1); expect(hermitsOut(i, d, r, true)).toBeLessThanOrEqual(n); if (r >= HERMIT.bigTide) { big += n; nb++; } else { small += n; ns++; } }
    expect(nb).toBeGreaterThan(50); expect(ns).toBeGreaterThan(50); expect(big / nb).toBeGreaterThan(small / ns + 0.7);
  });
  it('each stays in its shell for its own time, 4 to 15 seconds, always the same; and they differ', () => { const l = []; for (let p = 0; p < 8; p++) for (let i = 0; i < 4; i++) { const s = hermitHides(p, i); expect(s).toBeGreaterThanOrEqual(4); expect(s).toBeLessThanOrEqual(15); expect(hermitHides(p, i)).toBe(s); l.push(s); } expect(Math.min(...l)).toBeLessThan(6); expect(Math.max(...l)).toBeGreaterThan(13); });
  it('the shell is the same all week, and only on shopping days do they go for another', () => { const kinds = new Set(); for (let i = 0; i < 4; i++) for (let d = 1; d < 30; d++) kinds.add(hermitShell(2, i, d)); expect(kinds).toEqual(new Set([0, 1])); const all = shop => new Set(Array.from({ length: 200 }, (_, n) => hermitDoes(1, 0, n, 5, shop))); expect(all(false)).toEqual(new Set(['walk', 'feel', 'idle'])); expect(all(true).has('shop')).toBe(true); });
  it('keep still a metre away and they don\'t mind; come near, run, or let your shadow slide over them, and pop', () => { expect(hermitMinds(1.2, 0, false)).toBe(false); expect(hermitMinds(0.8, 0, false)).toBe(false); expect(hermitMinds(0.8, 1, false)).toBe(true); expect(hermitMinds(2, 3, false)).toBe(true); expect(hermitMinds(2, 1, false)).toBe(false); expect(hermitMinds(3, 0, true)).toBe(true); });
  it('it goes as fast as its feet do', () => { expect(HERMIT.walk).toBeCloseTo(gaitSpeed(GAITS.Hermit.Walk), 3); });
});
describe('the gobies', () => { it('three of them, never two in one pool, and in another pool after their trip', () => { let same = 0; for (let d = 1; d < 100; d++) { const l = [0, 1, 2].map(i => gobyPool(i, d, 8)); expect(new Set(l).size).toBe(3); for (const p of l) { expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThan(8); } if (gobyPool(0, d, 8) === gobyPool(0, d + 1, 8)) same++; } expect(same).toBeLessThan(30); }); });
