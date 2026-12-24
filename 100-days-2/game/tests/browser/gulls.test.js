// The gulls in the running game (../ALIVE-PLAN.md, step 7).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true; S.SCOUT.x = 9999;
  window.__go = (secs, each, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { R.t += dt; if (each && each(t, dt) === false) return t; R.cinematic = false; S.updateGulls(dt); R.cinematic = true; } return secs; };
  window.__you = (x, z) => { G.p.x = x; G.p.z = z; G.p.y = Math.max(-0.4, S.floorAt(x, z)); };
  window.__set = (day, hour, spell, weather = 'clear') => { G.day = day; G.hour = hour; G.weather = weather; G.weatherHrs = 99; S.catchUp(); G.alive.who.gulls = { s: spell, d: day, n: 3, l: {} }; G.alive.sky = []; const c = S.GULL_AT[spell]; __you(c.x - 30, c.z + 4); __go(0.5); S.gullsSettle(); __go(0.1); };
  window.__all = () => S.GULL_FLOCK.all.filter(b => b.on);
  __set(60, 10, 'town'); });
  await q.page.waitForFunction(() => { __go(0.1); return !!window.__days2.GULL_FLOCK.shapes; }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('the flock', () => {
  it('ten, three of them brown: on the jetty and the sand, and along the edge of the sea wherever the tide is', async () => {
    const r = await run((S, G) => { const o = {}; __set(60, 10, 'town'); const a = __all(); o.n = a.length; o.young = a.filter(b => b.young).length; o.deck = a.filter(b => Math.abs(b.y - 2.15) < 0.01).length; const sea = []; for (const h of [2, 5, 8, 11, 14, 17]) { __set(60, h < 6 ? h + 4 : h, 'beach'); sea.push(...__all().map(b => +(b.y - S.seaLevel()).toFixed(3))); } o.lo = Math.min(...sea); o.hi = Math.max(...sea); o.few = (__set(20, 10, 'beach'), __all().length); return o; });
    expect(r.n).toBe(10); expect(r.young).toBe(3); expect(r.deck).toBeGreaterThan(2); expect(r.lo).toBeGreaterThan(0); expect(r.hi).toBeLessThan(1.1); expect(r.few).toBe(3);
  });
  it('six minutes: they stand on one leg, walk, quarrel and shout; feet on the ground, nothing jumps, two never in one place, none in a doorway', async () => {
    const r = await run((S, G) => { __set(60, 9, 'town'); const acts = new Set(), was = __all().map(b => [b.x, b.y, b.z]); let jump = 0, off = 0, close = 9, door = 99; const doors = Object.keys(S.STOPS).filter(k => /door$/.test(k)).map(S.stopAt);
      __go(360, () => { const a = __all(); a.forEach((b, i) => { acts.add(b.act); if (b.one) acts.add(b.one); jump = Math.max(jump, Math.hypot(b.x - was[i][0], b.y - was[i][1], b.z - was[i][2])); was[i] = [b.x, b.y, b.z]; if (!b.fly) { off = Math.max(off, Math.abs(b.y - S.floorAt(b.x, b.z))); for (const d of doors) door = Math.min(door, Math.hypot(b.x - d.x, b.z - d.z)); for (const c of a) if (c !== b && !c.fly) close = Math.min(close, Math.hypot(b.x - c.x, b.z - c.z)); } }); });
      return { acts: [...acts], jump, off, close, door }; });
    expect(r.acts).toEqual(expect.arrayContaining(['leg', 'walk', 'Shout', 'Threat', 'Preen', 'chip'])); expect(r.jump).toBeLessThan(0.6); expect(r.off).toBeLessThan(0.02); expect(r.close).toBeGreaterThan(0.1); expect(r.door).toBeGreaterThan(2);
  }, 240000);
  it('three skeletons at the most, and only near you; the others are still shapes', async () => {
    const r = await run((S, G) => { __set(60, 10, 'town'); const L = S.GULL_FLOCK, n = () => [L.bodies.filter(q => q.of).length, Object.values(L.shapes).reduce((s, m) => s + m.count, 0)]; __you(-229, 212); __go(0.2); const o = { near: n() }; __you(-290, 213); __go(0.2); o.far = n(); __you(-222, 700); __go(0.2); o.gone = n(); return o; });
    expect(r.near[0]).toBeGreaterThan(0); expect(r.near[0]).toBeLessThanOrEqual(3); expect(r.near[0] + r.near[1]).toBe(10); expect(r.far).toEqual([0, 10]); expect(r.gone).toEqual([0, 0]);
  });
});
describe('you, and the others', () => {
  it('walk up and they step aside; nearer, and they fly and come down further on; run, and they all go up', async () => {
    const r = await run((S, G) => { const o = {}; __set(60, 10, 'beach'); let b = __all()[0]; b.wait = 99; __you(b.x - 3.4, b.z); __go(1.2, () => { }); o.aside = b.act === 'aside' && !b.fly; __you(b.x - 1.5, b.z); __go(0.5); o.up = !!b.fly; __go(20, () => !!b.fly); o.away = Math.hypot(b.x - G.p.x, b.z - G.p.z); o.down = !b.fly;
      __set(60, 10, 'beach'); const a = __all(); a.sort((p, q) => p.z - q.z); const x = a[0].x - 3, z0 = a[0].z - 8; let flew = new Set(); __go(8, (t, dt) => { __you(x, z0 + t * 5.5); a.forEach(b => { if (b.fly) flew.add(b.i); }); }); o.flew = flew.size; return o; });
    expect(r.aside).toBe(true); expect(r.up).toBe(true); expect(r.down).toBe(true); expect(r.away).toBeGreaterThan(4); expect(r.flew).toBeGreaterThan(6);
  });
  it('clean a fish: they come and shout, wait about five metres off, take nothing, and go home again', async () => {
    const r = await run((S, G) => { __set(60, 10, 'town'); __you(-234, 219); G.esky = [{ id: 'whiting', cm: 30, kg: 0.3, age: 0 }, { id: 'whiting', cm: 31, kg: 0.3, age: 0 }]; const c = document.createElement('div'); S.clean(0); const o = { esky: G.esky.length, raw: S.inv('rawfish') }; let shouts = 0, near = 99; const was = new Map(); __go(22, t => { for (const b of __all()) { if (b.one === 'Shout' && was.get(b) !== 'Shout') shouts++; was.set(b, b.one); if (!b.fly && t > 6) near = Math.min(near, Math.hypot(b.x - G.p.x, b.z - G.p.z)); } }); o.round = __all().filter(b => Math.hypot(b.x - G.p.x, b.z - G.p.z) < 9.5).length; o.shouts = shouts; o.near = near; __go(30); o.clean = S.GULL_FLOCK.clean; o.same = [G.esky.length, S.inv('rawfish')]; return o; });
    expect(r.round).toBeGreaterThan(5); expect(r.shouts).toBeGreaterThan(5); expect(r.near).toBeGreaterThan(3); expect(r.clean).toBe(null); expect(r.same).toEqual([r.esky, r.raw]);
  });
  it('Scout runs at them, and never catches one', async () => {
    const r = await run((S, G) => { __set(60, 10, 'town'); const D = S.SCOUT, was = [D.x, D.z], b = __all().find(b => b.y > 2.2 || b.y < 2.1); b.wait = 99; D.x = b.x - 16; D.z = b.z; D.m = D.m || {}; D.v = 5; let least = 99; __go(5.5, (t, dt) => { D.x += dt * 5; if (t < 1.2) return; /* he was put down here, perhaps right beside one */ for (const g of __all()) if (!g.fly || g.fly.t > 0.4) least = Math.min(least, Math.hypot(g.x - D.x, g.y - S.floorAt(D.x, D.z), g.z - D.z)); }); const flew = !!b.fly || Math.hypot(b.x - D.x, b.z - D.z) > 3; [D.x, D.z] = [9999, was[1]]; return { flew, least }; });
    expect(r.flew).toBe(true); expect(r.least).toBeGreaterThan(0.8);
  });
  it('a storm: they sit behind the dunes. Night: on the sandbar, on one leg', async () => {
    const r = await run((S, G) => { const o = {}; __set(60, 10, 'beach'); G.weather = 'storm'; __go(45); o.dune = [S.GULL_FLOCK.place, __all().every(b => !b.fly && Math.hypot(b.x - S.GULL_AT.dune.x, b.z - S.GULL_AT.dune.z) < 9)]; __set(60, 22, 'bar'); __you(-215, 128); __go(1); o.night = [S.GULL_FLOCK.place, __all().filter(b => b.base === 'OneLeg').length]; return o; });
    expect(r.dune).toEqual(['dune', true]); expect(r.night[0]).toBe('bar'); expect(r.night[1]).toBeGreaterThan(6);
  });
  it('a hundred days: always on dry ground or in the air', async () => {
    const r = await run((S, G) => { let bad = 0, n = 0; const why = []; for (let d = 1; d <= 100; d++) { G.day = d; G.hour = 6 + d % 13; G.weather = ['clear', 'rain', 'clear', 'storm'][d % 4]; S.catchUp(); const c = S.GULL_AT[S.gullPlace({ hour: G.hour, weather: G.weather, spell: S.spellOf('gulls') })]; __you(c.x - 70, c.z); __go(0.2); __you(c.x - 28, c.z); __go(10, null, 1 / 15); const a = __all(); if (a.length !== S.gullCount(d).all) { bad++; why.push([d, a.length]); } for (const b of a) { n++; const y = S.floorAt(b.x, b.z); if (b.fly ? b.y < y - 0.05 : Math.abs(b.y - y) > 0.03 || y < S.seaLevel() - 0.03) { bad++; why.push([d, G.hour, b.act, +b.x.toFixed(1), +b.z.toFixed(1), +(b.y - y).toFixed(2), +(y - S.seaLevel()).toFixed(2)]); } } } return { bad, n, why: why.slice(0, 5) }; });
    expect(r.why).toEqual([]); expect(r.n).toBeGreaterThan(400);
  }, 240000);
  it('nothing went wrong', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
