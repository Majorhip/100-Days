// The museum's big room and what stands in it, made from numbers. The room stands on y = 0 with its door at +z (src/data/museum.js).
import * as THREE from 'three';
import { box, cyl, sph, cone, part, merge } from '../core/geometry.js';
import { MAT_VC, litMat } from '../gfx/core.js';
import { bar } from './shapes.js';
import { boardWall } from './story-end.js';

const mesh = parts => { const m = new THREE.Mesh(merge(parts), MAT_VC); m.castShadow = m.receiveShadow = true; return m; };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex(), Q = Math.PI / 2;
const ring = (r, thick, c, pos, rot, seg = 22, scl) => part(new THREE.TorusGeometry(r, thick, 6, seg), c, pos, rot, scl);
const COPPER = 0xb8703c, BRASS = 0xd0a848, IRON = 0x4a4d50, WOOD = 0x8a6d4a, WHITE = 0xf0ead8;

/** the building. userData.door: the leaf, on its hinge */
function museumRoom({ w, d, h, door }) {
  const W2 = w / 2, D2 = d / 2, out = [], C = 0xc98f80, IN = 0xeae2cc, T = WHITE;
  out.push(part(box(w - 0.2, 2.2, d - 0.2), 0x4a3d30, [0, -1.16, 0], null, null, 0.08)); for (let i = 0, n = Math.round(d / 0.25); i < n; i++) out.push(part(box(w, 0.08, d / n - 0.005), i % 2 ? 0x9a7a52 : 0x8d6e48, [0, -0.04, -D2 + (i + 0.5) * d / n], null, null, 0.05));
  boardWall(out, w, h, D2, [[0, door / 2, 0, 2.3]], C); boardWall(out, w, h, -D2, [], C); for (const s of [-1, 1]) boardWall(out, d, h, 0, [], C, true, s * W2);
  // a smooth pale lining, so the pictures are easy to see
  const t = 0.03, k = 0.06, side = (w - door) / 2; out.push(part(box(w - 0.1, h, t), IN, [0, h / 2, -D2 + k], null, null, 0.01)); for (const s of [-1, 1]) out.push(part(box(t, h, d - 0.1), IN, [s * (W2 - k), h / 2, 0], null, null, 0.01), part(box(side - 0.08, h, t), IN, [s * (door / 2 + side / 2), h / 2, D2 - k], null, null, 0.01), part(box(0.05, 0.16, d - 0.2), WOOD, [s * (W2 - 0.1), 0.08, 0]), part(box(side - 0.1, 0.16, 0.05), WOOD, [s * (door / 2 + side / 2), 0.08, D2 - 0.1]), part(box(0.1, 2.36, 0.26), T, [s * (door / 2 + 0.05), 1.18, D2]));
  out.push(part(box(door + 0.1, h - 2.3, t), IN, [0, (h + 2.3) / 2, D2 - k], null, null, 0.01), part(box(door + 0.3, 0.12, 0.26), T, [0, 2.36, D2]), part(box(w - 0.2, 0.16, 0.05), WOOD, [0, 0.08, -D2 + 0.1]));
  for (const x of [-W2, W2]) for (const z of [-D2, D2]) out.push(part(box(0.16, h, 0.16), T, [x, h / 2, z]));
  // the roof: two slopes of iron, a flat white ceiling under them, and the ends filled in
  const top = 1.1, len = Math.hypot(D2 + 0.45, top), a = Math.atan2(top, D2 + 0.45); for (const s of [-1, 1]) for (let i = 0, n = Math.round((w + 0.7) / 0.2); i < n; i++) out.push(part(box(0.205, 0.04, len), shade(0xa8a49a, (i % 2 ? 1.05 : 0.86) * (0.96 + (i * 5 % 7) * 0.012)), [-(w + 0.7) / 2 + (i + 0.5) * 0.2, h + top / 2 + 0.05 + (i % 2 ? 0.016 : 0), s * (D2 + 0.45) / 2], [s * a, 0, 0], null, 0.02));
  out.push(part(box(w - 0.05, 0.05, d - 0.05), 0xf4f0e4, [0, h + 0.01, 0], null, null, 0.01)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) out.push(part(box(0.06, top / 5 + 0.02, (1 - (i + 0.4) / 5) * d), shade(C, 0.93 + (i % 3) * 0.03), [s * W2, h + (i + 0.5) * top / 5, 0]));
  const g = new THREE.Group(); g.add(mesh(out));
  const leaf = mesh([part(box(door - 0.04, 2.27, 0.06), 0x3f5a48, [door / 2, 1.15, 0]), part(box(door - 0.34, 0.8, 0.075), 0x4d6a57, [door / 2, 0.6, 0]), part(box(door - 0.34, 0.8, 0.075), 0x4d6a57, [door / 2, 1.65, 0]), part(sph(0.045, 8, 6), 0xd8c070, [door - 0.14, 1.05, 0.06]), part(sph(0.045, 8, 6), 0xd8c070, [door - 0.14, 1.05, -0.06])]);
  leaf.position.set(-door / 2, 0, D2); leaf.name = 'museumdoor'; g.add(leaf); g.userData = { door: leaf }; return g;
}
/** a ramp of boards from the door down to the street: long metres out, down metres lower at its end */
function museumRamp(w, long, down) { const p = [], n = Math.ceil(long / 0.16), a = Math.atan2(down, long); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; p.push(part(box(w, 0.06, long / n - 0.01), i % 2 ? 0x8d6e48 : 0x9a7a52, [0, -0.04 - k * down, k * long], [a, 0, 0], null, 0.05)); } return mesh(p); }

/* ---------- pictures ---------- */
const flat = (map, w, h) => { const m = litMat({}); m.map = map; m.name = 'museumpicture'; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); };
/** a wooden frame round a picture, its back at z = 0 */
function framed(map, w, h) { const g = new THREE.Group(), f = 0.07, F = 0x5a4028, q = flat(map, w, h); q.position.z = 0.03; g.add(mesh([part(box(w, h, 0.02), 0xf4f0e4, [0, 0, 0.012]), ...[-1, 1].map(s => part(box(w + f * 2, f, 0.06), F, [0, s * (h + f) / 2, 0.03])), ...[-1, 1].map(s => part(box(f, h, 0.06), F, [s * (w + f) / 2, 0, 0.03]))]), q); return g; }
/** how big a photo hangs, in metres */
const hangs = ([w, h]) => { const k = Math.min(1.36 / w, 1.0 / h); return [w * k, h * k]; };

/* ---------- things. Each stands on the floor at its middle ---------- */
const MAKE = {
  /** the third one is the one you must not lean on */
  anchors() {
    const p = [], one = (x, z, k, lean, turn, c) => { const at = (a, b) => { const q = a * Math.cos(turn), r = -a * Math.sin(turn), up = b * k; return [x + q * k - Math.sin(lean) * up * 0.6, 0.04 + up, z + r * k - Math.cos(lean) * up * 0.22]; }; p.push(bar(at(0, 0.02), at(0, 1.05), 0.04 * k, c, 8), bar(at(-0.3, 0.92), at(0.3, 0.92), 0.028 * k, c, 7)); let was = at(-0.42, 0.34); for (let i = 1; i <= 8; i++) { const a = -1 + i / 4, to = at(a * 0.42, 0.02 + a * a * 0.32); p.push(bar(was, to, 0.045 * k, c, 7)); was = to; } for (const s of [-1, 1]) p.push(part(cone(0.085 * k, 0.2 * k, 4), c, at(s * 0.42, 0.4))); const e = at(0, 1.12); p.push(ring(0.07 * k, 0.017 * k, c, e, [0, turn, 0], 12)); };
    one(-0.3, 0.05, 1.0, 0, 0.35, IRON); one(0.22, 0.1, 0.85, 0, 0.75, 0x5e4a3c); one(0.05, 0.5, 0.62, 0.3, 0.5, 0x6a4632); return mesh(p);
  },
  cannon() {
    const p = [], L = [[0.15, 0.17, 0.5, -0.62], [0.135, 0.15, 0.5, -0.12], [0.11, 0.135, 0.6, 0.43]]; for (const [a, b, l, z] of L) p.push(part(cyl(a, b, l, 16), 0x35383a, [0, 0.62, z], [Q, 0, 0]));
    for (const [r, z] of [[0.19, -0.86], [0.17, -0.36], [0.15, 0.14], [0.14, 0.7]]) p.push(part(cyl(r, r, 0.06, 16), 0x2c2f31, [0, 0.62, z], [Q, 0, 0])); p.push(part(sph(0.07, 10, 8), 0x2c2f31, [0, 0.62, -0.95]), part(cyl(0.065, 0.065, 0.02, 12), 0x0a0a0a, [0, 0.62, 0.735], [Q, 0, 0]), part(cyl(0.05, 0.05, 0.5, 10), 0x2c2f31, [0, 0.6, 0], [0, 0, Q]));
    for (const s of [-1, 1]) { p.push(part(box(0.08, 0.3, 1.1), 0x8a4a34, [s * 0.21, 0.4, -0.25])); for (const z of [-0.6, 0.12]) p.push(part(cyl(0.13, 0.13, 0.07, 14), 0x6a3a28, [s * 0.29, 0.13, z], [0, 0, Q])); } p.push(part(box(0.44, 0.08, 1.1), 0x7a4230, [0, 0.25, -0.25])); return mesh(p);
  },
  /** hung on the wall, on its board: its middle at 0 */
  saw() { const p = [part(box(1.3, 0.3, 0.03), WOOD, [0, 0, 0.015]), part(cyl(0.05, 0.085, 1.0, 4), 0xb8a78a, [0.02, 0, 0.05], [0, 0, -Q], [1, 1, 0.3])]; for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const x = -0.42 + i * 0.073; p.push(part(cone(0.013, 0.075, 5), 0xf0e6cc, [x, s * (0.095 - i * 0.0025), 0.05], [0, 0, s > 0 ? 0 : Math.PI])); } return mesh(p); },
  lens() {
    const p = [part(cyl(0.3, 0.34, 0.5, 12), 0x3f5a48, [0, 0.25, 0]), part(cyl(0.36, 0.36, 0.05, 20), BRASS, [0, 0.53, 0]), part(cyl(0.36, 0.36, 0.05, 20), BRASS, [0, 1.42, 0]), part(cone(0.3, 0.16, 16), BRASS, [0, 1.52, 0]), part(cyl(0.05, 0.07, 0.3, 10), BRASS, [0, 0.7, 0])]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.push(bar([Math.cos(a) * 0.335, 0.54, Math.sin(a) * 0.335], [Math.cos(a) * 0.335, 1.41, Math.sin(a) * 0.335], 0.012, BRASS, 5)); }
    for (let i = 0; i < 9; i++) { const v = (i - 4) / 4, r = 0.31 - v * v * 0.09; p.push(ring(r, 0.036, i % 2 ? 0xbfe4e4 : 0xd8f2ee, [0, 0.975 + v * 0.37, 0], [Q, 0, 0], 26)); } const g = new THREE.Group(), lamp = new THREE.Mesh(sph(0.12, 12, 9), litMat({ color: 0xffe2a0, emissive: 0xffc860, emissiveIntensity: 0.9 })); lamp.position.y = 0.97; g.add(mesh(p), lamp); return g;
  },
  shells() {
    const p = [part(box(0.62, 0.05, 1.0), 0xa9825a, [0, 0.76, 0]), part(box(0.5, 0.01, 0.88), 0x2f4a5a, [0, 0.79, 0])]; for (const x of [-0.25, 0.25]) for (const z of [-0.43, 0.43]) p.push(part(box(0.06, 0.76, 0.06), 0x6a5236, [x, 0.38, z]));
    for (const [x, z, k, c] of [[-0.05, -0.27, 1, 0xf2ece0], [0.08, 0.02, 0.9, 0xe8e4ea], [-0.1, 0.24, 0.75, 0x7a6a54]]) p.push(part(sph(0.14 * k, 14, 8), c, [x, 0.805, z], [0, z * 4, 0.12], [1, 0.22, 1.05], 0.03), part(sph(0.115 * k, 12, 8), c === 0x7a6a54 ? 0x94836a : 0xfffaf4, [x, 0.822, z], [0, z * 4, 0.12], [1, 0.16, 1.05], 0.02));
    for (let i = 0; i < 7; i++) p.push(part(cyl(0.02, 0.02, 0.008, 10), 0xfbf6ee, [0.15 + (i % 2) * 0.05, 0.80, 0.18 + i * 0.035], null, null, 0.02)); return mesh(p);
  },
  /** a diver's suit, standing up: he looks towards +z */
  helmet() {
    const S = 0xa8966c, D = 0x8d7c58, p = [part(cyl(0.34, 0.36, 0.1, 18), 0x6a5236, [0, 0.05, 0]), part(sph(0.27, 14, 10), S, [0, 1.02, 0], null, [1, 1.35, 0.72]), part(cyl(0.2, 0.22, 0.3, 14), D, [0, 0.76, 0], null, [1, 1, 0.78]), part(box(0.44, 0.06, 0.34), 0x4a3422, [0, 0.8, 0]), part(cyl(0.05, 0.05, 0.05, 10), BRASS, [0, 0.8, 0.18], [Q, 0, 0])];
    for (const s of [-1, 1]) p.push(bar([s * 0.11, 0.78, 0], [s * 0.13, 0.2, 0.01], 0.115, S, 12, 0.095), part(box(0.17, 0.13, 0.32), 0x5a4632, [s * 0.13, 0.16, 0.05]), part(box(0.18, 0.05, 0.34), IRON, [s * 0.13, 0.11, 0.05]), bar([s * 0.24, 1.24, 0], [s * 0.34, 0.95, 0.03], 0.09, S, 11, 0.075), bar([s * 0.34, 0.95, 0.03], [s * 0.3, 0.7, 0.14], 0.075, S, 11, 0.06), part(sph(0.07, 9, 7), D, [s * 0.295, 0.65, 0.16]));
    p.push(part(cyl(0.2, 0.27, 0.12, 20), COPPER, [0, 1.35, 0]), part(sph(0.215, 18, 14), COPPER, [0, 1.56, 0], null, [1, 1.05, 1]), part(cyl(0.03, 0.03, 0.08, 8), BRASS, [0.09, 1.76, -0.1], [-0.5, 0, 0]));
    for (const [x, y, z, r] of [[0, 1.57, 0.205, 0], [-0.205, 1.57, 0.02, -Q], [0.205, 1.57, 0.02, Q]]) { const c = Math.cos(r), n = Math.sin(r); p.push(part(cyl(0.085, 0.085, 0.03, 16), 0x16242c, [x, y, z], [Q, 0, -r]), ring(0.088, 0.018, BRASS, [x + n * 0.015, y, z + c * 0.015], [0, r, 0], 18)); for (const k of [-0.035, 0.035]) p.push(part(box(0.011, 0.17, 0.011), BRASS, [x + n * 0.035 + c * k, y, z + c * 0.035 - n * k], [0, r, 0])); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.push(part(sph(0.018, 6, 5), BRASS, [Math.cos(a) * 0.245, 1.37, Math.sin(a) * 0.245])); } return mesh(p);
  },
  /** the Wren's case: a table with a glass box. userData.show(which): 'none', 'spoon' or 'all' */
  wren() {
    const p = [part(box(1.9, 0.08, 0.85), 0x6a4a30, [0, 0.72, 0]), part(box(1.7, 0.66, 0.65), 0x7a5638, [0, 0.36, 0]), part(box(1.78, 0.015, 0.73), 0x2a3f5a, [0, 0.768, 0])]; for (const x of [-0.92, 0.92]) for (const z of [-0.395, 0.395]) p.push(part(box(0.03, 0.42, 0.03), BRASS, [x, 0.96, z])); for (const z of [-0.395, 0.395]) p.push(part(box(1.87, 0.03, 0.03), BRASS, [0, 1.17, z])); for (const x of [-0.92, 0.92]) p.push(part(box(0.03, 0.03, 0.82), BRASS, [x, 1.17, 0]));
    const Y = 0.78, spoon = mesh([bar([-0.75, Y + 0.02, 0.12], [-0.52, Y + 0.05, 0.02], 0.012, 0xb8b4a8, 6), bar([-0.52, Y + 0.05, 0.02], [-0.42, Y + 0.02, -0.12], 0.012, 0xb8b4a8, 6), part(sph(0.055, 10, 7), 0xc8c4b8, [-0.39, Y + 0.022, -0.17], [0, 0.6, 0], [0.8, 0.3, 1.2])]);
    const rest = mesh([part(sph(0.15, 14, 10), 0x3a2416, [-0.05, Y + 0.09, -0.05], [0, 0.4, 0.2], [1, 0.75, 1]), part(sph(0.07, 9, 7), 0x432a1a, [0.14, Y + 0.04, 0.1], [0, 0, 0.6], [1, 0.6, 0.8]), part(cyl(0.05, 0.06, 0.03, 12), 0x7a2a3a, [0.3, Y + 0.015, -0.14]), part(sph(0.028, 12, 10), 0xfdf8f2, [0.3, Y + 0.055, -0.14], null, null, 0), part(box(0.3, 0.006, 0.42), 0xe8d8b0, [0.64, Y + 0.012, 0], [0.02, 0.12, 0]), ...Array.from({ length: 12 }, (_, i) => part(box(0.15 + (i * 7 % 5) * 0.015, 0.003, 0.009), 0x4a3a28, [0.63, Y + 0.018, -0.15 + i * 0.027], [0, 0.12, 0], null, 0))]);
    const m = litMat({ color: 0xcfe8ee, spec: 0xffffff, shininess: 60 }); m.transparent = true; m.opacity = 0.14; m.depthWrite = false; m.name = 'museumglass'; const glass = new THREE.Mesh(box(1.84, 0.39, 0.79), m); glass.position.y = 0.975; const g = new THREE.Group(); g.add(mesh(p), spoon, rest, glass); g.userData.show = k => { spoon.visible = k !== 'none'; rest.visible = k === 'all'; }; return g;
  }
};

export { museumRoom, museumRamp, framed, flat, hangs, MAKE as MUSEUM_MAKE };
