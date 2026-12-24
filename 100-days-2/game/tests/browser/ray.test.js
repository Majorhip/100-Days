// The stingray in the running game (../ALIVE-PLAN.md, step 7).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true;
  /* __walk: how fast you walk towards it, for updateRay works out your speed itself */
  window.__go = (secs, each, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { R.t += dt; if (each && each(t, dt) === false) return t; R.cinematic = false; S.updateRay(dt); R.cinematic = true; } return secs; };
  window.__up = (day, spell, part = 'up') => { G.day = day; for (let h = 6; h < 18; h += 0.1) if (S.tidePart(day, h) === part) { G.hour = h + 0.6; break; } G.weather = 'clear'; G.weatherHrs = 99; S.catchUp(); G.alive.who.ray = { s: spell, d: day, n: 3, l: {} }; };
  window.__by = d => { const V = S.RAY; for (let a = 0; a < 6.3; a += 0.2) { const x = V.x + Math.sin(a) * d, z = V.z + Math.cos(a) * d; if (S.seaDepth(x, z) > 0.3) { G.p.x = x; G.p.z = z; G.p.y = S.heightAt(x, z); S.RAY.px = x; S.RAY.pz = z; return true; } } return false; };
  /* __lie: it lies here, under the sand */
  window.__lie = () => { const V = S.RAY, [x, z] = S.FLATS.flat; __up(40, 'flat'); G.p.x = x; G.p.z = z; V.px = x; V.pz = z; S.rayComes(); Object.assign(V, { on: true, act: 'lie', t: 0, sunk: 1, warned: false, x: x + 6, z, yaw: 1, v: 0 }); V.m.play(null); __by(8); V.fast = 0; __go(0.3); };
  window.__to = (speed, stop) => { const V = S.RAY, p = G.p, yaw = Math.atan2(V.x - p.x, V.z - p.z); return __go(12, (t, dt) => { const d = Math.hypot(V.x - p.x, V.z - p.z); if (stop(d)) return false; p.x += Math.sin(yaw) * speed * dt; p.z += Math.cos(yaw) * speed * dt; }); };
  const [x, z] = S.FLATS.flat; __up(40, 'flat'); G.p.x = x; G.p.z = z; });
  await q.page.waitForFunction(() => { __go(0.1); return !!window.__days2.RAY.m; }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('left alone', () => {
  it('it swims in, settles, buries itself, and lies there with its eyes out; it never jumps', async () => {
    const r = await run((S, G) => { const V = S.RAY, acts = [], names = new Set(); V.on = false; let x = null, jump = 0, dry = 0; for (let i = 0; i < 20 && V.act !== 'come'; i++) { V.on = false; S.rayComes(); } const first = V.act; { const [x, z] = V.to; for (let a = 0; a < 6.3; a += 0.2) { const X = x + Math.sin(a) * 9, Z = z + Math.cos(a) * 9; if (S.seaDepth(X, Z) > 0.3 && Math.hypot(X - V.x, Z - V.z) > 6) { G.p.x = V.px = X; G.p.z = V.pz = Z; break; } } } __go(45, () => { if (!V.on) return false; if (acts[acts.length - 1] !== V.act) acts.push(V.act); names.add(V.m.now().name); if (x) jump = Math.max(jump, Math.hypot(V.x - x[0], V.y - x[1], V.z - x[2])); x = [V.x, V.y, V.z]; if (S.seaDepth(V.x, V.z) < 0.25) dry++; }); return { first, acts, names: [...names], jump, dry, sunk: V.sunk, on: V.on, over: V.y - S.heightAt(V.x, V.z), way: S.depthAt ? 1 : 0 }; });
    expect(r.first).toBe('come'); expect(r.acts.slice(0, 3)).toEqual(['come', 'dig', 'lie']); for (const n of ['Swim', 'Bury', 'Buried']) expect(r.names, n).toContain(n); expect(r.jump).toBeLessThan(0.12); expect(r.dry).toBe(0); expect(r.sunk).toBeCloseTo(1, 3); expect(r.over).toBeLessThan(-0.03); expect(r.over).toBeGreaterThan(-0.09);
  }, 240000);
  it('its pits are on the sand of these days, and move when it does; none in the days it is deep', async () => {
    const r = await run((S, G) => ['flat', 'next', 'deep'].map(s => { __up(41, s); const f = S.FLATS[s] || S.FLATS.flat; G.p.x = f[0]; G.p.z = f[1]; __go(0.1); return !!S.RAY.pits; })); expect(r).toEqual([true, true, false]);
  });
});
describe('and you', () => {
  it('its eyes follow you at 5 metres; at 4 its tail comes up, and the photograph knows', async () => {
    const r = await run((S, G) => { __lie(); const V = S.RAY, out = {}; __by(4.7); __go(1); out.look = Math.abs(V.look) > 0.05 || Math.abs(V.eyes[0].rotation.y) > 0.05; out.act = [V.act, V.m.now().name]; __by(4); __go(0.7); out.tail = [V.m.now().name, S.sights().some(s => s.id === 'ray' && s.doing === 'tail')]; return out; }); expect(r.act).toEqual(['lie', 'Buried']); expect(r.look).toBe(true); expect(r.tail).toEqual(['Threat', true]);
  });
  it('go softly: it slides off, a little way, and buries itself again. No sting', async () => {
    const r = await run((S, G) => { __lie(); const V = S.RAY, hp = G.p.hp, x = [V.x, V.z]; __to(0.9, () => V.act === 'slide'); const act = V.act; __go(16); return { act, then: V.act, on: V.on, sunk: V.sunk, gone: Math.hypot(V.x - x[0], V.z - x[1]), hp: G.p.hp === hp }; }); expect(r.act).toBe('slide'); expect(r.on).toBe(true); expect(['lie', 'dig']).toContain(r.then); expect(r.gone).toBeGreaterThan(2.5); expect(r.gone).toBeLessThan(7.5); expect(r.hp).toBe(true);
  });
  it('run: a cloud, off it goes, about 15 metres, and there it is again, under the sand', async () => {
    const r = await run((S, G) => { const all = []; for (let k = 0; k < 6; k++) { __lie(); const V = S.RAY, x = [V.x, V.z]; __to(3, () => V.act === 'flee'); const act = V.act; __go(14); all.push([act, V.act, V.on, V.sunk, Math.hypot(V.x - x[0], V.z - x[1])]); } return all; }); for (const [act, then, on, sunk, gone] of r) { expect(act).toBe('flee'); expect(on).toBe(true); expect(then).toBe('lie'); expect(sunk).toBeCloseTo(1, 3); expect(gone).toBeGreaterThan(6); expect(gone).toBeLessThan(18); }
  });
  it('100 days: it finds sand and water it likes on most of them, and never lies on dry land', async () => {
    const r = await run((S, G) => { let n = 0, dry = 0; for (let d = 1; d <= 100; d++) { G.day = d; G.hour = 6 + d % 13; G.weather = 'clear'; S.catchUp(); const V = S.RAY, f = S.FLATS[S.spellOf('ray')] || S.FLATS.flat; G.p.x = f[0]; G.p.z = f[1]; V.on = false; for (let i = 0; i < 6 && !V.on; i++) S.rayComes(); if (V.on) { n++; __go(3); if (S.seaDepth(V.x, V.z) < 0.25) dry++; } } return { n, dry }; }); expect(r.dry).toBe(0); expect(r.n).toBeGreaterThan(45);
  });
  it('the game is as it was: no errors, game 1\'s saves untouched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
