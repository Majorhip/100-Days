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
/** a hand at [x, y, z] (metres, in front of somebody standing at 0). elbow: which way it points; turn: how the palm is turned on the wrist;
 *  hold: how the hand is turned in the world, for a thing in it (src/models/props.js hangs it so that it points the same way) */
function hand(o, s, to, { elbow, turn = [0, 0, 0], roll, hold } = {}) {
  const k = s === 'L' ? 1 : -1; M.sk.plant(o, ['UpperArm.' + s, 'LowerArm.' + s, 'Palm.' + s], to, { knee: elbow || [k * 0.6, -0.7, -0.5], foot: hold || [0, 0, 0] }); if (hold) return o; o['Palm.' + s] = { r: turn }; if (roll) o['LowerArm.' + s].r = twist(o['LowerArm.' + s].r, k * roll); return o;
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

/** along a line and quickly back to its start, again and again: 0 to 1 */
const line = u => { const v = u % 1; return v < 0.8 ? v / 0.8 : 1 - ss(0.8, 1, v); };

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
    extra: (o, u, c) => { hand(o, 'L', [0.10, 1.12 + 0.006 * c, 0.27], { elbow: [0.7, -0.7, -0.1], hold: [-0.95, 0, 0] }); hand(o, 'R', [-0.05, 1.12 + 0.006 * c, 0.29], { elbow: [-0.7, -0.7, -0.1], roll: 1.3 }); grip(o, 'L', 0.5); grip(o, 'R', 0.5); } }),
  KaiWalk: walk(P.KaiWalk, { drop: 0.008, bob: 0.032, sway: 0.018, arms: 0.36, bend: 0.40, lean: 0.03, push: 0.85, wide: 0.075, turn: 0.13 }),   // bounces
  BoWalk: walk(P.BoWalk, { drop: 0.004, bob: 0.020, sway: 0.045, list: 0.07, arms: 0.30, bend: 0.34, lean: 0.0, wide: 0.115, push: 0.56, out: 0.24 }),   // big and easy
  LilWalk: walk(P.LilWalk, { drop: -0.004, bob: 0.036, sway: 0.016, arms: 0.55, bend: 0.55, lean: 0.02, push: 0.85, wide: 0.070, turn: 0.14 }),   // never just walks
  RodWalk: walk(P.RodWalk, { drop: 0.008, bob: 0.028, sway: 0.018, arms: 0.30, bend: 0.36, lean: 0.03, push: 0.8, wide: 0.075, turn: 0.10,   // and with his rod
    extra: (o, u, c) => { hand(o, 'R', [-0.21, 0.99 + 0.008 * c, 0.20], { elbow: [-0.7, -0.6, -0.5], hold: [-1.2 + 0.03 * c, -0.15, 0] }); grip(o, 'R', 0.9); } })
};
const CLIPS = {
  ...Object.fromEntries(Object.entries(WALKS).map(([n, pose]) => [n, { secs: P[n].secs, pose }])),
  CarryWalk: { secs: P.CarryWalk.secs, pose: walk(P.CarryWalk, { arms: 0, lean: -0.02, drop: 0.012, extra: o => box(o) }) },
  TurnL: { secs: P.Turn.secs, pose: round(P.Turn, 1) }, TurnR: { secs: P.Turn.secs, pose: round(P.Turn, -1) },
  /* the weight goes from one leg to the other, slowly, and the eyes go round */
  Shift: { secs: 7, fps: 10, pose: u => { const w = ss(0.06, 0.2, u) * (1 - ss(0.42, 0.58, u)) * 0.9 - ss(0.42, 0.58, u) * (1 - ss(0.86, 1, u)) * 0.8, o = stand({}, { weight: w, zl: 0.03 }); const b = breath(o, u, 2); hang(o, b); add(o, 'Head', [0.02, 0.32 * ease(u, 0.12, 0.2, 0.34, 0.42) - 0.36 * ease(u, 0.55, 0.62, 0.78, 0.88), 0.03 * w]); return o; } },
  /* hands on the hips, looking up at the sky and down again */
  Hips: { secs: 6, fps: 10, pose: u => { const k = ease(u, 0.02, 0.16, 0.84, 0.98), o = stand({}, { weight: 0.45 * k }), b = breath(o, u, 2); hang(o, b); const h = {}; Object.assign(h, { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }); for (const [s, q] of LR) { hand(h, s, [q * 0.185, 0.965, 0.045], { elbow: [q, 0.1, -0.45], roll: -0.4 }); part(o, h, s, k); } add(o, 'Head', [-0.30 * ease(u, 0.24, 0.36, 0.52, 0.66), 0.22 * ease(u, 0.28, 0.4, 0.6, 0.72), 0]); add(o, 'Torso', [-0.05 * k, 0, 0]); return o; } },
  /* a scratch behind the ear, thinking */
  Scratch: { secs: 4, fps: 15, pose: u => { const k = ease(u, 0.05, 0.24, 0.78, 0.97), o = stand({}, { weight: -0.4 * k }), b = breath(o, u, 1); hang(o, b); const h = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }, q = ease(u, 0.26, 0.32, 0.7, 0.76) * sin(u * 4 * TAU * 3.2); hand(h, 'R', [-0.118, 1.665 + 0.014 * q, -0.015 + 0.010 * q], { elbow: [-1, -0.35, 0.35], turn: [0, 0, 0.35] }); lift(o, h, 'R', k); add(o, 'Head', [0.10 * k, 0.12 * k, -0.13 * k]); return o; } },
  /* an arm up, and three waves */
  Wave: { secs: 2.4, pose: u => { const k = ease(u, 0.02, 0.2, 0.8, 0.98), o = stand({}, { weight: 0.3 * k }), b = breath(o, u, 1); hang(o, b); const w = sin((u - 0.2) / 0.6 * 3 * TAU) * ease(u, 0.18, 0.26, 0.74, 0.82), h = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }; hand(h, 'R', [-0.33 - 0.09 * w, 1.72 - 0.02 * w * w, 0.10], { elbow: [-0.8, -0.8, 0.1], turn: [0, 0, 0.3 * w], roll: 1.2 }); lift(o, h, 'R', k); add(o, 'Head', [-0.03 * k, 0, 0.05 * k]); return o; } },
  /* talking with one hand, and with two */
  Talk: { secs: 3.6, fps: 12, pose: u => { const o = stand({}, { weight: 0.25 * sin(u * TAU) }), b = breath(o, u, 1), a = sin(u * TAU * 2), c = sin(u * TAU * 3 + 1); hang(o, b); hand(o, 'R', [-0.20 + 0.03 * a, 1.08 + 0.05 * c, 0.27 + 0.03 * a], { elbow: [-0.7, -0.8, -0.3], roll: 1.6, turn: [0.15 * c, 0, 0.2 * a] }); add(o, 'Head', [0.05 * c, 0.08 * sin(u * TAU), 0.04 * a]); return o; } },
  Talk2: { secs: 4.4, fps: 12, pose: u => { const o = stand({}, { weight: -0.3 * sin(u * TAU) }), b = breath(o, u, 1), a = sin(u * TAU * 2 + 0.6), e = ease(u, 0.3, 0.42, 0.62, 0.76); hang(o, b); for (const [s, k] of LR) hand(o, s, [k * (0.16 + 0.10 * e + 0.02 * a), 1.10 + 0.07 * e + 0.02 * a, 0.27 + 0.03 * e], { elbow: [k * 0.8, -0.8, -0.3], roll: 1.5 }); add(o, 'Torso', [-0.03 * e, 0, 0]); add(o, 'Head', [0.06 * a - 0.08 * e, 0.10 * sin(u * TAU), 0.06 * e]); return o; } },
  /* a hammer: up slowly, down fast. The other hand holds the work */
  Hammer: { secs: 1.1, pose: u => { const up = ss(0.10, 0.62, u) * (1 - ss(0.68, 0.84, u)), hit = Math.exp(-(((u - 0.86) / 0.05) ** 2)), o = {}; add(o, 'Abdomen', [0.16, 0, 0]); add(o, 'Torso', [0.18 - 0.10 * up, 0.10 * up, 0]); add(o, 'Neck', [0.10, 0, 0]); add(o, 'Head', [0.16 + 0.02 * hit, 0, 0]); stand(o, { zl: 0.10, zr: -0.05, low: 0.02 }); hand(o, 'L', [0.10, 0.96, 0.50], { elbow: [0.8, -0.6, -0.3], roll: 0.8 }); hand(o, 'R', [-0.17, 1.02 + 0.44 * up, 0.40 - 0.17 * up], { elbow: [-0.8, -0.6, -0.4], hold: [-0.10 - 1.15 * up, 0, 0] }); grip(o, 'R', 0.9); return grip(o, 'L', 0.4); } },
  /* sanding: both hands on a block, to and fro, with the whole back */
  Sand: { secs: 1.5, pose: u => { const a = sin(u * TAU), o = {}; add(o, 'Abdomen', [0.20 + 0.05 * a, 0, 0]); add(o, 'Torso', [0.20 + 0.05 * a, 0, 0]); add(o, 'Head', [0.22 - 0.05 * a, 0, 0]); stand(o, { zl: 0.16, zr: -0.10, low: 0.03 }); hand(o, 'R', [-0.06, 0.95, 0.44 + 0.10 * a], { elbow: [-0.9, -0.3, -0.3], hold: [-1.2, 0, 0] }); hand(o, 'L', [0.07, 0.97, 0.43 + 0.10 * a], { elbow: [0.9, -0.3, -0.3], hold: [-1.2, 0, 0] }); grip(o, 'R', 0.3); return grip(o, 'L', 0.3); } },
  /* a broom: short strokes to one side, a step's worth of dust at a time */
  Sweep: { secs: 1.7, pose: u => { const p = ss(0, 0.55, u) * (1 - ss(0.6, 1, u)), a = 2 * p - 1, o = {}; add(o, 'Body', [0, 0.10 * a, 0]); add(o, 'Abdomen', [0.12, 0.06 * a, 0]); add(o, 'Torso', [0.12, 0.12 * a, 0]); add(o, 'Head', [0.26, 0.10 * a, 0]); stand(o, { zl: 0.10, zr: -0.06, low: 0.01, weight: 0.3 * a }); const up = 0.03 * sin(ss(0.6, 1, u) * Math.PI); hand(o, 'R', [-0.05 + 0.17 * a, 0.90 + up, 0.33], { elbow: [-0.9, -0.4, -0.2], hold: [-1.99, 0, 0.30 * a] }); hand(o, 'L', [0.02 + 0.02 * a, 1.20 + up, 0.20], { elbow: [0.9, -0.2, -0.2], roll: 0.7 }); grip(o, 'R', 0.9); return grip(o, 'L', 0.9); } },
  /* a box in both arms: standing, and walking with it */
  Carry: { secs: 4, fps: 10, pose: u => { const o = stand({}, { low: -0.01 }), b = breath(o, u, 1); add(o, 'Torso', [-0.10, 0, 0]); add(o, 'Head', [0.08, 0, 0]); return box(o, 0.004 * b); } },
  /* a mug: a sip, and a look into the distance */
  Drink: { secs: 7, fps: 12, pose: u => { const k = ease(u, 0.22, 0.34, 0.46, 0.58), o = stand({}, { weight: 0.4 }), b = breath(o, u, 2); hang(o, b); hand(o, 'R', [-0.12 + 0.075 * k, 1.13 + 0.385 * k, 0.24 - 0.055 * k], { elbow: [-0.9, -0.7, -0.1], hold: [-1.35 - 0.55 * ease(u, 0.32, 0.37, 0.42, 0.47), 0, 0.25] }); grip(o, 'R', 0.8); add(o, 'Head', [-0.14 * ease(u, 0.32, 0.38, 0.42, 0.5), 0.22 * ease(u, 0.62, 0.7, 0.84, 0.94), 0]); return o; } },
  /* a notebook in one hand and a pencil in the other */
  Write: { secs: 4, fps: 15, pose: u => { const w = ease(u, 0.04, 0.1, 0.6, 0.68), o = stand({}, { weight: -0.3 }), b = breath(o, u, 1); hang(o, b); hand(o, 'L', [0.07, 1.14, 0.27], { elbow: [0.8, -0.7, -0.1], hold: [-1.0, 0, 0] }); hand(o, 'R', [-0.02 + (0.03 * sin(u * TAU * 9) + 0.05 * (line(u * 2) - 0.5)) * w, 1.19 + 0.03 * (1 - w), 0.31], { elbow: [-0.9, -0.6, -0.1], hold: [-1.2, 0.5, 0] }); grip(o, 'R', 0.8); add(o, 'Neck', [0.14 * w, 0, 0]); add(o, 'Head', [0.34 * w, -0.05 + 0.2 * (1 - w), 0]); return o; } },
  /* a book in both hands; a page turns */
  Read: { secs: 8, fps: 12, pose: u => { const o = stand({}, { weight: 0.35 * sin(u * TAU) }), b = breath(o, u, 2), t = ease(u, 0.7, 0.75, 0.78, 0.84), l = line(u * 6); hang(o, b); hand(o, 'L', [0.10, 1.13, 0.27], { elbow: [0.7, -0.7, -0.1], hold: [-0.95, 0, 0] }); hand(o, 'R', [-0.10 + 0.16 * t, 1.13 + 0.05 * t, 0.28], { elbow: [-0.7, -0.7, -0.1], roll: 1.3 }); grip(o, 'L', 0.5); grip(o, 'R', 0.5); add(o, 'Neck', [0.14, 0, 0]); add(o, 'Head', [0.36, 0.10 * (0.5 - l), 0]); return o; } },
  /* a fishing rod: waiting; and a cast */
  Rod: { secs: 5, fps: 12, pose: u => { const o = stand({}, { weight: 0.3 * sin(u * TAU), zl: 0.08 }), b = breath(o, u, 1); return rod(o, 0.03 * sin(u * TAU * 2) - 0.10 * ease(u, 0.62, 0.66, 0.68, 0.74), 0.006 * b); } },
  Cast: { secs: 1.9, pose: u => { const back = ease(u, 0.08, 0.36, 0.42, 0.56), on = ease(u, 0.46, 0.58, 0.74, 0.95), o = {}; add(o, 'Body', [0, -0.16 * back + 0.10 * on, 0]); add(o, 'Torso', [-0.12 * back + 0.10 * on, -0.22 * back + 0.14 * on, 0]); add(o, 'Head', [0, 0.30 * back - 0.16 * on, 0]); stand(o, { zl: 0.14, zr: -0.06, weight: -0.5 * back + 0.5 * on }); return rod(o, 0, 0, back, on); } },
  /* on a seat 0.45 m high: down, a while, up. Hands on the knees */
  SitDown: { secs: 1.5, pose: u => sit(ss(0.05, 0.92, u), u) }, SitUp: { secs: 1.4, pose: u => sit(1 - ss(0.08, 0.95, u), u) },
  Sit: { secs: 6, fps: 10, pose: u => { const o = sit(1, 0), b = breath(o, u, 2); add(o, 'Head', [0.02 * b, 0.22 * sin(u * TAU), 0]); return o; } },
  /* asleep on it: the chin sinks, and jerks up a little */
  Doze: { secs: 8, fps: 10, pose: u => { const o = sit(1, 0), b = breath(o, u, 2, 1.8), n = ss(0, 0.62, u) * (1 - ss(0.66, 0.70, u)); add(o, 'Abdomen', [0.04, 0, 0]); add(o, 'Torso', [0.05 + 0.03 * n, 0, 0.03]); add(o, 'Neck', [0.16 + 0.10 * n, 0, 0.04]); add(o, 'Head', [0.34 + 0.20 * n + 0.01 * b, 0, 0.10]); return o; } },
  /* on the edge of the jetty, with the feet over the side, swinging */
  Edge: { secs: 4, fps: 12, pose: u => { const o = {}, a = sin(u * TAU); add(o, 'Body', [0.02, 0, 0], [0, -0.66, 0]); add(o, 'Torso', [0.10, 0, 0]); add(o, 'Head', [0.12, 0.14 * a, 0]); LR.forEach(([s, k]) => foot(o, s, k * 0.10, 0.36 + 0.05 * k * a, { up: -0.44 + 0.012 * a * k, pitch: 0.25 + 0.2 * k * a, yaw: 0.1 })); for (const [s, k] of LR) { hand(o, s, [k * 0.235, 0.075, -0.02], { elbow: [k, 0, -0.8], turn: [-0.9, 0, 0] }); } return o; } },
  /* both hands in the small of the back, and a stretch */
  Rub: { secs: 4.5, fps: 12, pose: u => { const k = ease(u, 0.04, 0.2, 0.8, 0.97), e = ease(u, 0.24, 0.4, 0.56, 0.72), o = {}; add(o, 'Abdomen', [-0.10 * e + 0.05 * k, 0, 0]); add(o, 'Torso', [-0.14 * e + 0.05 * k, 0, 0]); add(o, 'Head', [-0.16 * e, 0, 0]); stand(o, {}); const b = breath(o, u, 1); hang(o, b); const h = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }; for (const [s, q] of LR) { hand(h, s, [q * 0.155, 1.0 + 0.012 * sin(u * TAU * 6), -0.075], { elbow: [q * 0.9, 0.1, -0.7], turn: [0.2, 0, -q * 0.5] }); part(o, h, s, k); } return o; } },
  /* chalk on a board; a cloth on a counter; a rope, hand over hand */
  Chalk: { secs: 3, fps: 15, pose: u => { const o = stand({}, { weight: 0.3, zl: 0.05 }), b = breath(o, u, 1), l = line(u * 2); hang(o, b); hand(o, 'R', [-0.26 + 0.24 * l + 0.012 * sin(u * TAU * 11), 1.475 + 0.025 * cos(u * TAU) + 0.02 * sin(u * TAU * 14), 0.44], { elbow: [-0.8, -0.8, -0.2], hold: [-1.9, 0, 0] }); grip(o, 'R', 0.8); add(o, 'Head', [-0.06, -0.10 + 0.14 * l, 0]); return o; } },
  Wipe: { secs: 2.2, pose: u => { const a = u * TAU, o = {}; add(o, 'Abdomen', [0.10, 0, 0]); add(o, 'Torso', [0.12, 0.06 * sin(a), 0]); add(o, 'Head', [0.20, 0.08 * sin(a), 0]); stand(o, { weight: 0.3 * sin(a) }); hand(o, 'R', [-0.10 + 0.13 * sin(a), 1.13, 0.37 + 0.06 * cos(a)], { elbow: [-0.9, -0.3, -0.3], hold: [-1.5, 0, 0] }); hand(o, 'L', [0.23, 1.12, 0.27], { elbow: [0.9, -0.2, -0.5], hold: [-1.5, 0, 0] }); return o; } },
  Rope: { secs: 1.8, pose: u => { const o = stand({}, { zl: 0.12, zr: -0.05 }); add(o, 'Head', [-0.34, 0, 0]); add(o, 'Torso', [-0.05, 0.05 * sin(u * TAU), 0]); LR.forEach(([s, k], i) => { const p = (u + i * 0.5) % 1, y = p < 0.6 ? 1.62 - 0.52 * ss(0, 0.6, p) : 1.10 + 0.52 * ss(0.62, 1, p); hand(o, s, [k * 0.035, y, 0.34 - (p > 0.6 ? 0.07 * sin((p - 0.6) / 0.4 * Math.PI) : 0)], { elbow: [k, -0.7, -0.2], roll: 0.8 }); grip(o, s, p < 0.6 ? 0.9 : 0.3); }); return o; } },
  /* two fingers to the hat */
  TipHat: { secs: 1.9, pose: u => { const k = ease(u, 0.04, 0.3, 0.6, 0.94), n = ease(u, 0.3, 0.42, 0.5, 0.62), o = stand(), b = breath(o, u, 1, 0.5); hang(o, b); const h = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }; hand(h, 'R', [-0.105, 1.70, 0.155], { elbow: [-1, -0.5, 0.1], turn: [0, 0, 0.3], roll: 0.5 }); grip(h, 'R', 0.5); lift(o, h, 'R', k); add(o, 'Head', [0.16 * n, 0, 0]); return o; } },
  /* a watering can, along a row of pots */
  Water: { secs: 6, fps: 12, pose: u => { const a = sin(u * TAU), t = 0.5 + 0.5 * cos(u * TAU * 2), o = {}; add(o, 'Abdomen', [0.08, 0.05 * a, 0]); add(o, 'Torso', [0.10, 0.12 * a, 0]); add(o, 'Head', [0.26, 0.06 * a, 0]); stand(o, { weight: 0.35 * a }); const b = breath(o, u, 2); hang(o, b); hand(o, 'R', [-0.14 + 0.10 * a, 1.02 + 0.02 * t, 0.31], { elbow: [-0.9, -0.5, -0.4], hold: [-1.25 + 0.42 * (1 - 0.35 * t), 0, 0] }); return grip(o, 'R', 0.9); } },
  /* down on her heels, drawing in the sand with a stick */
  Draw: { secs: 5, fps: 15, pose: u => { const o = {}, a = u * TAU; add(o, 'Body', [0.30, 0, 0], [0, -0.52, -0.10]); add(o, 'Abdomen', [0.22, 0, 0]); add(o, 'Torso', [0.26, 0.06 * sin(a), 0]); add(o, 'Neck', [-0.10, 0, 0]); add(o, 'Head', [-0.02, 0.10 * sin(a), 0]);
    foot(o, 'L', 0.13, -0.05, { yaw: 0.35, pitch: 0.35 }); foot(o, 'R', -0.13, -0.09, { yaw: 0.35, pitch: 0.55 }); hand(o, 'R', [-0.06 + 0.09 * sin(a), 0.24 + 0.012 * sin(a * 3), 0.40 + 0.07 * cos(a * 2)], { elbow: [-0.9, 0.2, -0.3], hold: [-0.55, 0, 0] }); hand(o, 'L', [0.16, 0.50, 0.20], { elbow: [0.9, 0, -0.3], turn: [-0.5, 0, 0] }); return grip(o, 'R', 0.8); } },
  /* a skipping rope: once round for each time (the rope itself: src/world/folk-things.js) */
  Skip: { secs: 0.62, pose: u => { const up = Math.max(0, sin((u - 0.10) / 0.62 * Math.PI)) * (u > 0.10 && u < 0.72 ? 1 : 0), land = ss(0.72, 0.80, u) * (1 - 0.8 * ss(0.86, 1, u)) + (1 - ss(0, 0.1, u)) * 0.2, y = 0.13 * up, o = {}; add(o, 'Body', [0.03, 0, 0], [0, y - 0.03 - 0.035 * land, 0]); add(o, 'Head', [-0.03, 0, 0]);
    for (const [s, k] of LR) { foot(o, s, k * 0.075, -0.03, { up: y * 1.1, pitch: 0.55 * Math.min(1, up * 2), yaw: 0.08 }); hand(o, s, [k * (0.36 + 0.02 * cos(u * TAU)), 0.92 + y + 0.03 * sin(u * TAU), 0.12 + 0.03 * cos(u * TAU)], { elbow: [k * 0.5, -0.3, -0.9], roll: 0.4 }); grip(o, s, 0.9); } return o; } },
  /* a ball */
  Kick: { secs: 1.0, pose: u => { const back = ease(u, 0.05, 0.3, 0.36, 0.5), on = ease(u, 0.38, 0.52, 0.62, 0.95), o = {}; add(o, 'Body', [-0.04 * on, 0.14 * back - 0.16 * on, 0.04], [0.05, 0, 0]); add(o, 'Torso', [0.10 * back - 0.06 * on, -0.16 * back + 0.2 * on, 0]); reach(o, () => { foot(o, 'L', 0.09, -0.03, { yaw: 0.15 }); foot(o, 'R', -0.09, -0.03 - 0.34 * back + 0.46 * on, { up: 0.16 * back + 0.20 * on, pitch: 0.7 * back - 0.25 * on, yaw: 0.05 }); }); for (const [s, k] of LR) { add(o, 'UpperArm.' + s, [k * 0.5 * (back - on), 0, k * (0.10 + 0.35 * (back + on))]); add(o, 'LowerArm.' + s, [-0.4, 0, 0]); } add(o, 'Head', [0.18, 0, 0]); return o; } },
  /* a nod: g'day */
  Nod: { secs: 1.3, pose: u => { const o = stand(), b = breath(o, u, 1, 0.5); hang(o, b); const k = ease(u, 0.08, 0.3, 0.42, 0.72); add(o, 'Neck', [0.10 * k, 0, 0]); add(o, 'Head', [0.24 * k - 0.05 * ease(u, 0, 0.1, 0.12, 0.25), 0, 0.04 * k]); return o; } }
};
/** an arm part of the way from the pose o to the pose h */
function part(o, h, s, k) { for (const b of ['UpperArm.', 'LowerArm.', 'Palm.', 'MiddleHand.', 'Fingers.']) { const n = b + s, q = r => new THREE.Quaternion().setFromEuler(new THREE.Euler(...((r && r.r) || [0, 0, 0]), 'YXZ')), e = new THREE.Euler().setFromQuaternion(q(o[n]).slerp(q(h[n]), clamp(k)), 'YXZ'); o[n] = { r: [e.x, e.y, e.z] }; } return o; }

/** an arm up to a high place, with the elbow bent on the way: past the chest */
function lift(o, h, s, k) { const m = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }, q = s === 'L' ? 1 : -1; hand(m, s, [q * 0.23, 1.24, 0.19], { elbow: [q * 0.8, -0.8, -0.3], roll: 0.6 }); part(o, m, s, ss(0, 0.55, k)); return part(o, h, s, ss(0.4, 1, k)); }

/** both arms round a box, held against the chest */
const box = (o, y = 0) => { for (const [s, k] of LR) { hand(o, s, [k * 0.205, 0.985 + y, 0.33], { elbow: [k * 0.9, -0.7, -0.3], roll: 0.5 }); grip(o, s, 0.4); } return o; };
/** a rod in the right hand, the left one further up it. bend: the tip up or down; back and on: a cast */
function rod(o, bend, y = 0, back = 0, on = 0) {
  const p = -0.62 + bend - 1.35 * back + 0.42 * on, at = [-0.13 - 0.05 * back, 1.02 + y + 0.44 * back + 0.10 * on, 0.23 - 0.10 * back + 0.14 * on]; hand(o, 'R', at, { elbow: [-0.8, -0.7, -0.3], hold: [p, 0.10, 0] });
  hand(o, 'L', [at[0] + 0.13, at[1] + 0.20 * sin(-p) + 0.02, at[2] + 0.22 * cos(p)], { elbow: [0.8, -0.7, 0], roll: 0.9 }); grip(o, 'R', 0.9); grip(o, 'L', 0.8); return add(o, 'Head', [0.06 - 0.10 * back, 0, 0]);
}
/** how far down on a seat: 0 standing, 1 sitting. The back goes forward on the way */
function sit(k, u) {
  const lean = sin(k * Math.PI), o = {}; add(o, 'Body', [-0.10 * k + 0.10 * lean, 0, 0], [0, -0.255 * k - 0.0, -0.10 * k]); add(o, 'Abdomen', [0.05 * k + 0.22 * lean, 0, 0]); add(o, 'Torso', [0.10 * k + 0.20 * lean, 0, 0]); add(o, 'Head', [-0.02 * k - 0.22 * lean, 0, 0]);
  reach(o, () => { foot(o, 'L', 0.115, -0.03 + 0.24 * k, { yaw: 0.18 }); foot(o, 'R', -0.115, -0.03 + 0.24 * k, { yaw: 0.18 }); }); hang(o); const h = { Body: o.Body, Abdomen: o.Abdomen, Torso: o.Torso }; for (const [s, q] of LR) { hand(h, s, [q * 0.135, 0.665, 0.235], { elbow: [q * 0.9, -0.2, -0.6], turn: [-0.5, 0, 0], roll: 0.4 }); part(o, h, s, ss(0.45, 1, k)); } return o;
}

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
