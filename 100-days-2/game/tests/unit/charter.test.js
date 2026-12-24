// Visitors who pay you to take them fishing (src/game/charter.js, src/data/charter.js).
import { describe, it, expect } from 'vitest';
import { SEATS, PAY, WISH, TRIP, VISITORS, WORDS } from '../../src/data/charter.js';
import { seatsIn, visitorsOn, whoComes, wishOf, pays, nearer, howLong, extraFor, takes } from '../../src/game/charter.js';
import { FISH, SPOTS } from '../../src/data/fish.js';
import { WORTH } from '../../src/data/shop.js';
import { dayName } from '../../src/game/money.js';
import { fishSeason } from '../../src/game/season.js';
import { tideSpeed, tidePart } from '../../src/game/tide.js';
import { dice } from './money-player.js';

const days = Array.from({ length: 100 }, (_, i) => i + 1).filter(d => visitorsOn(d));
const water = (day, hour, spot, lure) => ({ spot, hour, tide: tideSpeed(day, hour), part: tidePart(day, hour), lure, line: 'medium', season: fishSeason(day) });
/** one visitor's day: [fish, got the one they wished for] */
function outing(day, spot, lure, wish, rand) {
  let at = 0, need = howLong(rand), fish = 0, got = 0; for (let t = 0; t < TRIP.hours * 50; t += 4) { const s = water(day, 8.5 + t / 50, spot, lure); if ((at += nearer(s, 4)) < need) continue; at = 0; need = howLong(rand); const id = takes(s, got ? null : wish, rand); if (id && FISH[id].cm) { fish++; if (id === wish) got = 1; } } return [fish, got];
}
const mean = l => l.reduce((n, q) => n + q, 0) / l.length;

describe('when they come and who', () => {
  it('nobody before the skipper\'s ticket, about two or three days a week, never on a Sunday or two days running', () => {
    expect(days[0]).toBeGreaterThanOrEqual(TRIP.from); const weeks = (100 - TRIP.from) / 7; expect(days.length / weeks).toBeGreaterThan(1.5); expect(days.length / weeks).toBeLessThan(3);
    for (const d of days) { expect(dayName(d)).not.toBe('Sunday'); expect(visitorsOn(d + 1)).toBe(false); }
  });
  it('one in the tinny, more in a bigger boat, none in a kayak; all different, and the same ones all day', () => {
    expect([seatsIn('kayak'), SEATS.tinny, SEATS.console, SEATS.reefer]).toEqual([0, 1, 3, 5]); for (const d of days) { const w = whoComes(d, 5); expect(new Set(w).size).toBe(5); expect(whoComes(d, 5)).toEqual(w); expect(whoComes(d, 1)[0]).toBe(w[0]); }
  });
  it('some ask for a fish, and it is one their boat can get to and Jo knows the price of', () => {
    const all = days.flatMap(d => [0, 1, 2, 3, 4].map(i => wishOf(d, i, 'reefer'))), asked = all.filter(Boolean).length / all.length; expect(asked).toBeGreaterThan(0.4); expect(asked).toBeLessThan(0.8);
    for (const k in WISH) for (const id of WISH[k]) { expect(FISH[id], id).toBeTruthy(); expect(extraFor(id)).toBe(WORTH[id]); expect(Object.keys(FISH[id].spots).some(s => SPOTS[s])).toBe(true); if (k === 'tinny') expect(Object.keys(FISH[id].spots).some(s => s !== 'outer')).toBe(true); }
  });
});
describe('what they pay', () => {
  it('no fish, no pay; more fish, more pay; and the fish they asked for on top', () => {
    expect([0, 1, 2, 3, 5, 6, 20].map(n => pays(n))).toEqual([0, 60, 60, 120, 120, 180, 180]); expect(pays(0, 'mahi')).toBe(0); expect(pays(3, 'mahi')).toBe(120 + WORTH.mahi); expect(PAY.length).toBe(3);
  });
  it('a good place and lure: usually 3 to 5 fish. The wrong lure: usually none', () => {
    const r = dice(5), good = days.flatMap(d => [outing(d, 'mangrove', 'plastic', null, r)[0], outing(d, 'reef', 'plastic', null, r)[0]]), bad = days.map(d => outing(d, 'reef', 'skirt', null, r)[0]);
    expect(mean(good)).toBeGreaterThan(3); expect(mean(good)).toBeLessThan(5.5); expect(bad.filter(n => n === 0).length / bad.length).toBeGreaterThan(0.6);
  });
  it('the fish they asked for comes much more often in the right place', () => {
    const r = dice(9), tries = (spot, id) => mean(days.flatMap(d => [1, 2, 3].map(() => outing(d, spot, 'plastic', id, r)[1]))); expect(tries('reef', 'coraltrout')).toBeGreaterThan(0.6); expect(tries('river', 'coraltrout')).toBe(0);
  });
});
describe('the words', () => {
  it('short enough for a slow reader, and nobody is he or she', () => {
    expect(new Set(VISITORS.map(v => v.id)).size).toBe(8); for (const v of VISITORS) for (const l of [v.hi, v.none, v.some]) { expect(l.length, l).toBeLessThanOrEqual(95); for (const s of l.split(/[.!?]+/)) expect(s.trim().split(/\s+/).length, l).toBeLessThanOrEqual(13); }
    for (const k in WORDS) { expect(WORDS[k].length, k).toBeLessThanOrEqual(125); expect(WORDS[k]).not.toMatch(/\b(he|she|his|her)\b(?! boat)/i); }
  });
});
