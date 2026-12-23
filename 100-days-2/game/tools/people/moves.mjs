// How the people of the town move. Their skeleton is 'Man' by Quaternius (CC0), and he only stood and clapped; everything here is ours.
//   addMoves(doc): puts these movements into the file that people.mjs is making. Their steps come from src/data/gaits.js.
// A pose says how each joint is turned, from standing with the arms hanging: r: [nod forward, turn left, lean] in radians, t: moved, in
// metres. Feet and hands can also be put somewhere, and the legs and arms follow.
import * as THREE from 'three';
import { skeleton, clamp, ss, lerp, TAU, sin, cos } from '../wildlife/kit.mjs';
import { GAITS, footAt } from '../../src/data/gaits.js';

const SIZE = 0.36877507741296717, LR = [['L', 1], ['R', -1]], FPS = 20, V = (...a) => new THREE.Vector3(...a);
/* the ankle isn't a joint of theirs (the foot hangs from the ground, not from the leg), so it is made up here: above the heel */
const ANKLE = 0.085, TOE = 0.178, HEEL = -0.035;

/** one skeleton in metres, with the bones' own names, and what turns its poses into the file's numbers */
function man(doc) {
  const nodes = Object.fromEntries(doc.getRoot().listNodes().map(n => [n.getName(), n])), joints = doc.getRoot().listSkins()[0].listJoints(), bind = {}; for (const j of joints) bind[j.getName()] = new THREE.Matrix4().fromArray(j.getWorldMatrix());
  const at = n => V().setFromMatrixPosition(bind[n]).multiplyScalar(SIZE), up = n => { for (const j of joints) if (j.listChildren().includes(nodes[n])) return j.getName(); return null; }, list = [];
  for (const j of joints) { const n = j.getName(); if (/^(Foot|PoleTarget)/.test(n)) continue; list.push([n, up(n), at(n).toArray()]); }
  for (const [s] of LR) { const f = at('Foot.' + s); list.push(['Ankle.' + s, 'LowerLeg.' + s, [f.x, ANKLE, f.z]]); }
  const sk = skeleton(list), feet = Object.fromEntries(LR.map(([s]) => [s, at('Foot.' + s)]));
  return { sk, bind, joints, feet, up };
}
let M = null, short = 0;   // short: by how much a leg could not reach its foot
/* ---------- putting feet and hands somewhere ---------- */
/** a foot flat on the ground at (x, z), or up in the air, or tipped: pitch > 0 is up on its toes, < 0 on its heel. yaw: the toes point out */
function foot(o, s, x, z, { up = 0, pitch = 0, yaw = 0 } = {}) {
  const k = s === 'L' ? 1 : -1, piv = pitch > 0 ? TOE : HEEL, y = ANKLE * cos(pitch) + (pitch > 0 ? TOE * sin(pitch) : -HEEL * -sin(pitch)) + up, f = piv + (pitch > 0 ? -TOE * cos(pitch) + ANKLE * sin(pitch) : -HEEL * cos(pitch) + ANKLE * sin(pitch)), a = k * yaw;
  short = Math.max(short, M.sk.plant(o, ['UpperLeg.' + s, 'LowerLeg.' + s, 'Ankle.' + s], [x + sin(a) * f, y, z + cos(a) * f], { knee: [sin(a) * 0.9 + k * 0.05, 0, 1], foot: [pitch, a, 0] })); return o;
}
/** both feet by feet(o), and the hips as low as they need to be for the legs to reach */
function reach(o, feet) { for (let i = 0; i < 8; i++) { short = 0; feet(o); if (short < 5e-4) break; add(o, 'Body', [0, 0, 0], [0, -short * 1.1 - 2e-4, 0]); } return o; }
/** a hand at [x, y, z] (metres, in front of somebody standing at 0). elbow: which way it points; turn: how the palm is turned on the wrist */
function hand(o, s, to, { elbow, turn = [0, 0, 0], roll } = {}) {
  const k = s === 'L' ? 1 : -1; M.sk.plant(o, ['UpperArm.' + s, 'LowerArm.' + s, 'Palm.' + s], to, { knee: elbow || [k * 0.6, -0.7, -0.5] }); o['Palm.' + s] = { r: turn }; if (roll) o['LowerArm.' + s].r = twist(o['LowerArm.' + s].r, k * roll); return o;
}
/** turned about its own length as well (an arm: the length hangs down) */
const twist = (r, a) => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a)), 'YXZ'); return [e.x, e.y, e.z]; };
/** fingers: 0 open, 1 a fist */
const grip = (o, s, k) => { o['MiddleHand.' + s] = { r: [0, 0, (s === 'L' ? -1 : 1) * 0.9 * k] }; o['Fingers.' + s] = { r: [0, 0, (s === 'L' ? -1 : 1) * 1.2 * k] }; return o; };
const add = (o, b, r, t) => { const q = o[b] = o[b] || {}, a = q.r || [0, 0, 0]; q.r = a.map((v, i) => v + (r[i] || 0)); if (t) { const c = q.t || [0, 0, 0]; q.t = c.map((v, i) => v + (t[i] || 0)); } return o; };
/** standing: weight 1 is all on the left foot, -1 on the right */
function stand(o = {}, { weight = 0, wide = 0.115, low = -0.022, out = 0.18, zl = 0, zr = 0 } = {}) {
  add(o, 'Body', [0, 0, 0.05 * weight], [0.045 * weight, -low - 0.012 * Math.abs(weight), 0]); add(o, 'Abdomen', [0, 0, -0.055 * weight]);
  return reach(o, () => { foot(o, 'L', wide, -0.03 + zl, { yaw: out }); foot(o, 'R', -wide, -0.03 + zr, { yaw: out }); });
}
/** the arms hanging, a little bent, moving with the breath */
const hang = (o, b = 0, bend = 0.22) => { for (const [s, k] of LR) { add(o, 'UpperArm.' + s, [0.05 - 0.01 * b, 0, k * (0.04 + 0.012 * b)]); add(o, 'LowerArm.' + s, [-bend, 0, 0]); grip(o, s, 0.22); } return o; };
const breath = (o, u, n = 1, k = 1) => { const b = sin(u * n * TAU); add(o, 'Torso', [-0.014 * b * k, 0, 0]); add(o, 'Head', [0.010 * b * k, 0, 0]); return b; };

/* ---------- walking ---------- */
/** o: drop: how low the hips ride; bob, sway, list, turn: how far the hips go up and down, sideways, tip and twist; arms: how far they swing;
 *  bend: the elbows; lean: the back; nod: the head; wide: how far apart the feet; push: how far up on the toes; extra(pose, u): what else */
const walk = (g, { drop = 0, bob = 0.017, sway = 0.022, list = 0.05, turn = 0.10, arms = 0.27, bend = 0.24, lean = 0.05, nod = 0, wide = 0.085, push = 0.62, out = 0.10, heel = 0.30, extra } = {}) => u => {
  const o = {}, mid = g.down / 2, a = (u - mid) * TAU, c = cos(a), step = cos((u - 0.02) * TAU);   // c: 1 on the left foot, -1 on the right; step: 1 with the left foot in front
  add(o, 'Body', [lean * 0.4, -turn * step, list * c], [sway * c, -drop + bob * cos(2 * a), 0]);
  add(o, 'Abdomen', [lean * 0.4, turn * step * 0.7, -list * c * 0.7]); add(o, 'Torso', [lean * 0.4, turn * step * 0.9, -list * c * 0.5]); add(o, 'Neck', [-lean * 0.5 + nod * 0.4, -turn * step * 0.3, 0]); add(o, 'Head', [-lean * 0.6 + nod * 0.6 - 0.012 * cos(2 * a), -turn * step * 0.3, 0.2 * list * c]);
  reach(o, () => LR.forEach(([s, k], i) => {
    const p = ((u - g.order[i]) % 1 + 1) % 1, [up, on, t] = footAt(g, p), sw = t < 0 ? (p - g.down) / (1 - g.down) : 0;
    const pitch = t < 0 ? lerp(push * (1 - ss(0.05, 0.6, sw)) + 0.10 * sin(sw * Math.PI), -heel, ss(0.45, 0.95, sw)) : t < 0.13 ? -heel * (1 - ss(0, 0.13, t)) : push * ss(0.62, 1.0, t);
    foot(o, s, k * wide, -0.03 + on, { up, pitch, yaw: out });
  }));
  LR.forEach(([s, k]) => {
    const f = k * step; add(o, 'UpperArm.' + s, [0.03 + arms * f * (f > 0 ? 0.8 : 1), 0, k * 0.055]); add(o, 'LowerArm.' + s, [-bend - arms * 0.45 * Math.max(0, -f), 0, 0]); grip(o, s, 0.3);
  });
  if (extra) extra(o, u, c, step); return o;
};
/** stepping round on the spot, to the left (way 1) or the right (-1) */
const round = (g, way) => u => {
  const o = {}, c = cos((u - g.down / 2) * TAU); add(o, 'Body', [0, 0, 0.03 * c], [0.02 * c, 0.006, 0]); add(o, 'Torso', [0, way * 0.06, -0.02 * c]); add(o, 'Head', [0, way * 0.16, 0]);
  reach(o, () => LR.forEach(([s, k], i) => { const [up, on] = footAt({ ...g, go: g.turn }, u - g.order[i]), a = way * on, x = k * 0.11, z = -0.03; foot(o, s, x * cos(a) + z * sin(a), z * cos(a) - x * sin(a), { up, pitch: 0.12 * (up / g.lift), yaw: 0.14 + k * a }); }));
  return hang(o);
};

/* ---------- everybody's movements ---------- */
const P = GAITS.People, ease = (u, a, b, c, d) => ss(a, b, u) * (1 - ss(c, d, u));   // 0, up between a and b, down between c and d
const WALKS = {
  Walk: walk(P.Walk),
  JoWalk: walk(P.JoWalk, { drop: 0.010, bob: 0.020, arms: 0.38, bend: 0.28, lean: 0.07, turn: 0.13, push: 0.72, heel: 0.36 }),                                 // strides
  MickWalk: walk(P.MickWalk, { drop: 0.004, bob: 0.010, sway: 0.045, list: 0.09, turn: 0.05, arms: 0.16, bend: 0.30, lean: 0.24, nod: 0.02, wide: 0.115, push: 0.36, out: 0.30, heel: 0.12,   // rolls, one hand on his sore back
    extra: o => { hand(o, 'R', [-0.215, 0.985, -0.045], { elbow: [-0.9, 0.1, -0.7], turn: [0.2, 0, 0.5] }); grip(o, 'R', 0.15); } }),
  NevWalk: walk(P.NevWalk, { drop: 0.012, bob: 0.022, sway: 0.030, list: 0.045, arms: 0.24, bend: 0.36, lean: 0.10, nod: 0.06, wide: 0.100, push: 0.5, out: 0.16 }),   // heavy boots
  RayWalk: walk(P.RayWalk, { sway: 0.026, arms: 0.25, bend: 0.20, lean: 0.02, push: 0.56, out: 0.16 }),                               // no hurry at all
  MagsWalk: walk(P.MagsWalk, { drop: -0.010, bob: 0.012, sway: 0.018, arms: 0, lean: 0.05, nod: 0.66, push: 0.5,                                     // reads as she goes
    extra: (o, u, c) => { hand(o, 'L', [0.10, 1.12 + 0.006 * c, 0.27], { elbow: [0.7, -0.7, -0.1], roll: 1.3 }); hand(o, 'R', [-0.05, 1.12 + 0.006 * c, 0.29], { elbow: [-0.7, -0.7, -0.1], roll: 1.3 }); grip(o, 'L', 0.5); grip(o, 'R', 0.5); } }),
  KaiWalk: walk(P.KaiWalk, { drop: 0.008, bob: 0.032, sway: 0.018, arms: 0.36, bend: 0.40, lean: 0.03, push: 0.85, wide: 0.075, turn: 0.13 })   // bounces
};
const CLIPS = {
  ...Object.fromEntries(Object.entries(WALKS).map(([n, pose]) => [n, { secs: P[n].secs, pose }])),
  TurnL: { secs: P.Turn.secs, pose: round(P.Turn, 1) }, TurnR: { secs: P.Turn.secs, pose: round(P.Turn, -1) },
  /* the weight goes from one leg to the other, slowly, and the eyes go round */
  Shift: { secs: 7, fps: 10, pose: u => { const w = ss(0.06, 0.2, u) * (1 - ss(0.42, 0.58, u)) * 0.9 - ss(0.42, 0.58, u) * (1 - ss(0.86, 1, u)) * 0.8, o = stand({}, { weight: w, zl: 0.03 }); const b = breath(o, u, 2); hang(o, b); add(o, 'Head', [0.02, 0.32 * ease(u, 0.12, 0.2, 0.34, 0.42) - 0.36 * ease(u, 0.55, 0.62, 0.78, 0.88), 0.03 * w]); return o; } },
  /* hands on the hips, looking up at the sky and down again */
  Hips: { secs: 6, fps: 10, pose: u => { const k = ease(u, 0.02, 0.16, 0.84, 0.98), o = stand({}, { weight: 0.45 * k }), b = breath(o, u, 2); hang(o, b); const h = {}; Object.assign(h, { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }); for (const [s, q] of LR) { hand(h, s, [q * 0.185, 0.965, 0.045], { elbow: [q, 0.1, -0.45], roll: -0.4 }); part(o, h, s, k); } add(o, 'Head', [-0.30 * ease(u, 0.24, 0.36, 0.52, 0.66), 0.22 * ease(u, 0.28, 0.4, 0.6, 0.72), 0]); add(o, 'Torso', [-0.05 * k, 0, 0]); return o; } },
  /* a scratch behind the ear, thinking */
  Scratch: { secs: 4, fps: 15, pose: u => { const k = ease(u, 0.05, 0.24, 0.78, 0.97), o = stand({}, { weight: -0.4 * k }), b = breath(o, u, 1); hang(o, b); const h = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }, q = ease(u, 0.26, 0.32, 0.7, 0.76) * sin(u * 4 * TAU * 3.2); hand(h, 'R', [-0.118, 1.665 + 0.014 * q, -0.015 + 0.010 * q], { elbow: [-1, -0.35, 0.35], turn: [0, 0, 0.35] }); lift(o, h, 'R', k); add(o, 'Head', [0.10 * k, 0.12 * k, -0.13 * k]); return o; } },
  /* an arm up, and three waves */
  Wave: { secs: 2.4, pose: u => { const k = ease(u, 0.02, 0.2, 0.8, 0.98), o = stand({}, { weight: 0.3 * k }), b = breath(o, u, 1); hang(o, b); const w = sin((u - 0.2) / 0.6 * 3 * TAU) * ease(u, 0.18, 0.26, 0.74, 0.82), h = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }; hand(h, 'R', [-0.33 - 0.09 * w, 1.72 - 0.02 * w * w, 0.10], { elbow: [-0.8, -0.8, 0.1], turn: [0, 0, 0.3 * w], roll: 1.2 }); lift(o, h, 'R', k); add(o, 'Head', [-0.03 * k, 0, 0.05 * k]); return o; } },
  /* a nod: g'day */
  Nod: { secs: 1.3, pose: u => { const o = stand(), b = breath(o, u, 1, 0.5); hang(o, b); const k = ease(u, 0.08, 0.3, 0.42, 0.72); add(o, 'Neck', [0.10 * k, 0, 0]); add(o, 'Head', [0.24 * k - 0.05 * ease(u, 0, 0.1, 0.12, 0.25), 0, 0.04 * k]); return o; } }
};
/** an arm part of the way from the pose o to the pose h */
function part(o, h, s, k) { for (const b of ['UpperArm.', 'LowerArm.', 'Palm.', 'MiddleHand.', 'Fingers.']) { const n = b + s, q = r => new THREE.Quaternion().setFromEuler(new THREE.Euler(...((r && r.r) || [0, 0, 0]), 'YXZ')), e = new THREE.Euler().setFromQuaternion(q(o[n]).slerp(q(h[n]), clamp(k)), 'YXZ'); o[n] = { r: [e.x, e.y, e.z] }; } return o; }

/** an arm up to a high place, with the elbow bent on the way: past the chest */
function lift(o, h, s, k) { const m = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }, q = s === 'L' ? 1 : -1; hand(m, s, [q * 0.23, 1.24, 0.19], { elbow: [q * 0.8, -0.8, -0.3], roll: 0.6 }); part(o, m, s, ss(0, 0.55, k)); return part(o, h, s, ss(0.4, 1, k)); }

/* ---------- into the file ---------- */
function addMoves(doc) {
  M = man(doc); const buf = doc.getRoot().listBuffers()[0], acc = (type, a) => doc.createAccessor().setType(type).setArray(new Float32Array(a)).setBuffer(buf), K = new THREE.Matrix4().makeScale(SIZE, SIZE, SIZE), Ki = K.clone().invert(), nodes = Object.fromEntries(M.joints.map(j => [j.getName(), j])), one = V(1, 1, 1);
  const local = pose => {
    const W = M.sk.at(pose), D = {}, out = {};   // D: how each joint has moved from its first place, in metres
    for (const j of M.joints) { const n = j.getName(), a = /^Foot/.test(n) ? 'Ankle.' + n.slice(-1) : n; D[n] = W[a] ? W[a].clone().multiply(new THREE.Matrix4().makeTranslation(...M.sk.B[a].p.toArray().map(v => -v))) : new THREE.Matrix4(); }
    const now = n => Ki.clone().multiply(D[n]).multiply(K).multiply(M.bind[n]);
    for (const j of M.joints) { const n = j.getName(), up = M.up(n), m = up ? now(up).invert().multiply(now(n)) : null; if (!m) continue; const t = V(), q = new THREE.Quaternion(), s = V(); m.decompose(t, q, s); if (Math.abs(s.x - nodes[n].getScale()[0]) > 0.02 * s.x) throw new Error(n + ' has changed size'); out[n] = { t, q }; } return out;
  };
  for (const [name, { secs, pose, fps = FPS }] of Object.entries(CLIPS)) {
    const n = Math.max(2, Math.round(secs * fps)), times = acc('SCALAR', Array.from({ length: n + 1 }, (_, i) => i / n * secs)), frames = Array.from({ length: n + 1 }, (_, i) => local(pose(i / n))), A = doc.createAnimation(name);
    const channel = (b, path, type, a) => { const s = doc.createAnimationSampler().setInput(times).setOutput(acc(type, a)); A.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nodes[b]).setTargetPath(path).setSampler(s)); };
    for (const b in frames[0]) { if (/^Pole/.test(b)) continue; let was = null; channel(b, 'rotation', 'VEC4', frames.flatMap(f => { const q = f[b].q; if (was && q.dot(was) < 0) q.set(-q.x, -q.y, -q.z, -q.w); was = q; return q.toArray(); })); if (/^(Body|Foot)/.test(b)) channel(b, 'translation', 'VEC3', frames.flatMap(f => f[b].t.toArray())); }
  }
  return Object.keys(CLIPS);
}
export { addMoves };
