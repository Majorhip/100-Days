// A hundred days of saving up, played by the simulated players in money-player.js. In its own file so that it runs beside
// the other tests.
import { describe, it, expect } from 'vitest';
import { play } from './money-player.js';

describe('100 days of saving up (PLAN.md, section 7)', () => {
  const mid = a => [...a].sort((x, y) => (x || 999) - (y || 999))[a.length >> 1], group = (o, n = 9) => Array.from({ length: n }, (_, i) => play({ ...o, seed: i + 1 })), when = (r, w) => mid(r.map(q => q.got[w]));
  const slow = group({ busy: 0.35, skill: 0.6 }, 27), usual = group({ busy: 0.5, skill: 0.75 }, 27), keen = group({ busy: 0.8, skill: 0.92 });
  it('a usual player: the kayak in the first ten days or so, then the tinny, then bigger motors', () => {
    expect(when(usual, 'kayak')).toBeGreaterThanOrEqual(6); expect(when(usual, 'kayak')).toBeLessThanOrEqual(12); expect(when(usual, 'tinny')).toBeGreaterThanOrEqual(16); expect(when(usual, 'tinny')).toBeLessThanOrEqual(27); expect(when(usual, 8)).toBeGreaterThanOrEqual(25); expect(when(usual, 8)).toBeLessThanOrEqual(32); expect(when(usual, 15)).toBeLessThanOrEqual(46); expect(when(usual, 20)).toBeLessThanOrEqual(62);
  }, 60000);
  it('somebody who fishes little and loses a lot still gets the kayak by day 20 and the tinny by day 45', () => { expect(when(slow, 'kayak')).toBeLessThanOrEqual(20); expect(when(slow, 'tinny')).toBeLessThanOrEqual(45); });
  it('and somebody who never stops can\'t buy it all in the first week', () => { expect(when(keen, 'kayak')).toBeGreaterThanOrEqual(3); expect(when(keen, 'tinny')).toBeGreaterThanOrEqual(9); expect(when(keen, 8)).toBeGreaterThanOrEqual(25); });
  it('each step up earns more than the last: walking, kayak, tinny', () => { const m = (b, h) => mid(usual.map(q => q.mean(b, h))); expect(m('kayak')).toBeGreaterThan(m('feet') * 1.2); expect(m('tinny', 4)).toBeGreaterThan(m('kayak') * 1.2); });
  it('over 40 days, going where the fish are pays more than standing in one place (in the first ten, on foot, the beach is as good as anywhere)', () => { const made = o => mid(group({ days: 40, ...o }).map(q => q.log.reduce((n, l) => n + l.made, 0))), about = made({}); for (const same of ['beach', 'river']) expect(about, same).toBeGreaterThan(made({ same }) * 1.15); });
});
describe('with crab pots', () => {
  it('pots help somebody with a boat, but they don\'t make fishing pointless: the tinny is not here before day 14, or the biggest motor before day 35', () => {
    const mid = a => [...a].sort((x, y) => (x || 999) - (y || 999))[a.length >> 1], r = Array.from({ length: 15 }, (_, i) => play({ busy: 0.5, skill: 0.75, pots: true, seed: i + 1 }));
    expect(mid(r.map(q => q.got.tinny))).toBeGreaterThanOrEqual(14); expect(mid(r.map(q => q.got[20]))).toBeGreaterThanOrEqual(35);
  });
});
