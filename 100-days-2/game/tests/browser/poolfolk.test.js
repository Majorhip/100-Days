// The hermit crabs and the gobies in the running game (../ALIVE-PLAN.md, step 7).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true; const P = S.POOLFOLK;
  window.__go = (secs, each, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { R.t += dt; if (each && each(t, dt) === false) return t; R.cinematic = false; S.updatePoolfolk(dt); R.cinematic = true; } return secs; };
  window.__you = (i, d = 1.9, a = 1.2) => { const [x, z] = S.HEAD.pools[i]; G.p.x = x + Math.sin(a) * d; G.p.z = z + Math.cos(a) * d; G.p.y = S.heightAt(G.p.x, G.p.z); };
  /* a day, at its lowest daytime tide */
  window.__low = day => { let best = 9, h = 12; for (let k = 6; k < 18.5; k += 0.25) { const y = S.tideAt(day, k); if (y < best) { best = y; h = k; } } G.day = day; G.hour = h; G.weather = 'cloudy'; G.weatherHrs = 99; S.catchUp(); };
  window.__set = (day, hermit, goby) => { __low(day); G.alive.sky = []; G.alive.who.hermits = { s: hermit, d: day, n: 3, l: {} }; G.alive.who.gobies = { s: goby, d: day, n: 3, l: {} }; G.p.x = -200; G.p.z = 700; __go(0.1); P.gobies.length = 0; };
  __set(30, 'shell', 'home'); __you(3); __go(0.2); });
  await q.page.waitForFunction(() => { __go(0.1); return !!window.__days2.POOLFOLK.bodies; }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('the hermit crabs', () => {
  it('are there only at a pool that shows, and only near you', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK, o = {}, seen = () => ['Hermit', 'HermitTall'].flatMap(k => P.bodies[k]).filter(b => b.of && b.m.g.visible).length; __you(3, 1.9); __go(0.3); o.near = [P.pool, seen() === P.crabs.length && P.crabs.length > 0]; __you(3, 7); __go(0.2); o.edge = P.pool; __you(3, 12, 3.9); __go(0.2); o.off = [P.pool === 3, P.pool < 0 && seen() > 0]; __you(3); const h = G.hour; let y = -9; for (let k = 0; k < 24; k += 0.5) if (S.tideAt(G.day, k) > y) { y = S.tideAt(G.day, k); G.hour = k; } __go(0.2); o.high = [P.pool, seen()]; G.hour = h; return o; });
    expect(r.near).toEqual([3, true]); expect(r.edge).toBe(3); expect(r.off).toEqual([false, false]); expect(r.high).toEqual([-1, 0]);
  });
  it('keep still for four minutes: they walk in bursts and feel, stay in the pool and on its floor, and nothing jumps', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK; __set(30, 'shell', 'home'); __you(3, 2.4); __go(2); let jump = 0, out = 0, go = 0, stop = 0; const acts = new Set(), was = P.crabs.map(c => [c.x, c.z]), [x, z] = S.HEAD.pools[3]; __go(240, () => { P.crabs.forEach((c, i) => { acts.add(c.act); jump = Math.max(jump, Math.hypot(c.x - was[i][0], c.z - was[i][1])); was[i] = [c.x, c.z]; out = Math.max(out, Math.hypot(c.x - x, c.z - z)); if (c.act === 'walk') c.v ? go++ : stop++; }); }); return { acts: [...acts].sort(), jump, out, go, stop, n: P.crabs.length }; });
    expect(r.n).toBeGreaterThan(0); expect(r.acts).toEqual(expect.arrayContaining(['feel', 'idle', 'walk'])); expect(r.acts).not.toContain('in'); expect(r.jump).toBeLessThan(0.01); expect(r.out).toBeLessThan(2.5); expect(r.go).toBeGreaterThan(200); expect(r.stop).toBeGreaterThan(50);
  });
  it('come close: pop. Every one of them comes out again, each after its own time, and never while you scare it', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK, l = []; for (let i = 0; i < 8; i++) { G.p.x = -200; G.p.z = 700; __go(0.1); __you(i, 2.4); if (!S.poolShows(S.HEAD.pools[i])) continue; __go(0.5); for (const c of P.crabs) { const s = G.p.x; for (let k = 0; k < 9; k++) { G.p.x = c.x + 0.5 + (k % 2) * 0.2; G.p.z = c.z; __go(1 / 30); } const popped = c.act === 'in', shown = c.body && c.body.shown; __you(i, 2.4); __go(0.6); const t = __go(30, () => c.act === 'in'); const p = c.act; __go(3.6); l.push([popped, shown, +(t - S.hermitHides(i, c.i)).toFixed(1), p, c.act !== 'in' && c.act !== 'peep']); } } return l; });
    expect(r.length).toBeGreaterThan(8); for (const [popped, shown, late, peep, back] of r) { expect(popped).toBe(true); expect(['In', 'Hid']).toContain(shown); expect(Math.abs(late)).toBeLessThan(0.9); expect(peep).toBe('peep'); expect(back).toBe(true); }
  });
  it('your shadow slides over one: pop', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK, s = S.R.sun, was = [s.position.clone(), s.target.position.clone(), s.intensity]; __set(30, 'shell', 'home'); __you(3, 2.4); __go(1); G.weather = 'clear'; const c = P.crabs[0]; s.intensity = 1; s.target.position.set(0, 0, 0); s.position.set(-1, 1, 0); G.p.z = c.z + 1; G.p.x = c.x - 1.3; __go(1); const before = c.act; __go(1.2, (t, dt) => { G.p.z -= dt * 0.7; return c.act !== 'in'; }); s.position.copy(was[0]); s.target.position.copy(was[1]); s.intensity = was[2]; G.weather = 'cloudy'; return [before === 'in', c.act]; });
    expect(r).toEqual([false, 'in']);
  });
  it('shopping days: one goes to an empty shell, changes, and leaves the old one there', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK; __set(30, 'shop', 'home'); __you(3, 2.4); __go(1); const c = P.crabs[0], kind = c.kind, s = P.shells.length; let swap = 0, at = null, jump = 0, was = null; const t = __go(400, () => { const w = P.crabs.find(c => c.one === 'Swap'); if (w) { swap = 1; at = [w, w.kind, w.x, w.z]; } else if (swap) return false; }); __go(0.1); const w = at[0]; const left = P.shells.find(s => Math.hypot(s.x - at[2], s.z - at[3]) < 0.02); return { t, changed: w.kind !== at[1], moved: +Math.hypot(w.x - at[2], w.z - at[3]).toFixed(3), left: left && left.kind === at[1], n: P.shells.length === s, body: w.body && w.body.m.g.visible, empties: P.empties.flat().filter(m => m.visible).length === s }; });
    expect(r.t).toBeLessThan(399); expect(r).toMatchObject({ changed: true, moved: 0.12, left: true, n: true, body: true, empties: true });
  });
});
describe('the goby', () => {
  it('sits, darts, hides from you, and looks out again; always on the floor of its pool', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK; __set(30, 'shell', 'home'); __you(0); __go(0.2); const g = P.gobies[0], i = g.pool, o = { acts: new Set(), dry: 0 }; __you(i, 2.6); __go(1); let out = 0, off = 0; const [x, z] = S.HEAD.pools[i], each = () => { o.acts.add(g.act); if (g.y > S.HEAD.pools[i][2]) o.dry++; out = Math.max(out, Math.hypot(g.x - x, g.z - z)); off = Math.max(off, Math.abs(g.y - S.heightAt(g.x, g.z))); }; __go(120, each); __go(30, () => { each(); return g.act !== 'sit'; }); g.wait = 5; /* (it sits quietly, and is not just about to dart by itself) */ for (let k = 0; k < 20 && g.act !== 'dart'; k++) { G.p.x = g.x + 1; G.p.z = g.z + (k % 2) * 0.12; __go(1 / 30, each); } o.fled = g.act; __you(i, 2.6); o.back = __go(30, () => { each(); return g.act !== 'look'; }); return { ...o, acts: [...o.acts], out, off, pool: g.pool === i, wet: S.HEAD.pools[i][2] }; });
    expect(r.acts).toEqual(expect.arrayContaining(['sit', 'dart', 'look', 'hid'])); expect(r.fled).toBe('dart'); expect(r.back).toBeLessThan(20); expect(r.out).toBeLessThan(2.5); expect(r.off).toBeLessThan(0.001); expect(r.dry).toBe(0); expect(r.pool).toBe(true);
  });
  it('goes to the next pool in hops, and is never still on dry rock', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK; __set(30, 'shell', 'trip'); __you(0); __go(0.2); const g = P.gobies[0], i = g.pool; __you(i, 2.6); __go(0.5); let dry = 0, still = 0, hops = 0, high = 0, last = 0; const t = __go(400, () => { const w = S.HEAD.pools[g.pool][2], y = S.heightAt(g.x, g.z); if (y > w && y > S.seaLevel()) { dry++; if (g.act !== 'hop') still++; } if (g.act === 'hop') { high = Math.max(high, g.y - y); if (g.path.k !== last) { last = g.path.k; hops++; } } return g.pool === i; }); const [x, z] = S.HEAD.pools[g.pool]; return { t, dry, still, hops, high, other: g.pool !== i, inside: Math.hypot(g.x - x, g.z - z) }; });
    expect(r.t).toBeLessThan(399); expect(r.other).toBe(true); expect(r.dry).toBeGreaterThan(20); expect(r.still).toBe(0); expect(r.hops).toBeGreaterThan(8); expect(r.high).toBeGreaterThan(0.2); expect(r.inside).toBeLessThan(2.2);
  });
});
describe('the words of the pool', () => {
  it('about the hermit crab: one changes its shell in front of you. About the goby: it jumps to the next pool', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK, o = {}; for (const day of [30, 34, 45]) { __set(day, 'shell', 'home'); __you(3, 2.2); __go(1); S.R.poolWords(3, 'hermit'); o['h' + day] = __go(20, () => !P.crabs.some(c => c.one === 'Swap')); } __set(30, 'shell', 'home'); __you(3, 2.2); __go(1); S.R.poolWords(3, 'goby'); o.g = __go(8, () => !P.gobies.some(g => g.act === 'hop' && g.next !== 3)); return o; });
    for (const k in r) expect(r[k], k).toBeLessThan(k === 'g' ? 4 : 12);
  });
  it('what you find, and the bait, are as they were', async () => { const r = await run((S, G) => { __set(30, 'shell', 'home'); __you(3, 2.2); __go(1); G.wild.pool = {}; const b = G.box.lures.bait || 0; S.lookIn(3); const n = G.box.lures.bait - b; S.lookIn(3); return [n >= 3 && n <= 5, G.box.lures.bait - b === n, Object.keys(S.POOL_LIFE).length]; }); expect(r).toEqual([true, true, 8]); });
  it('a hundred days: always in a pool, or jumping', async () => {
    const r = await run((S, G) => { const P = S.POOLFOLK, why = []; let n = 0; P.gobies.length = 0; for (let d = 1; d <= 100; d++) { __low(d); G.weather = ['clear', 'rain', 'cloudy', 'storm'][d % 4]; const i = d % 8; G.p.x = -200; G.p.z = 700; __go(0.1); if (!S.poolShows(S.HEAD.pools[i])) continue; __you(i, 2.4); __go(15, null, 1 / 15); const [x, z] = S.HEAD.pools[i]; for (const c of P.crabs) { n++; if (Math.hypot(c.x - x, c.z - z) > 2.5) why.push([d, 'crab', c.act]); } for (const g of P.gobies) { const [a, b] = S.HEAD.pools[g.pool]; if (g.act !== 'hop' && Math.hypot(g.x - a, g.z - b) > 2.5) why.push([d, 'goby', g.act]); } } return { n, why }; });
    expect(r.why).toEqual([]); expect(r.n).toBeGreaterThan(80);
  }, 240000);
  it('nothing went wrong', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
