// What the cyclone and the last day need, made from numbers: the community hall, the bowling green, sandbags, shutters, what
// the wind dropped in the street, the ribbon, the lanterns and the barbecue. Every maker stands on y = 0.
import * as THREE from 'three';
import { box, cyl, sph, cone, part, merge } from '../core/geometry.js';
import { MAT_VC, litMat } from '../gfx/core.js';
import { bar, dice } from './shapes.js';

const mesh = (parts, mat = MAT_VC) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = m.receiveShadow = true; return m; };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

/* the hall: how wide, how deep, how high, how high its floor is, its door, and the holes for windows: [x, how wide] in the front and the back */
/** a baby turtle, 1 long (she is shown about 15 cm: twice as big as real, so you can see her) */
function hatchling() {
  const S = 0x3a3d38, K = 0x4a4f49, p = [part(sph(0.33, 9, 6), S, [0, 0.10, 0], null, [0.86, 0.45, 1.1], 0.12), part(sph(0.13, 8, 6), K, [0, 0.12, 0.44], null, [0.9, 0.85, 1.1], 0.08)];
  for (const s of [-1, 1]) p.push(part(sph(0.12, 7, 5), K, [s * 0.42, 0.07, 0.20], [0, s * 0.5, 0], [2.2, 0.25, 0.8], 0.1), part(sph(0.09, 6, 4), K, [s * 0.27, 0.06, -0.33], [0, s * -0.7, 0], [1.6, 0.25, 0.9], 0.1));
  return mesh(p);
}
/** what Jo stands on in the flood */
function crate() { const p = []; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.push(part(box(0.9, 0.15, 0.04), i % 2 ? 0x8a6a42 : 0x957448, [0, 0.10 + i * 0.18, s * 0.32], null, null, 0.1), part(box(0.04, 0.15, 0.62), 0x86663e, [s * 0.43, 0.10 + i * 0.18, 0], null, null, 0.1)); p.push(part(box(0.9, 0.04, 0.68), 0x9a7a4c, [0, 0.74, 0], null, null, 0.1)); return mesh(p); }
const HALL = { w: 13, d: 10, h: 3.3, door: 1.7, win: [[-4.1, 1.7], [4.1, 1.7]], sill: 1.0, top: 2.15 };
/** one wall of boards along x, with holes in it: [x, half its width, from, to] */
function wall(out, len, h, z, holes, c, turn, at = 0) {
  const n = Math.round(h / 0.22), s = h / n; for (let i = 0; i < n; i++) {
    const y0 = i * s, y1 = y0 + s, cut = holes.filter(q => y1 > q[2] + 0.02 && y0 < q[3] - 0.02).sort((a, b) => a[0] - b[0]); let x = -len / 2; const go = to => { if (to - x > 0.02) { const m = (x + to) / 2, k = shade(c, 0.95 + (i * 7 % 5) * 0.022); out.push(turn ? part(box(0.07, s + 0.015, to - x), k, [at, y0 + s / 2, m], null, null, 0.03) : part(box(to - x, s + 0.015, 0.07), k, [m, y0 + s / 2, z], null, null, 0.03)); } };
    for (const q of cut) { go(q[0] - q[1]); x = q[0] + q[1]; } go(len / 2);
  }
}
/** it faces +z. userData: door (swings), glow (the lanterns' material), shut (the two front shutters) */
function hall() {
  const H = HALL, W2 = H.w / 2, D2 = H.d / 2, out = [], C = 0xd9c79a, T = 0x5f7a6a, WOOD = 0x8a6d4a, holes = [...H.win.map(([x, w]) => [x, w / 2, H.sill, H.top])];
  out.push(part(box(H.w - 0.2, 1.7, H.d - 0.2), 0x4a3d30, [0, -0.95, 0], null, null, 0.08)); for (let i = 0; i < H.d / 0.25; i++) out.push(part(box(H.w, 0.08, 0.245), i % 2 ? 0x9a7a52 : 0x8d6e48, [0, -0.04, -D2 + 0.125 + i * 0.25], null, null, 0.05));
  wall(out, H.w, H.h, D2, [...holes, [0, H.door / 2, 0, 2.3]], C); wall(out, H.w, H.h, -D2, [], C); for (const s of [-1, 1]) wall(out, H.d, H.h, 0, [[0, 0.8, H.sill, H.top]], C, true, s * W2);
  for (const x of [-W2, W2]) for (const z of [-D2, D2]) out.push(part(box(0.18, H.h, 0.18), T, [x, H.h / 2, z]));
  for (const [x, w] of H.win) for (const [a, b, c, d] of [[w + 0.2, 0.1, 0, H.top + 0.03], [w + 0.2, 0.1, 0, H.sill - 0.03], [0.1, H.top - H.sill, w / 2 + 0.03, (H.top + H.sill) / 2], [0.1, H.top - H.sill, -w / 2 - 0.03, (H.top + H.sill) / 2], [0.05, H.top - H.sill, 0, (H.top + H.sill) / 2]]) out.push(part(box(a, b, 0.14), T, [x + c, d, D2]));
  for (const s of [-1, 1]) { for (const [b, z, y, d] of [[0.1, 0, H.top + 0.03, 1.8], [0.1, 0, H.sill - 0.03, 1.8], [H.top - H.sill, 0.83, (H.top + H.sill) / 2, 0.1], [H.top - H.sill, -0.83, (H.top + H.sill) / 2, 0.1]]) out.push(part(box(0.14, b, d), T, [s * W2, y, z])); out.push(part(box(0.1, 2.36, 0.2), T, [s * (H.door / 2 + 0.05), 1.18, D2])); } out.push(part(box(H.door + 0.3, 0.12, 0.2), T, [0, 2.36, D2]));
  // the roof: two slopes of iron on rafters, open underneath
  const top = 1.5, len = Math.hypot(D2 + 0.5, top), a = Math.atan2(top, D2 + 0.5); for (const s of [-1, 1]) for (let i = 0, n = Math.round((H.w + 0.8) / 0.2); i < n; i++) out.push(part(box(0.205, 0.04, len), shade(0x9c5a44, (i % 2 ? 1.05 : 0.86) * (0.96 + (i * 5 % 7) * 0.012)), [-(H.w + 0.8) / 2 + (i + 0.5) * 0.2, H.h + top / 2 + 0.06 + (i % 2 ? 0.016 : 0), s * (D2 + 0.5) / 2], [s * a, 0, 0], null, 0.02));
  for (const x of [-W2, -W2 / 3, W2 / 3, W2]) { for (const s of [-1, 1]) out.push(bar([x, H.h, s * D2], [x, H.h + top - 0.12, 0], 0.07, WOOD, 6)); out.push(part(box(0.12, 0.16, H.d), WOOD, [x, H.h, 0])); }
  for (const s of [-1, 1]) { const n = 7; for (let i = 0; i < n; i++) { const y = i / n * (top - 0.1), w = (1 - (i + 0.3) / n) * H.d; out.push(part(box(0.06, (top - 0.1) / n + 0.02, w), shade(C, 0.93 + (i % 3) * 0.03), [s * W2, H.h + y + 0.1, 0])); } }
  // steps, and what is inside: a stove, a long table, benches, a small table for cards, a desk with a radio, beds
  out.push(part(box(2.4, 0.4, 0.55), 0x7d6a50, [0, -0.55, D2 + 0.3]), part(box(2.4, 0.4, 0.55), 0x86735a, [0, -0.86, D2 + 0.82]));
  const table = (x, z, w, d, h = 0.74) => { out.push(part(box(w, 0.06, d), 0xa9825a, [x, h, z])); for (const i of [-1, 1]) for (const k of [-1, 1]) out.push(part(box(0.07, h, 0.07), 0x6a5236, [x + i * (w / 2 - 0.1), h / 2, z + k * (d / 2 - 0.08)])); }, bench = (x, z, w) => { out.push(part(box(w, 0.05, 0.28), 0x9a7850, [x, 0.44, z])); for (const i of [-1, 1]) out.push(part(box(0.06, 0.44, 0.26), 0x6a5236, [x + i * (w / 2 - 0.15), 0.22, z])); };
  table(-1.1, -0.9, 3.6, 0.9); bench(-1.1, -1.75, 3.4); bench(-1.1, -0.05, 3.4); table(3.9, 2.6, 0.9, 0.9, 0.7); table(-5.6, 2.2, 0.8, 1.7);
  { const M = 0x3a3c40; out.push(part(box(1.0, 0.86, 0.7), M, [-4.6, 0.43, -4.4]), part(box(1.08, 0.05, 0.78), 0x2c2e31, [-4.6, 0.88, -4.4]), part(box(0.5, 0.34, 0.03), 0xd8722c, [-4.6, 0.42, -4.04]), part(cyl(0.09, 0.09, 3.6, 10), M, [-4.6, 2.6, -4.62]), part(cyl(0.34, 0.31, 0.42, 18), 0x9aa0a4, [-4.6, 1.12, -4.36]), part(cyl(0.30, 0.30, 0.02, 18), 0x8a5a2c, [-4.6, 1.32, -4.36]), bar([-4.6, 1.2, -4.36], [-4.3, 1.75, -4.2], 0.02, 0x9a7850, 6)); }
  { const x = -5.6, z = 2.3, y = 0.77; out.push(part(box(0.3, 0.24, 0.5), 0x3f4a44, [x - 0.1, y + 0.12, z]), part(cyl(0.05, 0.05, 0.02, 10), 0xe0b52e, [x + 0.06, y + 0.14, z - 0.12], [0, 0, Math.PI / 2]), bar([x - 0.15, y + 0.24, z + 0.2], [x - 0.15, y + 1.0, z + 0.2], 0.008, 0xc8ccd0, 5), part(cyl(0.05, 0.04, 0.09, 10), 0xe8e2d0, [x + 0.1, y + 0.045, z - 0.5])); }
  const beds = [0x3f6fc0, 0xc85a4a, 0xd8c060, 0x5a8a5c, 0x8a5fa8]; beds.forEach((c, i) => { const x = 5.75, z = -4.2 + i * 1.02; out.push(part(box(1.3, 0.1, 0.78), 0xd8d0c0, [x - 0.1, 0.06, z]), part(box(0.95, 0.06, 0.8), c, [x - 0.3, 0.13, z]), part(box(0.26, 0.1, 0.5), 0xf4f0e6, [x + 0.36, 0.16, z])); });
  { const r = dice(5); for (let i = 0; i < 5; i++) out.push(part(box(0.075, 0.004, 0.11), 0xf8f4ea, [3.75 + i * 0.07, 0.735, 2.5 + r() * 0.2], [0, r() - 0.5, 0], null, 0)); }
  { const x = -2.4, z = -4.35; table(x, z, 1.3, 0.6, 0.8); out.push(part(box(0.62, 0.42, 0.42), 0xa9783f, [2.0, 0.21, -4.3]), part(box(0.66, 0.05, 0.46), 0x8a5f30, [2.0, 0.44, -4.3], [0, 0.1, 0])); out.push(part(cyl(0.17, 0.15, 0.07, 16), 0x24344c, [x, 0.87, z]), part(cyl(0.12, 0.14, 0.05, 16), 0x24344c, [x, 0.83, z])); }
  const g = new THREE.Group(), body = mesh(out); g.add(body);
  const lamp = [], glow = litMat({ color: 0xd8a860, emissive: 0xffb050, emissiveIntensity: 1 }), wires = []; for (const [x, z] of HALL_LAMPS) { lamp.push(part(sph(0.13, 12, 9), 0xffffff, [x, 2.55, z], null, null, 0)); wires.push(bar([x, 2.68, z], [x, H.h + 0.5, z], 0.008, 0x2a2a2a, 4), part(cyl(0.02, 0.17, 0.1, 12), 0x3a4a44, [x, 2.72, z])); } const L = new THREE.Mesh(merge(lamp), glow); g.add(L, mesh(wires));
  const door = mesh([part(box(H.door - 0.04, 2.28, 0.07), 0x3f6a78, [H.door / 2, 1.15, 0]), part(box(H.door - 0.3, 0.1, 0.1), 0x355a66, [H.door / 2, 0.5, 0]), part(box(H.door - 0.3, 0.1, 0.1), 0x355a66, [H.door / 2, 1.7, 0]), part(sph(0.05, 8, 6), 0xd8c070, [H.door - 0.16, 1.08, 0.07])]); door.position.set(-H.door / 2, 0, H.d / 2); g.add(door);
  const shut = H.win.map(([x, w]) => { const m = shutter(w); m.position.set(x, H.sill - 0.05, H.d / 2 + 0.09); m.visible = false; g.add(m); return m; });
  g.userData = { door, glow, shut }; return g;
}
const HALL_LAMPS = [[-3.6, -0.6], [0.6, -0.6], [3.9, 2.4], [-4.6, 3.2]];
/** boards over a window w wide. They hang from their bottom edge */
function shutter(w = 1.6, h = 1.25) { const p = []; for (let i = 0; i < h / 0.2; i++) p.push(part(box(w + 0.14, 0.17, 0.05), i % 2 ? 0x8d6e48 : 0x9a7a52, [0, 0.1 + i * 0.2, 0])); for (const s of [-1, 1]) p.push(part(box(0.12, h, 0.06), 0x6a5236, [s * w * 0.32, h / 2, 0.05])); return mesh(p); }

/** a square of very flat grass with a wooden edge, a bench, a sign and three bowls */
function bowlingGreen(say) {
  const N = 14, h = 0.42, p = [], r = dice(3); for (let i = 0; i < 14; i++) p.push(part(box(1, 0.3, N), i % 2 ? 0x5f9a3c : 0x6fac46, [-N / 2 + 0.5 + i, h - 0.15, 0], null, null, 0.02)); p.push(part(box(N - 0.1, 1.2, N - 0.1), 0x5a4a34, [0, h - 0.75, 0]));
  for (const s of [-1, 1]) p.push(part(box(N + 0.3, 0.55, 0.16), 0x7d6a50, [0, h - 0.2, s * (N / 2 + 0.06)]), part(box(0.16, 0.55, N + 0.3), 0x86735a, [s * (N / 2 + 0.06), h - 0.2, 0]));
  for (const [x, z, c] of [[1.2, 3.4, 0x20242a], [1.5, 3.1, 0x7a2a20], [0.8, 3.0, 0x20242a]]) p.push(part(sph(0.07, 12, 8), c, [x, h + 0.065, z], null, [1, 0.92, 1])); p.push(part(sph(0.035, 8, 6), 0xffffff, [1.1, h + 0.035, 3.25]));
  { const x = -5.4, z = N / 2 + 0.8; for (let i = 0; i < 3; i++) p.push(part(box(1.9, 0.05, 0.13), 0x9a7850, [x, 0.46, z - 0.16 + i * 0.16])); for (const s of [-0.8, 0.8]) p.push(part(box(0.08, 0.46, 0.42), 0x4d4032, [x + s, 0.22, z])); }
  const g = new THREE.Group(), m = mesh(p); g.add(m); if (say) { say.position.set(3.2, 1.0, N / 2 + 0.55); g.add(say); g.add(mesh([-0.55, 0.55].map(s => bar([3.2 + s, -0.3, N / 2 + 0.5], [3.2 + s, 1.3, N / 2 + 0.5], 0.04, 0x6a5840, 6)))); } g.userData = { top: h, half: N / 2 }; return g;
}

/* ---------- getting ready ---------- */
/** a low wall of sandbags, w long */
function sandbags(w = 2.6) { const p = [], r = dice(Math.round(w * 10)); for (let y = 0; y < 3; y++) for (let x = -w / 2 + (y % 2 ? 0.28 : 0); x < w / 2 - 0.1; x += 0.56) p.push(part(sph(0.3, 9, 6), shade(0xc0a878, 0.88 + r() * 0.22), [x + 0.28, 0.11 + y * 0.19, r() * 0.05], [0, r() * 0.2, 0], [1.02, 0.42, 0.66])); return mesh(p); }
/** a big blue drum. full: with a lid, and water in it */
function waterDrum(full) { return mesh([part(cyl(0.3, 0.3, 0.92, 18), 0x2f6fb0, [0, 0.46, 0]), ...[0.16, 0.46, 0.76].map(y => part(cyl(0.315, 0.315, 0.05, 18), 0x285f98, [0, y, 0])), full ? part(cyl(0.31, 0.31, 0.05, 18), 0xe8e2d0, [0, 0.94, 0]) : part(cyl(0.27, 0.27, 0.02, 18), 0x16304a, [0, 0.915, 0])]); }
/** the big rain tank beside the hall, with a tap */
function rainTank() { const p = [part(cyl(0.95, 0.95, 1.9, 22), 0x8fa39a, [0, 1.15, 0]), part(cone(1.02, 0.28, 22), 0x7d9188, [0, 2.24, 0]), part(cyl(1.05, 1.05, 0.2, 22), 0x6a5840, [0, 0.1, 0]), part(cyl(0.035, 0.035, 0.16, 8), 0xc8a030, [0, 0.55, 1.0], [Math.PI / 2, 0, 0])]; for (let y = 0.4; y < 2.1; y += 0.22) p.push(part(cyl(0.97, 0.97, 0.05, 22), 0x839890, [0, y, 0])); return mesh(p); }

/* ---------- what the wind dropped. Each is one armful ---------- */
const JUNK = [
  () => { const p = [], r = dice(2); for (let i = 0; i < 9; i++) p.push(part(box(0.06, 0.012, 0.7), 0x6a7a3c, [(i - 4) * 0.13, 0.05 + r() * 0.04, 0.2 + r() * 0.1], [0.05, (i - 4) * 0.13, 0])); p.push(bar([0, 0.05, -0.7], [0, 0.07, 0.5], 0.03, 0x7a6238, 6)); return p; },   // a palm leaf
  () => [0, 1, 2, 3, 4, 5].map(i => part(box(0.17, 0.02, 1.5), i % 2 ? 0x9aa0a0 : 0x868c8c, [(i - 2.5) * 0.17, 0.09 + (i % 2) * 0.02 + i * 0.015, 0], [0, 0, 0.1])),   // a sheet of iron
  () => [part(box(0.42, 0.04, 0.42), 0xe8e2d0, [0, 0.42, 0], [0.5, 0, 0.3]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => bar([a * 0.18, 0.42 - b * 0.09, b * 0.17], [a * 0.2, 0.05, b * 0.3 + 0.1], 0.02, 0xc8c2b0, 6)), part(box(0.42, 0.4, 0.04), 0xe8e2d0, [0, 0.62, -0.22], [0.5, 0, 0.3])],   // a chair, that went past the window
  () => { const p = [], r = dice(9); for (let i = 0; i < 7; i++) p.push(part(box(0.14, 0.035, 0.9 + r() * 0.5), i % 2 ? 0x9c7a50 : 0x86683f, [(r() - 0.5) * 0.7, 0.03 + i * 0.03, (r() - 0.5) * 0.4], [0, r() * 3, 0])); return p; },   // planks
  () => [part(cyl(0.24, 0.2, 0.6, 14), 0x7d8a86, [0, 0.22, 0], [0, 0.3, 1.45]), part(cyl(0.26, 0.26, 0.05, 14), 0x6a7874, [0.62, 0.05, 0.3], [0.15, 0, 0])],   // the bin
  () => { const p = []; for (let i = 0; i < 6; i++) p.push(part(cone(0.17, 0.36, 3), [0xe2503c, 0xf0c84a, 0x3f86a8, 0xf4efe0][i % 4], [i * 0.24 - 0.6, 0.05, Math.sin(i) * 0.2], [1.5, i, 0], [1, 1, 0.12])); p.push(bar([-0.7, 0.03, 0], [0.7, 0.03, 0.1], 0.01, 0xe8e2d0, 4)); return p; }   // flags
];
const junk = i => mesh(JUNK[i % JUNK.length]());
/** three planks gone from the jetty: dark gaps, and a rail in front of them */
function gaps() { const m = mesh([part(box(0.9, 0.012, 0.3), 0x14110e, [-0.8, 0.008, 0]), part(box(0.7, 0.012, 0.31), 0x14110e, [0.95, 0.008, -2.4]), part(box(0.8, 0.012, 0.3), 0x14110e, [-0.85, 0.008, -5.8])]); m.castShadow = false; return m; }
/** a piano */
function piano() { const B = 0x4a2c1a, p = [part(box(1.45, 1.2, 0.5), B, [0, 0.62, -0.08]), part(box(1.5, 0.05, 0.6), 0x5a3822, [0, 1.24, -0.06]), part(box(1.4, 0.1, 0.36), B, [0, 0.68, 0.32]), part(box(1.28, 0.03, 0.2), 0xf6f2e6, [0, 0.745, 0.36])]; for (let i = 0; i < 17; i++) if (![2, 6].includes(i % 7)) p.push(part(box(0.035, 0.03, 0.12), 0x18120e, [-0.6 + i * 0.073, 0.765, 0.32])); for (const s of [-1, 1]) p.push(part(box(0.1, 0.65, 0.1), B, [s * 0.62, 0.32, 0.42])); return mesh(p); }

/* ---------- the last day ---------- */
/** a red ribbon, w wide, between two posts; userData.ribbon is the part he eats */
function ribbon(w = 2.6) { const g = new THREE.Group(), r = [], n = 14; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; r.push(part(box(w / n + 0.02, 0.11, 0.012), 0xe03a34, [(t - 0.5) * w, 1.05 - Math.sin(t * Math.PI) * 0.12, 0], [0, 0, -Math.cos(t * Math.PI) * 0.38 / w])); } for (const s of [-1, 1]) r.push(part(sph(0.1, 8, 6), 0xe03a34, [s * 0.1, 0.96, 0.01], null, [1.1, 0.8, 0.3]), part(box(0.07, 0.3, 0.01), 0xc8302c, [s * 0.06, 0.8, 0.01], [0, 0, s * 0.25])); const m = mesh(r); g.add(mesh([-1, 1].map(s => bar([s * w / 2, 0, 0], [s * w / 2, 1.2, 0], 0.045, 0xf0ead8, 8))), m); g.userData = { ribbon: m }; return g; }
/** a string of paper lanterns from (0, 0, 0) to (w, 0, 0). glow: the material they share, so they light up together */
function lanterns(w, glow) { const g = new THREE.Group(), n = Math.round(w / 1.5), L = [], c = [], sag = t => -Math.sin(t * Math.PI) * 0.7; for (let i = 0; i < 24; i++) c.push(bar([i / 24 * w, sag(i / 24), 0], [(i + 1) / 24 * w, sag((i + 1) / 24), 0], 0.01, 0x3a3630, 4)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; L.push(part(sph(0.19, 12, 9), [0xffb45a, 0xff8a5a, 0xffe08a, 0xff9a9a][i % 4], [t * w, sag(t) - 0.24, 0], null, [1, 1.15, 1], 0)); c.push(part(cyl(0.07, 0.07, 0.04, 8), 0x3a3630, [t * w, sag(t) - 0.03, 0])); } g.add(mesh(c), new THREE.Mesh(merge(L), glow)); return g; }
const lanternGlow = () => litMat({ vc: true, emissive: 0xff9a40, emissiveIntensity: 0 });
/** a barbecue made from half a drum, with sausages on it */
function barbecue() { const p = [part(cyl(0.36, 0.36, 1.1, 16), 0x3a3c40, [0, 0.72, 0], [0, 0, Math.PI / 2], [0.8, 1, 1]), part(box(1.06, 0.03, 0.6), 0x1e2022, [0, 0.96, 0]), part(box(0.9, 0.02, 0.46), 0xc8501c, [0, 0.965, 0], null, null, 0)]; for (let i = 0; i < 11; i++) p.push(bar([-0.5 + i * 0.1, 0.99, -0.28], [-0.5 + i * 0.1, 0.99, 0.28], 0.008, 0x8a8e92, 4)); for (let i = 0; i < 7; i++) p.push(bar([-0.4 + i * 0.13, 1.02, -0.1 - (i % 2) * 0.04], [-0.4 + i * 0.13, 1.02, 0.1], 0.026, 0x8a4524, 7)); for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(bar([a * 0.4, 0.5, b * 0.2], [a * 0.46, 0, b * 0.28], 0.025, 0x2c2e31, 6)); return mesh(p); }
/** a pair of old boots, and one of them wet */
function boots() { const p = [], B = 0x4a3020; for (const s of [-1, 1]) p.push(part(cyl(0.065, 0.06, 0.26, 10), B, [s * 0.11, 0.17, -0.04]), part(sph(0.07, 10, 7), B, [s * 0.11, 0.06, 0.07], null, [0.85, 0.8, 1.7]), part(box(0.12, 0.025, 0.28), 0x201812, [s * 0.11, 0.012, 0.04])); return mesh(p); }

export { wall as boardWall, hatchling, crate, HALL, HALL_LAMPS, hall, shutter, bowlingGreen, sandbags, waterDrum, rainTank, junk, JUNK, gaps, piano, ribbon, lanterns, lanternGlow, barbecue, boots };
