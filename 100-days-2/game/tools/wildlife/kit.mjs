// The kit the new animals are made with (land.mjs, birds.mjs, sea.mjs). Run them all with: node tools/wildlife/make.mjs
// Metres, y up, z forward, x to the animal's left. A part with x > 0, on a bone whose name ends in L, is made for both sides.
// Three ways to make a part: lumps melted into one solid (tools/people/solid.mjs), a body of rings along a line (loft),
// and a thin, flat thing such as a fin or a wing (blade). The colours are painted on the corners: no pictures, no new shaders.
// A movement is a function of time, 0 to 1, that says how far each bone has turned (r), moved (t) or grown (s).
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { join, resolve } from 'node:path';
import { statSync, mkdirSync } from 'node:fs';
import { V, clamp, ss, rod, egg, both, skinOver, tube } from '../people/solid.mjs';

const OUT = join(resolve(import.meta.dirname, '..', '..'), 'assets', 'wildlife'), TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
mkdirSync(OUT, { recursive: true });
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- colours ---------- */
const hex = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
const mix = (a, b, t) => { t = clamp(t); return a.map((v, i) => v + (b[i] - v) * t); }, mul = (a, k) => a.map(v => clamp(v * k));
const rnd = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** smooth noise, -1 to 1 */
const noise = (x, y, z) => { const i = [x, y, z].map(Math.floor), f = [x, y, z].map((v, q) => { const t = v - i[q]; return t * t * (3 - 2 * t); }); let s = 0; for (let c = 0; c < 8; c++) { const o = [c & 1, c >> 1 & 1, c >> 2]; s += rnd(i[0] + o[0], i[1] + o[1], i[2] + o[2]) * o.reduce((n, v, q) => n * (v ? f[q] : 1 - f[q]), 1); } return s * 2 - 1; };

/* ---------- parts ---------- */
const S = (bone, a, b, r0, r1, mat, melt) => ({ ...rod(bone, a, b, r0, r1, mat), ...(melt ? { melt } : {}) });
const E = (bone, c, r, mat, melt, tip = 0) => ({ ...egg(bone, c, r, tip, mat), ...(melt ? { melt } : {}) });
const flipBone = b => b.replace(/L$/, 'R');
const area = (P, t) => V(0, 0, 0).crossVectors(V(0, 0, 0).subVectors(P[t[1]], P[t[0]]), V(0, 0, 0).subVectors(P[t[2]], P[t[0]]));
/** turn the faces outwards if they look in, and work out which way each corner faces */
function finish(P, T, W, M, inside) {
  const mid = inside || P.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(P.length); let v = 0; for (const t of T) v += area(P, t).dot(V(0, 0, 0).subVectors(P[t[0]], mid));
  if (v < 0) for (const t of T) t.reverse(); return { P, N: normals(P, T), T, W, M };
}
function normals(P, T) { const N = P.map(() => V(0, 0, 0)); for (const t of T) { const g = area(P, t); for (const i of t) N[i].add(g); } return N.map(n => n.lengthSq() ? n.normalize() : V(0, 1, 0)); }
const mirror = G => ({ P: G.P.map(p => V(-p.x, p.y, p.z)), N: G.N.map(p => V(-p.x, p.y, p.z)), T: G.T.map(t => [t[0], t[2], t[1]]), M: G.M, W: G.W.map(w => Object.fromEntries(Object.entries(w).map(([b, k]) => [flipBone(b), k]))) });
/** how much each bone of a chain [[name, place], ...] holds something at place v (places in falling order) */
const chain = (list, v) => { if (v >= list[0][1]) return { [list[0][0]]: 1 }; for (let i = 1; i < list.length; i++) if (v >= list[i][1]) { const t = (list[i - 1][1] - v) / (list[i - 1][1] - list[i][1]); return { [list[i - 1][0]]: 1 - t, [list[i][0]]: t }; } return { [list[list.length - 1][0]]: 1 }; };
/** a smooth curve through rows of numbers, `n` steps between two rows */
const curve = (rows, n) => { const out = []; for (let i = 0; i < rows.length - 1; i++) { const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } out.push(rows[rows.length - 1]); return out; };
/** a body of rings. rows: [place along the line, middle height, half width, how far up, how far down]; hold(place): its bones;
 *  up: the line runs up (y) and the rows' second number is z; square: 2 round, more is boxier; bump(place, turn): a little more or less */
function loft({ rows, fine = 3, seg = 20, hold, mat = 'Main', up = false, square = 2, bump }) {
  const P = [], T = [], W = [], R = curve(rows, fine), e = 2 / square, pw = v => Math.sign(v) * Math.pow(abs(v), e);
  for (const [z, y, w, u, d] of R) for (let j = 0; j < seg; j++) { const a = j / seg * TAU, c = pw(cos(a)), s = pw(sin(a)), k = bump ? bump(z, a) : 1, x = c * Math.max(w, 0.0004) * k, h = s * Math.max(s > 0 ? u : d, 0.0004) * k; P.push(up ? V(x, z, y + h) : V(x, y + h, z)); W.push(hold(z)); }
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; T.push([a, b, b + seg], [a, b + seg, a + seg]); }
  for (const i of [0, R.length - 1]) { const m = P.length, [z, y] = R[i]; P.push(up ? V(0, z, y) : V(0, y, z)); W.push(hold(z)); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; T.push(i ? [a, b, m] : [b, a, m]); } }
  return finish(P, T, W, P.map(() => mat));
}
/** a fin or wing. st: from its root to its tip, { a: front edge, b: back edge, th: half thickness, w: bones }; across: corners from front
 *  to back; fine: steps between two stations; two: make the other side too */
function blade({ st, across = 6, fine = 2, mat = 'Main', two = true, wavy }) {
  const rows = curve(st.map(s => [...s.a, ...s.b, s.th]), fine), P = [], T = [], W = [], n = across * 2 - 2, names = [...new Set(st.flatMap(s => Object.keys(s.w)))], w = curve(st.map(s => names.map(b => s.w[b] || 0)), fine);
  rows.forEach((r, i) => {
    const a = V(...r.slice(0, 3)), b = V(...r.slice(3, 6)), q = rows[Math.min(i + 1, rows.length - 1)], o = rows[Math.max(i - 1, 0)], along = V(q[0] + q[3] - o[0] - o[3], q[1] + q[4] - o[1] - o[4], q[2] + q[5] - o[2] - o[5]), out = V(0, 0, 0).crossVectors(along, V(0, 0, 0).subVectors(b, a)).normalize(); if (out.y < 0) out.negate();
    for (let j = 0; j < n; j++) { const top = j < across, c = (top ? j : n - j) / (across - 1), p = a.clone().lerp(b, c).addScaledVector(out, (top ? 1 : -1) * Math.max(r[6], 0.0003) * (Math.sqrt(c) * (1 - c) * 2.5 + 0.06)); if (wavy) wavy(p, i / (rows.length - 1), c); P.push(p); const h = {}; names.forEach((b, k) => { if (w[i][k] > 0.001) h[b] = w[i][k]; }); W.push(h); }
  });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; T.push([a, b, b + n], [a, b + n, a + n]); }
  for (const i of [0, rows.length - 1]) for (let j = 1; j < across - 1; j++) { const a = i * n + j - 1, b = a + 1, c = i * n + (n - j) % n, d = i * n + (n - j + 1) % n; T.push(i ? [a, b, c] : [b, a, c], i ? [a, c, d] : [c, a, d]); }
  const G = finish(P, T, W, P.map(() => mat)); return two ? [G, mirror(G)] : [G];
}
/** a small pointed thing (a tooth, a spine, a claw, a loose feather): its base at a, its tip at b; wide, deep: half its base */
function spike(bone, a, b, wide, deep = wide, mat = 'Main', sides = 5) {
  const A = V(...a), B = V(...b), d = V(0, 0, 0).subVectors(B, A).normalize(), x = abs(d.y) > 0.8 ? V(1, 0, 0) : V(0, 0, 0).crossVectors(V(0, 1, 0), d).normalize(), y = V(0, 0, 0).crossVectors(d, x).normalize(), P = [], T = [];
  for (let j = 0; j < sides; j++) { const q = j / sides * TAU; P.push(A.clone().addScaledVector(x, cos(q) * wide).addScaledVector(y, sin(q) * deep)); T.push([j, (j + 1) % sides, sides]); } P.push(B);
  const G = finish(P, T, P.map(() => ({ [bone]: 1 })), P.map(() => mat), A); return a[0] > 0.001 ? [G, mirror(G)] : [G];
}
/** a thin string through points; hold(t): its bones, t from 0 at its start to 1 at its end */
function strand({ pts, r0, r1, hold, mat = 'Main', sides = 4, fine = 3 }) {
  const C = curve(pts, fine), P = [], T = [], W = []; C.forEach((c, i) => { const t = i / (C.length - 1), r = lerp(r0, r1, t), d = V(...C[Math.min(i + 1, C.length - 1)]).sub(V(...C[Math.max(i - 1, 0)])).normalize(), x = V(0, 0, 0).crossVectors(d, abs(d.x) > 0.8 ? V(0, 0, 1) : V(1, 0, 0)).normalize(), y = V(0, 0, 0).crossVectors(d, x); for (let j = 0; j < sides; j++) { const a = j / sides * TAU; P.push(V(...c).addScaledVector(x, cos(a) * r).addScaledVector(y, sin(a) * r)); W.push(hold(t)); } });
  for (let i = 0; i < C.length - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; T.push([a, b, b + sides], [a, b + sides, a + sides]); }
  const G = finish(P, T, W, P.map(() => mat)), n = V(0, 0, 0).subVectors(P[0], V(...C[0])); if (G.N[0].dot(n) < 0) { for (const t of T) t.reverse(); G.N = normals(P, T); } return [G];
}
/** an eye: a ball, and its dark middle */
const eye = (bone, at, r, col, look = [0.5, 0.1, 0.35]) => { const l = Math.hypot(...look), d = look.map(v => v / l); return [{ bone, at, r, mat: col }, { bone, at: at.map((v, i) => v + d[i] * r * 0.48), r: r * 0.66, mat: 'Black' }]; };

/* ---------- legs ---------- */
/** turns of a two-part leg that put its foot at (y, z). hip, knee, foot: where they rest [y, z]. (From game 1's tools/animals/bodies.mjs) */
function reach(hip, knee, foot, y, z) {
  const l1 = Math.hypot(knee[0] - hip[0], knee[1] - hip[1]), l2 = Math.hypot(foot[0] - knee[0], foot[1] - knee[1]), dy = y - hip[0], dz = z - hip[1], d = clamp(Math.hypot(dy, dz), abs(l1 - l2) + 1e-3, (l1 + l2) * 0.9995), ang = (a, b) => Math.atan2(a, b);
  const side = Math.sign((knee[1] - hip[1]) * (foot[0] - hip[0]) - (knee[0] - hip[0]) * (foot[1] - hip[1])) || 1, a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), to = ang(dz, dy), up = to + a * side, kx = [hip[0] + l1 * cos(up), hip[1] + l1 * sin(up)], lo = ang(hip[1] + d * sin(to) - kx[1], hip[0] + d * cos(to) - kx[0]);
  const r1 = up - ang(knee[1] - hip[1], knee[0] - hip[0]), r2 = lo - ang(foot[1] - knee[1], foot[0] - knee[0]); return [r1, r2 - r1];
}
/** where a foot is, u through its step: down and sliding back for `duty` of it, then swung forward. [up, forward] */
const step = (u, duty, len, lift) => { u = (u % 1 + 1) % 1; if (u < duty) return [0, len * (0.5 - u / duty)]; const t = (u - duty) / (1 - duty); return [lift * sin(t * Math.PI), len * (-0.5 + t * t * (3 - 2 * t))]; };

/* ---------- feet that stay where they are ---------- */
const FLIP = (list) => list.flatMap(b => b[2][0] > 0.001 && /L$/.test(b[0]) ? [b, [flipBone(b[0]), flipBone(b[1]), [-b[2][0], b[2][1], b[2][2]]]] : [b]);
/** for a list of bones: at(pose) says where every bone is in a pose, and plant() turns a leg until its foot is in a certain place, whatever
 *  the body does. plant(pose, [hip, knee, foot], [x, y, z], { knee: which way the knee points, foot: how the foot itself is turned [x, y, z] }) */
function skeleton(list) {
  const B = {}, order = []; for (const [n, up, p] of FLIP(list)) { B[n] = { up, p: V(...p) }; order.push(n); }
  const turn = r => new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]), 'YXZ'));
  const one = (n, pose, M) => { const b = B[n], q = pose[n] || {}, rest = b.up ? V(0, 0, 0).subVectors(b.p, B[b.up].p) : b.p.clone(), m = new THREE.Matrix4().compose(rest.add(V(...(q.t || [0, 0, 0]))), turn(q.r), V(1, 1, 1)); return b.up ? M[b.up].clone().multiply(m) : m; };
  const at = pose => { const M = {}; for (const n of order) M[n] = one(n, pose, M); return M; };
  /** a turn that takes the direction a (in a plane with side n) to b (side m) */
  const swing = (a, n, b, m) => { const f = (x, y) => { x = x.clone().normalize(); const z = y.clone().addScaledVector(x, -y.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, V(0, 0, 0).crossVectors(z, x), z); }; return new THREE.Quaternion().setFromRotationMatrix(f(b, m).multiply(f(a, n).transpose())); };
  const plant = (pose, [hip, low, foot], to, { knee = [0, 1, 0], foot: tilt = [0, 0, 0] } = {}) => {
    const M = at(pose), H = V(0, 0, 0).setFromMatrixPosition(M[hip]), T = V(...to), a = V(0, 0, 0).subVectors(B[low].p, B[hip].p), b = V(0, 0, 0).subVectors(B[foot].p, B[low].p), l1 = a.length(), l2 = b.length(), d = V(0, 0, 0).subVectors(T, H), far = d.length(), l = clamp(far, abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999); d.divideScalar(far);
    const x = (l1 * l1 + l * l - l2 * l2) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), out = V(...knee); out.addScaledVector(d, -out.dot(d)).normalize();
    const K = H.clone().addScaledVector(d, x).addScaledVector(out, h), F = H.clone().addScaledVector(d, l), A = V(0, 0, 0).subVectors(K, H), C = V(0, 0, 0).subVectors(F, K), n0 = V(0, 0, 0).crossVectors(a, b), n1 = V(0, 0, 0).crossVectors(A, C), up = new THREE.Quaternion().setFromRotationMatrix(M[B[hip].up]);
    const q1 = swing(a, n0, A, n1), q2 = swing(b, n0, C, n1), q3 = turn(tilt), say = (n, q) => { const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); pose[n] = { ...(pose[n] || {}), r: [e.x, e.y, e.z] }; };
    say(hip, up.invert().multiply(q1)); say(low, q1.clone().invert().multiply(q2)); say(foot, q2.clone().invert().multiply(q3)); return far - l;   // (more than 0: it could not reach)
  };
  return { at, plant, B };
}

/** how low the animal reaches in a pose: moves every corner with its bones, as the game does */
function ground(parts, bones, K) {
  const P = [], H = []; for (const G of parts) G.P.forEach((p, i) => { P.push(p); const e = Object.entries(G.W[i]), s = e.reduce((a, q) => a + q[1], 0); H.push(e.map(([b, k]) => [b, k / s])); });
  const names = Object.keys(bones), up = {}; for (const n of names) for (const c of bones[n].node.listChildren()) up[c.getName()] = n;
  return pose => { const M = {}; for (const n of names) { const q = pose[n] || {}, r = bones[n].rest.map((v, i) => v / K + (q.t || [0, 0, 0])[i]), m = new THREE.Matrix4().compose(V(...r), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r || [0, 0, 0]), 'YXZ')), V(...(q.s || [1, 1, 1]))); M[n] = up[n] ? M[up[n]].clone().multiply(m) : m; }
    const Y = {}; for (const n of names) { const e = M[n].clone().multiply(new THREE.Matrix4().makeTranslation(...bones[n].p.map(x => -x))).elements; Y[n] = [e[1], e[5], e[9], e[13]]; }
    let lo = 1e9; for (let i = 0; i < P.length; i++) { let y = 0; for (const [b, k] of H[i]) { const e = Y[b]; y += k * (e[0] * P[i].x + e[1] * P[i].y + e[2] * P[i].z + e[3]); } if (y < lo) lo = y; } return lo * K; };
}

/* ---------- writing the file ---------- */
const LID = 0.3;   // an open eyelid is this small, inside the eye; closed, it is 1 (src/models/motion.js blinks them)
const ONLY = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS); await MeshoptEncoder.ready; await MeshoptSimplifier.ready; io.registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const LIGHT = 0.22, FEW = 900;   // from a few metres away an animal is drawn with this share of its triangles, but never fewer than so many
/** the same skin with far fewer corners, for when it is some way off ('Far': src/models/wildlife.js shows one or the other). The colours and the way it
 *  faces count too, so stripes and eyes last as long as they can */
function lighter({ P, N, C, J, W, T }) {
  const n = P.length / 3, more = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { more[i * 6 + k] = N[i * 3 + k]; more[i * 6 + 3 + k] = C[i * 3 + k]; }
  const [t] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(T), new Float32Array(P), 3, more, 6, [0.25, 0.25, 0.25, 0.7, 0.7, 0.7], null, Math.min(T.length, Math.floor(Math.max(FEW, T.length / 3 * LIGHT)) * 3), 0.08), at = new Map(), keep = []; for (const i of t) if (!at.has(i)) { at.set(i, keep.length); keep.push(i); }
  const take = (a, s, K) => K.from(keep.flatMap(i => Array.from({ length: s }, (_, k) => a[i * s + k]))); return { POSITION: take(P, 3, Float32Array), NORMAL: take(N, 3, Float32Array), COLOR_0: take(C, 3, Float32Array), JOINTS_0: take(J, 4, Uint8Array), WEIGHTS_0: take(W, 4, Float32Array), T: Uint16Array.from(t, i => at.get(i)) };
}
/** o.bones: [name, parent, place]; o.solids: melted lumps, { cell, melt, shapes, warp(p) }; o.parts: lofts, blades, spikes; o.balls: eyes and tubes;
 *  o.paint(p, n, mat): the colour of a corner; o.clips: { name: { secs, pose(u) } }; o.scale: all of it made this much bigger; o.clear: parts you can see through;
 *  o.lids: bones that are eyelids, without the L; fps: how many moments a second a movement is kept at
 *  o.land: no movement may push it into the ground (a clip with wet: 1 may; one with sit: 1 always just touches it) */
async function make(name, o) {
  if (ONLY.length && !ONLY.includes(name)) return;
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('Scene'), K = o.scale || 1, bones = {}, acc = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf);
  for (const [n, parent, p] of o.bones.flatMap(b => b[2][0] > 0.001 && /L$/.test(b[0]) ? [b, [flipBone(b[0]), flipBone(b[1]), [-b[2][0], b[2][1], b[2][2]]]] : [b])) { const node = doc.createNode(n), q = bones[parent]; if (parent && !q) throw new Error(name + ': no bone ' + parent); node.setTranslation((q ? p.map((x, i) => x - q.p[i]) : p).map(x => x * K)); if (q) q.node.addChild(node); bones[n] = { node, p, rest: node.getTranslation() }; }
  const order = Object.keys(bones), skin = doc.createSkin(name).setSkeleton(bones.Root.node), arm = doc.createNode(name); scene.addChild(arm); arm.addChild(bones.Root.node); order.forEach(n => skin.addJoint(bones[n].node));
  skin.setInverseBindMatrices(acc('MAT4', new Float32Array(order.flatMap(n => new THREE.Matrix4().makeTranslation(...bones[n].p.map(x => -x * K)).elements))));
  const solids = (o.solids || []).map(s => { const G = skinOver(both(s.shapes), s.cell, s.melt); if (s.warp) { G.P.forEach(s.warp); G.N = normals(G.P, G.T); } return G; }), body = [...solids, ...(o.parts || []).flat(2), ...both((o.balls || []).flat()).map(tube)];
  let faces = 0, corners = 0, light = 0, shape = null, skinned = null; const low = o.land ? ground([...body], bones, K) : null;
  for (const [label, list] of [['Skin', body], ['Clear', (o.clear || []).flat(2)]]) {
    if (!list.length) continue; const P = [], N = [], C = [], J = [], W = [], T = [];
    for (const G of list) {
      const at = P.length / 3; G.P.forEach((p, i) => { P.push(p.x * K, p.y * K, p.z * K); N.push(...G.N[i].toArray()); C.push(...(G.M[i] === 'Black' ? [0.05, 0.04, 0.035] : o.paint(p, G.N[i], G.M[i]))); const l = Object.entries(G.W[i]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, e) => a + e[1], 0); while (l.length < 4) l.push([order[0], 0]); for (const e of l) { const b = order.indexOf(e[0]); if (b < 0) throw new Error(`${name}: no bone ${e[0]}`); J.push(b); W.push(e[1] / s); } });
      for (const t of G.T) T.push(...t.map(i => i + at));
    }
    if (P.some(v => !isFinite(v)) || C.some(v => !isFinite(v))) throw new Error(name + ': a corner that is nowhere');
    const mat = doc.createMaterial(label); if (label === 'Skin') { shape = { P, N, C, J, W, T }; skinned = mat; } const prim = doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', acc('VEC3', new Float32Array(P))).setAttribute('NORMAL', acc('VEC3', new Float32Array(N))).setAttribute('COLOR_0', acc('VEC3', new Float32Array(C))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(J))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(W))).setIndices(acc('SCALAR', P.length / 3 > 65535 ? new Uint32Array(T) : new Uint16Array(T)));
    arm.addChild(doc.createNode(label).setMesh(doc.createMesh(label).addPrimitive(prim)).setSkin(skin)); faces += T.length / 3; corners += P.length / 3;
  }
  if (shape) { const f = lighter(shape), acc2 = { POSITION: 'VEC3', NORMAL: 'VEC3', COLOR_0: 'VEC3', JOINTS_0: 'VEC4', WEIGHTS_0: 'VEC4' }, prim = doc.createPrimitive().setMaterial(skinned); for (const n in acc2) prim.setAttribute(n, acc(acc2[n], f[n])); prim.setIndices(acc('SCALAR', f.T)); arm.addChild(doc.createNode('Far').setMesh(doc.createMesh('Far').addPrimitive(prim)).setSkin(skin)); light = f.T.length / 3; }
  for (const [clip, { secs, pose: move, wet, sit, fps = 20 }] of Object.entries(o.clips)) {
    const pose = u => { const f = move(u); for (const b of o.lids || []) for (const s of 'LR') if (!f[b + s]) f[b + s] = { s: [LID, LID, LID] }; return f; };   // (eyes open, unless it says otherwise)
    const A = doc.createAnimation(clip), n = Math.max(2, Math.round(secs * fps)), times = acc('SCALAR', new Float32Array(Array.from({ length: n + 1 }, (_, i) => i / n * secs))), frames = Array.from({ length: n + 1 }, (_, i) => pose(i / n)); if (low && !wet) for (const f of frames) { const y = low(f); if (process.env.LOW && y < 0.0019 && !sit) console.log(name, clip, 'moved up', (0.002 - y).toFixed(4)); if (y < 0.002 || sit) { const b = f.Body = { ...(f.Body || {}) }; b.t = [...(b.t || [0, 0, 0])]; b.t[1] -= (y - 0.002) / K; } } const used = new Set(frames.flatMap(f => Object.keys(f)));
    for (const b of used) {
      if (!bones[b]) throw new Error(`${name} ${clip}: no bone ${b}`); const get = (f, k, none) => (f[b] && f[b][k]) || none, add = (path, type, a) => { const s = doc.createAnimationSampler().setInput(times).setOutput(acc(type, new Float32Array(a))); A.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(bones[b].node).setTargetPath(path).setSampler(s)); };
      add('rotation', 'VEC4', frames.flatMap(f => new THREE.Quaternion().setFromEuler(new THREE.Euler(...get(f, 'r', [0, 0, 0]), 'YXZ')).toArray()));
      if (frames.some(f => get(f, 't'))) add('translation', 'VEC3', frames.flatMap(f => bones[b].rest.map((x, i) => x + get(f, 't', [0, 0, 0])[i] * K)));
      if (frames.some(f => get(f, 's'))) add('scale', 'VEC3', frames.flatMap(f => get(f, 's', [1, 1, 1])));
    }
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' })); const file = join(OUT, name + '.glb'); await io.write(file, doc);
  console.log(name.padEnd(11), String(corners).padStart(6), 'corners', String(faces).padStart(6), 'faces', String(light).padStart(5), 'far off', String(order.length).padStart(3), 'bones', (statSync(file).size / 1024).toFixed(0).padStart(5) + ' KB', Object.keys(o.clips).join(' '));
}
export { skeleton, V, clamp, ss, lerp, TAU, sin, cos, abs, hex, mix, mul, noise, rnd, S, E, loft, blade, spike, strand, eye, chain, reach, step, make };
