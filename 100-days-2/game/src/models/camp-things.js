// What you build for a fishing camp, made from numbers: swag, fly screens, rain tank, cleaning table, smokehouse and your
// own jetty; the heaps the tide leaves; and what Nev bolts on to the tinny.
// Colours are on the corners, so no new shaders. A structure stands on y = 0 and looks away from you, along +z.
import * as THREE from 'three';
import { box, cyl, sph, cone, part, merge } from '../core/geometry.js';
import { MAT_VC, MAT_VC_DS } from '../gfx/core.js';

const mesh = (parts, mat = MAT_VC) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = m.receiveShadow = true; return m; };
const POST = 0x6b4f33, WOOD = [0x8f7855, 0x84704f, 0x9a815c, 0x8b7450], IRON = 0x70767a, NET = 0x3d4a45;
/** boards side by side along x (or up and down, if tall) */
const boards = (w, h, d, n, x, y, z, tall) => Array.from({ length: n }, (_, i) => part(tall ? box(w / n - 0.02, h, d) : box(w, h, d / n - 0.02), WOOD[(i * 3 + n) % 4], tall ? [x - w / 2 + (i + 0.5) * w / n, y, z] : [x, y, z - d / 2 + (i + 0.5) * d / n], null, null, 0.05));
/** fly screen: thin threads both ways */
function mesh2(w, h, x, y, z, turn = 0) {
  const out = [], c = Math.cos(turn), s = Math.sin(turn), at = u => [x + (u + w / 2) * c - w / 2, z - (u + w / 2) * s];   // (it turns on its left edge)
  for (let u = -w / 2; u <= w / 2 + 0.01; u += 0.13) { const [a, b] = at(u); out.push(part(box(0.011, h, 0.011), NET, [a, y, b], null, null, 0)); }
  const [mx, mz] = at(0); for (let v = -h / 2; v <= h / 2 + 0.01; v += 0.13) out.push(part(box(w, 0.011, 0.011), NET, [mx, y + v, mz], [0, turn, 0], null, 0));
  return out;
}
const skirt = (x, w) => part(box(w, 1.5, 0.16), 0x4a3421, [x, -0.75, 0]);   // down to the ground on a slope

/** one metre of jetty, i metres out: boards, and posts every second metre */
function deckBit(i) {
  const p = []; for (let k = 0; k < 3; k++) p.push(part(box(1.8, 0.07, 0.31), WOOD[(i * 3 + k) % 4], [0, -0.035, i + k * 0.333 - 0.83], [0, (k - 1) * 0.012, 0], null, 0.05));
  for (const s of [-0.7, 0.7]) p.push(part(box(0.12, 0.16, 1.0), POST, [s, -0.15, i - 0.5]));
  if (i % 2 === 0) for (const s of [-0.86, 0.86]) p.push(part(cyl(0.09, 0.11, 4.8, 8), 0x55452f, [s, -2.32, i - 0.5]));
  return p;
}
const end = n => [-0.86, 0.86].flatMap(s => [part(cyl(0.09, 0.11, 5.4, 8), 0x55452f, [s, -2.0, n - 0.15]), part(cyl(0.115, 0.115, 0.1, 8), 0xe9e2d0, [s, 0.42, n - 0.15])]);
const LONGEST = 17;

const MAKE = {
  swag: () => mesh([
    part(box(0.86, 0.10, 2.0), 0x5d6646, [0, 0.07, 0]), part(sph(0.5, 14, 8), 0x6f7a52, [0, 0.10, -0.12], null, [0.86, 0.34, 1.72], 0.04), part(box(0.62, 0.03, 1.1), 0x8a5a3c, [0, 0.265, -0.2], null, null, 0.04),
    part(sph(0.17, 10, 7), 0xe8e0cc, [0, 0.2, 0.74], null, [1.5, 0.45, 0.8], 0.03), ...[0, 1, 2].map(i => part(new THREE.TorusGeometry(0.44 - i * 0.03, 0.012, 5, 16, Math.PI), 0x2f3430, [0, 0.06, 0.95 - i * 0.28], [-0.12 + i * 0.1, 0, 0])),
    ...[-0.9, -0.2, 0.5].flatMap(z => [-0.44, 0.44].map(s => part(box(0.03, 0.08, 0.05), 0xb9a05c, [s, 0.12, z])))
  ]),
  screen: () => mesh([...mesh2(2.8, 2.0, 0, 1.92, 0), ...boards(3, 0.82, 0.14, 7, 0, 0.45, 0, 1), ...[-1.45, 0, 1.45].map(x => part(box(0.1, 3, 0.12), POST, [x, 1.5, 0])), ...[0.9, 1.92, 2.95].map(y => part(box(3.02, 0.09, 0.14), POST, [0, y, 0])), skirt(0, 3)]),
  sdoor: () => mesh([...boards(0.8, 3, 0.16, 2, -1.1, 1.5, 0, 1), ...boards(0.8, 3, 0.16, 2, 1.1, 1.5, 0, 1), ...boards(1.4, 0.72, 0.16, 3, 0, 2.63, 0, 1), part(box(3.04, 0.12, 0.22), POST, [0, 2.3, 0]), skirt(-1.1, 0.8), skirt(1.1, 0.8),
    ...mesh2(1.26, 2.1, -0.03, 1.18, 0, 0.95), ...[0.12, 1.15, 2.24].map(y => part(box(1.3, 0.07, 0.05), POST, [-0.03 + 0.65 * Math.cos(0.95) - 0.65, y, -0.65 * Math.sin(0.95)], [0, 0.95, 0])), part(box(0.06, 2.2, 0.06), POST, [-0.68, 1.18, 0]), part(box(0.06, 2.2, 0.06), POST, [-0.68 + 1.3 * Math.cos(0.95), 1.18, -1.3 * Math.sin(0.95)])]),
  tank: () => mesh([
    ...[-0.4, 0.4].flatMap(x => [-0.32, 0.32].map(z => part(box(0.1, 0.72, 0.1), POST, [x, 0.36, z]))), ...boards(1.05, 0.07, 0.9, 5, 0, 0.75, 0), part(cyl(0.36, 0.36, 1.0, 18), 0x3f6f8c, [0, 1.28, 0], null, null, 0.07), ...[0.8, 1.12, 1.46, 1.77].map(y => part(cyl(0.375, 0.375, 0.035, 18), 0x335b74, [0, y, 0])),
    part(cone(0.40, 0.24, 18), 0xa9b2b5, [0, 1.98, 0], [Math.PI, 0, 0]), part(sph(0.12, 8, 6), 0x9a5b34, [0.27, 1.05, -0.22], null, [0.8, 1.5, 0.35]), part(cyl(0.022, 0.022, 0.18, 7), 0xc9a44c, [0, 0.95, -0.42], [Math.PI / 2, 0, 0]), part(box(0.10, 0.022, 0.03), 0xc9a44c, [0, 0.985, -0.47]), part(cyl(0.02, 0.02, 0.07, 7), 0xc9a44c, [0, 0.91, -0.5]),
    part(cyl(0.12, 0.10, 0.2, 10), 0xb9c0c2, [0, 0.1, -0.52])]),
  table: () => mesh([
    ...[-0.68, 0.68].flatMap(x => [-0.27, 0.27].map(z => part(box(0.09, 0.84, 0.09), POST, [x, 0.42, z]))), ...boards(1.6, 0.07, 0.72, 4, 0, 0.87, 0), part(box(1.4, 0.05, 0.5), POST, [0, 0.3, 0]), part(box(0.62, 0.03, 0.36), 0xe6e2d6, [-0.3, 0.92, -0.04], null, null, 0.02),
    part(box(0.26, 0.006, 0.035), 0xd5dadd, [0.22, 0.915, -0.15], [0, 0.3, 0]), part(box(0.13, 0.02, 0.032), 0x2c2f33, [0.41, 0.92, -0.21], [0, 0.3, 0]),
    part(box(0.34, 0.012, 0.014), 0xf2ede0, [-0.3, 0.945, -0.03]), ...[0, 1, 2, 3, 4].map(i => part(box(0.01, 0.01, 0.13 - i * 0.018), 0xf2ede0, [-0.38 + i * 0.05, 0.945, -0.03])), part(cone(0.05, 0.09, 5), 0x9aa6a4, [-0.5, 0.95, -0.03], [0, 0, Math.PI / 2], [1, 1, 0.5]), part(cone(0.055, 0.07, 3), 0x9aa6a4, [-0.115, 0.945, -0.03], [0, 0, Math.PI / 2], [1, 1, 0.3]),
    part(cyl(0.17, 0.14, 0.3, 12), 0xd8c23a, [0.4, 0.48, 0.02]), part(cyl(0.16, 0.16, 0.02, 12), 0x5c4a3a, [0.4, 0.62, 0.02])]),
  baittank: () => {   // half a barrel of river water, with who is in it
    const m = mesh([part(cyl(0.62, 0.56, 0.62, 20), 0x3f7f9c, [0, 0.33, 0], null, null, 0.05), part(cyl(0.65, 0.65, 0.06, 20), 0x2f6178, [0, 0.62, 0]), part(cyl(0.57, 0.57, 0.02, 20), 0x3d8f98, [0, 0.645, 0]), part(cyl(0.02, 0.02, 0.9, 6), 0xd8d4c6, [0.6, 0.62, 0.2], [0, 0, 0.12]), part(box(0.5, 0.02, 0.05), WOOD[1], [0, 0.67, -0.42]), part(cyl(0.13, 0.1, 0.24, 12), 0xd23b30, [-0.78, 0.12, 0.3])]);
    m.userData.swim = [0, 1, 2, 3].map(i => { const a = i * 1.7, f = mesh([part(sph(0.05, 8, 6), 0x5c7d92, [0, 0, 0], null, [0.8, 0.5, 3.1]), part(cone(0.05, 0.09, 4), 0x4b6a7e, [0, 0, -0.18], [Math.PI / 2, 0, 0], [0.3, 1, 1])]); f.position.set(Math.cos(a) * 0.3, 0.655, Math.sin(a) * 0.3); f.rotation.y = -a; f.visible = false; m.add(f); return f; }); return m;
  },
  smokehouse: () => mesh([
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => part(sph(0.21, 7, 5), [0x8b8880, 0x7b786f, 0x99958b][i % 3], [Math.cos(i * 0.628) * 0.62, 0.12, Math.sin(i * 0.628) * 0.56], [i, i * 2, 0], [1.15, 0.85, 1], 0.1)), ...boards(1.1, 1.5, 0.07, 6, 0, 1.0, 0.47, 1), ...boards(1.1, 1.5, 0.07, 6, 0, 1.0, -0.47, 1),
    ...[-0.52, 0.52].flatMap(x => [0, 1, 2, 3].map(i => part(box(0.07, 1.5, 0.225), WOOD[(i + 1) % 4], [x, 1.0, -0.35 + i * 0.235]))), part(box(1.36, 0.05, 0.78), IRON, [0, 1.93, -0.32], [-0.38, 0, 0], null, 0.09), part(box(1.36, 0.05, 0.78), 0x7d6552, [0, 1.93, 0.32], [0.38, 0, 0], null, 0.09), part(box(0.95, 0.34, 0.06), WOOD[1], [0, 1.88, -0.44]),
    part(cyl(0.08, 0.08, 0.6, 9), 0x3f4346, [0.28, 2.2, 0.1]), part(cone(0.14, 0.12, 9), 0x3f4346, [0.28, 2.55, 0.1]), part(box(0.72, 1.24, 0.05), 0x74603f, [0, 0.98, -0.53]), ...[0.55, 1.4].map(y => part(box(0.72, 0.09, 0.03), 0x5d4c31, [0, y, -0.565])), part(box(0.04, 0.16, 0.05), 0x2b2d30, [0.28, 1.0, -0.58]), ...[0.55, 1.4].map(y => part(box(0.12, 0.04, 0.02), 0x2b2d30, [-0.34, y, -0.585]))]),
  /** d.len: how far out it goes, in metres. Without it (the ghost while you choose): bits that can be switched on */
  landing: d => {
    if (d && d.len) { const p = []; for (let i = 0; i <= d.len; i++) p.push(...deckBit(i)); return mesh([...p, ...end(d.len)]); }
    const g = new THREE.Group(); for (let i = 0; i <= LONGEST; i++) g.add(mesh(deckBit(i))); g.userData.bits = g.children.slice(); return g;
  }
};
/** the model of one of these, or null if it is something else (src/models/structures.js asks) */
function campModel(id, d) { if (!MAKE[id]) return null; const g = new THREE.Group(), m = MAKE[id](d); g.add(m); g.userData.main = m; if (m.userData.bits) g.userData.bits = m.userData.bits; return g; }

/* ---------- what the tide leaves. y(x, z): the ground there, from the middle of the heap ---------- */
function heap(kind, y, n) {
  const r = k => { const q = Math.sin(n * 91.7 + k * 47.3) * 43758.5; return q - Math.floor(q); }, p = [];
  if (kind === 'net') {
    const at = (i, j) => { const x = (i - 4) * 0.23 + Math.sin(i * 1.7 + j * 2.3 + n) * 0.08, z = (j - 4) * 0.23 + Math.cos(i * 2.1 - j * 1.1 + n) * 0.08, q = Math.hypot(x, z); return [x, y(x, z) + 0.02 + 0.3 * Math.max(0, 1 - q) * (0.6 + 0.4 * Math.sin(i * 1.3 + j)), z, q]; }, col = [0x2f8f78, 0x3b7f8e, 0x5b8a3f][n % 3];
    const cord = (a, b, th, c) => { const A = new THREE.Vector3(...a.slice(0, 3)), d = new THREE.Vector3(...b.slice(0, 3)).sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), m = A.addScaledVector(d, 0.5); p.push(part(cyl(th, th, d.length(), 4), c, [m.x, m.y, m.z], [e.x, e.y, e.z], null, 0.1)); };
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const a = at(i, j); if (a[3] > 1.02) continue; for (const [di, dj] of [[1, 0], [0, 1], [1, 1]]) { const b = at(i + di, j + dj); if (b[3] <= 1.02) cord(a, b, 0.012, col); } }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + n, x = Math.cos(a) * 0.85, z = Math.sin(a) * 0.85; p.push(part(sph(0.075, 8, 6), i % 2 ? 0xe2732c : 0xece4d0, [x, y(x, z) + 0.05, z], null, [1, 1, 1.35])); }
  } else if (kind === 'shells') {
    for (let i = 0; i < 22; i++) { const a = r(i) * 6.28, q = Math.sqrt(r(i + 30)) * 0.75, x = Math.cos(a) * q, z = Math.sin(a) * q, s = 0.045 + r(i + 60) * 0.05, c = [0xffffff, 0xffcfae, 0xfff0d0, 0xf2a888, 0xffffff][i % 5]; p.push(i % 3 ? part(sph(s, 7, 5), c, [x, y(x, z) + s * 0.35, z], [r(i + 9), a, 0.2], [1.2, 0.45, 1], 0.09) : part(cone(s * 0.75, s * 3, 7), c, [x, y(x, z) + s * 0.6, z], [Math.PI / 2 - 0.15, a, 0], null, 0.12)); }
    for (let i = 0; i < 3; i++) { const a = r(i + 80) * 6.28, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5; p.push(part(sph(0.1, 7, 4), i ? 0xf4f2ec : 0x4a4e52, [x, y(x, z) + 0.02, z], [0, a * 2, 0], [0.3, 0.08, 1.5], 0.04)); }
    for (let i = 0; i < 9; i++) { const a = r(i + 100) * 6.28, x = Math.cos(a) * 0.7, z = Math.sin(a) * 0.7; p.push(part(sph(0.12, 6, 4), 0x5a4a2c, [x, y(x, z), z], [0, a, 0], [1.3, 0.16, 0.6], 0.15)); }
  } else {
    p.push(part(cyl(0.27, 0.27, 0.78, 14), [0x3f6f8c, 0xb4482e, 0x4c7a4a][n % 3], [-0.25, y(-0.25, 0) + 0.17, 0], [Math.PI / 2, 0, 0.5 + n], null, 0.09), part(box(1.1, 0.05, 0.16), 0x9a8a70, [0.2, y(0.2, 0.4) + 0.05, 0.4], [0, 0.4, 0.05]), part(box(0.8, 0.05, 0.14), 0x857660, [0.35, y(0.35, -0.3) + 0.07, -0.3], [0, -0.9, -0.05]));
    for (let i = 0; i < 4; i++) p.push(part(new THREE.TorusGeometry(0.15 + i * 0.012, 0.009, 5, 18), 0x8a6a4c, [0.42, y(0.42, 0.05) + 0.05 + i * 0.016, 0.05], [Math.PI / 2 + 0.08 * (i % 2), 0, 0]));
    p.push(part(sph(0.11, 9, 7), 0xe2732c, [0.02, y(0, -0.55) + 0.08, -0.55], null, null, 0.05), part(cyl(0.035, 0.04, 0.2, 8), 0x4f8f6a, [0.62, y(0.6, 0.35) + 0.04, 0.32], [Math.PI / 2, 0, 1]), part(sph(0.2, 6, 4), 0x5a4a2c, [0.1, y(0.1, 0.1), 0.15], null, [2, 0.2, 1.4], 0.15));
  }
  return mesh(p, MAT_VC_DS);
}

/* ---------- on the tinny (the boat looks along -z) ---------- */
function fittings() {
  const g = new THREE.Group(), pole = (x, z) => part(cyl(0.018, 0.018, 1.75, 6), 0xc9ced1, [x, 1.25, z]);
  const shade = mesh([pole(-0.62, -0.2), pole(0.62, -0.2), pole(-0.62, 1.35), pole(0.62, 1.35), part(box(1.4, 0.035, 1.75), 0x2f6d8a, [0, 2.14, 0.57], null, null, 0.03), part(box(1.42, 0.05, 0.04), 0xe9e4d4, [0, 2.13, -0.3]), part(box(1.42, 0.05, 0.04), 0xe9e4d4, [0, 2.13, 1.44])]);
  const light = mesh([part(cyl(0.02, 0.02, 0.35, 6), 0xc9ced1, [0, 0.72, -1.45]), part(cyl(0.085, 0.06, 0.12, 12), 0x22262a, [0, 0.93, -1.48], [Math.PI / 2, 0, 0]), part(cyl(0.075, 0.075, 0.01, 12), 0xfff3cf, [0, 0.93, -1.545], [Math.PI / 2, 0, 0])]);
  const sounder = mesh([part(box(0.05, 0.16, 0.05), 0x22262a, [0.5, 0.46, 0.0]), part(box(0.24, 0.17, 0.05), 0x22262a, [0.5, 0.60, 0.0], [-0.25, 0, 0]), part(box(0.2, 0.13, 0.008), 0x4fc3d8, [0.5, 0.607, 0.028], [-0.25, 0, 0], null, 0)]);
  const bigtank = mesh([part(box(0.34, 0.26, 0.5), 0xb03a2a, [-0.4, 0.2, 0.62], null, null, 0.02), part(cyl(0.035, 0.035, 0.05, 8), 0x22262a, [-0.4, 0.35, 0.62])]);
  g.add(shade, light, sounder, bigtank); g.userData = { shade, light, sounder, bigtank }; return g;
}

export { campModel, heap, fittings, LONGEST };
