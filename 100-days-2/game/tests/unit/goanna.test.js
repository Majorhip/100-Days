// The goanna: its day, how it takes you, and how it goes up a tree (src/game/goanna.js, assets/wildlife/Goanna.glb).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { goannaDay, goannaDoes, goannaLong, goannaFear } from '../../src/game/goanna.js';
import { GOANNA_LONG, GOANNA_TREES } from '../../src/data/goanna.js';
import { GAITS } from '../../src/data/gaits.js';
import { open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

describe('the goanna', () => {
  it('sleeps in its tree, lies in the sun, walks for hours, and goes back up; in the rain it stays there', () => {
    expect([3, 8.5, 12, 17.8, 21].map(h => goannaDay(h, 'clear', 'walk'))).toEqual(['tree', 'sun', 'round', 'sun', 'tree']); expect(goannaDay(8, 'clear', 'walk', true)).toBe('tree'); expect(goannaDay(12, 'clear', 'spot')).toBe('sun'); expect(goannaDay(9, 'clear', 'full')).toBe('tree'); for (const w of ['rain', 'storm']) expect(goannaDay(12, w, 'walk')).toBe('tree');
    const hours = s => { let n = 0; for (let h = 0; h < 24; h += 0.1) if (goannaDay(h, 'clear', s) === 'round') n += 0.1; return n; }; expect(hours('walk')).toBeGreaterThan(6); expect(hours('full')).toBeLessThan(1);
  });
  it('has its nose in a hole more than anything else, and does all of it now and then', () => { const n = {}; for (let k = 0; k < 400; k++) { const q = goannaDoes(7, k); n[q] = (n[q] || 0) + 1; const s = goannaLong(7, q, k); expect(s).toBeGreaterThanOrEqual(GOANNA_LONG[q][0]); expect(s).toBeLessThanOrEqual(GOANNA_LONG[q][1]); } expect(Object.keys(n).sort()).toEqual(Object.keys(GOANNA_LONG).sort()); for (const k in n) expect(n.nose).toBeGreaterThanOrEqual(n[k]); expect(n.tall).toBeGreaterThan(30); });
  it('takes no notice at 8 m, puffs up at 4, and is gone at 3', () => { expect([9, 7, 3.9, 2.9].map(goannaFear)).toEqual([0, 1, 2, 3]); });
  it('up a tree, three feet always hold on', () => { const g = GAITS.Goanna.Climb; for (let u = 0; u < 1; u += 0.01) expect(g.order.filter(o => ((u - o) % 1 + 1) % 1 < g.down).length, u.toFixed(2)).toBeGreaterThanOrEqual(3); for (const t in GOANNA_TREES) for (const r of GOANNA_TREES[t]) { expect(r.length).toBe(8); expect(Math.max(...r) / Math.min(...r)).toBeLessThan(2.8); } });
  it('walking, its back bends from side to side; standing up, its head is higher than its body is long', async () => {
    const g = rig(await open(MODELS.Goanna.file)), at = n => new THREE.Vector3().setFromMatrixPosition(g.bone[g.bone.findIndex(b => b.name === n)].m), x = []; for (let k = 0; k < 40; k++) { g.pose(g.clips.Walk, k / 40 * g.clips.Walk.secs); x.push(at('Tail4').x); } expect(Math.max(...x) - Math.min(...x)).toBeGreaterThan(0.12);
    g.pose(g.clips.Tall, 1); expect(at('Head').y).toBeGreaterThan(0.45); expect(at('Tail6').y).toBeLessThan(0.12); g.pose(g.clips.Bask, 1); expect(at('Body').y).toBeLessThan(0.09);
  });
});
