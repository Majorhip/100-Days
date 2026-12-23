// The townspeople in the running game (../ALIVE-PLAN.md, step 3): they walk, never through a wall; the shops always answer; stories come first.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, run, page;
beforeAll(async () => { q = await player(); ({ run, page } = q); await q.begin(); await run((S, G) => { S.R.noCrocs = true;
  window.__at = (day, hour, x, z, w = 'clear') => { const p = G.p; G.day = day; G.hour = hour; G.weather = w; G.weatherHrs = 99; p.x = x; p.z = z; p.y = S.R.ground = S.groundAt(x, z); p.held = 'hands'; };
  /* the people's time goes on, and the clock with it (a panel would hold them still) */
  window.__folk = (secs, each, dt = 1 / 20) => { const was = S.R.panel; S.R.panel = null; let t = 0; for (; t < secs; t += dt) { G.hour += dt / 50; S.R.t += dt; S.updateTown(dt); if (each && each(t) === false) break; } S.R.panel = was; return t; };
  window.__new = () => { for (const k in S.FOLK_NOW) S.FOLK_NOW[k].off = true; }; S.R.panel = 'x'; }); });
afterAll(() => q && q.close());

describe('the paths', () => {
  it('every path outside is clear of walls, posts, crates and water', async () => {
    const r = await run(S => { const out = []; for (const l of S.PATHS) { const [a, b] = l.split(' ').map(S.stopAt); if (a.in || b.in) continue; const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.2); for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n, c = S.collide(x, z, 0.28), dry = S.heightAt(x, z) > 0.3 || S.DECKS.some(d => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1); if (Math.hypot(c[0] - x, c[1] - z) > 0.02 || !dry) { out.push(l + ' ' + x.toFixed(1) + ' ' + z.toFixed(1)); break; } } } return out; }); expect(r).toEqual([]);
  });
  const week = (from, w) => run((S, G, a) => {
    const F = S.FOLK_NOW, out = [], been = {}, was = {}; let top = 0; for (let day = a.from; day < a.from + 7; day++) {
      const wet = a.w === 'wet' && day % 3 === 0; __at(day, 5.3, -222, 326, wet ? 'rain' : 'clear'); __folk(15.2 * 50, t => {
        if (a.w === 'wet' && t > 300 && t < 300.06) G.weather = G.weather === 'rain' ? 'clear' : day % 2 ? 'storm' : 'rain';
        for (const id in F) { const f = F[id]; if (!f.path.length) (been[id] = been[id] || new Set()).add(f.at); const p = was[id]; if (p) { const v = Math.hypot(f.x - p[0], f.z - p[1]) * 10; if (t > 0.2) top = Math.max(top, v); } was[id] = [f.x, f.z]; const inside = S.stopAt(f.from).in || f.path.length && S.stopAt(f.path[0]).in || S.stopAt(f.at).in; if (!inside) { const c = S.collide(f.x, f.z, 0.2); if (Math.hypot(c[0] - f.x, c[1] - f.z) > 0.03 && out.length < 9) out.push([id, day, G.hour.toFixed(2), f.x.toFixed(1), f.z.toFixed(1)].join(' ')); } }
      }, 1 / 10); } return { out, top, been: Object.fromEntries(Object.entries(been).map(([k, v]) => [k, v.size])), home: Object.values(F).every(f => f.inside && f.act === 'home') };
  }, { from, w });
  for (const [n, from, w] of [['a dry week', 8, 'dry'], ['a wet week', 64, 'wet'], ['a week with a cup and a Sunday', 15, 'dry']]) it('nobody goes through a wall or jumps in ' + n, async () => { const r = await week(from, w); expect(r.out).toEqual([]); expect(r.top).toBeLessThan(2.2); for (const id in r.been) expect(r.been[id], id).toBeGreaterThan(3); expect(r.home).toBe(true); }, 90000);
});

describe('the shops', () => {
  const FRONT = { coop: [-229.3, 227], bait: [-214.9, 226], shed: [-217.8, 244.0], ranger: [-227.6, 244.5], museum: [-229.5, 256.5] };
  it('E at the counter works at every open hour, wherever its keeper is', async () => {
    const r = await run((S, G, FRONT) => { const bad = []; let away = 0; for (const day of [5, 3]) for (let h = 5.5; h < 21; h += 0.5) { __at(day, h, -222, 300); __new(); __folk(0.2); for (const id in FRONT) { const [x, z] = FRONT[id], open = S.placeOpen(id); __at(day, h, x, z); const f = S.FOLK_NOW[id]; if (open && !f.inside && f.at !== id) away++; S.R.panel = null; S.visit(id); const said = S.R.panel; if (S.R.panel) { if (S.R.panel === 'dialog') S.R.sayEnd ? S.R.sayEnd() : S.closePanel(); else S.closePanel(); } if (open !== !!said) bad.push([day, h, id, open, said].join(' ')); f.called = 0; } } S.R.panel = 'x'; return { bad, away }; }, FRONT); expect(r.bad).toEqual([]); expect(r.away).toBeGreaterThan(20);
  }, 60000);
  it('called from the counter, they walk back to it', async () => { const r = await run((S, G) => { __at(5, 9.2, -222, 300); __new(); __folk(20); const f = S.FOLK_NOW.coop, was = f.at; __at(5, G.hour, -229.3, 227); S.R.folkCalled('coop'); const t = __folk(58, () => !(f.at === 'coop' && !f.path.length)); return [was, f.at, t < 57]; }); expect(r).toEqual(['j3', 'coop', true]); });
  it('out in the street you can talk to them too, and the prompt says so', async () => {
    await run((S, G) => { __at(5, 10.7, -222, 300); __new(); __folk(14); const f = S.FOLK_NOW.shed; G.p.x = f.x + 0.3; G.p.z = f.z + 1.8; G.p.y = S.groundAt(G.p.x, G.p.z); G.p.yaw = 0.15; G.p.pitch = -0.2; S.R.panel = null; }); await wait(400); const t = await page.$eval('#prompt', e => e.textContent); expect(t).toMatch(/Talk to Nev/); await run(S => { S.R.panel = 'x'; });
  });
});

describe('you', () => {
  it('stand in their way: they stop and look, then go round you, and you are never inside them', async () => {
    const r = await run((S, G) => { __at(5, 8.35, -222, 300); __new(); __folk(0.1); const f = S.FOLK_NOW.coop; __folk(40, () => !(f.path[0] === 's1' && !f.inside && f.z < 231)); G.p.x = -222; G.p.z = f.z - 5; G.p.y = S.groundAt(G.p.x, G.p.z); let least = 9, stood = 0; const z0 = f.z, t = __folk(45, () => { const d = Math.hypot(f.x - G.p.x, f.z - G.p.z); least = Math.min(least, d); if (d < 3.4 && f.v < 0.05) stood += 0.05; return f.z > G.p.z - 4; }); return { least, stood, t, z0 }; });
    expect(r.stood).toBeGreaterThan(4); expect(r.stood).toBeLessThan(14); expect(r.least).toBeGreaterThan(0.6); expect(r.t).toBeLessThan(44);
  });
});

describe('stories come first', () => {
  it('put somewhere by a story, they stay exactly there, at any hour, and walk back afterwards', async () => {
    const r = await run((S, G) => { const out = []; for (const h of [6.2, 9, 12.5, 16, 19]) for (const id of ['coop', 'ranger', 'bait']) { __at(5, h, -222, 230); __new(); __folk(1); S.placeFolk(id, { x: -222, y: S.heightAt(-222, 236), z: 236, yaw: 1 }); __folk(12); const g = S.TOWNSFOLK.folk[id].g; out.push(Math.hypot(g.position.x + 222, g.position.z - 236), g.visible ? 0 : 1); S.placeFolk(id, null); } return Math.max(...out); }); expect(r).toBeLessThan(0.01);
    const b = await run((S, G) => { __at(5, 9, -222, 228); G.p.yaw = Math.PI; __new(); __folk(1); const f = S.FOLK_NOW.ranger; S.placeFolk('ranger', { x: -222.5, y: S.heightAt(-222.5, 232), z: 232, yaw: 1 }); __folk(1); S.placeFolk('ranger', null); __folk(0.1); const first = Math.hypot(f.x + 222.5, f.z - 232); let top = 0, p = [f.x, f.z]; __folk(60, () => { top = Math.max(top, Math.hypot(f.x - p[0], f.z - p[1]) * 20); p = [f.x, f.z]; }); return { first, top, at: f.to === S.folkPlan('ranger', G.day, G.hour, G.weather).at }; }); expect(b.first).toBeLessThan(0.3); expect(b.top).toBeLessThan(2.2); expect(b.at).toBe(true);
  });
  it('in a scene nobody wanders', async () => { const r = await run((S, G) => { __at(5, 8.38, -222, 226); __new(); __folk(16); const F = S.FOLK_NOW, was = Object.values(F).map(f => [f.x, f.z]); S.R.cinematic = true; __folk(20); S.R.cinematic = false; return Math.max(...Object.values(F).map((f, i) => Math.hypot(f.x - was[i][0], f.z - was[i][1]))); }); expect(r).toBe(0); });
  it('R.noAlive: everybody at their counter, as in the old days', async () => { const r = await run((S, G) => { S.R.noAlive = true; __at(5, 12.5, -222, 230); __folk(3); const out = Object.entries(S.FOLK_NOW).map(([id, f]) => [Math.hypot(f.x - S.stopAt(id).x, f.z - S.stopAt(id).z), f.q.g.visible]); __at(5, 21, -222, 230); __folk(3); const night = Object.values(S.FOLK_NOW).some(f => f.q.g.visible); S.R.noAlive = false; return { out, night }; }); for (const [d, v] of r.out) { expect(d).toBeLessThan(0.05); expect(v).toBe(true); } expect(r.night).toBe(false); });
});
describe('doors', () => { it('open for somebody and shut behind them, and nobody vanishes in the street', async () => {
  const r = await run((S, G) => { __at(5, 8.36, -222, 228); __new(); let open = 0, seen = 0, gone = 0; const l = S.TOWNSFOLK.leaf.coop, f = S.FOLK_NOW.coop; __folk(20, () => { open = Math.max(open, l.k); }); const shut = l.k; __at(5, 17.95, -226, 250); __new(); const m = S.FOLK_NOW.museum; let last = true; __folk(60, () => { const v = m.q.g.visible; if (last && !v && !m.inside) gone++; last = v; seen += v; }); return { open, shut, gone, seen, end: m.q.g.visible, light: S.TOWNSFOLK.windows.emissiveIntensity }; }); expect(r.open).toBeGreaterThan(0.9); expect(r.shut).toBe(0); expect(r.gone).toBe(0); expect(r.seen).toBeGreaterThan(0); expect(r.end).toBe(false);
}); });
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { await run((S, G) => { S.R.panel = null; __at(5, 9, -222, 230); S.saveGame(); }); expect(await q.clean()).toEqual(CLEAN); }); });
