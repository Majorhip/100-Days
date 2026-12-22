import { describe, it, expect } from 'vitest';
import { breathFor, breathe, spearHits, maySpear, whoSwims, nextStinger, stung } from '../../src/game/dive.js';
import { BREATH, SWIMMERS, LIFE, LOOK_CM, STING } from '../../src/data/reef.js';
import { FISH } from '../../src/data/fish.js';

describe('breath', () => {
  it('22 seconds at first, 37 when you are very good', () => { expect(breathFor({})).toBe(22); expect(breathFor(undefined)).toBe(22); expect(breathFor({ breath: 5 })).toBe(25); expect(breathFor({ breath: 9999 })).toBe(37); });
  it('runs out under water and comes back at the top', () => {
    let b = 1, t = 0; while (b > 0) { b = breathe(b, 0.1, true, 22); t += 0.1; } expect(t).toBeCloseTo(22, 0);
    t = 0; while (b < 1) { b = breathe(b, 0.1, false, 22); t += 0.1; } expect(t).toBeCloseTo(BREATH.back, 0);
  });
});
describe('the spear', () => {
  it('reaches five and a half metres and wants good aim', () => { expect(spearHits(4, 0.1, 0.4)).toBe(true); expect(spearHits(6, 0, 0.4)).toBe(false); expect(spearHits(4, 0.5, 0.4)).toBe(false); });
  const reef = { spot: 'reef', hour: 12, esky: [] };
  it('keeps the rules: protected fish, sizes, limits, fresh water, and no barra at night', () => {
    expect(maySpear('wrasse', 120, reef)).toEqual({ ok: false, why: 'safe' }); expect(maySpear('barracod', 50, reef).why).toBe('safe'); expect(maySpear('parrot', 40, reef).why).toBe('look');
    expect(maySpear('coraltrout', 45, reef).ok).toBe(true); expect(maySpear('coraltrout', 30, reef).why).toBe('small');
    expect(maySpear('coraltrout', 45, { ...reef, esky: Array(7).fill({ id: 'coraltrout', cm: 45 }) }).why).toBe('limit');
    expect(maySpear('jack', 45, { ...reef, spot: 'creek' }).why).toBe('fresh'); expect(maySpear('barra', 70, { spot: 'river', hour: 20, esky: [] }).why).toBe('night'); expect(maySpear('barra', 70, { spot: 'river', hour: 12, esky: [] }).ok).toBe(true);
  });
  it('everything that swims has a size, a name and a rule', () => { for (const k in SWIMMERS) { expect(SWIMMERS[k].look ? LOOK_CM[k] && LIFE[k] : FISH[k] && FISH[k].legal).toBeTruthy(); } for (let r = 0; r < 1; r += 0.05) expect(SWIMMERS[whoSwims(r)]).toBeTruthy(); });
});
describe('stingers', () => {
  it('none before day 60; then most at the beach, never in the creek', () => {
    expect(nextStinger(59, 'beach', 'normal', 0)).toBe(Infinity); expect(nextStinger(60, 'creek', 'normal', 0)).toBe(Infinity);
    expect(nextStinger(60, 'beach', 'normal', 0)).toBe(STING.every[0]); expect(nextStinger(60, 'reef', 'normal', 0)).toBeGreaterThan(100); expect(nextStinger(60, 'beach', 'easy', 0)).toBeGreaterThan(nextStinger(60, 'beach', 'hard', 0));
  });
  it('a suit stops it, vinegar saves you, and without either it never kills somebody who is well', () => { expect(stung(1, 0)).toBe('suit'); expect(stung(0, 2)).toBe('vinegar'); expect(stung(0, 0)).toBe('bad'); expect(STING.pain * STING.secs * 1.5).toBeLessThan(100); });
});
