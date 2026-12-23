// The sea eagles' rules and their year (src/game/eagles.js, src/data/eagles.js), and how their wings move (assets/wildlife/SeaEagle.glb).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { eagleStage, eagleTree, eagleDoes, eagleGets, eagleLong, sitter } from '../../src/game/eagles.js';
import { open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

const at = (o = {}) => ({ day: 10, hour: 10, spell: 'river', weather: 'clear', wind: 0.4, muddy: false, ...o });
describe('the sea eagles', () => {
  it('sticks, eggs, a chick, and from day 61 a young one that flies', () => { expect([1, 20, 21, 35, 36, 60, 61, 100].map(eagleStage)).toEqual(['sticks', 'sticks', 'eggs', 'eggs', 'chick', 'chick', 'young', 'young']); });
  it('somebody is always with the eggs and the chick, and they take turns', () => { for (let d = 21; d <= 60; d++) { expect(['a', 'b']).toContain(sitter(d)); expect(sitter(d)).not.toBe(sitter(d + 1)); expect(eagleTree(sitter(d), at({ day: d }))).toBe('home'); } expect(sitter(20)).toBe(''); expect(sitter(61)).toBe(''); });
  it('they hunt the river from the dead tree there; not when it is brown; and everybody sleeps at home', () => { expect(eagleTree('a', at())).toBe('river'); expect(eagleTree('a', at({ muddy: true }))).toBe('home'); expect(eagleTree('a', at({ spell: 'bay' }))).toBe('home'); expect(eagleTree('a', at({ hour: 22 }))).toBe('home'); expect(eagleDoes('a', 3, at({ hour: 22 }))).toBe('sleep'); });
  it('they call at dawn, sit still in the rain, and bring sticks in the nest weeks', () => { const all = o => new Set(Array.from({ length: 40 }, (_, n) => eagleDoes('a', n, at(o)))); expect(all({ hour: 6 })).toEqual(new Set(['call', 'rest'])); expect(all({ weather: 'rain' })).toEqual(new Set(['rest', 'ruffle'])); expect(all({ spell: 'nest' }).has('stick')).toBe(true); expect(all({}).has('stick')).toBe(false); expect(all({}).has('hunt')).toBe(true); });
  it('about 45 tries out of 100 get a fish; the young one\'s, 15', () => { const n = who => { let k = 0; for (let d = 1; d <= 100; d++) for (let i = 0; i < 20; i++) if (eagleGets(who, d, i)) k++; return k / 2000; }; expect(n('a')).toBeGreaterThan(0.41); expect(n('a')).toBeLessThan(0.49); expect(n('y')).toBeGreaterThan(0.12); expect(n('y')).toBeLessThan(0.18); expect(eagleLong('a', 'rest', 3, 4)).toBeGreaterThanOrEqual(25); });
  it('it glides with its wings in a stiff V, about 15 degrees; and beats deep', async () => {
    const g = rig(await open(MODELS.SeaEagle.file)), i = n => g.bone.findIndex(b => b.name === n), pos = n => new THREE.Vector3().setFromMatrixPosition(g.bone[i(n)].m), up = () => { const a = pos('WingL'), b = pos('TipL'); return Math.atan2(b.y - a.y, Math.abs(b.x - a.x)) * 57.3; };
    const c = g.clips.Glide; for (let t = 0; t < 1; t += 0.05) { g.pose(c, t * c.secs); expect(up()).toBeGreaterThan(11); expect(up()).toBeLessThan(21); } const f = g.clips.Fly; let lo = 99, hi = -99; for (let t = 0; t < 1; t += 0.02) { g.pose(f, t * f.secs); lo = Math.min(lo, up()); hi = Math.max(hi, up()); } expect(hi).toBeGreaterThan(35); expect(lo).toBeLessThan(-15);
  });
});
