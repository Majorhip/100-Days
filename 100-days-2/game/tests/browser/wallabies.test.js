// The wallabies in the running game (../ALIVE-PLAN.md, step 6).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true; G.p.x = -256; G.p.z = 390;
  window.__go = (secs, each, dt = 1 / 30) => { const l = S.WALLABIES.mob1; for (let t = 0; t < secs; t += dt) { G.hour += dt / 50; if (G.hour >= 24) { G.hour -= 24; G.day++; } R.t += dt; R.cinematic = false; S.updateWallabies(dt); R.cinematic = true; if (each && each(l, t) === false) return t; } return secs; };
  window.__set = (day, hour, spell, x = -256, z = 392, w = 'clear') => { G.day = day; G.hour = hour; G.weather = w; G.weatherHrs = 99; G.p.x = x; G.p.z = z; G.p.y = S.heightAt(x, z); S.catchUp(); for (const id of ['mob1', 'mob2']) G.alive.who[id] = { s: spell, d: day, n: 3, l: {} }; S.settleWallabies(S.WALLABIES.mob1); };
  /* __come(metres): you walk towards the first one until you are so near */
  window.__come = (to, v = 5) => { const m = S.WALLABIES.mob1, p = G.p; let k = 0; const seen = []; while (k++ < 900) { const w = m.all.reduce((a, b) => a.w.near < b.w.near ? a : b).w, dx = w.x - p.x, dz = w.z - p.z, l = Math.hypot(dx, dz); if (l < to) break; p.x += dx / l * v / 30; p.z += dz / l * v / 30; __go(1 / 31); if (seen[seen.length - 1] !== m.mode + m.fear) seen.push(m.mode + m.fear); } return seen; }; });
  await q.page.waitForFunction(() => { const S = window.__days2; __go(0.1); return S.WALLABIES.mob1.all.every(h => h.w.m); }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('left alone', () => {
  it('a day and a night: grass, shade, grass; never far, never in the water, never a jump', async () => {
    const r = await run((S, G) => { __set(12, 6, 'home', -214, 372); const what = new Set(), names = new Set(), was = S.WALLABIES.mob1.all.map(h => [h.w.x, h.w.z]); let jump = 0, far = 0, wet = 0; __go(20 * 50, m => m.all.forEach((h, i) => { jump = Math.max(jump, Math.hypot(h.w.x - was[i][0], h.w.z - was[i][1])); was[i] = [h.w.x, h.w.z]; far = Math.max(far, Math.hypot(h.w.x - m.at[0], h.w.z - m.at[1])); if (S.heightAt(h.w.x, h.w.z) < S.seaLevel()) wet++; what.add(h.what); names.add(h.w.m.now().name); })); return { what: [...what], names: [...names], jump, far, wet }; });
    for (const w of ['graze', 'move', 'look', 'lie', 'sit']) expect(r.what, w).toContain(w); for (const n of ['Eating', 'Walk', 'Lie']) expect(r.names, n).toContain(n); expect(r.jump).toBeLessThan(0.1); expect(r.far).toBeLessThan(46); expect(r.wet).toBe(0);
  }, 240000);
  it('100 days: both mobs keep to their own ground, whatever week it is', async () => {
    const r = await run((S, G) => { let far = 0, wet = 0; const spells = new Set(); for (let d = 1; d <= 100; d++) for (const id of ['mob1', 'mob2']) { const m = S.WALLABIES[id], [x, z] = S.MOBS[id].home; G.day = d; G.hour = 5 + d % 13; G.weather = d % 9 ? 'clear' : 'rain'; G.p.x = x + 50; G.p.z = z; m.at = null; __go(3); spells.add(S.spellOf(id)); for (const h of m.all) { far = Math.max(far, Math.hypot(h.w.x - x, h.w.z - z)); if (S.heightAt(h.w.x, h.w.z) < S.seaLevel()) wet++; } } return { far, wet, spells: spells.size }; }); expect(r.far).toBeLessThan(100); expect(r.wet).toBe(0); expect(r.spells).toBe(3);
  }, 240000);
});
describe('and you', () => {
  it('heads up, tap, tap, THUMP, and all three are gone; later they come back', async () => {
    const r = await run((S, G) => { __set(12, 17, 'home'); __go(3); const m = S.WALLABIES.mob1, start = m.mode + m.fear, seen = __come(8), names = new Set(); let least = 99, fast = 0; __go(6, k => { least = Math.min(least, ...k.all.map(h => h.w.near)); for (const h of k.all) { names.add(h.w.m.now().name); fast = Math.max(fast, h.w.v); } }); const gone = m.all.map(h => h.w.near); G.p.x = m.at[0]; G.p.z = m.at[1] + 24; const back = __go(60, k => !(k.mode === 'day' && k.all.every(h => h.what && h.what !== 'back'))); return { start, seen, names: [...names], gone, fast, back, at: m.all.map(h => Math.hypot(h.w.x - m.at[0], h.w.z - m.at[1])) }; });
    expect(r.start).toBe('day0'); expect(r.seen.slice(0, 4)).toEqual(['day0', 'day1', 'day2', 'thump3']); for (const n of ['Bound', 'Thump']) expect(r.names, n).toContain(n); for (const d of r.gone) expect(d).toBeGreaterThan(18); expect(r.fast).toBeGreaterThan(5); expect(r.back).toBeGreaterThan(14); expect(r.back).toBeLessThan(45); for (const d of r.at) expect(d).toBeLessThan(10);
  }, 240000);
  it('stand still at 12 metres, and they eat again', async () => { const r = await run((S) => { __set(12, 17, 'home'); __go(2); __come(12); const m = S.WALLABIES.mob1, was = m.fear; __go(12); return { was, fear: m.fear, mode: m.mode, eat: m.all.filter(h => ['graze', 'move', 'look', 'lick'].includes(h.what)).length }; }); expect(r).toEqual({ was: 2, fear: 0, mode: 'day', eat: 3 }); }, 240000);
  it('R.noAlive: they stand and graze, and nothing frightens them', async () => { const r = await run((S) => { S.R.noAlive = true; __set(12, 17, 'home'); const m = S.WALLABIES.mob1, was = m.all.map(h => h.w.x); __come(3); __go(3); S.R.noAlive = false; return { mode: m.mode, moved: m.all.some((h, i) => h.w.x !== was[i]) }; }); expect(r).toEqual({ mode: 'day', moved: false }); });
  it('the game is as it was: no errors, game 1\'s saves untouched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
