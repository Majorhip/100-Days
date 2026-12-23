// The Mayor's days (src/game/mayor.js), and the wings of the pelican (assets/wildlife/Pelican.glb).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mayorPlace, mayorPose, bitAt, flockAt } from '../../src/game/mayor.js';
import { SPELLS } from '../../src/data/alive.js';
import { open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

const PLACES = ['post', 'jetty', 'coop', 'bait', 'roof', 'pile', 'water', 'bar', 'sky'], day = (d, spell, w, hot) => Array.from({ length: 240 }, (_, i) => mayorPlace(d, i / 10, spell, w, hot));
describe('the Mayor', () => {
  it('is always in one of his places, and visits them all in a week', () => {
    const seen = new Set(); for (let d = 1; d <= 100; d++) for (const spell in SPELLS.mayor) for (const w of ['clear', 'cloud', 'rain', 'storm']) for (const p of day(d, spell, w, d > 31)) { expect(PLACES).toContain(p); seen.add(p); } expect([...seen].sort()).toEqual([...PLACES].sort());
    for (const p of ['water', 'jetty', 'coop', 'bait', 'pile', 'post']) expect(day(12, 'duty', 'clear')).toContain(p);
  });
  it('a day on duty changes place six to nine times, not every minute, and ends on his post, asleep', () => {
    for (let d = 1; d <= 100; d++) { const l = day(d, 'duty', 'clear', d > 31); let n = 0; l.forEach((p, i) => { if (i && p !== l[i - 1]) n++; }); expect(n).toBeGreaterThanOrEqual(6); expect(n).toBeLessThanOrEqual(9); expect(l[239]).toBe('post'); } expect(mayorPose(21, 'post', 'clear', false)).toBe('Sleep');
  });
  it('rain: he hunches on his post. A storm: he is under the roof', () => { for (const s of ['duty', 'boat', 'sulk']) { expect(mayorPlace(9, 9, s, 'rain')).toBe('post'); expect(mayorPlace(9, 9, s, 'storm')).toBe('roof'); } expect(mayorPose(9, 'post', 'rain')).toBe('Hunched'); });
  it('never does the same small thing twice running', () => { for (let d = 1; d < 40; d++) for (let n = 1; n < 40; n++) expect(bitAt(d, 'mayor', n), d + ' ' + n).not.toBe(bitAt(d, 'mayor', n - 1)); });
  it('there is a crowd on the sandbar when the wet begins, and few after it', () => { for (let d = 1; d <= 100; d++) { const n = flockAt(d); expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(6); if (d >= 62 && d < 72) expect(n).toBeGreaterThanOrEqual(5); if (d >= 72) expect(n).toBeLessThanOrEqual(2); } });
});
describe('its wings', () => {
  it('open and shut a little at a time, never from one moment to the next, and beat down faster than up', async () => {
    const g = rig(await open(MODELS.Pelican.file)), tip = g.bone.findIndex(b => b.name === 'TipL'), at = (c, t) => { g.pose(c, t); return new THREE.Vector3().setFromMatrixPosition(g.bone[tip].m); };
    for (const n of ['Takeoff', 'Land']) { const c = g.clips[n], x = []; for (let t = 0; t <= c.secs; t += 1 / 60) x.push(at(c, t).x); expect(Math.max(...x), n).toBeGreaterThan(0.6); expect(Math.min(...x), n).toBeLessThan(0.2); x.forEach((v, i) => { if (i) expect(Math.abs(v - x[i - 1]), n + ' ' + i).toBeLessThan(0.16); }); }
    const c = g.clips.Fly, y = []; for (let i = 0; i < 100; i++) y.push(at(c, c.secs * i / 100).y); const down = (y.indexOf(Math.min(...y)) - y.indexOf(Math.max(...y)) + 100) % 100; expect(down).toBeLessThan(50); expect(down).toBeGreaterThan(35);
  });
});
