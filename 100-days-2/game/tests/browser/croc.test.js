// The croc after an attack (../ALIVE-PLAN.md, step 1): it always goes back to the water, never lies stuck on the shore, still warns
// afterwards, and nobody can stand on it or in it.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run(S => { S.R.noCrocs = true; }); });
afterAll(() => q && q.close());
const until = (fn, ms = 15000, arg) => page.waitForFunction(`(${fn})(window.__days2, window.__days2.G, ${JSON.stringify(arg)})`, { timeout: ms, polling: 60 });
/** stand on dry mud d metres from the water, near this croc, when it is out on its bank */
const beside = (id, d = 1, o = {}) => run((S, G, [id, d, o]) => {
  const R = S.R, c = S.CROCS.find(c => c.id === id); if (R.panel) S.closePanel(); S.stopFishing(); R.keys = {};
  for (let day = o.from || 1; day < 40; day++) for (let hour = 8; hour < 17; hour += 0.5) {
    if (S.crocAt(c, day, hour, S.tideAt(day, hour), 1) !== 'bank') continue; G.day = day; G.hour = hour;
    for (let r = 4; r < 24; r += 0.5) for (let a = -1.6; a < 1.7; a += 0.1) { const x = c.x + Math.cos(c.to + a) * r, z = c.z + Math.sin(c.to + a) * r; if (S.edgeAt(x, z) !== d || S.depthAt(x, z) > -0.08 || S.collide(x, z, 0.4)[0] !== x) continue; const p = G.p; p.x = x; p.z = z; p.y = R.ground = S.groundAt(x, z); p.vy = 0; p.yaw = Math.atan2(c.x - x, c.z - z); p.hp = p.food = p.water = p.rest = p.stam = 100; G.weather = 'clear'; G.weatherHrs = 99; return { x, z, day, hour }; }
  }
}, [id, d, o]);
const see = () => run((S, G) => { const C = S.CROC_NOW; return { act: C.act, mode: C.mode, dry: S.depthAt(C.x, C.z) < 0.4, d: Math.hypot(C.x - G.p.x, C.z - G.p.z), id: C.c && C.c.id, x: C.x, z: C.z }; });
const attack = () => run(S => { S.R.noCrocs = false; S.CROC_NOW.calm = 0; S.CROC_NOW.w = { m: 1, said: 3, t: 5.7 }; });

/** let the croc live for so many seconds, all at once: the game's own steps, 30 a second, with the clock going on. Returns what it did: [[mode, from second], ...] */
const live = (secs, o = {}) => run((S, G, [secs, o]) => {
  const C = S.CROC_NOW, out = [], cine = S.R.cinematic; let last = '', dry = 0, most = 0, low = 99; S.R.cinematic = false;
  for (let t = 0; t < secs; t += 1 / 30) { G.hour += (o.clock || 1) / 1500; if (G.hour >= 24) { G.hour -= 24; G.day++; } S.updateCrocs(1 / 30, true); if (C.mode !== last) { last = C.mode; out.push([last, +t.toFixed(1)]); } const d = S.depthAt(C.x, C.z); if (d < 0.35 && C.mode !== 'bank' && C.mode !== 'haul') { dry += 1 / 30; most = Math.max(most, dry); } else dry = 0; low = Math.min(low, d); }
  S.R.cinematic = cine; return { did: out, stuck: +most.toFixed(1), mode: C.mode, depth: S.depthAt(C.x, C.z), low, c: C.c && C.c.id };
}, [secs, o]);

describe('after an attack', () => {
  it('it comes from the water, holds, goes back in within 15 seconds, sinks, comes up later, and basks again when the hour is right', async () => {
    for (const id of ['trevor', 'beryl', 'princess']) {
      const b = await beside(id, 2); expect(b).toBeTruthy(); await wait(700);
      const s = await run((S, G) => { const C = S.CROC_NOW; C.w = { m: 1, said: 3, t: 7 }; S.crocStrike(); const at = { depth: S.depthAt(C.x, C.z), d: Math.hypot(C.x - G.p.x, C.z - G.p.z), edge: S.edgeAt(C.x, C.z), mode: C.mode }; return at; });
      const after = await live(60); expect(s.d, id).toBeCloseTo(3.9, 1); expect(s.edge, id).toBeLessThanOrEqual(3); expect(after.did[0][0], id).toBe('strike'); expect(after.stuck, id).toBeLessThan(15);
      const wet = after.did.find(q => q[0] === 'water'), under = after.did.find(q => q[0] === 'sink'), up = after.did.find(q => q[0] === 'water' && q[1] > under[1]); expect(wet[1], id).toBeLessThan(15); expect(up[1] - under[1], id).toBeGreaterThanOrEqual(19.9); expect(up[1] - under[1], id).toBeLessThan(41);
      await wait(2500); await run((S, G) => { if (S.R.panel) { S.R.panelOnClose = null; S.closePanel(); } S.R.cinematic = false; document.getElementById('fade').style.opacity = 0; S.R.invuln = 4; });
    }
    await run((S, G, b) => { const c = S.CROCS.find(c => c.id === 'princess'), s = S.POIS.find(p => p.id === 'crocsignprincess'), k = 1.7; S.R.noCrocs = true; G.p.x = c.x + (s.x - c.x) * k; G.p.z = c.z + (s.z - c.z) * k; });
    const later = await run((S, G) => { const c = S.CROCS.find(c => c.id === 'princess'); for (let d = 1; d < 30; d++) for (let h = 8; h < 14; h += 0.5) if ([0, 0.5, 1, 1.5, 2, 2.5].every(k => S.crocAt(c, d, h + k, S.tideAt(d, h + k), 1) === 'bank')) { G.day = d; G.hour = h; S.CROC_NOW.out = {}; return true; } }); expect(later).toBe(true);
    await run((S, G) => { const C = S.CROC_NOW; S.updateCrocs(0.3, true); S.R.noAlive = false; }); const t = await live(100); expect(t.mode).toBe('bank'); expect(t.stuck).toBeLessThan(15);
  }, 240000);
  it('one that came up beside you, on Normal, with the last save close by: crocs still live and warn afterwards', async () => {
    // wading, more than 28 metres from the nearest croc, with dry ground beside you
    const at = await run((S, G) => {
      G.diff = undefined; S.R.noCrocs = true; for (const c of S.CROCS) for (let day = 2; day < 20; day++) for (const hour of [9, 12, 15]) { const tide = S.tideAt(day, hour); G.day = day; G.hour = hour; if (S.crocAt(c, day, hour, tide, 1) === 'away') continue;
        for (let r = 34; r < 60; r += 3) for (let a = 0; a < 6.28; a += 0.2) { const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, k = S.depthAt(x, z); if (k < 0.4 || k > 1 || !S.crocWater(x, z)) continue; for (let e = 0; e < 6.28; e += 0.5) { const X = x + Math.cos(e) * 9, Z = z + Math.sin(e) * 9; if (S.depthAt(X, Z) < -0.1 && S.edgeAt(X, Z) >= 4 && Math.hypot(X - c.x, Z - c.z) > 32 && S.collide(X, Z, 0.4)[0] === X) return { id: c.id, x, z, X, Z }; } } }
    }); expect(at).toBeTruthy(); const stand = (x, z) => run((S, G, [x, z]) => { const p = G.p; p.x = x; p.z = z; p.y = S.R.ground = S.groundAt(x, z); p.vy = 0; p.hp = p.food = p.water = p.rest = p.stam = 100; G.weather = 'clear'; G.weatherHrs = 99; }, [x, z]);
    await stand(at.X, at.Z); await wait(600); await run(S => S.saveGame()); await stand(at.x, at.z); await wait(500);
    await run(S => { S.R.noCrocs = false; S.CROC_NOW.calm = 0; S.CROC_NOW.w = { m: 0.54, said: 1, t: 0 }; }); await until(S => S.CROC_NOW.lurk, 9000); await run(S => { S.CROC_NOW.w = { m: 1, said: 3, t: 5.7 }; });
    await until(S => S.R.cinematic, 9000); await wait(250); await q.shot('croc-attack'); await until(S => S.R.panel === 'msg', 9000); await wait(300); await run(S => S.closePanel()); await until(S => !S.R.cinematic, 5000); await run(S => { S.R.noCrocs = true; }); await wait(900);
    expect((await see()).id).toBeTruthy(); expect(await run((S, G) => !S.CROC_NOW.lurk)).toBe(true); await stand(at.x, at.z); await wait(400); await run(S => { S.R.noCrocs = false; S.CROC_NOW.calm = 0; S.CROC_NOW.w = { m: 0.28, said: 0, t: 0 }; }); await until(S => S.CROC_NOW.w.said >= 1, 15000); await until(S => !S.R.cinematic, 100); await run(S => { S.R.noCrocs = true; S.CROC_NOW.w = { m: 0, said: 0, t: 0 }; });
  }, 240000);
  it('on Easy, waking up right beside it: it is not left lying there', async () => {
    await beside('trevor', 2); await run((S, G) => { G.diff = 'easy'; G.spawn = { x: G.p.x, z: G.p.z }; }); await wait(600); await attack(); await until(S => S.R.panel === 'msg', 9000); await wait(300); await run((S, G) => { S.closePanel(); delete G.diff; S.R.noCrocs = true; }); await until(S => !S.R.cinematic, 5000);
    await wait(600); expect((await live(40)).stuck).toBeLessThan(15); await run((S, G) => { G.spawn = null; });
  }, 240000);
});

describe('the tide', () => {
  it('goes out under a floating one, and it follows the water', async () => {
    await run((S, G) => { S.R.noCrocs = true; const c = S.CROCS.find(c => c.id === 'trevor'); let hi = -9, at; for (let d = 2; d < 17; d++) for (let h = 0; h < 6; h += 0.25) { const t = S.tideAt(d, h); if (t > hi && S.crocAt(c, d, h, t, 1) !== 'away' && S.crocAt(c, d, 12, -1, 1) !== 'away') { hi = t; at = [d, h]; } } G.day = at[0]; G.hour = at[1]; const s = S.POIS.find(p => p.id === 'crocsigntrevor'); G.p.x = s.x; G.p.z = s.z; }); await wait(900);
    const put = await run((S, G) => { const C = S.CROC_NOW; let best = 9; const x0 = C.x, z0 = C.z; for (let r = 0; r < 26; r += 0.5) for (let a = 0; a < 6.3; a += 0.2) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, k = S.depthAt(x, z); if (k > 0.46 && k < best && S.crocWater(x, z)) { best = k; C.x = x; C.z = z; } } return [C.mode, best]; }); expect(put[0]).toBe('water'); expect(put[1]).toBeLessThan(0.8);
    const t = await live(290); expect(t.low).toBeGreaterThan(-0.6); expect(t.stuck).toBeLessThan(15); if (t.mode === 'water' || t.mode === 'sink') expect(t.depth).toBeGreaterThan(0.35);
  }, 240000);
});

describe('it is solid', () => {
  it('walk at it and jump at it from eight sides: you never stand on it or in it', async () => {
    const r = await run(async (S, G) => {
      const C = S.CROC_NOW, R = S.R, p = G.p, w = ms => new Promise(r => setTimeout(r, ms)), out = []; R.noCrocs = true; const c = S.CROCS.find(c => c.id === 'beryl'); for (let d = 1; d < 40; d++) for (let h = 8; h < 17; h += 0.5) if (S.crocAt(c, d, h, S.tideAt(d, h), 1) === 'bank') { G.day = d; G.hour = h; d = 99; break; }
      p.x = c.x - 16; p.z = c.z; await w(700); R.crocHold = true;   // (it stays on its bank for this)
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * 6.2832; p.x = C.x + Math.sin(a) * 4.6; p.z = C.z + Math.cos(a) * 4.6; p.y = R.ground = S.groundAt(p.x, p.z); p.vy = 0; p.yaw = Math.atan2(p.x - C.x, p.z - C.z); let least = 99, high = -9; R.keys = { KeyW: true, Space: i % 2 === 1 };
        for (let t = 0; t < 22; t++) { await w(50); const dx = p.x - C.x, dz = p.z - C.z, along = dx * Math.sin(C.yaw) + dz * Math.cos(C.yaw), side = Math.abs(dx * Math.cos(C.yaw) - dz * Math.sin(C.yaw)); if (Math.abs(along) < 1.2 * c.big) least = Math.min(least, side); high = Math.max(high, p.y - S.groundAt(p.x, p.z)); } R.keys = {}; out.push(+least.toFixed(2)); await w(250); if (p.y - S.heightAt(p.x, p.z) > 0.3) out.push('stood on it');
      } R.crocHold = false; return out;
    }); for (const v of r) expect(v).toBeGreaterThan(0.35); await q.shot('croc-solid');
  }, 240000);
  it('a save from before this wakes up in the middle of everyone\'s week; a broken one too; and it takes little room', async () => {
    const r = await run((S, G) => { const was = G.alive, day = G.day, out = []; for (const old of [undefined, {}, { v: 1, who: null, sky: 'x' }]) { G.alive = old; if (old === undefined) S.mergeSave(G); G.day = 45; S.spellOf('kevin'); out.push([S.CROCS.filter(c => G.alive.who[c.id]).length, ...Object.values(G.alive.who).map(q => 45 - q.d)]); } const size = JSON.stringify(G.alive).length; G.day = day; G.alive = was; return [out, size, S.CROCS.length]; });
    for (const [crocs, ...q] of r[0]) { expect(crocs).toBe(r[2]); expect(Math.max(...q)).toBeGreaterThan(0); expect(Math.min(...q)).toBeGreaterThanOrEqual(0); } expect(r[1]).toBeLessThan(1500); expect(r[2]).toBeGreaterThan(5);
  });
  it('nothing went wrong, and game 1 was never touched', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
