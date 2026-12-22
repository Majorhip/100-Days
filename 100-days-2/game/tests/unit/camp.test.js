// The camp's rules (src/game/camp.js) and what they do to fishing, fights, sleep and the price of fish.
import { describe, it, expect, vi } from 'vitest';
vi.mock('../../src/gfx/update.js', () => ({})); vi.mock('../../src/player/inventory.js', () => ({}));   // load-order imports: not needed in Node
import * as C from '../../src/game/camp.js';
import { STEPS } from '../../src/data/skills.js';
import { BEACH, MUDDY, ISLE, WASH } from '../../src/data/washup.js';
import { castDistance, biting, activity } from '../../src/game/fishing.js';
import { newFight, stepFight, band } from '../../src/game/fight.js';
import { FIGHT } from '../../src/data/fish.js';
import { fishSeason } from '../../src/game/season.js';
import { ageEsky, freshWord, pieces } from '../../src/game/esky.js';
import { worth } from '../../src/game/money.js';
import { BEDS, sleepPlan } from '../../src/game/survival.js';

/** a w by d hut from square 0, 0. put: other things on some edges, by 'x,z' in half squares; holes: squares with no roof */
function hut(w, d, put = {}, holes = []) {
  const walls = {}, roofs = new Set(); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) roofs.add(i + ',' + j);
  for (let i = 0; i < w; i++) { walls[(i * 2 + 1) + ',0'] = 'wall'; walls[(i * 2 + 1) + ',' + d * 2] = 'wall'; } for (let j = 0; j < d; j++) { walls['0,' + (j * 2 + 1)] = 'wall'; walls[w * 2 + ',' + (j * 2 + 1)] = 'wall'; }
  Object.assign(walls, put); holes.forEach(h => roofs.delete(h)); return (cx = 0, cz = 0) => C.hutAt(cx, cz, (x, z) => walls[x + ',' + z] || null, (x, z) => roofs.has(x + ',' + z));
}
describe('a hut', () => {
  it('walls all round and a roof make a hut; one wall or one roof missing does not', () => {
    expect(hut(2, 1)()).toEqual({ roof: true, hut: true, gap: false }); expect(hut(2, 1)(1, 0).hut).toBe(true); expect(hut(2, 1, { '1,0': null })().hut).toBe(false); expect(hut(2, 1, {}, ['1,0'])()).toEqual({ roof: true, hut: false, gap: false }); expect(hut(2, 1)(5, 5)).toEqual({ roof: false, hut: false, gap: false });
  });
  it('a doorway lets mosquitoes in, a screen door and fly screens do not', () => { expect(hut(1, 1, { '1,0': 'door' })()).toEqual({ roof: true, hut: true, gap: true }); expect(hut(1, 1, { '1,0': 'sdoor', '0,1': 'screen' })()).toEqual({ roof: true, hut: true, gap: false }); });
  it('a wall inside makes two rooms; a huge shed is not a bedroom', () => { const two = hut(2, 1, { '2,1': 'wall', '3,0': 'door' }); expect(two(0, 0).gap).toBe(false); expect(two(1, 0).gap).toBe(true); expect(hut(4, 4)().hut).toBe(true); expect(hut(6, 4)().hut).toBe(false); });
});
describe('the night', () => {
  const wild = { dry: 1, kind: 'shelter', hut: false, gap: false, fire: false, hour: 21 };
  it('mosquitoes take a tenth of your rest in the dry and a quarter in the wet, unless you keep them off', () => {
    expect(C.mozzies(wild)).toBeCloseTo(0.1); expect(C.mozzies({ ...wild, dry: 0 })).toBeCloseTo(0.25); for (const o of [{ fire: true }, { kind: 'swag' }, { hut: true }, { hour: 12 }]) expect(C.mozzies({ ...wild, ...o })).toBe(0); expect(C.mozzies({ ...wild, hut: true, gap: true })).toBeCloseTo(0.1);
  });
  it('a hut saves an hour or two, and nothing makes a night so bad that sleeping is no use', () => {
    const full = (k, hut, bites) => sleepPlan(13, 20, k, C.nightRate(hut, bites)).full; expect(sleepPlan(13, 20, 'bed').full).toBeCloseTo(6.4); expect(full('bed', true, 0)).toBeCloseTo(6.4 / 1.2); expect(full('shelter', false, 0.25)).toBeCloseTo(8 / 0.75); expect(full('ground', false, 0.25)).toBeLessThan(14); expect(BEDS.swag.fill).toBeGreaterThan(BEDS.shelter.fill); expect(BEDS.swag.fill).toBeLessThan(BEDS.bed.fill);
  });
});
describe('the smokehouse', () => {
  it('takes six hours, once, and then the fish never goes off and is worth a quarter more', () => {
    const d = { fish: [{ id: 'barra', cm: 65, age: 8 }], left: 6 }; expect(C.smokeStep(d, 5.9)).toBe(false); expect(d.fish[0].smoked).toBeUndefined(); expect(C.smokeStep(d, 0.2)).toBe(true); expect(C.smokeStep(d, 5)).toBe(false);
    const q = d.fish[0], raw = { id: 'barra', cm: 65, age: 8 }; expect(q.smoked).toBe(1); expect(worth(q, 5, {}) / worth(raw, 5, {})).toBeCloseTo(1.25, 1); ageEsky([q, raw], 0, 200); expect(q.age).toBe(8); expect(worth(raw, 5, {})).toBe(0); expect(pieces(q)).toBeGreaterThan(0); expect(freshWord(q)).toMatch(/smoked/); expect(freshWord(raw)).not.toMatch(/smoked/);
  });
  it('not a fish that has gone off, and not twice', () => { expect(C.canSmoke({ age: 4 })).toBe(true); expect(C.canSmoke({ age: 31 })).toBe(false); expect(C.canSmoke({ smoked: 1, age: 0 })).toBe(false); });
});
describe('getting better', () => {
  it('five steps each, the first one early, and it tells you once', () => {
    for (const id in STEPS) { const s = {}, ups = []; for (let i = 0; i < 600; i++) { const n = C.practise(s, id); if (n) ups.push(n); } expect(ups, id).toEqual([1, 2, 3, 4, 5]); expect(C.skillLevel(id, s[id])).toBe(5); } expect(C.skillLevel('cast', undefined)).toBe(0); expect(STEPS.cast[0]).toBeLessThanOrEqual(20);
  });
  it('small steps: 15 % further, five points of green at each end, a fifth better lures at most', () => {
    const top = { cast: 500, line: 250, lure: 22 }; expect(C.castMore({})).toBe(1); expect(C.castMore(top)).toBeCloseTo(1.15); expect(castDistance(1, 'medium', 1.15) / castDistance(1, 'medium')).toBeCloseTo(1.15); expect(C.greener({}, null)).toBe(0); expect(C.greener(top, { id: 'steady', left: 1 })).toBeCloseTo(0.09); expect(C.handmade({})).toBeCloseTo(1.05); expect(C.handmade(top)).toBeCloseTo(1.2);
  });
  it('the green part is wider, never the whole bar, and a fight is won a bit more often', () => {
    for (const k in FIGHT) { const b = band({ wide: 0.09 }, k); expect(b.lo).toBeLessThan(FIGHT[k].lo); expect(b.hi).toBeGreaterThan(FIGHT[k].hi); expect(b.lo).toBeGreaterThanOrEqual(0.1); expect(b.hi).toBeLessThanOrEqual(0.92); } expect(band({ wide: 0 }, 'normal')).toBe(FIGHT.normal);
  });
  it('one meal helps at a time, and it wears off', () => { expect(C.perkStep({ id: 'cool', left: 6 }, 2)).toEqual({ id: 'cool', left: 4 }); expect(C.perkStep({ id: 'cool', left: 1 }, 2)).toBe(null); expect(C.perkStep(null, 2)).toBe(null); });
});
describe('rigs, handmade lures and berley', () => {
  const s = (o = {}) => ({ spot: 'mangrove', hour: 17, tide: 0.8, part: 'down', lure: 'bait', line: 'medium', season: fishSeason(60), ...o }), share = (id, o) => { const p = biting(s(o)), all = p.reduce((n, q) => n + q[1], 0), one = p.find(q => q[0] === id); return one ? one[1] / all : 0; };
  it('the bottom rig finds flathead, the snag rig finds jacks and barra; neither does anything to a lure', () => {
    expect(share('flathead', { spot: 'river', rig: 'bottom' })).toBeGreaterThan(share('flathead', { spot: 'river', rig: 'float' })); for (const id of ['jack', 'barra']) expect(share(id, { rig: 'snag' }), id).toBeGreaterThan(share(id, { rig: 'float' })); expect(biting(s({ lure: 'minnow', rig: 'snag' }))).toEqual(biting(s({ lure: 'minnow' }))); expect(biting(s({ rig: undefined }))).toEqual(biting(s({ rig: 'float' })));
  });
  it('better lures and berley bring more bites, but a cold barra is still a sleepy one', () => { expect(activity(s({ good: 1.35 })) / activity(s())).toBeCloseTo(1.35); const cold = biting(s({ season: fishSeason(1) })), good = biting(s({ season: fishSeason(1), good: 1.6 })); expect(good).toEqual(cold); });
  it('berley: never where people swim or crocodiles live', () => { for (const bad of ['beach', 'river', 'mangrove', 'creek', 'falls']) expect(C.BERLEY.spots).not.toContain(bad); });
  it('the snag rig gives you longer before the fish is in the roots', () => { const go = grip => { const f = newFight('jack', 40, { line: 'medium', cover: 1, grip }); Object.assign(f, { mode: 'dive', modeT: 99 }); let t = 0; while (!f.end && t < 60) { f.slack = f.over = 0; stepFight(f, false, 0, 'normal', 1 / 30, () => 0.5); t += 1 / 30; } expect(f.end).toBe('cover'); return t; }; expect(go(1.3) / go(1)).toBeCloseTo(1.3, 1); });
});
describe('what the tide leaves', () => {
  const places = [...BEACH.map(b => b[1]), ...MUDDY.map(b => b[2]), ...ISLE.map(b => b[2])];
  it('about two places in three have something, and it changes every third day', () => {
    let n = 0, all = 0; for (let day = 1; day <= 100; day++) places.forEach((k, i) => { all++; if (C.washedUp(day, i, undefined)) n++; }); expect(n / all).toBeGreaterThan(0.55); expect(n / all).toBeLessThan(0.75);
    for (let i = 0; i < places.length; i++) for (let day = 1; day < 98; day++) if (C.washedUp(day, i, undefined)) expect(C.washedUp(day, i, C.washTurn(day, i))).toBe(false);
  });
  it('one walk along the beach on day 1 is enough for a first lure or a fly screen', () => {
    const got = {}; BEACH.forEach(([, k], i) => { if (C.washedUp(1, i, undefined)) for (const [id, n] of Object.entries(C.washLoot(k, 1, i))) got[id] = (got[id] || 0) + n; }); expect(got.wire).toBeGreaterThanOrEqual(1); expect(got.shell).toBeGreaterThanOrEqual(2); expect(got.feather).toBeGreaterThanOrEqual(1); expect(got.net).toBeGreaterThanOrEqual(1);
  });
  it('a drum for the tank turns up in the first ten days', () => { let first = 0; for (let day = 1; day <= 30 && !first; day++) places.forEach((k, i) => { if (!first && C.washedUp(day, i, undefined) && C.washLoot(k, day, i).drum) first = day; }); expect(first).toBeGreaterThan(0); expect(first).toBeLessThanOrEqual(10); for (const k in WASH) expect(places).toContain(k); });
});
