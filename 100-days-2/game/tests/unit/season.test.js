// The season and the weather that goes with it (src/game/season.js, src/game/time.js): 100 days, over and over.
import { describe, it, expect, vi } from 'vitest';
const h = vi.hoisted(() => ({ G: null }));
vi.mock('../../src/state.js', () => ({ get G() { return h.G; } }));
vi.mock('../../src/save.js', () => ({}));                // load-order imports: not needed in Node
vi.mock('../../src/gfx/update.js', () => ({}));
const { stageOf, seasonAt, fishSeason, seasonNews } = await import('../../src/game/season.js');
const { advanceClock } = await import('../../src/game/time.js');
const { biting, activity, fishLength, FISH_KINDS, waterAt, keenAt, onlyLooks, bestTimes } = await import('../../src/game/fishing.js');
const { FISH } = await import('../../src/data/fish.js');
const { tideTable, tideRange, nextBigTide, tideAt, tidePart, nextTurn } = await import('../../src/game/tide.js');

const dice = seed => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const DAYS = Array.from({ length: 100 }, (_, i) => i + 1);

/** how keenly it bites there and then, on the lure it likes best */
const now = (id, spot, day, hour, part = 'down', wet = 99) => Object.fromEntries(biting({ spot, hour, part, tide: 0.3, line: 'light', lure: Object.keys(FISH[id].lures).reduce((a, b) => FISH[id].lures[b] > FISH[id].lures[a] ? b : a), season: fishSeason(day, wet) }))[id];

describe('what each fish does, from what I read (BUILD-NOTES.md)', () => {
  it('water: about 21 to 24 degrees in the dry and 28 to 31 in the wet, warmest at three; the creek is cooler, the sea changes least', () => {
    const all = (d, s) => Array.from({ length: 24 }, (_, h) => waterAt(seasonAt(d).water, s, h)), r = all(5, 'river'), w = all(85, 'river');
    expect(Math.min(...r)).toBeGreaterThan(20.5); expect(Math.max(...r)).toBeLessThan(24.5); expect(Math.min(...w)).toBeGreaterThan(27.5); expect(Math.max(...w)).toBeLessThan(31.5); expect(r.indexOf(Math.max(...r))).toBe(15);
    expect(all(5, 'creek')[15]).toBeLessThan(r[15] - 1); const swing = a => Math.max(...a) - Math.min(...a); expect(swing(all(5, 'deep'))).toBeLessThan(swing(r) / 3); expect(swing(all(5, 'mangrove'))).toBeGreaterThan(swing(r));
  });
  it('barra: hardly eat at 20 degrees, flat out at 28; asleep on a cool morning, best late in the afternoon; five times busier in the wet', () => {
    expect(keenAt('barra', 20)).toBeLessThan(0.1); expect(keenAt('barra', 28)).toBe(1);
    expect(now('barra', 'river', 5, 16)).toBeGreaterThan(now('barra', 'river', 5, 9) * 1.8); expect(now('barra', 'river', 5, 18)).toBeGreaterThan(now('barra', 'river', 5, 6) * 1.8); expect(now('barra', 'river', 80, 6)).toBeGreaterThan(now('barra', 'river', 80, 12));
    for (const h of [6, 12, 18, 22]) expect(now('barra', 'river', 80, h) / now('barra', 'river', 5, h), h).toBeGreaterThan(5);
    expect(onlyLooks(keenAt('barra', 23))).toBeGreaterThan(0.25); expect(onlyLooks(1)).toBe(0);
  });
  it('coral trout eat more as it warms up, and less over 30 degrees; perch can\'t see in a muddy creek', () => {
    expect(keenAt('coraltrout', 27)).toBeGreaterThan(keenAt('coraltrout', 23)); expect(keenAt('coraltrout', 32)).toBeLessThan(keenAt('coraltrout', 29) * 0.6); expect(now('jungleperch', 'creek', 40, 10, 'up', 1)).toBeLessThan(now('jungleperch', 'creek', 40, 10) * 0.5);
  });
  it('the four parts of the tide: high and low last about four hours round each turn', () => {
    const n = { high: 0, low: 0, up: 0, down: 0 }; for (let h = 0; h < 24 * 14; h += 0.25) { const d = 3 + Math.floor(h / 24), p = tidePart(d, h % 24), t = nextTurn(d, h % 24); n[p]++; if (t.in < 1.5) expect(p).toBe(t.high ? 'high' : 'low'); if (t.in > 2.3 && t.in < 3.8) expect(p).toBe(t.high ? 'up' : 'down'); }
    for (const p in n) { expect(n[p] / (24 * 14 * 4), p).toBeGreaterThan(0.12); expect(n[p] / (24 * 14 * 4), p).toBeLessThan(0.4); }
  });
  it('tides: flathead and barra near low water, whiting and queenfish on the rise, jacks move out of the mangroves as they drain; the creek doesn\'t care', () => {
    const best = (id, s) => ['up', 'high', 'down', 'low'].reduce((a, b) => now(id, s, 40, 10, b) > now(id, s, 40, 10, a) ? b : a);
    expect([best('flathead', 'beach'), best('barra', 'river'), best('whiting', 'beach'), best('queenfish', 'headland'), best('queenfish', 'river'), best('jack', 'mangrove'), best('jack', 'river')]).toEqual(['low', 'low', 'up', 'up', 'high', 'high', 'low']);
    expect(now('sooty', 'creek', 40, 10, 'low')).toBe(now('sooty', 'creek', 40, 10, 'up')); const a = tide => activity({ spot: 'falls', hour: 10, tide, line: 'light', lure: 'spinner' }); expect(a(0)).toBe(a(0.5));
  });
  it('the fish book says when: from the same numbers', () => { expect(bestTimes('barra')).toBe('sunset, low tide'); expect(bestTimes('whiting')).toBe('sunrise, rising tide'); expect(bestTimes('eel')).toBe('after dark'); for (const id of FISH_KINDS) expect(bestTimes(id)).toMatch(/^[a-z ,]+$/); });
});

describe('the season', () => {
  it('has four stages, and news on the morning each one starts', () => {
    expect([1, 30, 31, 60, 61, 90, 91, 100, 140].map(stageOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 3]);
    expect(DAYS.filter(seasonNews)).toEqual([31, 61, 91]);
  });
  it('changes a little every day, never with a jump', () => {
    for (const d of DAYS.slice(1)) { const a = seasonAt(d - 1), b = seasonAt(d); for (const k of ['day', 'night']) expect(Math.abs(a[k] - b[k]), k + d).toBeLessThan(0.3); for (const k of ['cloud', 'rain', 'storm', 'dry']) expect(Math.abs(a[k] - b[k]), k + d).toBeLessThan(0.035); a.barra.forEach((v, i) => expect(Math.abs(v - b.barra[i]) / v, 'barra' + d).toBeLessThan(0.025)); }
  });
  it('barra bite more and grow bigger, all the way through', () => {
    const at = d => fishSeason(d).barra; for (const d of DAYS.slice(1)) for (const k of ['bite', 'size', 'top']) expect(at(d)[k]).toBeGreaterThanOrEqual(at(d - 1)[k]);
    expect(at(1).bite).toBeCloseTo(0.55, 6); expect(at(100).bite).toBe(2);
    const usual = d => { const r = dice(4), all = Array.from({ length: 600 }, () => fishLength('barra', r, at(d))).sort((a, b) => a - b); return [all[300], all[599]]; }, early = usual(10), late = usual(98);
    expect(early[1]).toBeLessThanOrEqual(78); expect(late[0]).toBeGreaterThan(early[0] * 1.3); expect(late[1]).toBeGreaterThan(110); expect(early[0]).toBeLessThan(FISH.barra.legal.min + 8);
  });
  it('a storm wakes the barra up for two days', () => { expect(fishSeason(20, 1).barra.bite).toBeCloseTo(fishSeason(20).barra.bite * 1.35, 9); expect(fishSeason(20, 2.5).barra.bite).toBe(fishSeason(20).barra.bite); });
  it('flathead, perch, mackerel, queenfish and trevally like it mild; jacks like it hot; nothing ever stops', () => {
    for (const id of ['flathead', 'jungleperch', 'mackerel', 'queenfish', 'gt']) expect(fishSeason(5)[id].bite).toBeGreaterThan(fishSeason(95)[id].bite); expect(now('jack', 'mangrove', 45, 18)).toBeGreaterThan(now('jack', 'mangrove', 5, 18) * 1.15);
    for (const d of DAYS) for (const id in fishSeason(d)) { if (FISH[id].pot) continue; expect(fishSeason(d)[id].bite).toBeGreaterThan(0.5); for (let h = 0; h < 24; h++) expect(now(id, Object.keys(FISH[id].spots)[0], d, h), id + d + ' ' + h).toBeGreaterThan(0); }
    expect(FISH_KINDS).toEqual(expect.arrayContaining(Object.keys(fishSeason(1)))); expect(typeof biting).toBe('function');
  });
});

describe('100 days of weather', () => {
  const wet = [0, 0, 0, 0], storms = [0, 0, 0, 0], days = [30, 30, 30, 10], GAMES = 60; let afternoon = 0, all = 0, longest = 0;
  const r = dice(77), spy = vi.spyOn(Math, 'random').mockImplementation(r);
  for (let n = 0; n < GAMES; n++) {
    h.G = { day: 1, hour: 6, weather: 'clear', weatherHrs: 8 }; let run = 0;
    while (h.G.day <= 100) {
      advanceClock(0.25, false, { newDay() { }, weather(w) { if (w === 'storm') { storms[stageOf(h.G.day)]++; all++; if (h.G.hour >= 12 && h.G.hour < 21) afternoon++; } } });
      if (h.G.weather === 'rain' || h.G.weather === 'storm') { if (h.G.day <= 100) wet[stageOf(h.G.day)] += 0.25; run += 0.25; longest = Math.max(longest, run); } else run = 0;
    }
  }
  spy.mockRestore();
  const share = wet.map((w, i) => w / (days[i] * 24 * GAMES)), perWeek = storms.map((s, i) => s / (days[i] * GAMES) * 7);
  it('the dry is dry, the wet is wet, and there is always sun in between', () => {
    expect(share[0]).toBeLessThan(0.06); expect(share[2]).toBeGreaterThan(share[1]); expect(share[2]).toBeGreaterThan(0.15); expect(share[3]).toBeLessThan(0.4); expect(longest).toBeLessThanOrEqual(6);
  });
  it('storms: hardly any in the dry, a few a week in the hot months, mostly in the afternoon', () => {
    expect(perWeek[0]).toBeLessThan(1); expect(perWeek[1]).toBeGreaterThan(1.5); expect(perWeek[1]).toBeLessThan(7); expect(afternoon / all).toBeGreaterThan(0.6);
  });
});

describe('the tide page', () => {
  it('lists every high and low of a day, at the right time', () => {
    for (const d of DAYS) { const t = tideTable(d); expect(t.length, 'day ' + d).toBeGreaterThanOrEqual(3); expect(t.length).toBeLessThanOrEqual(4); t.forEach((q, i) => { if (i) { expect(q.high).toBe(!t[i - 1].high); expect(q.hour).toBeGreaterThan(t[i - 1].hour); } expect(q.hour).toBeLessThan(24); expect(q.y).toBeCloseTo(tideAt(d, q.hour), 2); }); }
  });
  it('there is a very big tide to look forward to about every two weeks', () => {
    const big = DAYS.filter(d => tideRange(d) >= 2.45); expect(big.length).toBeGreaterThan(5); expect(big.length).toBeLessThan(35);
    for (const d of DAYS) { const n = nextBigTide(d); expect(n, 'day ' + d).not.toBe(null); expect(n - d).toBeLessThan(17); }
  });
});
