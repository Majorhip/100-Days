// The cassowary: its year, its day, and above all what it makes of you (src/game/cassowary.js, assets/wildlife/Cassowary.glb and Chick.glb).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { cassStage, chickSize, cassDay, cassDoes, cassLong, cassNext, kickCost } from '../../src/game/cassowary.js';
import { CASS_LONG, CASS_WAIT, CASS_KICK } from '../../src/data/cassowary.js';
import { open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

const you = o => ({ far: 30, speed: 0, facing: true, out: false, busy: false, ...o });
/** play it: far(t, mode), and what you do; returns the modes it went through, and when it praised you */
function play(secs, far, o = {}) { const s = { mode: 'calm', t: 0, over: 0 }, seen = ['calm']; let well = false; for (let t = 0; t < secs; t += 0.05) { s.t += 0.05; if (s.over > 0) s.over -= 0.05; const n = cassNext(s, you({ far: far(t, s), ...(typeof o === 'function' ? o(t, s) : o) })); if (n) { s.mode = n.mode; s.t = 0; s.over = n.over || 0; well = well || !!n.well; seen.push(n.mode); } } return { seen, well, over: s.over }; }

describe('its hundred days', () => {
  it('two of them, then dad on the eggs, then dad and chicks that grow', () => { expect([1, 5, 20, 21, 60, 61, 100].map(cassStage)).toEqual(['alone', 'pair', 'pair', 'eggs', 'eggs', 'chicks', 'chicks']); expect(chickSize(61)).toBe(1); expect(chickSize(70)).toBe(1); for (const d of [71, 81, 91]) expect(chickSize(d)).toBeGreaterThan(chickSize(d - 1)); expect(chickSize(100)).toBeLessThan(2.5); });
  it('busy early and late, shade at noon, asleep at night, and always on the eggs', () => { expect([3, 8, 12, 17, 22].map(h => cassDay(70, h, 'tree'))).toEqual(['bed', 'tree', 'tree', 'tree', 'bed']); expect(cassDay(70, 12, 'creek')).toBe('drink'); expect(cassDay(70, 12, 'walking')).toBe('walk'); for (const h of [2, 8, 14]) expect(cassDay(40, h, 'tree')).toBe('nest'); const n = (h, w) => { let k = 0; for (let i = 0; i < 300; i++) if (cassDoes(9, h, 'tree', i) === w) k++; return k; }; expect(n(8, 'eat')).toBeGreaterThan(n(12, 'eat') * 2); expect(n(8, 'sit')).toBe(0); for (const w in CASS_LONG) for (let i = 0; i < 40; i++) { const s = cassLong(5, w, i); expect(s).toBeGreaterThanOrEqual(CASS_LONG[w][0]); expect(s).toBeLessThanOrEqual(CASS_LONG[w][1]); } });
});
describe('and you', () => {
  it('far away: nothing. 18 metres: it looks. That is all', () => { expect(play(20, () => 25).seen).toEqual(['calm']); expect(play(20, () => 14).seen).toEqual(['calm', 'look']); });
  it('you come nearer, face it, and walk back: it lets you go, and you did well', () => { const r = play(12, t => t < 2 ? 14 : t < 3 ? 9 : 9 + (t - 3) * 2); expect(r.seen).toEqual(['calm', 'look', 'warn', 'leave', 'calm']); expect(r.well).toBe(true); expect(r.over).toBeGreaterThan(30); });
  it('it always warns first, however fast you come', () => { for (const d of [0.5, 2, 5, 9]) for (const speed of [0, 5, 8.4]) { const r = play(30, () => d, { speed, facing: false }), i = r.seen.indexOf('warn'), c = r.seen.indexOf('charge'); expect(i).toBeGreaterThan(-1); if (c > 0) expect(i).toBeLessThan(c); } expect(CASS_WAIT.warn).toBeGreaterThanOrEqual(2); });
  it('you run: it runs after you, and gives up. No kick, and no medal', () => { const r = play(20, (t, s) => s.mode === 'calm' || s.mode === 'look' ? 9 : s.mode === 'warn' ? 9 : 9 + s.t * 2, (t, s) => ({ speed: s.mode === 'warn' || s.mode === 'charge' ? 8.4 : 0, facing: false })); expect(r.seen).toContain('charge'); expect(r.seen).not.toContain('kick'); expect(r.well).toBe(false); });
  it('it stops in front of you. You step back: it is over', () => { const r = play(20, (t, s) => s.mode === 'charge' ? 2.5 : s.mode === 'stand' ? 2.5 + s.t * 4 : s.mode === 'warn' ? 5 : 8); expect(r.seen).toEqual(['calm', 'look', 'warn', 'charge', 'stand', 'leave', 'calm'].filter((m, i) => i !== 1)); });
  it('you stand quite still: it stops, looks at you, and goes away. No kick', () => { const r = play(30, (t, s) => s.mode === 'stand' ? 2.6 : s.mode === 'charge' ? 2.6 : 5); expect(r.seen.slice(0, 6)).toEqual(['calm', 'warn', 'charge', 'stand', 'leave', 'calm']); });
  it('only if you step even closer does it kick: once, and then it leaves', () => { const r = play(24, () => 1.8), k = r.seen.filter(m => m === 'kick').length; expect(r.seen.slice(0, 7)).toEqual(['calm', 'warn', 'charge', 'stand', 'kick', 'leave', 'calm']); expect(k).toBe(1); });
  it('fishing, in a boat, or in a story: it lets you be', () => { expect(play(20, () => 3, { busy: true }).seen).toEqual(['calm']); const s = { mode: 'charge', t: 1, over: 0 }; expect(cassNext(s, you({ far: 4, busy: true })).mode).toBe('leave'); });
  it('a kick costs 12, on Easy nothing, and it can never be the end of you', () => { expect(kickCost('normal', 100)).toBe(12); expect(kickCost('hard', 100)).toBe(12); expect(kickCost('easy', 100)).toBe(0); for (let hp = 1; hp <= 100; hp++) for (const l in { easy: 1, normal: 1, hard: 1 }) { const n = kickCost(l, hp); expect(n).toBeGreaterThanOrEqual(0); expect(hp - n).toBeGreaterThanOrEqual(Math.min(hp, CASS_KICK.left)); } });
});
describe('how it moves', () => {
  it('its body stays level and its head steady when it walks; its beak gets to the ground; the chick is a quarter of it', async () => {
    const g = rig(await open(MODELS.Cassowary.file)), c = rig(await open(MODELS.Chick.file)), at = (g, n) => new THREE.Vector3().setFromMatrixPosition(g.bone[g.bone.findIndex(b => b.name === n)].m), h = []; for (let k = 0; k < 40; k++) { g.pose(g.clips.Walk, k / 40); h.push(at(g, 'Head').y); } expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.03);
    g.pose(g.clips.Idle, 0); const tall = at(g, 'Head').y; c.pose(c.clips.Idle, 0); expect(at(c, 'Head').y / tall).toBeCloseTo(0.25, 1); let low = 9; for (let k = 0; k < 60; k++) { g.pose(g.clips.Eating, k / 60 * 4.4); low = Math.min(low, at(g, 'Head').y); } expect(low).toBeLessThan(0.24); g.pose(g.clips.Tall, 1); expect(at(g, 'Head').y).toBeGreaterThan(tall + 0.08); g.pose(g.clips.Sit, 1); expect(at(g, 'Body').y).toBeLessThan(0.36);
  });
});
