// Built structures: colliders, spawning, removing, rebuilding from the save.

import '../input/keyboard.js';   // load order: runs after this
import { BUILD_CELL } from '../core/constants.js';
import { G, R } from '../state.js';
import { addCollider, removeCollider } from '../world/collision.js';
import { GFX } from '../gfx/textures.js';
import { UNIT_BOX } from '../core/geometry.js';
import { structureModel } from '../models/structures.js';
import { FLOORS } from '../player/movement.js';


/* =========================================================================
   07_build: base building — placement, structures, fire, sleep, storage
   ========================================================================= */
const STRUCT = {
  campfire: { aim: 0.3, use: true, col: 0.6 }, shelter: { aim: 0.8, use: true, tall: 1 },
  chest: { aim: 0.4, use: true, col: 0.55 }, floor: { aim: 0.1 }, wall: { aim: 0.5, tall: 2.5 }, door: { aim: 0.5, tall: 2.5 }, roof: { aim: 3 },
  bed: { aim: 0.5, use: true, col: 0.8 }, torchpost: { aim: 1, tall: 1, col: 0.15 },
  collector: { aim: 0.8, use: true, col: 0.5 }, garden: { aim: 0.4, use: true, col: 0.9 }, flag: { aim: 1, tall: 2, col: 0.12 }
};
const ROOFS = new Map(), WALLS = new Map();
const cellKey = (x, z) => Math.floor(x / BUILD_CELL) + ',' + Math.floor(z / BUILD_CELL);

function structColliders(s) {
  const b = STRUCT[s.k], out = [];
  if (s.k === 'wall') out.push(s.r ? { x: s.x, z: s.z, hw: 0.14, hd: 1.5 } : { x: s.x, z: s.z, hw: 1.5, hd: 0.14 });
  else if (s.k === 'door') for (const o of [-1.1, 1.1]) out.push(s.r ? { x: s.x, z: s.z + o, hw: 0.14, hd: 0.4 } : { x: s.x + o, z: s.z, hw: 0.4, hd: 0.14 });
  else if (b.col) out.push({ x: s.x, z: s.z, r: b.col });
  return out;
}
/** create the mesh + colliders for a saved structure record */
function spawnStructure(s) {
  GFX.noGrassDirty = true;
  const g = structureModel(s.k); g.position.set(s.x, s.y, s.z); g.rotation.y = s.ry || 0;
  R.scene.add(g); s._g = g; s._cols = structColliders(s).map(addCollider);
  if (s.k === 'floor') FLOORS.set(cellKey(s.x, s.z), s.y + 0.2);
  if (s.k === 'roof') ROOFS.set(cellKey(s.x, s.z), s.y + 3);
  if (s.k === 'wall' || s.k === 'door') WALLS.set(Math.round(s.x * 2) + ',' + Math.round(s.z * 2), s);
  if (!s.d) s.d = {};
  if (s.k === 'campfire') { if (s.d.fuel === undefined) { s.d.fuel = 0; s.d.lit = false; } g.userData.flame.visible = !!s.d.lit; }
  if (s.k === 'chest' && !s.d.items) s.d.items = {};
  if (s.k === 'collector' && s.d.water === undefined) s.d.water = 2;
  if (s.k === 'garden') { if (s.d.berries === undefined) s.d.berries = 0; g.userData.berries.visible = s.d.berries > 0; }
  if (s.k === 'bed') G.spawn = { x: s.x + Math.sin(s.ry || 0) * 1.6, z: s.z + Math.cos(s.ry || 0) * 1.6 };
}
function removeStructure(s) {
  GFX.noGrassDirty = true;
  R.scene.remove(s._g); s._g.traverse(o => { if (o.geometry && o.geometry !== UNIT_BOX && !o.geometry.userData.shared) o.geometry.dispose(); });
  s._cols.forEach(removeCollider);
  if (s.k === 'floor') FLOORS.delete(cellKey(s.x, s.z)); if (s.k === 'roof') ROOFS.delete(cellKey(s.x, s.z));
  if (s.k === 'wall' || s.k === 'door') WALLS.delete(Math.round(s.x * 2) + ',' + Math.round(s.z * 2));
  G.structures.splice(G.structures.indexOf(s), 1);
  if (s.k === 'bed') { const b = G.structures.find(q => q.k === 'bed'); G.spawn = b ? { x: b.x + 1.6, z: b.z } : null; }
}
function rebuildStructures() { FLOORS.clear(); ROOFS.clear(); WALLS.clear(); for (const s of G.structures) spawnStructure(s); }

export { STRUCT, ROOFS, WALLS, cellKey, structColliders, spawnStructure, removeStructure, rebuildStructures };
