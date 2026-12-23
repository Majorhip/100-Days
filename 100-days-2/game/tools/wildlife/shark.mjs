// The sharks' movements.   node tools/wildlife/shark.mjs
// The shark is 'Shark' by Quaternius (CC0), read from game 1's folder and never changed there. It keeps the body, the skin and the skeleton; every movement is
// ours: a wave that runs back along it, wider and quicker when it hurries [71], its head swinging a little the other way. Out: assets/animals/Shark.glb
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { resolve } from 'node:path';
import { statSync } from 'node:fs';
import { skeleton, ss, TAU, sin, cos } from './kit.mjs';
import { measure, rig, MODELS } from './feet.mjs';

const IN = resolve(import.meta.dirname, '../../../../assets/animals/packed/Shark.glb'), OUT = MODELS.Shark.file, FPS = 24, V = (...a) => new THREE.Vector3(...a);
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(IN), root = doc.getRoot(), M0 = await measure('Shark', IN), SIZE = M0.scale, DOWN = M0.base;

/* its joints where the skin was made: there it is straight */
const g = rig(root); g.pose(null, 0); const skin = root.listSkins()[0], held = skin.listJoints(), ib = skin.getInverseBindMatrices(), bind = i => new THREE.Matrix4().fromArray(ib.getElement(i, [])), first = held.findIndex(n => n.getName() === 'Root'), world = g.bone[g.nodes.indexOf(held[first])].m.clone().multiply(bind(first));   // ('Root' never moves, so it says where the skin's own space is)
const by = {}; held.forEach((n, i) => { const k = g.nodes.indexOf(n), b = g.bone[k]; by[n.getName()] = { n: n.getName(), i: k, up: b.up, now: b.m.clone(), m: world.clone().multiply(bind(i).invert()) }; });
const names = Object.keys(by), at = n => { const p = V().setFromMatrixPosition(by[n].m).multiplyScalar(SIZE); p.y -= DOWN; return p; }, UP = { Abdomen: 'Mid', Center: 'Mid', Root: 'Mid' };
if (process.argv.includes('--where')) for (const n of names) console.log(n, at(n).toArray().map(v => v.toFixed(3)).join(' '), 'under', g.nodes[by[n].up] && g.nodes[by[n].up].getName());
const mid = at('Abdomen').add(at('Center')).multiplyScalar(0.5), list = [['Mid', '', mid.toArray()]], done = new Set(['Mid']); const put = n => { if (done.has(n)) return; const u = UP[n] || g.nodes[by[n].up].getName(); if (u !== 'Mid') put(u); done.add(n); list.push([n, u, at(n).toArray()]); }; names.filter(n => n !== 'SharkArmature').forEach(put);
const sk = skeleton(list);

/* ---------- posing ---------- r: [nose down, turn left, lean]. The tail joints turn the back of it, so a turn left there takes the tail to the right */
const add = (o, b, r, t) => { const q = o[b] = o[b] || {}, a = q.r || [0, 0, 0]; q.r = a.map((v, i) => v + (r[i] || 0)); if (t) { const c = q.t || [0, 0, 0]; q.t = c.map((v, i) => v + (t[i] || 0)); } return o; };
const TAIL = [['Abdomen', 0.10, 0.2], ['Tail1', 0.20, 0.8], ['Tail2', 0.28, 1.5], ['Tail3', 0.34, 2.2], ['Tail4', 0.42, 3.0]];
/** the wave: q how far round, a how big */
const wave = (o, q, a) => { for (const [b, k, late] of TAIL) add(o, b, [0, k * a * sin(q - late), 0]); add(o, 'Mid', [0, -0.07 * a * sin(q + 0.5), 0.05 * a * sin(q - 0.6)]); add(o, 'Neck', [0, -0.10 * a * sin(q + 0.2), 0]); add(o, 'Head', [0, -0.08 * a * sin(q), 0]); return o; };
/** side fins: up (or down), and swept back */
const fins = (o, up, back = 0) => { add(o, 'Fin1.L', [0, back * 0.6, up]); add(o, 'Fin1.R', [0, -back * 0.6, -up]); add(o, 'Fin2.L', [0, back * 0.4, up * 0.6]); add(o, 'Fin2.R', [0, -back * 0.4, -up * 0.6]); return o; };
/** the whole of it bent to one side: k > 0 is left */
const bend = (o, k) => { add(o, 'Neck', [0, 0.20 * k, 0]); add(o, 'Head', [0, 0.16 * k, 0]); for (const [b] of TAIL) add(o, b, [0, -0.13 * k, 0]); add(o, 'Mid', [0, 0, -0.20 * k]); return o; };
const gills = (o, u, n) => add(o, 'LowerJaw', [0.10 * Math.max(0, sin(u * n * TAU)) ** 0.7, 0, 0]);
const turn = k => ({ secs: 2.2, pose: u => gills(fins(bend(wave({}, u * TAU * 2, 0.55), k), 0.02), u, 2) });

const CLIPS = {
  /* standing still in the water, or nearly */
  Idle: { secs: 3.2, pose: u => gills(fins(wave({ Mid: { t: [0, 0.006 * sin(u * TAU), 0] } }, u * TAU, 0.34), 0.04 * sin(u * TAU)), u, 2) },
  Swim: { secs: 1.3, pose: u => fins(wave({}, u * TAU, 0.56), 0.02 * sin(u * TAU)) },
  Fast: { secs: 0.46, fps: 40, pose: u => fins(wave({}, u * TAU, 0.78), 0.04, 0.25) },
  Glide: { secs: 4, pose: u => fins(wave({}, u * TAU, 0.14), 0.03 + 0.03 * sin(u * TAU)) },
  TurnL: turn(1), TurnR: turn(-1),
  /* asleep on its belly: the mouth opens and shuts, because a whitetip can pump water over its gills without swimming [31] */
  Rest: { secs: 5.4, pose: u => { const o = gills({}, u, 3); fins(o, -0.16, 0.1); add(o, 'Tail3', [0, 0.05 + 0.03 * sin(u * TAU), 0]); add(o, 'Tail4', [0, 0.08 + 0.04 * sin(u * TAU - 0.6), 0]); add(o, 'Tail2', [0, 0.04, 0]); add(o, 'Head', [0.01 * sin(u * 3 * TAU), 0, 0]); return o; } },
  /* caught in something: it throws itself from side to side */
  Thrash: { secs: 0.5, fps: 40, pose: u => { const o = wave({}, u * TAU, 1.5); add(o, 'Mid', [0.06 * sin(u * TAU * 2), 0.16 * sin(u * TAU), 0.30 * sin(u * TAU + 1)]); add(o, 'LowerJaw', [0.35, 0, 0]); return fins(o, 0.2 * sin(u * TAU)); } }
};

/* ---------- into the file ---------- */
for (const a of root.listAnimations()) { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); }
const buf = root.listBuffers()[0], acc = (type, a) => doc.createAccessor().setType(type).setArray(new Float32Array(a)).setBuffer(buf), K = new THREE.Matrix4().makeScale(SIZE, SIZE, SIZE).premultiply(new THREE.Matrix4().makeTranslation(0, -DOWN, 0)), Ki = K.clone().invert(), inner = names.filter(n => n !== 'SharkArmature' && !/_end$/.test(n));
const local = pose => {
  const W = sk.at(pose), D = {}, out = {}; for (const n of names) if (W[n]) D[n] = W[n].clone().multiply(new THREE.Matrix4().makeTranslation(...sk.B[n].p.toArray().map(v => -v)));
  const now = n => D[n] ? Ki.clone().multiply(D[n]).multiply(K).multiply(by[n].m) : g.bone[g.nodes.findIndex(q => q.getName() === n)].m;
  for (const n of inner) { const t = V(), q = new THREE.Quaternion(), s = V(); now(g.nodes[by[n].up].getName()).clone().invert().multiply(now(n)).decompose(t, q, s); out[n] = { t, q }; } return out;
};
for (const [name, { secs, pose, fps = FPS }] of Object.entries(CLIPS)) {
  const n = Math.max(2, Math.round(secs * fps)), times = acc('SCALAR', Array.from({ length: n + 1 }, (_, i) => i / n * secs)), frames = Array.from({ length: n + 1 }, (_, i) => local(pose(i / n))), A = doc.createAnimation(name);
  const channel = (b, path, type, a) => { const s = doc.createAnimationSampler().setInput(times).setOutput(acc(type, a)); A.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(g.nodes[by[b].i]).setTargetPath(path).setSampler(s)); };
  for (const b in frames[0]) { let was = null; channel(b, 'rotation', 'VEC4', frames.flatMap(f => { const q = f[b].q; if (was && q.dot(was) < 0) q.set(-q.x, -q.y, -q.z, -q.w); was = q; return q.toArray(); })); channel(b, 'translation', 'VEC3', frames.flatMap(f => f[b].t.toArray())); }
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(OUT, doc); console.log((statSync(OUT).size / 1024).toFixed(0) + ' KB', Object.keys(CLIPS).join(' '));
