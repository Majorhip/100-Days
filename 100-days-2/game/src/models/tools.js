// Procedural tool models held in the hand.

import '../world/gathering.js';   // load order: runs after this
import * as THREE from 'three';
import { box, cone, part } from '../core/geometry.js';
import { vcMesh } from '../gfx/core.js';
import { flameGroup } from '../gfx/fx.js';
import { speargun } from './reef.js';
import { ITEMS, HANDS } from '../data/items.js';
import { R } from '../state.js';


/* ---------- first-person tools ---------- */
function toolModel(id) {
  const def = id === 'hands' ? HANDS : ITEMS[id], cls = def.tool.cls, t = def.tool.tier, g = new THREE.Group();
  const WOOD = 0x7a5632, STONE = 0x8d8d89, IRON = 0xcfd6dd, SKIN = 0xe2b48c, head = t >= 2 ? IRON : STONE;
  const hand = part(box(0.1, 0.12, 0.13), SKIN, [0, -0.05, 0.01]), arm = part(box(0.1, 0.5, 0.11), 0xd9482b, [0.02, -0.36, 0.08], [0.25, 0, 0]);
  // the natural tools: src/gfx/nature.js. The arms are their own (src/models/arm.js)
  const natural = R.handModel, held = [hand, arm];
  if (cls === 'spear') { const s = speargun(); Object.assign(g.userData, s.userData, { cls }); s.traverse(o => { o.castShadow = false; }); g.add(s); return g; }
  let m;
  if (natural && (m = natural(cls, t >= 2, def.tool))) {
    if (cls === 'torch') { const f = flameGroup(0.55); f.position.y = 0.56; m.add(f); g.userData.flame = f; }
    Object.assign(g.userData, m.userData); g.add(m); g.userData.cls = cls; return g;
  }
  if (cls === 'hands') m = vcMesh([part(box(0.11, 0.07, 0.15), SKIN, [0, 0.13, -0.01]), part(box(0.1, 0.06, 0.05), SKIN, [0, 0.19, 0.04], [0.5, 0, 0]), part(box(0.04, 0.09, 0.04), SKIN, [0.065, 0.13, 0.04]), part(box(0.105, 0.42, 0.11), 0xd9482b, [0, -0.13, 0.02]), part(box(0.115, 0.06, 0.12), 0xf2efe6, [0, 0.07, 0.015])]);
  if (cls === 'axe') m = vcMesh([part(box(0.045, 0.72, 0.045), WOOD, [0, 0.26, 0]), part(box(0.05, 0.19, 0.24), head, [0, 0.55, -0.1]), part(box(0.03, 0.24, 0.07), head, [0, 0.55, -0.24]), ...held]);
  if (cls === 'pick') m = vcMesh([part(box(0.045, 0.72, 0.045), WOOD, [0, 0.26, 0]), part(box(0.055, 0.08, 0.56), head, [0, 0.6, 0]), part(cone(0.04, 0.14, 4), head, [0, 0.58, -0.33], [-1.9, 0, 0]), part(cone(0.04, 0.14, 4), head, [0, 0.58, 0.33], [1.9, 0, 0]), ...held]);
  if (cls === 'torch') { m = vcMesh([part(box(0.05, 0.6, 0.05), WOOD, [0, 0.2, 0]), part(box(0.08, 0.14, 0.08), 0x3a2a1c, [0, 0.52, 0]), ...held]); const f = flameGroup(0.55); f.position.y = 0.56; m.add(f); g.userData.flame = f; }
  if (cls === 'rod') m = vcMesh([part(box(0.03, 1.9, 0.03), 0x9a7a4a, [0, 0.75, 0]), part(box(0.07, 0.07, 0.05), 0x444444, [0, 0.12, -0.04]), ...held]);
  m.castShadow = false; m.receiveShadow = false; g.add(m); g.userData.cls = cls;
  return g;
}

export { toolModel };
