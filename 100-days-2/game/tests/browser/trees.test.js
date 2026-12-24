// Trees must not flicker: walking along, a tree may change once from its simple shape to its detailed one, but not back and forth, and never
// a whole group at once (src/gfx/cull.js). Before this was fixed, 7 metres in the mangroves made 217 changes, and 28 trees went back and forth.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q;
beforeAll(async () => { q = await player(); await q.begin(); }, 240000);
afterAll(() => q && q.close());

/** walk 7 metres from here, and turn right round, one small step at a time. Counts the trees that change shape while you look at them */
const walk = (S, G, [level, x, z, yaw]) => {
  const { R } = S, cam = R.camera, flips = new Map(); let was = null, all = 0, most = 0, fine = 0; S.setQuality(level); R.cinematic = true; R.panel = 'test'; G.p.x = x; G.p.z = z; cam.rotation.set(-0.05, yaw, 0);
  const shapes = () => { const m = new Map(); R.scene.traverse(o => { if (!o.isInstancedMesh || !o.userData.drawOnly || !o.visible || o.castShadow || o.material.colorWrite === false) return; const near = !!o.material.userData.pre; for (let i = 0; i < o.count; i++) { const a = o.instanceMatrix.array, k = a[i * 16 + 12].toFixed(2) + ',' + a[i * 16 + 14].toFixed(2); if (near) m.set(k, 1); else if (!m.has(k)) m.set(k, 0); } }); return m; };
  for (let i = 0; i < 150; i++) {
    const k = Math.min(i, 90) * 0.08; cam.position.set(x - Math.sin(yaw) * k, Math.max(S.heightAt(x, z), S.seaLevel()) + 1.6, z - Math.cos(yaw) * k); if (i > 90) cam.rotation.y = yaw + (i - 90) * 0.105; S.updateCull();
    const now = shapes(); let n = 0; if (was) for (const [t, f] of now) if (was.has(t) && was.get(t) !== f) { n++; flips.set(t, (flips.get(t) || 0) + 1); } all += n; most = Math.max(most, n); fine = Math.max(fine, [...now.values()].filter(f => f).length); was = now;
  }
  return { all, most, fine, again: [...flips.values()].filter(n => n > 1).length };
};

describe('the trees do not flicker', () => {
  for (const [level, name] of [[1, 'Low'], [2, 'Medium'], [3, 'High']]) for (const [place, at] of [['the mangroves', [-300, -60, 0.4]], ['the town', [-222, 264, 0.1]], ['the forest', [-560, -330, 0.8]]])
    it(`${place}, on ${name}`, async () => { const r = await q.run(walk, [level, ...at]); expect(r.fine).toBeGreaterThan(1); expect(r.again).toBe(0); expect(r.most).toBeLessThan(4); expect(r.all).toBeLessThan(25); }, 240000);
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
