// Makes the rabbit (also the hare), the mountain goat, the wild boar, the scorpion and the Dune King, the crab and
// Uncle Ray, which had no natural model: body, skeleton and movement
// (REALISM-PLAN.md, step 7). Writes assets/animals/game/Rabbit, Goat, Boar, Scorpion, DuneKing, Crab and Ray.glb (Ray: a new
// body on the skeleton of 'Man' by Quaternius, CC0, with its movements); then run tools/animals/pack.mjs,
// which paints them and gives them fur (tools/animals/coat.mjs).
//
//   node tools/animals/bodies.mjs [names]
//
// A body is a handful of rounded lumps, each on a bone, melted into one solid (a "distance field"); a net of small
// squares is stretched over it. Metres, y up from the ground, z forward, x to the animal's left. Shapes with
// x > 0 are made for both sides. A movement is a function of time that says how far each bone has turned or moved.
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';
import { join, resolve } from 'node:path';
import { statSync } from 'node:fs';
const ONLY = process.argv.slice(2);
const OUT = join(resolve(import.meta.dirname, '..', '..'), 'assets', 'animals', 'game');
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
/** turns of a two-part leg that put its foot at (y, z). hip, knee, foot: where they rest [y, z]. Returns [upper, lower] */
function reach(hip, knee, foot, y, z) {
  const l1 = Math.hypot(knee[0] - hip[0], knee[1] - hip[1]), l2 = Math.hypot(foot[0] - knee[0], foot[1] - knee[1]), dy = y - hip[0], dz = z - hip[1], d = clamp(Math.hypot(dy, dz), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.9995), ang = (a, b) => Math.atan2(a, b);
  const side = Math.sign((knee[1] - hip[1]) * (foot[0] - hip[0]) - (knee[0] - hip[0]) * (foot[1] - hip[1])) || 1, a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), to = ang(dz, dy), up = to + a * side, kx = [hip[0] + l1 * cos(up), hip[1] + l1 * sin(up)], lo = ang(hip[1] + d * sin(to) - kx[1], hip[0] + d * cos(to) - kx[0]);
  const r1 = up - ang(knee[1] - hip[1], knee[0] - hip[0]), r2 = lo - ang(foot[1] - knee[1], foot[0] - knee[0]); return [r1, r2 - r1];
}
async function make(name, o) {
  if (ONLY.length && !ONLY.includes(name)) return;
  // o.base: put the body on that model's skeleton (o.size: metres to one of its units); else make the bones in o.bones
  const io = new NodeIO(), doc = o.base ? await io.read(join(OUT, o.base + '.glb')) : new Document(), buf = o.base ? doc.getRoot().listBuffers()[0] : doc.createBuffer(), scene = doc.getRoot().listScenes()[0] || doc.createScene('Scene'), extra = both(o.extra || []), bones = {};
  if (o.base) for (const s of doc.getRoot().listSkins()) { for (const j of s.listJoints()) bones[j.getName()] = { node: j, p: new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(j.getWorldMatrix())).multiplyScalar(o.size).toArray() }; for (const n of doc.getRoot().listNodes()) if (n.getMesh()) { n.getMesh().dispose(); n.setSkin(null); } s.dispose(); }
  else for (const [n, parent, p] of o.bones.flatMap(b => b[2][0] > 0.001 ? [b, [b[0].replace(/L$/, 'R'), b[1].replace(/L$/, 'R'), flip(b[2])]] : [b])) { const node = doc.createNode(n), q = bones[parent]; node.setTranslation(q ? p.map((x, i) => x - q.p[i]) : p); if (q) q.node.addChild(node); bones[n] = { node, p, rest: node.getTranslation() }; }
  const arm = o.base ? null : doc.createNode(name + 'Armature'); if (arm) { scene.addChild(arm); arm.addChild(bones.Root.node); }
  const order = Object.keys(bones), skin = doc.createSkin(name), acc = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf); if (bones.Root) skin.setSkeleton(bones.Root.node);
  order.forEach(n => skin.addJoint(bones[n].node)); skin.setInverseBindMatrices(acc('MAT4', new Float32Array(order.flatMap(n => o.base ? new THREE.Matrix4().fromArray(bones[n].node.getWorldMatrix()).invert().multiply(new THREE.Matrix4().makeScale(1 / o.size, 1 / o.size, 1 / o.size)).elements : new THREE.Matrix4().makeTranslation(...bones[n].p.map(x => -x)).elements))));
  const mesh = doc.createMesh(name), mats = {}, all = [...(o.solids || [o]).map(s => skinOver(both(s.shapes), s.cell, s.melt)), ...extra.map(tube)]; let faces = 0;
  for (const G of all) { const by = {}; for (const t of G.T) { const m = G.M[t[0]]; (by[m] || (by[m] = [])).push(...t); }
    const top = G.W.map(w => { const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, e) => a + e[1], 0); while (l.length < 4) l.push([order[0], 0]); return l.map(e => [order.indexOf(e[0]), e[1] / s]); }), pos = acc('VEC3', new Float32Array(G.P.flatMap(p => p.toArray()))), nor = acc('VEC3', new Float32Array(G.N.flatMap(p => p.toArray()))), J = acc('VEC4', new Uint8Array(top.flatMap(l => l.map(e => e[0])))), W = acc('VEC4', new Float32Array(top.flatMap(l => l.map(e => e[1]))));
    for (const m in by) { mats[m] = mats[m] || doc.createMaterial(m); faces += by[m].length / 3; mesh.addPrimitive(doc.createPrimitive().setMaterial(mats[m]).setAttribute('POSITION', pos).setAttribute('NORMAL', nor).setAttribute('JOINTS_0', J).setAttribute('WEIGHTS_0', W).setIndices(acc('SCALAR', new Uint16Array(by[m])))); } }
  const body = doc.createNode(name + 'Mesh').setMesh(mesh).setSkin(skin); if (arm) arm.addChild(body); else scene.addChild(body); if (o.base) await doc.transform(prune());
  for (const [clip, { secs, pose }] of Object.entries(o.clips || {})) {
    const A = doc.createAnimation(clip), n = Math.max(2, Math.round(secs * 24)), times = acc('SCALAR', new Float32Array(Array.from({ length: n + 1 }, (_, i) => i / n * secs))), frames = Array.from({ length: n + 1 }, (_, i) => pose(i / n)), used = new Set(frames.flatMap(f => Object.keys(f)));
    for (const b of used) { const turn = [], move = []; for (const f of frames) { const q = f[b] || {}; turn.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(...(q.r || [0, 0, 0]), 'YXZ')).toArray()); move.push(...bones[b].rest.map((x, i) => x + ((q.t || [0, 0, 0])[i]))); }
      const add = (path, type, a) => { const s = doc.createAnimationSampler().setInput(times).setOutput(acc(type, new Float32Array(a))); A.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(bones[b].node).setTargetPath(path).setSampler(s)); };
      add('rotation', 'VEC4', turn); if (frames.some(f => f[b] && f[b].t)) add('translation', 'VEC3', move); }
  }
  const f = join(OUT, name + '.glb'); await io.write(f, doc); console.log(name, all[0].P.length, 'corners', faces, 'faces', (statSync(f).size / 1024).toFixed(0) + ' KB');
}

// ---------------------------------------------------------------- the rabbit, crouched as rabbits sit
{
  const hop = (big, low) => u => {   // one bound: the hind legs push, it flies, lands on the front paws, and the hind feet swing in
    const fly = sin(clamp((u - 0.18) / 0.50) * Math.PI), push = ss(0.02, 0.22, u) * (1 - ss(0.30, 0.62, u)), land = ss(0.52, 0.70, u) * (1 - ss(0.76, 0.97, u)), stretch = ss(0.08, 0.28, u) * (1 - ss(0.50, 0.72, u));
    const o = { Body: { t: [0, fly * big - low * (1 - fly), 0], r: [-0.30 * push * (big * 8) + 0.34 * land * (big * 8), 0, 0] }, Neck: { r: [0.12 * push - 0.16 * land, 0, 0] }, Head: { r: [0.16 * push * (big * 8) - 0.20 * land * (big * 8), 0, 0] }, EarL: { r: [-0.55 * stretch - 0.1, 0, 0.06] }, EarR: { r: [-0.55 * stretch - 0.1, 0, -0.06] }, Tail: { r: [0.3 * push, 0, 0] } };
    for (const s of ['L', 'R']) { const d = s === 'L' ? 0 : 0.03; o['Thigh' + s] = { r: [1.05 * stretch * (big * 8) - 0.75 * ss(0.62, 0.84, u - d) * (1 - ss(0.88, 1, u)), 0, 0] }; o['Shin' + s] = { r: [0.95 * stretch * (big * 8) + 0.35 * ss(0.62, 0.84, u) * (1 - ss(0.88, 1, u)), 0, 0] }; o['FrontLeg' + s] = { r: [0.55 * ss(0.02, 0.16, u) * (1 - ss(0.20, 0.34, u)) - 1.0 * ss(0.22, 0.44, u - d) * (1 - ss(0.55, 0.70, u - d)) + 0.65 * ss(0.68, 0.84, u) * (1 - ss(0.88, 1, u)), 0, 0] }; o['FrontPaw' + s] = { r: [0.5 * sin(clamp((u - 0.2) / 0.4) * Math.PI), 0, 0] }; }
    return o;
  };
  const breathe = u => { const b = sin(u * TAU * 4), look = ss(0.30, 0.38, u) * (1 - ss(0.62, 0.70, u)), tw = p => Math.exp(-(((u - p) * 34) ** 2)); return { Body: { t: [0, 0.0016 * b, 0] }, Head: { r: [0.03 * sin(u * TAU * 2) - 0.08 * look, 0.35 * look, 0] }, EarL: { r: [0.22 * tw(0.2) + 0.12 * look, 0, 0.10 * tw(0.2)] }, EarR: { r: [0.22 * tw(0.75) + 0.12 * look, 0, -0.14 * tw(0.75)] }, Tail: { r: [0.2 * tw(0.5), 0, 0] } }; };
  await make('Rabbit', {
    cell: 0.0135, melt: 0.030,
    bones: [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.14, -0.03]], ['Neck', 'Body', [0, 0.19, 0.10]], ['Head', 'Neck', [0, 0.255, 0.16]], ['EarL', 'Head', [0.026, 0.325, 0.165]], ['Tail', 'Body', [0, 0.18, -0.24]], ['FrontLegL', 'Body', [0.048, 0.125, 0.085]], ['FrontPawL', 'FrontLegL', [0.046, 0.045, 0.10]], ['ThighL', 'Body', [0.082, 0.14, -0.12]], ['ShinL', 'ThighL', [0.084, 0.032, -0.125]]],
    shapes: [egg('Body', [0, 0.165, -0.115], [0.100, 0.122, 0.145]), egg('Body', [0, 0.150, 0.045], [0.078, 0.092, 0.115]), egg('Body', [0, 0.095, -0.03], [0.066, 0.055, 0.15], 0, 'Main_Light'), rod('Neck', [0, 0.185, 0.10], [0, 0.245, 0.165], 0.060, 0.050), egg('Neck', [0, 0.165, 0.145], [0.045, 0.050, 0.035], 0, 'Main_Light'),
      egg('Head', [0, 0.285, 0.192], [0.050, 0.054, 0.074], 0.35), egg('Head', [0, 0.262, 0.244], [0.033, 0.032, 0.036], 0.2), { ...egg('Head', [0.027, 0.262, 0.222], [0.024, 0.026, 0.030]) }, { ...egg('Head', [0, 0.268, 0.282], [0.009, 0.007, 0.007], 0, 'Nose'), melt: 0.006 },
      { ...egg('EarL', [0.037, 0.395, 0.150], [0.0235, 0.088, 0.0135], -0.14), melt: 0.014 }, egg('Tail', [0, 0.185, -0.262], [0.034, 0.038, 0.034], 0, 'Main_Light'),
      rod('FrontLegL', [0.050, 0.125, 0.080], [0.046, 0.045, 0.100], 0.031, 0.018), { ...rod('FrontPawL', [0.046, 0.026, 0.098], [0.046, 0.019, 0.135], 0.018, 0.016), melt: 0.016 }, egg('ThighL', [0.080, 0.125, -0.095], [0.047, 0.090, 0.098], 0.2), { ...rod('ShinL', [0.084, 0.026, -0.130], [0.080, 0.018, 0.015], 0.023, 0.017), melt: 0.018 }],
    extra: [{ bone: 'Head', at: [0.0445, 0.299, 0.212], r: 0.0125, mat: 'Eyes_Black' }],
    clips: {
      Idle: { secs: 5, pose: breathe }, Walk: { secs: 0.62, pose: hop(0.055, 0) }, Gallop: { secs: 0.42, pose: hop(0.125, 0) },
      Eating: { secs: 3, pose: u => { const d = ss(0, 0.14, u) * (1 - ss(0.86, 1, u)), n = sin(u * TAU * 12) * d; return { Body: { r: [0.10 * d, 0, 0] }, Neck: { r: [0.75 * d, 0, 0] }, Head: { r: [0.42 * d + 0.035 * n, 0.1 * sin(u * TAU) * d, 0] }, EarL: { r: [-0.25 * d, 0, 0] }, EarR: { r: [-0.25 * d, 0, 0] }, FrontLegL: { r: [-0.10 * d, 0, 0] }, FrontLegR: { r: [-0.10 * d, 0, 0] } }; } },
      Idle_HitReact_Left: { secs: 0.35, pose: u => { const a = sin(u * Math.PI); return { Body: { r: [0.1 * a, 0, 0.22 * a], t: [0, 0.02 * a, 0] }, Head: { r: [-0.3 * a, -0.3 * a, 0] } }; } },
      Death: { secs: 0.7, pose: u => { const a = ss(0.05, 0.75, u); return { Body: { r: [0, 0, 1.45 * a], t: [0, 0.05 * sin(u * Math.PI) - 0.055 * a, 0] }, Head: { r: [0.25 * a, 0, 0.2 * a] }, EarL: { r: [-0.6 * a, 0, 0] }, EarR: { r: [-0.6 * a, 0, 0] }, ThighL: { r: [0.5 * a, 0, 0] }, ThighR: { r: [0.7 * a, 0, 0] }, FrontLegL: { r: [-0.4 * a, 0, 0] }, FrontLegR: { r: [-0.2 * a, 0, 0] } }; } }
    }
  });
}

// ---------------------------------------------------------------- walking and running on hoofs
/** the goat's and the boar's movements. FL, BL: a front and a back leg (see reach); k: the animal's size, the goat's being 1 */
function gaits(FL, BL, k, secs) {
  const legs = (o, at) => { for (const [F, s, dy, dz] of at) { const [a, b] = reach(F.hip, F.knee, F.foot, F.foot[0] + dy, F.foot[1] + dz); o[F.upper + s] = { r: [a, 0, 0] }; o[F.lower + s] = { r: [b, 0, 0] }; } return o; };
  // u: where in the step; duty: how much of it the foot is down; the foot slides back while down and swings forward in an arc
  const step = (u, duty, len, lift) => { u = (u % 1 + 1) % 1; if (u < duty) return [0, len * (0.5 - u / duty)]; const t = (u - duty) / (1 - duty); return [lift * sin(t * Math.PI), len * (-0.5 + t * t * (3 - 2 * t))]; };
  const walk = u => { const L = 0.34 * k, l = 0.09 * k, d = 0.64; return legs({ Body: { t: [0.006 * sin(u * TAU), 0.010 * cos(u * TAU * 2) - 0.012, 0], r: [0.012 * sin(u * TAU * 2), 0.025 * sin(u * TAU), 0.02 * sin(u * TAU)] }, Neck: { r: [0.05 * sin(u * TAU * 2 + 0.6), 0, 0] }, Head: { r: [0.05 * sin(u * TAU * 2 + 1.4), 0, 0] }, Tail: { r: [0.1, 0.2 * sin(u * TAU), 0] } }, [[BL, 'L', ...step(u, d, L, l)], [FL, 'L', ...step(u + 0.75, d, L, l)], [BL, 'R', ...step(u + 0.5, d, L, l)], [FL, 'R', ...step(u + 0.25, d, L, l)]]); };
  const run = u => { const L = 0.80 * k, l = 0.20 * k, d = 0.30, p = 0.16 * sin(u * TAU); return legs({ Body: { t: [0, 0.055 * sin(u * TAU + 2.2), 0], r: [p, 0, 0] }, Neck: { r: [0.16 - p * 0.9, 0, 0] }, Head: { r: [-0.05 - p * 0.4, 0, 0] }, Tail: { r: [-0.6, 0, 0] } }, [[BL, 'L', ...step(u, d, L, l)], [BL, 'R', ...step(u - 0.10, d, L, l)], [FL, 'L', ...step(u - 0.46, d, L, l)], [FL, 'R', ...step(u - 0.58, d, L, l)]].map(([F, s, y, z]) => [F, s, y, z - 0.02])); };
  return { legs, step, clips: {
    Walk: { secs: secs[0], pose: walk }, Gallop: { secs: secs[1], pose: run },
    Idle_HitReact_Left: { secs: 0.4, pose: u => { const a = sin(u * Math.PI); return legs({ Body: { r: [-0.05 * a, 0, 0.10 * a] }, Neck: { r: [-0.2 * a, -0.25 * a, 0] }, Head: { r: [-0.2 * a, 0, 0] } }, [[FL, 'L', 0.03 * a, 0], [FL, 'R', 0, 0], [BL, 'L', 0, 0], [BL, 'R', 0, 0]]); } },
    Death: { secs: 1.0, pose: u => { const a = ss(0.05, 0.30, u), b = ss(0.22, 0.85, u); return { Body: { r: [0.10 * a * (1 - b), 0, 1.50 * b], t: [0, (-0.10 * a - 0.48 * b) * k, 0] }, Neck: { r: [0.3 * a, 0, 0.25 * b] }, Head: { r: [0.2 * b, 0, 0] }, FrontLegL: { r: [-0.5 * b, 0, 0] }, FrontLegR: { r: [-0.2 * b, 0, 0] }, FrontLowerL: { r: [0.8 * a * (1 - b * 0.5), 0, 0] }, FrontLowerR: { r: [0.8 * a * (1 - b * 0.8), 0, 0] }, BackLegL: { r: [0.35 * b, 0, 0] }, BackLegR: { r: [0.1 * b, 0, 0] } }; } } } };
}

// ---------------------------------------------------------------- the mountain goat: deep chested, humped, bearded
{
  const FL = { hip: [0.66, 0.23], knee: [0.345, 0.245], foot: [0.045, 0.245], upper: 'FrontLeg', lower: 'FrontLower' }, BL = { hip: [0.68, -0.30], knee: [0.375, -0.415], foot: [0.045, -0.345], upper: 'BackLeg', lower: 'BackLower' }, M = gaits(FL, BL, 1, [1.05, 0.50]), legs = M.legs;
  const beard = [{ ...rod('Head', [0, 0.955, 0.745], [0, 0.845, 0.735], 0.030, 0.010), melt: 0.03 }];
  await make('Goat', {
    cell: 0.0235, melt: 0.085,
    bones: [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.76, -0.05]], ['Neck', 'Body', [0, 0.88, 0.33]], ['Head', 'Neck', [0, 1.04, 0.55]], ['EarL', 'Head', [0.06, 1.09, 0.545]], ['Tail', 'Body', [0, 0.86, -0.46]], ['FrontLegL', 'Body', [0.10, 0.66, 0.23]], ['FrontLowerL', 'FrontLegL', [0.10, 0.345, 0.245]], ['BackLegL', 'Body', [0.105, 0.68, -0.30]], ['BackLowerL', 'BackLegL', [0.105, 0.375, -0.415]]],
    shapes: [egg('Body', [0, 0.74, 0.20], [0.165, 0.235, 0.24]), egg('Body', [0, 0.92, 0.17], [0.085, 0.115, 0.19]), egg('Body', [0, 0.72, -0.07], [0.175, 0.20, 0.30]), egg('Body', [0, 0.76, -0.31], [0.155, 0.185, 0.19]), rod('Neck', [0, 0.85, 0.32], [0, 1.01, 0.53], 0.140, 0.085), rod('Head', [0, 1.055, 0.56], [0, 0.985, 0.765], 0.076, 0.044), ...beard, { ...egg('Head', [0, 0.990, 0.808], [0.026, 0.020, 0.012], 0, 'Nose'), melt: 0.01 },
      { ...rod('EarL', [0.060, 1.085, 0.545], [0.150, 1.105, 0.520], 0.024, 0.012), melt: 0.02 }, rod('Tail', [0, 0.85, -0.46], [0, 0.76, -0.55], 0.052, 0.024),
      rod('FrontLegL', [0.095, 0.67, 0.21], [0.10, 0.345, 0.245], 0.088, 0.048), { ...rod('FrontLowerL', [0.10, 0.345, 0.245], [0.10, 0.10, 0.245], 0.048, 0.034), melt: 0.04 }, { ...rod('FrontLowerL', [0.10, 0.060, 0.245], [0.10, 0.030, 0.258], 0.036, 0.042, 'Hooves'), melt: 0.02 },
      rod('BackLegL', [0.095, 0.70, -0.28], [0.105, 0.375, -0.415], 0.125, 0.048), { ...rod('BackLowerL', [0.105, 0.375, -0.415], [0.105, 0.10, -0.350], 0.046, 0.034), melt: 0.04 }, { ...rod('BackLowerL', [0.105, 0.060, -0.345], [0.105, 0.030, -0.332], 0.036, 0.042, 'Hooves'), melt: 0.02 }],
    extra: [{ bone: 'Head', at: [0.0655, 1.068, 0.615], r: 0.0165, mat: 'Eyes_Black' }, { bone: 'Head', pts: [[0.030, 1.105, 0.575], [0.040, 1.215, 0.560], [0.052, 1.295, 0.510], [0.062, 1.335, 0.435]], r0: 0.021, r1: 0.003, mat: 'Horn' }],
    clips: {
      Idle: { secs: 5, pose: u => { const b = sin(u * TAU * 2), look = ss(0.35, 0.45, u) * (1 - ss(0.65, 0.75, u)), tw = p => Math.exp(-(((u - p) * 30) ** 2)); return legs({ Body: { t: [0, 0.003 * b, 0] }, Neck: { r: [0.02 * b, 0.25 * look, 0] }, Head: { r: [-0.03 * b, 0.3 * look, 0] }, EarL: { r: [0, 0.5 * tw(0.2), 0.3 * tw(0.2)] }, EarR: { r: [0, -0.5 * tw(0.8), -0.3 * tw(0.8)] }, Tail: { r: [0, 0.5 * tw(0.15) - 0.5 * tw(0.2), 0] } }, [[FL, 'L', -0.003 * b, 0], [FL, 'R', -0.003 * b, 0], [BL, 'L', -0.003 * b, 0], [BL, 'R', -0.003 * b, 0]]); } },
      ...M.clips,
      Eating: { secs: 4, pose: u => { const d = ss(0, 0.16, u) * (1 - ss(0.84, 1, u)), n = sin(u * TAU * 9) * d; return legs({ Body: { r: [0.12 * d, 0, 0], t: [0, -0.02 * d, 0] }, Neck: { r: [1.05 * d, 0.1 * sin(u * TAU) * d, 0] }, Head: { r: [0.20 * d + 0.04 * n, 0, 0.03 * n] } }, [[FL, 'L', 0.06 * d, 0.10 * d], [FL, 'R', 0.06 * d, -0.05 * d], [BL, 'L', -0.02 * d, 0.02 * d], [BL, 'R', -0.02 * d, 0.02 * d]]); } }
    }
  });
}

// ---------------------------------------------------------------- the wild boar: a high, narrow wedge, all shoulders and snout
{
  const FL = { hip: [0.40, 0.21], knee: [0.205, 0.215], foot: [0.035, 0.215], upper: 'FrontLeg', lower: 'FrontLower' }, BL = { hip: [0.41, -0.29], knee: [0.225, -0.375], foot: [0.035, -0.325], upper: 'BackLeg', lower: 'BackLower' }, M = gaits(FL, BL, 0.62, [0.70, 0.36]), legs = M.legs, still = [[FL, 'L', 0, 0], [FL, 'R', 0, 0], [BL, 'L', 0, 0], [BL, 'R', 0, 0]];
  await make('Boar', {
    cell: 0.0190, melt: 0.065,
    bones: [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.48, -0.05]], ['Neck', 'Body', [0, 0.54, 0.30]], ['Head', 'Neck', [0, 0.52, 0.44]], ['EarL', 'Head', [0.070, 0.635, 0.425]], ['Tail', 'Body', [0, 0.53, -0.47]], ['FrontLegL', 'Body', [0.095, 0.40, 0.21]], ['FrontLowerL', 'FrontLegL', [0.095, 0.205, 0.215]], ['BackLegL', 'Body', [0.095, 0.41, -0.29]], ['BackLowerL', 'BackLegL', [0.095, 0.225, -0.375]]],
    shapes: [egg('Body', [0, 0.50, 0.17], [0.150, 0.215, 0.23]), egg('Body', [0, 0.60, 0.14], [0.080, 0.130, 0.22]), egg('Body', [0, 0.46, -0.08], [0.155, 0.175, 0.28]), egg('Body', [0, 0.48, -0.30], [0.130, 0.160, 0.175]), rod('Neck', [0, 0.54, 0.28], [0, 0.52, 0.42], 0.155, 0.125), rod('Head', [0, 0.535, 0.43], [0, 0.415, 0.665], 0.108, 0.048), rod('Head', [0, 0.440, 0.63], [0, 0.385, 0.745], 0.050, 0.041), { ...egg('Head', [0, 0.378, 0.768], [0.040, 0.036, 0.012], 0.3, 'Nose'), melt: 0.008 }, egg('Head', [0.055, 0.460, 0.52], [0.050, 0.065, 0.080]),
      { ...egg('EarL', [0.098, 0.685, 0.415], [0.032, 0.062, 0.016], -0.25), melt: 0.025 }, { ...rod('Tail', [0, 0.53, -0.46], [0, 0.33, -0.505], 0.022, 0.013), melt: 0.03 },
      rod('FrontLegL', [0.090, 0.42, 0.19], [0.095, 0.205, 0.215], 0.075, 0.036), { ...rod('FrontLowerL', [0.095, 0.205, 0.215], [0.095, 0.07, 0.215], 0.034, 0.027), melt: 0.03 }, { ...rod('FrontLowerL', [0.095, 0.040, 0.215], [0.095, 0.026, 0.225], 0.027, 0.033, 'Hooves'), melt: 0.015 },
      rod('BackLegL', [0.085, 0.43, -0.27], [0.095, 0.225, -0.375], 0.105, 0.037), { ...rod('BackLowerL', [0.095, 0.225, -0.375], [0.095, 0.07, -0.330], 0.034, 0.027), melt: 0.03 }, { ...rod('BackLowerL', [0.095, 0.040, -0.325], [0.095, 0.026, -0.315], 0.027, 0.033, 'Hooves'), melt: 0.015 }],
    extra: [{ bone: 'Head', at: [0.0850, 0.535, 0.520], r: 0.0135, mat: 'Eyes_Black' }, { bone: 'Head', pts: [[0.036, 0.380, 0.690], [0.066, 0.395, 0.712], [0.076, 0.440, 0.708], [0.066, 0.480, 0.690]], r0: 0.011, r1: 0.002, mat: 'Tusk' }, { bone: 'Head', pts: [[0.036, 0.392, 0.660], [0.060, 0.400, 0.672], [0.067, 0.425, 0.670]], r0: 0.009, r1: 0.002, mat: 'Tusk' }],
    clips: {
      ...M.clips,
      Idle: { secs: 5, pose: u => { const b = sin(u * TAU * 2), look = ss(0.35, 0.45, u) * (1 - ss(0.65, 0.75, u)), tw = p => Math.exp(-(((u - p) * 30) ** 2)); return legs({ Body: { t: [0, 0.002 * b, 0] }, Neck: { r: [0.02 * b + 0.05, 0.18 * look, 0] }, Head: { r: [-0.03 * b - 0.10 * look, 0.2 * look, 0] }, EarL: { r: [0, 0.5 * tw(0.2), 0.3 * tw(0.2)] }, EarR: { r: [0, -0.5 * tw(0.8), -0.3 * tw(0.8)] }, Tail: { r: [0, 0, 0.6 * tw(0.4) - 0.6 * tw(0.46) + 0.5 * tw(0.52)] } }, still); } },
      Eating: { secs: 4, pose: u => { const d = ss(0, 0.16, u) * (1 - ss(0.84, 1, u)), n = sin(u * TAU * 7) * d; return legs({ Neck: { r: [0.42 * d, 0.12 * sin(u * TAU * 2) * d, 0] }, Head: { r: [0.30 * d + 0.07 * n, 0, 0] } }, still); } },
      // head down, then a hook upwards with the tusks (the game bites 0.40 s in)
      Attack: { secs: 0.75, pose: u => { const a = ss(0, 0.35, u) * (1 - ss(0.40, 0.55, u)), h = ss(0.42, 0.55, u) * (1 - ss(0.65, 1, u)); return legs({ Body: { t: [0, -0.02 * a, 0.05 * h - 0.05 * a], r: [0.06 * a - 0.08 * h, 0, 0] }, Neck: { r: [0.35 * a - 0.18 * h, 0, 0.2 * h] }, Head: { r: [0.25 * a - 0.30 * h, 0.15 * h, 0.2 * h] } }, [[FL, 'L', 0.02 * a, 0.05 * a], [FL, 'R', 0.02 * a, 0.05 * a], [BL, 'L', 0, 0.04 * a], [BL, 'R', 0, 0.04 * a]]); } }
    }
  });
}

// ---------------------------------------------------------------- the scorpion and the Dune King
// the size and the stance of the hand-built one (src/models/scorpion.js): 1.5 m to the top of its tail
function lerp3(a, b, t) { return a.map((x, i) => x + (b[i] - x) * t); }
for (const king of [false, true]) {
  const TAIL = [[0, 0.38, -0.60]]; { let a = -0.55; for (let i = 0; i < 6; i++) { const p = TAIL[i], l = 0.30 - i * 0.010; TAIL.push([0, p[1] + cos(a) * l, p[2] + sin(a) * l]); a += 0.43; } }
  const legZ = [0.30, 0.14, -0.02, -0.18], out = [0.34, 0.12, -0.14, -0.40], bones = [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.33, 0]]], shapes = [egg('Body', [0, 0.335, 0.20], [0.245, 0.115, 0.31]), egg('Body', [0, 0.40, 0.10], [0.14, 0.075, 0.22])];
  for (let i = 0; i < 6; i++) shapes.push({ ...egg('Body', [0, 0.345 + i * 0.004, -0.06 - i * 0.105], [0.255 - i * i * 0.0045, 0.125 - i * 0.006, 0.078]), melt: 0.022 });
  for (let i = 0; i < 6; i++) { bones.push(['Tail' + (i + 1), i ? 'Tail' + i : 'Body', TAIL[i]]); const r = 0.105 - i * 0.009; shapes.push({ ...rod('Tail' + (i + 1), lerp3(TAIL[i], TAIL[i + 1], 0.20), lerp3(TAIL[i], TAIL[i + 1], 0.82), r * 0.86, r), melt: 0.030 }); }
  const E = TAIL[6], extra = []; bones.push(['Tail7', 'Tail6', E]); shapes.push({ ...egg('Tail7', [0, E[1] - 0.005, E[2] + 0.075], [0.085, 0.085, 0.125], 0.5), melt: 0.03 });
  extra.push({ bone: 'Tail7', pts: [[0, E[1] - 0.04, E[2] + 0.15], [0, E[1] - 0.07, E[2] + 0.25], [0, E[1] - 0.17, E[2] + 0.32], [0, E[1] - 0.28, E[2] + 0.31]], r0: 0.045, r1: 0.004, mat: 'Sting' });
  legZ.forEach((z, i) => {
    const n = 'ABCD'[i], hip = [0.20, 0.31, z], knee = [0.50, 0.50, z + out[i] * 0.45], foot = [0.74, 0.015, z + out[i]];
    bones.push(['Leg' + n + 'L', 'Body', hip], ['LegLow' + n + 'L', 'Leg' + n + 'L', knee]);
    shapes.push({ ...rod('Leg' + n + 'L', hip, knee, 0.050, 0.034), melt: 0.03 }, { ...rod('LegLow' + n + 'L', knee, lerp3(knee, foot, 0.52), 0.034, 0.024), melt: 0.02 }, { ...rod('LegLow' + n + 'L', lerp3(knee, foot, 0.50), foot, 0.025, 0.012), melt: 0.02 });
  });
  bones.push(['ArmL', 'Body', [0.17, 0.32, 0.42]], ['HandL', 'ArmL', [0.36, 0.35, 0.86]], ['PincerL', 'HandL', [0.43, 0.33, 1.16]]);
  shapes.push({ ...rod('ArmL', [0.17, 0.32, 0.42], [0.39, 0.39, 0.60], 0.062, 0.058), melt: 0.03 }, { ...rod('ArmL', [0.39, 0.39, 0.60], [0.37, 0.35, 0.85], 0.060, 0.066), melt: 0.03 }, { ...egg('HandL', [0.375, 0.335, 1.06], [0.115, 0.095, 0.195]), melt: 0.03 }, { ...rod('HandL', [0.31, 0.34, 1.18], [0.275, 0.335, 1.40], 0.058, 0.034), melt: 0.04 },
    { ...rod('HandL', [0.275, 0.335, 1.39], [0.335, 0.325, 1.56], 0.034, 0.012), melt: 0.02 }, { ...rod('PincerL', [0.43, 0.33, 1.18], [0.485, 0.325, 1.38], 0.048, 0.030), melt: 0.018 }, { ...rod('PincerL', [0.485, 0.325, 1.37], [0.405, 0.32, 1.55], 0.030, 0.010), melt: 0.018 });
  extra.push({ bone: 'Body', at: [0.052, 0.452, 0.36], r: 0.026, mat: 'Eyes' }, { bone: 'Body', at: [0.165, 0.392, 0.455], r: 0.017, mat: 'Eyes' });
  if (king) for (let i = 0; i <= 2; i++) extra.push({ bone: 'Body', pts: [[i * 0.085, 0.44, 0.14 - i * 0.03], [i * 0.105, 0.56, 0.10 - i * 0.03], [i * 0.135, 0.70 - i * 0.05, 0.02 - i * 0.03]], r0: 0.040, r1: 0.003, mat: 'Crown' });
  // the legs step in turns, each the opposite of its neighbours; the claws open; the tail curls
  const L = (o, u, swing, lift) => { 'ABCD'.split('').forEach((n, i) => { for (const [s, k] of [['L', 1], ['R', -1]]) { const t = (u + (i % 2 ? 0.5 : 0) + (k > 0 ? 0 : 0.5)) % 1, fwd = t < 0.6 ? 0.5 - t / 0.6 : -0.5 + (t - 0.6) / 0.4, up = t < 0.6 ? 0 : sin((t - 0.6) / 0.4 * Math.PI); o['Leg' + n + s] = { r: [0, -k * fwd * swing, k * up * lift] }; o['LegLow' + n + s] = { r: [0, 0, -k * up * lift * 0.3] }; } }); return o; };
  const tail = (o, curl, side = 0) => { for (let i = 1; i <= 7; i++) o['Tail' + i] = { r: [curl * (i < 3 ? 0.8 : 1.1), i === 1 ? side : 0, side * 0.2] }; return o; };
  const claws = (o, up, open, inward = 0) => { for (const [s, k] of [['L', 1], ['R', -1]]) { o['Arm' + s] = { r: [-up, -k * inward, 0] }; o['Hand' + s] = { r: [up * 0.4, -k * inward * 0.5, 0] }; o['Pincer' + s] = { r: [0, k * open, 0] }; } return o; };
  const crawl = (sw, li) => u => claws(tail(L({ Body: { t: [0, 0.008 * sin(u * TAU * 2), 0], r: [0, 0.03 * sin(u * TAU), 0.012 * sin(u * TAU)] } }, u, sw, li), 0.02 * sin(u * TAU * 2), 0.06 * sin(u * TAU)), 0.10, 0.10 + 0.05 * sin(u * TAU));
  await make(king ? 'DuneKing' : 'Scorpion', { cell: 0.0265, melt: 0.05, bones, shapes, extra, clips: {
    Idle: { secs: 4, pose: u => { const b = sin(u * TAU * 2), n = Math.max(0, sin(u * TAU * 3)) ** 6; return claws(tail({ Body: { t: [0, 0.006 * b, 0] } }, 0.02 * b, 0.10 * sin(u * TAU)), 0.04 * b, 0.28 * n); } },
    Walk: { secs: 0.60, pose: crawl(0.42, 0.22) }, Gallop: { secs: 0.40, pose: crawl(0.55, 0.28) },
    Attack: { secs: 0.80, pose: u => { const w = ss(0, 0.32, u) * (1 - ss(0.38, 0.50, u)), h = ss(0.38, 0.50, u) * (1 - ss(0.62, 1, u)); const o = claws(tail({ Body: { r: [-0.10 * w + 0.12 * h, 0, 0], t: [0, 0, -0.05 * w + 0.10 * h] } }, -0.10 * w), 0.25 * w - 0.05 * h, 0.50 * w - 0.05 * h, 0.22 * h - 0.2 * w); [0.62, 0.50, 0.22, 0, -0.18, -0.30, -0.25].forEach((k, i) => { o['Tail' + (i + 1)].r[0] += k * h; }); return o; } },
    Roar: { secs: 0.95, pose: u => { const a = ss(0, 0.30, u) * (1 - ss(0.75, 1, u)), n = sin(u * TAU * 6) * a; return claws(tail({ Body: { r: [-0.22 * a, 0, 0.02 * n], t: [0, 0.07 * a, 0] } }, -0.08 * a, 0.12 * n), 0.65 * a, 0.35 * a + 0.2 * n, -0.25 * a); } },
    Idle_HitReact_Left: { secs: 0.35, pose: u => { const a = sin(u * Math.PI); return claws(tail({ Body: { r: [-0.08 * a, 0.12 * a, 0.08 * a], t: [0, 0.02 * a, -0.04 * a] } }, 0.08 * a), 0.2 * a, 0.3 * a); } },
    Death: { secs: 0.9, pose: u => { const a = ss(0.05, 0.6, u), b = ss(0.3, 0.95, u), o = claws(tail({ Body: { t: [0, -0.20 * a, 0], r: [0, 0, 0.10 * b] } }, -0.20 * a, 0.3 * b), -0.10 * a, 0.2 * a, 0.3 * b); for (const n of 'ABCD') for (const [s, k] of [['L', 1], ['R', -1]]) { o['Leg' + n + s] = { r: [0, 0, k * 0.55 * a] }; o['LegLow' + n + s] = { r: [0, 0, -k * 0.9 * b] }; } return o; } }
  } });
}

// ---------------------------------------------------------------- the crab: low, wide, and quick
{
  const bones = [['Root', '', [0, 0, 0]], ['Body', 'Root', [0, 0.13, 0]]], shapes = [egg('Body', [0, 0.135, 0], [0.150, 0.048, 0.105]), egg('Body', [0, 0.158, -0.015], [0.105, 0.040, 0.080]), egg('Body', [0.095, 0.135, 0.045], [0.060, 0.032, 0.045])], Z = [0.045, 0.015, -0.020, -0.055], out = [0.085, 0.025, -0.045, -0.115];
  Z.forEach((z, i) => {
    const n = 'ABCD'[i], hip = [0.115, 0.125, z], knee = [0.215 - i * 0.004, 0.185 - i * 0.008, z + out[i] * 0.5], foot = [0.290 - i * 0.012, 0.004, z + out[i]];
    bones.push(['Leg' + n + 'L', 'Body', hip], ['LegLow' + n + 'L', 'Leg' + n + 'L', knee]); shapes.push({ ...rod('Leg' + n + 'L', hip, knee, 0.023, 0.019), melt: 0.016 }, { ...rod('LegLow' + n + 'L', knee, foot, 0.017, 0.006), melt: 0.012 });
  });
  bones.push(['ArmL', 'Body', [0.115, 0.125, 0.075]], ['HandL', 'ArmL', [0.185, 0.130, 0.145]], ['PincerL', 'HandL', [0.140, 0.142, 0.222]]);
  shapes.push({ ...rod('ArmL', [0.110, 0.125, 0.075], [0.190, 0.135, 0.130], 0.026, 0.028), melt: 0.016 }, { ...egg('HandL', [0.168, 0.130, 0.185], [0.044, 0.036, 0.058]), melt: 0.016 }, { ...rod('HandL', [0.160, 0.118, 0.225], [0.098, 0.116, 0.275], 0.021, 0.007), melt: 0.014 }, { ...rod('PincerL', [0.150, 0.150, 0.218], [0.098, 0.140, 0.272], 0.016, 0.006), melt: 0.008 }, { ...rod('Body', [0.040, 0.155, 0.090], [0.046, 0.195, 0.105], 0.010, 0.008), melt: 0.012 });
  const both2 = [['L', 1], ['R', -1]], claws = (o, up, open) => { for (const [s] of both2) { o['Arm' + s] = { r: [-up, 0, 0] }; o['Hand' + s] = { r: [-up * 0.5, 0, 0] }; o['Pincer' + s] = { r: [-open, 0, 0] }; } return o; };
  const L = (o, u, sw, li) => { 'ABCD'.split('').forEach((n, i) => { for (const [s, k] of both2) { const t = (u + (i % 2 ? 0.5 : 0) + (k > 0 ? 0 : 0.5)) % 1, f = t < 0.6 ? 0.5 - t / 0.6 : -0.5 + (t - 0.6) / 0.4, up = t < 0.6 ? 0 : sin((t - 0.6) / 0.4 * Math.PI); o['Leg' + n + s] = { r: [0, -k * f * sw, k * up * li] }; o['LegLow' + n + s] = { r: [0, 0, -k * up * li * 0.4] }; } }); return o; };
  await make('Crab', { cell: 0.0105, melt: 0.022, bones, shapes, extra: [{ bone: 'Body', at: [0.0465, 0.203, 0.107], r: 0.0125, mat: 'Eyes_Black' }], clips: {
    Idle: { secs: 4, pose: u => claws({ Body: { t: [0, 0.003 * sin(u * TAU * 2), 0] } }, 0.10 + 0.08 * sin(u * TAU * 2), 0.35 * Math.max(0, sin(u * TAU * 3)) ** 4) },
    Walk: { secs: 0.40, pose: u => claws(L({ Body: { t: [0, 0.004 * sin(u * TAU * 2), 0] } }, u, 0.5, 0.35), 0.15, 0.15) }, Gallop: { secs: 0.30, pose: u => claws(L({ Body: { t: [0, 0.004 * sin(u * TAU * 2), 0] } }, u, 0.6, 0.4), 0.25, 0.3) },
    Eating: { secs: 3, pose: u => { const n = sin(u * TAU * 4), o = claws({}, 0, 0.2); o.ArmL = { r: [-0.1 - 0.25 * Math.max(0, n), -0.35 * Math.max(0, n), 0] }; o.ArmR = { r: [-0.1 - 0.25 * Math.max(0, -n), 0.35 * Math.max(0, -n), 0] }; return o; } },
    Attack: { secs: 0.6, pose: u => { const w = ss(0, 0.4, u) * (1 - ss(0.5, 0.62, u)), h = ss(0.5, 0.62, u) * (1 - ss(0.7, 1, u)); return claws({ Body: { r: [-0.25 * w + 0.1 * h, 0, 0], t: [0, 0.015 * w, 0.05 * h] } }, 0.9 * w, 0.8 * w); } },
    Idle_HitReact_Left: { secs: 0.3, pose: u => { const a = sin(u * Math.PI); return claws({ Body: { t: [0, -0.03 * a, 0], r: [0, 0.2 * a, 0.1 * a] } }, 0.5 * a, 0.5 * a); } },
    Death: { secs: 0.6, pose: u => { const a = ss(0.05, 0.8, u), o = claws({ Body: { t: [0, 0.10 * sin(u * Math.PI) - 0.02 * a, 0], r: [0, 0, Math.PI * a] } }, -0.2 * a, 0.3 * a); for (const n of 'ABCD') for (const [s, k] of both2) { o['Leg' + n + s] = { r: [0, 0, k * 0.5 * a] }; o['LegLow' + n + s] = { r: [0, 0, -k * 1.0 * a] }; } return o; } }
  } });
}

// ---------------------------------------------------------------- Uncle Ray: a broad old bushman, checked shirt, boots, beard and hat
{
  const S = (b, a, c, r0, r1, mat, melt) => ({ ...rod(b, a, c, r0, r1, mat), ...(melt ? { melt } : {}) }), g = (b, c, r, mat, melt, tip = 0) => ({ ...egg(b, c, r, tip, mat), ...(melt ? { melt } : {}) }), fingers = [];
  [[0.056, 0.690], [0.037, 0.677], [0.018, 0.681], [0.000, 0.700]].forEach(([z, y]) => fingers.push(S('MiddleHand.L', [0.226, 0.772, z], [0.224, 0.735, z], 0.0105, 0.0098, 'Skin', 0.009), S('Fingers.L', [0.224, 0.735, z], [0.214, y, z + 0.004], 0.0098, 0.0080, 'Skin', 0.009)));
  // the hat's brim turns up at the sides and dips at the front; its crown is pinched along the top
  const brim = (c, r, s) => 0.060 * ss(0.10, 0.22, r) * c * c - 0.030 * ss(0.10, 0.22, r) * Math.max(0, s) ** 2 - 0.014 * ss(0.10, 0.22, r), HAT = [0, 1.722, 0.012];
  await make('Ray', { base: 'Man', size: 0.36877507741296717, solids: [
    { cell: 0.0185, melt: 0.055, shapes: [
      g('Torso', [0, 1.285, 0.030], [0.168, 0.155, 0.112], 'Shirt'), S('Torso', [0.0005, 1.395, 0.030], [0.150, 1.385, 0.044], 0.062, 0.060, 'Shirt'), g('Torso', [0, 1.30, -0.030], [0.135, 0.13, 0.060], 'Shirt'), g('Abdomen', [0, 1.075, 0.050], [0.152, 0.150, 0.118], 'Shirt'), g('Hips', [0, 0.960, 0.042], [0.145, 0.070, 0.106], 'Shirt'), g('Neck', [0, 1.462, 0.026], [0.072, 0.026, 0.068], 'Shirt', 0.02),
      S('UpperArm.L', [0.178, 1.380, 0.046], [0.213, 1.155, 0.006], 0.060, 0.052, 'Shirt'), g('UpperArm.L', [0.213, 1.145, 0.004], [0.057, 0.024, 0.057], 'Cuff', 0.012),
      g('Hips', [0, 0.925, 0.042], [0.160, 0.021, 0.118], 'Belt', 0.010), g('Hips', [0, 0.925, 0.160], [0.024, 0.020, 0.010], 'Buckle', 0.006), g('Hips', [0, 0.845, 0.044], [0.155, 0.090, 0.112], 'Pants'), S('UpperLeg.L', [0.085, 0.810, 0.045], [0.120, 0.490, 0.078], 0.090, 0.066, 'Pants'), S('LowerLeg.L', [0.122, 0.490, 0.078], [0.148, 0.200, -0.015], 0.066, 0.062, 'Pants'), g('LowerLeg.L', [0.149, 0.175, -0.020], [0.067, 0.026, 0.067], 'Pants', 0.015)] },
    { cell: 0.0150, melt: 0.030, shapes: [S('LowerLeg.L', [0.150, 0.200, -0.020], [0.153, 0.110, -0.042], 0.052, 0.050, 'Boots'), S('Foot.L', [0.153, 0.095, -0.045], [0.154, 0.060, -0.052], 0.050, 0.050, 'Boots'), S('Foot.L', [0.154, 0.056, -0.050], [0.162, 0.044, 0.095], 0.048, 0.041, 'Boots'), g('Foot.L', [0.158, 0.016, 0.022], [0.052, 0.016, 0.132], 'Sole', 0.008)] },
    { cell: 0.0105, melt: 0.020, shapes: [S('LowerArm.L', [0.212, 1.165, 0.004], [0.220, 1.020, 0.012], 0.042, 0.041, 'Skin'), S('LowerArm.L', [0.220, 1.020, 0.012], [0.227, 0.850, 0.026], 0.041, 0.027, 'Skin'), g('Palm.L', [0.227, 0.800, 0.030], [0.017, 0.045, 0.039], 'Skin'), S('Thumb1.L', [0.222, 0.820, 0.055], [0.212, 0.782, 0.084], 0.014, 0.012, 'Skin', 0.014), S('Thumb2.L', [0.212, 0.782, 0.084], [0.203, 0.745, 0.096], 0.012, 0.0095, 'Skin', 0.01), ...fingers] },
    { cell: 0.0088, melt: 0.024, shapes: [S('Neck', [0, 1.440, 0.012], [0, 1.560, 0.022], 0.058, 0.054, 'Skin'), g('Head', [0, 1.678, 0.016], [0.076, 0.100, 0.096], 'Skin'), g('Head', [0, 1.606, 0.050], [0.056, 0.058, 0.066], 'Skin'), g('Head', [0.036, 1.640, 0.078], [0.027, 0.023, 0.025], 'Skin'), S('Head', [0, 1.676, 0.108], [0, 1.643, 0.134], 0.0095, 0.0150, 'Skin', 0.014), g('Head', [0.013, 1.638, 0.122], [0.0095, 0.0085, 0.0100], 'Skin', 0.008),
      g('Head', [0.032, 1.696, 0.096], [0.030, 0.010, 0.016], 'Skin', 0.016), g('Head', [0.0805, 1.655, 0.006], [0.0095, 0.031, 0.019], 'Skin', 0.008), g('Head', [0.032, 1.6825, 0.104], [0.0175, 0.0050, 0.0105], 'Skin', 0.004), g('Head', [0.032, 1.6585, 0.101], [0.0165, 0.0045, 0.0100], 'Skin', 0.004), g('Head', [0, 1.5985, 0.1165], [0.020, 0.0050, 0.008], 'Lips', 0.004),
      g('Head', [0, 1.570, 0.062], [0.050, 0.042, 0.054], 'Beard', 0.014), g('Head', [0.048, 1.600, 0.050], [0.020, 0.046, 0.040], 'Beard', 0.014), S('Head', [0.006, 1.6165, 0.124], [0.040, 1.6020, 0.102], 0.0095, 0.0070, 'Beard', 0.008), g('Head', [0, 1.672, -0.022], [0.081, 0.084, 0.078], 'Hair', 0.010), S('Head', [0.017, 1.7015, 0.1105], [0.052, 1.7000, 0.092], 0.0055, 0.0040, 'Beard', 0.004)] }],
    extra: [{ bone: 'Head', at: [0.032, 1.6705, 0.0985], r: 0.0115, mat: 'Eyes_White' }, { bone: 'Head', at: [0.0325, 1.6700, 0.1070], r: 0.0064, mat: 'Eyes_Black' },
      { bone: 'Head', at0: HAT, mat: 'Hat', prof: [[0.0005, 0.100], [0.026, 0.104], [0.050, 0.112], [0.074, 0.106], [0.088, 0.085], [0.094, 0.050], [0.096, 0.020], [0.100, 0.010], [0.160, 0.004], [0.216, 0.005], [0.215, 0.000]], warp: (c, s, r, y) => [c * r * 0.94, y + (r > 0.11 ? brim(c, r, s) : y > 0.06 ? -0.020 * Math.exp(-((c * r / 0.018) ** 2)) : 0), s * r * 1.12] },
      { bone: 'Head', at0: HAT, mat: 'Hat', prof: [[0.215, 0.000], [0.160, -0.002], [0.100, 0.003], [0.085, 0.005]], warp: (c, s, r, y) => [c * r * 0.94, y + brim(c, r, s), s * r * 1.12] },
      { bone: 'Head', at0: HAT, mat: 'Band', prof: [[0.0965, 0.034], [0.0985, 0.030], [0.0995, 0.014], [0.098, 0.010]], warp: (c, s, r, y) => [c * r * 0.94, y, s * r * 1.12] }]
  });
}
