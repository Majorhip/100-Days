// The wallabies: their day, what frightens them (src/game/wallabies.js), and how they hop (assets/wildlife/Wallaby.glb).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { wallabyDay, wallabyLong, wallabyFear } from '../../src/game/wallabies.js';
import { WALLABY_LONG, WALLABY_FAR as FAR } from '../../src/data/wallabies.js';
import { GAITS, gaitSpeed } from '../../src/data/gaits.js';
import { open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

describe('the wallabies', () => {
  it('graze from late afternoon to early morning and on wet days, and lie in the shade when the sun is high', () => {
    const at = (h, w = 'clear', hot = false) => { const n = {}; for (let k = 0; k < 24; k++) for (let i = 0; i < 3; i++) { const q = wallabyDay(9, h, w, i, k, hot); n[q] = (n[q] || 0) + 1; } return n; };
    for (const h of [2, 6, 17, 22]) { const n = at(h); expect(n.graze).toBeGreaterThan(30); expect(n.lie).toBeUndefined(); } for (const h of [10, 12, 15]) { const n = at(h); expect(n.lie).toBeGreaterThan(40); expect(n.graze).toBeUndefined(); expect(at(h, 'rain').graze).toBeGreaterThan(30); expect(at(h, 'clear', true).lick).toBeGreaterThan(10); } expect(at(12, 'storm')).toEqual({ sit: 72 });
    for (let h = 0; h < 24; h += 0.5) for (const w of ['clear', 'rain', 'storm']) for (const hot of [true, false]) for (let i = 0; i < 3; i++) for (let n = 0; n < 8; n++) { const q = wallabyDay(3, h, w, i, n, hot); expect(WALLABY_LONG[q], q).toBeDefined(); const s = wallabyLong(3, q, i, n); expect(s).toBeGreaterThanOrEqual(WALLABY_LONG[q][0]); expect(s).toBeLessThanOrEqual(WALLABY_LONG[q][1]); }
  });
  it('look up at 25 m, tap at 15, are gone at 9; stand still, and they let you be; nervous weeks start sooner', () => {
    expect([26, 24, 16, 14, 10, 8].map(d => wallabyFear(d, 0))).toEqual([0, 1, 1, 2, 2, 3]); expect(wallabyFear(10, FAR.still + 1)).toBe(0); expect(wallabyFear(2, 60)).toBe(3); expect(wallabyFear(30, 0, true)).toBe(1); expect(wallabyFear(11, 0, true)).toBe(3);
  });
  it('a hop: both feet together, off the ground for more than half of it, and it falls as fast as real things do', async () => {
    const g = rig(await open(MODELS.Wallaby.file)), i = g.bone.findIndex(b => b.name === 'Body'), P = new THREE.Vector3();
    for (const n of ['Hop', 'Bound']) { const G = GAITS.Wallaby[n], c = g.clips[n], y = u => { g.pose(c, u * c.secs); return P.setFromMatrixPosition(g.bone[i].m).y; }; expect(G.order).toEqual([0, 0]); expect(G.down).toBeLessThan(0.5); const T = (1 - G.down) * G.secs, mid = G.down + (1 - G.down) / 2, d = 0.25 * T, fall = (2 * y(mid) - y(mid - d / G.secs) - y(mid + d / G.secs)) / (d * d); expect(fall, n).toBeGreaterThan(7.5); expect(fall, n).toBeLessThan(12.5); }
    const v = n => gaitSpeed(GAITS.Wallaby[n]); expect(v('Walk')).toBeLessThan(0.4); expect(v('Hop')).toBeGreaterThan(1.8); expect(v('Bound')).toBeGreaterThan(5); const down = n => GAITS.Wallaby[n].down * GAITS.Wallaby[n].secs; expect(down('Bound')).toBeLessThan(down('Hop'));
  });
  it('slowly, its hands are on the ground while both feet swing', async () => {
    const g = rig(await open(MODELS.Wallaby.file)), c = g.clips.Walk, paw = g.bone.findIndex(b => b.name === 'PawL'), P = new THREE.Vector3(); for (const u of [0.66, 0.75, 0.85, 0.95]) { g.pose(c, u * c.secs); expect(P.setFromMatrixPosition(g.bone[paw].m).y, u).toBeLessThan(0.045); }
  });
});
