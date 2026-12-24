// The goanna in the running game (../ALIVE-PLAN.md, step 6).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true; G.p.x = -270; G.p.z = 262;
  window.__go = (secs, each, dt = 1 / 30) => { const Q = S.GOANNA; for (let t = 0; t < secs; t += dt) { G.hour += dt / 50; if (G.hour >= 24) { G.hour -= 24; G.day++; } R.t += dt; R.cinematic = false; S.updateGoanna(dt); R.cinematic = true; if (each && each(Q, t) === false) return t; } return secs; };
  window.__set = (day, hour, spell, x = -262, z = 262, w = 'clear') => { G.day = day; G.hour = hour; G.weather = w; G.weatherHrs = 99; G.p.x = x; G.p.z = z; G.p.y = S.heightAt(x, z); S.catchUp(); G.alive.who.goanna = { s: spell, d: day, n: 3, l: {} }; G.alive.used = {}; S.GOANNA.on = false; };
  /* __by(metres): you are suddenly so far from it */
  window.__by = d => { const w = S.GOANNA.w, a = Math.atan2(G.p.x - w.x, G.p.z - w.z); G.p.x = w.x + Math.sin(a) * d; G.p.z = w.z + Math.cos(a) * d; }; });
  await q.page.waitForFunction(() => { const S = window.__days2; __go(0.1); return !!S.GOANNA.w.m; }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('left alone', () => {
  it('a whole day: down its tree, sun, a long round, and up again. No jumps, no water', async () => {
    const r = await run((S, G) => { __set(40, 6.5, 'walk'); const what = [], names = new Set(), f = S.GOANNA.w; let x = null, jump = 0, wet = 0, far = 0; __go(14 * 50, Q => { const g = Q.w.g.position; if (x) jump = Math.max(jump, Math.hypot(g.x - x[0], g.y - x[1], g.z - x[2])); x = [g.x, g.y, g.z]; if (S.heightAt(f.x, f.z) < S.seaLevel()) wet++; far = Math.max(far, Math.hypot(f.x + 270, f.z - 288)); const k = Q.act === 'day' ? Q.what : Q.act; if (k && what[what.length - 1] !== k) what.push(k); names.add(Q.w.m.now().name); }); return { what, names: [...names], jump, wet, far, high: S.GOANNA.high, act: S.GOANNA.act }; });
    expect(r.what[0]).toBe('up'); expect(r.what[1]).toBe('down'); for (const w of ['sun', 'go', 'nose', 'climb']) expect(r.what, w).toContain(w); for (const n of ['Cling', 'Climb', 'Bask', 'Walk', 'Eating']) expect(r.names, n).toContain(n); expect(r.jump).toBeLessThan(0.16); expect(r.wet).toBe(0); expect(r.far).toBeLessThan(45); expect(r.act).toBe('up'); expect(r.high).toBeGreaterThan(3);
  }, 240000);
  it('100 days: it is always somewhere on its own ground', async () => { const r = await run((S, G) => { let far = 0; const acts = new Set(); for (let d = 1; d <= 100; d++) { G.day = d; G.hour = 4 + d % 15; G.weather = d % 7 ? 'clear' : 'rain'; G.p.x = -262; G.p.z = 262; S.GOANNA.on = false; __go(4); const w = S.GOANNA.w; far = Math.max(far, Math.hypot(w.x + 270, w.z - 288)); acts.add(S.GOANNA.act); } return { far, acts: [...acts] }; }); expect(r.far).toBeLessThan(45); expect(r.acts).toContain('up'); expect(r.acts).toContain('day'); }, 240000);
});
describe('and you', () => {
  it('8 metres: nothing. 4: it puffs up. 3: up the nearest tree, on the far side; you walk round, and so does it', async () => {
    const r = await run((S, G) => {
      __set(40, 9, 'spot'); const Q = S.GOANNA, p = G.p; __go(6); const out = {}; __by(8.5); __go(2); out.eight = [Q.act, Q.w.m.now().name]; __by(3.7); __go(2); out.four = [Q.act, Q.w.m.now().name]; __by(2.5); out.up = __go(20, () => !(Q.act === 'up' && Q.high > 2)); __go(1); const T = Q.tree, hid = () => { const a = Math.atan2(p.x - T.x, p.z - T.z) - Q.side; return Math.cos(a); };
      out.tree = T.t; out.gap = Math.hypot(Q.w.g.position.x - T.x, Q.w.g.position.z - T.z); p.x = T.x + 4; p.z = T.z; __go(5); out.side1 = hid(); p.x = T.x - 3; p.z = T.z + 3; __go(5); out.side2 = hid(); out.high = Q.high; p.x = T.x + 16; p.z = T.z; out.down = __go(40, () => Q.act !== 'day'); out.y = Q.w.g.position.y - S.heightAt(Q.w.x, Q.w.z); __go(1); out.y2 = Q.w.g.position.y - S.heightAt(Q.w.x, Q.w.z); return out; });
    expect(r.eight).toEqual(['day', 'Bask']); expect(r.four).toEqual(['puff', 'Threat']); expect(['ash', 'casuarina']).toContain(r.tree); expect(r.up).toBeLessThan(17); expect(r.gap).toBeGreaterThan(0.08); expect(r.gap).toBeLessThan(0.65); expect(r.side1).toBeLessThan(-0.8); expect(r.side2).toBeLessThan(-0.8); expect(r.high).toBeGreaterThan(2); expect(r.down).toBeGreaterThan(9); expect(r.down).toBeLessThan(30); expect(Math.abs(r.y2)).toBeLessThan(0.05);
  }, 240000);
  it('takes nothing, and touches nobody: your things and your health stay as they were', async () => { const r = await run((S, G) => { __set(40, 9, 'spot'); __go(2); G.esky = [{ id: 'barra' }]; const was = JSON.stringify([G.inv, G.esky, G.p.hp]); __by(1); __go(10); __by(0.5); __go(10); const now = JSON.stringify([G.inv, G.esky, G.p.hp]); G.esky = []; return was === now; }); expect(r).toBe(true); });
  it('the hens shout when it goes by', async () => { const r = await run((S, G) => { const R = S.R; __set(40, 11, 'walk'); __go(2); const Q = S.GOANNA; Q.w.put(-249, 262, 0); Q.act = 'day'; Q.k = 0; Q.what = 'go'; Q.stop = 3; __go(0.2); const at = !!R.goannaAt; S.HENS.shout = 0; R.cinematic = false; S.updateHens(1 / 30); R.cinematic = true; return { at, shout: S.HENS.shout > 1 }; }); expect(r).toEqual({ at: true, shout: true }); });
  it('the game is as it was: no errors, game 1\'s saves untouched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
