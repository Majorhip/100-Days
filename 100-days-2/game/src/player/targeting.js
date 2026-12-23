// Points of interest, proximity targeting (dot product), prompts and actions.

import './viewmodel.js';   // load order: runs after this
import { clamp } from '../core/math.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { depthAt, waterLevel } from '../world/sea.js';
import { NT } from '../world/nodes.js';
import { nodeNear, pickNode, hitNode, nodeNeeds } from '../world/gathering.js';
import { inv, bestTool, heldDef } from './inventory.js';
import { drinkHere } from './health.js';
import { _fwd } from './movement.js';
import { refreshViewModel } from './viewmodel.js';
import { tryCast, fishClick } from './fishing.js';
import { STRUCT } from '../build/structures.js';
import { placeBuild } from '../build/placement.js';
import { structPrompt, useStructure } from '../build/use.js';
import { hint } from '../ui/hud.js';


/* ---------- targeting (dot-product, forgiving) ---------- */
const POIS = [];   // { id, x, y, z, reach, tall, label(), act(), on() }
function findTarget() {
  if (R.ride) return null;
  if (R.aboard) return R.boatTarget();   // src/player/boat.js
  const p = G.p, cx = p.x, cy = R.camera.position.y, cz = p.z, f = _fwd;
  let best = null, bestScore = -1e9;
  const consider = (kind, ref, x, y0, z, reach, tall, bias) => {
    const dxh = x - cx, dzh = z - cz, dh = Math.hypot(dxh, dzh); if (dh > reach + 0.5) return;
    const y = tall ? clamp(cy + f.y * dh, y0, y0 + tall) : y0, dy = y - cy, d = Math.hypot(dh, dy); if (d > reach) return;
    const dot = (dxh * f.x + dy * f.y + dzh * f.z) / (d || 1);
    if (dot < (d < 1.4 ? 0.35 : 0.84)) return;
    const score = dot * 3 - d * 0.22 + (bias || 0);
    if (score > bestScore) { bestScore = score; best = { kind, ref, d }; }
  };
  nodeNear(cx, cz, 5.5, n => { const def = NT[n.t]; if (def.cls === 'scenery' || def.cls === 'stay' && n.gone) return; const big = def.cls === 'tree' || n.t === 'palm'; consider('node', n, n.x, n.y + (big ? 0.3 : def.aim * n.s), n.z, big ? 4.3 : def.cls === 'pick' ? 3.4 : 4.0, big ? 3 : 0, def.cls === 'pick' ? 0.15 : 0); });
  for (const s of G.structures) { if (Math.abs(s.x - cx) > 6 || Math.abs(s.z - cz) > 6) continue; const b = STRUCT[s.k]; consider('struct', s, s.x, s.y + (b.aim || 0.5), s.z, 4.4, b.tall || 0, b.use ? 0.25 : -0.4); }
  for (const q of POIS) { if (Math.abs(q.x - cx) > 9 || Math.abs(q.z - cz) > 9 || (q.on && !q.on())) continue; consider('poi', q, q.x, q.y, q.z, q.reach || 4, q.tall || 0, 0.3); }
  if (!best && f.y < -0.25 && !R.dive) {   // looking down at open water?
    for (const d of [1.6, 2.6, 3.6]) { const wx = cx + f.x * d, wz = cz + f.z * d; if (depthAt(wx, wz) > 0.12 && cy + f.y * d < waterLevel(wx, wz) + 0.5) { best = { kind: 'water', ref: null, d }; break; } }
  }
  return best;
}
function targetPrompt(t) {
  if (!t) return '';
  if (t.kind === 'water') return key('E') + ' Drink' + (inv('canteen') ? ' and fill canteen' : '');
  if (t.kind === 'poi') { const l = typeof t.ref.label === 'function' ? t.ref.label() : t.ref.label; return l ? key('E') + ' ' + l : ''; }
  if (t.kind === 'struct') return structPrompt(t.ref);
  const n = t.ref, def = NT[n.t], need = nodeNeeds(n);
  if (def.cls === 'stay' && n.gone) return '';
  if (!need) return key('E') + ' ' + def.verb;
  if (need === 'axe') return bestTool('axe') ? key('Click') + ' Chop ' + def.n : '🪓 ' + def.n + ' — you need an Axe';
  return bestTool('pick') ? key('Click') + ' Mine ' + def.n : '⛏️ ' + def.n + ' — you need a Pickaxe';
}
const TKEY = { E: '✋', Click: '⚔️', R: '↻', X: '✕', G: '💧' };
const key = k => R.touch && TKEY[k] ? '<kbd class="tk">' + TKEY[k] + '</kbd>' : '<kbd>' + k + '</kbd>';

/* ---------- actions ---------- */
function primaryAction() {
  if (R.panel || R.cinematic || R.sleeping || R.ride || !R.started) return; if (R.camSnap()) return;
  if (R.build) { placeBuild(); return; }
  const t = R.target, cls = heldDef().tool.cls;
  if (R.fish) { fishClick(); return; }
  if (R.net) { R.netClick(); return; }
  if (R.dive && R.spearClick()) return;
  if (cls === 'rod' && tryCast()) return;
  if (R.aboard) { if (cls === 'hands' && bestTool('rod')) hint(R.touch ? 'Tap your <b>rod</b> to fish.' : 'Press <b>5</b> for your rod.', 2); return; }   // in a boat a click only fishes: getting out, and pots, are on E
  if (t && t.kind === 'node') {
    const need = nodeNeeds(t.ref);
    if (!need) { if (!(NT[t.ref.t].cls === 'stay' && t.ref.gone)) pickNode(t.ref); return; }
    if (R.swim) { hint('You need both hands to swim.'); return; }
    if (bestTool(need) && G.p.held !== need) { G.p.held = need; refreshViewModel(); }
  } else if (t && t.kind === 'poi' && t.ref.byKey) return;   // (into a boat: E only)
  else if (t && (t.kind === 'poi' || t.kind === 'struct' || t.kind === 'water')) { interact(); return; }
  if (R.swing > 0 || R.armsOut) return;   // (both hands are busy: src/player/arms.js)
  const c = heldDef().tool.cls;
  R.swing = R.swingDur = c === 'hands' ? 0.3 : 0.42; R.swingHit = false; sfx('swish');
}
function interact() {
  if (R.panel || R.cinematic || R.sleeping || !R.started || R.t - (R.closedAt || -9) < 0.25) return;
  if (R.build || R.camSnap()) return;
  const t = R.target; if (!t) return;
  if (t.kind === 'water') { drinkHere(); return; }
  if (t.kind === 'poi') { t.ref.act(); return; }
  if (t.kind === 'struct') { useStructure(t.ref); return; }
  if (t.kind === 'node') { if (nodeNeeds(t.ref)) primaryAction(); else if (!(NT[t.ref.t].cls === 'stay' && t.ref.gone)) pickNode(t.ref); }
}
function resolveSwing() {
  const tool = heldDef().tool;
  const t = findTarget();
  if (t && t.kind === 'node') {
    const n = t.ref, need = nodeNeeds(n), def = NT[n.t];
    if (!need) return;
    if (tool.cls !== need) { hint(need === 'axe' ? 'You need an Axe to chop trees. Make one in the Craft menu (press <b>C</b>).' : 'You need a Pickaxe to break rocks. Make one in the Craft menu (press <b>C</b>).'); sfx('deny'); return; }
    hitNode(n, tool);
  }
}

export { POIS, findTarget, targetPrompt, TKEY, key, primaryAction, interact, resolveSwing };
