// Scout's movements.   node tools/wildlife/scout.mjs
// He is 'Shiba Inu' by Quaternius (CC0), read from game 1's folder and never changed there. He keeps the body, the fur, and Idle;
// the steps and all he does for fun are ours. His steps come from src/data/gaits.js. Out: assets/animals/Scout.glb
// A pose says how each joint is turned from standing: r: [nose down, turn left, lean] in radians, t: moved, in metres. Paws are put somewhere,
// and the legs follow.
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { resolve } from 'node:path';
import { statSync } from 'node:fs';
import { skeleton, clamp, ss, lerp, TAU, sin, cos } from './kit.mjs';
import { measure, rig, corners, MODELS } from './feet.mjs';
import { GAITS, footAt } from '../../src/data/gaits.js';

const HERE = import.meta.dirname, IN = resolve(HERE, '../../../../assets/animals/packed/ShibaInu.glb'), OUT = MODELS.Scout.file, FPS = 24, V = (...a) => new THREE.Vector3(...a);
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(IN), root = doc.getRoot(), M0 = await measure('Scout', IN), SIZE = M0.scale, DOWN = M0.base;   // SIZE: metres to one of the file's units; DOWN: what the game takes off, so his lowest paw is at 0

/* ---------- his bones, in metres, standing ---------- */
const g = rig(root); g.pose(g.clips.Idle, 0); const joints = g.nodes.map((n, i) => ({ n: n.getName(), up: g.bone[i].up, m: g.bone[i].m.clone(), i })).filter(b => !/^(RootNode|ShibaInu|Pole)/.test(b.n) && root.listSkins()[0].listJoints().includes(g.nodes[b.i]) || b.n === 'AnimalArmature');
const by = Object.fromEntries(joints.map(j => [j.n, j])), at = n => { const p = V().setFromMatrixPosition(by[n].m).multiplyScalar(SIZE); p.y -= DOWN; return p; }, SIDES = [['L', 1], ['R', -1]];
// the paws are free in this skeleton (they hang from the ground); here they hang from the legs
const UP = n => /^IKFront/.test(n) ? 'FrontLowerLeg.' + n.slice(-1) : /^IKBack/.test(n) ? 'BackLowerLeg.' + n.slice(-1) : g.nodes[by[n].up] && by[g.nodes[by[n].up].getName()] ? g.nodes[by[n].up].getName() : null;
const list = [], seen = new Set(), put = n => { if (seen.has(n)) return; const u = UP(n); if (u) put(u); seen.add(n); list.push([n, u, at(n).toArray()]); }; joints.forEach(j => put(j.n));
// (skeleton() makes a right side for every left one: these names end in .L, so it is told only what there is)
const sk = skeleton(list.map(([n, u, p]) => [n, u, p])), P = {}; for (const [s] of SIDES) { P['F' + s] = at('IKFrontLeg.' + s); P['B' + s] = at('IKBackLeg.' + s); }
/* a paw's skin, from its joint, standing: the pad, and the toes in front of it; and where the joint between them is */
const SKIN = { F: { pad: [], toes: [] }, B: { pad: [], toes: [] } }, TOE = {}; for (const [f, pad, toe] of [['F', 'IKFrontLeg.L', 'FF.L'], ['B', 'IKBackLeg.L', 'FFB.L']]) TOE[f] = at(toe).sub(at(pad));
corners(g, (p, b, w) => { const n = g.bone[b].name, m = /^(IKFrontLeg|FF|IKBackLeg|FFB)\.L$/.exec(n); if (!m || w < 0.5) return; const f = /B/.test(m[1]) ? 'B' : 'F', q = p.clone().multiplyScalar(SIZE); q.y -= DOWN; q.sub(P[f + 'L']); SKIN[f][/^FF/.test(m[1]) ? 'toes' : 'pad'].push([q.y, q.z]); }, 1);
/** how far below its joint a paw reaches when it is tipped by pitch and its toes bent back by bend */
const deep = (f, pitch, bend) => { const c = cos(pitch), s = sin(pitch), { y, z } = TOE[f], ty = y * c - z * s, a = pitch - bend, d = cos(a), e = sin(a); let lo = 0; for (const [Y, Z] of SKIN[f].pad) lo = Math.min(lo, Y * c - Z * s); for (const [Y, Z] of SKIN[f].toes) lo = Math.min(lo, ty + (Y - y) * d - (Z - z) * e); return -lo; };
const HOCK = V().subVectors(at('BackLowerLeg.L'), P.BL);

/* ---------- posing ---------- */
const add = (o, b, r, t) => { const q = o[b] = o[b] || {}, a = q.r || [0, 0, 0]; q.r = a.map((v, i) => v + (r[i] || 0)); if (t) { const c = q.t || [0, 0, 0]; q.t = c.map((v, i) => v + (t[i] || 0)); } return o; };
let short = 0;
/** a paw at (x, z), up in the air, or tipped: pitch > 0 is up on its toes. yaw: turned out. hock: how far the long bone of a back foot leans (0 as standing, -1 nearly flat);
 *  knee: which way it points */
function paw(o, leg, x, z, { up = 0, pitch = 0, yaw = 0, hock = 0, knee } = {}) {
  const f = leg[0], s = leg[1], k = s === 'L' ? 1 : -1, T = TOE[f], bend = clamp(pitch, 0, 0.9) * 0.75, y = deep(f, pitch, bend) + up, fwd = T.z - T.z * cos(pitch) - T.y * sin(pitch), a = yaw * k, X = x + sin(a) * fwd, Z = z + cos(a) * fwd;
  o[(f === 'F' ? 'FF.' : 'FFB.') + s] = { r: [-bend, 0, 0] };
  if (f === 'F') { short = Math.max(short, sk.plant(o, ['FrontUpperLeg.' + s, 'FrontLowerLeg.' + s, 'IKFrontLeg.' + s], [X, y, Z], { knee: knee || [k * 0.12, 0.1, -1], foot: [pitch, a, 0] })); return o; }
  const lean = hock + pitch * 0.6, e = new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, a, 0, 'YXZ')), H = HOCK.clone().setX(HOCK.x * k).applyQuaternion(e).add(V(X, y, Z));
  short = Math.max(short, sk.plant(o, ['BackLeg.' + s, 'BackUpperLeg.' + s, 'BackLowerLeg.' + s], H.toArray(), { knee: knee || [k * 0.12, 0.2, 1], foot: [lean, a, 0] })); o['IKBackLeg.' + s] = { r: [pitch - lean, 0, 0] }; return o;
}
/** all paws by paws(o), and the body as low as it needs to be for the legs to reach */
function reach(o, paws) { for (let i = 0; i < 10; i++) { short = 0; paws(o); if (short < 4e-4) break; add(o, 'Back', [0, 0, 0], [0, -short * 0.9 - 1e-4, 0]); } return o; }
const LEGS = ['FL', 'FR', 'BL', 'BR'], stand = (o = {}, more = {}) => reach(o, () => LEGS.forEach(l => { const m = more[l] || {}; paw(o, l, P[l].x + (m.x || 0), P[l].z + (m.z || 0), m); }));
/** the whole back: nose up (a > 0), from the hips; neck: how much of it the neck takes back */
const spine = (o, a) => { add(o, 'Torso', [-a * 0.4, 0, 0]); add(o, 'Torso2', [-a * 0.6, 0, 0]); return o; };
const neck = (o, r) => { for (const b of ['Neck1', 'Neck2', 'Neck3', 'Head']) add(o, b, r.map(v => v / 4)); return o; };
const curl = (o, a) => { for (const b of ['Torso', 'Torso2', 'Torso3']) add(o, b, [0, a / 3, 0]); return o; };
/** the tail: up (more curled over his back), and to the side */
const tail = (o, up, side = 0) => { add(o, 'Tail1', [-up, side, 0]); add(o, 'Tail2', [-up * 0.5, side * 0.8, 0]); add(o, 'Tail3', [0, side * 0.6, 0]); return o; };
/** ears: back > 0 is flat, < 0 is pricked; each side its own if you like */
const ears = (o, l, r = l) => { add(o, 'Ear1.L', [-l * 0.6, 0, -l * 0.5]); add(o, 'Ear1.R', [-r * 0.6, 0, r * 0.5]); return o; };
const breath = (o, u, n = 1, k = 1) => { const b = sin(u * n * TAU); add(o, 'Torso2', [0.012 * b * k, 0, 0]); add(o, 'Neck1', [-0.02 * b * k, 0, 0]); return b; }, ease = (u, a, b, c, d) => ss(a, b, u) * (1 - ss(c, d, u));
const mixPose = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const p = a[n] || {}, q = b[n] || {}, e = r => new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]), 'YXZ')), x = new THREE.Euler().setFromQuaternion(e(p.r).slerp(e(q.r), k), 'YXZ'); o[n] = { r: [x.x, x.y, x.z], t: [0, 1, 2].map(i => lerp((p.t || [0, 0, 0])[i], (q.t || [0, 0, 0])[i], k)) }; } return o; };

/* ---------- steps ---------- */
/** bob: up and down, twice a round; pitch: nose up and down; sway: the hips from side to side; nod: the head */
const steps = (G, { bob = 0.006, phase = 0, twist = 0.05, nod = 0.03, low = 0, wide = 1, wag = 0.2, up = 0.1 } = {}) => u => {
  const o = {}, a = (u + phase) * TAU; add(o, 'Back', [0, twist * sin(a), 0.03 * sin(a)], [0.004 * sin(a), -low + bob * cos(2 * a), 0]); add(o, 'Torso', [0, -twist * 1.6 * sin(a), -0.02 * sin(a)]); add(o, 'Torso2', [0, twist * 0.8 * sin(a), 0]); neck(o, [nod * cos(2 * a) + 0.02, 0, 0]); tail(o, up, wag * sin(a)); ears(o, 0.05 + 0.05 * cos(2 * a));
  return reach(o, () => LEGS.forEach((l, i) => { const p = ((u - G.order[i]) % 1 + 1) % 1, [h, on, t] = footAt(G, p), sw = t < 0 ? (p - G.down) / (1 - G.down) : 0, pitch = t < 0 ? 0.95 * (1 - ss(0.3, 0.95, sw)) : 0.95 * ss(0.68, 1, t) ** 1.5; paw(o, l, P[l].x * wide, P[l].z + on, { up: h, pitch: pitch * (l[0] === 'F' ? 1 : 0.7) }); }));
};
/** as fast as he can: back paws, front paws, and a moment with none on the ground. The back bends and stretches with it */
const gallop = G => u => {
  const o = {}, a = (u - 0.42) * TAU, long = cos(a), low = 0.5 + 0.5 * cos((u - 0.55) * TAU); add(o, 'Back', [-0.05 + 0.13 * long + 0.06 * sin(a), 0, 0], [0, -0.022 + 0.020 * sin(a + 0.4), 0]); add(o, 'Torso', [-0.13 * long, 0, 0]); add(o, 'Torso2', [-0.12 * long, 0, 0]); neck(o, [0.34 + 0.12 * long, 0, 0]); add(o, 'Head', [-0.20, 0, 0]); tail(o, -0.35 - 0.15 * low, 0.05 * sin(u * TAU)); ears(o, 0.55 + 0.15 * long);
  return reach(o, () => LEGS.forEach((l, i) => { const p = ((u - G.order[i]) % 1 + 1) % 1, [h, on, t] = footAt(G, p), sw = t < 0 ? (p - G.down) / (1 - G.down) : 0, pitch = t < 0 ? 1.1 * (1 - ss(0.35, 0.95, sw)) : 1.1 * ss(0.60, 1, t) ** 1.5; const was = short; paw(o, l, P[l].x * 0.8, P[l].z + (l[0] === 'F' ? 0.01 : 0.05) + on, { up: h, pitch: pitch * (l[0] === 'F' ? 1 : 0.8) }); if (t < 0) short = was; }));   // (a leg in the air may be too short: it doesn't pull him down)
};
const round = (G, way) => u => { const o = {}; curl(o, way * 0.22); neck(o, [0, way * 0.4, 0]); tail(o, 0.1, -way * 0.2); return reach(o, () => LEGS.forEach((l, i) => { const [h, on] = footAt({ ...G, go: G.turn }, u - G.order[i]), a = way * on, { x, z } = P[l]; paw(o, l, x * cos(a) + z * sin(a), z * cos(a) - x * sin(a), { up: h, pitch: 0.5 * h / G.lift, yaw: 0 }); })); };

/* ---------- down and up ---------- */
/** sitting: 1 all the way */
function sit(k = 1, { lift = 0, turn = 0 } = {}) {
  const o = {}, lean = sin(k * Math.PI); add(o, 'Back', [-0.74 * k, 0, 0], [0, -0.232 * k, 0.050 * k]); add(o, 'Torso', [0.04 * k + 0.05 * lean, 0, 0]); add(o, 'Torso2', [0.02 * k, turn * 0.2, 0]); neck(o, [0.62 * k - 0.05 * lean, turn, 0]); tail(o, -0.75 * k, 0);
  return paws4(o, k, { FL: { z: -0.045 * k, up: lift, pitch: lift ? 0.5 : 0 }, FR: { z: -0.045 * k }, back: { x: 0.030 * k, z: 0.145 * k, hock: -0.98 * k, yaw: 0.35 * k, knee: [0.55 * k + 0.12, 0.2 + 0.7 * k, 1] } });
}
function paws4(o, k, { FL = {}, FR = {}, back = {} }) { for (const l of LEGS) { const s = l[1] === 'L' ? 1 : -1, m = l === 'FL' ? FL : l === 'FR' ? FR : back; paw(o, l, P[l].x + s * (m.x || 0), P[l].z + (m.z || 0), { ...m, knee: m.knee && [m.knee[0] * s, m.knee[1], m.knee[2]] }); } return o; }
/** lying on his chest, front legs forward: 1 all the way. First the elbows, then the back (as dogs do) */
function lie(k = 1, { head = 0, side = 0 } = {}) {
  const f = ss(0, 0.62, k), b = ss(0.38, 1, k), o = {}, fall = 0.235; const nose = Math.asin(clamp((f - b) * fall / 0.36, -0.8, 0.8)); add(o, 'Back', [nose - 0.10 * b, 0, 0.10 * side * b], [0, -0.262 * b, 0]); add(o, 'Torso', [0.04 * b, 0.14 * side * b, 0]); add(o, 'Torso2', [0, 0.14 * side * b, 0]); neck(o, [-nose * 0.8 + 0.08 * k + head * 1.75, side * 0.3, 0]); if (head) add(o, 'Head', [-head * 1.0, 0, 0]); tail(o, -0.95 * b, 0.55 * side * b);
  return paws4(o, k, { FL: { z: 0.135 * f, x: 0.004, knee: [0.5, 0.4 + 0.2 * f, -1] }, FR: { z: 0.120 * f, x: 0.004, knee: [0.5, 0.4 + 0.2 * f, -1] }, back: { x: 0.045 * b, z: 0.075 * b, hock: -0.95 * b, yaw: 0.22 * b, knee: [0.55 * b + 0.12, 0.2 + 0.6 * b, 1] } });
}

/* ---------- all of it ---------- */
const G = GAITS.Scout, wag = (u, n, a = 0.55) => a * sin(u * n * TAU);
const CLIPS = {
  Walk: { secs: G.Walk.secs, pose: steps(G.Walk, { bob: 0.005, phase: 0.1, nod: 0.05, wag: 0.18, up: 0.05 }) }, Trot: { secs: G.Trot.secs, fps: 30, pose: steps(G.Trot, { bob: 0.012, phase: 0.12, twist: 0.03, nod: 0.02, low: -0.004, wag: 0.12, up: 0.18 }) },
  Gallop: { secs: G.Gallop.secs, fps: 40, pose: gallop(G.Gallop) },
  TurnL: { secs: G.Turn.secs, pose: round(G.Turn, 1) }, TurnR: { secs: G.Turn.secs, pose: round(G.Turn, -1) },
  /* here you are: the tail goes round, and the back half goes with it */
  Wag: { secs: 1.6, pose: u => { const w = sin(u * 4 * TAU), o = {}; add(o, 'Back', [0, 0.07 * w, 0], [0.008 * w, 0, 0]); add(o, 'Torso', [0, -0.12 * w, 0]); neck(o, [-0.14 + 0.03 * sin(u * TAU * 2), 0.05 * w, 0]); tail(o, 0.15, 0.75 * w); ears(o, 0.35); return stand(o); } },
  SitDown: { secs: 0.9, once: 1, pose: u => sit(ss(0, 1, u)) }, SitUp: { secs: 0.8, once: 1, pose: u => sit(1 - ss(0, 1, u)) },
  Sit: { secs: 4, fps: 12, pose: u => { const o = sit(1, { turn: 0.22 * sin(u * TAU) }); breath(o, u, 3, 1.6); tail(o, 0, wag(u, 2, 0.25)); ears(o, 0.12 * ease(u, 0.3, 0.33, 0.36, 0.4), 0.25 * ease(u, 0.7, 0.73, 0.76, 0.8)); return o; } },
  /* he leans on you */
  Lean: { secs: 4, fps: 12, pose: u => { const o = sit(1); add(o, 'Back', [0, 0, 0.10]); add(o, 'Torso2', [0, 0, 0.16]); neck(o, [-0.5, 0.25, 0.30 + 0.05 * sin(u * TAU)]); breath(o, u, 3, 1.6); tail(o, 0, wag(u, 6, 0.4)); ears(o, 0.5); return o; } },
  LieDown: { secs: 1.2, once: 1, pose: u => lie(ss(0, 1, u)) }, LieUp: { secs: 1.0, once: 1, pose: u => lie(1 - ss(0, 1, u)) },
  Lie: { secs: 5, fps: 10, pose: u => { const o = lie(1, { side: 0.4 }); neck(o, [0, 0.30 * sin(u * TAU), 0]); breath(o, u, 3, 1.6); tail(o, 0, wag(u, 2, 0.15)); ears(o, 0.2 * ease(u, 0.5, 0.52, 0.56, 0.6), 0.1); return o; } },
  /* chin on his paws. Now and then an ear */
  Sleep: { secs: 6, fps: 10, pose: u => { const o = lie(1, { head: 1, side: 1 }); breath(o, u, 2, 2.6); ears(o, 0.45, 0.45 - 0.3 * ease(u, 0.62, 0.64, 0.66, 0.7)); return o; } },
  /* the nose along the ground */
  Sniff: { secs: 3.2, fps: 16, pose: u => { const o = {}, s = sin(u * TAU); spine(o, -0.34); neck(o, [1.95 + 0.03 * sin(u * TAU * 9), 0.45 * s, 0]); add(o, 'Head', [-0.45, 0, 0]); tail(o, 0.1, wag(u, 3, 0.3)); ears(o, -0.1); return stand(o, { FL: { z: 0.06 }, FR: { z: 0.02 } }); } },
  /* a stretch: the front down, the back up; then on, with the back legs behind */
  Stretch: { secs: 3.4, once: 1, fps: 16, pose: u => { const a = ease(u, 0.02, 0.24, 0.44, 0.60), b = ease(u, 0.52, 0.68, 0.80, 0.97), o = {}; add(o, 'Back', [0.52 * a - 0.10 * b, 0, 0], [0, 0.006 * a - 0.03 * b, 0.02 * b]); add(o, 'Torso', [-0.05 * a + 0.05 * b, 0, 0]); neck(o, [-0.85 * a - 0.35 * b, 0, 0]); tail(o, 0.25 * a, 0); ears(o, 0.4 * a); return stand(o, { FL: { z: 0.13 * a }, FR: { z: 0.13 * a }, BL: { z: -0.10 * b, pitch: 0.4 * b }, BR: { z: -0.02 * b } }); } },
  /* come and play */
  Bow: { secs: 1.8, once: 1, pose: u => { const a = ease(u, 0.02, 0.18, 0.80, 0.97), h = ease(u, 0.02, 0.18, 0.80, 0.97) * 0.012 * Math.abs(sin(u * TAU * 3)), o = {}; add(o, 'Back', [0.62 * a, 0, 0], [0, 0.004 * a - h, -0.01 * a]); neck(o, [-1.0 * a, 0.15 * sin(u * TAU * 2) * a, 0]); tail(o, 0.4 * a, wag(u, 9, 0.8) * a); ears(o, -0.15 * a); return stand(o, { FL: { z: 0.12 * a, x: 0.02 * a }, FR: { z: 0.12 * a, x: -0.02 * a } }); } },
  /* water out of the coat: from the nose back to the tail */
  Shake: { secs: 1.5, once: 1, fps: 30, pose: u => { const k = d => ease(u, 0.04 + d, 0.16 + d, 0.72 + d, 0.88 + d) * sin((u * 1.5 - d * 0.6) * 7.5 * TAU), o = {}; neck(o, [0.25 * ease(u, 0, 0.12, 0.8, 0.95), 0, 1.0 * k(0)]); for (const [b, d, a] of [['Torso3', 0.03, 0.14], ['Torso2', 0.05, 0.14], ['Torso', 0.07, 0.14]]) add(o, b, [0, 0, a * k(d)]); add(o, 'Back', [0, 0, 0.16 * k(0.10)], [0, -0.012 * ease(u, 0, 0.1, 0.8, 0.95), 0]); tail(o, 0, 0.9 * k(0.12)); for (const s of 'LR') add(o, 'Ear1.' + s, [0, 0, 0.7 * k(-0.02)]); return stand(o, { FL: { x: 0.015 }, FR: { x: -0.015 }, BL: { x: 0.015 }, BR: { x: -0.015 } }); } },
  /* behind the ear with a back foot */
  Scratch: { secs: 2.6, once: 1, fps: 30, pose: u => { const k = ease(u, 0.05, 0.24, 0.80, 0.97), w = sin(u * 2.6 * 6 * TAU), o = sit(1); add(o, 'Torso', [0, -0.10 * k, 0.16 * k]); neck(o, [0.95 * k, 0.30 * k, 0.65 * k]); ears(o, 0.4 * k, 0); const p = sk.at(o), ear = V().setFromMatrixPosition(p['Neck2']); paw(o, 'BL', lerp(P.BL.x + 0.03, ear.x + 0.075, k), lerp(P.BL.z + 0.145, ear.z - 0.02, k), { up: k * (ear.y - 0.07 + 0.022 * w), pitch: 0.9 * k, hock: lerp(-0.98, 0.5, k), yaw: 0.35 - 0.1 * k, knee: [0.9, 0.6, 0.6] }); return o; } },
  /* one bark: the chest goes with it */
  Bark: { secs: 0.7, once: 1, fps: 30, pose: u => { const b = ease(u, 0.18, 0.30, 0.36, 0.60), r = ease(u, 0, 0.16, 0.20, 0.32), o = {}; add(o, 'Back', [-0.03 * b, 0, 0], [0, 0, 0.012 * b - 0.012 * r]); spine(o, 0.10 * b); neck(o, [0.12 * r - 0.42 * b, 0, 0]); tail(o, 0.2, 0.2 * b); ears(o, -0.2); return stand(o); } },
  /* low, stiff and slow, ears flat: a croc */
  Growl: { secs: 2.4, fps: 16, pose: u => { const o = {}, q = 0.010 * sin(u * TAU * 14); add(o, 'Back', [0.10, 0, 0], [0, -0.022, -0.020]); neck(o, [0.75 + q, 0.06 * sin(u * TAU), 0]); add(o, 'Head', [-0.45, 0, 0]); tail(o, -0.55, 0.04 * sin(u * TAU)); ears(o, 0.95); return stand(o, { FL: { z: 0.02 }, FR: { z: -0.03 } }); } },
  /* digging: one front paw, then the other, and the nose in the hole */
  Dig: { secs: 0.44, fps: 30, pose: u => { const o = {}; add(o, 'Back', [0.30, 0, 0.04 * sin(u * TAU)], [0, -0.004 + 0.006 * cos(u * TAU * 2), 0]); add(o, 'Torso', [0.10, 0.05 * sin(u * TAU), 0]); neck(o, [0.25, 0.05 * sin(u * TAU), 0]); tail(o, 0.4, 0.35 * sin(u * TAU)); ears(o, 0.1); const m = {}; for (const [l, d] of [['FL', 0], ['FR', 0.5]]) { const p = (u + d) % 1; m[l] = p < 0.5 ? { z: lerp(0.14, -0.06, p / 0.5), up: 0 , pitch: 0.7 * p / 0.5 } : { z: lerp(-0.06, 0.14, ss(0.5, 1, p)), up: 0.075 * sin((p - 0.5) * TAU), pitch: 0.7 * (1 - ss(0.5, 1, p)) }; } return stand(o, m); } },
  /* he picks something up, or puts it down in front of you */
  Pick: { secs: 1.0, once: 1, pose: u => { const k = ease(u, 0.04, 0.40, 0.56, 0.95), o = {}; add(o, 'Back', [0.16 * k, 0, 0]); spine(o, -0.30 * k); neck(o, [1.80 * k, 0, 0]); add(o, 'Head', [-0.2 * k, 0, 0]); tail(o, 0.2 * k, wag(u, 3, 0.4)); return stand(o, { FL: { z: 0.05 * k }, FR: { z: 0.02 * k } }); } },
  /* what did you say? */
  Tilt: { secs: 2.2, once: 1, fps: 16, pose: u => { const k = ease(u, 0.05, 0.18, 0.40, 0.50), j = ease(u, 0.50, 0.62, 0.82, 0.96), o = sit(1); neck(o, [-0.12 * (k + j), 0, 0.42 * k - 0.42 * j]); add(o, 'Head', [0, 0, 0.18 * k - 0.18 * j]); ears(o, -0.25); tail(o, 0, wag(u, 3, 0.3)); return o; } }
};

/* ---------- into the file ---------- */
for (const a of root.listAnimations()) if (a.getName() !== 'Idle') { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); }   // (his old walk and gallop slid, 16 and 7 cm; and nobody fights here)
const buf = root.listBuffers()[0], acc = (type, a) => doc.createAccessor().setType(type).setArray(new Float32Array(a)).setBuffer(buf), K = new THREE.Matrix4().makeScale(SIZE, SIZE, SIZE).premultiply(new THREE.Matrix4().makeTranslation(0, -DOWN, 0)), Ki = K.clone().invert();
const inner = joints.filter(j => j.n !== 'AnimalArmature'), parent = j => g.nodes[j.up].getName();
const local = pose => {
  const W = sk.at(pose), D = {}, out = {}; for (const j of joints) D[j.n] = W[j.n].clone().multiply(new THREE.Matrix4().makeTranslation(...sk.B[j.n].p.toArray().map(v => -v)));
  const now = n => by[n] ? Ki.clone().multiply(D[n]).multiply(K).multiply(by[n].m) : g.bone[g.nodes.findIndex(q => q.getName() === n)].m;
  for (const j of inner) { const t = V(), q = new THREE.Quaternion(), s = V(); now(parent(j)).clone().invert().multiply(now(j.n)).decompose(t, q, s); out[j.n] = { t, q }; } return out;
};
for (const [name, { secs, pose, fps = FPS }] of Object.entries(CLIPS)) {
  const n = Math.max(2, Math.round(secs * fps)), times = acc('SCALAR', Array.from({ length: n + 1 }, (_, i) => i / n * secs)), frames = Array.from({ length: n + 1 }, (_, i) => local(pose(i / n))), A = doc.createAnimation(name);
  const channel = (b, path, type, a) => { const s = doc.createAnimationSampler().setInput(times).setOutput(acc(type, a)); A.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(g.nodes[by[b].i]).setTargetPath(path).setSampler(s)); };
  for (const b in frames[0]) { let was = null; channel(b, 'rotation', 'VEC4', frames.flatMap(f => { const q = f[b].q; if (was && q.dot(was) < 0) q.set(-q.x, -q.y, -q.z, -q.w); was = q; return q.toArray(); })); if (/^(Back|IK.*)$/.test(b) || /^IK/.test(b)) channel(b, 'translation', 'VEC3', frames.flatMap(f => f[b].t.toArray())); }
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(OUT, doc); console.log((statSync(OUT).size / 1024).toFixed(0) + ' KB', Object.keys(CLIPS).join(' '));
