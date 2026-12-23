// The gulls in the running game: one flock, on the jetty, along the edge of the sea, or on the sandbar. They stand with their faces to the wind, most of them on
// one leg, tremble a foot in the wet sand, quarrel about nothing, and all go up when somebody runs at them. The rules: src/game/gulls.js.
// Only the nearest three have a skeleton; the others are still shapes, all drawn together. R.noAlive (tests): they only stand.
import * as THREE from 'three';
import { box, part, merge } from '../core/geometry.js';
import { angDiff, clamp } from '../core/math.js';
import { GU, MAT_VC } from '../gfx/core.js';
import { G, R } from '../state.js';
import { GULL_AT, GULL_FAR as FAR, GULLS, GULL_GO as GO, GULL_LONG as LONG } from '../data/gulls.js';
import { gullCount, gullPlace, gullDoes, gullMinds } from '../game/gulls.js';
import { chance } from '../game/money.js';
import { bakeWildlife, loadWildlife, wildlife } from '../models/wildlife.js';
import { motion } from '../models/motion.js';
import { lives, spellOf } from './alive.js';
import { collide } from './collision.js';
import { FOLK_NOW } from './folk.js';
import { floorAt } from './pelicans.js';
import { SCOUT, SCOUT_MEETS } from './scout.js';
import { seaLevel } from './sea.js';
import { sight } from './sights.js';
import { sfx } from '../audio/audio.js';

lives('gull', ['gulls']);
const L = { all: [], asked: false, bodies: [], shapes: null, place: '', day: 0, on: false, chip: null, chipT: 90, clean: null, n: 0, chipM: null, up: 0, px: 0, pz: 0, fast: 0 };
const SECS = { Takeoff: 0.62, Land: 1.1, Eating: 2.4, Shout: 2.6, Preen: 4, Paddle: 3.6, Threat: 1.4 }, YOUNG = new THREE.Color(0xc0a888), WHITE = new THREE.Color(0xffffff);
const far = (x, z) => Math.hypot(G.p.x - x, G.p.z - z), night = () => G.hour < 5.8 || G.hour >= 18.4;
/** into the wind, near enough */
const wind = i => { const w = GU.uWind.value; return Math.atan2(-w.x, -w.z) + (chance(i, 'face') - 0.5) * 0.7; };

/* ---------- where there is room for one ---------- */
/** the middle of where they are now. By the sea it moves with the tide */
function middle(place) { const q = GULL_AT[place]; if (!q.tide) return q; const w = seaLevel(), z = q.z + Math.sin(G.day * 1.7) * 12; for (let x = -196; x < -160; x += 0.5) if (floorAt(x, z) < w + 0.16) return { x: x - 0.8, z, r: q.r }; return { x: q.x, z, r: q.r }; }
const free = (x, z, me) => { if (floorAt(x, z) < seaLevel() + 0.03) return false; const c = collide(x, z, 0.2); return Math.hypot(c[0] - x, c[1] - z) < 0.01 && L.all.every(b => b === me || Math.hypot((b.fly ? b.fly.to.x : b.x) - x, (b.fly ? b.fly.to.z : b.z) - z) > 0.55); };
function spot(b, place, away = 0) {
  if (L.clean && place !== 'dune') { for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283, d = LONG.off + 0.4 + Math.random() * 3.2, x = L.clean.x + Math.sin(a) * d, z = L.clean.z + Math.cos(a) * d; if (far(x, z) > LONG.off && Math.abs(floorAt(x, z) - L.clean.y) < 1.5 && free(x, z, b)) return { x, z }; } }
  const q = middle(place), deck = q.deck && b.i % 2 === 0 ? q.deck[(b.i / 2 | 0) % q.deck.length] : null; if (deck && far(...deck) > Math.max(3, away) && free(deck[0], deck[1], b)) return { x: deck[0], z: deck[1] };
  for (let i = 0; i < 40; i++) { let x, z; if (GULL_AT[place].tide) { z = q.z + (Math.random() - 0.5) * 2 * q.r; x = q.x - Math.random() * 1.6; for (let k = 0; k < 40 && floorAt(x, z) < seaLevel() + 0.05; k++) x -= 0.25; for (let k = 0; k < 40 && floorAt(x + 0.5, z) > seaLevel() + 0.10; k++) x += 0.25; } else { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * q.r; x = q.x + Math.sin(a) * d; z = q.z + Math.cos(a) * d; } if (far(x, z) > away && free(x, z, b)) return { x, z }; } return place === 'bar' ? spot(b, 'beach', away) : null;   // (the sandbar can be under water)
}
/** where one comes down that somebody has frightened: well away from them, and not over their head; when it is quiet it goes back (next) */
function clear(b, who) {
  const back = Math.atan2(b.x - who.x, b.z - who.z), [lo, hi] = FAR.again; for (let i = 0; i < 40; i++) { const a = back + (i % 2 ? 1 : -1) * (0.5 + Math.random() * 1.1), d = lo + Math.random() * (hi - lo), x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d, y = floorAt(x, z); if (y < seaLevel() + 1.6 && Math.hypot(x - who.x, z - who.z) > lo && free(x, z, b)) return { x, z }; }
  return spot(b, L.place, FAR.again[0]);
}

/* ---------- one gull ---------- */
const make = i => ({ i, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, young: false, on: false, act: 'stand', wait: 3 + i, n: i * 7, base: 'Idle', one: '', ot: 0, walk: null, fly: null, body: null, beat: i * 0.13, vy: 0 });
function sit(b, s) { Object.assign(b, { x: s.x, z: s.z, y: floorAt(s.x, s.z), yaw: wind(b.i), pitch: 0, roll: 0, v: 0, walk: null, fly: null, one: '', act: 'stand', base: night() ? 'OneLeg' : b.i % 3 ? 'OneLeg' : 'Idle', wait: 2 + 12 * chance(b.i + b.n++, 'gsit') }); }
const once = (b, n, then = null) => { b.one = n; b.ot = 0; b.then = then; };
const walk = (b, x, z, pace = GO.walk, then = null) => { b.walk = { x, z, pace, then, t: 0 }; b.one = ''; };
/** up in one jump, out over the water or the sand, and down again there */
function fly(b, to, o = {}) {
  const y = floorAt(to.x, to.z), d = Math.hypot(to.x - b.x, to.z - b.z), side = (b.i % 2 ? 1 : -1) * (0.15 + 0.1 * chance(b.i + b.n, 'side')), up = 1.6 + d * 0.10 + 2.5 * chance(b.n++, 'up'); b.walk = null; b.act = 'fly'; once(b, 'Takeoff'); if (L.chip && L.chip.b === b) L.chip = null;
  b.fly = { fx: b.x, fy: b.y, fz: b.z, cx: (b.x + to.x) / 2 + (to.z - b.z) * side, cz: (b.z + to.z) / 2 - (to.x - b.x) * side, cy: Math.max(b.y, y) + up * 1.6, to: { x: to.x, y, z: to.z }, t: 0, secs: 1.0 + d * 1.12 / GO.fly, wait: o.wait || 0, yaw: wind(b.i) }; if (far(b.x, b.z) < 30 && L.up <= 0) { L.up = 0.25; sfx('flap'); }
}
/** in the air already, and somebody is standing where it wanted to come down: on to somewhere else, without a jerk */
function on(b, to) { const f = b.fly, y = floorAt(to.x, to.z), d = Math.hypot(to.x - b.x, to.z - b.z), secs = 0.8 + d * 1.12 / GO.fly, lead = secs / 3.2; Object.assign(f, { fx: b.x, fy: b.y, fz: b.z, cx: b.x + f.vx * lead, cz: b.z + f.vz * lead, cy: Math.max(b.y, y) + 1.2 + d * 0.08, to: { x: to.x, y, z: to.z }, t: 0, secs, air: true }); }
const cry = (b, k = 1) => { const d = far(b.x, b.z); if (d < 90) sfx('gull', k * Math.max(0.12, 1 - d / 90)); };
function flight(b, dt) {
  const f = b.fly; if (f.wait > 0) { f.wait -= dt; b.ot = 0; return; } f.t = Math.min(f.secs, f.t + dt); const k0 = clamp((f.t - 0.22) / (f.secs - 0.22), 0, 1), k = f.air ? 1 - (1 - clamp(f.t / f.secs, 0, 1)) ** 1.6 : k0 * k0 * (3 - 2 * k0), j = 1 - k, x = b.x, y = b.y, z = b.z; b.x = j * j * f.fx + 2 * j * k * f.cx + k * k * f.to.x; b.z = j * j * f.fz + 2 * j * k * f.cz + k * k * f.to.z; b.y = j * j * f.fy + 2 * j * k * f.cy + k * k * f.to.y;
  const vx = (b.x - x) / dt, vz = (b.z - z) / dt, v = Math.hypot(vx, vz), left = f.secs - f.t; b.vy = (b.y - y) / dt; f.vx = vx; f.vz = vz; let a = v > 0.4 ? angDiff(b.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 7) : 0; if (left < 0.7) a = angDiff(b.yaw, f.yaw) * Math.min(1, dt * 4); b.yaw += a; b.roll += (clamp(-a / dt * 0.3, -0.7, 0.7) - b.roll) * Math.min(1, dt * 5); b.pitch += ((left > 0.6 ? clamp(-Math.atan2(b.vy, Math.max(2, v)) * 0.6, -0.5, 0.45) : 0) - b.pitch) * Math.min(1, dt * 6);
  if (f.t >= f.secs) { if (L.all.some(o => o !== b && o.on && !o.fly && Math.hypot(o.x - f.to.x, o.z - f.to.z) < 0.27)) { const s = spot(b, L.place, 0); if (s) { b.one = ''; fly(b, s); b.one = ''; return; } } b.fly = null; b.x = f.to.x; b.z = f.to.z; b.y = floorAt(b.x, b.z); b.pitch = b.roll = 0; once(b, 'Land'); b.act = 'stand'; b.base = 'Idle'; b.wait = 2 + 6 * chance(b.n++, 'landed'); if (L.clean && Math.random() < 0.5) b.wait = 1.2; }
}
/** which movement a flying one shows */
const inAir = b => { const f = b.fly, left = f.secs - f.t; if (b.one === 'Takeoff' && b.ot < SECS.Takeoff) return 'Takeoff'; return f.air && f.t < 1 ? 'Fly' : left < 0.45 ? 'Brake' : b.vy < -0.6 || left < 1.3 || (R.t + b.i * 1.3) % 3.4 > 2.5 ? 'Glide' : 'Fly'; };
function legs(b, dt) {
  const w = b.walk, dx = w.x - b.x, dz = w.z - b.z, l = Math.hypot(dx, dz); w.t += dt; if (l < 0.05 || w.t > 9) { b.walk = null; b.v = 0; if (w.then) w.then(); return; } const a = angDiff(b.yaw, Math.atan2(dx, dz)); b.yaw += clamp(a, -5 * dt, 5 * dt); b.v = 0; if (Math.abs(a) > 0.8) return; b.v = Math.min(w.pace, l / dt); const x = b.x + Math.sin(b.yaw) * b.v * dt, z = b.z + Math.cos(b.yaw) * b.v * dt, y = floorAt(x, z), met = L.all.some(o => o !== b && o.on && !o.fly && Math.hypot(o.x - x, o.z - z) < 0.27 && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - b.x, o.z - b.z));
  if (met || Math.abs(y - b.y) > 0.25 || y < seaLevel() + 0.01 || (() => { const c = collide(x, z, 0.12); return Math.hypot(c[0] - x, c[1] - z) > 0.01; })()) { b.walk = null; b.v = 0; if (w.then) w.then(); return; } b.x = x; b.z = z; b.y = y;
}
function next(b) {
  b.n++; const near = far(b.x, b.z), wet = b.y < seaLevel() + 0.28 && b.y < 1.5; let act = R.noAlive ? 'leg' : L.clean && !night() ? (b.n % 2 ? 'shout' : 'stand') : gullDoes(b.i, b.n, G.day, { wet, young: b.young, night: night() }); b.act = act; const [lo, hi] = LONG.stand; b.wait = lo + (hi - lo) * chance(G.day * 90 + b.n, 'gl' + b.i) * (night() ? 3 : 1); if (L.clean) b.wait = 2 + 3 * chance(b.n, 'cl' + b.i); b.base = act === 'leg' ? 'OneLeg' : act === 'paddle' ? 'Paddle' : 'Idle';
  const c = middle(L.place); if (!L.clean && !R.noAlive && Math.hypot(b.x - c.x, b.z - c.z) > c.r + (L.place === 'town' ? 18 : 6)) { const to = spot(b, L.place, 6); if (to) { fly(b, to); return; } }
  if (act === 'preen') once(b, 'Preen'); else if (act === 'peck') { b.wait = 3; once(b, 'Eating'); } else if (act === 'shout') { b.wait = Math.max(b.wait, 3); once(b, 'Shout'); if (near < 90) cry(b); }
  else if (act === 'walk') { const a = Math.random() * 6.283, d = 0.5 + Math.random() * 1.6; walk(b, b.x + Math.sin(a) * d, b.z + Math.cos(a) * d, GO.walk, () => { b.base = 'Idle'; b.wait = Math.min(b.wait, 4); }); b.wait += 4; }
  else if (act === 'cross' || act === 'beg') {   // at the one beside it: about nothing at all; and the young ones want to be fed
    const o = L.all.filter(q => q !== b && q.on && !q.fly && (act === 'cross' || !q.young)).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; if (!o || Math.hypot(o.x - b.x, o.z - b.z) > 5) return; const a = Math.atan2(o.x - b.x, o.z - b.z), d = Math.max(0, Math.hypot(o.x - b.x, o.z - b.z) - 0.42);
    b.wait = 9; walk(b, b.x + Math.sin(a) * d, b.z + Math.cos(a) * d, act === 'cross' ? 0.7 : GO.walk, () => { b.yaw = Math.atan2(o.x - b.x, o.z - b.z); once(b, 'Threat', () => { if (act === 'beg') once(b, 'Threat'); }); if (act === 'cross') cry(b, 0.6); if (!o.fly && !o.walk && o.act !== 'fly') { o.wait = 5; o.base = 'Idle'; walk(o, o.x + Math.sin(a) * 0.9, o.z + Math.cos(a) * 0.9, act === 'cross' ? 0.8 : GO.walk); } });
  }
}
/** one of them has found a chip, and now it is everybody's. (Not from you: nobody feeds them) */
function chip(dt) {
  if (L.chip) { const c = L.chip, b = c.b; c.t += dt; if (b.fly || c.t > LONG.chip) { L.chip = null; L.chipT = 150 + Math.random() * 200; if (!b.fly) { b.walk = null; once(b, 'Eating', () => { once(b, 'Shout'); cry(b); }); b.wait = 7; } return; } if (!b.walk) { const a = b.yaw + (Math.random() - 0.5) * 2.4; walk(b, b.x + Math.sin(a) * 1.8, b.z + Math.cos(a) * 1.8, 1.05); }
    for (const o of c.after) if (!o.fly) { const a = Math.atan2(b.x - o.x, b.z - o.z), d = Math.hypot(b.x - o.x, b.z - o.z); o.act = 'chase'; o.wait = 3; if (d > 0.5) walk(o, b.x - Math.sin(a) * 0.42, b.z - Math.cos(a) * 0.42, 0.95); else if (!o.one) once(o, 'Threat'); } return; }
  if (L.place !== 'town' || L.clean || night() || R.noAlive || (L.chipT -= dt) > 0) return; const s = L.all.filter(b => b.on && !b.fly && Math.abs(b.x + 222) > 2 && far(b.x, b.z) > 5); if (s.length < 3) { L.chipT = 20; return; } const b = s[L.n++ % s.length]; L.chip = { b, t: 0, after: s.filter(o => o !== b && Math.hypot(o.x - b.x, o.z - b.z) < 9).slice(0, 3) }; b.act = 'chip'; b.base = 'Idle'; b.one = ''; cry(b);
}
/** you are cleaning a fish: they all want to be there, but not too near, and nobody gives them any */
R.fishCleaned = () => { const p = G.p; if (!L.on || night() || G.weather === 'storm' || R.noAlive || far(middle(L.place).x, middle(L.place).z) > 130) return; const first = !L.clean; L.clean = { x: p.x, y: floorAt(p.x, p.z), z: p.z, t: LONG.clean }; if (first) move(0.5); };
function move(late = 0) { L.all.forEach((b, i) => { if (!b.on) return; const s = spot(b, L.place, 3); if (s) fly(b, s, { wait: late * i * 0.35 + 0.15 * chance(b.n, 'late') }); }); }
/** everybody in their place at once: nobody was looking */
function gullsSettle() { const q = gullCount(G.day); L.place = gullPlace({ hour: G.hour, weather: G.weather, spell: spellOf('gulls') }); L.day = G.day; L.clean = L.chip = null; while (L.all.length < GULLS.all) L.all.push(make(L.all.length)); L.all.forEach((b, i) => { b.on = false; b.x = 9999; }); L.all.forEach((b, i) => { if (i >= q.all) return; b.young = i >= q.all - q.young; const s = spot(b, L.place, 0); b.on = !!s; if (s) sit(b, s); }); }

/* ---------- drawing them ---------- */
/* the still shapes: [movement, seconds into it] */
const SHAPE = { Idle: ['Idle', 0], OneLeg: ['OneLeg', 0], Down: ['Eating', 0.55], Back: ['Shout', 1.5], W0: ['Walk', 0.10], W1: ['Walk', 0.31], F0: ['Fly', 0], F1: ['Fly', 0.09], F2: ['Fly', 0.18], F3: ['Fly', 0.27], Glide: ['Glide', 0], Brake: ['Brake', 0.05] }, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function shape(b) { if (b.fly) { const n = b.fly.wait > 0 ? 'Idle' : inAir(b); return n === 'Glide' || n === 'Brake' ? n : 'F' + Math.floor(((R.t + b.beat) / 0.36 % 1) * 4); } if (b.one === 'Land') return b.ot < 0.45 ? 'Brake' : 'Idle'; if (b.v > 0.05) return Math.floor((R.t + b.beat) * (b.v > 0.6 ? 8 : 4.8)) % 2 ? 'W0' : 'W1'; if (b.one === 'Eating' || b.one === 'Threat') return 'Down'; if (b.one === 'Shout') return b.ot < 0.9 ? 'Down' : 'Back'; return b.base === 'OneLeg' ? 'OneLeg' : 'Idle'; }
function load() { L.asked = true; loadWildlife(['Gull', 'YoungGull']).then(() => { const l = bakeWildlife('Gull', SHAPE); if (!l) return; L.shapes = {}; for (const n in l) { const m = L.shapes[n] = new THREE.InstancedMesh(l[n], MAT_VC, GULLS.all); m.frustumCulled = false; for (let i = 0; i < GULLS.all; i++) m.setColorAt(i, WHITE); m.count = 0; R.scene.add(m); }   // (always with colours: the grass has them too, and r128 mixes the two kinds up)
  for (const k of ['Gull', 'YoungGull']) for (let i = 0; i < GULLS.near; i++) { const m = wildlife(k); if (!m) continue; m.g.visible = false; m.g.rotation.order = 'YXZ'; R.scene.add(m.g); L.bodies.push({ m, young: k === 'YoungGull', b: motion(m, 'Gull'), of: null, shown: '' }); }
  L.chipM = new THREE.Mesh(merge([part(box(0.011, 0.010, 0.075), 0xe8c25a, [0, 0, 0], null, null, 0.05)]), MAT_VC); L.chipM.visible = false; R.scene.add(L.chipM); }); }
function draw(dt) {
  if (!L.shapes) return; const near = L.all.filter(b => b.on && far(b.x, b.z) < GULLS.fine).sort((a, b) => far(a.x, a.z) - far(b.x, b.z)).slice(0, GULLS.near); for (const q of L.bodies) if (q.of && !near.includes(q.of)) { q.of.body = null; q.of = null; q.m.g.visible = false; } for (const b of near) if (!b.body) { const q = L.bodies.find(q => !q.of && q.young === b.young); if (q) { q.of = b; b.body = q; q.shown = ''; q.b.moved(); q.m.play(null); } }
  for (const n in L.shapes) L.shapes[n].count = 0;
  for (const b of L.all) {
    if (!b.on) continue; const q = b.body; if (!q) { const m = L.shapes[shape(b)]; _e.set(b.pitch, b.yaw, b.roll); m.setMatrixAt(m.count, _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e), _s)); m.setColorAt(m.count, b.young ? YOUNG : WHITE); m.count++; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; continue; }
    const g = q.m.g; g.visible = true; g.position.set(b.x, b.y, b.z); g.rotation.set(b.pitch, b.yaw, b.roll); const want = b.fly ? b.fly.wait > 0 ? '' : inAir(b) : b.one; if (want !== q.shown) { q.shown = want; if (!want) q.m.play(null); else q.m.play(want, { once: !!SECS[want], fade: want === 'Takeoff' || want === 'Land' ? 0.08 : 0.2 }); }
    q.m.still(b.base); const d = far(b.x, b.z), watch = d < 7 && !b.fly && !b.one && b.base === 'Idle' ? { x: G.p.x, y: G.p.y + 1.5, z: G.p.z } : null, turn = angDiff(b.was === undefined ? b.yaw : b.was, b.yaw) / Math.max(dt, 1e-3); b.was = b.yaw; q.b.step(dt, { speed: b.fly ? 0 : b.v, turn: b.fly || b.v ? 0 : turn, near: b.fly ? 99 : d, look: watch, ground: b.fly ? null : floorAt });
  }
  const c = L.chip && L.chip.b; L.chipM.visible = !!c; if (c) { const h = c.body && c.body.m.bone('Head'); if (h) { h.updateWorldMatrix(true, false); L.chipM.position.copy(h.localToWorld(_p.set(0, 0.002, 0.066))); } else L.chipM.position.set(c.x + Math.sin(c.yaw) * 0.17, c.y + 0.26, c.z + Math.cos(c.yaw) * 0.17); L.chipM.rotation.y = c.yaw + 1.4; }
}
function updateGulls(dt) {
  if (!R.started) return; const live = !R.panel && !R.sleeping && !R.cinematic, want = gullPlace({ hour: G.hour, weather: G.weather, spell: spellOf('gulls') }), c = middle(L.place || want), d = far(c.x, c.z), p = G.p, s = Math.hypot(p.x - L.px, p.z - L.pz) / Math.max(dt, 1e-3); L.px = p.x; L.pz = p.z; L.fast += ((s < 30 ? s : 0) - L.fast) * Math.min(1, dt * 8); L.up -= dt;
  const q = GULL_AT[want], by = Math.min(d, far(q.x, q.z)); if (by > 170) { if (L.on) { L.on = false; for (const b of L.all) b.on = false; draw(dt); } return; }
  if (!L.asked && !R.panel) load(); if (!L.on || L.day !== G.day && by > 45) { L.on = true; gullsSettle(); }
  if (want !== L.place) { L.place = want; L.clean = null; if (by > 90 || R.noAlive) gullsSettle(); else move(1); }
  if (live) {
    if (L.clean && ((L.clean.t -= dt) < 0 || far(L.clean.x, L.clean.z) > 25)) { L.clean = null; move(1); } chip(dt); const dog = SCOUT.m && !R.noAlive ? SCOUT : null;
    for (const b of L.all) {
      if (!b.on) continue; if (b.one) { b.ot += dt; if (b.ot >= SECS[b.one]) { const t = b.then; b.one = ''; b.then = null; if (t) t(); } } if (b.fly) { const f = b.fly, left = f.secs - f.t, near = (q, m) => q && Math.hypot(q.x - f.to.x, q.z - f.to.z) < m; if (f.t > 0.8 && left > 0.5 && left < 1.8 && !R.noAlive && (near(p, FAR.fly) || near(dog, dog && dog.v > 1.6 ? FAR.hunt * 1.6 : FAR.dog))) { const s = clear(b, near(p, FAR.fly) ? p : dog); if (s) on(b, s); } flight(b, dt); continue; } if (b.walk) legs(b, dt); else b.v = 0;
      const mind = R.noAlive || R.aboard && far(b.x, b.z) > 1 ? '' : gullMinds(far(b.x, b.z), L.fast), hound = dog && Math.hypot(dog.x - b.x, dog.z - b.z) < (dog.v > 1.6 ? FAR.hunt : FAR.dog);
      if (mind === 'fly' || hound) { const s = clear(b, mind === 'fly' ? p : dog); if (s) { fly(b, s); if (Math.random() < 0.35) cry(b); } else { const a = Math.atan2(b.x - p.x, b.z - p.z); walk(b, b.x + Math.sin(a) * 2, b.z + Math.cos(a) * 2, GO.run); } continue; }
      if (mind === 'aside' && !L.clean && b.act !== 'aside' && b.act !== 'chip') { b.act = 'aside'; b.base = 'Idle'; b.one = ''; b.wait = 4; const a = Math.atan2(b.x - p.x, b.z - p.z) + (chance(b.n++, 'as') - 0.5) * 1.4; walk(b, b.x + Math.sin(a) * 1.7, b.z + Math.cos(a) * 1.7, 0.6); }
      if (!R.noAlive && !b.walk) for (const id in FOLK_NOW) { const f = FOLK_NOW[id]; if (f && f.q && f.q.g && f.q.g.visible && Math.hypot(f.x - b.x, f.z - b.z) < FAR.folk) { const s = spot(b, L.place, 2); if (s) fly(b, s); break; } }
      if (b.fly) continue; if (floorAt(b.x, b.z) < seaLevel() - 0.02) { const s = spot(b, L.place, 2.5); if (s) Math.hypot(s.x - b.x, s.z - b.z) < 2.5 ? walk(b, s.x, s.z, 0.5) : fly(b, s); }   // (the tide)
      if (!b.walk && !b.one) { const a = angDiff(b.yaw, wind(b.i)); if (b.act !== 'aside' && b.base !== 'OneLeg' && Math.abs(a) > 0.25) b.yaw += clamp(a, -1.5 * dt, 1.5 * dt); if ((b.wait -= dt) <= 0) next(b); }
    }
  }
  draw(dt);
}
SCOUT_MEETS.push(() => { let best = null, d = 9; if (!L.on || night()) return null; for (const b of L.all) if (b.on && !b.fly) { const l = Math.hypot(b.x - SCOUT.x, b.z - SCOUT.z); if (l < d) { d = l; best = b; } } return best && { x: best.x, z: best.z, kind: 'gull' }; });
sight('gull', () => L.on ? L.all.filter(b => b.on && far(b.x, b.z) < 60).map(b => ({ x: b.x, y: b.y + 0.2, z: b.z, yaw: b.yaw, long: b.fly ? 0.7 : 0.42, doing: b.one === 'Shout' ? 'shout' : '', spell: spellOf('gulls') })) : null);
export { L as GULL_FLOCK, updateGulls, gullsSettle, fly as gullFlies };
