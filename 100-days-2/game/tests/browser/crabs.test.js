// The mud crabs and their burrows in the running game, and the one in the pot (../ALIVE-PLAN.md, step 7).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN, wait } from './browser.js';

let q, run;
beforeAll(async () => { q = await player(); ({ run } = q); await q.begin(); await run((S, G) => { const R = S.R; R.noCrocs = true; R.cinematic = true; G.p.x = -330; G.p.z = -110;
  window.__go = (secs, each, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) { G.hour += dt / 50; if (G.hour >= 24) { G.hour -= 24; G.day++; } R.t += dt; R.cinematic = false; S.updateCrabs(dt); R.cinematic = true; if (each && each(t) === false) return t; } return secs; };
  /* __low(day, spell): the middle of the day's lowest tide; and somewhere near a burrow, so far from it */
  window.__low = (day, spell, plus = 0) => { let b = 9, h0 = 12; for (let h = 7; h < 18; h += 0.1) { const y = S.tideAt(day, h); if (y < b) { b = y; h0 = h; } } G.day = day; G.hour = h0 + plus; G.weather = 'clear'; G.weatherHrs = 99; S.catchUp(); G.alive.who.crabs = { s: spell, d: day, n: 3, l: {} }; };
  window.__near = (i, d) => { const C = S.CRABS, c = C.all[i], w = c.w, a = c.h.out; G.p.x = w.x + Math.sin(a) * d; G.p.z = w.z + Math.cos(a) * d; G.p.y = S.heightAt(G.p.x, G.p.z); };
  /* __at(d): beside a burrow with nothing in the way, d metres from its door, and its crab at the door */
  window.__at = d => { const C = S.CRABS, h = window.__hole = window.__hole || (() => { for (let i = -34; i < -14; i++) for (let j = -20; j < 4; j++) { const h = S.burrow(i, j); if (h && !S.moults(h.id, 'moulting') && [2, 4, 6].every(r => { const x = h.x + Math.sin(h.out) * r, z = h.z + Math.cos(h.out) * r, c = S.collide(x, z, 0.4); return Math.hypot(c[0] - x, c[1] - z) < 0.01 && S.heightAt(x, z) > -0.2; })) return h; } })();
    G.p.x = h.x + Math.sin(h.out) * (d + 0.34); G.p.z = h.z + Math.cos(h.out) * (d + 0.34); G.p.y = S.heightAt(G.p.x, G.p.z); C.t = 0; for (const c of C.all) c.h = null; __go(0.1); const c = C.all.find(c => c.h === h); S.crabHome(c, h); c.act = 'door'; c.k = 0; c.left = 20; c.w.hide = false; c.w.put(h.x + Math.sin(h.out) * 0.34, h.z + Math.cos(h.out) * 0.34); c.look = h.out; window.__c = c; return c; }; __low(40, 'feeding'); __go(0.2); });
  await q.page.waitForFunction(() => { const S = window.__days2; __go(0.1); return S.CRABS.all.length === 2 && S.CRABS.all.some(c => c.w.m); }, { timeout: 20000, polling: 200 }); await run(() => { __at(8); }); await q.page.waitForFunction(() => { __go(0.1); return !!__c.w.m; }, { timeout: 20000, polling: 200 }); }, 240000);
afterAll(() => q && q.close());

describe('the burrows', () => {
  it('are always in the same places: on mud that dries at low tide, never where a croc comes out, never inside a tree', async () => {
    const r = await run(S => { let n = 0, bad = 0; for (let i = -50; i < -6; i++) for (let j = -32; j < 14; j++) { const h = S.burrow(i, j); if (!h) continue; n++; const c = S.collide(h.x, h.z, 0.5); if (h.y < 0 || h.y > 1.1 || S.spotAt(h.x, h.z) !== 'mangrove' || Math.hypot(c[0] - h.x, c[1] - h.z) > 0.03 || S.CROCS.some(q => Math.hypot(q.x - h.x, q.z - h.z) < 40)) bad++; } return { n, bad }; }); expect(r.bad).toBe(0); expect(r.n).toBeGreaterThan(120);
  });
});
describe('and you', () => {
  it('6 metres: nothing. 4.5: eyes. 3: claws, for as long as before; and then it is down its hole, and it always gets there', async () => {
    const r = await run((S, G) => { __low(40, 'feeding'); S.R.noAlive = true; const c = __at(7), out = {}; __go(1); out.far = [c.act, c.w.m.now().name]; __near(S.CRABS.all.indexOf(c), 4.5); __go(1); out.eyes = [c.act, c.w.m.now().name]; __near(S.CRABS.all.indexOf(c), 2.9); __go(0.5); out.claws = [c.act, c.w.m.now().name, S.sights().some(s => s.id === 'crab' && s.doing === 'claws')]; const names = new Set(); let jump = 0, x = [c.w.x, c.w.z]; out.t = __go(8, () => { names.add(c.w.m.now().name); jump = Math.max(jump, Math.hypot(c.w.x - x[0], c.w.z - x[1])); x = [c.w.x, c.w.z]; return c.act !== 'in'; }); out.jump = jump; out.names = [...names]; out.hole = c.w.far(c.h.x, c.h.z); __go(0.1); out.gone = !c.w.g.visible; S.R.noAlive = false; return out; });
    expect(r.far).toEqual(['door', 'Idle']); expect(r.eyes[1]).toBe('Alert'); expect(r.claws).toEqual(['claws', 'Threat', true]); expect(r.t).toBeGreaterThan(1.3); expect(r.t).toBeLessThan(5); expect(r.jump).toBeLessThan(0.08); expect(r.names.some(n => /^Gallop/.test(n))).toBe(true); expect(r.hole).toBeLessThan(0.2); expect(r.gone).toBe(true);
  });
  it('it never vanishes in the open: from anywhere it is, it goes down its hole or into the mud', async () => {
    const r = await run((S, G) => { const out = []; for (let k = 0; k < 16; k++) { const s = ['feeding', 'moving'][k % 2]; __low(41, s); const c = __at(9), h = c.h, a = h.out + (k - 8) * 0.12, l = k % 2 ? 6.5 : 1.8; let x = h.x + Math.sin(a) * l, z = h.z + Math.cos(a) * l; if (!c.w.free(x, z)) continue; c.w.put(x, z); c.act = 'eat'; c.left = 9; G.p.x = x + Math.sin(a) * 2.8; G.p.z = z + Math.cos(a) * 2.8; let seen = 0, lost = false; __go(14, () => { const v = c.w.g.visible && !c.w.hide; if (seen && !v && c.w.far(h.x, h.z) > 0.35) lost = true; seen = v; }); out.push([s, c.act, lost]); } return out; });
    expect(r.length).toBeGreaterThan(8); for (const [s, act, lost] of r) { expect(lost).toBe(false); expect(['in', 'buried', 'up', 'down', 'walk', 'door', 'eat', 'claws', 'run'], act).toContain(act); } expect(r.some(([, a]) => a === 'in')).toBe(true); expect(r.some(([, a]) => a === 'buried')).toBe(true);
  }, 240000);
  it('go away, and it comes out again by itself, sideways; each one takes its own time', async () => {
    const r = await run((S, G) => { __low(40, 'feeding', -0.5); const c = __at(2.8); __go(6); const was = c.act; __near(S.CRABS.all.indexOf(c), 7); G.p.x += 0; const real = S.CRABS; const t = __go(90, () => c.act !== 'door'); return { was, t, act: c.act, high: c.w.g.position.y - S.heightAt(c.w.x, c.w.z) }; }); expect(r.was).toBe('in'); expect(r.act).toBe('door'); expect(r.t).toBeGreaterThan(5); expect(Math.abs(r.high)).toBeLessThan(0.03);
  });
  it('left alone it is still most of the time, eats now and then, keeps close to home, and goes sideways', async () => {
    const r = await run((S, G) => { __low(40, 'feeding', -2.4); const c = __at(8), h = c.h; let far = 0, still = 0, n = 0, side = 0, fwd = 0; const names = new Set(); let x = null; __go(200, () => { if (c.h !== h) return false; n++; const nm = c.w.m.now().name; names.add(nm); if (nm !== 'Walk' && nm !== 'WalkR') still++; far = Math.max(far, c.w.far(h.x, h.z)); if (x && c.act === 'walk') { const dx = c.w.x - x[0], dz = c.w.z - x[1], a = c.w.g.rotation.y; side += Math.abs(dx * Math.cos(a) - dz * Math.sin(a)); fwd += Math.abs(dx * Math.sin(a) + dz * Math.cos(a)); } x = [c.w.x, c.w.z]; }); return { far, still: still / n, names: [...names], side, fwd }; });
    expect(r.far).toBeLessThan(3); expect(r.still).toBeGreaterThan(0.6); expect(r.names).toContain('Eating'); expect(r.side).toBeGreaterThan(1); expect(r.side).toBeGreaterThan(r.fwd * 5);
  }, 240000);
  it('100 days: never more than two, always near their holes, never deep; an old shell at the door in the weeks they change', async () => {
    const r = await run((S, G) => { let far = 0, deep = 0, shells = 0, seen = 0; for (let d = 1; d <= 100; d++) { G.day = d; G.hour = 5 + d * 7 % 16; G.weather = 'clear'; S.catchUp(); const h = __hole; G.p.x = h.x + 9; G.p.z = h.z; for (const c of S.CRABS.all) c.h = null; S.CRABS.t = 0; __go(3); if (S.spellOf('crabs') === 'moulting') shells = Math.max(shells, S.CRABS.shells.filter(m => m.visible).length); else if (S.CRABS.shells.some(m => m.visible)) shells = -99; for (const c of S.CRABS.all) if (c.h && c.w.g && c.w.g.visible) { seen++; far = Math.max(far, c.w.far(c.h.x, c.h.z)); deep = Math.max(deep, S.depthAt(c.w.x, c.w.z)); } } return { far, deep, shells, seen, n: S.CRABS.all.length }; });
    expect(r.n).toBe(2); expect(r.far).toBeLessThan(8); expect(r.deep).toBeLessThan(0.62); expect(r.shells).toBeGreaterThan(0); expect(r.seen).toBeGreaterThan(25);
  }, 240000);
});
describe('a pot you lift', () => {
  it('up it comes, with one real crab in it, claws up; and then the list, with the same rules as before', async () => {
    await run((S, G) => { const R = S.R; __low(40, 'feeding'); G.p.x = -221; G.p.z = -60; G.p.y = S.heightAt(-221, -60); G.pots = [{ x: G.p.x + 2, z: G.p.z, day: 38, hour: 1 }]; Math.__r = Math.random; Math.random = () => 0.4; R.cinematic = false; S.potFloats(); S.POT_FLOATS[0].o.act(); Math.random = Math.__r; }); await wait(1500);
    const mid = await run((S, G) => ({ panel: S.R.panel, pot: S.CRABS.potMesh.visible, crab: !!S.CRABS.potCrab && S.CRABS.potCrab.g.visible, act: S.CRABS.potCrab && S.CRABS.potCrab.now().name, still: G.pots.length, again: S.POT_FLOATS[0].o.on(), save: JSON.stringify(G.pots[0]) })); expect(mid).toMatchObject({ panel: null, pot: true, crab: true, act: 'Threat', still: 1, again: false }); expect(mid.save).not.toMatch(/up/);
    await q.page.waitForFunction(() => window.__days2.R.panel === 'msg', { timeout: 15000 }); expect(await run((S, G) => ({ n: G.pots.length, pot: S.CRABS.potMesh.visible, rows: document.querySelectorAll('.crab').length > 0 }))).toEqual({ n: 0, pot: false, rows: true }); await run(S => { S.R.panelOnClose = null; S.closePanel(); S.R.cinematic = true; });
  }, 240000);
  it('the game is as it was: no errors, game 1\'s saves untouched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
