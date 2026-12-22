// Gathering: finding, hitting, picking, depleting and respawning nodes.

import './nodes.js';   // load order: runs after this
import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { MAT_VC } from '../gfx/core.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { SH_CELL, SH, shKey } from './collision.js';
import { puff } from './sky.js';
import { NT, NODES, NODE_MESH, setNodeMatrix } from './nodes.js';
import { give, addXP } from '../player/inventory.js';
import { swingNow } from '../player/viewmodel.js';


/* ---------- gathering ---------- */
function nodeNear(x, z, range, fn) {
  const r = Math.ceil(range / SH_CELL);
  for (let gx = -r; gx <= r; gx++) for (let gz = -r; gz <= r; gz++) {
    const cell = SH.get(shKey(x + gx * SH_CELL, z + gz * SH_CELL)); if (!cell) continue;
    for (const n of cell.nodes) if (!n.gone) fn(n);
  }
}
function dropsOf(n, mult) {
  const def = NT[n.t], out = {};
  for (const k in def.drops) out[k] = Math.round(def.drops[k] * (mult || 1));
  if (def.bonus && Math.random() < def.bonus[1]) out[def.bonus[0]] = 1;
  return out;
}
function depleteNode(n, quiet) {
  const def = NT[n.t];
  n.gone = true; G.nodeState[n.idx] = G.day + def.respawn;
  if (def.cls === 'stay') setNodeMatrix(n, true, false);
  else { setNodeMatrix(n, false, false); if (n.col) n.col.off = true; }
  if (quiet) return;
  if (def.cls === 'tree') {
    // a real mesh takes the instance's place and topples over
    const lk = NODE_MESH[n.t].look, m = new THREE.Mesh(lk ? lk.near : NODE_MESH[n.t].geo, lk ? lk.fall : MAT_VC); if (lk) m.customDepthMaterial = lk.fall.userData.depth;   // (lk) src/gfx/nature.js
    m.position.set(n.x, n.y, n.z); m.rotation.y = n.ry; m.scale.setScalar(n.s); m.castShadow = true;
    const a = Math.atan2(n.x - G.p.x, n.z - G.p.z), piv = new THREE.Group();
    piv.position.copy(m.position); piv.rotation.order = 'YXZ'; piv.rotation.y = a; m.position.set(0, 0, 0); m.rotation.y = n.ry - a; piv.add(m);
    R.scene.add(piv); R.fx.push({ kind: 'fall', m: piv, t: 0 }); sfx('treefall');
  } else if (def.cls === 'rock') { puff(n.x, n.y + 0.6, n.z, 0x9a9a96, 12, { size: 0.35 }); }
}
function restoreNode(n) { if (n.absent) { delete G.nodeState[n.idx]; return; } n.gone = false; n.hp = NT[n.t].hp || 1; setNodeMatrix(n, true, true); if (n.col) n.col.off = false; delete G.nodeState[n.idx]; }
function respawnNodes() {
  for (const k in G.nodeState) {
    if (G.nodeState[k] <= G.day) { const n = NODES[k]; if (!n) { delete G.nodeState[k]; continue; } if (dist2(n.x, n.z, G.p.x, G.p.z) > 30 || NT[n.t].cls === 'stay') restoreNode(n); }
  }
}
function applyNodeState() { for (const k in G.nodeState) { const n = NODES[k], d = G.nodeState[k]; if (n) { depleteNode(n, true); G.nodeState[k] = d; } else delete G.nodeState[k]; } }
/** hands-only pickup */
function pickNode(n) {
  const def = NT[n.t], d = dropsOf(n);
  for (const k in d) give(k, d[k]);
  depleteNode(n); addXP(def.xp); sfx('pickup'); swingNow(0.22);
  if (n.t === 'palm') { puff(n.x + 0.6, n.y + 4.2, n.z, 0x5fae48, 5, { size: 0.2 }); }
}
/** one tool swing landing on a tree or rock */
function hitNode(n, tool) {
  const def = NT[n.t], isTree = def.cls === 'tree';
  n.hp -= Math.max(1, tool.power);
  sfx(isTree ? 'chop' : 'mine'); R.shake = Math.max(R.shake, 0.08);
  puff(n.x + (G.p.x - n.x) * 0.25, G.p.y + 1.2, n.z + (G.p.z - n.z) * 0.25, isTree ? 0xb8905a : 0xb0b0aa, 5, { size: 0.12, grow: 1, speed: 2.6, g: 9 });
  if (n.hp <= 0) {
    const d = dropsOf(n, tool.tier >= 2 ? 1.5 : 1);
    for (const k in d) give(k, d[k]);
    if (isTree) G.stats.wood++;
    depleteNode(n); addXP(def.xp);
  }
}
/** which tool class does this node need? null = hands */
function nodeNeeds(n) { const c = NT[n.t].cls; return c === 'tree' ? 'axe' : c === 'rock' ? 'pick' : null; }

export { nodeNear, dropsOf, depleteNode, restoreNode, respawnNodes, applyNodeState, pickNode, hitNode, nodeNeeds };
