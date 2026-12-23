// How a body carries out a movement. A recording (assets/wildlife/) can't know the slope, the turn or where you are, so this small layer
// adds them on top, near you only: feet that stay where they landed, a head that looks, breathing, blinking, and a tail that comes round late.
//   const b = motion(wildlife('Croc'), 'Croc');  b.step(dt, { speed, turn, near, look: { x, y, z }, ground: (x, z) => height, puffed: 0 to 1 })
// Everything it turns is put back before the next moment, so the recording never knows.
import * as THREE from 'three';
import { clamp, angDiff } from '../core/math.js';
import { GAITS } from '../data/gaits.js';

/* look: the bones that turn towards something, and how far they go together (radians); chest: it breathes; breath: seconds for one; blink: its lids,
   and the most seconds between two; tail: it follows late; legs: [hip, knee, foot] in the order of the gait table */
const FOUR = ['FrontL', 'FrontR', 'BackL', 'BackR'].map(n => ['Leg', 'Low', 'Foot'].map(p => n.slice(0, -1) + p + n.slice(-1))), TAIL = n => Array.from({ length: n }, (_, i) => 'Tail' + (i + 1));
const BODY = {
  Croc: { look: ['Neck', 'Head'], most: 0.75, chest: 'Chest', breath: 5, blink: ['LidL', 'LidR'], often: 14, tail: TAIL(6), trail: 0.14, legs: FOUR, foot: 0.3 },
  Scout: { look: ['Neck1', 'Neck3', 'Head'], most: 1.2, tail: ['Tail1', 'Tail2', 'Tail3'], trail: 0.25, ears: [['Ear1L', 1], ['Ear1R', -1]], legs: [['FrontUpperLegL', 'FrontLowerLegL', 'IKFrontLegL'], ['FrontUpperLegR', 'FrontLowerLegR', 'IKFrontLegR'], ['BackUpperLegL', 'BackLowerLegL', 'IKBackLegL'], ['BackUpperLegR', 'BackLowerLegR', 'IKBackLegR']], roll: true },   // (his paws hang from the ground, as people's feet do)
  Pelican: { look: ['Neck2', 'Head'], most: 1.5, blink: ['LidL', 'LidR'], often: 9 },
  Hen: { look: ['Head'], most: 1.3, legs: [['LegL', 'ShankL', 'FootL'], ['LegR', 'ShankR', 'FootR']], roll: true },
  Gull: { look: ['Head'], most: 1.2, legs: [['LegL', 'ShankL', 'FootL'], ['LegR', 'ShankR', 'FootR']], roll: true },
  Cassowary: { look: ['Neck2', 'Head'], most: 1.4, legs: [['LegL', 'ShankL', 'FootL'], ['LegR', 'ShankR', 'FootR']], roll: true },
  Chick: { look: ['Neck2', 'Head'], most: 1.4, legs: [['LegL', 'ShankL', 'FootL'], ['LegR', 'ShankR', 'FootR']], roll: true },
  Goanna: { look: ['Neck', 'Head'], most: 1.0, tail: TAIL(6), trail: 0.14, legs: FOUR, foot: 0.12 },
  Wallaby: { look: ['Neck', 'Head'], most: 1.1, ears: [['EarL', 1], ['EarR', -1]], legs: [['ThighL', 'ShinL', 'FootL'], ['ThighR', 'ShinR', 'FootR']], roll: true },
  People: { look: ['Neck', 'Head'], most: 1.05, legs: [['UpperLegL', 'LowerLegL', 'FootL'], ['UpperLegR', 'LowerLegR', 'FootR']], roll: true }   // (their feet don't hang from their legs, and roll from heel to toe: only the height is put right)
};
const FEET = 12, FINE = 25;   // metres: feet are placed nearer than the first; the rest is done nearer than the second
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), W = new THREE.Quaternion(), I = new THREE.Quaternion();
let COUNT = 0;

function motion(m, kind) {
  const k = BODY[kind] || {}, bones = l => (l || []).map(n => m.bone(n)).filter(Boolean), look = bones(k.look), tail = bones(k.tail), lids = bones(k.blink), chest = k.chest && m.bone(k.chest), earsOf = (k.ears || []).map(([n, s]) => [m.bone(n), s]).filter(e => e[0]), legs = (k.legs || []).map(l => bones(l)).filter(l => l.length === 3);
  const kept = [], feet = legs.map(() => ({ down: false, x: 0, z: 0, ox: 0, oz: 0 })), S = { ear: 0, high: null, flick: 4, side: 0, yaw: 0, pitch: 0, trail: 0, air: COUNT++ * 1.7, wink: 2 + COUNT % 5, on: true };
  const keep = b => { kept.push([b, b.quaternion.clone(), b.scale.clone(), b.position.clone()]); };
  /** turn a bone by a turn given in the world's directions */
  const apply = (b, q) => { b.parent.getWorldQuaternion(P); b.quaternion.premultiply(I.copy(P).invert().multiply(q).multiply(P)); };
  const spin = (b, axis, a) => { if (Math.abs(a) > 1e-4) apply(b, Q.setFromAxisAngle(axis, a)); };

  function gaze(dt, at) {
    let yaw = 0, pitch = 0; const e = m.g.matrixWorld.elements, head = look[look.length - 1];
    if (at) { A.setFromMatrixPosition(head.matrixWorld); const dx = at.x - A.x, dz = at.z - A.z, far = Math.hypot(dx, dz); yaw = angDiff(Math.atan2(e[8], e[10]), Math.atan2(dx, dz)); if (Math.abs(yaw) > 2.3) yaw = 0; pitch = clamp(-Math.atan2((at.y === undefined ? A.y : at.y) - A.y, far + 0.3), -0.5, 0.4); }
    const go = Math.min(1, dt * 3.2); S.yaw += (clamp(yaw, -k.most, k.most) - S.yaw) * go; S.pitch += (pitch - S.pitch) * go; if (Math.abs(S.yaw) + Math.abs(S.pitch) < 0.004) return;
    D.set(e[0], e[1], e[2]).normalize(); C.set(e[4], e[5], e[6]).normalize(); const n = look.length; for (const b of look) { spin(b, C, S.yaw / n); spin(b, D, S.pitch / n); }
  }
  /** the foot of a leg to T, the knee staying on its own side */
  function leg([hip, low, foot]) {
    A.setFromMatrixPosition(hip.matrixWorld); B.setFromMatrixPosition(low.matrixWorld); C.setFromMatrixPosition(foot.matrixWorld); const l1 = A.distanceTo(B), l2 = B.distanceTo(C); D.subVectors(T, A); const d = clamp(D.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999); D.normalize();
    foot.getWorldQuaternion(W); const x = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), a = B.clone().sub(A), b = C.clone().sub(B); E.copy(a).addScaledVector(D, -a.dot(D)); if (E.lengthSq() < 1e-9) return; E.normalize();
    const to = D.clone().multiplyScalar(x).addScaledVector(E, h), rest = D.clone().multiplyScalar(d).sub(to), q1 = new THREE.Quaternion().setFromUnitVectors(a.normalize(), to.normalize()); b.applyQuaternion(q1).normalize(); const q2 = new THREE.Quaternion().setFromUnitVectors(b, rest.normalize());
    apply(hip, q1); hip.updateMatrixWorld(true); apply(low, q2); low.updateMatrixWorld(true); if (foot.parent !== low) { foot.position.copy(foot.parent.worldToLocal(T)); foot.updateMatrixWorld(true); return; } low.getWorldQuaternion(P); foot.quaternion.copy(P.invert().multiply(W)); foot.updateMatrixWorld(true);
  }
  function plant(dt, ground, size) {
    const now = m.now(), name = now.name.replace(/[LR]$/, ''), g = (GAITS[kind] || {})[name], e = m.g.matrixWorld.elements, nx = e[4], ny = e[5], nz = e[6], still = !g;
    legs.forEach((l, i) => {
      const f = feet[i]; C.setFromMatrixPosition(l[2].matrixWorld); const p = g ? (now.u - g.order[i] + 2) % 1 : 0, down = still || p < g.down * 0.86, pin = down && !k.roll;
      if (pin && !f.down) { f.x = C.x + f.ox; f.z = C.z + f.oz; } f.down = down;
      if (pin) { f.ox = f.x - C.x; f.oz = f.z - C.z; const far = Math.hypot(f.ox, f.oz), most = k.foot * size; if (far > most) { if (far > most * 4) f.ox = f.oz = 0; else { f.ox *= most / far; f.oz *= most / far; } f.x = C.x + f.ox; f.z = C.z + f.oz; } } else { const d = Math.exp(-dt * 11); f.ox *= d; f.oz *= d; }
      const x = C.x + f.ox, z = C.z + f.oz, plane = e[13] - ((x - e[12]) * nx + (z - e[14]) * nz) / ny, lift = clamp(ground(x, z) - plane, -0.22 * size, 0.22 * size); if (Math.abs(f.ox) + Math.abs(f.oz) + Math.abs(lift) < 0.004) return;
      for (const b of l) keep(b); T.set(x, C.y + lift, z); leg(l);
    });
  }
  return {
    m, feet, state: S,
    /** forget where the feet were: it has been put somewhere else */
    moved() { S.trail = 0; for (const f of feet) { f.down = false; f.ox = f.oz = 0; } },
    step(dt, { speed = 0, turn = 0, near = 0, look: at = null, ground = null, puffed = 0, afloat = false } = {}) {
      for (const [b, q, s, p] of kept) { b.quaternion.copy(q); b.scale.copy(s); b.position.copy(p); } kept.length = 0;
      if (m.detail) m.detail(near); m.step(dt, afloat ? 0 : speed, afloat ? 0 : turn); if (near > FINE || !S.on || !m.g.visible) { this.moved(); return; }
      m.g.updateMatrixWorld(true); const size = m.g.scale.y; for (const b of [...look, ...tail, ...lids, ...earsOf.map(e => e[0])]) keep(b);
      if (look.length) gaze(dt, at);
      if (tail.length) { S.trail += (turn - S.trail) * Math.min(1, dt * 2.6); if (Math.abs(S.trail) > 0.01) { const e = m.g.matrixWorld.elements; C.set(e[4], e[5], e[6]).normalize(); for (const b of tail) spin(b, C, -clamp(S.trail, -1.2, 1.2) * k.trail); } }
      if (earsOf.length) {   // the ears come after the head, up and down; and now and then one of them flicks
        const y = B.setFromMatrixPosition(earsOf[0][0].matrixWorld).y, v = S.high === null ? 0 : clamp((y - S.high) / Math.max(dt, 1e-3), -2, 2); S.high = y; S.ear += (clamp(v * 0.55, -0.5, 0.5) - S.ear) * Math.min(1, dt * 14); S.flick -= dt; if (S.flick < -0.22) { S.flick = 2 + Math.random() * 7; S.side = Math.random() < 0.5 ? 0 : 1; }
        const e = m.g.matrixWorld.elements; D.set(e[0], e[1], e[2]).normalize(); earsOf.forEach(([b], i) => spin(b, D, -S.ear - (S.flick < 0 && i === S.side ? 0.6 * Math.sin(-S.flick / 0.22 * Math.PI) : 0)));
      }
      if (chest) { S.air += dt * (1 + puffed * 1.6) / k.breath; keep(chest); const s = 1 + (0.016 + 0.014 * puffed) * Math.sin(S.air * Math.PI * 2); chest.scale.set(s, s, 1); }
      if (lids.length) { S.wink -= dt; if (S.wink < -0.28) S.wink = 1.5 + Math.random() * k.often; if (S.wink < 0) { const s = Math.sin(Math.min(1, -S.wink / 0.28) * Math.PI); for (const b of lids) b.scale.setScalar(Math.max(b.scale.x, 0.3 + 0.7 * s)); } }
      if (ground && near < FEET && legs.length) { if (look.length || chest) m.g.updateMatrixWorld(true); plant(dt, ground, size); } else this.moved();
    }
  };
}
export { BODY as MOTION, motion };
