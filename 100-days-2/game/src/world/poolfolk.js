// The hermit crabs and the gobies in the running game. Only in the rockpool you stand at. Keep still, and they come out: the crabs walk in short bursts with
// the shell bumping behind, and now and then one changes its shell; the goby sits like a stone, darts under its ledge, and looks out again.
// The rules: src/game/poolfolk.js. When the pool's words are about one of them, it does what they say (R.poolWords). R.noAlive (tests): they only sit.
import * as THREE from 'three';
import { angDiff, clamp } from '../core/math.js';
import { MAT_VC } from '../gfx/core.js';
import { G, R } from '../state.js';
import { HEAD } from '../data/coast.js';
import { POOL_SEE, POOL_FAR as FAR, HERMIT, GOBY } from '../data/poolfolk.js';
import { hermitsOut, hermitHides, hermitShell, hermitDoes, hermitMinds, gobyPool } from '../game/poolfolk.js';
import { chance } from '../game/money.js';
import { tideRange } from '../game/tide.js';
import { bakeWildlife, loadWildlife, wildlife } from '../models/wildlife.js';
import { lives, spellOf, alive } from './alive.js';
import { poolShows } from './wild.js';
import { seaLevel } from './sea.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { heightAt } from './terrain.js';
import { sfx } from '../audio/audio.js';

lives('hermit', ['hermits']); lives('goby', ['gobies']);
const KIND = ['Hermit', 'HermitTall'], P = { pool: -1, day: 0, crabs: [], shells: [], gobies: [], bodies: null, empties: null, asked: false, px: 0, pz: 0, v: 0, calm: 0 };
const you = (x, z) => Math.hypot(G.p.x - x, G.p.z - z), rnd = ([a, b]) => a + (b - a) * Math.random(), at = i => HEAD.pools[i], since = id => (alive().who[id] || { d: 0 }).d;
/** a place on the floor of a pool, this far from its middle */
const floor = (i, a, d) => { const [x, z] = at(i); return { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; };
const inPool = (i, x, z, most = 2.2) => Math.hypot(x - at(i)[0], z - at(i)[1]) < most;
/** does your shadow lie over this place? Only in the sun */
function shaded(x, y, z) { const s = R.sun; if (!s || s.intensity < 0.4 || G.weather !== 'clear') return false; const a = s.position, b = s.target.position, up = a.y - b.y; if (up < 1) return false; const kx = -(a.x - b.x) / up, kz = -(a.z - b.z) / up, tall = Math.min(1.75, 4 / Math.max(0.01, Math.hypot(kx, kz))), ux = kx * tall, uz = kz * tall, l = ux * ux + uz * uz || 1, t = clamp(((x - G.p.x) * ux + (z - G.p.z) * uz) / l, 0, 1); return Math.hypot(G.p.x + ux * t - x, G.p.z + uz * t - z) < FAR.shade; }

/* ---------- who is in this pool ---------- */
function fill(i) {
  P.pool = i; P.day = G.day; P.crabs = []; P.shells = []; P.calm = 0; const storm = alive().sky.some(q => q.s && G.day - q.d <= 2), n = hermitsOut(i, G.day, tideRange(G.day), storm);
  for (let k = 0; k < n; k++) { const a = k / n * 6.283 + chance(i * 9 + k, 'pa') * 1.2, s = floor(i, a, 0.7 + chance(i * 9 + k + G.day, 'pd') * 1.2), kind = hermitShell(i, k, since('hermits')); P.crabs.push({ i: k, kind, ...s, yaw: chance(k + G.day, 'py') * 6.283, act: 'idle', wait: 1 + 3 * chance(k, 'pw'), n: k * 3, one: '', ot: 0, v: 0, to: null, turn: 0, body: null, was: 0 });
    const e = floor(i, a + 0.45, 0.8 + chance(i + k * 7, 'pe') * 1.1); P.shells.push({ ...e, yaw: chance(i * 3 + k, 'pf') * 6.283, kind: 1 - kind, by: null }); }
  if (!P.gobies.length) for (let k = 0; k < GOBY.all; k++) P.gobies.push({ i: k, pool: -1, d: 0, body: null, act: 'sit', x: 0, y: 0, z: 0, yaw: 0, wait: 3, t: 0, path: null });
  for (const g of P.gobies) { const d = since('gobies'); if (g.d !== d || g.pool < 0) { g.d = d; g.pool = gobyPool(g.i, d, HEAD.pools.length); } if (g.act !== 'hop') lodge(g); }
}
/** water over it, two centimetres at least? */
const wetAt = (i, x, z) => heightAt(x, z) < at(i)[2] - 0.02;
/** its ledge: under one of the rocks at the edge, where the water still reaches */
const LEDGES = {};
const ledge = g => LEDGES[g.pool * 4 + g.i] || (LEDGES[g.pool * 4 + g.i] = (() => { const a = chance(g.pool * 4 + g.i, 'ledge') * 6.283; let d = 2.30, f = floor(g.pool, a, d); while (d > 1.5 && !wetAt(g.pool, f.x, f.z)) f = floor(g.pool, a, d -= 0.05); return { ...f, yaw: a + Math.PI }; })());
const noon = () => G.hour > 11 && G.hour < 14.5 && G.weather === 'clear';
function lodge(g) { const l = ledge(g), hot = noon(), s = hot ? l : floor(g.pool, chance(g.pool + G.day, 'gs') * 6.283, 0.9 + chance(G.day, 'gd') * 0.7); Object.assign(g, { x: s.x, z: s.z, yaw: hot ? l.yaw : chance(G.day + g.i, 'gy') * 6.283, act: hot ? 'hid' : 'sit', wait: 3 + 4 * chance(G.day, 'gw'), t: 0, path: null }); g.y = heightAt(g.x, g.z); }

/* ---------- a hermit crab ---------- */
const HSECS = { In: 0.3, Peep: 3.2, Swap: 1.5 };
const once = (c, n, then) => { c.one = n; c.ot = 0; c.then = then; };
function pop(c) { const boring = c.act === 'in'; c.act = 'in'; c.v = 0; c.to = null; if (c.shop) { c.shop.by = null; c.shop = null; } if (!boring) { once(c, 'In', () => {}); if (you(c.x, c.z) < 5) sfx('step', 'rock'); } c.wait = hermitHides(P.pool, c.i); }
/** to the empty shell: beside it, with its nose the same way */
function shop(c) { const s = P.shells.filter(s => !s.by).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; if (!s) return false; s.by = c; c.shop = s; c.act = 'shop'; c.to = { x: s.x - Math.cos(s.yaw) * HERMIT.swap, z: s.z + Math.sin(s.yaw) * HERMIT.swap }; c.wait = 40; c.rest = 0; return true; }
function crab(c, dt) {
  if (c.one) { c.ot += dt; if (c.ot >= HSECS[c.one]) { const t = c.then; c.one = ''; c.then = null; if (t) t(); } }
  if (c.one === 'Swap') return; const y = heightAt(c.x, c.z), shade = shaded(c.x, y, c.z), slid = shade && !c.shade; c.shade = shade;
  if (!R.noAlive && P.calm <= 0 && hermitMinds(you(c.x, c.z), P.v, slid)) { pop(c); return; }
  if (c.act === 'in') { if (!c.one && (c.wait -= dt) <= 0) { c.act = 'peep'; once(c, 'Peep', () => { c.act = 'idle'; c.wait = 1.5; }); } return; } if (c.act === 'peep') return;
  if (c.to) {   // in short bursts
    c.wait -= dt; const dx = c.to.x - c.x, dz = c.to.z - c.z, l = Math.hypot(dx, dz); if (c.act !== 'shop' && c.wait <= 0) { c.to = null; c.v = 0; c.wait = rnd(HERMIT.stay); c.act = 'idle'; return; }
    if (l < 0.012) { c.v = 0; const s = c.shop; if (!s) { c.to = null; c.act = 'idle'; c.wait = rnd(HERMIT.stay); return; } const a = angDiff(c.yaw, s.yaw); c.yaw += clamp(a, -1.6 * dt, 1.6 * dt); if (Math.abs(a) > 0.03) return; c.yaw = s.yaw; c.x = c.to.x; c.z = c.to.z; c.to = null; c.act = 'swap';
      once(c, 'Swap', () => { const o = { x: c.x, z: c.z, kind: c.kind }; c.x = s.x; c.z = s.z; c.kind = s.kind; Object.assign(s, o, { by: null }); c.shop = null; c.act = 'feel'; c.wait = 5; c.fresh = true; }); return; }
    c.rest = (c.rest || 0) - dt; if (c.rest < -rnd(HERMIT.burst)) c.rest = 0.25 + Math.random() * 0.9; if (c.rest > 0 && !(c.shop && P.calm > 0)) { c.v = 0; return; }
    const a = angDiff(c.yaw, Math.atan2(dx, dz)); c.yaw += clamp(a, -1.6 * dt, 1.6 * dt); c.v = Math.abs(a) > 0.5 ? 0 : Math.min(HERMIT.walk, l / dt); if (c.shop && P.calm > 0) c.v = Math.min(c.v * 1.8, l / dt); c.x += Math.sin(l < 0.05 ? Math.atan2(dx, dz) : c.yaw) * c.v * dt; c.z += Math.cos(l < 0.05 ? Math.atan2(dx, dz) : c.yaw) * c.v * dt; return;
  }
  c.v = 0; if ((c.wait -= dt) > 0) return; c.n++; const act = R.noAlive ? 'idle' : hermitDoes(P.pool, c.i, c.n, G.day, spellOf('hermits') === 'shop'); c.act = act; if (act === 'shop' && shop(c)) return;
  if (act === 'walk' || act === 'shop') { c.act = 'walk'; const q = floor(P.pool, Math.random() * 6.283, 0.4 + Math.random() * 1.7), a = Math.atan2(q.x - c.x, q.z - c.z), d = Math.min(0.9, Math.hypot(q.x - c.x, q.z - c.z)); c.to = { x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d }; c.wait = 14; c.rest = 0; return; } c.wait = rnd(act === 'feel' ? HERMIT.feel : HERMIT.stay);
}

/* ---------- a goby ---------- */
function dart(g, to, then = 'sit') { g.act = 'dart'; g.t = 0; g.fx = g.x; g.fz = g.z; g.tx = to.x; g.tz = to.z; g.after = then; g.yaw = Math.atan2(to.x - g.x, to.z - g.z); }
/** hop, hop, hop: over the rock to the next pool. It knows the way */
function leave(g) {
  const [x, z] = at(g.pool), next = HEAD.pools.map((q, i) => [i, Math.hypot(q[0] - x, q[1] - z)]).filter(q => q[0] !== g.pool && poolShows(at(q[0])) && !P.gobies.some(o => o !== g && o.pool === q[0])).sort((a, b) => a[1] - b[1])[0]; if (!next) return false;
  const [nx, nz] = at(next[0]), a = Math.atan2(nx - g.x, nz - g.z), end = { x: nx - Math.sin(a) * 1.6, z: nz - Math.cos(a) * 1.6 }, l = Math.hypot(end.x - g.x, end.z - g.z), n = Math.ceil(l / GOBY.hop[0]); g.path = { x: g.x, z: g.z, ex: end.x, ez: end.z, n, k: 0 }; g.act = 'hop'; g.t = 0; g.yaw = a; g.next = next[0]; sfx('splash', 0.15); return true;
}
function goby(g, dt) {
  g.t += dt; const wet = heightAt(g.x, g.z);
  if (g.act === 'hop') {
    const [, secs, high] = GOBY.hop, p = g.path, u = Math.min(1, g.t / secs), k = (p.k + clamp((u - 0.12) / 0.88, 0, 1)) / p.n, x = p.x + (p.ex - p.x) * k, z = p.z + (p.ez - p.z) * k; g.x = x; g.z = z; g.y = Math.max(heightAt(x, z), seaLevel()) + high * 4 * clamp((u - 0.12) / 0.88, 0, 1) * (1 - clamp((u - 0.12) / 0.88, 0, 1));
    if (u >= 1) { g.t = 0; p.k++; if (you(x, z) < 12) puff(x, g.y + 0.02, z, 0xdff2f6, 3, { size: 0.035, speed: 0.7, up: 0.8 }); if (p.k >= p.n) { g.pool = g.next; g.act = 'sit'; g.wait = 6; g.y = heightAt(x, z); g.path = null; if (you(x, z) < 15) sfx('splash', 0.2); } } return;
  }
  if (g.act === 'dart') { const u = Math.min(1, g.t / GOBY.dart), k = 1 - (1 - u) ** 2.4; g.x = g.fx + (g.tx - g.fx) * k; g.z = g.fz + (g.tz - g.fz) * k; g.y = heightAt(g.x, g.z); if (u >= 1) { g.act = g.after; g.t = 0; g.wait = rnd(g.act === 'hid' ? GOBY.hid : GOBY.sit); } return; }
  g.y = wet; const l = ledge(g), d = you(g.x, g.z), home = Math.hypot(g.x - l.x, g.z - l.z) < 0.15;
  if (!R.noAlive && P.calm <= 0 && !home && (d < FAR.goby && P.v > 0.25 || d < FAR.dart && P.v > 2.2)) { dart(g, l, 'hid'); return; }
  if (g.act === 'hid') { const a = angDiff(g.yaw, l.yaw); g.yaw += clamp(a, -6 * dt, 6 * dt); g.turning = Math.abs(a) > 0.05 ? Math.sign(a) : 0; if ((g.wait -= dt) > 0 || R.noAlive) return; if (d < FAR.goby && P.v > 0.1 || noon() && Math.random() < 0.7) { g.wait = 3; return; } g.act = 'look'; g.wait = 3; return; }
  g.turning = 0; if ((g.wait -= dt) > 0 || R.noAlive) return; if (g.go) { g.go = false; if (leave(g)) return; }
  if (g.act === 'sit' && spellOf('gobies') === 'trip' && Math.random() < 0.35 && leave(g)) return; if (g.act === 'sit' && Math.random() < 0.3) { g.act = 'look'; g.wait = 3; return; }
  const a = Math.random() * 6.283, r = 0.35 + Math.random() * (GOBY.reach - 0.35), to = { x: g.x + Math.sin(a) * r, z: g.z + Math.cos(a) * r }; if (inPool(g.pool, to.x, to.z, 2.0) && wetAt(g.pool, to.x, to.z)) dart(g, to); else { const m = floor(g.pool, Math.random() * 6.283, 0.8), b = Math.atan2(m.x - g.x, m.z - g.z); dart(g, { x: g.x + Math.sin(b) * r, z: g.z + Math.cos(b) * r }); }
}
/** the words of the pool are about one of them: there it is, doing it (src/world/wild.js) */
R.poolWords = (i, id) => {
  if (P.pool !== i || !P.crabs.length) return; if (id === 'hermit') { P.calm = 14; const c = P.crabs.filter(c => c.one !== 'Swap').sort((a, b) => you(a.x, a.z) - you(b.x, b.z))[0]; if (!c) return; c.one = ''; c.then = null; c.act = 'idle'; if (!c.shop) shop(c); }
  if (id === 'goby') { P.calm = 8; let g = P.gobies.find(g => g.pool === i && g.act !== 'hop'); if (!g) { g = P.gobies.find(g => g.act !== 'hop' && you(g.x, g.z) > POOL_SEE + 3); if (!g) return; g.pool = i; const l = ledge(g); Object.assign(g, { x: l.x, z: l.z, y: heightAt(l.x, l.z), yaw: l.yaw }); } g.act = 'look'; g.wait = 1.6; g.go = true; }
};

/* ---------- drawing them ---------- */
function load() {
  P.asked = true; loadWildlife([...KIND, 'Goby']).then(() => { const add = (kind, n) => Array.from({ length: n }, () => { const m = wildlife(kind); if (!m) return null; m.g.visible = false; R.scene.add(m.g); return { m, of: null, shown: '' }; }).filter(Boolean); P.bodies = { Hermit: add('Hermit', HERMIT.most), HermitTall: add('HermitTall', HERMIT.most), Goby: add('Goby', 2) };
    P.empties = KIND.map(k => { const g = (bakeWildlife(k, { Empty: ['Empty', 0.2] }) || {}).Empty; return g ? Array.from({ length: HERMIT.most }, () => { const m = new THREE.Mesh(g, MAT_VC); m.visible = false; m.receiveShadow = true; R.scene.add(m); return m; }) : []; }); });
}
function wear(q, kind) { if (q.body && q.kindOn !== kind) { q.body.of = null; q.body.m.g.visible = false; q.body = null; } if (!q.body) { const b = P.bodies[kind].find(b => !b.of); if (!b) return null; b.of = q; b.shown = ''; b.m.play(null); q.body = b; q.kindOn = kind; b.m.detail(true); } return q.body; }
function strip(q) { if (q.body) { q.body.of = null; q.body.m.g.visible = false; q.body = null; } }
const _u = new THREE.Vector3(), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
/** onto the ground, leaning as it does */
function lay(o, x, z, yaw, y = heightAt(x, z)) { const e = 0.08; _u.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); o.position.set(x, y, z); o.quaternion.copy(_t.setFromUnitVectors(UP, _u)).multiply(_q.setFromAxisAngle(UP, yaw)); }
function show(b, want, o) { if (want === b.shown) return; b.shown = want; if (want) b.m.play(want, o); else b.m.play(null); }
function draw(dt) {
  if (!P.bodies) return; const on = P.pool >= 0, crabs = on ? P.crabs : []; for (const k of KIND) for (const b of P.bodies[k]) if (b.of && !crabs.includes(b.of)) strip(b.of); for (const l of P.empties) for (const m of l) m.visible = false;
  for (const c of crabs) { const b = wear(c, KIND[c.kind]); if (!b) continue; const m = b.m; m.g.visible = true; lay(m.g, c.x, c.z, c.yaw); if (c.fresh) { c.fresh = false; show(b, ''); } show(b, c.one || (c.act === 'in' ? 'Hid' : c.act === 'feel' && !c.v ? 'Feel' : ''), { once: !!c.one, fade: c.one === 'Swap' ? 0.02 : c.one ? 0.05 : 0.2 }); const turn = angDiff(c.was, c.yaw) / Math.max(dt, 1e-3); c.was = c.yaw; m.step(dt, c.v, c.v ? 0 : turn); }
  if (on) { const n = [0, 0]; for (const s of P.shells) { const m = P.empties[s.kind][n[s.kind]++]; if (m) { m.visible = true; lay(m, s.x, s.z, s.yaw); } } }
  for (const g of P.gobies) { const near = on && you(g.x, g.z) < (g.act === 'hop' ? 30 : POOL_SEE + 2) && (g.act === 'hop' || g.pool === P.pool); if (!near) { strip(g); continue; } const b = wear(g, 'Goby'); if (!b) continue; const m = b.m; m.g.visible = true; if (g.act === 'hop') { m.g.position.set(g.x, g.y, g.z); m.g.quaternion.setFromAxisAngle(UP, g.yaw); if (g.t < dt * 1.5) b.shown = ''; } else lay(m.g, g.x, g.z, g.yaw, g.y);
    show(b, g.act === 'hop' ? 'Hop' : g.act === 'dart' ? 'Dart' : g.act === 'look' ? 'Look' : g.turning ? g.turning > 0 ? 'TurnL' : 'TurnR' : '', { once: g.act === 'hop' || g.act === 'dart', fade: g.act === 'hop' ? 0.03 : 0.12 }); m.step(dt, 0, 0); }
}
function updatePoolfolk(dt) {
  if (!R.started) return; const p = G.p, v = Math.hypot(p.x - P.px, p.z - P.pz) / Math.max(dt, 1e-3); P.px = p.x; P.pz = p.z; P.v += ((v < 30 ? v : 0) - P.v) * Math.min(1, dt * 8);
  if (Math.abs(p.x - HEAD.pools[3][0]) + Math.abs(p.z - 900) > 140) { if (P.pool >= 0) { P.pool = -1; draw(dt); } return; } if (!P.asked && !R.panel) load();
  let best = -1, l = POOL_SEE; HEAD.pools.forEach((q, i) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < l && poolShows(q)) { l = d; best = i; } }); if (P.pool >= 0 && best !== P.pool && poolShows(at(P.pool)) && you(...at(P.pool)) < POOL_SEE + 1) best = P.pool;
  if (best !== P.pool || best >= 0 && P.day !== G.day) { if (best >= 0) fill(best); else P.pool = -1; } if (P.pool < 0 && !P.gobies.some(g => g.act === 'hop')) { draw(dt); return; }
  if (!R.panel && !R.sleeping && !R.cinematic) { P.calm -= dt; if (P.pool >= 0) for (const c of P.crabs) crab(c, dt); for (const g of P.gobies) if (g.act === 'hop' || g.pool === P.pool) goby(g, dt); } draw(dt);
}
sight('hermit', () => P.pool < 0 ? null : P.crabs.filter(c => c.act !== 'in').map(c => ({ x: c.x, y: heightAt(c.x, c.z) + 0.05, z: c.z, yaw: c.yaw, long: 0.19, doing: c.one === 'Swap' ? 'swap' : '', spell: spellOf('hermits') })));
sight('goby', () => P.pool < 0 ? null : P.gobies.filter(g => g.act !== 'hid' && (g.pool === P.pool || g.act === 'hop') && you(g.x, g.z) < 14).map(g => ({ x: g.x, y: g.y + 0.03, z: g.z, yaw: g.yaw, long: 0.16, doing: g.act === 'hop' ? 'hop' : '', spell: spellOf('gobies') })));
export { P as POOLFOLK, updatePoolfolk, fill as fillPool, leave as gobyLeaves, shop as hermitShops };
