// The stingray: where it lies, how it takes you, and the wave along its edges (src/game/ray.js, assets/wildlife/Stingray.glb).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { rayLikes, rayMinds, raySting } from '../../src/game/ray.js';
import { open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

describe('the stingray', () => {
  it('comes up the flats with the tide, and leaves as it drops; some days it stays deep', () => { expect(rayLikes(0.6, 'up', 'flat')).toBe(true); expect(rayLikes(0.6, 'low', 'flat')).toBe(false); expect(rayLikes(0.6, 'up', 'deep')).toBe(false); expect(rayLikes(2.4, 'up', 'deep')).toBe(true); expect(rayLikes(0.6, 'up', 'flat', 32)).toBe(false); expect(rayLikes(0.2, 'high', 'flat')).toBe(false); });
  it('eyes at 5 metres, tail at 4.2 and gone at 1.7, as before; softly, and it slides away first', () => { expect([6, 4.9, 4.1, 2.2, 1.6].map(d => rayMinds(d, 2))).toEqual(['', 'eyes', 'tail', 'tail', 'go']); expect(rayMinds(2.2, 1)).toBe('slide'); expect(rayMinds(1.6, 1)).toBe('go'); });
  it('stings as before: 9, only at a run, right on top of it, and never a swimmer who dives or sits in a boat', () => { expect(raySting(0.7, 3, false)).toBe(9); expect(raySting(0.8, 3, false)).toBe(0); expect(raySting(0.7, 2, false)).toBe(0); expect(raySting(0.7, 3, true)).toBe(0); });
  it('it has a wave on its edge, about 1.4 at a time, going from front to back; bigger when it flees', async () => {
    const g = rig(await open(MODELS.Stingray.file)), at = [1, 2, 3, 4, 5, 6].map(i => g.bone.findIndex(b => b.name === 'Edge' + i + 'L')); expect(at.every(i => i >= 0)).toBe(true); const big = {};
    for (const n of ['Swim', 'Flee']) { const c = g.clips[n], top = []; let most = 0; at.forEach((i, k) => { let best = -9, when = 0; for (let t = 0; t < 1; t += 0.01) { g.pose(c, t * c.secs); const y = new THREE.Vector3(0.3, 0, 0).applyMatrix4(g.bone[i].m).y - new THREE.Vector3().setFromMatrixPosition(g.bone[i].m).y; if (y > best) { best = y; when = t; } } most = Math.max(most, best); top.push(when); });
      let sum = 0; for (let k = 1; k < 6; k++) { const d = ((top[k] - top[k - 1]) % 1 + 1) % 1; expect(d, n + k).toBeGreaterThan(0.15); expect(d, n + k).toBeLessThan(0.42); sum += d; } expect(sum, n).toBeCloseTo(1.4, 1); big[n] = most; } expect(big.Flee).toBeGreaterThan(big.Swim * 1.3);
  });
});
