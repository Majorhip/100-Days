// The Mayor's day in the running game (../ALIVE-PLAN.md, step 2): one bird, in one place, who flies and walks there; stories and comps
// come first; he steps aside; and the pelicans on the sandbar fly off and come back.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { S.R.noCrocs = true; S.R.panel = 'x';   // (a panel holds the game still: the tests move the clock and the bird themselves)
  /* days2.go(seconds, each): the Mayor's time goes on, and the clock with it */
  window.__go = (secs, each, dt = 1 / 30) => { const R = S.R; for (let t = 0; t < secs; t += dt) { G.hour += dt / 50; R.t += dt; if (G.p.hp < 50) G.p.hp = 100; S.updateMayor(dt); if (each && each(S.MAYOR.g.position, S.MAYOR.bird, t) === false) return t; } return secs; };
  window.__set = (day, hour, spell, x, z, w = 'clear') => { const p = G.p; G.day = day; G.hour = hour; G.weather = w; G.weatherHrs = 99; p.x = x; p.z = z; p.y = S.R.ground = S.groundAt(x, z); p.held = 'hands'; S.catchUp(); if (spell) G.alive.who.mayor = { s: spell, d: day, n: 9, l: {} }; }; }); });
afterAll(() => q && q.close());

describe('the Mayor\'s day', () => {
  it('from dawn to night he goes round his places by himself, on foot or on the wing, and never jumps', async () => {
    const r = await run((S, G) => {
      __set(12, 5, 'duty', -216, 212); __go(0.1); const seen = [], M = S.MAYOR; let was = M.g.position.clone(), top = 0, low = 9, stuck = 0, air = 0;
      __go(14.4 * 50, (p, b) => { top = Math.max(top, p.distanceTo(was) * 30); was = p.clone(); if (b.air && b.fly) { air += 1 / 30; if (air > 45) stuck++; } else air = 0; low = Math.min(low, p.y - Math.max(S.floorAt(p.x, p.z), S.seaLevel() - 0.4)); if (!b.fly && seen[seen.length - 1] !== M.where) seen.push(M.where); }); return { seen, top, low, stuck, pose: M.bird.still, at: M.g.position.distanceTo(S.mayorPost()) };
    });
    expect(r.seen.filter(p => p !== 'sky')).toEqual(['post', 'water', 'jetty', 'coop', 'bait', ...(r.seen.includes('sky') ? [] : ['post']), 'pile', 'post']); expect(r.top).toBeLessThan(18); expect(r.low).toBeGreaterThan(-0.1); expect(r.stuck).toBe(0); expect(r.pose).toBe('Sleep'); expect(r.at).toBeLessThan(0.05);
  }, 240000);
  it('rain sends him to his post and a storm under the co-op\'s roof; on holiday he is on the sandbar', async () => {
    const r = await run((S, G) => { const out = []; for (const [spell, w] of [['duty', 'rain'], ['duty', 'storm'], ['holiday', 'clear'], ['boat', 'clear']]) { __set(14, 9, spell, -222, 212, w); __go(30); out.push([S.MAYOR.where, S.MAYOR.bird.still, S.MAYOR.bird.air]); } return out; }); expect(r[0]).toEqual(['post', 'Hunched', false]); expect(r[1]).toEqual(['roof', 'Hunched', false]); expect(r[2][0]).toBe('bar'); expect(r[3]).toEqual(['pile', 'Idle', false]);
  }, 240000);
  it('come close on the jetty and he steps aside; you never stand in him', async () => {
    const r = await run((S, G) => {
      __set(12, 7.6, 'duty', -222, 212); __go(12); const p = G.p, m = S.MAYOR.g.position; let least = 9, off = 0; for (let i = 0; i < 6; i++) { for (let k = 0; k < 150; k++) { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz); if (S.MAYOR.bird.air) break; if (d > 0.55) { p.x += dx / d * 0.035; p.z += dz / d * 0.035; } p.y = S.groundAt(p.x, p.z); __go(1 / 30); least = Math.min(least, Math.hypot(m.x - p.x, m.z - p.z)); if (!S.MAYOR.bird.air && (m.x < -223.35 || m.x > -220.65)) off++; } __go(3); } return { least, off };
    }); expect(r.least).toBeGreaterThan(0.45); expect(r.off).toBe(0);
  }, 240000);
  it('a pie in your pack brings him to his post, wherever he was', async () => { const r = await run((S, G) => { __set(12, 10, 'holiday', -222, 196); __go(0.1); const was = S.MAYOR.where; G.inv.pie = 1; const t = __go(40, (p, b) => !(S.MAYOR.where === 'post' && !b.air)); delete G.inv.pie; return [was, S.MAYOR.where, t < 39]; }); expect(r).toEqual(['bar', 'post', true]); });
});

describe('stories come first', () => {
  it('on the day of a cup he is at the judge\'s table, whatever week he is having, from 6 to 6', async () => {
    const r = await run((S, G) => { const out = []; for (const spell of ['duty', 'holiday', 'boat', 'sulk']) for (const h of [6, 9, 12, 15, 17.5]) for (const w of ['clear', 'storm']) { __set(16, h, spell, -222, 222, w); __go(1); const p = S.MAYOR.g.position; out.push(Math.hypot(p.x - S.AT.cup.x, p.z - S.AT.cup.z)); } return Math.max(...out); }); expect(r).toBeLessThan(1);
  }, 240000);
  it('when the story wants him somewhere he is there at once, and he goes back afterwards', async () => {
    const r = await run((S, G) => { const was = S.R.mayorAt, spot = { x: -230, y: 5, z: 250, yaw: 1 }, out = []; for (const [h, s] of [[6, 'duty'], [10, 'duty'], [12, 'duty'], [9, 'holiday'], [15, 'boat']]) { __set(12, h, s, -222, 212); __go(3); S.R.mayorAt = () => spot; __go(0.05); out.push(S.MAYOR.g.position.distanceTo(spot)); S.R.mayorAt = was; __go(0.05); } __go(25); return { most: Math.max(...out), where: S.MAYOR.where }; }); expect(r.most).toBeLessThan(0.01); expect(r.where).toBe('pile');
  }, 240000);
  it('sent across the water with a sandwich: he gets there on time, carries it, and nobody else moves him', async () => {
    const r = await run((S, G) => { __set(12, 9, 'holiday', -221.8, 194.4); S.mayorSits(S.mayorPost()); S.R.cinematic = true; const M = S.MAYOR; let a = 0, b = 0, t = 0; S.flyTo(() => ({ x: -220.9, y: 3, z: 194.3 }), 2.1, () => { a = t; S.snatch(true); S.flyTo(S.mayorPost(), 2.2, () => { b = t; S.snatch(false); }); }); let had = 0; __go(6, (p, q, s) => { t = s; if (M.lunch.visible) had++; }); const at = M.g.position.distanceTo(S.mayorPost()); S.R.cinematic = false; __go(30); return { a, b, had, at, lunch: M.lunch.visible, where: M.where }; });
    expect(r.a).toBeCloseTo(2.1, 0); expect(r.b - r.a).toBeCloseTo(2.2, 0); expect(r.had).toBeGreaterThan(50); expect(r.at).toBeLessThan(0.01); expect(r.lunch).toBe(false); expect(r.where).toBe('bar');
  }, 240000);
});

describe('the pelicans on the sandbar', () => {
  it('are there, fly off when you walk up to them, and come back when you have gone', async () => {
    const r = await run((S, G) => { __set(12, 12.5, 'duty', -186, 112); __go(1); const L = S.PELICANS.filter(b => b.g.visible), home = b => Math.hypot(b.g.position.x - b.at.x, b.g.position.z - b.at.z), n = L.length; G.p.z = 131; G.p.y = S.groundAt(G.p.x, G.p.z); __go(9); const out = L.map(home), near = Math.min(...L.map(b => Math.hypot(b.g.position.x - G.p.x, b.g.position.z - G.p.z))); G.p.z = 100; __go(65); return { n, out: Math.min(...out), near, back: Math.max(...L.map(home)) }; });
    expect(r.n).toBeGreaterThanOrEqual(2); expect(r.out).toBeGreaterThan(10); expect(r.near).toBeGreaterThan(10); expect(r.back).toBeLessThan(0.1);
  }, 240000);
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { await run((S, G) => { S.R.panel = null; G.p.x = -222; G.p.z = 230; G.p.y = S.groundAt(-222, 230); S.saveGame(); }); expect(await q.clean()).toEqual(CLEAN); }); });
