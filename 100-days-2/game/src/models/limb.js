// The player's arm (assets/arms/, made by tools/arms/): one skinned arm with an elbow, a wrist that turns and fingers that close.
// The left arm is the same one, mirrored. Here is how an arm is posed (src/models/arm.js loads it, src/player/arms.js decides what
// the arms do). Only three.js is needed here, so tools/arms/look.mjs can photograph an arm without the game.
//
// You say where the hand is and what the fingers do, and pose() works out the rest: the elbow goes where the wrist is most at
// ease, and the forearm turns along its whole length, as a real one does.
// At rest the arm lies along -z with the palm down (-y) and the thumb on the left (-x).
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), PI = Math.PI;
const NAMES = ['Index', 'Middle', 'Ring', 'Little', 'Thumb'], X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

/* ---------- the fingers ----------
   Five fingers from the first to the thumb, each [bend at the knuckle, middle joint, last joint, sideways]. Radians.
   The thumb: [across under the palm, middle joint, last joint, forward towards the fingers] */
const HANDS = {
  flat: [[0.05, 0.10, 0.06, 0.02], [0.03, 0.08, 0.05, 0], [0.05, 0.10, 0.06, -0.02], [0.10, 0.14, 0.08, -0.05], [0.15, 0.10, 0.05, 0.42]],        // swimming: together, slightly cupped
  easy: [[0.22, 0.36, 0.20, 0], [0.32, 0.44, 0.26, 0], [0.40, 0.50, 0.30, 0], [0.46, 0.52, 0.32, -0.04], [0.45, 0.25, 0.25, 0.20]],                // nothing to do
  open: [[0.06, 0.20, 0.12, 0.08], [0.10, 0.22, 0.14, 0.02], [0.14, 0.26, 0.16, -0.05], [0.18, 0.28, 0.18, -0.14], [0.35, 0.10, 0.05, -0.05]],    // about to take something
  pinch: [[0.85, 0.72, 0.30, 0.02], [1.02, 0.95, 0.45, 0], [1.18, 1.15, 0.60, 0], [1.25, 1.20, 0.65, 0], [0.95, 0.25, 0.30, 0.25]],                // something small between finger and thumb
  under: [[0.30, 0.42, 0.25, 0.10], [0.34, 0.46, 0.28, 0.02], [0.38, 0.48, 0.30, -0.05], [0.42, 0.50, 0.32, -0.14], [0.15, 0.20, 0.20, -0.05]]     // holding something up from below
};
const mixHands = (a, b, k) => a.map((f, i) => f.map((x, j) => x + (b[i][j] - x) * k));

/** the geometry facts of the model, read from its bones: DIM.at[bone], DIM.tips, DIM.radii */
function measure(root) {
  root.updateMatrixWorld(true); const at = {}, inv = new THREE.Matrix4(); root.traverse(o => { if (o.isBone) at[o.name] = o.getWorldPosition(V()); }); const { tips, radii } = root.getObjectByName('Upper').userData, D = { at, radii, tips: {}, axis: {}, upper: at.Fore.distanceTo(at.Upper), fore: at.Hand.distanceTo(at.Fore) };
  for (const n of NAMES) D.tips[n] = V(...tips[n]);
  // which way each finger bends: about a line across it, towards the palm
  for (const n of NAMES) { const u = D.tips[n].clone().sub(at[n + '1']).normalize(); D.axis[n] = n === 'Thumb' ? V().crossVectors(u, V(0.62, -0.62, -0.15)).normalize() : V().crossVectors(u, V(0, -1, 0)).normalize(); }
  return D;
}
const _q1 = Q(), _q2 = Q();
/** the turn of one finger bone, for a bend b */
function turn(D, name, j, f, out) {
  if (name === 'Thumb' && j === 0) return out.setFromAxisAngle(Z, f[0]).multiply(_q1.setFromAxisAngle(Y, -f[3])).multiply(_q1.setFromAxisAngle(THUMB, f[0] * 0.55));
  out.setFromAxisAngle(D.axis[name], f[j]); if (j === 0) out.premultiply(_q1.setFromAxisAngle(Y, f[3])); return out;
}
const THUMB = V(-0.58, -0.2, -0.78).normalize();

/* ---------- closing round something ---------- */
/** how a round handle lies in the hand: across the palm, slanted: by a little for an axe, by more for a rod, which
 *  points ahead. r: how thick. { at, dir (towards the thumb) } */
const SLANT = 0.26, inHand = (r, slant = SLANT) => ({ at: V(0.001, -0.0145 - r, -0.069), dir: V(-1, 0, -slant).normalize() });
/** the fingers closed round a handle r metres thick (its radius): each bends until it touches */
function closeRound(D, r, slant) {
  const { at, dir } = inHand(r, slant), hand = NAMES.map(() => [0, 0, 0, 0]), p = [V(), V(), V(), V()], q = [Q(), Q(), Q()], u = V(), w = V(), c = V();
  const joints = (n, f) => { const B = [D.at[n + '1'], D.at[n + '2'], D.at[n + '3'], D.tips[n]]; p[0].copy(B[0]).sub(D.at.Hand); let t = Q(); for (let j = 0; j < 3; j++) { t.multiply(turn(D, n, j, f, q[j])); p[j + 1].copy(B[j + 1]).sub(B[j]).applyQuaternion(t).add(p[j]); } };
  const gap = (a, b, ra, rb) => { let m = 9; for (let i = 0; i <= 6; i++) { u.lerpVectors(a, b, i / 6).sub(at); w.copy(dir).multiplyScalar(u.dot(dir)); m = Math.min(m, u.sub(w).length() - r - (ra + (rb - ra) * i / 6)); } return m; };
  NAMES.slice(0, 4).forEach((n, i) => { const f = hand[i], R = D.radii[n]; f[3] = [0.02, 0, 0, 0.03][i];
    for (const [j, max] of [[0, 1.35], [1, 1.75], [2, 1.2]]) for (f[j] = 0; f[j] < max; f[j] += 0.02) { joints(n, f); if (gap(p[j], p[j + 1], R[j], R[j + 1]) < -0.0012) break; } });
  // the thumb: round the front of the handle, resting on the first two fingers
  let best = 9; const f = [0, 0, 0, 0], T = D.radii.Thumb, mid = V(), goal = V(); for (const [n, i, k] of [['Index', 0, 0.55], ['Middle', 1, 0.45]]) { joints(n, hand[i]); goal.addScaledVector(p[1].clone().lerp(p[2], 0.6), k); }
  u.copy(goal).sub(at); w.copy(dir).multiplyScalar(u.dot(dir)); goal.addScaledVector(u.sub(w).normalize(), D.radii.Index[1] + T[2]);
  const away = v => { u.copy(v).sub(at); w.copy(dir).multiplyScalar(u.dot(dir)); return u.sub(w).length(); }, far = away(goal);
  for (f[0] = 0; f[0] < 1.7; f[0] += 0.1) for (f[3] = -0.5; f[3] < 0.8; f[3] += 0.1) for (f[1] = -0.1; f[1] < 1.0; f[1] += 0.1) for (f[2] = 0; f[2] < 1.2; f[2] += 0.15) {
    joints('Thumb', f); mid.lerpVectors(p[2], p[3], 0.6); const cost = mid.distanceTo(goal) * 6 + Math.abs(away(p[3]) - far) * 9 + Math.abs(away(p[2]) - far) * 5 + Math.max(0, -gap(p[1], p[2], T[1], T[2]) - 0.001) * 60 + Math.max(0, -gap(p[2], p[3], T[2], T[3]) - 0.001) * 60 + f[0] * 0.01 + f[1] * 0.02 + f[2] * 0.02 + Math.abs(f[3]) * 0.03;
    if (cost < best) { best = cost; hand[4] = [...f]; } }
  return hand;
}

/* ---------- posing ---------- */
const _w = V(), _s = V(), _d = V(), _e = V(), _a = V(), _b = V(), _h = V(), _m = new THREE.Matrix4(), _qf = Q(), _rel = Q(), _tw = Q();
/** forearm for an elbow at e: its turn, and how uneasy the wrist is. Returns { bend, twist } */
function ease(s, e, w, hand, out) {
  _a.subVectors(e, s).normalize(); _b.subVectors(w, e).normalize(); _h.crossVectors(_a, _b); if (_h.lengthSq() < 1e-8) _h.set(1, 0, 0); _h.normalize();
  out.h.copy(_h); out.a.copy(_a); _m.makeBasis(_h, _e.crossVectors(_b, _h).negate(), _e2.copy(_b).negate()); out.fore.setFromRotationMatrix(_m);
  _rel.copy(out.fore).invert().multiply(hand); if (_rel.w < 0) _rel.set(-_rel.x, -_rel.y, -_rel.z, -_rel.w);
  let t = 2 * Math.atan2(_rel.z, _rel.w); if (t > 1.6) t -= 2 * PI; if (t < 1.6 - 2 * PI) t += 2 * PI; out.twist = t;
  _tw.setFromAxisAngle(Z, t); out.swing.copy(_rel).multiply(_tw.clone().invert()); if (out.swing.w < 0) out.swing.set(-out.swing.x, -out.swing.y, -out.swing.z, -out.swing.w); out.bend = 2 * Math.acos(clamp(out.swing.w, -1, 1)); return out;
}
const _e2 = V(), trial = { h: V(), a: V(), fore: Q(), swing: Q(), twist: 0, bend: 0 };

/** one arm. side: 1 right, -1 left. Pose either as if it were the right one: the left is turned over afterwards (mirrored()) */
function makeLimb(model, D, side, mat) {
  const g = new THREE.Group(); g.scale.x = side; const inner = model.clone(true), B = {}, meshes = []; g.add(inner);
  inner.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isSkinnedMesh) meshes.push(o); }); const src = []; model.traverse(o => { if (o.isSkinnedMesh) src.push(o); });
  meshes.forEach((m, i) => { m.material = mat; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.bind(new THREE.Skeleton(src[i].skeleton.bones.map(b => B[b.name]), src[i].skeleton.boneInverses), new THREE.Matrix4()); });
  const pos = V(), rot = Q(), sh = V(), pole = V(), n1 = V(), n2 = V(), elbow = V(), info = { bend: 0, twist: 0, reach: 0 }; let swivel = null;
  return {
    g, side, bones: B, info,
    /** o: { at: where the wrist is, turn: which way the hand is turned, shoulder, out: which way the elbow likes to point, fingers } */
    pose(o) {
      pos.copy(o.at); rot.copy(o.turn); sh.copy(o.shoulder); pole.copy(o.out);
      const L1 = D.upper, L2 = D.fore, far = (L1 + L2) * 0.985; _d.subVectors(pos, sh); let len = _d.length(); info.reach = len / (L1 + L2); if (len > far) { sh.addScaledVector(_d, (len - far) / len); len = far; } if (len < 0.16) len = 0.16; _d.normalize();   // too far: the shoulder comes forward
      const c = (L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), along = L1 * c, off = L1 * Math.sqrt(Math.max(0, 1 - c * c)); n1.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); n2.crossVectors(_d, n1);
      const cost = k => { elbow.copy(sh).addScaledVector(_d, along).addScaledVector(n1, Math.cos(k) * off).addScaledVector(n2, Math.sin(k) * off); ease(sh, elbow, pos, rot, trial); const tw = trial.twist + 1.1; return trial.bend * trial.bend * 1.5 + tw * tw * 0.35 + (tw > 1.3 ? (tw - 1.3) ** 2 * 4 : 0) + k * k * 0.9; };
      let best = 1e9, at = 0; for (let k = -1.2; k <= 1.21; k += 0.2) { const q = cost(k); if (q < best) { best = q; at = k; } } const l = cost(at - 0.1), r = cost(at + 0.1), dd = l + r - 2 * best; if (dd > 1e-6) at += clamp(0.05 * (l - r) / dd, -0.1, 0.1);
      swivel = swivel === null || o.jump ? at : swivel + (at - swivel) * 0.35; cost(swivel); info.bend = trial.bend; info.twist = trial.twist; info.elbow = elbow;
      B.Upper.position.copy(sh); _m.makeBasis(trial.h, _d.crossVectors(trial.a, trial.h).negate(), _e2.copy(trial.a).negate()); B.Upper.quaternion.setFromRotationMatrix(_m);
      B.Fore.quaternion.copy(B.Upper.quaternion).invert().multiply(trial.fore); B.Fore2.quaternion.setFromAxisAngle(Z, trial.twist * 0.5); B.Fore3.quaternion.setFromAxisAngle(Z, trial.twist); B.Hand.quaternion.copy(trial.fore).invert().multiply(rot);
      NAMES.forEach((n, i) => { for (let j = 0; j < 3; j++) turn(D, n, j, o.fingers[i], B[n + (j + 1)].quaternion); });
    }
  };
}
/** where the wrist is and how the hand is turned when it holds a handle. m: the handle's place (its y runs along it); y: how far
 *  along it the hand is; round: how far round it the palm is; down: the thumb points down the handle */
const _hm = new THREE.Matrix4(), _hy = V(), _hx = V(), _hz = V();
function onHandle(m, y, r, round, down, out, slant) {
  const { at, dir } = inHand(r, slant); _hy.copy(dir).multiplyScalar(down ? -1 : 1); _hz.copy(Y).addScaledVector(_hy, -Y.dot(_hy)).normalize(); _hx.crossVectors(_hy, _hz); _hm.makeBasis(_hx, _hy, _hz).transpose();   // the hand's own axes turned into the handle's
  _m.makeRotationY(round).multiply(_hm); _qf.setFromRotationMatrix(_m); _w.copy(at).applyQuaternion(_qf).negate(); _w.y += y; out.turn.setFromRotationMatrix(_m2.extractRotation(m)).multiply(_qf); out.at.copy(_w).applyMatrix4(m); return out;
}
const _m2 = new THREE.Matrix4();
/** the same place seen in a mirror: for what the left arm holds */
function mirrored(m) { const e = m.elements; for (const i of [1, 2, 3, 4, 8, 12]) e[i] = -e[i]; return m; }
/** where the tips of the first finger and the thumb meet, from the wrist */
function pinchAt(D, hand) { const tip = n => { const f = hand[NAMES.indexOf(n)], t = Q(), p = D.at[n + '1'].clone().sub(D.at.Hand), B = [D.at[n + '1'], D.at[n + '2'], D.at[n + '3'], D.tips[n]]; for (let j = 0; j < 3; j++) { t.multiply(turn(D, n, j, f, Q())); p.add(B[j + 1].clone().sub(B[j]).applyQuaternion(t)); } return p; }; return tip('Index').lerp(tip('Thumb'), 0.5); }
export { HANDS, SLANT, mixHands, measure, closeRound, makeLimb, onHandle, mirrored, pinchAt };
