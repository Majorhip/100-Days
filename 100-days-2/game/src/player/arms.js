// What your two arms do: hold a tool, turn the reel, paddle, swim, hold up a fish, reach for things, push the boat.
//
// Each frame every job says where the hands are, which way they are turned and what the fingers do; the shoulder, elbow and
// forearm follow by themselves (src/models/limb.js). Going from one job to another, the hands travel there: they never jump.
//
// Holding the paddle and swimming take both hands. What was in your hand goes away by itself (stow() in inventory.js) and
// comes back when your hands are free. In a kayak, empty hands hold the paddle. Choose the rod and the paddle lies on the
// deck; paddle, and the rod goes away.
import * as THREE from 'three';
import { G, R } from '../state.js';
import { stow, unstow } from './inventory.js';
import { refreshViewModel } from './viewmodel.js';
import { ARM, fist } from '../models/arm.js';
import { HANDS, SLANT, mixHands, onHandle, mirrored, pinchAt } from '../models/limb.js';

const FREE = 0.4;   // seconds your hands are free before you take the rod out again
let free = 0;
/** every frame, before the tool in view is moved (src/boot.js) */
function updateArms(dt) {
  const kayak = !!(R.aboard && R.boatModel && R.boatModel.userData.paddle), was = G.p.held;
  if (R.swim || R.dive) { if (!(R.dive && G.p.held === 'spear')) stow(); free = 0; }   // (a speargun is the one thing you can hold under water)
  else if (kayak) { if (G.p.held !== 'hands') R.stowed = null; free = 0; }   // (you chose something: the paddle is on the deck)
  else if (R.stowed && (free += dt) > FREE) unstow();
  if (was !== G.p.held) refreshViewModel();
  R.paddling = kayak && G.p.held === 'hands'; R.armsOut = !!(R.swim || R.dive) || R.paddling;
}

/* ---------- places and turns ----------
   In front of your eyes: x right, y up, z towards you. The left arm's are written as if in a mirror, so both hands are given like a
   right hand. A turn is [nose down or up, left or right, rolled]: at 0 the fingers point ahead and the palm is down. Rolled by
   -1.57 the thumb is on top; by 3.14 the palm is up. */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = new THREE.Euler(0, 0, 0, 'YXZ'), turned = (r, q) => q.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ')), ease = k => k * k * (3 - 2 * k);
const SHOULDER = [0.19, -0.28, 0.07], ELBOW = [0.55, -1, 0.05];
const job = () => ({ at: V(), turn: new THREE.Quaternion(), shoulder: V(...SHOULDER), out: V(...ELBOW), fingers: HANDS.easy });
const want = [job(), job()], shown = [job(), job()], from = [job(), job()], task = ['', ''], blend = [1, 1], _m = new THREE.Matrix4(), _c = new THREE.Matrix4(), _v = V();
const put = (o, at, turn, fingers) => { o.at.set(at[0], at[1], at[2]); turned(turn, o.turn); o.fingers = fingers; };
const DOWN = [0.30, -0.80, -0.22];   // out of sight

/** a place on something in the world, seen from your eyes */
const seen = (obj, m) => m.multiplyMatrices(_c.copy(R.camera.matrixWorld).invert(), obj.matrixWorld);

/* ---------- a round handle ----------
   grip: how far along it (y), how thick, how far round it the palm is, and how much it slants across the palm (as usual, if it doesn't say).
   For the left hand the handle is turned over in a mirror. round and slant are set so that the wrist stays nearly straight: a real one bends
   about 70 degrees back and 30 to the side, and looks wrong well before that. tests/browser/arms.test.js measures it */
const GRIPS = { axe: [{ y: 0.0, r: 0.0205, round: 1.4 }], pick: [{ y: 0.09, r: 0.0200, round: 1.65 }, { y: -0.09, r: 0.0200, round: 1.62 }], torch: [{ y: 0, r: 0.0235, round: 1.0 }], rod: [{ y: 0.0, r: 0.0210, round: 1.55, slant: 0.69 }, { y: -0.13, r: 0.0215, round: 1.8 }], spear: [{ y: -0.012, r: 0.0185, round: 0.30 }], paddle: { r: 0.0155, round: 1.3, at: 0.28 } };
const LOOSE = 0.69;   // as a chop comes down (R.chop) the handle turns in the palm, as a real one does, and the wrist stays easy
function hold(i, m, g) {
  if (i) mirrored(m); const k = g.slant ? 0 : R.chop || 0; onHandle(m, g.y, g.r, g.round, g.down, want[i], g.slant || SLANT + (LOOSE - SLANT) * k); want[i].fingers = fist(g.r, g.slant || SLANT); if (k > 0) want[i].fingers = mixHands(want[i].fingers, fist(g.r, LOOSE), k);
}

/* ---------- swimming ----------
   One breaststroke, for the right hand: [when, x, y, z, turn x 3]. Out in front, round to the side with the palm pushing out and
   back, in under the chin, and forward again. Standing still, the hands go to and fro and keep you up */
const STROKE = [[0, 0.060, -0.225, -0.60, -0.06, 0.10, -0.10], [0.18, 0.062, -0.230, -0.62, -0.06, 0.10, 0.10], [0.42, 0.34, -0.245, -0.50, -0.12, -0.50, 0.60], [0.58, 0.31, -0.300, -0.38, -0.50, -0.05, 0.25], [0.74, 0.14, -0.300, -0.34, -0.15, 0.35, -0.80], [0.87, 0.08, -0.250, -0.42, 0.04, 0.20, -0.60], [1, 0.060, -0.225, -0.60, -0.06, 0.10, -0.10]];
/* Under water: a long pull from out in front right back past your sides, then the hands slip forward again close to your chest */
const DIVE = [[0, 0.065, -0.150, -0.62, 0.05, 0.08, -0.10], [0.22, 0.070, -0.155, -0.63, 0.05, 0.05, 0.15], [0.42, 0.40, -0.150, -0.48, 0.00, -0.60, 0.80], [0.56, 0.44, -0.280, -0.27, -0.50, -0.35, 0.70], [0.70, 0.26, -0.430, -0.14, -0.60, 0.05, -0.10], [0.86, 0.10, -0.290, -0.36, 0.05, 0.25, -0.70], [1, 0.065, -0.150, -0.62, 0.05, 0.08, -0.10]];
function strokeAt(t, STROKE) {   // a smooth curve through them (Catmull-Rom)
  const n = STROKE.length - 1; let i = 0; while (i < n - 1 && t > STROKE[i + 1][0]) i++; const a = STROKE[i], b = STROKE[i + 1], p = i ? STROKE[i - 1] : STROKE[n - 1], q = i < n - 1 ? STROKE[i + 2] : STROKE[1], h = b[0] - a[0], k = (t - a[0]) / h, hp = i ? a[0] - p[0] : 1 - STROKE[n - 1][0], hq = i < n - 1 ? q[0] - b[0] : STROKE[1][0];
  return [1, 2, 3, 4, 5, 6].map(j => { const ma = (b[j] - p[j]) / (h + hp) * h, mb = (q[j] - a[j]) / (h + hq) * h, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * ma + (-2 * k3 + 3 * k2) * b[j] + (k3 - k2) * mb; });
}
let stroke = 0, going = 0, lastX = 0, lastY = 0, lastZ = 0, pull = 0;
function swimming(dt) {
  const p = G.p, v = Math.hypot(p.x - lastX, p.z - lastZ, R.dive ? p.y - lastY : 0) / Math.max(dt, 1e-3); lastX = p.x; lastY = p.y; lastZ = p.z; going += ((v > 0.4 ? 1 : 0) - going) * Math.min(1, dt * 3.5); if (!R.swim && !R.dive) { stroke = 0; return; }
  const under = !!R.dive; stroke = (stroke + dt * (under ? 0.46 : 0.62)) % 1; const s = strokeAt(stroke, under ? DIVE : STROKE), deep = under ? 0.055 : 0, k = ease(Math.min(1, Math.max(0, going)));
  for (const i of [0, 1]) {
    const w = R.t * 2.6 + i * 0.5, still = [0.27 + Math.sin(w) * 0.10, -0.325 + deep + Math.cos(w * 2) * 0.012, -0.47 + Math.cos(w) * 0.03, -0.08, 0.22 - Math.sin(w) * 0.25, Math.cos(w) * 0.42]; const a = s.map((x, j) => still[j] + (x - still[j]) * k);
    put(want[i], a, a.slice(3), HANDS.flat); want[i].out.set(0.9, -0.75, 0.1);
  }
}

/* ---------- the speargun ----------
   One hand aims it and the other swims. Loading (R.spear === 'loading'), the other hand pulls the rubber back to the notch: R.spearAt
   says how far, 0 to 1; without it a pull takes 1.4 seconds */
function loadSpear(vm, dt) {
  const u = vm.userData, loading = R.spear === 'loading'; pull = loading ? (R.spearAt !== undefined ? R.spearAt : Math.min(1, pull + dt / 1.4)) : 0;
  const k = loading ? ease(Math.min(1, Math.max(0, (pull - 0.28) / 0.57))) : R.spear === 'ready' ? 1 : 0; if (u.load) { u.load(k); u.spear.visible = loading || R.spear === 'ready'; } if (!loading) return false;
  _v.copy(u.band).applyMatrix4(_m.copy(vm.matrix)); _v.x = -_v.x; const o = want[1]; hook = hook || pinchAt(ARM.D, HANDS.pinch); turned([0.10, 0.35, -0.9], o.turn); o.at.copy(hook).applyQuaternion(o.turn).negate().add(_v); o.fingers = HANDS.pinch; o.out.set(0.8, -0.8, 0.1); return true;
}
let hook = null;

/* ---------- the fish you caught, on your two open hands ---------- */
function holdFish(f) {
  const g = f.hands; if (!g || f.phase === 'land' && f.go < 0.45) return false; g.g.updateMatrixWorld(); seen(g.g, _m);
  for (const i of [0, 1]) {
    _v.copy(g.at[i]).applyMatrix4(_m); if (i) _v.x = -_v.x; const o = want[i]; turned([0.18, 0.30, Math.PI - 0.12], o.turn); o.at.set(0.004, -0.022, -0.082).applyQuaternion(o.turn).negate().add(_v); o.fingers = HANDS.under; o.out.set(0.45, -1, 0.1);
  }
  return true;
}

/* ---------- turning the reel ---------- */
let spin = 0, rate = 0, knobHold = null;
function reel(i, vm, f, dt) {
  const c = vm.userData.crank; if (!c) return false; const wind = f.phase === 'fight' ? (f.pull ? (f.fight.mode === 'run' ? 3 : 11) : f.fight.mode === 'run' ? -14 : 0) : f.phase === 'work' && f.w && f.w.held > 0.15 ? 8 : f.phase === 'land' ? 9 : 0;
  rate += (wind - rate) * Math.min(1, dt * 9); spin += rate * dt; c.g.rotation.x = -spin;
  _v.copy(c.knob).applyAxisAngle(X, -spin).add(c.g.position).applyMatrix4(_m.copy(vm.matrix)); if (i) _v.x = -_v.x;
  const o = want[i]; knobHold = knobHold || pinchAt(ARM.D, HANDS.pinch); turned([0.50, 0.50, -1.05], o.turn); o.at.copy(knobHold).applyQuaternion(o.turn).negate().add(_v); o.fingers = HANDS.pinch; o.out.set(0.6, -1, 0.1); return true;
}
const X = V(1, 0, 0);

/* ---------- reaching for something ---------- */
function reachOut(o) {
  const t = R.swing > 0 ? 1 - R.swing / R.swingDur : 1, k = Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5), back = ease(Math.max(0, (t - 0.55) / 0.45)), z = -0.40 - k * 0.24 + back * 0.22, close = ease(Math.min(1, Math.max(0, (t - 0.30) / 0.22)));
  put(o, [0.20 - k * 0.09 + back * 0.06, -0.31 + k * 0.10 - back * 0.10, z], [-0.05, 0.22, -0.75 + 0.2 * k], mixHands(HANDS.open, HANDS.pinch, close));
}

const _turn = new THREE.Quaternion(), _yaw = new THREE.Quaternion(), UP = V(0, 1, 0);
/** every frame, after the tool has moved: give both arms their jobs, and pose them */
function poseArms(dt) {
  const L = R.limbs; if (!L) return; const vm = R.vm, cls = vm.userData.cls, f = R.fish, busy = ['', '']; R.camera.updateMatrixWorld(); vm.updateMatrix();
  for (const o of want) { o.shoulder.set(...SHOULDER); o.out.set(...ELBOW); }
  swimming(dt);
  if (R.swim || R.dive) {
    busy[0] = busy[1] = R.dive ? 'dive' : 'swim';
    if (cls === 'spear' && R.dive) { hold(0, _m.copy(vm.matrix), GRIPS.spear[0]); want[0].out.set(0.6, -1, 0.1); busy[0] = R.vmId; if (loadSpear(vm, dt)) busy[1] = 'load'; }
  }
  else if (R.paddling) {
    /* The boat has just moved, so its place must be worked out again first (updateMatrixWorld would use the last frame's, and the hands would hop beside
       the paddle). And you sit in the boat: when you look round, your shoulders stay behind with the paddle; looking up and down they come half way */
    const p = R.boatModel.userData.paddle; p.updateWorldMatrix(true, false); const g = GRIPS.paddle; _turn.setFromEuler(E.set(-G.p.pitch * 0.5, 0, 0)).multiply(_yaw.setFromAxisAngle(UP, R.boat.b.yaw - G.p.yaw));
    for (const i of [0, 1]) { const o = want[i], side = i ? -1 : 1; for (const v of [o.shoulder.set(SHOULDER[0] * side, SHOULDER[1], SHOULDER[2]), o.out.set(0.8 * side, -0.9, 0.15)]) { v.applyQuaternion(_turn); v.x *= side; } seen(p, _m); if (i) mirrored(_m); _m.multiply(_c.makeRotationZ(Math.PI / 2)); onHandle(_m, -g.at, g.r, g.round, false, want[i]); want[i].fingers = fist(g.r); busy[i] = 'paddle'; }
  } else if (f && (f.phase === 'show' || f.phase === 'land') && holdFish(f)) busy[0] = busy[1] = 'fish';
  else if (R.pushing) { for (const i of [0, 1]) { put(want[i], [0.17, -0.30 + Math.sin(R.bob + i * 2) * 0.008, -0.50 - Math.sin(R.t * 5) * 0.015], [1.0, 0.12, 0.1], HANDS.open); busy[i] = 'push'; } }
  else if (cls === 'hands') { if (vm.visible) { reachOut(want[0]); busy[0] = 'reach'; } }
  else if (GRIPS[cls]) {
    const g = GRIPS[cls]; hold(0, _m.copy(vm.matrix), g[0]); busy[0] = R.vmId;
    if (cls === 'rod' && f) { if (f.phase === 'power' || f.phase === 'fly') { hold(1, _m.copy(vm.matrix), g[1]); busy[1] = 'butt'; } else if (reel(1, vm, f, dt)) busy[1] = 'reel'; }
    else if (g[1] && cls !== 'rod') { hold(1, _m.copy(vm.matrix), g[1]); busy[1] = R.vmId; }
  }
  for (const i of [0, 1]) {
    const o = want[i], s = shown[i], a = from[i], gone = !busy[i];
    if (gone) { put(o, DOWN, [-0.3, 0, -0.8], HANDS.easy); }
    if (busy[i] !== task[i]) {   // a new job: go there from where the hand is
      a.at.copy(s.at); a.turn.copy(s.turn); a.fingers = s.fingers; blend[i] = 0; const tool = busy[i] && busy[i] === R.vmId;
      if (!L[i].g.visible) { a.at.set(...DOWN); a.turn.copy(o.turn); a.fingers = o.fingers; } if (tool) blend[i] = 1;   // (a tool comes up in the hand)
      task[i] = busy[i];
    }
    blend[i] = Math.min(1, blend[i] + dt / (busy[i] === 'reach' ? 0.10 : 0.30)); const k = ease(blend[i]);
    s.at.lerpVectors(a.at, o.at, k); s.turn.copy(a.turn).slerp(o.turn, k); s.fingers = k < 1 ? mixHands(a.fingers, o.fingers, k) : o.fingers; s.shoulder.copy(o.shoulder); s.out.copy(o.out);
    const on = !(gone && blend[i] >= 1); s.jump = on && !L[i].g.visible; L[i].g.visible = on; if (on) L[i].pose(s);
  }
}

export { updateArms, poseArms };
