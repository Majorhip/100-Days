// The creek, the river, the beach and the headland (step 6): the water that stands above the sea, whether you can
// get everywhere on foot, the rockpools, the old tins, and good water.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); });
afterAll(() => q && q.close());
const at = (x, z, o = {}) => run((S, G, a) => { S.R.swim = false; if (S.R.panel) S.closePanel(); S.stopFishing(); S.R.keys = {}; G.hour = a.hour === undefined ? 10 : a.hour; G.day = a.day || 1; G.weather = 'clear'; G.weatherHrs = 99; G.p.x = a.x; G.p.z = a.z; G.p.y = Math.max(S.heightAt(a.x, a.z), S.waterLevel(a.x, a.z) - 1.2); G.p.vy = 0; S.R.ground = S.heightAt(a.x, a.z); G.p.yaw = a.yaw || 0; G.p.pitch = a.pitch || 0; G.p.stam = G.p.hp = G.p.food = G.p.water = 100; }, { x, z, ...o });
/** find a way on foot over the ground (2 m squares, as steep as you can climb, water no deeper than your chest), then really
 *  walk it: hold W and turn towards the next point. Returns how near it got, and how long it took */
const walk = (from, to, o = {}) => page.evaluate((from, to, o) => {
  const S = window.__days2, G = S.G, R = S.R, C = 2, key = (i, j) => i * 100000 + j, X = i => from[0] + i * C, Z = j => from[1] + j * C; G.hour = o.hour === undefined ? 10 : o.hour; if (o.day) G.day = o.day;
  const ok = (i, j) => { const x = X(i), z = Z(j), c = S.collide(x, z, 0.5); return Math.hypot(c[0] - x, c[1] - z) < 0.02 && S.depthAt(x, z) < (o.deep || 1.1); }, came = new Map([[key(0, 0), null]]); let edge = [[0, 0]], hit = null;
  while (edge.length && !hit && came.size < 400000) { const next = []; for (const [i, j] of edge) { if (Math.hypot(X(i) - to[0], Z(j) - to[1]) < 2.2) { hit = [i, j]; break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = key(i + a, j + b); if (came.has(k) || !ok(i + a, j + b) || !ok(i + a / 2, j + b / 2)) continue; if ([1, 2, 3, 4].some(f => S.heightAt(X(i + a * f / 4), Z(j + b * f / 4)) - S.heightAt(X(i + a * (f - 1) / 4), Z(j + b * (f - 1) / 4)) > 0.95 * C * Math.hypot(a, b) / 4)) continue; came.set(k, [i, j]); next.push([i + a, j + b]); } } edge = next; }
  if (!hit) return { way: false, looked: came.size };
  const path = []; for (let c = hit; c; c = came.get(key(...c))) path.unshift([X(c[0]), Z(c[1])]);
  G.p.x = from[0]; G.p.z = from[1]; G.p.y = R.ground = S.groundAt(...from); G.p.vy = 0; let t = 0, n = 0; R.keys = { KeyW: true };
  while (n < path.length && t < path.length * 3) { const d = [path[n][0] - G.p.x, path[n][1] - G.p.z]; if (Math.hypot(...d) < 1) { n++; continue; } G.p.yaw = Math.atan2(-d[0], -d[1]); S.updatePlayer(1 / 30); t += 1 / 30; }
  R.keys = {}; return { way: true, left: Math.round(Math.hypot(G.p.x - to[0], G.p.z - to[1])), secs: Math.round(t), wet: R.swim };
}, from, to, o);

describe('the creek', () => {
  it('its water climbs from the sea in steps, never downhill, and stays inside its banks', async () => {
    const r = await run(S => { const L = S.trace(S.RIVERS[1].pts), out = [], dry = []; for (const [x, z, w, , s] of L) { if (s < 214) continue; out.push(S.pondAt(x, z)); if (S.depthAt(x, z) < 0.08) dry.push(Math.round(s)); } let spill = 0; for (let x = -900; x < -640; x += 1.5) for (let z = -700; z < -150; z += 1.5) if (S.pondAt(x, z) > 0 && S.creekAt(x, z) > 4 && S.depthAt(x, z) > 0.05) spill++; return { first: out[0], last: out[out.length - 1], down: out.some((v, i) => i && v < out[i - 1] - 0.02), dry, spill, falls: S.FALLS }; });
    expect(r.first).toBeGreaterThan(2.9); expect(r.last).toBeCloseTo(18, 1); expect([r.down, r.dry, r.spill]).toEqual([false, [], 0]); expect(r.falls.top - r.falls.foot).toBeCloseTo(11, 1);
  });
  it('you float at the right height in a pool, whatever the tide does, and can\'t swim up the waterfall', async () => {
    const f = await run(S => S.FALLS); await at(-814, -452); await wait(1500); expect(await run((S, G) => [S.R.swim, +(S.pondAt(G.p.x, G.p.z) - G.p.y).toFixed(1)])).toEqual([true, 1.2]);
    const y = await run((S, G) => { let top = 0; S.R.keys = { KeyW: true }; for (let i = 0; i < 900; i++) { G.p.stam = 100; G.p.yaw = Math.atan2(-(S.FALLS.x + S.FALLS.dx * 9 - G.p.x), -(S.FALLS.z + S.FALLS.dz * 9 - G.p.z)); if (i % 60 === 0) S.R.keys.Space = true; else S.R.keys.Space = false; S.updatePlayer(1 / 30); top = Math.max(top, G.p.y); } S.R.keys = {}; return top; }); expect(y).toBeLessThan(f.foot + 3.5);
    await at(-812, -450, { yaw: 0.3, pitch: 0.12 }); await wait(700); await q.shot('waterfall');
  });
  it('you can walk to the first pool, on to the waterfall, and up beside it to the hidden pool', async () => {
    const tin = await run(S => S.TINS.find(t => t.id === 'falls')); const a = await walk([-776, -170], [-800, -440]), b = await walk([-800, -440], [tin.x + 1.5, tin.z + 1]); expect([a.way, a.left <= 3, b.way, b.left <= 3], JSON.stringify([a, b])).toEqual([true, true, true, true]);
  });
  it('fish live in the pools, and the float sits on the water', async () => {
    const [bx, bz] = await run(S => { for (let r = 4; r < 40; r++) for (let i = 0; i < 32; i++) { const x = -779 + Math.cos(i / 5.1) * r, z = -622 + Math.sin(i / 5.1) * r; if (S.depthAt(x, z) < 0.3 && S.slopeAt(x, z) < 0.8) return [x, z]; } }); await at(bx, bz);   // on the bank: you can't fish while you swim
    expect(await run(S => [S.spotAt(-778, -618), S.spotAt(-812, -455), S.spotAt(-800, -120), S.spotAt(-700, 45)])).toEqual(['falls', 'creek', 'creek', 'river']);
    const r = await run((S, G) => { G.tackle = { lure: 'spinner', line: 'light' }; G.box.lures.spinner = 9; G.box.lines.light = 1; S.startFishing(-779, -622); S.updateFishing(1 / 30); const f = S.R.fish, o = [f.spot, f.phase, +(f.y0).toFixed(2)]; S.stopFishing(); return o; }); expect(r).toEqual(['falls', 'work', 18.05]);
  });
  it('drinking from it works; no trees stand in the water', async () => {
    const wet = await run(S => S.NODES.filter(n => !['boulder', 'mangrove', 'greymangrove', 'log'].includes(n.t) && S.pondAt(n.x, n.z) > n.y + 0.1).length); expect(wet).toBe(0);
    await at(-778, -606, { pitch: -0.9 }); await run((S, G) => { G.p.water = 40; }); await wait(400); expect(await page.$eval('#prompt', e => e.textContent)).toMatch(/Drink/);
  });
});
describe('the river', () => {
  it('at low tide you can wade across the rock bar; a boat fits through the gap', async () => {
    const r = await run((S, G) => { const L = S.trace(S.RIVERS[0].pts), i = L.findIndex(p => p[4] >= 655), a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], bed = []; for (let c = -1; c <= 1.001; c += 0.05) bed.push(S.heightAt(b[0] + n[0] * b[2] * c, b[1] + n[1] * b[2] * c)); return bed; });
    expect(Math.min(...r)).toBeLessThan(-1.2); expect(r.filter(h => h > -0.9).length).toBeGreaterThan(18);
    const low = await run(S => { let best = [9, 0]; for (let h = 6; h < 19; h += 0.1) best = [S.tideAt(1, h), h].map((v, i) => S.tideAt(1, h) < best[0] ? v : best[i]); return best[1]; }), over = await walk([-694, 66], [-678, 4], { hour: low, deep: 1.7 }); expect(over.way && over.left <= 3, JSON.stringify(over)).toBe(true);
  });
  it('there are sunken logs to fish beside, and a deep hole', async () => {
    const r = await run(S => { const l = S.NODES.filter(n => n.t === 'log' && n.x < -330); return { n: l.length, cover: S.coverAt(l[0].x, l[0].z), good: l.map(n => S.holdAt(n.x, n.z)[0]).filter(v => v > 1.2).length, hole: S.holdAt(-1050, 20) }; }); expect(r.n).toBeGreaterThan(12); expect(r.cover).toBeGreaterThanOrEqual(0.9); expect(r.good).toBeGreaterThan(r.n * 0.8); expect(r.hole[1]).toMatch(/deep hole/);
  });
});
describe('the headland and the beach', () => {
  it('you can walk from the town to the lookout and down to the rockpools, and the view goes on the map', async () => {
    const h = await run(S => { const p = S.POIS.find(p => p.id === 'lookout'); return [p.x, p.z]; }), a = await walk([-222, 262], [h[0] + 1.5, h[1]]); expect(a.way && a.left <= 3, JSON.stringify(a)).toBe(true); expect(a.secs).toBeLessThan(200);
    await at(h[0] + 1.5, h[1], { yaw: Math.PI / 2, pitch: -0.5 }); await wait(400); const was = await run(S => S.fogArr().reduce((a, b) => a + b, 0)); await page.keyboard.press('KeyE'); await wait(300); expect(await run(S => S.fogArr().reduce((a, b) => a + b, 0))).toBeGreaterThan(was + 1500);
    const b = await walk([h[0] + 1.5, h[1]], [-36, 888], { hour: 15.4 }); expect(b.way && b.left <= 3, JSON.stringify(b)).toBe(true);
  });
  it('a rockpool shows at low tide only, gives bait once a tide, and keeps count of who you met', async () => {
    await at(-36, 888, { hour: 15.4, yaw: -Math.PI / 2, pitch: -0.75 }); await page.waitForFunction(() => /Look in the rockpool/.test(document.getElementById('prompt').textContent), { timeout: 8000, polling: 60 }); await q.shot('rockpool');
    const bait = await run((S, G) => G.box.lures.bait); await page.keyboard.press('KeyE'); await wait(300); const g = await run((S, G) => [G.box.lures.bait, Object.keys(G.wild.met).length]); expect(g[0] - bait).toBeGreaterThanOrEqual(3); expect(g[1]).toBe(1);
    await page.keyboard.press('KeyE'); await wait(300); expect(await run((S, G) => G.box.lures.bait)).toBe(g[0]); expect(await run((S, G) => { G.hour = 21.5; return S.HEAD.pools.map(S.poolShows); })).toEqual(Array(8).fill(false));
    const n = await run((S, G) => { for (let d = 2; d < 60; d++) { G.day = d; for (let i = 0; i < 8; i++) S.lookIn(i); } const m = Object.keys(G.wild.met).length; G.day = 1; G.hour = 10; return m; }); expect(n).toBe(8);
  });
  it('each old tin has something in it, once, and stays open after loading', async () => {
    const r = await run((S, G) => { const was = { ...G.box.lures }; for (const t of S.TINS) { S.openTin(t); S.openTin(t); } const got = {}; for (const k in G.box.lures) if (G.box.lures[k] !== (was[k] || 0)) got[k] = G.box.lures[k] - (was[k] || 0); return got; }); expect(r).toEqual({ spinner: 2, diver: 1, popper: 1, slug: 3, plastic: 5 });
    expect(await run((S, G) => { S.saveGame(); return Object.keys(S.mergeSave(S.readSave()).wild.tins); })).toEqual(['falls', 'river', 'head', 'isle']);
  });
  it('gutters along the beach are deeper, and fish better', async () => {
    const r = await run(S => { let g = [], f = []; for (let z = 260; z < 820; z += 4) { const x = S.shoreX(z) + 20; (S.gutterAt(x, z) > 0.8 ? g : S.gutterAt(x, z) < 0.05 ? f : []).push([S.heightAt(x, z), S.holdAt(x, z)[0]]); } const m = (a, i) => a.reduce((n, q) => n + q[i], 0) / a.length; return { n: [g.length, f.length], deep: m(f, 0) - m(g, 0), hold: m(g, 1) }; }); expect(Math.min(...r.n)).toBeGreaterThan(15); expect(r.deep).toBeGreaterThan(0.7); expect(r.hold).toBeGreaterThan(1.25);
  });
});
describe('the trees', () => {
  it('each grows where it does round Cairns', async () => {
    const r = await run(S => { const share = (ts, ok) => { const l = S.NODES.filter(n => ts.includes(n.t)); return l.length > 100 ? l.filter(n => ok(n.x, n.z, n.y)).length / l.length : -1; };
      return { beach: share(['casuarina', 'beautyleaf', 'pandanus'], (x, z) => S.inland(x, z) < 70), damp: share(['paperbark'], (x, z, y) => y < 6.5 && y > S.DRY), mud: share(['mangrove', 'greymangrove'], (x, z, y) => S.mudAt(x, z) > 0.5 && y < 1.6), rain: share(['fig', 'strangler', 'kingpalm', 'treefern', 'fanpalm', 'sapling'], (x, z) => S.lushAt(x, z) > 0.3), oaks: S.NODES.filter(n => /oak|pine/.test(n.t)).length }; });
    expect(r).toEqual({ beach: 1, damp: 1, mud: 1, rain: 1, oaks: 0 });
  });
  it('they are the real shapes, not the simple ones, and an ash or a paperbark gives wood', async () => {
    expect(await run(S => Object.keys(S.NODE_MESH).filter(t => S.NT[t].tall && !(S.NODE_MESH[t].look && S.NODE_MESH[t].look.far)))).toEqual([]);
    expect(await run((S, G) => ['ash', 'paperbark', 'casuarina'].map(t => { const n = S.NODES.find(n => n.t === t && !n.gone), was = G.inv.wood || 0; while (!n.gone) S.hitNode(n, S.ITEMS.axe.tool); return (G.inv.wood || 0) - was; }))).toEqual([5, 5, 5]);
  });
});
describe('the boats', () => {
  it('neither boat can leave the sea for the creek\'s pools, and the kayak carries the small esky', async () => {
    const x = await run((S, G) => { G.own = { kayak: 1 }; S.setBoat('kayak'); const b = S.R.boat.b; Object.assign(b, { x: -798, z: -122, yaw: 0, vx: 0, vz: 0 }); G.boat.in = true; let far = 0; for (let i = 0; i < 1500; i++) { b.yaw = Math.atan2(-(-790 - b.x), -(-160 - b.z)); S.stepBoat(b, { gas: 1, steer: 0 }, { depth: S.seaDepth, boat: S.BOATS.kayak, top: 4, hold: false }, 1 / 60); far = Math.min(far, b.z); } return far; }); expect(x).toBeGreaterThan(-141);
    expect(await run((S, G) => { G.eskySize = 'big'; G.esky = [{ id: 'barra', cm: 95, age: 0 }]; S.R.aboard = () => {}; const a = [S.R.eskyNow(), S.R.stow('barra', 70)]; S.R.aboard = null; a.push(S.R.eskyNow(), S.R.stow('barra', 70)); G.esky = []; return a; })).toEqual(['small', false, 'big', true]);
  });
  it('an old save from before the creek still loads', async () => {
    expect(await run((S, G) => { const s = JSON.parse(JSON.stringify(G)); delete s.map; delete s.wild; s.nodeState = { 5: 9 }; const m = S.mergeSave(s); return [m.map, m.nodeState, m.wild]; })).toEqual([5, {}, { met: {}, pool: {}, tins: {} }]);
  });
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
