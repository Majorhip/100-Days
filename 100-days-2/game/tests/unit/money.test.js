// Money (step 5): prices, orders, the esky, Ray's checks and the shed, then 100 days of made-up players.
import { describe, it, expect } from 'vitest';
import { WORTH, GOODS, SHELVES, HULLS, MOTORS, ESKIES, BUYERS, BOARD, HELLO, TICKET_DAY } from '../../src/data/shop.js';
import { QUIZ, ASK, PASS } from '../../src/data/ticket.js';
import { FISH } from '../../src/data/fish.js';
import { LURES, LINES } from '../../src/data/lures.js';
import { BOATS, MOTOR_SIZES, fuelUsed } from '../../src/data/boats.js';
import { PLACES, TOWN, CHAT } from '../../src/data/town.js';
import { dayName, shopOpen, boardPrice, worth, sale, newDayGlut, orderOn, fillOrder, motorDeal, ticketDue } from '../../src/game/money.js';
import { fits, ageEsky, freshness, eskyKg, pieces } from '../../src/game/esky.js';
import { checkDue, look, trustAfter } from '../../src/game/ranger.js';
import { play } from './money-player.js';

const fish = (id, cm, age = 0) => ({ id, cm, age });
describe('the co-op', () => {
  it('day 1 is a Friday, day 7 a Thursday, and it is shut on Sundays and at night', () => {
    expect([1, 2, 3, 7, 14].map(dayName)).toEqual(['Friday', 'Saturday', 'Sunday', 'Thursday', 'Thursday']);
    expect(shopOpen(1, 7).open).toBe(true); expect(shopOpen(1, 5.9)).toMatchObject({ open: false, next: 1 }); expect(shopOpen(1, 18)).toMatchObject({ open: false, next: 2 }); expect(shopOpen(3, 10)).toMatchObject({ open: false, next: 4 }); expect(shopOpen(2, 20).next).toBe(4);
  });
  it('every fish has a price, a price moves by a fifth at most, and it is the same all day', () => {
    expect(Object.keys(WORTH).sort()).toEqual(Object.keys(FISH).filter(k => FISH[k].cm).sort());
    for (const id in WORTH) for (let d = 1; d <= 100; d++) { const p = boardPrice(id, d); expect(p).toBe(boardPrice(id, d)); expect(p / WORTH[id]).toBeGreaterThan(0.79); expect(p / WORTH[id]).toBeLessThan(1.21); }
    const all = Array.from({ length: 100 }, (_, d) => boardPrice('barra', d + 1)); expect(Math.max(...all) / Math.min(...all)).toBeGreaterThan(1.3);
  });
  it('bigger pays more, warm and old pays less, off pays nothing', () => {
    expect(worth(fish('barra', 100), 5)).toBeGreaterThan(worth(fish('barra', 62), 5) * 1.8); expect(worth(fish('barra', 62, 18), 5)).toBeLessThan(worth(fish('barra', 62), 5)); expect(worth(fish('barra', 62, 30), 5)).toBe(0);
  });
  it('the same fish again and again pays less, and recovers in a few days', () => {
    const s = sale(Array.from({ length: 12 }, () => fish('whiting', 27)), 5, {}); expect(s.lines[11].pay).toBeLessThan(s.lines[0].pay * 0.75); let g = s.glut; expect(g.whiting).toBe(12); expect(boardPrice('whiting', 6, g)).toBeLessThan(boardPrice('whiting', 6) * 0.65);
    expect(boardPrice('flathead', 6, g)).toBe(boardPrice('flathead', 6)); for (let i = 0; i < 5; i++) g = newDayGlut(g); expect(g.whiting || 0).toBeLessThan(0.7); for (let i = 0; i < 3; i++) g = newDayGlut(g); expect(g).toEqual({});
  });
  it('she won\'t touch a wrong-size or an off fish, and the rest still sell', () => {
    const s = sale([fish('barra', 50), fish('barra', 125), fish('barra', 70), fish('jack', 40, 40)], 5, {}); expect([s.lines.length, s.bad.length, s.off.length]).toEqual([1, 2, 1]); expect(s.total).toBe(s.lines[0].pay);
  });
  it('orders: only what you can reach, always worth more than selling it, and you can bring it in parts', () => {
    let n = 0; for (let d = 1; d <= 100; d++) { const o = orderOn(d, ['beach', 'river']); if (!o) continue; n++; expect(shopOpen(o.by, 10).open).toBe(true); expect(['beach', 'river'].some(s => FISH[o.id].spots[s] >= 2)).toBe(true); expect(o.pay).toBeGreaterThan(WORTH[o.id] * 1.2 * o.n); expect(BUYERS.some(b => b.who === o.who)).toBe(true); } expect(n).toBe(25);
    const o = { id: 'flathead', n: 2, got: 0, by: 9, pay: 84 }, a = fillOrder(o, [fish('flathead', 50), fish('flathead', 30), fish('whiting', 30)]); expect(a.used).toHaveLength(1); expect(a.paid).toBe(0); expect(a.order.got).toBe(1);
    const b = fillOrder(a.order, [fish('flathead', 60), fish('flathead', 45)]); expect(b.order).toBe(null); expect(b.paid).toBe(84); expect(b.used).toEqual([fish('flathead', 45)]);   // (the smaller one: the big one sells better)
  });
});
describe('the shelves', () => {
  it('everything sold is real, and everything that can run out is sold', () => {
    for (const id of Object.values(SHELVES).flat()) { const g = GOODS[id]; expect(g, id).toBeTruthy(); if (g.lure) expect(LURES[g.lure]).toBeTruthy(); if (g.line) expect(LINES[g.line]).toBeTruthy(); if (g.give) expect(['pie', 'juice', 'lime', 'hook', 'swag']).toContain(g.give); if (g.esky) expect(ESKIES[g.esky]).toBeTruthy(); }
    expect(Object.keys(GOODS).sort()).toEqual(Object.values(SHELVES).flat().sort()); for (const l in LURES) expect(Object.values(GOODS).some(g => g.lure === l), l).toBe(true);
  });
  it('motors: half back for the old one, and the ticket for 8 hp and up', () => {
    expect(MOTOR_SIZES.map(h => MOTORS[h].cost)).toEqual([400, 800, 2400, 3400]); expect(HULLS.kayak.cost).toBe(450); expect(HULLS.tinny.cost).toBe(700);
    expect(motorDeal(8, 4, 1)).toEqual({ cost: 600, back: 200, why: null }); expect(motorDeal(8, 4, 0).why).toBe('ticket'); expect(motorDeal(4, 0, 0)).toEqual({ cost: 400, back: 0, why: null }); expect(motorDeal(4, 4, 0).why).toBe('have'); expect(motorDeal(4, 15, 1).why).toBe('less'); expect([ticketDue(TICKET_DAY - 1), ticketDue(TICKET_DAY)]).toEqual([false, true]);
  });
  it('fuel: as the plan says flat out, and hardly any at idle', () => { expect(MOTOR_SIZES.map(h => fuelUsed(h, 1, 1))).toEqual([2, 4, 7, 9]); expect(fuelUsed(15, 0, 1)).toBeLessThan(0.5); expect(BOATS.tinny.tank / fuelUsed(20, 1, 1)).toBeGreaterThan(2.5); });
  it('the ticket quiz: enough questions, four different answers each', () => { expect(QUIZ.length).toBeGreaterThanOrEqual(ASK + 2); expect(PASS).toBeLessThan(ASK); for (const [q, a, w] of QUIZ) { expect(q.length).toBeGreaterThan(10); expect(new Set([a, ...w]).size).toBe(4); } });
});
describe('the esky and Ray', () => {
  it('holds so much, but one fish always fits', () => { expect(fits([], 'small', 25)).toBe(true); expect(fits([fish('barra', 90)], 'small', 5)).toBe(false); expect(fits([fish('barra', 90)], 'big', 5)).toBe(true); expect(eskyKg([fish('barra', 100)])).toBeCloseTo(11, 0); });
  it('ice keeps a morning\'s fish as good as new all day; without it they are off in 30 hours', () => {
    const a = [fish('barra', 60)]; expect(ageEsky(a, 24, 10)).toBe(14); expect(freshness(a[0].age)).toBe(1); const b = [fish('barra', 60)]; expect(ageEsky(b, 0, 12)).toBe(0); expect(freshness(b[0].age)).toBeLessThan(0.9); ageEsky(b, 0, 18); expect(freshness(b[0].age)).toBe(0); expect(pieces(b[0])).toBe(0);
    const c = [fish('barra', 60)]; expect(ageEsky(c, 5, 10)).toBe(0); expect(c[0].age).toBeCloseTo(6, 6);   // the ice ran out half way
  });
  it('Ray comes now and then, never two days running, never on day 1', () => { let last = 0; const days = []; for (let d = 1; d <= 100; d++) if (checkDue(d, last)) { days.push(d); last = d; } expect(days[0]).toBeGreaterThan(1); expect(days.length).toBeGreaterThan(15); expect(days.length).toBeLessThan(40); days.slice(1).forEach((d, i) => expect(d - days[i]).toBeGreaterThan(1)); });
  it('fines: $50, then $100; half on Easy, double on Hard; nothing if every fish is right', () => {
    const bad = [fish('barra', 50), fish('barra', 70)]; expect(look(bad, 0, 'normal')).toMatchObject({ fine: 50, first: true }); expect(look(bad, 0, 'normal').bad).toHaveLength(1); expect(look(bad, 1, 'normal').fine).toBe(100); expect(look(bad, 0, 'easy').fine).toBe(25); expect(look(bad, 3, 'hard').fine).toBe(200); expect(look([fish('barra', 70)], 3, 'hard').fine).toBe(0);
    expect(trustAfter(0, false)).toBe(1); expect(trustAfter(0, true)).toBe(-3); expect(trustAfter(-5, true)).toBe(-5);
  });
});
describe('the town', () => {
  it('nothing overlaps, everything is off the street, and everybody has something to say', () => {
    const b = Object.values(PLACES); for (const p of b) { expect(Math.abs(p.x - (TOWN.street.x0 + TOWN.street.x1) / 2) - p.d / 2).toBeGreaterThan(4); expect(p.x - p.d / 2).toBeGreaterThan(TOWN.x0); expect(p.z + p.w / 2).toBeLessThan(TOWN.z1); for (const q of b) if (q !== p && q.face === p.face) expect(Math.abs(p.z - q.z)).toBeGreaterThan((p.w + q.w) / 2 + 1); }
    for (const id in PLACES) expect((HELLO[id] || CHAT[PLACES[id].who]).length, id).toBeGreaterThan(3); expect(BOARD.length).toBeGreaterThan(9);
  });
});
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
