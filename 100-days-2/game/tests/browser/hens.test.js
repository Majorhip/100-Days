// Mags' hens in the running game (../ALIVE-PLAN.md, step 6).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true; G.p.x = -244; G.p.z = 262;
  window.__go = (secs, each, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { G.hour += dt / 50; if (G.hour >= 24) { G.hour -= 24; G.day++; } R.t += dt; R.cinematic = false; S.updateHens(dt); R.cinematic = true; if (each && each(S.HENS.hens, t) === false) return t; } return secs; };
  window.__set = (day, hour, spell, x = -244, z = 262, w = 'clear') => { G.day = day; G.hour = hour; G.weather = w; G.weatherHrs = 99; G.p.x = x; G.p.z = z; G.p.y = S.heightAt(x, z); S.catchUp(); G.alive.who.hens = { s: spell, d: day, n: 3, l: {} }; S.HENS.fed = -999; for (const h of S.HENS.hens) { h.act = 'day'; h.what = null; h.rest = 0; } }; });
  await q.page.waitForFunction(() => { const S = window.__days2; __go(0.1); return S.HENS.hens.every(h => h.w.m); }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('their day', () => {
  it('up, scratch, peck, dust, and to bed on the rail; always in the yard, never a jump', async () => {
    const r = await run((S, G) => { __set(12, 5.5, 'laying', -252, 262); const seen = new Set(), names = new Set(), was = S.HENS.hens.map(h => [h.w.x, h.w.z]); let jump = 0, far = 0; __go(14.2 * 50, l => l.forEach((h, i) => { jump = Math.max(jump, Math.hypot(h.w.x - was[i][0], h.w.z - was[i][1])); was[i] = [h.w.x, h.w.z]; far = Math.max(far, Math.hypot(h.w.x - S.YARD.x, h.w.z - S.YARD.z)); seen.add(h.what); names.add(h.w.m.now().name); })); return { seen: [...seen], names: [...names], jump, far, up: S.HENS.hens.map(h => h.w.up), what: S.HENS.hens.map(h => h.what) }; });
    for (const w of ['roost', 'scratch', 'peck', 'dust', 'nest']) expect(r.seen, w).toContain(w); for (const n of ['Walk', 'Scratch', 'Eating', 'Dust', 'Roost']) expect(r.names, n).toContain(n); expect(r.jump).toBeLessThan(0.09); expect(r.far).toBeLessThan(6); expect(r.what).toEqual(['roost', 'roost', 'roost']); for (const u of r.up) expect(u).toBeCloseTo(0.42, 2);
  }, 240000);
  it('one egg a day while they lay, in the box from half past eight; taken, it is gone until tomorrow, also after loading', async () => {
    const r = await run((S, G) => { const poi = S.POIS.find(p => p.id === 'henegg'); __set(20, 8, 'laying'); __go(0.1); const early = poi.on(); G.hour = 9; __go(0.1); const there = poi.on(), n = S.inv('egg'); poi.act(); __go(0.1); const gone = poi.on(), got = S.inv('egg') - n; S.saveGame(); const kept = S.readSave().alive.egg; __set(21, 9, 'laying'); __go(0.1); const next = poi.on(); __set(22, 9, 'broody'); __go(0.1); return { early, there, gone, got, kept, next, broody: poi.on() }; });
    expect(r).toEqual({ early: false, there: true, gone: false, got: 1, kept: 20, next: true, broody: false });
  });
  it('the broody one stays on her eggs, day and night', async () => { const r = await run((S) => { __set(12, 9, 'broody'); __go(30); const h = S.HENS.hens[2]; let left = 0; __go(80, () => { if (h.what !== 'nest') left++; }); return { left, name: h.w.m.now().name, look: h.poi.on() }; }); expect(r).toEqual({ left: 0, name: 'Broody', look: true }); });
  it('rain: a cross row under the coop', async () => { const r = await run((S) => { __set(12, 10, 'laying', -244, 262, 'rain'); __go(35); return S.HENS.hens.map(h => [h.what, Math.hypot(h.w.x - S.COOP.x, h.w.z - S.COOP.z)]); }); for (const [w, d] of r) { expect(w).toBe('row'); expect(d).toBeLessThan(1.1); } });
});
describe('and you', () => {
  it('grain: they come running, and soon have had enough', async () => { const r = await run((S) => { __set(12, 9.5, 'moult'); __go(4); S.feedHens(); let ran = false; __go(9, l => { if (l.some(h => h.w.m.now().name === 'Gallop')) ran = true; }); const at = S.HENS.hens.map(h => Math.hypot(h.w.x - S.HEN_AT.feed[0], h.w.z - S.HEN_AT.feed[1])), eat = S.HENS.hens.filter(h => h.w.m.now().name === 'Eating').length; S.feedHens(); const again = S.HENS.hens.map(h => h.t < 1); __go(25); return { ran, at, eat, again, act: S.HENS.hens.map(h => h.act) }; }); expect(r.ran).toBe(true); for (const d of r.at) expect(d).toBeLessThan(1.1); expect(r.eat).toBeGreaterThan(1); expect(r.again).toEqual([false, false, false]); expect(r.act).not.toContain('grain'); });
  it('they walk off when you come; the cross one doesn\'t', async () => {
    const r = await run((S, G) => { __set(12, 9.5, 'moult'); __go(6); const [a, b] = S.HENS.hens; G.p.x = b.w.x + 1; G.p.z = b.w.z; const d0 = Math.hypot(b.w.x - G.p.x, b.w.z - G.p.z); __go(4); const d1 = Math.hypot(b.w.x - G.p.x, b.w.z - G.p.z); __set(12, 9.5, 'moult'); a.act = 'day'; G.p.x = a.w.x + 1.8; G.p.z = a.w.z; __go(2); const name = a.w.m.now().name, say = a.poi.on(); G.p.x -= 9; __go(3); return { d0, d1, name, say, act: a.act }; }); expect(r.d1).toBeGreaterThan(r.d0 + 0.6); expect(r.name).toBe('Threat'); expect(r.say).toBe(true); expect(r.act).toBe('day');
  });
  it('while the story has one of them in the loft, she isn\'t here', async () => { const r = await run((S) => { __set(74, 9.5, 'laying'); __go(1); const a = S.HENS.hens[0].w, was = a.g.visible; S.SCOUT.loft = { x: 0, y: 0, z: 0, yaw: 0 }; __go(1); const now = [a.g.visible, S.HENS.hens[1].w.g.visible]; S.SCOUT.loft = null; __go(1); return { was, now, back: a.g.visible }; }); expect(r).toEqual({ was: true, now: [false, true], back: true }); });
  it('Scout wants to play, and never catches one', async () => { const r = await run((S, G) => { const D = S.SCOUT; __set(12, 9.5, 'moult'); __go(3); G.alive.who.scout = { s: 'shadow', d: 12, n: 3, l: {} }; const b = S.HENS.hens[1].w; S.moveScout({ x: b.x - 3, z: b.z + 1 }); G.p.x = b.x - 4; let bow = false, least = 9; for (let t = 0; t < 14; t += 1 / 30) { S.R.cinematic = false; S.updateScout(1 / 30); S.R.cinematic = true; __go(1 / 60); if (D.m.now().name === 'Bow') bow = true; for (const h of S.HENS.hens) least = Math.min(least, Math.hypot(h.w.x - D.x, h.w.z - D.z)); } return { bow, least }; }); expect(r.bow).toBe(true); expect(r.least).toBeGreaterThan(0.35); });
  it('the game is as it was: no errors, game 1\'s saves untouched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
