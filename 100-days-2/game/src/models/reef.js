// The reef, made from numbers: eight pieces of coral and friends, the speargun and the mask.
// The corals are single geometries of at most 900 faces, so that hundreds can be drawn at once (InstancedMesh). Each stands on
// y = 0 with a little below it, about 1 m across at scale 1. Colours are on the corners, so no new shaders.
import * as THREE from 'three';
import { box, cyl, cone, sph, part, merge } from '../core/geometry.js';
import { MAT_VC, MAT_VC_DS } from '../gfx/core.js';
import { V, sin, cos, TAU, dice, mix, skin, facing, up, down, spike, branch } from './shapes.js';

/* ---------- the corals ---------- */
/** a round boulder covered in winding ridges */
function brain() {
  const wind = (x, y, z) => sin(x * 9 + 1.9 * sin(z * 5) + 1.2 * cos(y * 6)) * cos(z * 8 + 1.7 * sin(x * 5 + y * 3));
  const dir = (u, v) => { const a = -u * TAU, b = v * Math.PI * 0.60; return [cos(a) * sin(b), cos(b), sin(a) * sin(b)]; };
  return merge([facing(skin(34, 13, (u, v) => { const [x, y, z] = dir(u % 1, v), r = 0.5 * (1 + 0.05 * wind(x, y, z) + 0.05 * sin(x * 3 + 1) * cos(z * 2.4)); return [x * r * 1.05, y * r * 0.82 + 0.06, z * r]; }, (u, v) => { const [x, y, z] = dir(u % 1, v), k = wind(x, y, z); return mix(0x5b6b2c, 0xe8d27a, 0.5 + k * 0.9 - v * 0.12); }), (x, y, z) => [x, y, z])]);
}
/** a thicket of antlers with pale tips */
function staghorn() {
  const r = dice(77), out = []; const grow = (p, d, len, thick, depth) => {
    const e = p.clone().addScaledVector(d, len), m = p.clone().addScaledVector(d, len * 0.5).add(V((r() - 0.5) * 0.04, 0.01, (r() - 0.5) * 0.04)); out.push(branch([[...p.toArray(), thick], [...m.toArray(), thick * 0.88], [...e.toArray(), thick * 0.62]], 4, depth ? 0x7f6bb0 : 0x5b5078, depth === 2 ? 0xf4ecff : 0xa691d6, depth === 2 ? 1 : 0)); if (depth === 2) return;
    const n = depth ? 2 : 3, turn = r() * TAU; for (let i = 0; i < n; i++) { const a = turn + i / n * TAU + r() * 0.5, tilt = 0.45 + r() * 0.35, s = V().crossVectors(d, V(0.3, 0.1, 1)).normalize(), t = V().crossVectors(s, d), q = d.clone().multiplyScalar(cos(tilt)).addScaledVector(s, cos(a) * sin(tilt)).addScaledVector(t, sin(a) * sin(tilt)); q.y = Math.max(q.y, 0.12); grow(i ? m.clone().lerp(e, 0.4 + i * 0.25) : e.clone(), q.normalize(), len * (0.72 + r() * 0.2), thick * 0.72, depth + 1); }
  }; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; grow(V(cos(a) * 0.09, -0.05, sin(a) * 0.09), V(cos(a) * 0.62, 0.8, sin(a) * 0.62).normalize(), 0.27, 0.040, 0); } return merge(out);
}
/** one thin wavy shelf: top and underside. e is how far round it goes */
function shelf(R, y, dip, wave, seed, top, rim, under, [cx, cz] = [0, 0], from = 0, round = TAU, nu = 22) {
  const edge = a => R * (1 + 0.10 * sin(a * 3 + seed) + 0.06 * sin(a * 7 + seed * 2)), h = (a, v) => y + dip * v * v + wave * sin(a * 5 + seed * 3) * v * v, at = low => (u, v) => { const a = -(from + u * round), r = edge(a) * (low ? 1 - v : v); return [cx + cos(a) * r, h(a, low ? 1 - v : v) - (low ? 0.028 * (v) + 0.004 : 0), cz + sin(a) * r]; };
  return [facing(skin(nu, 4, at(false), (u, v) => mix(top, rim, v > 0.9 ? 1 : v * 0.35 + 0.12 * sin(u * 90 + v * 20))), up), facing(skin(nu, 2, at(true), () => mix(under, 0x2a2418, 0.15)), down)];
}
/** shelves one above the other, like a pile of plates */
function plate() {
  const out = [branch([[0, -0.08, 0, 0.17], [0.02, 0.18, 0, 0.10], [0.0, 0.44, 0.02, 0.05]], 7, 0x4b4030, 0x6d5a3a)]; [[0.50, 0.10, 0], [0.42, 0.23, 1.9], [0.32, 0.35, 3.7], [0.20, 0.45, 5.2]].forEach(([R, y, s], i) => out.push(...shelf(R, y, 0.055, 0.022, s, 0x4f8f72, 0xcfe9bb, 0x37523f, [cos(s) * 0.10, sin(s) * 0.10], 0, TAU, 20 - i))); return merge(out);
}
/** a wide flat table on one leg, its top a lawn of little fingers */
function table() {
  const r = dice(31), out = [branch([[0, -0.08, 0, 0.13], [0.01, 0.14, 0, 0.075], [0, 0.295, 0, 0.16]], 7, 0x54452f, 0x7c6540, 0), ...shelf(0.62, 0.30, 0.03, 0.012, 1.3, 0xa3824c, 0xf0dcae, 0x5a4a30, [0, 0], 0, TAU, 24)];
  for (let i = 0; i < 130; i++) { const a = i * 2.39996, d = 0.565 * Math.sqrt((i + 0.5) / 130), h = 0.045 + r() * 0.035; out.push(spike(cos(a) * d, 0.302 + 0.03 * (d / 0.62) ** 2, sin(a) * d, 0.020, h, 4, 0xb58d4e, i % 3 ? 0xf3dba4 : 0xfff0c8, (r() - 0.5) * 0.02, (r() - 0.5) * 0.02)); } return merge(out);
}
/** a flat fan of fine branches, standing across the current: it faces z */
function seaFan() {
  const r = dice(12), out = [], bar = (a, b, w, w2, col, col2) => out.push(branch([[a[0], a[1], a[2], w], [b[0], b[1], b[2], w2]], 3, col, col2, 0));
const queue = [];
  const grow = (p, a, len, w, n) => { const q = [p[0] + sin(a) * len, p[1] + cos(a) * len, p[2] + (r() - 0.5) * 0.02]; bar(p, q, w, w * 0.72, n < 2 ? 0x8c2442 : 0xc23a56, n > 3 ? 0xf79a88 : 0xd64a62); if (n > 4) return; const s = 0.17 + r() * 0.13; queue.push([q, a * 0.94 - s, len * 0.88, w * 0.74, n + 1], [q, a * 0.94 + s, len * 0.88, w * 0.74, n + 1]); };
  bar([0, -0.06, 0], [0, 0.12, 0], 0.030, 0.024, 0x5c1830, 0x7c1f3a); for (const a of [-0.62, 0, 0.62]) queue.push([[0, 0.12, 0], a, 0.165, 0.019, 1]); for (let left = 93; left > 0 && queue.length; left--) grow(...queue.shift());
  // the fine net between the branches: bars that curve round the fan
  for (let k = 0; k < 5; k++) { const R = 0.25 + k * 0.095, n = 5 + k, w = 0.62 + k * 0.05; for (let i = 0; i < n; i++) { const a = (i / n * 2 - 1) * w, b = ((i + 0.82) / n * 2 - 1) * w; bar([sin(a) * R, 0.12 + cos(a) * R, 0.004], [sin(b) * R, 0.12 + cos(b) * R, -0.004], 0.0065, 0.0065, 0xd4566a, 0xe67a7a); } } return merge(out);
}
/** a toadstool leather coral: a thick stalk and a folded cap with its little arms out */
function soft() {
  const r = dice(5), rim = a => 0.40 * (1 + 0.13 * sin(a * 6 + 1) + 0.05 * sin(a * 11)), h = (a, v) => 0.40 + 0.05 * v - 0.13 * v ** 6 + 0.055 * sin(a * 6) * v * v, out = [branch([[0, -0.08, 0, 0.17], [0.01, 0.12, 0.01, 0.125], [0, 0.30, 0, 0.17], [0, 0.37, 0, 0.27]], 9, 0xb79a86, 0xd6b8a0, 0)];
  out.push(facing(skin(30, 4, (u, v) => { const a = -u * TAU; return [cos(a) * rim(a) * v, h(a, v), sin(a) * rim(a) * v]; }, (u, v) => mix(0xd9a870, 0xf8e2b8, v)), up), facing(skin(30, 1, (u, v) => { const a = -u * TAU, k = 1 - v * 0.35; return [cos(a) * rim(a) * k, h(a, 1) + 0.0 - v * 0.0 + (k - 1) * 0.10, sin(a) * rim(a) * k]; }, () => mix(0xb5906f, 0xb5906f, 0)), down));
  for (let i = 0; i < 96; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 96) * 0.93, e = -a, R = rim(e) * d; out.push(spike(cos(e) * R, h(e, d) - 0.004, sin(e) * R, 0.012, 0.05 + r() * 0.03, 3, 0xe9c893, 0xfffbe8, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05)); } return merge(out);
}
/** a giant clam, open upwards: two fluted shells and a bright blue mantle. It is 1 m long, along x */
function clam() {
  const out = [], fold = x => Math.abs(sin((x + 0.5) * Math.PI * 5)), top = x => 0.36 * Math.sqrt(Math.max(0, 1 - (x * 1.94) ** 2)) + 0.11 * fold(x) * (1 - (x * 2) ** 4), wide = x => 0.25 * Math.sqrt(Math.max(0.02, 1 - (x * 1.9) ** 2));
  for (const s of [-1, 1]) {
    out.push(facing(skin(22, 5, (u, v) => { const x = (u - 0.5) * s, b = sin(v * Math.PI * 0.5), y = -0.06 + v * (top(x) + 0.08); return [x * (0.86 + 0.14 * v), y, s * (0.03 + wide(x) * b * (1 + 0.16 * fold(x) * v))]; }, (u, v) => mix(0x8e8468, 0xe9e2cc, v * 0.9 + 0.2 * sin(v * 26))), (x, y, z) => [x, 0, z])); // the shell, with its growth rings
    out.push(facing(skin(22, 3, (u, v) => { const x = (u - 0.5) * s, b = 1 - v, y = -0.06 + 0.93 * (top(x) + 0.08) - v * v * 0.10 + 0.02 * sin(v * Math.PI); return [x * 0.97, y, s * (0.012 + (0.012 + wide(x) * (1 + 0.14 * fold(x))) * b)]; }, (u, v) => mix(sin(u * 22 * 2.2) * cos(v * 6) > 0.2 ? 0x58f0e0 : 0x2468dc, 0x142a6c, v * v * 0.9)), up));   // the soft lip
  } return merge(out);
}
/** a small orange fish with white bands, looking along the way it is turned (a) */
function clownfish(x, y, z, a, k = 1) {
  const at = (px, py, pz) => [x + (px * cos(a) + pz * sin(a)) * k, y + py * k, z + (-px * sin(a) + pz * cos(a)) * k], O = 0xf0701c, tall = v => Math.sqrt(Math.max(0, sin(Math.PI * v ** 0.8))) * 0.032 + 0.004, out = [];
  out.push(facing(skin(5, 7, (u, v) => { const b = -u * TAU, h = v === 0 || v === 1 ? 0.0001 + (v === 1 ? 0.008 : 0) : tall(v); return at(cos(b) * h * 0.48, sin(b) * h, 0.055 - v * 0.11); }, (u, v) => { const w = [0.27, 0.56, 0.9].some(q => Math.abs(v - q) < 0.08); return mix(w ? 0xffffff : O, 0x1a1210, v === 1 ? 0.7 : 0); }), (px, py, pz) => { const dx = px - x, dz = pz - z, t = dx * sin(a) + dz * cos(a); return [dx - sin(a) * t, py - y, dz - cos(a) * t]; }));
  const fin = (p, q, r) => skin(1, 1, (u, v) => at(...(v ? r : u ? q : p)), (u, v) => mix(O, 0x20140c, v ? 0.75 : 0)); out.push(fin([0, 0.004, -0.052], [0, -0.004, -0.052], [0, 0.028, -0.085]), fin([0, 0.004, -0.052], [0, -0.004, -0.052], [0, -0.028, -0.085]), fin([0, 0.028, 0.025], [0, 0.024, -0.035], [0, 0.050, -0.012]), fin([0, -0.026, 0.0], [0, -0.022, -0.035], [0, -0.046, -0.026]));
  const [ex, ey, ez] = at(0, 0.008, 0.038); for (const s of [-1, 1]) out.push(part(new THREE.OctahedronGeometry(0.007 * k), 0x0c0808, [ex + s * cos(a) * 0.013 * k, ey, ez - s * sin(a) * 0.013 * k], null, null, 0)); return out;
}
/** a cleaner fish: thin, pale blue, with one black stripe that gets wider to the tail */
function cleanerfish() {
  const tall = v => Math.sqrt(Math.max(0, sin(Math.PI * v ** 0.8))) * 0.016 + 0.004, out = [facing(skin(6, 8, (u, v) => { const b = -u * TAU, h = v === 0 || v === 1 ? 0.0001 + (v === 1 ? 0.006 : 0) : tall(v); return [cos(b) * h * 0.6, sin(b) * h, 0.055 - v * 0.11]; }, (u, v) => mix(0xbfe4f6, 0x10151c, Math.abs(sin(u * TAU)) < 0.35 + v * 0.45 ? 0.95 : 0)), (px, py) => [px, py, 0])];
  const fin = (p, q, r) => skin(1, 1, (u, v) => v ? r : u ? q : p, () => mix(0x5fb6e8, 0x10151c, 0.2)); out.push(fin([0, 0.004, -0.052], [0, -0.004, -0.052], [0, 0.015, -0.078]), fin([0, 0.004, -0.052], [0, -0.004, -0.052], [0, -0.015, -0.078])); return merge(out);
}
/** an anemone, its arms swept a little one way. The clownfish that live in it swim by themselves (src/world/habits.js) */
function anemone() {
  const r = dice(9), out = [branch([[0, -0.06, 0, 0.24], [0, 0.06, 0, 0.20], [0, 0.13, 0, 0.25]], 8, 0x7c3f5c, 0xa65a78)]; for (let i = 0; i < 38; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 38), l = 0.20 + r() * 0.08, lean = d * 1.05, ox = cos(a) * lean + 0.22, oz = sin(a) * lean, x = cos(a) * d * 0.22, z = sin(a) * d * 0.22; out.push(branch([[x, 0.12, z, 0.026], [x + ox * l * 0.5, 0.12 + l * 0.62, z + oz * l * 0.5, 0.021], [x + ox * l * 1.05, 0.12 + l * (0.98 - d * 0.32), z + oz * l * 1.05, 0.020]], 3, 0xa8925c, i % 7 ? 0xf2e8b0 : 0xe6b0ec)); }
  return merge(out);
}
/** thin things look nearly black on the side away from the sun. Under water the light comes from above: lean the shading that way by k */
function lit(g, k) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const x = n.getX(i) * (1 - k), y = n.getY(i) * (1 - k) + k, z = n.getZ(i) * (1 - k), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } return g; }
/** every piece, by name. Draw them with MAT_VC_DS (thin shelves and fins are seen from both sides) */
let geos = null; const reefGeos = () => geos = geos || { brain: lit(brain(), 0.15), staghorn: lit(staghorn(), 0.4), plate: lit(plate(), 0.1), table: lit(table(), 0.62), seaFan: lit(seaFan(), 0.5), soft: lit(soft(), 0.5), clam: lit(clam(), 0.2), anemone: lit(anemone(), 0.6) };

/** the tiny ones: { nemo, cleaner, shape: a fish seen from above, dark and flat, 1 m long } */
let tiny = null; const tinyGeos = () => tiny = tiny || { nemo: lit(merge(clownfish(0, 0, 0, 0)), 0.5), cleaner: lit(cleanerfish(), 0.5), shape: merge([facing(skin(1, 12, (u, v) => { const w = v > 0.86 ? 0.025 + (v - 0.86) * 0.9 : 0.004 + 0.095 * Math.sqrt(sin(Math.PI * Math.min(1, v * 1.08) ** 0.75)); return [(u * 2 - 1) * w, 0.03 * sin(v * Math.PI), 0.5 - v]; }, () => mix(0x16222a, 0x16222a, 0)), up)]) };

/* ---------- what you dive with ---------- */
const mesh = (parts, mat = MAT_VC) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = true; return m; }, X90 = [Math.PI / 2, 0, 0];
/** a speargun pointing along -z, your hand round its grip at the middle. userData.load(k): 0 just shot, 1 ready. userData.spear is the
    spear (hide it once it has been shot), userData.muzzle where it leaves, userData.band where a hand pulls the rubber */
function speargun() {
  const K = 0x23272b, S = 0xc9d0d4, g = new THREE.Group(), y = 0.062; g.add(mesh([part(cyl(0.0165, 0.0185, 0.125, 8), K, [0, -0.012, 0.0], [0.12, 0, 0], null, 0.03), part(box(0.030, 0.034, 0.17), K, [0, y - 0.006, 0.0]), part(box(0.011, 0.007, 0.055), 0xe0762a, [0, -0.052, -0.040]), part(box(0.011, 0.075, 0.007), 0xe0762a, [0, -0.018, -0.066]), part(box(0.007, 0.032, 0.008), S, [0, 0.018, -0.040], [0.3, 0, 0]),
    part(cyl(0.0145, 0.0145, 0.80, 8), 0x3a4a52, [0, y, -0.47], X90, null, 0.03), part(box(0.046, 0.038, 0.06), K, [0, y, -0.88]), part(cyl(0.015, 0.018, 0.13, 8), K, [0, y - 0.004, 0.13], X90), part(cyl(0.021, 0.021, 0.02, 8), 0xe0762a, [0, y - 0.004, 0.20], X90), part(box(0.018, 0.012, 0.05), 0xe0762a, [0, y + 0.012, -0.02])]));
  const spear = mesh([part(cyl(0.0042, 0.0042, 1.16, 6), S, [0, 0, -0.44], X90, null, 0), part(cone(0.0075, 0.035, 6), 0xe9eef0, [0, 0, -1.035], [-Math.PI / 2, 0, 0], null, 0), part(box(0.003, 0.016, 0.055), S, [0, 0.006, -0.965], [0.22, 0, 0], null, 0)]); spear.position.y = y + 0.0205; g.add(spear);
  // the rubber: two bands from the front, which stretch back to the notch
  const bands = [-1, 1].map(s => { const b = mesh([part(cyl(0.0068, 0.0068, 1, 6), 0xd8472b, [0, 0, 0.5], X90, null, 0.02)]); b.position.set(s * 0.021, y + 0.012, -0.87); g.add(b); return b; }), clip = mesh([part(cyl(0.003, 0.003, 0.044, 5), S, [0, 0, 0], [0, 0, Math.PI / 2], null, 0)]); g.add(clip);
  const band = V(), load = k => { const z = -0.55 + k * 0.42; bands.forEach((b, i) => { const s = i ? 1 : -1, dx = -s * 0.012, dy = 0.010, dz = z + 0.87, l = Math.hypot(dx, dy, dz); b.scale.set(1.25 - k * 0.35, 1.25 - k * 0.35, l); b.rotation.set(-Math.asin(dy / l), Math.atan2(dx, dz), 0, 'YXZ'); }); clip.position.set(0, y + 0.023, z); band.copy(clip.position); };
  load(1); Object.assign(g.userData, { spear, band, load, muzzle: V(0, y + 0.0205, -0.93) }); return g;
}
/** a diving mask lying glass up, 17 cm across, with its strap and snorkel */
function mask() {
  const B = 0x1d5f8f, K = 0x1b2024, out = []; for (const s of [-1, 1]) out.push(part(new THREE.TorusGeometry(0.036, 0.007, 6, 14), B, [s * 0.041, 0.055, 0], X90, [1.05, 0.9, 1.4], 0.03), part(cyl(0.036, 0.036, 0.004, 14), 0x9fd8e6, [s * 0.041, 0.053, 0], null, [1.05, 1, 0.9], 0));
  out.push(part(cyl(0.040, 0.047, 0.045, 14), K, [0, 0.026, 0], null, [1.85, 1, 0.92], 0.03), part(cone(0.022, 0.055, 5), K, [0, 0.040, 0.038], [0.5, 0, 0]), part(new THREE.TorusGeometry(0.085, 0.006, 5, 18, Math.PI), 0x2c3338, [0, 0.016, -0.012], [-Math.PI / 2, 0, 0], [1, 1.05, 2.0]));
  out.push(branch([[0.085, 0.030, 0.075, 0.012], [0.118, 0.022, 0.06, 0.012], [0.125, 0.020, 0.0, 0.0115], [0.118, 0.020, -0.17, 0.0115], [0.100, 0.020, -0.25, 0.0115]], 7, 0xe0762a, 0xf0a030)); return mesh(out, MAT_VC_DS);
}

export { reefGeos, tinyGeos, speargun, mask };
