// The rules of the sharks, the box jellyfish and what reef fish do (src/game/sharks.js, dive.js, habits.js), and how the shark and the jellyfish move.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { whitetipDay, blacktipHere, whitetipMinds, blacktipMinds } from '../../src/game/sharks.js';
import { jellyLine, jellyRests, nextStinger, whoSwims } from '../../src/game/dive.js';
import { nextHabit, howLong, sweeps, often, howMany, gathers, shadowOn, isNight } from '../../src/game/habits.js';
import { STING, SWIMMERS } from '../../src/data/reef.js';
import { HABITS, NIGHT, SWEEP } from '../../src/data/habits.js';
import { measure, open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

describe('the sharks', () => {
  it('the whitetip sleeps by day and is up from dusk; nearer than 3 metres it minds you', () => { expect([3, 6, 8, 12, 17, 17.5, 22].map(whitetipDay)).toEqual(['cruise', 'cruise', 'sleep', 'sleep', 'sleep', 'cruise', 'cruise']); expect([whitetipMinds(3.1), whitetipMinds(2.9)]).toEqual([false, true]); });
  it('the blacktip only comes with the tide, by day', () => { expect([blacktipHere(10, 'up'), blacktipHere(10, 'down'), blacktipHere(10, 'low'), blacktipHere(22, 'up')]).toEqual([true, false, false, false]); expect([blacktipMinds(6.1), blacktipMinds(5.9)]).toEqual([false, true]); });
  it('it swims in a wave from head to tail, wider when it hurries; every movement ends where it began', async () => {
    const m = await measure('Shark'), part = n => m.sweeps.find(s => s.clip === n && s.joint !== 'Head').part; expect(part('Swim')).toBeGreaterThan(0.13); expect(part('Swim')).toBeLessThan(0.21); expect(part('Fast')).toBeGreaterThan(part('Swim') * 1.2);
    const g = rig(await open(MODELS.Shark.file)); expect(Object.keys(g.clips).sort()).toEqual(['Fast', 'Glide', 'Idle', 'Rest', 'Swim', 'Thrash', 'TurnL', 'TurnR']); const at = () => g.bone.map(b => new THREE.Vector3().setFromMatrixPosition(b.m)); for (const n in g.clips) { const c = g.clips[n]; g.pose(c, 0); const a = at(); g.pose(c, c.secs); at().forEach((p, i) => expect(p.distanceTo(a[i]) * m.scale, n).toBeLessThan(0.01)); }
  });
});
describe('the box jellyfish', () => {
  it('comes along the beach from behind you, past the place where you are', () => { for (let k = 0; k <= 10; k++) for (const [beach, view] of [[0, 0], [0, 3], [1.5, -2], [3, 0.4]]) { const l = jellyLine(beach, view, k / 10); expect(l.back).toBe(STING.from); expect(Math.abs(l.side)).toBeLessThanOrEqual(STING.past); expect(Math.cos(l.yaw - view)).toBeGreaterThanOrEqual(0); expect(Math.abs(Math.sin(l.yaw - beach))).toBeLessThan(1e-9); } });
  it('rests at night; what a sting does, and when the season starts, are as before', () => { expect([2, 6, 12, 19, 20].map(jellyRests)).toEqual([true, false, false, false, true]); expect(STING).toMatchObject({ day: 60, warn: 58, every: [35, 80], drift: 0.45, touch: 1.05, see: 5, pain: 3, secs: 15, vinegar: 6 }); expect(nextStinger(59, 'beach', 'normal', 0.5)).toBe(Infinity); expect(nextStinger(60, 'beach', 'normal', 0)).toBe(35); });
  it('its edge squeezes before its top', async () => { const g = rig(await open(MODELS.BoxJelly.file)), c = g.clips.Swim, k = n => g.bone.findIndex(b => b.name === n), rim = k('Rim'), bell = k('Bell'), wide = i => new THREE.Vector3().setFromMatrixScale(g.bone[i].m).x, R = [], B = []; for (let i = 0; i < 48; i++) { g.pose(c, c.secs * i / 48); B.push(wide(bell)); R.push(wide(rim) / wide(bell)); } const low = l => l.indexOf(Math.min(...l)) / 48; expect(low(R)).toBeLessThan(low(B)); expect(Math.min(...R)).toBeLessThan(Math.max(...R) * 0.9); });
});
describe('what the reef fish do', () => {
  const all = { ledge: true, coral: true, sand: true, station: true };
  it('each kind only does what it likes, and only where it can', () => { for (const k in SWIMMERS) for (let r = 0; r < 1; r += 0.01) { expect(Object.keys(HABITS[k])).toContain(nextHabit(k, 12, all, r)); expect(['go', 'gang']).toContain(nextHabit(k, 12, {}, r)); } });
  it('parrotfish sleep at night, and nobody is cleaned then', () => { for (let r = 0; r < 1; r += 0.05) { expect(nextHabit('parrot', 21, all, r)).toBe('sleep'); expect(nextHabit('wrasse', 21, all, r)).not.toBe('clean'); } expect([5, 7, 18, 19].map(isNight)).toEqual([true, false, false, true]); expect(NIGHT.gone).toEqual(['tuskfish', 'surgeon']); });
  it('trevally sweep at dawn and dusk in a week when they are here; over the weeks you meet about as many as before', () => {
    expect([sweeps(6, 'here'), sweeps(12, 'here'), sweeps(17.5, 'here'), sweeps(6, 'away')]).toEqual([true, false, true, false]); expect(SWEEP.beside).toBeGreaterThan(SWIMMERS.gt.ask);
    const share = f => { let n = 0; for (let i = 0; i < 4000; i++) if (whoSwims((i + 0.5) / 4000, () => true, f) === 'gt') n++; return n / 4000; }, was = share(() => 1), here = share(k => often(k, 'here')), away = share(k => often(k, 'away')); expect((here * 2 + away * 3) / 5).toBeCloseTo(was, 2);
  });
  it('fewer fish after a storm; trout come together at the biggest tides between days 31 and 60', () => { expect([howMany(15, false), howMany(15, true), howMany(9, true)]).toEqual([15, 10, 6]); const l = []; for (let d = 1; d <= 100; d++) if (gathers(d)) l.push(d); expect(l.length).toBeGreaterThan(5); expect(l.length).toBeLessThan(12); expect(Math.min(...l)).toBeGreaterThanOrEqual(31); expect(Math.max(...l)).toBeLessThanOrEqual(60); });
  it('the clam feels your shadow only when you are over it', () => { expect([shadowOn(0.5, 1.5, 1), shadowOn(3, 1.5, 1), shadowOn(0.5, -0.5, 1)]).toEqual([true, false, false]); expect(howLong('shut', 0)).toBeLessThan(howLong('shut', 1)); });
});
