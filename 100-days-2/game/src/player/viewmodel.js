// The tool held in view and the swing animation.

import './movement.js';   // load order: runs after this
import * as THREE from 'three';
import { MAT_VC, MAT_VC_TOOL } from '../gfx/core.js';
import { G, R } from '../state.js';
import { toolModel } from '../models/tools.js';
import { heldId } from './inventory.js';
import { resolveSwing } from './targeting.js';
import { uiDirty } from '../ui/hud.js';


/* ---------- held tool view model ---------- */
function refreshViewModel() {
  const id = heldId(); if (R.vmId === id) return;
  if (R.vm) R.camera.remove(R.vm);
  R.vm = toolModel(id); R.vmId = id; R.vm.traverse(o => { if (o.material === MAT_VC) o.material = MAT_VC_TOOL; }); R.camera.add(R.vm); uiDirty();
  if (R.torchLight) { R.torchLight.userData.on = R.vm.userData.cls === 'torch'; R.torchLight.color.setHex(0xffa850); }
}
function swingNow(dur) { if (R.swing <= 0) { R.swing = R.swingDur = dur; R.swingHit = true; } }
// the forearm goes from the wrist to your elbow, wherever the tool turns the
// hand; a wrist only bends so far
const ELBOW = new THREE.Vector3(0.46, -0.60, -0.02), WRIST_BEND = 0.8, _elbow = new THREE.Vector3(), _back = new THREE.Vector3(0, 0, 1), _arm = new THREE.Vector3(), _hand = new THREE.Vector3(), _qi = new THREE.Quaternion();
function aimSleeve(vm, lift, push) {   // lift, push: how far a swing raises the elbow and brings it forward
  const { sleeve, arm } = vm.userData; if (!sleeve) return;
  _arm.copy(sleeve.position).add(sleeve.parent.position).applyQuaternion(vm.quaternion).add(vm.position).sub(_elbow.set(ELBOW.x, ELBOW.y + lift, ELBOW.z - push)).applyQuaternion(_qi.copy(vm.quaternion).invert()).normalize();
  const a = _arm.angleTo(arm); _hand.copy(arm); if (a > WRIST_BEND) _arm.lerpVectors(_hand, _arm, WRIST_BEND / a).normalize();
  sleeve.quaternion.setFromUnitVectors(_back, _arm.negate());
}
let reach = 0, out = 0;   // the empty hand: seconds it stays up, and how far up it is (0 to 1)
function updateViewModel(dt) {
  refreshViewModel();
  const vm = R.vm, cls = vm.userData.cls, sway = Math.sin(R.bob) * 0.012, s2 = Math.cos(R.bob * 0.5) * 0.01;
  let px = 0.36, py = -0.4, pz = -0.62, rx = -0.5, ry = -0.15, rz = 0.08;
  if (cls === 'rod') { px = 0.34; py = -0.42; pz = -0.5; rx = -0.95; }
  if (cls === 'hands') { px = 0.3; py = -0.34; pz = -0.62; rx = -0.35; ry = 0.25; rz = 0.15; }
  if (cls === 'torch') { px = 0.42; py = -0.55; pz = -0.85; rx = -0.15; ry = -0.1; rz = 0.12; }
  let lift = 0, push = 0;
  // an empty hand with nothing to do is out of sight. It comes up when it reaches for something, then drops away
  if (cls === 'hands') { reach = R.swing > 0 ? 0.45 : Math.max(0, reach - dt); out += ((reach > 0 ? 1 : 0) - out) * Math.min(1, dt * (reach > 0 ? 16 : 7)); vm.visible = out > 0.03 && !R.armsOut; py -= (1 - out) * 0.55; } else { vm.visible = !(R.fish && R.fish.phase === 'show'); reach = out = 0; }   // the rod is put down while you hold up a catch
  if (R.swing > 0) {
    R.swing -= dt; const t = 1 - Math.max(0, R.swing) / R.swingDur, a = Math.sin(t * Math.PI);
    if (cls === 'hands') { pz -= a * 0.45; py += a * 0.16; rx -= a * 0.4; push = a * 0.3; }
    else { rx -= a * 1.05; rz -= a * 0.35; px -= a * 0.12; py += a * 0.1; pz -= a * 0.1; lift = a * 0.42; push = a * 0.1; }   // (turned 1.35 and stayed as near, which no wrist can do)
    if (!R.swingHit && t >= 0.45) { R.swingHit = true; resolveSwing(); }
  }
  if (R.fish) {   // the rod leans back for the throw, and dips as the fish pulls
    const f = R.fish; rx += f.phase === 'power' ? 0.25 + f.power * 0.75 : f.phase === 'fight' ? 0.45 - f.fight.tension * 0.3 + (f.pull ? Math.sin(R.t * 16) * 0.012 : 0) : 0.25 + (f.phase === 'bite' ? Math.sin(R.t * 40) * 0.05 : 0);
  }
  vm.position.set(px + sway, py + Math.abs(s2) - (G.p.vy !== 0 ? 0.02 : 0), pz); vm.rotation.set(rx, ry, rz); aimSleeve(vm, lift, push);
  if (vm.userData.flame) { const f = vm.userData.flame; f.scale.set(0.55 + Math.sin(R.t * 23) * 0.05, 0.55 + Math.sin(R.t * 17) * 0.1, 0.55); }
}

export { refreshViewModel, swingNow, updateViewModel };
