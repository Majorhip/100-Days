// Turns rounded lumps into one smooth solid with a net over it: from game 1's tools/animals/bodies.mjs.
// A body is a handful of lumps, each on a bone, melted into one (a "distance field"); a net of small squares is
// stretched over it. Metres, y up from the ground, z forward, x to the left. Shapes with x > 0 are made for both sides.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** a rod from a to b, ra thick at a and rb at b */
const rod = (bone, a, b, ra, rb = ra, mat = 'Main') => ({ bone, a, b, ra, rb, mat });
/** an egg round c with half sizes r, tipped nose down by tip */
const egg = (bone, c, r, tip = 0, mat = 'Main') => ({ bone, c, r, tip, mat });
function dist(s, x, y, z) {
  if (s.c) { let dx = x - s.c[0], dy = y - s.c[1], dz = z - s.c[2]; if (s.tip) { const c = cos(s.tip), n = sin(s.tip), q = dy * c + dz * n; dz = dz * c - dy * n; dy = q; } const a = Math.hypot(dx / s.r[0], dy / s.r[1], dz / s.r[2]), b = Math.hypot(dx / s.r[0] ** 2, dy / s.r[1] ** 2, dz / s.r[2] ** 2); return b < 1e-9 ? -Math.min(...s.r) : a * (a - 1) / b; }
  const A = s.a, B = s.b, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], t = clamp(((x - A[0]) * ux + (y - A[1]) * uy + (z - A[2]) * uz) / (ux * ux + uy * uy + uz * uz)); return Math.hypot(x - A[0] - ux * t, y - A[1] - uy * t, z - A[2] - uz * t) - (s.ra + (s.rb - s.ra) * t);
}
const flip = p => [-p[0], p[1], p[2]], both = list => list.flatMap(s => { const x = (s.c || s.a || s.at || s.at0 || s.pts[0])[0]; if (x <= 0.001) return [s]; const o = { ...s, bone: s.bone.replace(/L$/, 'R') }; for (const k of ['a', 'b', 'c', 'at']) if (s[k]) o[k] = flip(s[k]); if (s.pts) o.pts = s.pts.map(flip); return [s, o]; });
/** the net over the solid: { P, N, W: bone weights, M: material, T: triangles } */
function skinOver(shapes, cell, melt) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of shapes) for (const [p, r] of s.c ? [[s.c, Math.max(...s.r)]] : [[s.a, s.ra], [s.b, s.rb]]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r - cell * 2); hi[i] = Math.max(hi[i], p[i] + r + cell * 2); }
  // (melting: how far apart two lumps still run together)
  const f = (x, y, z) => { let d = 1e9; for (const s of shapes) { const e = dist(s, x, y, z), k = Math.min(melt, s.melt || melt), h = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - h * h * k / 4; } return d; };
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), at = (i, j, k) => (k * n[1] + j) * n[0] + i, S = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) S[at(i, j, k)] = f(lo[0] + (i + 0.5) * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Map(), P = [], T = [], grad = p => V(f(p.x + 1e-3, p.y, p.z) - f(p.x - 1e-3, p.y, p.z), f(p.x, p.y + 1e-3, p.z) - f(p.x, p.y - 1e-3, p.z), f(p.x, p.y, p.z + 1e-3) - f(p.x, p.y, p.z - 1e-3)).normalize();
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; const v = q => S[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))];
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) { const A = v(a), B = v(b); if ((A < 0) === (B < 0)) continue; const t = A / (A - B); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
    if (c) { id.set(at(i, j, k), P.length); P.push(V(lo[0] + (i + 0.5 + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (k + z / c) * cell)); }
  }
  const quad = (a, b, c, d, turn) => { if ([a, b, c, d].some(q => q === undefined)) return; if (turn) [b, d] = [d, b]; if (P[a].distanceTo(P[c]) < P[b].distanceTo(P[d])) T.push([a, b, c], [a, c, d]); else T.push([a, b, d], [b, c, d]); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const s = S[at(i, j, k)] < 0, g = (x, y, z) => id.get(at(x, y, z));
    if (s !== S[at(i + 1, j, k)] < 0) quad(g(i, j - 1, k - 1), g(i, j, k - 1), g(i, j, k), g(i, j - 1, k), !s); if (s !== S[at(i, j + 1, k)] < 0) quad(g(i - 1, j, k - 1), g(i - 1, j, k), g(i, j, k), g(i, j, k - 1), !s); if (s !== S[at(i, j, k + 1)] < 0) quad(g(i - 1, j - 1, k), g(i, j - 1, k), g(i, j, k), g(i - 1, j, k), !s); }
  // even the net out, and pull it back on to the solid
  const near = P.map(() => new Set()); for (const t of T) for (let q = 0; q < 3; q++) { near[t[q]].add(t[(q + 1) % 3]); near[t[(q + 1) % 3]].add(t[q]); }
  for (let r = 0; r < 4; r++) { const to = P.map((p, i) => { const a = V(0, 0, 0); for (const j of near[i]) a.add(P[j]); return p.clone().lerp(a.divideScalar(near[i].size || 1), 0.5); }); to.forEach((p, i) => { P[i] = p.addScaledVector(grad(p), -f(p.x, p.y, p.z) * 0.9); }); }
  const N = P.map(grad), soft = melt * 0.42, W = [], M = [];
  for (const p of P) { const d = shapes.map(s => dist(s, p.x, p.y, p.z)), m = Math.min(...d), w = {}; d.forEach((e, i) => { const q = Math.exp(-(e - m) / soft); if (q > 0.02) w[shapes[i].bone] = (w[shapes[i].bone] || 0) + q; }); W.push(w); M.push(shapes[d.indexOf(m)].mat); }
  return { P, N, W, T, M };
}
/** a bent, tapering tube through pts (horns), a ball (eyes) or something turned about the upright (prof: a hat), on one bone */
function tube(s) {
  const P = [], T = [], n = 8; let m;
  if (s.prof) {
    const q = 28; for (const [r, y] of s.prof) for (let j = 0; j < q; j++) { const b = j / q * TAU, w = s.warp(cos(b), sin(b), r, y); P.push(V(s.at0[0] + w[0], s.at0[1] + w[1], s.at0[2] + w[2])); }
    for (let i = 0; i < s.prof.length - 1; i++) for (let j = 0; j < q; j++) { const a = i * q + j, b = i * q + (j + 1) % q; T.push([a, b, b + q], [a, b + q, a + q]); }
    const N = P.map(() => V(0, 0, 0)); for (const t of T) { const g = V(0, 0, 0).crossVectors(V(0, 0, 0).subVectors(P[t[1]], P[t[0]]), V(0, 0, 0).subVectors(P[t[2]], P[t[0]])); for (const i of t) N[i].add(g); }
    return { P, N: N.map(x => x.normalize()), W: P.map(() => ({ [s.bone]: 1 })), T, M: P.map(() => s.mat) };
  }
  if (s.at) { m = 6; for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const a = i / m * Math.PI, b = j / n * TAU; P.push(V(s.at[0] + sin(a) * cos(b) * s.r, s.at[1] + cos(a) * s.r, s.at[2] + sin(a) * sin(b) * s.r * 1.15)); } }
  else { const C = new THREE.CatmullRomCurve3(s.pts.map(p => V(...p))), k = 9; m = k + 1; const F = C.computeFrenetFrames(k, false); for (let i = 0; i <= k; i++) { const t = i / k, c = C.getPoint(t), q = s.r0 + (s.r1 - s.r0) * t, rib = 1 + 0.10 * sin(i * 3.1); for (let j = 0; j < n; j++) { const b = j / n * TAU; P.push(c.clone().addScaledVector(F.normals[i], cos(b) * q * rib).addScaledVector(F.binormals[i], sin(b) * q * rib)); } } m = k; }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; T.push([a, b, d], [a, d, c]); }
  // whichever way it was wound, turn the faces outwards
  const mid = i => s.at ? V(...s.at) : new THREE.CatmullRomCurve3(s.pts.map(p => V(...p))).getPoint(clamp(Math.floor(i / n) / m)); const t = T[Math.floor(T.length / 2)], g = V(0, 0, 0).crossVectors(V(0, 0, 0).subVectors(P[t[1]], P[t[0]]), V(0, 0, 0).subVectors(P[t[2]], P[t[0]])); if (g.dot(V(0, 0, 0).subVectors(P[t[0]], mid(t[0]))) < 0) for (const q of T) q.reverse();
  return { P, N: P.map((p, i) => V(0, 0, 0).subVectors(p, mid(i)).normalize()), W: P.map(() => ({ [s.bone]: 1 })), T, M: P.map(() => s.mat) };
}
export { V, clamp, ss, rod, egg, both, skinOver, tube };
