// The tool held in view and how it moves: walking, chopping, casting, a fish pulling. The arms follow (src/player/arms.js).

import './movement.js';   // load order: runs after this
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
/* Where each tool is held, in front of your eyes: [x, y, z, turned about x, y, z]. The arms follow it (src/player/arms.js) */
const AT = { axe: [0.29, -0.29, -0.54, -0.42, -0.15, 0.10], pick: [0.12, -0.28, -0.51, -0.34, -0.02, -0.25], torch: [0.33, -0.33, -0.54, -0.18, -0.09, 0.08], rod: [0.24, -0.32, -0.53, -0.79, -0.08, 0.07], rodTwo: [0.15, -0.31, -0.53, -0.80, 0.04, 0.05], spear: [0.17, -0.235, -0.36, 0.03, 0.06, 0.05], hands: [0, 0, 0, 0, 0, 0] };
const now = [0, 0, 0, 0, 0, 0], goal = [0, 0, 0, 0, 0, 0]; let last = null, draw = 0, reach = 0;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** a chop, t from 0 to 1: how far the tool is over. Back first (below 0), then down hard, then slowly up again. It hits at 0.45 */
const chop = t => t < 0.26 ? -0.45 * smooth(0, 0.26, t) : t < 0.47 ? -0.45 + 1.45 * ((t - 0.26) / 0.21) ** 2 : 1 - smooth(0.52, 1, t);
function updateViewModel(dt) {
  refreshViewModel();
  const vm = R.vm, cls = vm.userData.cls, f = R.fish, hands = cls === 'hands', two = cls === 'rod' && f && f.phase !== 'show';
  if (last !== R.vmId) { last = R.vmId; draw = 1; } draw = Math.max(0, draw - dt / 0.28);   // a tool comes up from below
  const A = AT[two ? 'rodTwo' : cls] || AT.axe; for (let i = 0; i < 6; i++) goal[i] = A[i];
  if (two) {   // the rod goes back over your shoulder for the throw, dips as the fish pulls, and leans where you lean it
    if (f.phase === 'power' || f.phase === 'fly') goal[5] -= 0.20;   // the butt by your left side
    if (f.phase === 'power') { goal[0] += 0.05; goal[1] += 0.06 + f.power * 0.12; goal[2] += 0.06 * f.power; goal[3] += 0.45 + f.power * 0.85; }
    else if (f.phase === 'fight') { const k = f.fight.tension, l = f.lean || 0; goal[3] += 0.42 - k * 0.24 + (f.pull ? 0.10 : 0); goal[5] -= l * 0.42; goal[0] += l * 0.07; goal[1] += 0.03; }
    else if (f.phase === 'land') { goal[3] += 0.75; goal[1] += 0.05; } else goal[3] += 0.22;
  }
  if (cls === 'spear' && R.spear === 'loading') { goal[0] = 0.09; goal[1] = -0.27; goal[2] = -0.22; goal[3] = 0.20; goal[4] = 0.10; }   // its end against your chest
  const quick = draw > 0.9 ? 1 : Math.min(1, dt * (f && f.phase === 'fly' ? 22 : 11)); for (let i = 0; i < 6; i++) now[i] += (goal[i] - now[i]) * quick;
  let [px, py, pz, rx, ry, rz] = now; const bob = 1 - 0.6 * (two ? 1 : 0); px += Math.sin(R.bob) * 0.010 * bob; py += Math.abs(Math.cos(R.bob * 0.5)) * 0.009 * bob + Math.sin(R.t * 1.5) * 0.0025 - (G.p.vy !== 0 ? 0.02 : 0) - draw * draw * 0.5;
  R.chop = 0;   // how far over a chop is, 0 to 1 (src/player/arms.js)
  if (R.swing > 0) {
    R.swing -= dt; const t = 1 - Math.max(0, R.swing) / R.swingDur; R.swingAt = t;
    if (cls === 'rod') { const a = Math.sin(t * Math.PI); rx -= a * (two ? 0.6 : 0.5); pz -= a * 0.10; py += a * 0.04; }   // the throw
    else if (cls === 'spear') { const a = Math.exp(-t * 6) * Math.sin(Math.min(1, t * 9) * Math.PI / 2); rx += a * 0.12; pz += a * 0.07; }   // it kicks
    else if (!hands) { const a = chop(t), h = R.chop = Math.max(0, a); rx -= a * (a < 0 ? 0.95 : 0.72); ry += a * 0.10; rz += a * (cls === 'pick' ? 0.05 : 0.22); px -= h * (cls === 'pick' ? 0.05 : 0.12); py += (a < 0 ? -a * 0.22 : -a * 0.10); pz -= h * 0.02; }
    if (!R.swingHit && t >= 0.45) { R.swingHit = true; resolveSwing(); }
  }
  if (two) { if (f.phase === 'bite') rx += Math.sin(R.t * 40) * 0.03; if (f.phase === 'fight') { const shake = f.fight.mode === 'shake' ? 0.03 : f.pull ? 0.012 : 0.005; rx += Math.sin(R.t * 16) * shake; rz += Math.sin(R.t * 11) * shake * 0.6; } }
  // an empty hand with nothing to do is out of sight. It comes up when it reaches for something, then drops away
  if (hands) { reach = R.swing > 0 ? 0.30 : Math.max(0, reach - dt); vm.visible = reach > 0 && !R.armsOut; } else { reach = 0; vm.visible = !(f && f.phase === 'show'); }   // the rod is put down while you hold up a catch
  vm.position.set(px, py, pz); vm.rotation.set(rx, ry, rz);
  if (vm.userData.flame) { const q = vm.userData.flame; q.scale.set(0.55 + Math.sin(R.t * 23) * 0.05, 0.55 + Math.sin(R.t * 17) * 0.1, 0.55); }
}

export { refreshViewModel, swingNow, updateViewModel };
