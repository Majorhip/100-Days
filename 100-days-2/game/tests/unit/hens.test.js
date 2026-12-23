// Mags' hens: what they do all day and all year (src/game/hens.js), and how the hen holds her head (assets/wildlife/Hen.glb).
import { describe, it, expect, vi } from 'vitest';
vi.mock('../../src/gfx/update.js', () => ({}));   // load-order import: not needed in Node
import * as THREE from 'three';
import { henDay, henLong, eggThere } from '../../src/game/hens.js';
import { HEN_DAY, HEN_AT, YARD } from '../../src/data/hens.js';
import { ITEMS } from '../../src/data/items.js';
import { WORTH } from '../../src/data/shop.js';
import { planned } from '../../src/game/alive.js';
import { GAITS, gaitSpeed } from '../../src/data/gaits.js';
import { open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

describe('the hens', () => {
  it('are on the rail at night, in the dry when it rains, and scratch or peck for most of the day', () => {
    for (let i = 0; i < 3; i++) { expect(henDay(9, 2, 'clear', 'laying', i)).toBe('roost'); expect(henDay(9, 21, 'storm', 'moult', i)).toBe('roost'); expect(henDay(9, 10, 'rain', 'moult', i)).toBe('row'); expect(henDay(9, 12.2, 'clear', 'laying', i)).toBe('dust'); expect(henDay(70, 15, 'clear', 'laying', i, 2, true)).toBe('shade'); }
    let work = 0, all = 0; for (let n = 0; n < 900; n++) { const w = henDay(9, 9.5, 'clear', 'laying', 0, n), t = henLong(9, w, 0, n); all += t; if (w === 'scratch' || w === 'peck') work += t; } expect(work / all).toBeGreaterThan(0.55); expect(work / all).toBeLessThan(0.85);
  });
  it('one sits on her eggs for days, and runs out to eat once a day; the others don\'t', () => { expect(henDay(9, 3, 'rain', 'broody', 2)).toBe('nest'); expect(henDay(9, 15, 'clear', 'broody', 2)).toBe('nest'); expect(henDay(9, 12.2, 'clear', 'broody', 2)).not.toBe('nest'); expect(henDay(9, 15, 'clear', 'broody', 0)).not.toBe('nest'); });
  it('100 days: eggs on many days but never two a day, days without, and no eggs while they lose their feathers', () => {
    let eggs = 0, moult = 0; for (let d = 1; d <= 100; d++) { const s = planned('hens', 'hens', d).s; if (eggThere(d, 9, s, d - 1)) eggs++; expect(eggThere(d, 9, s, d)).toBe(false); expect(eggThere(d, 7, s, 0)).toBe(false); if (s === 'moult') { moult++; expect(d).toBeGreaterThanOrEqual(80); expect(eggThere(d, 12, s, 0)).toBe(false); } }
    expect(eggs).toBeGreaterThan(35); expect(eggs).toBeLessThan(80); expect(moult).toBeGreaterThanOrEqual(5);
  });
  it('an egg is a snack, worth less than a fish, and Jo doesn\'t buy it', () => { expect(ITEMS.friedegg.food.food).toBeLessThan(ITEMS.fish.food.food); expect(ITEMS.egg.food.food).toBeLessThan(ITEMS.friedegg.food.food); expect(WORTH.egg || WORTH.friedegg).toBeUndefined(); });
  it('every place of theirs is in or by the yard', () => { for (const l of Object.values(HEN_AT)) for (const [x, z] of Array.isArray(l[0]) ? l : [l]) { expect(Math.abs(x - YARD.x)).toBeLessThan(6); expect(Math.abs(z - YARD.z)).toBeLessThan(6); } expect(HEN_DAY.bed).toBeGreaterThan(HEN_DAY.up); });
  it('her head waits while she walks on, then darts forward; and her beak gets to the ground', async () => {
    const g = rig(await open(MODELS.Hen.file)), v = gaitSpeed(GAITS.Hen.Walk), i = g.bone.findIndex(b => b.name === 'Head'), P = new THREE.Vector3(), c = g.clips.Walk, z = []; for (let k = 0; k <= 60; k++) { g.pose(c, k / 60 * c.secs); z.push(P.setFromMatrixPosition(g.bone[i].m).z + v * k / 60 * c.secs); }
    let still = 0, most = 0; for (let k = 1; k <= 60; k++) { const s = (z[k] - z[k - 1]) / (c.secs / 60); if (Math.abs(s) < v * 0.15) still++; most = Math.max(most, s); } expect(still / 60).toBeGreaterThan(0.45); expect(most).toBeGreaterThan(v * 2);
    let low = 9; const e = g.clips.Eating; for (let t = 0; t < e.secs; t += 0.03) { g.pose(e, t); low = Math.min(low, new THREE.Vector3(0, 0, 0.055).applyMatrix4(g.bone[i].m).y); } expect(low).toBeLessThan(0.03); expect(low).toBeGreaterThan(-0.02);
  });
});
