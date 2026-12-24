// The 24 birds in the sky: they circle by day, and at dusk they go home to their trees (src/gfx/life.js; ../ALIVE-PLAN.md, step 7).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true;
  window.__birds = () => { const a = R.birds.instanceMatrix.array, l = []; for (let i = 0; i < R.birds.count; i++) l.push([a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14], Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2])]); return l; };
  window.__go = (secs, night, weather, each) => { const n = S.GU.uNight.value, w = G.weather, dt = 1 / 30; G.weather = weather; for (let t = 0; t < secs; t += dt) { S.GU.uNight.value = night; R.t += dt; S.updateLife(dt); if (each) each(); } S.GU.uNight.value = n; G.weather = w; }; }); }, 240000);
afterAll(() => q && q.close());

describe('the birds in the sky', () => {
  it('fly by day; at dusk they fly home, and all sit at the top of a tree that stands, wings shut; nobody vanishes', async () => {
    const r = await run((S, G) => { const o = {}; __go(60, 0, 'clear'); o.day = __birds(); let was = o.day, jump = 0, small = 9; const each = () => { const b = __birds(); b.forEach((q, i) => { jump = Math.max(jump, Math.hypot(q[0] - was[i][0], q[1] - was[i][1], q[2] - was[i][2])); small = Math.min(small, q[3]); }); was = b; }; __go(120, 1, 'clear', each); o.night = __birds(); o.trees = S.GFX.flocks.map(f => f.at.every(q => !q[3].gone && Math.hypot(q[3].x - q[0], q[3].z - q[2]) < 1.2)); o.perch = S.GFX.flocks.flatMap(f => f.at.map(q => q.slice(0, 3))); __go(120, 0, 'clear', each); o.again = __birds(); o.jump = jump; o.small = small; return o; });
    expect(r.day.length).toBe(24); for (const b of [...r.day, ...r.again]) { expect(b[1]).toBeGreaterThan(20); expect(b[3]).toBeGreaterThan(0.6); } r.night.forEach((b, i) => { expect(Math.hypot(b[0] - r.perch[i][0], b[1] - r.perch[i][1], b[2] - r.perch[i][2])).toBeLessThan(0.01); expect(b[1]).toBeLessThan(30); expect(b[1]).toBeGreaterThan(3); }); expect(r.trees).toEqual([true, true, true]); expect(r.jump).toBeLessThan(1.2); expect(r.small).toBeGreaterThan(0.15);
  });
  it('they sit out a storm in the trees too; and cut down the tree and they find another', async () => {
    const r = await run((S, G) => { __go(1, 0, 'clear'); __go(130, 0, 'storm'); const f = S.GFX.flocks[0], n = f.at[0][3], a = f.k; n.gone = true; __go(130, 0, 'storm'); const o = [a, f.k, f.at.some(q => q[3] === n)]; n.gone = false; return o; });
    expect(r).toEqual([1, 1, false]);
  });
  it('nothing went wrong', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
