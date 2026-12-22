import { describe, it, expect } from 'vitest';
import { tideAt, tideSpeed, nextTurn, TIDE_MAX } from '../../src/game/tide.js';

/** every high and low over 100 days */
const turns = []; { let day = 1, hour = 0; while (day <= 100) { const t = nextTurn(day, hour); turns.push({ ...t, day }); hour += t.in + 0.05; while (hour >= 24) { hour -= 24; day++; } } }

describe('the tide', () => {
  it('has two highs and two lows a day, about 6 hours apart', () => {
    expect(turns.length / 100).toBeGreaterThan(3.7); expect(turns.length / 100).toBeLessThan(4);
    for (let i = 1; i < turns.length; i++) { expect(turns[i].high).toBe(!turns[i - 1].high); expect(turns[i].in).toBeGreaterThan(4.5); expect(turns[i].in).toBeLessThan(8); }
  });
  it('is about 50 minutes later each day', () => {
    const highs = turns.filter(t => t.high), at = highs.map(t => (t.day - 1) * 24 + t.hour); let sum = 0, n = 0;
    for (let i = 2; i < 200 && i < at.length; i++) { let d = (at[i] - at[i - 2] + 2400) % 24; sum += d; n++; }
    expect(sum / n).toBeGreaterThan(0.6); expect(sum / n).toBeLessThan(1.1);
  });
  it('big tides and small tides take turns, about every two weeks', () => {
    const range = d => { let a = 9, b = -9; for (let h = 0; h < 25; h += 0.1) { const y = tideAt(d, h); a = Math.min(a, y); b = Math.max(b, y); } return b - a; }, r = Array.from({ length: 90 }, (_, i) => range(i + 1));
    expect(Math.max(...r)).toBeGreaterThan(2.4); expect(Math.min(...r)).toBeLessThan(1.1);
    const big = []; for (let i = 1; i < r.length - 1; i++) if (r[i] >= r[i - 1] && r[i] > r[i + 1] && r[i] > 2.1) big.push(i);
    for (let i = 1; i < big.length; i++) { expect(big[i] - big[i - 1]).toBeGreaterThanOrEqual(13); expect(big[i] - big[i - 1]).toBeLessThanOrEqual(16); }
  });
  it('never passes its highest or lowest mark, and runs on smoothly over midnight', () => {
    for (let d = 1; d <= 100; d++) { for (let h = 0; h < 24; h += 0.25) expect(Math.abs(tideAt(d, h))).toBeLessThanOrEqual(TIDE_MAX); expect(tideAt(d, 24)).toBeCloseTo(tideAt(d + 1, 0), 9); }
  });
  it('the speed is the slope of the height', () => { for (const h of [1, 7.3, 15]) expect(tideSpeed(3, h)).toBeCloseTo((tideAt(3, h + 0.001) - tideAt(3, h - 0.001)) / 0.002, 4); });
});
