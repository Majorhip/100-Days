// The rules of the turtle, the dolphins and the whales, and of getting used to you (src/game/turtle.js, dolphins.js, whale.js, used.js).
import { describe, it, expect } from 'vitest';
import { turtleDay, nextBreath, turtleMinds } from '../../src/game/turtle.js';
import { podBoat, podHere, steady, between } from '../../src/game/dolphins.js';
import { whaleToday, calfToday, whaleAt, whaleRound, LONG, along } from '../../src/game/whale.js';
import { ringOf, calmDay, chased } from '../../src/game/used.js';
import { planned } from '../../src/game/alive.js';
import { LOOKOUT, WHALE } from '../../src/data/whale.js';
import { POD_T } from '../../src/data/dolphins.js';
import { measure, open, rig, MODELS } from '../../tools/wildlife/feet.mjs';
import * as THREE from 'three';

describe('the turtle', () => {
  it('eats early and late, sleeps at midday and at night, and breathes about every 75 seconds', () => { expect([3, 7, 10, 12, 13, 15, 18, 20].map(turtleDay)).toEqual(['sleep', 'eat', 'eat', 'sleep', 'sleep', 'eat', 'eat', 'sleep']); let all = 0; for (let n = 0; n < 200; n++) { const s = nextBreath(12, n); expect(s).toBeGreaterThan(67); expect(s).toBeLessThan(83); all += s; } expect(all / 200).toBeGreaterThan(73); expect(all / 200).toBeLessThan(77); });
  it('swim softly and you may stay beside it; 2 metres, and it turns; race at it, and it is off', () => { expect(turtleMinds(3, 0.8)).toBe(''); expect(turtleMinds(1.9, 0.8)).toBe('turn'); expect(turtleMinds(4, 2.2)).toBe('flee'); expect(turtleMinds(6, 2.2)).toBe(''); expect(turtleMinds(1.9, 0.8, 0.6)).toBe(''); });
  it('one beat takes 4.2 seconds in five parts: down, in, out, up, round the top; its flippers nearly meet under it, and it doesn\'t go backwards or bob', async () => {
    const m = rig(await open(MODELS.Turtle.file)), c = m.clips.Swim, tip = i => new THREE.Vector3().setFromMatrixPosition(m.bone[i].m), L = m.bone.findIndex(b => b.name === 'FlipTipL'); expect(c.secs).toBeCloseTo(4.2, 2); const ys = []; for (let k = 0; k < 84; k++) { m.pose(c, c.secs * k / 84); ys.push(tip(L).y); }
    const low = ys.indexOf(Math.min(...ys)) / 84, high = ys.indexOf(Math.max(...ys)) / 84; expect(low).toBeGreaterThan(0.30); expect(low).toBeLessThan(0.50); expect(high > 0.9 || high < 0.08).toBe(true);
  });
});
describe('the dolphins', () => {
  it('ride with a steady boat; swerve or race for a second or two, and they go', () => { expect(steady(6, 0.1)).toBe(true); expect(steady(6, 0.6)).toBe(false); expect(steady(12, 0)).toBe(false); let f = 0, act = '', t = 0; while (act !== 'leave' && t < 9) { const q = podBoat(6, 0.7, f, 0.1); f = q.fret; act = q.act; t += 0.1; } expect(t).toBeGreaterThan(1.4); expect(t).toBeLessThan(2.2); f = 0; for (let i = 0; i < 100; i++) { const q = podBoat(6, i % 10 < 3 ? 0.5 : 0, f, 0.1); f = q.fret; expect(q.act).toBe('bow'); } expect(podBoat(0.5, 0, 0, 0.1).act).toBe('stay'); });
  it('at sea on their sea days, in the river only at high tide, nowhere in a storm', () => { expect(podHere('bay', 'clear', false, 1)).toBe(true); expect(podHere('bay', 'clear', true, 3)).toBe(false); expect(podHere('river', 'clear', true, 2.2)).toBe(true); expect(podHere('river', 'clear', true, 1.2)).toBe(false); expect(podHere('coast', 'clear', false, 3)).toBe(false); expect(podHere('bay', 'storm', false, 3)).toBe(false); });
  it('a breath every 15 seconds or so', () => { let s = 0; for (let n = 0; n < 300; n++) s += between(POD_T.breath, 5, 'breath1', n); expect(s / 300).toBeGreaterThan(14.5); expect(s / 300).toBeLessThan(16.5); });
  it('its tail sweeps a fifth of its length, as before', async () => { const m = await measure('Dolphin'), s = m.sweeps.find(s => s.clip === 'Swim'); expect(s.part).toBeGreaterThan(0.17); expect(s.part).toBeLessThan(0.24); });
});
describe('the whales', () => {
  it('only on days 1 to 30, five passes or more; a mother and her calf only in the last ten, and they do come then; after day 100 once in a while', () => {
    const on = d => whaleToday(d, planned('whale', 'whale', d).s), l = []; for (let d = 1; d <= 100; d++) if (on(d)) l.push(d); expect(l.length).toBeGreaterThanOrEqual(6); expect(l.length).toBeLessThan(18); expect(Math.max(...l)).toBeLessThanOrEqual(30); expect(l.some(calfToday)).toBe(true); expect(l.filter(calfToday).every(d => d >= 21)).toBe(true); expect(calfToday(20)).toBe(false); expect(calfToday(31)).toBe(false);
    let late = 0; for (let d = 101; d <= 300; d++) if (on(d)) late++; expect(late).toBeGreaterThan(10); expect(late).toBeLessThan(60); expect(whaleToday(5, 'pass', 5)).toBe(false);
  });
  it('they go north first, and south after day 15; past the headland in the middle of the day; and never jump about', () => {
    const a = whaleAt(5, 7), b = whaleAt(5, 17), c = whaleAt(25, 7), d = whaleAt(25, 17); expect(a.z).toBeGreaterThan(b.z + 200); expect(c.z).toBeLessThan(d.z - 200);
    for (const day of [5, 25]) { let best = 1e9, at = 0, was = null; for (let h = 0; h < 24; h += 0.02) { const q = whaleAt(day, h); if (!q) { was = null; continue; } if (was) expect(Math.hypot(q.x - was.x, q.z - was.z)).toBeLessThan(2.3); was = q; const f = Math.hypot(q.x - LOOKOUT[0], q.z - LOOKOUT[1]); if (f < best) { best = f; at = h; } } expect(best).toBeLessThan(215); expect(best).toBeGreaterThan(150); expect(at).toBeGreaterThan(10); expect(at).toBeLessThan(16); expect(whaleAt(day, 5.9)).toBe(null); expect(whaleAt(day, 21.5)).toBe(null); }
    expect(LONG / WHALE.speed / 50).toBeLessThan(15); const q = along(10, false), r = along(LONG - 10, true); expect(q.x).toBeCloseTo(r.x, 3);
  });
  it('a blow first, a deep dive last, and nothing on top of anything else', () => { const len = { Blow: 6, Wave: 7, Breach: 5.6, Dive: 8 }; let jumps = 0, windy = 0; for (let n = 0; n < 200; n++) for (const o of [{}, { near: true }, { deep: true }, { deep: true, windy: true }]) { const l = whaleRound(9, n, o); expect(l[0][1]).toBe('Blow'); expect(l[l.length - 1][1]).toBe('Dive'); for (let i = 1; i < l.length; i++) expect(l[i][0]).toBeGreaterThan(l[i - 1][0] + len[l[i - 1][1]] + 1); const b = l.some(q => q[1] === 'Breach'); if (b) { expect(o.deep).toBe(true); if (o.windy) windy++; else jumps++; } expect(l.some(q => q[1] === 'Wave')).toBe(!!o.near); } expect(windy).toBeGreaterThan(jumps * 1.3); });
});
describe('getting used to you', () => {
  it('a tenth closer for each calm day, never closer than six tenths; only once a day', () => { let q; expect(ringOf(q, 1)).toBe(1); for (let d = 1; d <= 9; d++) { q = calmDay(q, d); expect(calmDay(q, d)).toEqual(q); expect(ringOf(q, d)).toBeCloseTo(Math.max(0.6, 1 - d * 0.1), 5); } });
  it('chase it, and it takes three calm days to forgive you', () => { let q = { n: 4, d: 9, s: 0 }; q = chased(q, 10); expect(ringOf(q, 10)).toBe(1); for (const d of [11, 12]) { q = calmDay(q, d); expect(ringOf(q, d)).toBe(1); } q = calmDay(q, 13); expect(ringOf(q, 13)).toBeCloseTo(0.6, 5); });
  it('stay away for a week and it slowly forgets', () => { const q = { n: 4, d: 10, s: 0 }; expect(ringOf(q, 17)).toBeCloseTo(0.6, 5); expect(ringOf(q, 19)).toBeCloseTo(0.8, 5); expect(ringOf(q, 40)).toBe(1); });
});
