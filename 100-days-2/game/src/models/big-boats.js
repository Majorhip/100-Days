// The two bigger boats: the centre console (5.5 m, fibreglass) and the reef boat Nev built (9 m, timber), and a rod for trolling.
// Made from numbers. Like the tinny they point along -z, and y = 0 is where the water comes to.
//
// userData of both: motor (turns as you steer), prop, power(hp) (a bigger motor looks bigger), eye (where your eyes are at the
// wheel), wheel (turn its rotation.z), rods (where rods stand: [x, y, z] each), deck (how high the floor is)
import * as THREE from 'three';
import { box, cyl, sph, part } from '../core/geometry.js';
import { MAT_VC, MAT_VC_DS } from '../gfx/core.js';
import { V, sin, cos, TAU, mix, skin, facing, up, fuse, bar, tube, loft, hullOf } from './shapes.js';

const X90 = [Math.PI / 2, 0, 0], mesh = (parts, mat = MAT_VC) => { const m = new THREE.Mesh(fuse(parts), mat); m.castShadow = m.receiveShadow = true; return m; };
const STEEL = 0xcdd4d8, K = 0x1e2327, plain = c => () => mix(c, 0, 0);

/** an outboard motor, hung on its clamp. sizes: { horsepower: how big } */
function outboard(sizes, body = 0x22272c, line = 0xd9472b) {
  const motor = new THREE.Group(), cowl = mesh([...loft([[0.00, 0.13, -0.16, 0.24], [0.05, 0.165, -0.20, 0.29], [0.20, 0.175, -0.21, 0.30], [0.34, 0.165, -0.19, 0.27], [0.42, 0.13, -0.14, 0.20], [0.445, 0.07, -0.07, 0.11]], (u, v) => mix(v > 0.24 && v < 0.36 ? line : body, 0, 0), 3.2), part(box(0.20, 0.012, 0.20), 0x3a4249, [0, 0.445, 0.02], null, null, 0)]);
  const leg = mesh([...loft([[-1.00, 0.018, 0.02, 0.24], [-0.80, 0.030, -0.02, 0.24], [-0.40, 0.055, -0.06, 0.20], [0.02, 0.085, -0.11, 0.20]], 0x363e45, 2.4, 12), part(box(0.24, 0.018, 0.38), 0x363e45, [0, -0.66, 0.16]), part(sph(0.07, 12, 8), 0x363e45, [0, -0.84, 0.11], null, [0.9, 0.9, 2.9], 0.02), part(box(0.022, 0.20, 0.15), 0x363e45, [0, -0.97, 0.10], [0.2, 0, 0]), part(box(0.24, 0.24, 0.10), 0x6a7278, [0, -0.06, -0.14]), part(box(0.05, 0.30, 0.05), 0x596168, [-0.09, -0.10, -0.20]), part(box(0.05, 0.30, 0.05), 0x596168, [0.09, -0.10, -0.20])]);
  const prop = mesh([part(cyl(0.035, 0.028, 0.10, 8), 0x23282d, [0, 0, 0], X90), ...[0, 1, 2].map(i => part(sph(0.075, 7, 5), 0xc9ced1, [sin(i * TAU / 3) * 0.085, cos(i * TAU / 3) * 0.085, 0], [0.45, 0, -i * TAU / 3], [0.72, 1.05, 0.12], 0.02))]); prop.position.set(0, -0.84, 0.335); const head = new THREE.Group(); head.add(cowl); motor.add(head, leg, prop);
  return { motor, prop, power: hp => head.scale.setScalar(sizes[hp] || 1) };
}
/** a steering wheel facing you, tilted back a little; its group turns */
function helm(r, col, spokes = 3, pegs = false) {
  const w = new THREE.Group(), p = [part(new THREE.TorusGeometry(r, r * 0.09, 7, 22), col, [0, 0, 0], null, null, 0.03), part(cyl(r * 0.2, r * 0.24, 0.05, 10), pegs ? 0xb08a3c : K, [0, 0, -0.01], X90)]; for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU + 0.52; p.push(bar([0, 0, -0.01], [cos(a) * r * (pegs ? 1.32 : 0.98), sin(a) * r * (pegs ? 1.32 : 0.98), 0], r * 0.055, pegs ? col : STEEL, 6, r * (pegs ? 0.075 : 0.055))); } w.add(mesh(p)); return w;
}
/** a holder for a rod in the rim, leaning out and back */
const holder = ([x, y, z], s) => bar([x, y - 0.16, z - 0.03], [x + s * 0.025, y + 0.03, z + 0.015], 0.026, 0x30373d, 9);
const cleat = ([x, y, z]) => [part(box(0.035, 0.03, 0.05), STEEL, [x, y + 0.015, z]), part(box(0.022, 0.016, 0.16), STEEL, [x, y + 0.036, z], null, null, 0)];
/** an ice box. The lid is its own colour */
const esky = (x, y, z, w, d, h, c = 0xe9eef0, l = 0x3f8fb8) => [part(box(w, h, d), c, [x, y + h / 2, z], null, null, 0.02), part(box(w + 0.03, 0.05, d + 0.03), l, [x, y + h + 0.02, z], null, null, 0.02), part(box(0.05, 0.06, 0.02), K, [x, y + h - 0.01, z + d / 2 + 0.01])];

/* ---------- the centre console, 5.5 m ---------- */
function consoleModel() {
  const H = hullOf(5.5, [[0, 1.04, 0.90, 0.64, -0.03, -0.28], [0.3, 1.10, 0.94, 0.64, -0.02, -0.33], [0.6, 1.04, 0.80, 0.70, 0.04, -0.33], [0.8, 0.78, 0.48, 0.79, 0.17, -0.22], [0.93, 0.36, 0.16, 0.87, 0.38, 0.04], [1, 0.03, 0.015, 0.92, 0.66, 0.50]], 1.25), g = new THREE.Group(), W = 0xf3f5f4, BLUE = 0x1d6fa8, FLOOR = 0.10;
  const deckCol = (a, t) => mix(0xd8dcd9, 0xc8cdcb, (Math.round(a * 6) + Math.round(t * 40)) % 2 ? 0.8 : 0), p = [];
  p.push(...H.band(0, 1, 0, 0.5, 22, 4, plain(0xdfe5e6)), ...H.band(0, 1, 0.5, 0.60, 22, 1, plain(0x16232c)), ...H.band(0, 1, 0.60, 0.90, 22, 4, t => mix(BLUE, 0x39a0c8, t * 0.5)), ...H.band(0, 1, 0.90, 1, 22, 1, plain(W)), H.back(b => mix(b < 0.5 ? 0xdfe5e6 : BLUE, 0, 0)));
  p.push(...H.band(0.01, 0.985, 0.54, 1, 20, 2, plain(0xe9edec), 0.05), H.back(plain(0xe9edec), 0, 0.05), H.deck(0.015, 0.74, FLOOR, 16, deckCol), H.deck(0.74, 0.972, 0.40, 8, deckCol), ...H.rim(0, 1, 22, 0.15, 0.02, W));
  p.push(facing(skin(6, 1, (a, b) => { const z = H.z(0.74), y = FLOOR + b * 0.30; return [(a * 2 - 1) * H.wide(0.74, y), y, z]; }, plain(0xe2e7e6)), () => [0, 0, 1]));   // the step up to the front deck
  // the console: a slanted desk with a screen, dials, a throttle and a windscreen you see over
  p.push(...loft([[FLOOR, 0.33, -0.62, 0.02], [0.60, 0.34, -0.60, 0.04], [0.88, 0.36, -0.52, 0.06], [1.06, 0.35, -0.44, -0.12]], W, 7, 20), part(box(0.52, 0.34, 0.012), 0x232a30, [0, 0.965, -0.028], [-0.79, 0, 0], null, 0), part(box(0.24, 0.15, 0.016), 0x1b5f78, [-0.10, 1.00, -0.060], [-0.79, 0, 0], null, 0), part(box(0.20, 0.03, 0.018), 0x57c2b0, [-0.10, 0.985, -0.044], [-0.79, 0, 0], null, 0));
  for (const [x, c] of [[0.10, 0xf2f2ea], [0.20, 0xf2f2ea]]) p.push(part(cyl(0.040, 0.040, 0.02, 14), K, [x, 1.0, -0.055], [Math.PI / 2 - 0.79, 0, 0]), part(cyl(0.033, 0.033, 0.024, 14), c, [x, 1.0, -0.054], [Math.PI / 2 - 0.79, 0, 0], null, 0), part(box(0.005, 0.028, 0.026), 0xc8352a, [x + 0.006, 1.004, -0.051], [-0.79, 0, 0.5], null, 0));
  p.push(part(box(0.09, 0.07, 0.10), K, [0.29, 0.93, 0.03]), bar([0.29, 0.95, 0.03], [0.29, 1.10, -0.02], 0.012, STEEL), part(sph(0.026, 8, 6), 0xc8352a, [0.29, 1.11, -0.022])); p.push(facing(skin(8, 1, (a, b) => { const q = a * 2 - 1; return [q * (0.34 - b * 0.06), 1.05 + b * 0.27, -0.45 + 0.10 * q * q + b * 0.12]; }, (a, b) => mix(0x35505c, 0x86b6c4, b)), () => [0, 0.2, 1]), tube([0, 1, 2, 3, 4, 5, 6].map(i => { const q = i / 3 - 1; return [q * 0.28, 1.325, -0.33 + 0.10 * q * q]; }), 0.011, STEEL, 6));
  // the seat with an ice box under it, one in front of the console, and another up front
  p.push(...esky(0, FLOOR, 0.98, 0.86, 0.42, 0.42), part(box(0.84, 0.09, 0.42), 0xf6f7f5, [0, FLOOR + 0.515, 0.98], null, null, 0.02), bar([-0.38, 0.6, 1.17], [-0.38, 0.95, 1.24], 0.016, STEEL), bar([0.38, 0.6, 1.17], [0.38, 0.95, 1.24], 0.016, STEEL), part(box(0.86, 0.17, 0.07), 0x1d6fa8, [0, 0.93, 1.23], [0.15, 0, 0], null, 0.02), ...esky(0, FLOOR, -0.92, 0.60, 0.44, 0.40, 0xe9eef0, 0xe0762a));
  // the shade over your head, on bent pipes, with rods along its back
  const top = 2.24; for (const s of [-1, 1]) p.push(tube([[s * 0.42, FLOOR, -0.56], [s * 0.47, 0.9, -0.58], [s * 0.52, 1.7, -0.62], [s * 0.60, top - 0.03, -0.80]], 0.019, STEEL), tube([[s * 0.42, FLOOR, 0.10], [s * 0.47, 0.9, 0.14], [s * 0.52, 1.7, 0.20], [s * 0.60, top - 0.03, 0.42]], 0.019, STEEL), bar([s * 0.60, top - 0.03, -0.84], [s * 0.60, top - 0.03, 0.62], 0.017, STEEL), bar([s * 0.45, 0.62, -0.57], [s * 0.45, 0.62, 0.12], 0.014, STEEL));
  p.push(facing(skin(8, 6, (a, b) => { const x = a * 2 - 1, q = b * 2 - 1; return [x * 0.76, top + 0.06 - 0.05 * x * x - 0.02 * q * q, -0.12 + q * 0.84]; }, plain(0x1c4f78), true), up), facing(skin(4, 4, (a, b) => { const x = a * 2 - 1, q = b * 2 - 1; return [x * 0.76, top + 0.045 - 0.05 * x * x - 0.02 * q * q, -0.12 + q * 0.84]; }, plain(0xb9c9d2), true), () => [0, -1, 0]), bar([-0.60, top - 0.03, 0.60], [0.60, top - 0.03, 0.60], 0.017, STEEL), bar([-0.60, top - 0.03, -0.80], [0.60, top - 0.03, -0.80], 0.017, STEEL));
  for (let i = 0; i < 4; i++) p.push(bar([-0.45 + i * 0.30, top - 0.06, 0.63], [-0.45 + i * 0.30, top + 0.20, 0.72], 0.024, 0x30373d, 9)); p.push(bar([0.66, top + 0.02, -0.5], [0.70, top + 1.5, -0.35], 0.007, 0xf2f2f2, 5, 0.003), bar([0, top + 0.05, -0.80], [0, top + 0.20, -0.80], 0.012, STEEL), part(sph(0.035, 8, 6), 0xf5f7ee, [0, top + 0.22, -0.80]));
  // the bow rail, cleats, lights and rod holders
  for (const s of [-1, 1]) { const R = [0.66, 0.74, 0.82, 0.90, 0.965].map(t => { const q = H.at(t, 1, s, 0.06); return [q[0], q[1] + (t < 0.7 ? 0.03 : 0.22), q[2]]; }); p.push(tube(R, 0.014, STEEL)); for (const i of [1, 2, 3, 4]) p.push(bar([R[i][0], R[i][1] - 0.22, R[i][2]], R[i], 0.011, STEEL)); } { const a = H.at(0.965, 1, 1, 0.06); p.push(bar([-a[0], a[1] + 0.22, a[2]], [a[0], a[1] + 0.22, a[2]], 0.014, STEEL), part(sph(0.03, 8, 6), 0x3fae5a, [0.05, a[1] + 0.05, a[2] + 0.05]), part(sph(0.03, 8, 6), 0xd23b30, [-0.05, a[1] + 0.05, a[2] + 0.05])); }
  const rods = []; for (const [t, k] of [[0.10, 1], [0.34, 1]]) for (const s of [-1, 1]) { const q = H.at(t, 1, s, 0.05), r = [q[0], q[1] + 0.03, q[2]]; rods.push(r); p.push(holder(r, s)); } for (const [t, s] of [[0.03, -1], [0.03, 1], [0.62, -1], [0.62, 1]]) { const q = H.at(t, 1, s, 0.055); p.push(...cleat([q[0], q[1] + 0.02, q[2]])); }
  g.add(mesh(p, MAT_VC_DS), H.lid());
  const wheel = helm(0.17, K); wheel.position.set(-0.10, 0.90, 0.13); const tilt = new THREE.Group(); tilt.add(wheel); wheel.rotation.order = 'XYZ'; tilt.position.set(0, 0, 0); wheel.rotation.x = -0.45; g.add(tilt);
  const m = outboard({ 40: 0.92, 60: 1.02, 90: 1.14 }); m.motor.position.set(0, 0.56, H.z(0) + 0.22); g.add(m.motor); g.userData = { ...m, wheel, rods, eye: V(-0.05, 1.72, 0.55), deck: FLOOR }; m.power(40); return g;
}

/* ---------- the reef boat, 9 m: planked, white, with a small wheelhouse ----------
   src/models/old-boat.js shows her being put back together, so her pieces are made one by one */
const REEF = hullOf(9, [[0, 1.18, 0.98, 1.00, 0.12, -0.36], [0.18, 1.40, 1.14, 0.98, 0.06, -0.52], [0.45, 1.48, 1.16, 1.02, 0.06, -0.58], [0.70, 1.26, 0.84, 1.18, 0.14, -0.55], [0.87, 0.72, 0.38, 1.42, 0.36, -0.40], [0.96, 0.27, 0.11, 1.60, 0.66, -0.10], [1, 0.035, 0.03, 1.70, 1.00, 0.35]], 1.45), REEF_DECK = 0.36;
const TIMBER = 0xa9783f, TIMBER2 = 0xc0905a, PAINT = 0xf2efe6, GREEN = 0x2f6d62, RED = 0x9c3b2c;
/** the outside. look: 'paint' or 'planks' (bare new timber) */
function reefHull(look) {
  const wood = (t, u) => { const n = Math.floor(u * 15.99), k = (sin(n * 12.9) * 43.7) % 1; return mix(TIMBER, TIMBER2, 0.5 + 0.5 * k); }, H = REEF, p = [];
  if (look === 'planks') { for (let i = 0; i < 15; i++) p.push(...H.band(0, 1, i / 15 + 0.004, (i + 1) / 15 - 0.004, 26, 1, t => wood(t, i / 15 + 0.03))); p.push(...H.band(0, 1, 0, 1, 26, 8, plain(0x3b2614), 0.02), H.back(b => wood(0, b))); }
  else { const low = H.uAt(0.07), high = H.uAt(0.17), top = t => Math.max(high(t), 0.93); p.push(...H.band(0, 1, 0, low, 28, 5, plain(RED)), ...H.band(0, 1, low, high, 28, 1, plain(GREEN)), ...H.band(0, 1, high, top, 28, 6, plain(PAINT)), ...H.band(0, 1, top, 1, 28, 1, plain(GREEN)), H.back(b => mix(b < low(0) ? RED : b < high(0) + 0.02 || b > 0.93 ? GREEN : PAINT, 0, 0))); }
  const keel = []; for (let i = 0; i <= 14; i++) { const t = i / 14, q = H.at(t, 0, 1); keel.push([0, q[1] - 0.05, q[2] - (t === 1 ? 0.03 : 0), 0.055]); } keel.push([0, H.at(1, 1, 1)[1] + 0.10, H.z(1) - 0.05, 0.05]); p.push(tube(keel.map(k => k.slice(0, 3)), 0.055, look === 'planks' ? 0x6f4a26 : RED, 6)); return p;
}
/** the inside: sides, floor boards, the rim, and the raised deck in front */
function reefInside(paint) {
  const H = REEF, p = [...H.band(0.01, 0.98, 0.52, 1, 22, 2, plain(paint ? 0xe4dfd0 : 0xa57a48), 0.07), H.back(plain(paint ? 0xe4dfd0 : 0xa57a48), 0, 0.07), H.deck(0.012, 0.66, REEF_DECK, 12, a => mix(0xb98f5c, 0x9c7343, Math.round(a * 6) % 2 ? 0.8 : 0), 0.07), ...H.rim(0, 1, 26, 0.16, 0.035, paint ? 0xa0693a : TIMBER2)];
  const y = t => H.cut(t)[3] - 0.10; p.push(H.deck(0.64, 0.985, y, 12, a => mix(paint ? 0xe8e4d8 : 0xb98f5c, paint ? 0xdad5c6 : 0x9c7343, Math.round(a * 6) % 2 ? 0.7 : 0), 0.06), facing(skin(6, 1, (a, b) => { const h = REEF_DECK + b * (y(0.64) - REEF_DECK); return [(a * 2 - 1) * H.wide(0.64, h, 0.07), h, H.z(0.64)]; }, plain(paint ? 0xece8dc : 0xa57a48)), () => [0, 0, 1])); return p;
}
/** the wheelhouse: open at the back, windows all round. paint: false for bare timber */
function wheelhouse(paint) {
  const p = [], W = paint ? PAINT : TIMBER2, T = paint ? 0xa0693a : TIMBER, x = 0.92, z0 = -1.95, z1 = -0.10, y0 = REEF_DECK, sill = 1.52, head = 2.22, wall = (w, h, d, a, c = W) => p.push(part(box(w, h, d), c, a, null, null, 0.02));
  for (const s of [-1, 1]) { wall(0.05, sill - y0, z1 - z0, [s * x, (sill + y0) / 2, (z0 + z1) / 2]); wall(0.055, 0.10, z1 - z0 + 0.02, [s * x, head + 0.03, (z0 + z1) / 2]); for (const z of [z0 + 0.03, (z0 + z1) / 2, z1 - 0.03]) wall(0.06, head - sill + 0.04, 0.06, [s * x, (sill + head) / 2, z]); wall(0.09, 0.035, z1 - z0 + 0.03, [s * x, sill + 0.01, (z0 + z1) / 2], T); }
  wall(x * 2, sill - y0, 0.05, [0, (sill + y0) / 2, z0]); wall(x * 2 + 0.05, 0.10, 0.055, [0, head + 0.03, z0]); for (const q of [-0.62, 0, 0.62].map(k => k * x)) if (q) wall(0.045, head - sill + 0.04, 0.05, [q, (sill + head) / 2, z0]); wall(x * 2 + 0.03, 0.035, 0.09, [0, sill + 0.01, z0], T);
  p.push(facing(skin(8, 5, (a, b) => { const q = a * 2 - 1; return [q * 1.08, head + 0.17 - 0.06 * q * q, z0 - 0.22 + b * (z1 - z0 + 0.62)]; }, plain(paint ? GREEN : TIMBER), true), up), facing(skin(4, 3, (a, b) => { const q = a * 2 - 1; return [q * 1.08, head + 0.09, z0 - 0.22 + b * (z1 - z0 + 0.62)]; }, plain(paint ? 0xe9e4d6 : TIMBER2)), () => [0, -1, 0])); for (const s of [-1, 1]) wall(0.03, 0.10, z1 - z0 + 0.62, [s * 1.08, head + 0.10, (z0 + z1) / 2 + 0.09], T); for (const z of [z0 - 0.22, z1 + 0.40]) wall(2.16, 0.11, 0.03, [0, head + 0.115, z], T);
  // the bench for the wheel, a compass and a shelf
  wall(1.74, 0.05, 0.40, [0, 1.36, z0 + 0.23], T); wall(0.62, 0.60, 0.34, [-0.40, 1.05, z0 + 0.20], paint ? 0xe4dfd0 : TIMBER2); if (paint) p.push(part(cyl(0.075, 0.085, 0.07, 14), 0xb08a3c, [-0.02, 1.42, z0 + 0.22]), part(sph(0.066, 12, 8, 0), 0x20343c, [-0.02, 1.455, z0 + 0.22], null, [1, 0.7, 1]), part(box(0.30, 0.20, 0.10), K, [0.45, 1.48, z0 + 0.16]), part(box(0.25, 0.15, 0.012), 0x2b7f92, [0.45, 1.48, z0 + 0.216], null, null, 0), bar([-0.78, 1.38, z0 + 0.30], [-0.78, 1.55, z0 + 0.34], 0.012, STEEL), part(sph(0.024, 8, 6), 0xc8352a, [-0.78, 1.56, z0 + 0.342])); return p;
}
/** what makes her a working boat: seat, ice room, mast, rails, ropes, rod holders */
function reefGear(rods) {
  const H = REEF, p = [part(box(0.95, 0.46, 1.25), 0xe9eef0, [0, REEF_DECK + 0.23, 1.15], null, null, 0.02), part(box(1.0, 0.06, 1.3), GREEN, [0, REEF_DECK + 0.49, 1.15], null, null, 0.02), part(box(0.28, 0.025, 0.05), STEEL, [0, REEF_DECK + 0.53, 1.70]), part(cyl(0.05, 0.06, 0.62, 10), STEEL, [-0.40, REEF_DECK + 0.31, -0.42]), part(cyl(0.19, 0.17, 0.09, 16), 0x7c4a2a, [-0.40, REEF_DECK + 0.66, -0.42])];
  p.push(bar([0, 2.36, -0.35], [0, 4.0, -0.20], 0.035, 0xb98f5c, 9, 0.022), bar([0, 3.2, -0.27], [0.0, 2.36, 0.40], 0.007, 0x30302c, 4), bar([-0.36, 3.45, -0.25], [0.36, 3.45, -0.25], 0.016, 0xb98f5c), bar([0, 4.0, -0.20], [0, H.at(1, 1, 1)[1] + 0.12, H.z(1) + 0.02], 0.007, 0x30302c, 4), part(sph(0.045, 8, 6), 0xf5f7ee, [0, 4.03, -0.20])); for (const s of [-1, 1]) p.push(bar([s * 0.36, 3.45, -0.25], [s * 1.0, 2.36, -0.1], 0.006, 0x30302c, 4), part(box(0.10, 0.09, 0.14), s > 0 ? 0x3fae5a : 0xd23b30, [s * 1.02, 2.46, -1.7]));
  for (const s of [-1, 1]) { const R = [0.72, 0.79, 0.86, 0.92, 0.965].map(t => { const q = H.at(t, 1, s, 0.07); return [q[0], q[1] + 0.40, q[2]]; }); p.push(tube(R, 0.015, STEEL)); for (const a of R) p.push(bar([a[0], a[1] - 0.40, a[2]], a, 0.012, STEEL)); for (const t of [0.05, 0.60]) { const q = H.at(t, 1, s, 0.06); p.push(...cleat([q[0], q[1] + 0.035, q[2]])); } for (const t of [0.20, 0.36, 0.52]) { const q = H.at(t, 0.80, s); p.push(part(cyl(0.085, 0.085, 0.36, 10), 0xdfe3e0, [q[0] + s * 0.10, q[1], q[2]]), part(sph(0.085, 10, 6), 0x2f6d9c, [q[0] + s * 0.10, q[1] + 0.18, q[2]], null, [1, 0.7, 1]), bar([q[0] + s * 0.10, q[1] + 0.22, q[2]], H.at(t, 1, s, 0.03), 0.008, 0xd8cba8, 5)); } }
  for (let i = 0; i < 3; i++) p.push(part(new THREE.TorusGeometry(0.17 - i * 0.012, 0.018, 6, 18), 0xd8cba8, [0.0, REEF.cut(0.80)[3] - 0.07 + i * 0.032, H.z(0.80)], X90)); p.push(part(new THREE.TorusGeometry(0.24, 0.055, 9, 22), 0xe8622a, [0.965, 1.02, -1.02], [0, Math.PI / 2, 0]), part(new THREE.TorusGeometry(0.24, 0.057, 9, 5, 0.5), PAINT, [0.965, 1.02, -1.02], [0, Math.PI / 2, 0]));
  for (const t of [0.08, 0.26]) for (const s of [-1, 1]) { const q = H.at(t, 1, s, 0.06), r = [q[0], q[1] + 0.045, q[2]]; rods.push(r); p.push(holder(r, s)); } return p;
}
function reefBoatModel() {
  const g = new THREE.Group(), rods = []; g.add(mesh([...reefHull('paint'), ...reefInside(true), ...wheelhouse(true), ...reefGear(rods)], MAT_VC_DS), REEF.lid());
  const wheel = helm(0.25, 0x7a4a24, 8, true); wheel.position.set(-0.40, 1.46, -1.42); wheel.rotation.x = -0.12; g.add(wheel);
  const m = outboard({ 40: 0.95, 60: 1.05, 90: 1.18, 115: 1.32, 150: 1.45 }, 0xf0f1ee, 0x2f6d62); m.motor.position.set(0, 0.52, REEF.z(0) + 0.24); g.add(m.motor); g.userData = { ...m, wheel, rods, eye: V(-0.40, 1.92, -0.72), deck: REEF_DECK }; m.power(90); return g;
}

/* ---------- a rod for trolling, standing in a holder ----------
   Its bottom end is at y = 0, in the holder; it leans back over the water (+z). userData.bend(k): 0 straight, 1 a fish is on;
   userData.tip: where the line leaves (an object: ask it for its place in the world) */
function trollRod() {
  const g = new THREE.Group(), lean = new THREE.Group(); lean.rotation.x = 0.62; g.add(lean); lean.add(mesh([bar([0, -0.14, 0], [0, 0.24, 0], 0.019, 0x23282d, 9), bar([0, 0.24, 0], [0, 0.34, 0], 0.014, STEEL, 9), bar([0, 0.34, 0], [0, 0.58, 0], 0.018, 0x23282d, 9, 0.012), part(cyl(0.050, 0.050, 0.085, 16), 0xd9a53a, [0, 0.29, 0.066], [0, 0, Math.PI / 2]), part(cyl(0.036, 0.036, 0.070, 14), 0x9fd86a, [0, 0.29, 0.066], [0, 0, Math.PI / 2], [1.15, 1, 1.15]), part(box(0.03, 0.05, 0.06), 0x6a5420, [0, 0.29, 0.02]), bar([0.045, 0.29, 0.066], [0.075, 0.25, 0.085], 0.006, STEEL), part(sph(0.016, 7, 5), K, [0.088, 0.25, 0.085])]));
  const joints = []; let at = lean, y = 0.58; for (let i = 0; i < 5; i++) { const j = new THREE.Group(), L = 0.27, r = 0.0105 - i * 0.0017; j.position.y = y; j.add(mesh([bar([0, 0, 0], [0, L, 0], r, i % 2 ? 0x2c3f6a : 0x34508a, 7, r - 0.0016), part(new THREE.TorusGeometry(0.014 - i * 0.0018, 0.0022, 5, 10), STEEL, [0, L - 0.02, r + 0.012 - i * 0.0014], X90)])); at.add(j); joints.push(j); at = j; y = L; } const tip = new THREE.Object3D(); tip.position.set(0, 0.25, 0.012); at.add(tip);
  g.userData = { tip, bend: k => joints.forEach((j, i) => { j.rotation.x = k * (0.10 + i * 0.075); }) }; g.userData.bend(0.12); return g;
}

export { consoleModel, reefBoatModel, trollRod, outboard, helm, REEF, REEF_DECK, reefHull, reefInside, wheelhouse };
