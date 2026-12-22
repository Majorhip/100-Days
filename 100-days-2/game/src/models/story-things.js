// What the stories need, made from numbers: the pelican, the turtle, a crab, the lost net, the fallen tree, Nev's old
// boat, the barge, the weigh-in table, the line bin and the tangles of old line.
// Every maker gives a THREE.Group (or a mesh) that stands on y = 0. Colours are on the corners, so no new shaders.
import * as THREE from 'three';
import { box, cyl, sph, cone, ico, part, merge } from '../core/geometry.js';
import { MAT_VC, MAT_VC_DS } from '../gfx/core.js';

const mesh = (parts, mat = MAT_VC) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = m.receiveShadow = true; return m; };
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
/** a thin round stick from a to b */
function stick(a, b, r, col, seg = 6, r2 = r) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q), m = A.add(B).multiplyScalar(0.5);
  return part(cyl(r2, r, d.length(), seg), col, [m.x, m.y, m.z], [e.x, e.y, e.z]);
}
/** flat pieces with their own colours: [a, b, c, d, colour] */
function sheet(quads) {
  const pos = [], col = [], c = new THREE.Color(); for (const [a, b, d, e, k] of quads) { c.set(k); const s = 0.94 + (pos.length * 0.37 % 1) * 0.12; for (const p of [a, b, d, a, d, e]) { pos.push(...p); col.push(c.r * s, c.g * s, c.b * s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

/* ---------- the Mayor: a pelican, looking along +z, his feet at y = 0 ---------- */
function pelican() {
  const W = 0xf4f1ea, K = 0x24262a, B = 0xe8a06a, g = new THREE.Group();
  const body = mesh([part(sph(0.21, 12, 9), W, [0, 0.30, 0.02], [0.35, 0, 0], [0.85, 0.85, 1.35], 0.02), part(cone(0.10, 0.22, 7), K, [0, 0.235, -0.31], [-1.35, 0, 0], [1.2, 1, 0.5])]);
  const legs = mesh([-1, 1].flatMap(s => [part(cyl(0.016, 0.018, 0.17, 6), B, [s * 0.07, 0.085, 0.03]), part(cone(0.055, 0.12, 3), B, [s * 0.07, 0.012, 0.075], [Math.PI / 2, 0, 0], [1, 1, 0.25])]));
  const folded = mesh([-1, 1].flatMap(s => [part(sph(0.17, 9, 7), W, [s * 0.125, 0.35, 0.0], [0.35, 0, 0], [0.4, 0.62, 1.35], 0.02), part(sph(0.15, 8, 6), K, [s * 0.13, 0.27, -0.12], [0.45, 0, 0], [0.34, 0.6, 1.35])]));
  const wing = s => { const w = group(mesh([part(box(0.46, 0.022, 0.26), W, [s * 0.23, 0, 0.01], null, null, 0.02), part(box(0.46, 0.02, 0.12), K, [s * 0.24, -0.004, -0.16], null, null, 0.03)])), tip = group(mesh([part(box(0.44, 0.018, 0.17), W, [s * 0.2, 0, 0.03], [0, s * 0.12, 0], null, 0.02), part(box(0.5, 0.016, 0.13), K, [s * 0.24, -0.003, -0.10], [0, s * 0.12, 0], null, 0.03)])); tip.position.x = s * 0.45; w.add(tip); w.position.set(s * 0.12, 0.40, 0.03); w.userData.tip = tip; return w; };
  const wings = [wing(-1), wing(1)], neck = new THREE.Group(), jaw = new THREE.Group(); neck.position.set(0, 0.40, 0.16);
  neck.add(mesh([part(cyl(0.045, 0.075, 0.34, 9), W, [0, 0.15, 0.05], [0.25, 0, 0], null, 0.02), part(sph(0.085, 10, 8), W, [0, 0.34, 0.11], null, [0.9, 0.95, 1.15], 0.02), part(cone(0.055, 0.50, 7), B, [0, 0.31, 0.38], [1.62, 0, 0], [1, 1, 0.4]), ...[-1, 1].flatMap(s => [part(sph(0.026, 7, 5), 0xf0d060, [s * 0.066, 0.365, 0.15]), part(sph(0.015, 6, 5), 0x120c0a, [s * 0.084, 0.367, 0.158])])]));
  jaw.position.set(0, 0.29, 0.16); jaw.add(mesh([part(sph(0.075, 9, 7), 0xf0b884, [0, -0.03, 0.14], [0.1, 0, 0], [0.5, 0.62, 2.1]), part(cone(0.03, 0.44, 5), B, [0, 0.0, 0.22], [1.6, 0, 0], [1, 1, 0.4])])); neck.add(jaw);
  const lunch = sandwich(); lunch.position.set(0, 0.28, 0.42); lunch.visible = false; neck.add(lunch); g.add(body, legs, folded, ...wings, neck);
  /** air: 0 standing, 1 flying; gulp: 0 to 1, the beak open and the head back; t: seconds */
  g.userData.pose = (air, gulp, t, look = 0) => {
    const on = air > 0.02; folded.visible = !on; wings.forEach((w, i) => { const s = i ? 1 : -1, f = Math.sin(t * 7.5); w.visible = on; w.rotation.z = s * (0.15 + f * 0.62) * air; w.userData.tip.rotation.z = s * (Math.sin(t * 7.5 - 0.9) * 0.55 - 0.1) * air; });
    legs.rotation.x = air * 1.25; legs.position.set(0, air * 0.12, -air * 0.10); body.rotation.x = -air * 0.25; body.position.set(0, air * 0.02, 0); neck.rotation.x = air * 0.35 - gulp * 0.95; neck.position.y = 0.40 - air * 0.06; neck.rotation.y = look * (1 - air); jaw.rotation.x = 0.04 + gulp * 0.42;
  };
  g.userData.lunch = lunch; g.userData.pose(0, 0, 0); return g;
}
function sandwich() { return mesh([part(box(0.15, 0.022, 0.13), 0xd9a35c, [0, 0.034, 0]), part(box(0.16, 0.012, 0.14), 0x6fae44, [0, 0.016, 0]), part(box(0.155, 0.014, 0.135), 0xe2504a, [0, 0.003, 0]), part(box(0.15, 0.022, 0.13), 0xd9a35c, [0, -0.016, 0])]); }

/* ---------- a green turtle, 90 cm, swimming along +z; y = 0 is the water ---------- */
function turtle() {
  const S = 0x6b5a36, D = 0x4f4226, K = 0x5f7350, P = 0xd9cfa0, g = new THREE.Group(), shell = [part(sph(0.40, 14, 9), S, [0, 0, 0], null, [0.92, 0.42, 1.12], 0.10), part(sph(0.385, 12, 7), P, [0, -0.045, 0], null, [0.90, 0.30, 1.08], 0.04)];
  for (const [x, z, r] of [[0, 0.24, 0.12], [0, 0, 0.13], [0, -0.24, 0.12], [-0.19, 0.12, 0.10], [0.19, 0.12, 0.10], [-0.19, -0.13, 0.10], [0.19, -0.13, 0.10]]) shell.push(part(cyl(r * 0.75, r, 0.02, 6), D, [x, 0.168 * Math.sqrt(Math.max(0.2, 1 - (x / 0.37) ** 2 - (z / 0.45) ** 2)) - 0.004, z], [z * -0.45, 0, x * -0.9], null, 0.12));
  const head = group(mesh([part(sph(0.10, 10, 8), K, [0, 0, 0.08], null, [0.85, 0.85, 1.25], 0.10), part(cone(0.05, 0.07, 6), 0x46543a, [0, -0.015, 0.205], [Math.PI / 2, 0, 0]), part(cyl(0.065, 0.085, 0.14, 8), 0x7c8a66, [0, -0.01, -0.03], [Math.PI / 2, 0, 0]), ...[-1, 1].map(s => part(sph(0.02, 6, 5), 0x100c0a, [s * 0.075, 0.03, 0.13]))])); head.position.set(0, 0.0, 0.46);
  const flip = (s, front) => { const w = group(mesh([part(sph(0.10, 9, 6), K, [s * (front ? 0.20 : 0.10), 0, front ? -0.05 : -0.04], [0, s * (front ? 0.45 : 0.9), 0], front ? [2.5, 0.22, 0.95] : [1.5, 0.22, 0.9], 0.14)])); w.position.set(s * (front ? 0.30 : 0.26), -0.03, front ? 0.24 : -0.36); return w; };
  const fins = [flip(-1, 1), flip(1, 1), flip(-1, 0), flip(1, 0)], line = mesh([0, 1, 2, 3].map(i => part(new THREE.TorusGeometry(0.075 + (i % 2) * 0.012, 0.007, 5, 14), 0x35e0c0, [0.10 + i * 0.022, 0, -0.02 - i * 0.012], [0.2 * i, 1.2, 0.1 * i], [1, 0.6, 1.25], 0)).concat([stick([0.16, 0, -0.05], [0.42, -0.08, -0.34], 0.005, 0x35e0c0, 4), stick([0.42, -0.08, -0.34], [0.30, -0.12, -0.62], 0.005, 0x35e0c0, 4)])); line.castShadow = false; fins[1].add(line);
  g.add(mesh(shell), head, ...fins); g.userData = { line, flipper: fins[1], step(t, lively) { const a = Math.sin(t * (lively ? 2.6 : 0.8)); fins[0].rotation.z = -a * (lively ? 0.5 : 0.16); fins[1].rotation.z = lively ? a * 0.5 : 0.12 + a * 0.03; fins[2].rotation.y = a * 0.15; fins[3].rotation.y = -a * 0.15; head.rotation.x = Math.sin(t * 0.7) * 0.12; } }; return g;
}
function crab(size = 1) {
  const C = 0xc8502c, D = 0xa83c20, p = [part(sph(0.09, 9, 6), C, [0, 0.07, 0], null, [1.35, 0.55, 1], 0.08)]; for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.push(stick([s * 0.09, 0.07, -0.05 + i * 0.045], [s * 0.18, 0.09, -0.08 + i * 0.07], 0.012, D, 5), stick([s * 0.18, 0.09, -0.08 + i * 0.07], [s * 0.22, 0, -0.10 + i * 0.08], 0.010, D, 5, 0.004)); p.push(stick([s * 0.09, 0.08, 0.07], [s * 0.15, 0.13, 0.13], 0.016, D, 5), part(sph(0.045, 7, 5), C, [s * 0.15, 0.17, 0.14], null, [0.7, 1.2, 0.8]), stick([s * 0.03, 0.10, 0.07], [s * 0.035, 0.15, 0.08], 0.006, D, 4), part(sph(0.014, 5, 4), 0x100c0a, [s * 0.035, 0.155, 0.08])); }
  const m = mesh(p); m.scale.setScalar(size); return m;
}

/* ---------- the lost net, in a heap on the mud, about 3 m across ---------- */
/** hump(x, z): how high it lies there. Three pieces come away as it is cut: userData.cuts */
function lostNet(hump) {
  const N = 13, step = 0.27, at = (i, j) => { const x = (i - N / 2) * step + Math.sin(i * 1.7 + j * 2.3) * 0.07, z = (j - N / 2) * step + Math.cos(i * 2.1 - j * 1.1) * 0.07; return [x, hump(x, z), z]; }, pieces = [[], [], [], [], []], bits = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const a = at(i, j), r = Math.hypot(a[0], a[2]); if (r > 1.72) continue; for (const [di, dj] of [[1, 0], [0, 1]]) { const b = at(i + di, j + dj); if (Math.hypot(b[0], b[2]) > 1.78) continue; const mid = r < 0.95, k = Math.floor((Math.atan2(a[2], a[0]) / Math.PI + 1) * 2.4999); (mid ? pieces[k] : bits).push(stick(a, b, 0.011, (i + j) % 5 ? 0x3f8f7c : 0x57a890, 4)); } }
  for (let i = 0; i < 7; i++) { const a = i * 0.95, x = Math.cos(a) * 1.55, z = Math.sin(a) * 1.55; bits.push(part(sph(0.085, 8, 6), i % 2 ? 0xe2732c : 0xe9e2d0, [x, hump(x, z) + 0.05, z], null, [1, 1, 1.4])); }
  const g = group(mesh(bits)), cuts = pieces.map(p => { const m = p.length ? mesh(p) : new THREE.Group(); g.add(m); return m; }); g.userData.cuts = cuts; return g;
}

/* ---------- the big fallen tree: its roots on the bank at z = +, its head out in deep water at z = - ---------- */
function bigLog() {
  const A = 0x6d5a45, B = 0x5b4a39, C = 0x7f6d57, p = [stick([0.4, 0.75, 9.5], [0.1, 0.35, 2], 0.62, A, 11, 0.55), stick([0.1, 0.35, 2.1], [-0.3, -0.55, -6.5], 0.55, B, 11, 0.42), stick([-0.3, -0.55, -6.4], [-1.1, -1.7, -11.5], 0.42, B, 9, 0.24)];
  p.push(part(cyl(0.60, 0.64, 0.25, 11), C, [0.42, 0.78, 9.6], [Math.PI / 2 - 0.05, 0, 0])); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; p.push(stick([0.42 + Math.cos(a) * 0.4, 0.8 + Math.sin(a) * 0.4, 9.6], [0.42 + Math.cos(a) * (1.2 + (i % 3) * 0.35), 0.8 + Math.sin(a) * (1.1 + (i % 2) * 0.5), 10.1 + (i % 3) * 0.25], 0.15, i % 2 ? A : B, 6, 0.04)); }
  for (const [z, x, y, l, a] of [[3.6, 1.7, 1.9, 0.17, 0], [0.4, -1.9, 1.5, 0.15, 0], [-2.2, 1.5, 1.6, 0.16, 0], [-4.8, -1.6, 0.9, 0.13, 0], [-6.8, 1.6, 0.5, 0.12, 0], [-9, -2.2, 0.2, 0.1, 0]]) { const y0 = z > 2 ? 0.4 : 0.35 + (z - 2) * 0.106; p.push(stick([0, y0, z], [x * 0.6, y0 + y * 0.7, z - 0.7], l, B, 7, l * 0.6), stick([x * 0.6, y0 + y * 0.7, z - 0.7], [x, y0 + y, z - 1.5], l * 0.6, C, 6, l * 0.25), stick([x * 0.5, y0 + y * 0.6, z - 0.6], [x * 0.3, y0 + y * 1.15, z - 0.2], l * 0.45, C, 5, l * 0.15)); }
  for (let i = 0; i < 26; i++) { const z = 1.5 - i * 0.28, a = i * 2.4; p.push(part(ico(0.05 + (i % 3) * 0.02, 0), 0xcfc8b4, [Math.cos(a) * 0.5 - 0.1, 0.30 + (z - 2) * 0.106 - Math.abs(Math.sin(a)) * 0.35, z])); }   // oysters
  return mesh(p);
}

/* ---------- Nev's old boat, 7.4 m, lying in the mud: bow along +z, a lean to one side ---------- */
function oldHull() {
  const L = 7.4, cuts = [[0, 0.95, 0.72, 1.18, 0.05], [0.15, 1.22, 0.95, 1.14, 0.0], [0.4, 1.32, 1.02, 1.14, 0.0], [0.65, 1.16, 0.80, 1.24, 0.03], [0.85, 0.66, 0.36, 1.46, 0.16], [1, 0.05, 0.03, 1.72, 0.45]], q = [], z = t => (t - 0.5) * L, PAINT = [0x9fb4ac, 0x92a79f, 0xa9bcb3], MUD = [0x5d5b45, 0x545440], WOOD = 0x7a6448;
  for (let i = 0; i < cuts.length - 1; i++) for (const s of [-1, 1]) {
    const [ta, wa, ba, ha, ka] = cuts[i], [tb, wb, bb, hb, kb] = cuts[i + 1], at = (w, b, h, k, t, u) => [s * (b + (w - b) * Math.pow(u, 0.6)), k + (h - k) * u, z(t)];
    for (let n = 0; n < 6; n++) { const u = n / 6, v = (n + 1) / 6, gone = s > 0 && (i === 1 && n === 4 || i === 2 && (n === 4 || n === 3)) || s < 0 && i === 3 && n === 4; if (gone) continue; q.push([at(wa, ba, ha, ka, ta, u), at(wb, bb, hb, kb, tb, u), at(wb, bb, hb, kb, tb, v), at(wa, ba, ha, ka, ta, v), n < 2 ? MUD[(i + n) % 2] : n === 5 ? 0xb8543c : PAINT[(i + n) % 3]]); }
    q.push([[0, ka, z(ta)], [0, kb, z(tb)], [s * bb, kb, z(tb)], [s * ba, ka, z(ta)], MUD[i % 2]]);
  }
  { const [, w, b, h, k] = cuts[0]; q.push([[-w, h, z(0)], [w, h, z(0)], [b, k, z(0)], [-b, k, z(0)], 0x8b9f97]); }
  const bits = [sheet(q)]; for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) bits.push(part(box(2.3 - Math.abs(i - 2.5) * 0.12, 0.06, 0.38), WOOD, [0, 0.92, -3.2 + i * 0.62], [0, (i % 3 - 1) * 0.05, (i % 2) * 0.03], null, 0.14));
  // what is left of the wheelhouse, and the wheel
  for (const [x, zz, h] of [[-0.85, -1.9, 1.35], [0.85, -1.9, 1.35], [-0.85, -0.3, 1.45], [0.85, -0.3, 0.7]]) bits.push(part(box(0.09, h, 0.09), 0xd8d2bf, [x, 0.95 + h / 2, zz], [0.02, 0, x * 0.03])); bits.push(part(box(1.95, 0.06, 1.3), 0xb8543c, [-0.1, 2.36, -1.35], [0.05, 0.03, 0.10], null, 0.08), part(box(1.7, 0.75, 0.06), 0xa9bcb3, [0, 1.3, -0.28], null, null, 0.05), part(box(0.5, 0.42, 0.05), 0x2c3a3c, [-0.45, 1.95, -0.28]));
  const wheel = [part(new THREE.TorusGeometry(0.27, 0.028, 6, 20), 0x6a4a2c, [0, 1.62, -0.52], [0.25, 0, 0])]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; wheel.push(stick([0, 1.62, -0.52], [Math.cos(a) * 0.36, 1.62 + Math.sin(a) * 0.35, -0.52 - Math.sin(a) * 0.09], 0.015, 0x7a5836, 5)); } bits.push(...wheel);
  // eight neat round holes along each side
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, t = 0.16 + (i >> 1) * 0.062, w = 1.17 + Math.sin(t * 3) * 0.055; bits.push(part(cyl(0.045, 0.045, 0.03, 12), 0x0c0a08, [s * (w + 0.035), 0.72, z(t)], [0, 0, Math.PI / 2 - s * 0.12], null, 0), part(new THREE.TorusGeometry(0.052, 0.011, 5, 12), 0xc9b48c, [s * (w + 0.05), 0.72, z(t)], [0, Math.PI / 2, 0], null, 0)); }
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, t = 0.06 + (i * 0.137 % 0.8); bits.push(part(ico(0.035 + (i % 4) * 0.014, 0), i % 5 ? 0xd2cbb8 : 0x74823f, [s * (1.16 + Math.sin(t * 3) * 0.07), 0.30 + (i * 0.31 % 0.42), z(t)])); }
  const m = mesh(bits, MAT_VC_DS), c = crab(0.9); c.position.set(0.05, 1.86, -0.50); const g = group(m, c); g.userData.crab = c; return g;
}

/* ---------- the barge: 13 m, its long side along x, a kayak at the end near the jetty ---------- */
function barge(kayak) {
  const D = 0x6b7378, R = 0x9c4632, p = [part(box(13, 1.5, 4.6), 0x38444c, [0, -0.15, 0], null, null, 0.04), part(box(13.1, 0.14, 4.7), D, [0, 0.62, 0], null, null, 0.05), part(box(1.9, 0.10, 4.0), 0x858d90, [6.9, 0.95, 0], [0, 0, 0.55], null, 0.05)];
  for (const s of [-1, 1]) { p.push(part(box(11.6, 0.10, 0.08), 0xe0b52e, [-0.6, 1.5, s * 2.2]), part(box(11.6, 0.06, 0.06), 0xe0b52e, [-0.6, 1.1, s * 2.2])); for (let i = 0; i < 7; i++) { p.push(part(box(0.08, 0.9, 0.08), 0xe0b52e, [-6.3 + i * 1.9, 1.08, s * 2.2])); } for (let i = 0; i < 5; i++) p.push(part(new THREE.TorusGeometry(0.30, 0.12, 7, 12), 0x1f2224, [-5 + i * 2.4, 0.25, s * 2.4])); }
  p.push(part(box(2.2, 2.2, 2.6), 0xe8e2d0, [-5.0, 1.75, 0], null, null, 0.03), part(box(2.5, 0.12, 3.0), R, [-5.0, 2.92, 0]), part(box(0.06, 0.8, 2.1), 0x24343c, [-3.88, 2.2, 0]), part(box(1.6, 0.7, 0.06), 0x24343c, [-5.0, 2.2, 1.32]), part(box(1.6, 0.7, 0.06), 0x24343c, [-5.0, 2.2, -1.32]), stick([-5.4, 2.95, 0.6], [-5.4, 4.6, 0.6], 0.04, 0xd8d8d0));
  p.push(part(box(2.4, 1.9, 2.0), 0x3f7f8c, [-1.9, 1.65, -0.7], null, null, 0.03), part(box(2.42, 0.08, 2.02), 0x2f6470, [-1.9, 2.62, -0.7])); for (let i = 0; i < 9; i++) p.push(part(box(0.05, 1.8, 0.05), 0x2f6470, [-3.0 + i * 0.275, 1.65, 0.32]));
  for (const [x, z, k, y] of [[0.6, -1.2, 1, 0], [1.5, -1.3, 0.9, 0], [1.0, -1.2, 0.8, 0.82], [0.5, 0.9, 0.7, 0]]) p.push(part(box(0.8 * k, 0.8 * k, 0.8 * k), 0x9c7a50, [x, 0.69 + y + 0.4 * k, z], [0, k * 2, 0]), part(box(0.84 * k, 0.07, 0.84 * k), 0x7c5f3c, [x, 0.69 + y + 0.75 * k, z], [0, k * 2, 0])); for (const z of [0.3, 1.1]) p.push(part(cyl(0.3, 0.3, 0.9, 12), 0xb03a2a, [2.6, 1.14, z - 1.9]));
  const g = group(mesh(p)); kayak.position.set(4.3, 1.02, 1.0); kayak.rotation.y = 1.45; g.add(kayak, mesh([part(box(0.9, 0.30, 0.10), 0x8a6b48, [4.0, 0.82, 1.1]), part(box(0.9, 0.30, 0.10), 0x8a6b48, [5.0, 0.82, 0.95])]));
  const tag = priceTag('$450', '(hardly dropped)'); tag.position.set(4.5, 1.95, 1.05); g.add(tag, mesh([stick([4.5, 1.0, 1.03], [4.5, 1.7, 1.03], 0.02, 0x8a7a5a)])); return g;
}
/** words on a card, seen from both sides: a big line and a small one */
function priceTag(big, small, w = 1.0, h = 0.5, col = '#fff6d8') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const t = new THREE.CanvasTexture(cv), draw = () => { const c = cv.getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#3b2d1c'; c.lineWidth = 12; c.strokeRect(8, 8, 496, 240); c.fillStyle = '#1c2a30'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 112px Impact, "Arial Black", sans-serif'; c.fillText(big, 256, 108, 470); c.font = 'italic 40px Georgia, serif'; c.fillText(small, 256, 206, 470); t.needsUpdate = true; };
  cv.addEventListener('contextrestored', draw); draw(); const g = new THREE.Group(), m = MAT_CARD(t); for (const s of [0, Math.PI]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.rotation.y = s; q.position.z = s ? -0.008 : 0.008; g.add(q); } return g;
}
const MAT_CARD = map => new THREE.MeshLambertMaterial({ map });

/** the weigh-in table: a mat, scales, a megaphone and the cup; people stand at +z */
function cupTable() {
  const g = group(mesh([part(box(2.0, 0.07, 0.8), 0xa07c50, [0, 0.82, 0]), ...[[-0.9, -0.32], [0.9, -0.32], [-0.9, 0.32], [0.9, 0.32]].map(([x, z]) => part(box(0.07, 1.3, 0.07), 0x7d6040, [x, 0.15, z])), part(box(1.1, 0.012, 0.4), 0xf2efe6, [-0.35, 0.862, 0.12], null, null, 0), ...Array.from({ length: 11 }, (_, i) => part(box(0.008, 0.014, i % 5 ? 0.12 : 0.4), 0x20262c, [-0.85 + i * 0.1, 0.864, 0.12 + (i % 5 ? 0.14 : 0)], null, null, 0)),
    part(cone(0.13, 0.34, 10), 0xe2e6e8, [0.42, 0.95, 0.12], [0, 0, 1.45]), part(cyl(0.035, 0.035, 0.1, 8), 0xc03a2a, [0.62, 0.95, 0.12], [0, 0, 1.45]), part(cyl(0.10, 0.10, 0.07, 10), 0x4a3422, [0.80, 0.89, -0.12]), part(cyl(0.10, 0.045, 0.17, 12), 0xf0c84a, [0.80, 1.06, -0.12]), part(cyl(0.02, 0.03, 0.06, 8), 0xf0c84a, [0.80, 0.95, -0.12]), ...[-1, 1].map(s => part(new THREE.TorusGeometry(0.045, 0.011, 5, 10), 0xf0c84a, [0.80 + s * 0.11, 1.07, -0.12]))]));
  let s = null; const say = (big, small) => { if (s) g.remove(s); s = priceTag(big, small, 1.9, 0.62, '#ffe9a0'); s.position.set(0, 0.42, 0.42); g.add(s); }; say('CREEK CUP', 'Day 16. Weigh in at 4 pm'); g.userData.say = say; return g;
}
function lineBin() { const g = group(mesh([part(cyl(0.30, 0.27, 0.85, 14), 0x2f8f6a, [0, 0.43, 0]), part(cyl(0.32, 0.32, 0.07, 14), 0x24704f, [0, 0.88, 0]), part(cyl(0.12, 0.12, 0.02, 12), 0x0e1412, [0, 0.925, 0]), part(box(0.09, 1.36, 0.09), 0x6a5840, [0, 0.68, -0.34])])); const t = priceTag('OLD LINE', 'here, please. Not in a turtle', 0.95, 0.48); t.position.set(0, 1.58, -0.34); g.add(t); return g; }
/** a bundle of old line, 40 cm. mine: in the colour of your own */
function tangle(i, mine) { const c = mine ? 0xf08a2c : [0x7fd0c0, 0xb8c4c8, 0x8fb0e0][i % 3], p = []; for (let k = 0; k < 6; k++) p.push(part(new THREE.TorusGeometry(0.13 + (k * 7 + i * 3) % 5 * 0.018, 0.008, 4, 16), c, [Math.sin(k * 2 + i) * 0.05, 0.07 + k * 0.012, Math.cos(k * 3 + i) * 0.05], [1.3 + Math.sin(k + i) * 0.5, k * 0.8, 0], null, 0.05)); p.push(stick([0.1, 0.03, 0.05], [0.32, 0.03, 0.2], 0.007, c, 4), part(sph(0.045, 7, 5), 0xe2503c, [0.33, 0.045, 0.21])); return mesh(p); }

export { pelican, sandwich, turtle, crab, lostNet, bigLog, oldHull, barge, priceTag, cupTable, lineBin, tangle };
