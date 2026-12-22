// Both hands at once: holding the paddle, and swimming. While they are busy you can't hold anything else.
//
// What was in your hand goes away by itself (stow() in inventory.js) and comes back when your hands are free.
// In a kayak, empty hands hold the paddle. Choose the rod and the paddle lies on the deck; paddle, and the rod goes away.
import * as THREE from 'three';
import { G, R } from '../state.js';
import { stow, unstow } from './inventory.js';
import { refreshViewModel } from './viewmodel.js';
import { toolModel } from '../models/tools.js';

const BEND = 0.8, FREE = 0.4;   // how far a wrist bends; seconds your hands are free before you take the rod out again
const _e = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), BACK = new THREE.Vector3(0, 0, 1);
/** turn the forearm towards the elbow. arm: a hand model; elbow: in the space the arm sits in */
function aim(arm, elbow) {
  const { sleeve, arm: dir } = arm.userData; if (!sleeve) return;
  arm.updateMatrix(); _e.copy(elbow).applyMatrix4(_m.copy(arm.matrix).invert()); _d.copy(sleeve.position); if (sleeve.parent !== arm) _d.add(sleeve.parent.position);
  _d.sub(_e).normalize(); const a = _d.angleTo(dir); if (a > BEND) _d.lerpVectors(dir, _e.copy(_d), BEND / a).normalize();
  sleeve.quaternion.setFromUnitVectors(BACK, _d.negate());
}
/** a right hand and its mirror image, on a parent. Each arm sits in a holder that is turned over for the left */
function pair(parent, make) {
  return [1, -1].map(side => { const holder = new THREE.Group(), arm = make(); holder.scale.x = side; holder.add(arm); parent.add(holder); return { side, holder, arm }; });
}

/* ---------- on the paddle ---------- */
let grips = null; const ELBOW = new THREE.Vector3(0.44, 0.40, 0.36), _el = new THREE.Vector3(), HOLD = 0.34;
function paddleArms(on) {
  if (!grips) { if (!on) return; grips = pair(R.boatModel.userData.paddle, () => (R.handModel && R.handModel('grip')) || toolModel('hands')); }
  for (const g of grips) g.holder.visible = on; if (!on) return;
  const p = R.boatModel.userData.paddle; p.updateMatrix();
  for (const { side, arm } of grips) {
    arm.position.set(HOLD, 0, 0); arm.rotation.set(-0.25, 0, Math.PI / 2);   // over the top of the shaft, thumbs inwards
    _el.set(ELBOW.x * side, ELBOW.y, ELBOW.z).applyMatrix4(_m.copy(p.matrix).invert()); _el.x *= side; aim(arm, _el);
  }
}

/* ---------- swimming: breaststroke, or treading water ---------- */
let swims = null, stroke = 0, going = 0, up = 0, lastX = 0, lastZ = 0; const SHOULDER = new THREE.Vector3(0.40, -0.62, 0.02);
/* where the right hand is through one stroke: out in front, round to the side, in under the chin, and forward again */
const STROKE = [[0, 0.10, -0.27, -0.80, 0], [0.45, 0.50, -0.34, -0.52, 0.7], [0.70, 0.17, -0.44, -0.42, 0.3], [1, 0.10, -0.27, -0.80, 0]];
function at(t) { let i = 0; while (t > STROKE[i + 1][0]) i++; const a = STROKE[i], b = STROKE[i + 1], k = (t - a[0]) / (b[0] - a[0]), s = k * k * (3 - 2 * k); return [1, 2, 3, 4].map(j => a[j] + (b[j] - a[j]) * s); }
function swimArms(dt) {
  const on = !!R.swim, p = G.p, v = Math.hypot(p.x - lastX, p.z - lastZ) / Math.max(dt, 1e-3); lastX = p.x; lastZ = p.z;
  up += ((on ? 1 : 0) - up) * Math.min(1, dt * 7); if (!swims) { if (!on) return; swims = pair(R.camera, () => toolModel('hands')); }
  const show = on || up > 0.03 && !R.aboard; for (const s of swims) s.holder.visible = show; if (!show) return;
  going += ((v > 0.4 ? 1 : 0) - going) * Math.min(1, dt * 5); stroke = (stroke + dt * 0.62) % 1;
  const [x, y, z, turn] = at(stroke), w = R.t * 2.4, k = going;
  for (const { arm } of swims) {
    arm.position.set((0.36 + Math.sin(w) * 0.07) * (1 - k) + x * k, (-0.37 + Math.cos(w) * 0.02) * (1 - k) + y * k - (1 - up) * 0.5, -0.56 * (1 - k) + z * k);
    arm.rotation.set(-0.75, 0.25 * (1 - k) - turn * 0.6 * k, 0.5 * (1 - k) + (0.35 + turn * 0.5) * k); aim(arm, SHOULDER);
  }
}

let free = 0;
/** every frame, before the tool in view is drawn (src/boot.js) */
function updateArms(dt) {
  const kayak = !!(R.aboard && R.boatModel && R.boatModel.userData.paddle), was = G.p.held;
  if (R.swim) { stow(); free = 0; }
  else if (kayak) { if (G.p.held !== 'hands') R.stowed = null; free = 0; }   // (you chose something: the paddle is on the deck)
  else if (R.stowed && (free += dt) > FREE) unstow();
  if (was !== G.p.held) refreshViewModel();
  R.paddling = kayak && G.p.held === 'hands'; R.armsOut = !!R.swim || R.paddling;
  paddleArms(R.paddling); swimArms(dt);
}

export { updateArms };
