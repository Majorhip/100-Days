// The crocs of the river and the mangroves: where they lie, the marks they leave, how they warn you, and what happens if
// you stay anyway. The rules are in src/game/estuary.js, the numbers and the places in src/data/estuary.js.
// One model is enough: the crocs live so far apart that you never see two at once.
// Always three warnings, and always six seconds after the last one. Boats, jetties and the creek are safe. Nothing gory:
// the screen goes dark and Uncle Ray says what went wrong.
import * as THREE from 'three';
import { angDiff, clamp } from '../core/math.js';
import { box, cyl, part, merge } from '../core/geometry.js';
import { vcMesh, MAT_VC } from '../gfx/core.js';
import { G, R, setG } from '../state.js';
import { CROCS, CROC } from '../data/estuary.js';
import { crocAt, crocStep } from '../game/estuary.js';
import { nextAct } from '../game/alive.js';
import { ACTS } from '../data/alive.js';
import { chance } from '../game/money.js';
import { seasonAt } from '../game/season.js';
import { levelOf } from '../data/difficulty.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { motion } from '../models/motion.js';
import { lives, spellOf } from './alive.js';
import { sight } from './sights.js';
import { body } from './bodies.js';
import { heightAt } from './terrain.js';
import { depthAt, seaLevel } from './sea.js';
import { spotAt } from './spots.js';
import { puff, nightAmount } from './sky.js';
import { restoreNode } from './gathering.js';
import { NODES } from './nodes.js';
import { SCOUT } from './scout.js';
import { groundAt } from '../player/movement.js';
import { inv } from '../player/inventory.js';
import { stopFishing } from '../player/fishing.js';
import { blackout } from '../player/health.js';
import { POIS } from '../player/targeting.js';
import { removeStructure } from '../build/structures.js';
import { readSave, mergeSave, applyWorldState } from '../save.js';
import { showMessage } from '../ui/panels.js';
import { hint, uiFade, uiDamage } from '../ui/hud.js';
import { lesson } from '../ui/tips.js';
import { $ } from '../ui/dom.js';
import { sfx } from '../audio/audio.js';

/* m: the model. b: how it moves (models/motion.js). c: whose turn it is. mode: what it is doing (ACTS.croc, in data/alive.js), t: for how
   many seconds. want: where it should be at this hour. w: how interested it is (game/estuary.js). lurk: it came up near you, away from home.
   edge: how far you are from the water. safe: the last safe place you stood. calm: seconds in which nothing starts.
   out: which ones you have frightened into the water, and until when (hours since day 1) */
const C = { m: null, b: null, c: null, mode: 'away', want: 'away', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: 0, under: 0, goal: null, pool: null, home: null, w: { m: 0, said: 0, t: 0 }, edge: 99, deep: 0, wild: false, safe: null, calm: 0, look: 0, out: {}, eyes: null, show: null, lurk: false, far: {}, nest: null };
const WEST = -262;   // no crocs come this far down the river: the town is there
const now = () => G.day * 24 + G.hour, far = (x, z) => Math.hypot(G.p.x - x, G.p.z - z);
const RAY = ['You were too close to the water, kiddo. That\'s where crocs hide.', 'Always stay five big steps back from the water, kiddo.', 'I found your hat, kiddo. The croc kept your sandwich.'];

/* ---------- where the water is ---------- */
/** metres to the nearest water a croc could use, up to 8; 0: you are in it */
function edgeAt(x, z) {
  if (depthAt(x, z) > 0.12) return 0;
  for (const r of [1, 2, 3, 4, 5, 6, 8]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (depthAt(X, Z) > 0.2 && crocWater(X, Z)) return r; }
  return 99;
}
const crocWater = (x, z) => { if (x > WEST) return false; const s = spotAt(x, z); return s === 'river' || s === 'mangrove'; };
/** standing on boards, well above the water */
const onBoards = () => groundAt(G.p.x, G.p.z) > heightAt(G.p.x, G.p.z) + 0.3 && G.p.y > seaLevel() + 0.35;

/* each one is a bit different, as Ray's signs say. Style only: the danger is the same for all.
   shy: how close you may come before it slides in (13 m for the rest). pace: how fast it goes about. gape: how often it lies with its mouth
   open. early: the hour it starts to patrol. still: it hardly swims about */
const STYLE = { beryl: { shy: 14.5 }, kevin: { gape: 0.3 }, doris: { early: 15.5 }, gary: { pace: 1.15, gape: 0.9 }, trevor: { pace: 0.8 }, princess: { still: true, pace: 0.85, gape: 0.2 } };
lives('croc', CROCS.map(c => c.id));

/* ---------- building it ---------- */
/** the slide: a smooth, darker groove down the mud, from where it lies to the water. One ribbon that follows the ground */
function slide1(c, out) {
  const dx = Math.cos(c.to), dz = Math.sin(c.to), W = [-0.62, -0.4, -0.2, 0, 0.2, 0.4, 0.62], pos = [], col = [], idx = [], n = 34, mud = new THREE.Color(0x857760), wet = new THREE.Color(0x54493a), k = new THREE.Color();
  for (let i = 0; i <= n; i++) { const d = -3 + i * 0.42, bend = Math.sin(d * 0.5 + c.x) * 0.22, wide = Math.min(1, (i + 1) / 5, (n - i + 0.3) / 7) * (1 + 0.12 * Math.sin(i * 1.7)); W.forEach((w, j) => { const s = w * wide + bend, x = c.x + dx * d - dz * s, z = c.z + dz * d + dx * s, e = Math.abs(j - 3) / 3; pos.push(x, heightAt(x, z) + (e > 0.99 ? -0.02 : 0.02), z); k.copy(wet).lerp(mud, e * e); col.push(k.r, k.g, k.b); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); out.push(g.toNonIndexed());
}
/** another place to lie, along the same bank and as high, so it has two. { x, z, to } or null */
function otherBank(c, sign) {
  const h = heightAt(c.x, c.z); let best = null, most = -9;
  for (const side of [-1, 1]) for (let s = 9; s <= 17; s += 1) for (let d = -7; d <= 7; d += 0.5) {
    const x = c.x + Math.cos(c.to) * d - Math.sin(c.to) * s * side, z = c.z + Math.sin(c.to) * d + Math.cos(c.to) * s * side; if (Math.abs(heightAt(x, z) - h) > 0.12 || Math.hypot(x - sign[0], z - sign[1]) > 20 || Math.hypot(x - sign[0], z - sign[1]) < 8) continue;
    let to = c.to, low = 9; for (let a = -1; a <= 1; a += 0.2) { const k = heightAt(x + Math.cos(c.to + a) * 9, z + Math.sin(c.to + a) * 9) + heightAt(x + Math.cos(c.to + a) * 16, z + Math.sin(c.to + a) * 16) + Math.abs(a) * 0.1; if (k < low) { low = k; to = c.to + a; } }
    const k = -low - Math.abs(d) * 0.05; if (low < -2.4 && k > most) { most = k; best = { x, z, to, id: c.id }; }
  }
  return best;
}
/** dry ground about 12 m behind it */
function signSpot(c) { let best = null, most = -9; for (let r = 9; r < 16; r += 1) for (let a = -1.2; a < 1.21; a += 0.2) { const x = c.x + Math.cos(c.to + Math.PI + a) * r, z = c.z + Math.sin(c.to + Math.PI + a) * r, k = Math.min(1.7, heightAt(x, z)) - Math.abs(a) * 0.2 - Math.abs(r - 12) * 0.05; if (k > most) { most = k; best = [x, z]; } } return best; }
function buildCrocs(scene) {
  C.file = loadWildlife(['Croc']);
  const out = [], slab = [];
  for (const c of CROCS) {
    slide1(c, slab);
    // Ray's sign, on the land side
    const sign = signSpot(c), [x, z] = sign, far = otherBank(c, sign); if (far) { C.far[c.id] = far; slide1(far, slab); }
    const y = heightAt(x, z), yaw = Math.atan2(x - c.x, z - c.z), f = (px, py, pz) => [x + Math.cos(yaw) * px + Math.sin(yaw) * pz, y + py, z - Math.sin(yaw) * px + Math.cos(yaw) * pz];
    out.push(part(cyl(0.05, 0.06, 2, 7), 0x77603f, f(0, 0.8, 0)), part(box(0.95, 0.72, 0.05), 0xf2c230, f(0, 1.6, 0.06), [0, yaw, 0]), part(box(0.84, 0.61, 0.02), 0x1f1d1a, f(0, 1.6, 0.09), [0, yaw, 0]));
    // a croc in yellow: jaws, eye, back
    const y0 = 0xf2c230; for (const [px, py, w, h, r] of [[0.14, 1.68, 0.44, 0.07, 0.22], [0.12, 1.54, 0.46, 0.07, -0.12], [-0.16, 1.62, 0.24, 0.22, 0], [-0.1, 1.76, 0.09, 0.09, 0]]) out.push(part(box(w, h, 0.02), y0, f(px, py, 0.105), [0, yaw, r]));
    for (let i = 0; i < 4; i++) out.push(part(box(0.035, 0.07, 0.02), 0xffffff, f(0.06 + i * 0.09, 1.62, 0.115), [0, yaw, 0]));
    POIS.push({ id: 'crocsign' + c.id, x, y: y + 1.5, z, reach: 4.2, tall: 0.3, label: 'Read the sign', act: () => { seen(c); showMessage('🐊 ' + c.n + ' lives here', 'Stay <b>5 big steps</b> from the water.<br>Never swim here.<br><br><span class="dim">' + SIGNS[c.id] + '</span>', null, 'OK'); } });
  }
  const m = vcMesh(out), g = new THREE.Mesh(merge(slab), MAT_VC); m.castShadow = true; m.receiveShadow = g.receiveShadow = true; scene.add(m, g); C.marks = g; buildNest(scene);
}
/** Doris's nest: a heap of mud and grass on the land side of her place, from the day she starts to guard it */
function buildNest(scene) {
  const c = CROCS.find(c => c.id === 'doris'), x = c.x - Math.cos(c.to) * 4.2, z = c.z - Math.sin(c.to) * 4.2, y = heightAt(x, z), out = [part(cyl(0.45, 1.25, 0.5, 11), 0x5d4c36, [x, y + 0.2, z]), part(cyl(0.2, 0.62, 0.24, 9), 0x6d5b3c, [x + 0.06, y + 0.52, z])];
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.25 + (i * 7 % 10) / 10 * 0.9; out.push(part(box(0.5, 0.03, 0.05), [0x8a7a45, 0x747a3c, 0x5f5130][i % 3], [x + Math.cos(a) * r, y + 0.62 - r * 0.42, z + Math.sin(a) * r], [0.2 * Math.sin(i), a + 1.1, -0.3])); }
  const m = vcMesh(out); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m); C.nest = m;
}
const SIGNS = { beryl: 'Ray: "Beryl is shy. Beryl is also four metres long."', kevin: 'Ray: "Kevin does not like visitors."', doris: 'Ray: "Doris is fifty years old. She still has all her teeth."', gary: 'Ray: "Gary ate one of my boots. He did not like it."', trevor: 'Ray: "He is huge, so I gave him a name that isn\'t scary."', princess: 'Ray: "Do not try to kiss her. She is not that kind of princess."' };
/** once the models are here, behind the loading bar (src/boot.js) */
async function crocsArrive() {
  await C.file; C.m = wildlife('Croc'); if (!C.m) return; C.b = motion(C.m, 'Croc'); C.m.g.rotation.order = 'YXZ'; C.m.g.position.y = -300; R.scene.add(C.m.g);
  const eye = new THREE.MeshBasicMaterial({ color: 0xff5a3c }), g = C.eyes = new THREE.Group(); for (const s of [-0.13, 0.13]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), eye); e.position.set(s, 0, 0); g.add(e); } g.visible = false; R.scene.add(g);
  body(() => { if (C.mode === 'away' || !C.c || !C.m.g.visible || C.under > 0.5) return null; const s = C.c.big, a = Math.sin(C.yaw) * s, b = Math.cos(C.yaw) * s; return RING.map(([d, r]) => [C.x + a * d, C.z + b * d, r * s]); });
}
const RING = [[1.55, 0.34], [0.6, 0.52], [-0.4, 0.5], [-1.4, 0.32]];   // head, chest, hips and tail: [metres along its back, how wide], for a 4.7 m one
/** you know about this one: it goes on the map */
function seen(c) { G.wild.crocs = G.wild.crocs || {}; if (!G.wild.crocs[c.id]) G.wild.crocs[c.id] = G.day; }
const crocMarks = () => CROCS.filter(c => G.wild.crocs && G.wild.crocs[c.id]).map(c => ['🐊', c.x, c.z]);

/* ---------- what it does ---------- */
/** where it lies these days: when it is full and lazy, or on a flood, that is its other place (never in the first, mild month) */
function place(c) { const f = C.far[c.id]; return f && !R.noAlive && (R.flood > 0 || G.day > 30 && spellOf(c.id) === 'full') ? f : c; }
/** the first water deep enough to float in, down the slide; at the lowest tides, the deepest there is */
function pool(c) { let best = null, most = -9; for (let d = 3; d < 45; d += 1) { const x = c.x + Math.cos(c.to) * d, z = c.z + Math.sin(c.to) * d, k = depthAt(x, z); if (k > 0.8) return { x, z }; if (k > most) { most = k; best = { x, z }; } } return best; }
/** the nearest water it can float in, from here, whichever way that is; at the lowest tides, the deepest there is */
function waterWay(x, z) { let best = { x, z }, most = depthAt(x, z) + 0.12; for (let r = 1; r < 60; r += r < 12 ? 1 : 2) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, k = depthAt(X, Z); if (k > most && crocWater(X, Z)) { best = { x: X, z: Z }; if (k > 0.7) return best; most = k; } } return best; }
const luck = word => chance(G.day * 96 + Math.floor(G.hour * 4), word + C.c.id), WATER = { water: 1, sink: 1 }, LAND = { bank: 1, walkin: 1, haul: 1, leave: 1 }, simple = m => m === 'away' ? 'away' : m === 'bank' ? 'bank' : 'water';
/** start doing something else */
function go(mode) {
  const from = C.mode; C.mode = mode; C.t = 0; C.goal = null; C.now = null; C.m.play(null); C.m.gait(null);
  if (mode === 'bank') C.m.still(pose()); else if (WATER[mode]) C.m.still('Float'); else C.m.still('Idle');
  if (mode === 'leave' || mode === 'walkin') C.goal = waterWay(C.x, C.z);
  if (mode === 'slide') { C.goal = waterWay(C.x, C.z); C.from = { x: C.x, z: C.z }; C.wet = 0; C.m.play('Slide'); }
  if (mode === 'sink') { C.len = from === 'slide' || C.tired ? 20 + 19 * luck('under') : 12 + 13 * luck('under'); C.tired = false; bubbles(); }
}
/** how it lies in the sun, for half an hour at a time */
function pose() { if (R.noAlive) return C.c.id === 'gary' || C.c.id === 'princess' ? 'Idle' : 'Gape'; const k = luck('pose'), g = (STYLE[C.c.id] || {}).gape || 0.5; return k < g ? 'Gape' : k < g + 0.3 ? 'Asleep' : 'Idle'; }
const bubbles = () => puff(C.x, seaLevel() + 0.04, C.z, 0xd8e8ea, 6, { size: 0.1, speed: 0.3, up: 0.6 });
/** put it somewhere, with nobody looking */
function put(mode) {
  const c = C.c; C.mode = mode; C.t = 0; C.lurk = false; C.under = 0; C.goal = null; C.now = null; C.tired = false; C.home = place(c); C.pool = pool(C.home); C.b.moved(); if (mode === 'away') return; C.yaw = Math.atan2(Math.cos(C.home.to), Math.sin(C.home.to));
  C.m.play(null); C.m.gait(null); if (mode === 'bank') { C.x = C.home.x; C.z = C.home.z; C.m.still(pose()); } else { Object.assign(C, C.pool); C.m.still('Float'); }
}
function slide() { C.out[C.c.id] = now() + 1.5; go('slide'); sfx('splash'); }
/** a place in the water near you for one to come up. It is never closer than 13 metres */
function surface() {
  const p = G.p; let best = null, most = -9; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 13 + i % 5 * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (depthAt(x, z) < 0.7 || !crocWater(x, z)) continue; const k = -(Math.cos(a) * -Math.sin(p.yaw) + Math.sin(a) * -Math.cos(p.yaw)); if (k > most) { most = k; best = { x, z }; } }
  if (best) { Object.assign(C, best); go('water'); C.under = 1; C.b.moved(); C.lurk = true; C.yaw = Math.atan2(p.x - C.x, p.z - C.z); puff(C.x, seaLevel() + 0.05, C.z, 0xd8e8ea, 8, { size: 0.12, speed: 0.4, up: 0.7 }); }
}
/** turn towards a place, and go there: on land it stops to turn round, in small steps. Returns [metres a second, radians a second, how far it still is] */
function towards(t, dt, speed, wet) {
  const dx = t.x - C.x, dz = t.z - C.z, d = Math.hypot(dx, dz), off = angDiff(C.yaw, Math.atan2(dx, dz)), round = !wet && Math.abs(off) > (C.turning ? 0.25 : 0.7); C.turning = round; if (d < 0.05) return [0, 0, d];
  const most = wet ? 1.3 : round ? 1.15 : 0.45, turn = clamp(off / Math.max(dt, 1e-3), -most, most); C.yaw += turn * dt; const v = round ? 0 : Math.min(speed, d / Math.max(dt, 1e-3)); C.x += Math.sin(C.yaw) * v * dt; C.z += Math.cos(C.yaw) * v * dt; return [v, turn, d];
}
/** swimming: only where it can float */
function swim(t, dt, speed) { const x = C.x, z = C.z, [v, turn, d] = towards(t, dt, speed, true); if (depthAt(C.x, C.z) > 0.45) return [v, turn, d]; C.x = x; C.z = z; return [0, turn, d]; }
/** somewhere else in its own pool, 8 metres away at the most */
function drift() { const h = C.pool, k = (STYLE[C.c.id] || {}).still ? 0.3 : 1, a = luck('way' + Math.floor(C.t)) * 6.2832; for (const r of [8, 5, 2.5]) { const x = h.x + Math.cos(a) * r * k, z = h.z + Math.sin(a) * r * k; if (depthAt(x, z) > 0.7 && crocWater(x, z)) return { x, z }; } return { ...h }; }
const patrols = () => G.hour >= ((STYLE[C.c.id] || {}).early || 17.5) || G.hour < 7 || spellOf(C.c.id) === 'hungry';
function move(dt) {
  const p = G.p, c = C.c, w = C.w, s = c.big, pace = s * ((STYLE[c.id] || {}).pace || 1), d = Math.hypot(p.x - C.x, p.z - C.z); C.t += dt; let v = 0, turn = 0, down = 0;
  if ((C.see = (C.see || 0) - dt) <= 0) { C.see = 0.5; C.home = place(c); C.pool = pool(C.home); }
  const next = nextAct('croc', C.mode, C.t); if (next !== C.mode && !(C.mode === 'water' && (w.said || C.lurk || R.noAlive))) { if (C.mode === 'strike') C.tired = true; const tired = C.tired; go(next); C.tired = tired; }
  if (C.mode === 'bank') { if (C.want !== 'bank') go('walkin'); else if (d > 20 && C.t % 25 < dt) C.m.still(pose()); else if (d < 20) C.m.still('Idle'); }
  else if (C.mode === 'walkin' || C.mode === 'leave') {
    if (C.mode === 'leave' && depthAt(C.x, C.z) > 0.45) { const tired = C.tired; go('water'); C.tired = tired; return; }
    C.m.gait(C.t < 2.5 ? 'Crawl' : null); const [a, b, far] = towards(C.goal, dt, (C.mode === 'leave' ? 1 : 0.64) * pace, false); v = a; turn = b; if (far < 0.5) { go('water'); return; } if (C.mode === 'leave' && d < 4 * s && !C.tired && C.t < dt * 1.5) { C.m.play('Hiss', { once: true }); sfx('crocgrowl'); }
    if (!C.turning && depthAt(C.x + Math.sin(C.yaw) * 1.6 * s, C.z + Math.cos(C.yaw) * 1.6 * s) > 0.12) go('slide');
  } else if (C.mode === 'slide') {
    const k = Math.min(1, C.t / ACTS.croc.slide.most), q = k * k * (3 - 2 * k), x = C.x, z = C.z, a = Math.atan2(C.goal.x - C.from.x, C.goal.z - C.from.z); if (Math.hypot(C.goal.x - C.from.x, C.goal.z - C.from.z) > 0.5) C.yaw += clamp(angDiff(C.yaw, a), -dt * 3, dt * 3); C.x = C.from.x + (C.goal.x - C.from.x) * q; C.z = C.from.z + (C.goal.z - C.from.z) * q; v = Math.hypot(C.x - x, C.z - z) / Math.max(dt, 1e-3);
    if (!C.wet && depthAt(C.x, C.z) > 0.3) { C.wet = 1; sfx('splash'); puff(C.x, seaLevel() + 0.1, C.z, 0xe8f2f2, 14, { size: 0.24, speed: 1.6, up: 1.8 }); }
  } else if (C.mode === 'water') {
    const near = [99, 10, 6, 3.4][w.said];
    if (C.tired) { C.tired = false; go('sink'); C.len = 20 + 19 * luck('under'); }
    else if (w.said && C.calm <= 0) { C.t = Math.min(C.t, 30); if (d > near) [v, turn] = swim(p, dt, w.said > 1 ? 1.7 : 0.8); else { turn = clamp(angDiff(C.yaw, Math.atan2(p.x - C.x, p.z - C.z)) / Math.max(dt, 1e-3), -1.3, 1.3); C.yaw += turn * dt; } }
    else if (depthAt(C.x, C.z) < 0.4 && C.t > 1 && (C.dry = (C.dry || 0) - dt) <= 0) { C.dry = 2; const to = waterWay(C.x, C.z); if (Math.hypot(to.x - C.x, to.z - C.z) > 1.5) go('leave'); }   // the tide went out from under it
    else if (C.lurk) { if (C.t > 6 && w.m <= 0) go('sink'); }
    else if (C.want === 'bank' && d > 16 && !w.m) go('haul');
    else if (R.noAlive) { if (Math.hypot(C.pool.x - C.x, C.pool.z - C.z) > 1.5) [v, turn] = swim(C.pool, dt, 0.6); }
    else { if (!C.goal || C.t > C.till) { C.goal = drift(); C.till = C.t + (patrols() ? 14 : 30); } if (Math.hypot(C.goal.x - C.x, C.goal.z - C.z) > 0.8) [v, turn] = swim(C.goal, dt, patrols() ? 0.7 * pace : 0.22); }
  } else if (C.mode === 'sink') {
    down = 1; if (w.said) go('water'); else if (C.t > C.len) { if (C.lurk) { C.lurk = false; C.c = null; C.m.g.visible = false; return; } if (C.want === 'away') { C.mode = 'away'; return; } bubbles(); go('water'); } else if (C.t > 2) { C.goal = C.goal || (C.lurk ? { x: C.x, z: C.z } : drift()); [v, turn] = swim(C.goal, dt, 0.6); }
  } else if (C.mode === 'haul') {
    if (C.want !== 'bank') go('walkin'); else { const far = Math.hypot(C.home.x - C.x, C.home.z - C.z); C.m.gait(depthAt(C.x, C.z) > -0.1 ? 'Haul' : null);
      if (far > 0.4 && !C.round) [v, turn] = towards(C.home, dt, 0.62 * pace, false); else { C.round = true; const off = angDiff(C.yaw, Math.atan2(Math.cos(C.home.to), Math.sin(C.home.to))); C.m.gait(null); turn = clamp(off / Math.max(dt, 1e-3), -0.62, 0.62); C.yaw += turn * dt; if (Math.abs(off) < 0.08) go('bank'); } }
  }
  if (C.mode !== 'haul') C.round = false;
  // how high it is: on the ground, or floating where the water is deep enough
  const h = heightAt(C.x, C.z), wet = seaLevel(), float = wet + FLOAT * s, afloat = float > h, water = depthAt(C.x, C.z), deep = Math.max(0, Math.min(1.1, water - 0.5 * s)); C.under += clamp(down - C.under, -dt * 0.9, dt * 0.5);
  const y = Math.max(h, float - C.under * deep); C.y = C.mode === 'bank' || C.fresh ? y : C.y + (y - C.y) * Math.min(1, dt * 7);
  const f = 1.4 * s, slope = afloat ? 0 : -Math.atan2(heightAt(C.x + Math.sin(C.yaw) * f, C.z + Math.cos(C.yaw) * f) - heightAt(C.x - Math.sin(C.yaw) * f, C.z - Math.cos(C.yaw) * f), 2 * f); C.pitch += (slope - C.pitch) * (C.mode === 'bank' ? 1 : Math.min(1, dt * 6));
  const fat = R.noAlive ? 1 : { full: 1.07, hungry: 0.96 }[spellOf(c.id)] || 1; C.m.g.position.set(C.x, C.y, C.z); C.m.g.rotation.set(C.pitch, C.yaw, 0); C.m.g.scale.set(s * fat, s, s);
  const free = WATER[C.mode] || afloat && LAND[C.mode]; if (free && v > 0.05) { if (C.now !== 'Swim') { C.now = 'Swim'; C.m.play('Swim', { fade: 0.5 }); } } else if (C.now === 'Swim') { C.now = null; C.m.play(null); } if (C.now === 'Swim') C.m.rate(clamp(0.45 + v * 0.7, 0.5, 1.8));   // (faster beats for more speed, and no wider)
  const sees = d < 20 && C.mode !== 'sink' && (C.mode !== 'water' || w.said > 0) && C.mode !== 'slide';
  C.b.step(dt, { speed: v / s, turn, near: d, afloat: free || afloat || C.mode === 'slide', look: sees ? { x: p.x, y: p.y + 1.3, z: p.z } : null, ground: afloat || C.mode === 'strike' || C.mode === 'slide' ? null : heightAt, puffed: C.mode === 'hold' || C.mode === 'leave' ? 1 : 0 });
  if (free && v > 0.5 && !down && (C.wave = (C.wave || 0) - dt) <= 0) { C.wave = 0.35; for (const k of [-1, 1]) puff(C.x + Math.sin(C.yaw) * 1.6 * s + Math.cos(C.yaw) * 0.4 * k, wet + 0.03, C.z + Math.cos(C.yaw) * 1.6 * s - Math.sin(C.yaw) * 0.4 * k, 0xcfe0e2, 1, { size: 0.09, speed: 0.25, up: 0.05, g: 0.1, grow: 3 }); }
  // its eyes shine red in your light, as real ones do
  const shine = nightAmount() > 0.5 && (R.lampOn || R.torchLight.userData.on), e = C.eyes; e.visible = shine && d < 70 && C.m.g.visible && C.under < 0.3; if (e.visible) { e.position.set(0, 0, 0); C.m.bone('Head').getWorldPosition(e.position); e.position.y += 0.16 * s; e.position.x += Math.sin(C.yaw) * 0.12; e.position.z += Math.cos(C.yaw) * 0.12; e.rotation.y = C.yaw; }
}
const FLOAT = -0.42;   // how far under the surface its belly line sits, in metres for a 4.7 m one

/* ---------- the warnings ---------- */
const WARN = { 1: ['🐊', 'A croc is watching', 'Step back from the water'], 2: ['🐊', 'Step back!', ''], 3: ['🐊', 'GET BACK NOW!', ''], ok: ['👍', 'Safe here', ''] }, SWIM = { 1: ['🐊', 'Crocs swim here', 'Get out of the water'], 2: ['🐊', 'Get out!', ''], 3: ['🐊', 'GET OUT NOW!', ''] };
function warn(k, secs) {
  let el = $('crocwarn'); if (!el) { el = document.createElement('div'); el.id = 'crocwarn'; $('hud').appendChild(el); }
  if (!k) { el.className = ''; C.show = null; return; } if (k !== 'ok') R.camDown(); const [e, t, s] = C.edge === 0 && SWIM[k] || WARN[k]; el.innerHTML = '<div><i>' + e + '</i><b>' + t + '</b>' + (s ? '<span>' + s + '</span>' : '') + '</div>'; el.className = 'on w' + k; C.show = { k, t: secs };
}
function heard(n) {
  const dog = SCOUT.m && SCOUT.m.g.visible && far(SCOUT.x, SCOUT.z) < 30;
  if (n === 1) sfx('bubbles'); else if (n === 2) { sfx(dog ? 'growl' : 'bubbles'); if (dog) sfx('bark'); } else { sfx('crocgrowl'); R.shake = Math.max(R.shake, 0.15); }
}

/* ---------- too late ---------- */
function strike() {
  const p = G.p, easy = levelOf(G) === 'easy'; warn(null); if (R.fish) stopFishing(); R.cinematic = true; R.keys = {}; C.w = { m: 0, said: 0, t: 0 }; C.calm = 25;
  // always out of the water: from the side where it is deepest, near the way it was coming
  const from = Math.atan2(C.x - p.x, C.z - p.z); let a = from, most = -9; for (let i = 0; i < 24; i++) { const q = from + i / 24 * 6.2832, k = Math.min(0.9, depthAt(p.x + Math.sin(q) * 3.9, p.z + Math.cos(q) * 3.9)) - Math.abs(angDiff(from, q)) * 0.1; if (k > most) { most = k; a = q; } }
  C.x = p.x + Math.sin(a) * 3.9; C.z = p.z + Math.cos(a) * 3.9; C.y = Math.max(heightAt(C.x, C.z), seaLevel() + FLOAT); C.yaw = a + Math.PI; C.under = 0; C.lurk = false; C.b.moved(); C.m.g.visible = true; go('strike'); C.m.play('Lunge', { once: true, fade: 0.06 }); C.leap = 1.2;
  C.turn = Math.atan2(-Math.sin(a), -Math.cos(a)); sfx('splash'); sfx('crocsnap'); R.shake = 0.4; puff(C.x, seaLevel() + 0.2, C.z, 0xf0f8f8, 24, { size: 0.3, speed: 3, up: 3.4 });
  G.stats.crocs = (G.stats.crocs || 0) + 1;
  setTimeout(() => {
    if (easy) { uiDamage(); const s = C.safe; if (s && !R.aboard) { p.x = s.x; p.z = s.z; p.y = groundAt(p.x, p.z); } R.cinematic = false; blackout('croc'); return; }   // it missed; you fell over your own feet, a long way off
    uiFade(true, 350, () => { sfx('blackout'); showMessage('🐊 The croc got you', '<b>RAY:</b> "' + RAY[(G.stats.crocs - 1) % RAY.length] + '"<br><br>You go back to your last save.', back, 'Try again'); });
  }, 620);
}
/** the world as it was at the last save */
function back() {
  const s = readSave(); if (!s) { R.cinematic = false; blackout('croc'); return; }
  const n = (G.stats.crocs || 1); for (const k in { ...G.nodeState }) if (NODES[k]) restoreNode(NODES[k]); for (const q of [...G.structures]) removeStructure(q);
  setG(mergeSave(s)); G.stats.crocs = n; applyWorldState(); R.cinematic = false; R.aboard = null; R.swim = false; C.calm = 25; C.safe = null; C.c = null; C.lurk = false; C.mode = 'away'; C.leap = 0; C.m.g.visible = false; R.startGame(false); uiFade(false, 900); R.invuln = 4;
}

/* ---------- every frame ---------- */
/** true while a croc has its eye on you: the game does not save itself then (src/boot.js) */
R.crocNear = () => C.w.m > 0.05 || C.calm > 0;
R.crocMarks = crocMarks;
function updateCrocs(dt, live) {
  if (!R.started || !C.m) return; const p = G.p;
  if (C.leap > 0) { C.leap -= dt; if (C.turn !== undefined && C.leap > 0.4) p.yaw += angDiff(p.yaw, C.turn) * Math.min(1, dt * 14); }
  C.marks.visible = p.x < -200;
  // which one is nearest, and where it is
  if ((C.look -= dt) <= 0) {
    C.look = 0.25; let c = null, near = 1e9; for (const q of CROCS) { const d = far(q.x, q.z); if (d < near) { near = d; c = q; } }
    const hour = now(), jump = C.was ? Math.hypot(p.x - C.was.x, p.z - C.was.z) > 25 || Math.abs(hour - C.was.hour) > 1 : true; C.was = { x: p.x, z: p.z, hour };   // you were brought here, or slept: nobody saw it move
    C.nest.visible = near < 170 && G.day > 60 && !R.noAlive && spellOf('doris') && !!(G.alive.who.doris.s === 'nest' || (G.alive.who.doris.l || {}).nest);
    if (!jump && (C.lurk && C.c || C.leap > 0)) { /* it is busy with you */ }
    else {
      const dry = seasonAt(G.day).dry, grey = !R.noAlive && (G.weather === 'rain' || G.weather === 'storm' || G.weather === 'cloudy' && dry > 0.8);   // no sun to lie in
      let at = near > 170 ? 'away' : crocAt(c, G.day, G.hour, seaLevel(), dry, spellOf(c.id)); if (at === 'bank' && ((C.out[c.id] || 0) > hour || grey || R.flood > 0)) at = 'water'; C.want = at;
      if (c !== C.c || jump || near > 75) { if (c !== C.c || at !== simple(C.mode) || C.lurk || jump && !(C.mode === at)) { C.c = c; put(at); } }
      else if (C.mode === 'away' && at !== 'away') { put('water'); go('sink'); C.under = 1; }   // it comes back by water
    }
    const free = R.aboard || onBoards(); C.edge = free ? 99 : edgeAt(p.x, p.z); C.deep = free ? 0 : depthAt(p.x, p.z); C.wild = C.edge < 9 && (C.edge > 0 || crocWater(p.x, p.z)); if (C.edge >= CROC.safe && !free && depthAt(p.x, p.z) < 0) C.safe = { x: p.x, z: p.z };
    if (near < 45 && C.mode !== 'away') { const q = C.c; if (far(C.x, C.z) < 40) seen(q); }
  }
  if (!C.c) return; const d = far(C.x, C.z), v = C.mode !== 'away' && d < 150; C.m.g.visible = v; if (!v && C.eyes) C.eyes.visible = false;
  if (v) move(live ? dt : 0); if (!C.c) return;
  if (!live || R.cinematic) return;
  if ((C.mode === 'bank' || C.mode === 'haul') && d < ((STYLE[C.c.id] || {}).shy || 13)) { slide(); if (d < 60) hint('Splash! It slid into the water.', 3); }
  // does it care?
  if (C.calm > 0) { C.calm -= dt; C.w.m = 0; }
  else {
    const r = R.noCrocs || R.crocsOff && R.crocsOff() ? null : crocStep(C.w, { edge: C.edge, deep: C.deep, croc: C.mode === 'away' ? 999 : d, wild: C.wild, boat: !!R.aboard || C.edge > 8, smell: inv('frame') + inv('berley') > 0, level: levelOf(G) }, dt);
    if (r === 'strike') { strike(); return; }
    if (r) { warn(r, 4); heard(r); if (r >= 2 && (C.mode === 'away' || d > CROC.home)) surface(); if (C.mode === 'bank' || C.mode === 'walkin' || C.mode === 'haul') slide(); }
  }
  if (C.wild && C.edge < 9 && !R.noCrocs) lesson('crocs', '🐊', 'Crocs live here', 'Stay <b>5 big steps</b> from the water.', 'Never swim here. Boats are safe.', 'If you see a warning, step back.');
  if (C.show) { const s = C.show; if (s.k !== 'ok' && C.w.said && (C.edge >= CROC.safe || R.aboard)) warn('ok', 2.5); else if ((s.t -= dt) <= 0 && (s.k === 'ok' || !C.w.said || C.w.said < 3 && s.t < -1)) warn(null); }
}
sight('croc', () => !C.m || !C.c || C.mode === 'away' || C.mode === 'sink' || !C.m.g.visible ? null : { x: C.x, y: C.y + 0.35, z: C.z, long: 4.7 * C.m.g.scale.y, yaw: C.yaw, doing: C.m.now().name === 'Gape' ? 'gape' : '', spell: spellOf(C.c.id) });
/** for Scout, who can't ask this file: how far the crocs' water is from here, and where the croc is that he can see */
R.crocEdge = edgeAt; R.crocHere = () => R.noCrocs || C.mode === 'away' || C.mode === 'sink' || !C.m || !C.m.g.visible ? null : C;
export { C as CROC_NOW, buildCrocs, crocsArrive, updateCrocs, edgeAt, crocWater, seen as crocSeen, strike as crocStrike, back as backToSave };
