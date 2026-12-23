// The mud crabs in the running game. Every burrow in the mangrove mud has its own crab: still at its door, or eating close by. Come near, and its eyes come
// up, then its claws, and then it is down its hole, sideways. The rules: src/game/crabs.js; how it walks: walker.js. A crab goes sideways, so the way it
// goes and the way it looks are two things here. And the crab in a pot you lift. R.noAlive (tests): all of them are at home, at the door.
import * as THREE from 'three';
import { cyl, sph, part, merge } from '../core/geometry.js';
import { angDiff } from '../core/math.js';
import { MAT_VC, vcMesh } from '../gfx/core.js';
import { G, R } from '../state.js';
import { CROCS } from '../data/estuary.js';
import { BURROW, CRAB_FAR as FAR, CRAB_GO as GO, CRAB_WAY } from '../data/crabs.js';
import { crabOut, moults, crabDoes, crabLong, crabFear, crabHides } from '../game/crabs.js';
import { chance } from '../game/money.js';
import { seasonAt } from '../game/season.js';
import { tidePart } from '../game/tide.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { lives, spellOf } from './alive.js';
import { walker } from './walker.js';
import { collide } from './collision.js';
import { heightAt } from './terrain.js';
import { seaLevel, depthAt } from './sea.js';
import { spotAt } from './spots.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { sfx } from '../audio/audio.js';

lives('crab', ['crabs']);
const MOST = 12, SEE = 40, MIND = 26, DEEP = 0.16;   // burrows you see; from this near; a crab is given a burrow this near; how far down it goes
const C = { all: [], holes: [], t: 0, mesh: null, shells: null, at: new Map(), pot: null };
/** is there a burrow in this square? Always the same answer */
function burrow(i, j) {
  const k = i + ',' + j; if (C.at.has(k)) return C.at.get(k); let h = null;
  if (chance(i * 7 + 900, 'hole' + j) < BURROW.share) {
    const x = (i + 0.2 + 0.6 * chance(i + 500, 'x' + j)) * BURROW.grid, z = (j + 0.2 + 0.6 * chance(j + 500, 'z' + i)) * BURROW.grid, y = heightAt(x, z), flat = Math.max(...[0, 1.6, 3.1, 4.7].map(a => Math.abs(heightAt(x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8) - y))), c = collide(x, z, 0.7);
    if (y > BURROW.low && y < BURROW.high && flat < 0.14 && spotAt(x, z) === 'mangrove' && Math.hypot(c[0] - x, c[1] - z) < 0.02 && CROCS.every(q => Math.hypot(q.x - x, q.z - z) > BURROW.croc)) h = { id: k, x, z, y, out: chance(i + 40, 'way' + j) * 6.28, size: 1.0 + 0.32 * chance(i + 60, 'big' + j) };
  }
  C.at.set(k, h); return h;
}
function near() {
  const p = G.p, n = Math.ceil(SEE / BURROW.grid), I = Math.floor(p.x / BURROW.grid), J = Math.floor(p.z / BURROW.grid), l = []; for (let i = I - n; i <= I + n; i++) for (let j = J - n; j <= J + n; j++) { const h = burrow(i, j); if (h && Math.hypot(h.x - p.x, h.z - p.z) < SEE) l.push(h); }
  return l.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, MOST);
}
/** the hole, with a rim of dug mud, and pellets by the door; and an old empty shell */
function things() {
  const rim = []; for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283, big = 0.8 + 0.5 * Math.max(0, Math.cos(a)); rim.push(part(sph(1, 7, 5), i % 3 ? 0x8a7c62 : 0x9c8d70, [Math.sin(a) * 0.205, 0.004, Math.cos(a) * 0.170], [0, a, 0], [0.062 * big, 0.034 * big, 0.044 * big])); }
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.22, r = 0.34 + 0.10 * (i * 7 % 4); rim.push(part(sph(1, 6, 4), 0x9c8d70, [Math.sin(a) * r, 0.008, Math.cos(a) * r], null, [0.022, 0.014, 0.020])); }
  const make = geo => Array.from({ length: MOST }, () => { const m = new THREE.Mesh(geo, MAT_VC); m.visible = false; m.receiveShadow = true; R.scene.add(m); return m; });   // (not an InstancedMesh: the grass paints its own with colours, and r128 mixes the two up)
  C.mesh = make(merge([part(cyl(0.175, 0.150, 0.016, 18), 0x120e0a, [0, 0.004, 0], null, [1, 1, 0.80], 0), ...rim]));
  const s = [part(sph(1, 14, 8), 0xb8905c, [0, 0.030, 0], null, [0.088, 0.024, 0.060])]; for (const k of [-1, 1]) for (let i = 0; i < 4; i++) s.push(part(cyl(0.004, 0.007, 0.10, 5), 0xc7a878, [k * 0.115, 0.014, 0.032 - i * 0.024], [0.2 * (i - 1.5), 0, k * 1.35])); for (const k of [-1, 1]) s.push(part(sph(1, 8, 6), 0xcfa06a, [k * 0.085, 0.018, 0.088], [0, k * 0.6, 0], [0.022, 0.016, 0.040])); C.shells = make(merge(s));
}
function draw() {
  if (!C.mesh) things(); const sp = spellOf('crabs'); for (let i = 0; i < MOST; i++) { const h = C.holes[i], m = C.mesh[i], o = C.shells[i]; m.visible = !!h; o.visible = !!h && moults(h.id, sp); if (!h) continue;
    m.position.set(h.x, h.y, h.z); m.rotation.y = h.out; m.scale.setScalar(h.size); o.position.set(h.x + Math.sin(h.out + 0.5) * 0.48, h.y, h.z + Math.cos(h.out + 0.5) * 0.48); o.rotation.y = h.out + 2.2; o.scale.setScalar(h.size); }
}
const now = () => ({ part: tidePart(G.day, G.hour), water: seasonAt(G.day).water, spell: spellOf('crabs') });
const out = h => R.noAlive ? true : depthAt(h.x, h.z) < 0.5 && crabOut(h.id, G.day, G.hour, now());

/* ---------- one crab ---------- */
function crab() {
  const w = walker('MudCrab', { wide: 0.12, seen: 30, round: 30, speed: 30, deep: 0.55 }), c = { w, h: null, act: 'in', t: 0, n: 0, wait: 0, to: null, look: 0, side: 1, k: 0, flee: false, buried: false };
  w.hold = g => { g.rotation.y = c.look; g.position.y -= c.k * DEEP * w.size; if (c.k > 0) g.rotation.z = -c.side * 0.5 * c.k; else g.rotation.z = 0; }; return c;
}
/** at home in this burrow. inside, or at the door already */
function home(c, h) { c.h = h; const o = out(h) && Math.hypot(G.p.x - h.x, G.p.z - h.z) > FAR.eyes; c.w.size = h.size; if (c.w.g) c.w.g.scale.setScalar(h.size); c.act = o ? 'door' : 'in'; c.k = o ? 0 : 1; c.t = 0; c.n = 0; c.wait = 0; c.left = 12; c.flee = c.buried = false; const [x, z] = o ? door(h) : [h.x, h.z]; c.w.put(x, z, h.out); c.look = h.out; c.w.hide = !o; }
const door = h => [h.x + Math.sin(h.out) * 0.34, h.z + Math.cos(h.out) * 0.34];
/** a place to eat, on the wet side if there is one */
function food(c) { const h = c.h, r = CRAB_WAY[spellOf('crabs')] || 2; for (let i = 0; i < 12; i++) { const a = h.out + (chance(c.n * 12 + i, 'food' + h.id) - 0.5) * (i < 6 ? 2.6 : 6.2), l = r * (0.5 + 0.5 * chance(c.n * 12 + i, 'way' + h.id)), x = h.x + Math.sin(a) * l, z = h.z + Math.cos(a) * l; if (c.w.free(x, z) && depthAt(x, z) < 0.45) return [x, z]; } return door(h); }
/** sideways to there, whichever side is nearer to how it stands. true when it is there */
function go(c, x, z, pace, dt, close) {
  const w = c.w, to = Math.atan2(x - w.x, z - w.z); if (!c.going) { c.going = true; w.yaw = to; const l = angDiff(c.look, to - Math.PI / 2), r = angDiff(c.look, to + Math.PI / 2); c.side = Math.abs(l) <= Math.abs(r) ? 1 : -1; }
  const there = w.walk(x, z, pace, dt, close), want = w.yaw - c.side * Math.PI / 2; c.look += Math.max(-9 * dt, Math.min(9 * dt, angDiff(c.look, want))); if (w.m) w.m.gait((pace > 0.5 ? 'Gallop' : 'Walk') + (c.side > 0 ? '' : 'R')); if (there) c.going = false; return there;
}
function face(c, to, dt) { const off = angDiff(c.look, to); c.w.turn = 0; if (Math.abs(off) < 0.12) return true; const k = Math.max(-1.4, Math.min(1.4, off * 5)); c.look += k * dt; c.w.turn = k; return false; }
const stay = (c, n) => { c.going = false; c.w.v = 0; if (c.w.m) { c.w.m.gait(null); c.w.still(n); } };
function to(c, act) { c.act = act; c.t = 0; c.going = false; }
function think(c, dt) {
  const w = c.w, h = c.h, far = w.near, fear = R.ride || R.aboard ? 0 : crabFear(far), you = w.you(); c.t += dt;
  if (c.act === 'in') { w.hide = c.k >= 1; if (c.wait > 0) c.wait -= dt; else if (far > FAR.again && out(h)) { to(c, 'up'); w.put(h.x, h.z); c.look = h.out + Math.PI / 2; c.side = -1; } return; }
  if (c.act === 'up') { w.hide = false; if (fear > 1) { to(c, 'down'); return; } c.k = Math.max(0, c.k - dt / 1.6); if (c.k > 0) { stay(c, 'Alert'); return; } if (go(c, ...door(h), GO.walk, dt, 0.06)) { to(c, 'door'); c.left = crabLong(h.id, 'door', c.n); } return; }
  if (c.act === 'down') { c.k = Math.min(1, c.k + dt / 0.35); w.v = 0; if (c.k >= 1) { to(c, 'in'); w.hide = true; c.wait = c.flee ? crabHides(h.id, c.n) : 8; c.flee = false; c.n++; } return; }
  if (c.act === 'buried') { stay(c, c.buried ? 'Buried' : 'Alert'); if (!c.buried) { c.buried = true; if (w.m) w.m.play('Bury', { once: true, fade: 0.15 }); if (far < 12) puff(w.x, w.y + 0.02, w.z, 0x6b5f4a, 5, { size: 0.05, speed: 0.4, up: 0.3 }); } if (far < 0.7 || c.t > 3.2 + (far > FAR.again ? 9 : 25)) { c.buried = false; if (w.m) w.m.play(null); to(c, far < 2 ? 'run' : 'walk'); c.to = door(h); } return; }
  if (c.act === 'run') { c.flee = true; if (go(c, h.x, h.z, GO.run, dt, 0.10)) { c.side = c.side || 1; if (w.far(h.x, h.z) < 0.35) to(c, 'down'); else if (c.t > 9) to(c, 'buried'); } return; }
  if (c.act === 'claws') { stay(c, 'Threat'); face(c, you, dt); if (fear === 3 || c.t > GO.warn) to(c, w.far(h.x, h.z) > 5.5 && fear < 3 ? 'buried' : 'run'); return; }
  if (fear === 3) { to(c, 'run'); return; } if (fear === 2) { to(c, 'claws'); return; }
  if (fear === 1) { stay(c, 'Alert'); face(c, you, dt); c.eyed = true; return; }
  if (!out(h) && c.act !== 'home') to(c, 'home');
  if (c.act === 'home') { if (go(c, h.x, h.z, GO.walk, dt, 0.08)) to(c, 'down'); return; }
  if (c.act === 'walk') { if (go(c, ...c.to, GO.walk, dt, 0.10)) { const back = w.far(...door(h)) < 0.25; to(c, back ? 'door' : 'eat'); c.left = crabLong(h.id, c.act, c.n); } return; }
  if (c.act === 'eat') { stay(c, 'Eating'); if ((c.left -= dt) <= 0) { c.n++; to(c, 'walk'); c.to = crabDoes(h.id, c.n) === 'eat' ? food(c) : door(h); } return; }
  stay(c, 'Idle'); face(c, h.out, dt); if ((c.left -= dt) <= 0) { c.n++; if (!R.noAlive && crabDoes(h.id, c.n) === 'eat') { to(c, 'walk'); c.to = food(c); } else c.left = crabLong(h.id, 'door', c.n); }
}
function updateCrabs(dt) {
  if (!R.started) return; const p = G.p; if (C.pot) potStep(dt); if (p.x > -100 || p.x < -640 || Math.abs(p.z + 110) > 290) { if (C.holes.length) { C.holes = []; draw(); for (const c of C.all) { c.h = null; if (c.w.g) c.w.g.visible = false; } } return; }
  if ((C.t -= dt) <= 0) {
    C.t = 0.7; C.holes = near(); draw(); while (C.all.length < 2) C.all.push(crab()); const mine = C.holes.filter(h => Math.hypot(h.x - p.x, h.z - p.z) < MIND);
    for (const c of C.all) { if (c.h && Math.hypot(c.h.x - p.x, c.h.z - p.z) > MIND + 5) { c.h = null; if (c.w.g) c.w.g.visible = false; } if (!c.h) { const h = mine.find(h => !C.all.some(o => o.h === h) && !moults(h.id, spellOf('crabs'))); if (h) home(c, h); } }
  }
  const live = !R.panel && !R.sleeping && !R.cinematic; for (const c of C.all) { if (!c.h) continue; const w = c.w; w.begin(); if (live) think(c, dt); else w.v = 0; w.show(dt, { ground: null, ...(c.act === 'up' || c.act === 'down' ? { speed: 0 } : {}) }); }
}

/* ---------- the one in your pot ---------- */
/** the pot comes up beside you, and if somebody is in it, its claws are up. then(): the list */
function showPot(x, z, some, then) {
  if (!C.potMesh) { const l = []; for (const [y, r] of [[0, 0.40], [0.13, 0.41], [0.26, 0.34]]) l.push(part(new THREE.TorusGeometry(r, 0.012, 6, 22), 0x3c4a44, [0, y, 0], [Math.PI / 2, 0, 0])); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; l.push(part(cyl(0.006, 0.006, 0.27, 4), 0x55685f, [Math.sin(a) * 0.385, 0.13, Math.cos(a) * 0.385], [Math.cos(a) * -0.22, 0, Math.sin(a) * 0.22])); } l.push(part(cyl(0.39, 0.39, 0.010, 20), 0x46554e, [0, -0.004, 0])); C.potMesh = vcMesh(l); C.potMesh.visible = false; R.scene.add(C.potMesh); loadWildlife(['MudCrab']).then(() => { const m = C.potCrab = wildlife('MudCrab'); if (m) { m.g.position.y = 0.01; C.potMesh.add(m.g); m.still('Threat'); } }); }
  if (C.pot) C.pot.then(); C.pot = { x, z, t: 0, then, some }; C.potMesh.visible = true; sfx('splash');
}
function potStep(dt) {
  const q = C.pot, m = C.potMesh, k = Math.min(1, (q.t += dt) / 0.9), e = k * k * (3 - 2 * k), y = Math.max(seaLevel(), heightAt(q.x, q.z)), p = G.p, d = Math.max(0.01, Math.hypot(p.x - q.x, p.z - q.z)), l = Math.max(0, d - 1.35) * e; m.position.set(q.x + (p.x - q.x) / d * l, y - 0.5 + e * 1.15, q.z + (p.z - q.z) / d * l); m.rotation.set(0.10 * Math.sin(q.t * 5), Math.atan2(p.x - m.position.x, p.z - m.position.z), 0.10 * Math.cos(q.t * 4.2)); m.visible = q.t > 0.12; if (k < 1 && Math.floor(q.t * 9) !== Math.floor((q.t - dt) * 9)) puff(m.position.x, y + 0.05, m.position.z, 0xe8f4f4, 2, { size: 0.1, speed: 0.5, up: 0.4 });
  if (C.potCrab) { C.potCrab.g.visible = q.some; if (q.some) C.potCrab.step(dt); } if (q.t > (q.some ? 2.0 : 1.1) && !R.panel) { C.pot = null; m.visible = false; q.then(); }
}
sight('crab', () => C.all.filter(c => c.h && c.w.g && c.w.g.visible && !c.w.hide && c.k < 0.3).map(c => ({ x: c.w.x, y: c.w.g.position.y + 0.06, z: c.w.z, yaw: c.look, doing: c.act === 'claws' ? 'claws' : '', spell: spellOf('crabs') })));
export { C as CRABS, updateCrabs, showPot, burrow, home as crabHome };
