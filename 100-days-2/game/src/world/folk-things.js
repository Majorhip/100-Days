// What stands about in the street because people work there: Mick's chair, Nev's drum and the little boat he is building, Ray's flag,
// Kai's ball, Jo's boxes of ice. And what you can do with them: carry a box, hold a plank, sit with Mick, cast against Kai.
// src/world/folk.js moves the people; the words and numbers are in src/data/routines.js.
import * as THREE from 'three';
import { G, R } from '../state.js';
import { box, cyl, sph, part, merge } from '../core/geometry.js';
import { MAT_VC, MAT_VC_DS } from '../gfx/core.js';
import { clamp } from '../core/math.js';
import { shape } from '../models/props.js';
import { HELP, POTS } from '../data/routines.js';
import { stopAt, jobOn, flagAt, crazeOn, grownAt } from '../game/routines.js';
import { CAST_MIN, CAST_MAX, lineOf } from '../game/fishing.js';
import { nextTurn } from '../game/tide.js';
import { chance } from '../game/money.js';
import { heightAt } from './terrain.js';
import { addCollider } from './collision.js';
import { body } from './bodies.js';
import { nightAmount } from './sky.js';
import { alive } from './alive.js';
import { placeOpen } from './town.js';
import { MORE } from './story.js';
import { MAYOR } from './mayor.js';
import { DECKS } from '../player/movement.js';
import { POIS } from '../player/targeting.js';
import { addXP, stow } from '../player/inventory.js';
import { hint, hourStr } from '../ui/hud.js';
import { showDialog, showChoice } from '../ui/panels.js';
import { sfx } from '../audio/audio.js';

const W = { flag: null, hull: null, hullKey: '', ball: null, kick: -9, rod: null, ice: null, yours: null, haul: null, plank: 0, sat: 0, dare: 0, castAt: 0, castD: 0 };
let F = {};
const put = (parts, x, y, z, turn = 0, mat = MAT_VC) => { const m = new THREE.Mesh(merge(parts), mat); m.position.set(x, y, z); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; R.scene.add(m); return m; };
const solid = (x, z) => body(() => [[x, z, 0.24]]);   // for you: whoever sits on it walks round it by the path
const behind = (stop, d) => { const s = stopAt(stop); return [s.x - Math.sin(s.yaw) * d, s.z - Math.cos(s.yaw) * d, s.yaw]; };
/* where the boxes go on the jetty: hers and yours; and where yours is waiting */
const ICE = [-222.85, 207.0], YOURS = [-222.85, 205.6], STACK = [-229.2, 233.4], BALL = { x: -231.9, z: 236.05, wall: 239.05 };
const far = (x, z) => Math.hypot(G.p.x - x, G.p.z - z), deck = () => DECKS[0].y;

/* ---------- Nev's little boat, upside down on two trestles ---------- */
const HULL = { long: 2.1, wide: 0.37, high: 0.34, up: 0.60, ribs: 8, strakes: 6 };
/** a point on it: t from the stern (-1) to the bow (1), u from the edge (0) to the keel (1) */
const skin = (s, t, u) => { const w = HULL.wide * Math.pow(1 - Math.pow((t + 1) / 2, 3.2), 0.8) * (t < 0 ? 1 - 0.16 * t * t : 1), h = HULL.high * (1 - 0.22 * Math.max(0, t) ** 2), a = u * Math.PI / 2; return [s * w * Math.pow(Math.cos(a), 0.75), HULL.up + h * Math.pow(Math.sin(a), 0.9), t * HULL.long / 2]; };
function hull(job) {
  const p = [], rib = (a, b, r, c) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), m = A.addScaledVector(d, 0.5); p.push(part(cyl(r, r, d.length() + r, 5), c, [m.x, m.y, m.z], [e.x, e.y, e.z])); };
  for (const z of [-0.62, 0.62]) { p.push(part(box(0.9, 0.07, 0.09), 0x7a6040, [0, HULL.up - 0.05, z])); for (const s of [-1, 1]) for (const q of [-1, 1]) rib([s * 0.40, 0, z + q * 0.17], [s * 0.34, HULL.up - 0.06, z], 0.022, 0x6a5238); }
  for (let i = 0; i < HULL.ribs; i++) { const t = -1 + 1.9 * i / (HULL.ribs - 1); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) rib(skin(s, t, k / 4).map((v, n) => n === 0 ? v * 0.97 : v), skin(s, t, (k + 1) / 4).map((v, n) => n === 0 ? v * 0.97 : v), 0.013, 0xc9a56c); }
  for (let i = 0; i < 10; i++) rib(skin(1, -1 + i / 5, 1), skin(1, -1 + (i + 1) / 5, 1), 0.017, 0xb08a54);   // the keel
  const done = job.work === 'ribs' ? 0 : job.work === 'paint' ? HULL.strakes : clamp(Math.round((job.k - 0.34) / 0.6 * HULL.strakes), 1, HULL.strakes), pos = [], col = [], c = new THREE.Color();
  for (const s of [-1, 1]) for (let k = 0; k < done; k++) for (let i = 0; i < 12; i++) {
    const u0 = 1 - (k + 1) / HULL.strakes, u1 = 1 - k / HULL.strakes - 0.012, t0 = -1 + i / 6, t1 = -1 + (i + 1) / 6, a = skin(s, t0, u0), b = skin(s, t1, u0), d = skin(s, t1, u1), e = skin(s, t0, u1); c.set(job.work === 'paint' ? k >= HULL.strakes - 1 ? 0xf0ead8 : job.colour : k % 2 ? 0xd0ab70 : 0xc49b5e); const m = 0.95 + (k * 7 + i * 3) % 5 * 0.02;
    for (const v of s > 0 ? [a, b, d, a, d, e] : [a, d, b, a, e, d]) { pos.push(v[0] * 1.03, v[1] + 0.012, v[2]); col.push(c.r * m, c.g * m, c.b * m); }
  }
  const g = [merge(p)]; if (done) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.computeVertexNormals(); g.push(q); } return g;
}
function nevsBoat() {
  const j = jobOn(G.day), key = j.n + j.work + Math.round(j.k * 20); if (key === W.hullKey) return; W.hullKey = key; const s = stopAt('shedbow'), x = s.x + Math.sin(s.yaw) * 0.80, z = s.z + Math.cos(s.yaw) * 0.80;
  if (!W.hull) { W.hull = new THREE.Group(); W.hull.position.set(x, heightAt(x, z), z); R.scene.add(W.hull); addCollider({ x, z, hw: 0.34, hd: 0.95 }); } for (const m of [...W.hull.children]) { W.hull.remove(m); m.geometry.dispose(); }
  hull(j).forEach((g, i) => { const m = new THREE.Mesh(g, i ? MAT_VC_DS : MAT_VC); m.castShadow = m.receiveShadow = true; W.hull.add(m); });
}

/* ---------- Pam's bench and pots, and Lil's crazes ---------- */
/** a plant in a pot, k grown: stems, leaves, and flowers from halfway */
function plant([high, colour], k, n) {
  const p = [part(cyl(0.17, 0.125, 0.26, 14), 0xb8643f, [0, 0.13, 0]), part(cyl(0.185, 0.185, 0.045, 14), 0xc6714a, [0, 0.255, 0]), part(cyl(0.155, 0.155, 0.02, 12), 0x3f2e20, [0, 0.272, 0])], h = Math.max(0.10, high * k), many = 3 + Math.round(5 * k);
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + n, tall = h * (0.72 + 0.28 * Math.abs(Math.sin(i * 1.7 + n))), out = 0.05 + 0.13 * k * (i % 3) / 2, x = Math.cos(a), z = Math.sin(a); p.push(part(cyl(0.006, 0.010, tall, 5), 0x4f7a3a, [x * out * 0.7, 0.27 + tall / 2, z * out * 0.7], [z * out * 0.9 / Math.max(tall, 0.2), 0, -x * out * 0.9 / Math.max(tall, 0.2)]));
    for (let j = 0; j < 2 + Math.round(4 * k); j++) { const u = 0.25 + 0.7 * j / (2 + 4 * k), b = a + j * 2.1, r = (0.035 + 0.045 * k) * (1.15 - u * 0.5), q = out * (0.4 + u); p.push(part(sph(1, 7, 5), j % 2 ? 0x5f9a48 : 0x4a8440, [x * q + Math.cos(b) * r, 0.27 + tall * u, z * q + Math.sin(b) * r], [0.5 * Math.sin(b), -b, -0.4], [r * 1.25, r * 0.22, r * 0.62])); }
    if (k > 0.45 && i % 2 === 0) { const s = 0.018 + 0.026 * (k - 0.45) / 0.55, y = 0.27 + tall + s * 0.4; for (let j = 0; j < 5; j++) { const b = j * TAU / 5; p.push(part(sph(1, 6, 5), colour, [x * out * 1.4 + Math.cos(b) * s, y, z * out * 1.4 + Math.sin(b) * s], [0, -b, 0.35], [s * 0.95, s * 0.35, s * 0.7])); } p.push(part(sph(s * 0.55, 6, 5), 0xf6d860, [x * out * 1.4, y + s * 0.2, z * out * 1.4])); }
  } return p;
}
const TAU = Math.PI * 2;
function pamsPots() {
  const s = stopAt('pots'), key = Math.round(grownAt(G.day) * 30); if (key === W.potKey) return; W.potKey = key; if (W.pots) { R.scene.remove(W.pots); W.pots.geometry.dispose(); }
  const P = []; POTS.pots.forEach((q, i) => { for (const g of plant(q, grownAt(G.day), i)) { g.translate(0, 0, (i - 1) * 0.52); P.push(g); } }); const x = s.x - 0.62; W.pots = put(P, x, heightAt(x, s.z) - 0.02, s.z); if (!W.potted) { W.potted = true; addCollider({ x, z: s.z, hw: 0.17, hd: 0.70 }); }
}
function neighbours() {
  { const [x, z, a] = behind('bench', 0.36), mid = z + 0.35, y = heightAt(x, mid), P = [], wood = 0x9a7448; for (const s of [-0.72, 0, 0.72]) P.push(part(box(0.07, 0.43, 0.42), 0x5a6468, [s, 0.215, 0]), part(box(0.07, 0.48, 0.06), 0x5a6468, [s, 0.66, -0.235], [-0.14, 0, 0])); for (let i = 0; i < 3; i++) P.push(part(box(1.62, 0.035, 0.13), i % 2 ? 0xa88052 : wood, [0, 0.445, -0.14 + i * 0.145])); for (let i = 0; i < 2; i++) P.push(part(box(1.62, 0.12, 0.03), wood, [0, 0.66 + i * 0.17, -0.235 - i * 0.024], [-0.14, 0, 0])); put(P, x, y, mid, a); body(() => [[x, mid - 0.5, 0.26], [x, mid, 0.26], [x, mid + 0.5, 0.26]]); }
  pamsPots();
  { const pts = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; pts.push(new THREE.Vector3(-Math.cos(a) * 0.27, -Math.sin(a) * 0.70, 0)); } W.rope = put([part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 5), 0xe8f0f4, [0, 0, 0])], 0, 0, 0); W.rope.visible = false; }
  W.crabs = [0xc2563a, 0x4f7aa0].map(c => { const p = [part(sph(1, 10, 7), c, [0, 0.030, 0], null, [0.045, 0.022, 0.033])]; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.push(part(cyl(0.004, 0.006, 0.05, 4), c, [s * 0.052, 0.022, -0.018 + i * 0.018], [0, 0, s * 0.9])); p.push(part(sph(1, 6, 5), c, [s * 0.040, 0.028, 0.040], null, [0.016, 0.010, 0.014]), part(sph(0.006, 5, 4), 0x14100e, [s * 0.014, 0.054, 0.024])); } const m = put(p, 0, 0, 0); m.visible = false; return m; });
}
function lilStep() {
  const f = F.lil, on = !!f && f.act === 'craze' && !f.path.length && f.q.g.visible && !f.off, what = crazeOn(G.day), skip = on && f.q.doing() === null && what === 'Skip' && f.q.now().name === 'Skip'; W.rope.visible = skip;
  if (skip) { const u = f.q.now().u, a = (u - 0.42) * TAU, h = f.y + 0.655 + 0.09 * Math.max(0, Math.sin((u - 0.1) / 0.62 * Math.PI)) * (u > 0.1 && u < 0.72 ? 1 : 0); W.rope.position.set(f.x + Math.sin(f.yaw) * 0.09, h, f.z + Math.cos(f.yaw) * 0.09); W.rope.rotation.set(a, f.yaw, 0, 'YXZ'); }
  const race = on && what === 'Race'; W.crabs.forEach((m, i) => { m.visible = race; if (!race) return; const t = R.t * 0.22 + i * 0.13, u = t % 1, go = Math.abs(u * 2 - 1), x = f.x + Math.cos(f.yaw) * (go - 0.5) * 0.7 + Math.sin(f.yaw) * (0.46 + i * 0.13), z = f.z - Math.sin(f.yaw) * (go - 0.5) * 0.7 + Math.cos(f.yaw) * (0.46 + i * 0.13); m.position.set(x, heightAt(x, z) + 0.003 * Math.abs(Math.sin(R.t * 22 + i)), z); m.rotation.y = f.yaw + 0.12 * Math.sin(R.t * 3 + i); });
  if (f && f.act === 'mayor' && MAYOR.g && MAYOR.g.visible) { const p = MAYOR.g.position; f.other = { x: p.x, y: p.y + 0.6, z: p.z }; }
}

/* ---------- putting it all out (once the people are there) ---------- */
R.folkBuild = who => {
  F = who; const wood = 0x8a6a44;
  { const [x, z, a] = behind('baitchair', 0.36), y = heightAt(x, z), P = []; for (const s of [-1, 1]) for (const q of [-1, 1]) P.push(part(box(0.05, 0.45, 0.05), 0x6f8f86, [s * 0.22, 0.225, q * 0.2])); P.push(part(box(0.52, 0.05, 0.48), 0x7fa398, [0, 0.43, 0])); for (const s of [-1, 1]) P.push(part(box(0.05, 0.55, 0.05), 0x6f8f86, [s * 0.22, 0.70, -0.24], [-0.14, 0, 0])); for (let i = 0; i < 3; i++) P.push(part(box(0.46, 0.09, 0.025), 0x7fa398, [0, 0.62 + i * 0.13, -0.235 - i * 0.019], [-0.14, 0, 0])); put(P, x, y, z, a); solid(x, z); }
  { const [x, z] = behind('sheddrum', 0.36), y = heightAt(x, z); put([part(cyl(0.27, 0.27, 0.45, 16), 0x3f6f86, [0, 0.225, 0]), ...[0.02, 0.16, 0.30, 0.44].map(h => part(cyl(0.283, 0.283, 0.018, 16), 0x335a6c, [0, h, 0])), part(cyl(0.03, 0.03, 0.02, 8), 0x223c48, [0.14, 0.455, 0.06])], x, y, z); solid(x, z); }
  { const s = stopAt('flag'), x = s.x + Math.sin(s.yaw) * 0.40, z = s.z + Math.cos(s.yaw) * 0.40, y = heightAt(x, z); put([part(cyl(0.032, 0.05, 6.4, 8), 0xe9e6da, [0, 3.2, 0]), part(sph(0.075, 10, 8), 0xe2b43c, [0, 6.43, 0]), part(cyl(0.10, 0.12, 0.16, 10), 0x9a958a, [0, 0.08, 0]), part(cyl(0.007, 0.007, 5.6, 4), 0xf4f0e2, [0.05, 3.5, 0.03]), part(box(0.05, 0.10, 0.03), 0x8d949a, [0.05, 1.1, 0.02])], x, y, z); addCollider({ x, z, r: 0.08 });
    const c = new THREE.Color(), pos = [], col = [], N = 8; for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { c.set(j === 2 ? 0xf4efe0 : i > 1 && i < 5 && j > 2 ? 0xf4efe0 : 0x2b6c8f); const q = (a, b) => [a / N * 1.05, -b / 5 * 0.66, 0]; for (const v of [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i, j), q(i + 1, j + 1), q(i + 1, j)]) { pos.push(...v); col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); W.flag = new THREE.Mesh(g, MAT_VC_DS); W.flag.castShadow = true; W.flag.userData = { at: [x, y, z], flat: pos.slice() }; R.scene.add(W.flag); }
  W.ball = put([part(sph(0.115, 14, 10), 0xf2efe4, [0, 0, 0], null, null, 0), ...[[0, 1, 0], [0.9, -0.3, 0.3], [-0.7, 0.2, 0.7], [-0.2, -0.4, -0.9], [0.4, 0.4, -0.85]].map(v => { const n = new THREE.Vector3(...v).normalize().multiplyScalar(0.062); return part(sph(0.058, 8, 6), 0xe2603c, [n.x, n.y, n.z], null, null, 0); })], BALL.x, 0, BALL.z); W.ball.visible = false;
  W.rod = new THREE.Mesh(shape('rod'), MAT_VC); W.rod.visible = false; W.rod.rotation.y = 0.2; R.scene.add(W.rod);
  for (const [k, at] of [['ice', ICE], ['yours', YOURS]]) { const m = W[k] = new THREE.Mesh(shape('box'), MAT_VC); m.castShadow = true; m.visible = false; m.position.set(at[0], deck() - 0.865, at[1] - 0.355); R.scene.add(m); }
  nevsBoat(); neighbours(); const s = stopAt('shedbow');
  POIS.push({ id: 'icebox', x: STACK[0], y: heightAt(...STACK) + 0.7, z: STACK[1], reach: 3, tall: 0.8, on: () => !W.haul && once('jo') && G.day > 1 && placeOpen('coop') && !R.noAlive, label: 'Carry a box of ice for Jo', act: lift },
    { id: 'icedrop', x: YOURS[0], y: deck() + 0.4, z: YOURS[1], reach: 3.6, tall: 0.5, on: () => !!W.haul, label: 'Put the box down', act: drop },
    { id: 'plank', x: s.x + 0.7, y: s.y || heightAt(s.x, s.z) + 0.9, z: s.z - 0.8, reach: 3, tall: 0.5, on: () => !!F.shed && F.shed.act === 'job' && !F.shed.path.length && F.shed.at === 'shedbow' && !F.shed.q.away && !W.plank && once('nev') && !R.noAlive, label: 'Hold the plank for Nev', act: hold });
};
const once = who => alive().helped[who] !== G.day, turn = (l, w) => l[Math.floor(chance(G.day, w) * l.length)];

/* ---------- a box for Jo ---------- */
function lift() {
  stow(); W.haul = new THREE.Mesh(shape('box'), MAT_VC); W.haul.position.set(0, -1.62, -0.82 - 0.355); W.haul.frustumCulled = false; R.camera.add(W.haul); W.held = G.p.held; sfx('pickup'); hint('Carry the box down to the <b>jetty</b>.', 5);
}
function letGo() { if (W.haul) { R.camera.remove(W.haul); W.haul = null; } }
function drop() { letGo(); W.yours.visible = true; W.yours.userData.day = G.day; sfx('thunk'); alive().helped.jo = G.day; addXP(HELP.xp); showDialog([turn(HELP.jo, 'jobox')]); }

/* ---------- a plank for Nev ---------- */
function hold() { W.plank = 4.6; W.beat = 0; R.folkBusy = 'shed'; F.shed.q.play(null); hint('Hold it still...', 3); sfx('pickup'); }
function plankStep(dt) {
  const f = F.shed; W.plank -= dt; const n = f.q.now(); if (n.name === 'Hammer') { if (n.u > 0.84 && W.beat < 0.84) sfx('thunk'); W.beat = n.u; }
  if (far(f.x, f.z) > 4.5 || f.act !== 'job') { W.plank = 0; R.folkBusy = null; hint('Nev: "Where did you go?"', 3); return; } if (W.plank > 0) return;
  W.plank = 0; R.folkBusy = null; alive().helped.nev = G.day; addXP(HELP.xp); showDialog([turn(HELP.nev, 'plank')]);
}

/* ---------- sitting with Mick at dusk ---------- */
/** f is somebody you could sit with: only say what the label is, or do it */
R.folkSit = (f, say) => { if (f.id !== 'bait' || f.sat !== 2 || f.seat !== 'edge' || G.hour < 16) return false; if (say) return R.seat ? '' : 'Sit with Mick'; if (R.seat) return true; const p = G.p; p.x = f.x + 0.12; p.z = f.z + 0.95; p.y = R.ground = deck(); p.yaw = Math.PI / 2; p.pitch = -0.08; R.seat = { x: p.x, z: p.z }; R.keys = {}; W.sat = 0; return true; };
function sitStep(dt) {
  const k = R.keys || {}, p = G.p; if (k.KeyW || k.KeyA || k.KeyS || k.KeyD || k.Space || R.joy || Math.hypot(p.x - R.seat.x, p.z - R.seat.z) > 0.5 || R.aboard || R.sleeping) { R.seat = null; return; } if (R.panel) return; const was = W.sat; W.sat += dt;
  if (was < 2.6 && W.sat >= 2.6) { const n = nextTurn(G.day, G.hour), first = once('mick'); alive().helped.mick = G.day; showDialog([(n.high ? HELP.mick.up : HELP.mick.down).replace('{at}', hourStr((G.hour + n.in) % 24)), ...(first ? [HELP.mick.no] : [])]); }
}

/* ---------- a cast against Kai ---------- */
const most = () => CAST_MIN + CAST_MAX * lineOf(G.tackle.line).cast - CAST_MIN;
MORE.push({ lastKai() {
  if (R.noAlive || G.day < 16 || !F.kai || F.kai.act !== 'rod' || F.kai.path.length || !once('kai') || W.dare) return false; if (!(G.inv.rod > 0)) return false; alive().helped.kai = G.day;
  showDialog(HELP.bet, () => showChoice('What do you say?', [['Not today.', '', () => showDialog(['KAI: Are you scared you\'ll lose? That\'s OK. I\'ll ask you again another day!'])], ['You\'re on!', '', () => { W.dare = 75; hint('Throw your line as far as you can!', 5); }]], true)); return true;
} });
R.onCast = d => { if (W.dare && F.kai && far(F.kai.x, F.kai.z) < 14) { W.dare = 0; W.castD = d; W.castAt = 2.2; } };
function dareStep(dt) {
  if (W.dare) { W.dare = Math.max(0, W.dare - dt); if (!W.dare) hint('Kai got bored of waiting.', 3); } if (!W.castAt || R.panel) return; W.castAt -= dt; if (W.castAt > 0) return; W.castAt = 0;
  const [a, b] = HELP.row, his = most() * (a + (b - a) * chance(G.day, 'kaicast')), mine = W.castD, m = v => v.toFixed(1) + ' metres'; if (mine >= his) sfx('discover'); showDialog(['You: ' + m(mine) + '. Kai: ' + m(his) + '.', turn(mine >= his ? HELP.won : HELP.lost, 'kaisays')]);
}

/* ---------- what the people do with their things (src/world/folk.js) ---------- */
R.folkPut = f => { if (f.id === 'coop' && f.at === 'j1') { W.ice.visible = true; W.ice.userData.day = G.day; if (far(...ICE) < 14) sfx('thunk'); } };
R.folkDoes = (f, n, near) => { if (n === 'Kick') { W.kick = R.t; } else if (n === 'Cast' && near < 9) sfx('swish'); };
/** off the wall and back to his foot */
function ballStep() {
  const k = F.kai, on = !!k && k.act === 'ball' && !k.path.length && !k.inside; if (on !== W.ball.visible && (on || far(BALL.x, BALL.z) > 25 || !k || k.at !== 'kball' || k.path.length)) W.ball.visible = on; if (!W.ball.visible) return;
  const t = R.t - W.kick - 0.46, out = 0.55, back = 1.15, D = BALL.wall - 0.12 - BALL.z; let d = 0, y = 0; if (t > 0 && t < out) { d = D * t / out; y = 0.55 * Math.sin(t / out * 2.2); } else if (t >= out && t < out + back) { const u = (t - out) / back; d = D * (1 - u) * (1 - 0.25 * u); y = 0.44 * Math.abs(Math.cos(u * 6.5)) * (1 - u) ** 1.5; } if (t >= out && W.hitAt !== W.kick) { W.hitAt = W.kick; if (far(BALL.x, BALL.z) < 13) sfx('thunk'); }
  const z = BALL.z + d; W.ball.position.set(BALL.x, heightAt(BALL.x, z) + 0.115 + y, z); W.ball.rotation.x = d / 0.115;
}
function flagStep(dt) {
  const to = flagAt(G.hour, G.weather), [x, y, z] = W.flag.userData.at, d = far(x, z), f = F.ranger, here = f && f.at === 'flag' && !f.path.length; if (R.flagUp === undefined || d > 70 || R.sleeping || R.noAlive) R.flagUp = to; else if (here) R.flagUp += clamp(to - R.flagUp, -dt / 9, dt / 9);
  W.flag.visible = R.flagUp > 0.02; if (!W.flag.visible || d > 90) return; W.flag.position.set(x, y + 1.75 + R.flagUp * 4.55, z); const w = { clear: 0.25, cloudy: 0.4 }[G.weather] || 0.65, a = W.flag.geometry.attributes.position, l = W.flag.userData.flat; W.flag.rotation.y = -0.7 + Math.sin(R.t * 0.31) * 0.25;
  for (let i = 0; i < l.length; i += 3) { const q = l[i], k = q / 1.05, h = clamp(0.35 + w, 0.4, 1); a.setXYZ(i / 3, 0.03 + q * h, l[i + 1] - q * (1 - h) * 0.9, Math.sin(R.t * 5.2 - q * 6 + l[i + 1]) * 0.075 * k); } a.needsUpdate = true;
}
R.folkThings = (dt, gone) => {
  if (!W.flag) return; if (gone) { if (W.haul) letGo(); return; } if (!R.panel || G.day !== W.day) { W.day = G.day; nevsBoat(); pamsPots(); }
  if (W.haul && (G.p.held !== W.held || R.aboard || R.sleeping || far(...STACK) > 75)) { letGo(); hint('You put the box back. You can try again.', 3); } if (W.haul) W.haul.visible = !R.panel && !R.cinematic;
  if (W.plank) plankStep(dt); if (R.seat) sitStep(dt); dareStep(dt); ballStep(); flagStep(dt); lilStep();
  for (const m of [W.ice, W.yours]) if (m.visible && (m.userData.day !== G.day || G.hour > 17) && (far(...ICE) > 30 || nightAmount() > 0.9 && far(...ICE) > 9)) m.visible = false;
  const k = F.kai; W.rod.visible = !!k && k.sat === 2 && k.seat === 'edge' && !k.q.away; if (W.rod.visible) W.rod.position.set(k.x - 0.35, k.y + 0.03, k.z - 0.9);
};
export { W as FOLK_THINGS };
