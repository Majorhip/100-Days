// Shapes for models made from numbers: curved skins, tapering branches, and hulls. Used by reef.js, big-boats.js, wreck.js and old-boat.js.
// Every one gives a geometry with its colours on the corners, like part() in src/core/geometry.js.
import * as THREE from 'three';
import { part, cyl } from '../core/geometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
/** the same numbers every time, so every player sees the same coral */
const dice = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** colours given as [r, g, b] or 0xrrggbb, mixed */
const _a = new THREE.Color(), _b = new THREE.Color(), mix = (a, b, k) => { _a.set(a).lerp(_b.set(b), Math.min(1, Math.max(0, k))); return [_a.r, _a.g, _a.b]; };
/** a skin over a grid: at(u, v) gives [x, y, z], paint(u, v) a colour. u goes round (give the same places at 0 and 1 to join it up). smooth: round shading */
function skin(nu, nv, at, paint, smooth = false) {
  const pos = [], col = [], nor = [], P = [], C = [], N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(at(i / nu, j / nv)); C.push(paint(i / nu, j / nv)); }
  const W = nu + 1; if (smooth) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = (a, b) => P[Math.min(nv, Math.max(0, b)) * W + Math.min(nu, Math.max(0, a))], a = q(i - 1, j), b = q(i + 1, j), c = q(i, j - 1), d = q(i, j + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; N.push(n.map(x => x / l)); }
  const put = k => { pos.push(...P[k]); col.push(...C[k]); if (smooth) nor.push(...N[k]); }, same = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2]) < 1e-5;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (!same(a, b)) { put(a); put(b); put(c); } if (!same(c, d)) { put(b); put(d); put(c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (smooth) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
/** turns a skin over if it faces the wrong way: out(x, y, z) is roughly where its outside is */
function facing(g, out) {
  const p = g.attributes.position.array, c = g.attributes.color.array; let sum = 0; for (let i = 0; i < p.length; i += 9) { const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], o = out(p[i], p[i + 1], p[i + 2]); sum += (ay * bz - az * by) * o[0] + (az * bx - ax * bz) * o[1] + (ax * by - ay * bx) * o[2]; }
  const n = g.attributes.normal && g.attributes.normal.array; if (sum < 0) { for (const a of n ? [p, c, n] : [p, c]) for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } if (n) for (let i = 0; i < n.length; i++) n[i] = -n[i]; } return g;
}
const up = () => [0, 1, 0], down = () => [0, -1, 0];
/** a little spike standing on (x, y, z), leaning by (dx, dz) */
const spike = (x, y, z, r, h, seg, col, tip, dx = 0, dz = 0) => facing(skin(seg, 1, (u, v) => { const a = u * TAU; return v ? [x + dx, y + h, z + dz] : [x + cos(a) * r, y, z + sin(a) * r]; }, (u, v) => mix(v ? tip : col, 0, 0)), (px, py, pz) => [px - x - dx / 3, 0.1, pz - z - dz / 3]);
/** a tapering branch through the points, open at the bottom: [x, y, z, thickness] each. from and to are its colours */
function branch(points, seg, from, to, cap = 1) {
  const n = points.length - 1, side = [], up = [], d = V(); for (let i = 0; i <= n; i++) { const a = points[Math.max(0, i - 1)], b = points[Math.min(n, i + 1)]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); const s = V().crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP).normalize(); side.push(s); up.push(V().crossVectors(s, d)); }
  const end = points[n], T = n + cap, g = skin(seg, T, (u, v) => { const k = Math.min(n, Math.round(v * T)), p = points[k], r = Math.round(v * T) > n ? 0 : p[3], a = -u * TAU, S = side[k], U = up[k], tip = r === 0 ? end[3] * 0.7 : 0; if (tip) { d.set(end[0] - points[n - 1][0], end[1] - points[n - 1][1], end[2] - points[n - 1][2]).normalize(); return [p[0] + d.x * tip, p[1] + d.y * tip, p[2] + d.z * tip]; } return [p[0] + (S.x * cos(a) + U.x * sin(a)) * r, p[1] + (S.y * cos(a) + U.y * sin(a)) * r, p[2] + (S.z * cos(a) + U.z * sin(a)) * r]; }, (u, v) => mix(from, to, v ** 1.6));
  return g;
}
/** joins pieces like merge(), but keeps round things round (merge() gives every face its own flat shade) */
function fuse(parts) {
  let n = 0; for (const p of parts) { if (!p.attributes.normal) p.computeVertexNormals(); n += p.attributes.position.count; }
  const g = new THREE.BufferGeometry(); for (const name of ['position', 'color', 'normal']) { const a = new Float32Array(n * 3); let o = 0; for (const p of parts) { a.set(p.attributes[name].array, o); o += p.attributes[name].array.length; } if (name === 'normal') for (let i = 0; i < a.length; i += 3) if (a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2] < 0.01) a[i + 1] = 1;   /* (a point with no direction shines like the sun) */ g.setAttribute(name, new THREE.BufferAttribute(a, 3)); } for (const p of parts) p.dispose(); return g;
}
/** a round bar from a to b, r thick at a and r2 at b */
function bar(a, b, r, col, seg = 7, r2 = r) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q), m = A.add(B).multiplyScalar(0.5); return part(cyl(r2, r, d.length(), seg), col, [m.x, m.y, m.z], [e.x, e.y, e.z], null, 0.02);
}
/** a bent tube through the points */
const tube = (points, r, col, seg = 7) => branch(points.map(p => [...p, r]), seg, col, col, 0);
/** a rounded block, thick from ring to ring going up: [y, half as wide, front z, back z]. n: how square it is (2 is round) */
function loft(rings, paint, n = 4, seg = 16) {
  const at = (u, v) => { const R = v * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(R)), k = R - i, a = rings[i], b = rings[i + 1], m = j => a[j] + (b[j] - a[j]) * k, t = u * TAU, c = cos(t), s = sin(t), w = Math.sign(c) * Math.abs(c) ** (2 / n), d = Math.sign(s) * Math.abs(s) ** (2 / n); return [w * m(1), m(0), (m(2) + m(3)) / 2 + d * (m(3) - m(2)) / 2]; };
  const top = rings[rings.length - 1], mz = (top[2] + top[3]) / 2, col = typeof paint === 'function' ? paint : () => mix(paint, 0, 0), side = facing(skin(seg, rings.length - 1, at, col, true), (x, y, z) => [x, 0, z - mz]); return [side, facing(skin(seg, 1, (u, v) => { const p = at(u, 1); return [p[0] * (1 - v), p[1], mz + (p[2] - mz) * (1 - v)]; }, (u) => col(u, 1)), up)];
}

/* ---------- hulls ----------
   The bow is at -z and y = 0 is the waterline. cuts go from the back (t = 0) to the bow (t = 1):
   [t, half as wide at the top, half as wide at the bend, height of the top, of the bend, of the keel] */
function hullOf(len, cuts, round = 1.5) {
  const cut = t => { let i = 0; while (i < cuts.length - 2 && t > cuts[i + 1][0]) i++; const a = cuts[i], b = cuts[i + 1], p = cuts[Math.max(0, i - 1)], q = cuts[Math.min(cuts.length - 1, i + 2)], h = b[0] - a[0], k = (t - a[0]) / h, k2 = k * k, k3 = k2 * k; return a.map((v, j) => { const ma = p === a ? b[j] - v : (b[j] - p[j]) / (b[0] - p[0]) * h, mb = q === b ? b[j] - v : (q[j] - v) / (q[0] - a[0]) * h; return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * ma + (-2 * k3 + 3 * k2) * b[j] + (k3 - k2) * mb; }); };
  const z = t => len / 2 - t * len, H = { len, z, cut };
  /** a place on the side s (-1 left, 1 right): u from the keel (0) by the bend (0.5) to the top (1). thick: this far inside */
  H.at = (t, u, s, thick = 0) => { const [, w, c, h, y, k] = cut(t); let X, Y; if (u < 0.5) { const f = u * 2; X = c * f; Y = k + (y - k) * f ** round; } else { const f = u * 2 - 1; X = c + (w - c) * f ** 0.8; Y = y + (h - y) * f; } return [s * Math.max(0, X - thick), Y + (u < 0.5 ? thick * (1 - u) : 0), z(t)]; };
  /** how far out the inside of the hull is at height y */
  H.wide = (t, y, thick = 0.05) => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (H.at(t, m, 1)[1] < y) a = m; else b = m; } return Math.max(0, H.at(t, a, 1)[0] - thick); };
  /** a stretch of the side, both sides at once. paint(t, u, s) gives its colour. u0 and u1 may change along the boat: functions of t */
  H.band = (t0, t1, u0, u1, nt, nu, paint, thick = 0, smooth = true) => [-1, 1].map(s => { const U = (t, b) => { const p = typeof u0 === 'function' ? u0(t) : u0, q = typeof u1 === 'function' ? u1(t) : u1; return p + (q - p) * b; }; return facing(skin(nt, nu, (a, b) => { const t = t0 + (t1 - t0) * a; return H.at(t, U(t, b), s, thick); }, (a, b) => { const t = t0 + (t1 - t0) * a; return paint(t, U(t, b), s); }, smooth), (x, y) => thick ? [-s, 0.3, 0] : [s, y < 0 ? -0.6 : -0.1, 0]); });
  /** how far up the side the height y is (for bands that follow the water) */
  H.uAt = y => t => { let a = 0, b = 1; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (H.at(t, m, 1)[1] < y) a = m; else b = m; } return a; };
  /** a flat floor at height y */
  H.deck = (t0, t1, y, nt, paint, thick = 0.05) => facing(skin(6, nt, (a, b) => { const t = t0 + (t1 - t0) * b, h = typeof y === 'function' ? y(t) : y; return [(a * 2 - 1) * H.wide(t, h, thick), h, z(t)]; }, (a, b) => paint(a, t0 + (t1 - t0) * b)), up);
  /** a rib: a curved timber up both sides at t, r thick */
  H.rib = (t, r, col, u1 = 1, inset = 0.09, seg = 5) => [-1, 1].map(s => { const pts = []; for (let i = 0; i <= 8; i++) { const q = H.at(t, 0.02 + (u1 - 0.02) * i / 8, s, inset); pts.push([...q, r]); } return branch(pts, seg, col, col, 0); });
  /** the back, closed off. thick: seen from inside */
  H.back = (paint, t = 0, thick = 0) => facing(skin(8, 24, (a, b) => { const p = H.at(t, b, a < 0.5 ? -1 : 1, thick); return [p[0] * Math.abs(a * 2 - 1), p[1], p[2] - (thick ? 0.06 : 0)]; }, (a, b) => paint(b)), () => [0, 0, thick ? -1 : 1]);
  /** the rim round the top, w wide and h high */
  H.rim = (t0, t1, nt, w, h, col) => [-1, 1].flatMap(s => [facing(skin(nt, 1, (a, b) => { const p = H.at(t0 + (t1 - t0) * a, 1, s); return [s * Math.max(0, Math.abs(p[0]) + 0.02 - b * w), p[1] + h, p[2]]; }, () => mix(col, 0, 0)), up), ...[0, 1].map(k => facing(skin(nt, 1, (a, b) => { const p = H.at(t0 + (t1 - t0) * a, 1, s); return [s * Math.max(0, Math.abs(p[0]) + 0.02 - k * w), p[1] + h - b * (h + 0.05), p[2]]; }, () => mix(col, 0x000000, 0.12)), () => [k ? -s : s, 0, 0]))]);
  /** nothing you can see, but the sea isn't painted where it is: without it there would be water in the boat */
  H.lid = (t0 = 0.005, t1 = 0.985, low = 0.05) => { const m = new THREE.Mesh(skin(1, 16, (a, b) => { const t = t0 + (t1 - t0) * b, p = H.at(t, 1, 1); return [(a * 2 - 1) * Math.max(0, p[0] - 0.02), p[1] - low, p[2]]; }, () => [1, 1, 1]), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, transparent: true })); m.renderOrder = 1; return m; };
  return H;
}

export { V, UP, sin, cos, TAU, dice, mix, skin, facing, up, down, spike, branch, fuse, bar, tube, loft, hullOf };
