// Procedural models for buildable structures.

import './tools.js';   // load order: runs after this
import * as THREE from 'three';
import { TAU } from '../core/math.js';
import { UNIT_BOX, box, cyl, cone, ico, sph, part } from '../core/geometry.js';
import { MAT_VC_DS, vcMesh } from '../gfx/core.js';
import { flameGroup } from '../gfx/fx.js';
import { campModel } from './camp-things.js';
import { R } from '../state.js';


/* ---------- structures ---------- */
const WOODC = [0x8a623a, 0x7d5833, 0x946b40, 0x86603a];
function planks(w, h, d, n, vertical, x, y, z) {
  const ps = []; for (let i = 0; i < n; i++) { const c = WOODC[i % 4]; ps.push(vertical ? part(box(w / n - 0.02, h, d), c, [x - w / 2 + (i + 0.5) * w / n, y, z]) : part(box(w, h, d / n - 0.02), c, [x, y, z - d / 2 + (i + 0.5) * d / n])); }
  return ps;
}
function structureModel(id, d) {
  const own = campModel(id, d); if (own) return own;   // (src/models/camp-things.js)
  const THATCH = 0xb9a55a, g = new THREE.Group(); let m;
  // the natural buildings: src/gfx/nature.js. The simple ones below are for when
  // those can't load, and for what is built before they have
  if (R.buildingLook) {
    const size = { campfire: [1.9, 0.12], torchpost: [0.9, 2.02] }[id];
    if (size) { const f = flameGroup(size[0]); f.position.y = size[1]; f.visible = id !== 'campfire'; g.add(f); g.userData.flame = f; }
    if (R.buildingLook(id, g)) return g;
    g.clear(); g.userData = {};
  } else (R.earlyBuilds || (R.earlyBuilds = [])).push([id, g]);
  switch (id) {
    case 'campfire': {
      const ps = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ps.push(part(ico(0.2, 0), 0x8a8a86, [Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62], [a, a * 2, 0], [1.1, 0.8, 1], 0.12)); }
      ps.push(part(box(0.9, 0.12, 0.13), 0x4a3421, [0, 0.12, 0], [0, 0.4, 0.12]), part(box(0.9, 0.12, 0.13), 0x3a2a1c, [0, 0.16, 0], [0, 1.6, -0.1]), part(box(0.85, 0.11, 0.12), 0x4a3421, [0, 0.2, 0], [0, 2.7, 0.1]), part(cyl(0.5, 0.5, 0.04, 10), 0x2a2420, [0, 0.03, 0]));
      m = vcMesh(ps); const f = flameGroup(1.9); f.position.y = 0.15; f.visible = false; g.add(f); g.userData.flame = f; break;
    }
    case 'shelter': {
      const ps = [part(box(0.1, 1.9, 0.1), 0x6b4a2b, [-1.3, 0.95, 0.9]), part(box(0.1, 1.9, 0.1), 0x6b4a2b, [1.3, 0.95, 0.9]), part(box(2.9, 0.1, 0.1), 0x6b4a2b, [0, 1.88, 0.9])];
      for (let i = 0; i < 7; i++) ps.push(part(box(0.4, 0.09, 2.85), i % 2 ? THATCH : 0xa8954e, [-1.23 + i * 0.41, 0.98, -0.25], [0.72, 0, 0]));
      ps.push(part(box(2.4, 0.12, 1.5), 0x5a8a45, [0, 0.07, -0.1]), part(box(0.1, 1.0, 0.1), 0x6b4a2b, [-1.3, 0.5, -0.3], [0.72, 0, 0]), part(box(0.1, 1.0, 0.1), 0x6b4a2b, [1.3, 0.5, -0.3], [0.72, 0, 0]));
      m = vcMesh(ps, MAT_VC_DS); break;
    }
    case 'bench': m = vcMesh([...planks(1.7, 0.1, 0.85, 4, false, 0, 0.85, 0), part(box(0.1, 0.82, 0.1), 0x5e4126, [-0.75, 0.41, -0.34]), part(box(0.1, 0.82, 0.1), 0x5e4126, [0.75, 0.41, -0.34]), part(box(0.1, 0.82, 0.1), 0x5e4126, [-0.75, 0.41, 0.34]), part(box(0.1, 0.82, 0.1), 0x5e4126, [0.75, 0.41, 0.34]), part(box(1.5, 0.06, 0.06), 0x5e4126, [0, 0.3, -0.34]), part(box(0.05, 0.05, 0.34), 0x7a5632, [-0.4, 0.93, 0], [0, 0.5, 0]), part(box(0.14, 0.09, 0.09), 0x8d8d89, [-0.47, 0.94, 0.14], [0, 0.5, 0]), part(box(0.4, 0.03, 0.12), 0xcfd6dd, [0.35, 0.92, 0.1], [0, -0.3, 0])]); break;
    case 'chest': m = vcMesh([...planks(0.95, 0.42, 0.6, 3, true, 0, 0.24, 0), part(box(0.99, 0.2, 0.64), 0x9c7446, [0, 0.54, 0]), part(box(1.0, 0.64, 0.06), 0x3b4046, [-0.3, 0.33, 0], [0, Math.PI / 2, 0], [1, 1, 1]), part(box(0.07, 0.66, 0.66), 0x3b4046, [-0.3, 0.33, 0]), part(box(0.07, 0.66, 0.66), 0x3b4046, [0.3, 0.33, 0]), part(box(0.12, 0.14, 0.04), 0xd9a520, [0, 0.46, 0.32])].filter((p, i) => i !== 4)); break;
    case 'floor': m = vcMesh([...planks(3, 0.14, 3, 6, false, 0, 0.13, 0), part(box(2.9, 1.4, 2.9), 0x5e4126, [0, -0.62, 0])]); break;
    case 'wall': m = vcMesh([...planks(3, 3, 0.18, 7, true, 0, 1.5, 0), part(box(3.04, 0.14, 0.24), 0x5e4126, [0, 0.9, 0]), part(box(3.04, 0.14, 0.24), 0x5e4126, [0, 2.3, 0]), part(box(3, 1.5, 0.16), 0x4a3421, [0, -0.75, 0])]); break;
    case 'door': m = vcMesh([...planks(0.8, 3, 0.18, 2, true, -1.1, 1.5, 0), ...planks(0.8, 3, 0.18, 2, true, 1.1, 1.5, 0), ...planks(1.4, 0.75, 0.18, 3, true, 0, 2.63, 0), part(box(3.04, 0.14, 0.24), 0x5e4126, [0, 2.3, 0]), part(box(0.8, 1.5, 0.16), 0x4a3421, [-1.1, -0.75, 0]), part(box(0.8, 1.5, 0.16), 0x4a3421, [1.1, -0.75, 0])]); break;
    case 'roof': { const ps = []; for (let i = 0; i < 6; i++) ps.push(part(box(3.3, 0.16, 0.58), i % 2 ? THATCH : 0xa8954e, [0, 3.08 + (i % 2) * 0.05, -1.38 + i * 0.55])); ps.push(part(box(0.12, 0.12, 3.2), 0x5e4126, [-1.4, 2.98, 0]), part(box(0.12, 0.12, 3.2), 0x5e4126, [1.4, 2.98, 0])); m = vcMesh(ps); break; }
    case 'bed': m = vcMesh([part(box(1.1, 0.28, 2.1), 0x7a5632, [0, 0.22, 0]), part(box(1.0, 0.14, 1.95), 0xd8c9a3, [0, 0.42, 0]), part(box(1.02, 0.1, 1.2), 0x8a5a3a, [0, 0.5, 0.3]), part(box(0.7, 0.12, 0.36), 0xf2efe6, [0, 0.54, -0.72]), part(box(1.14, 0.7, 0.1), 0x5e4126, [0, 0.45, -1.06]), part(box(0.1, 0.36, 0.1), 0x5e4126, [-0.5, 0.18, 1.0]), part(box(0.1, 0.36, 0.1), 0x5e4126, [0.5, 0.18, 1.0])]); break;
    case 'spikes': { const ps = [part(cyl(0.12, 0.12, 2.6, 6), 0x5e4126, [0, 0.3, 0], [0, 0, Math.PI / 2])]; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; ps.push(part(cone(0.07, 1.5, 5), 0x9c7446, [-1.1 + i * 0.44, 0.75, s * 0.32], [s * 0.6, 0, 0])); } m = vcMesh(ps); break; }
    case 'torchpost': { m = vcMesh([part(box(0.09, 1.9, 0.09), 0x6b4a2b, [0, 0.95, 0]), part(box(0.16, 0.2, 0.16), 0x3a2a1c, [0, 1.95, 0]), part(ico(0.16, 0), 0x8a8a86, [0.1, 0.08, 0.05])]); const f = flameGroup(0.9); f.position.y = 2.02; g.add(f); g.userData.flame = f; break; }
    case 'furnace': { m = vcMesh([part(box(1.3, 1.3, 1.2), 0x7f7f7b, [0, 0.65, 0], null, null, 0.1), part(box(1.0, 0.4, 0.95), 0x8b8b87, [0, 1.5, 0], null, null, 0.1), part(box(0.44, 0.9, 0.44), 0x6f6f6c, [0, 2.15, -0.15], null, null, 0.1), part(box(0.55, 0.5, 0.08), 0x1c1512, [0, 0.5, 0.6])]); const gl = new THREE.Mesh(UNIT_BOX, new THREE.MeshBasicMaterial({ color: 0xff7a1e })); gl.scale.set(0.42, 0.3, 0.05); gl.position.set(0, 0.42, 0.62); g.add(gl); break; }
    case 'collector': m = vcMesh([part(cyl(0.42, 0.36, 0.8, 9), 0x8a623a, [0, 0.4, 0]), part(cyl(0.44, 0.44, 0.06, 9), 0x3b4046, [0, 0.62, 0]), part(cyl(0.37, 0.37, 0.03, 9), 0x3f8fd0, [0, 0.76, 0]), part(box(0.06, 1.7, 0.06), 0x6b4a2b, [-0.7, 0.85, -0.7]), part(box(0.06, 1.7, 0.06), 0x6b4a2b, [0.7, 0.85, -0.7]), part(box(0.06, 1.7, 0.06), 0x6b4a2b, [-0.7, 0.85, 0.7]), part(box(0.06, 1.7, 0.06), 0x6b4a2b, [0.7, 0.85, 0.7]), part(cone(0.95, 0.5, 4), 0xa0764e, [0, 1.45, 0], [Math.PI, Math.PI / 4, 0])], MAT_VC_DS); break;
    case 'garden': {
      const ps = [part(box(2.2, 0.3, 1.4), 0x7a5632, [0, 0.15, 0]), part(box(2.0, 0.08, 1.2), 0x3d2c1e, [0, 0.3, 0])];
      for (let i = 0; i < 4; i++) ps.push(part(ico(0.3, 0), 0x3f8a3c, [-0.75 + i * 0.5, 0.52, (i % 2 ? 0.2 : -0.2)], [i, i * 2, 0], null, 0.1));
      m = vcMesh(ps); const bs = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) bs.push(part(sph(0.07, 5, 4), 0xe2334c, [-0.75 + i * 0.5 + Math.cos(j * 2.1) * 0.24, 0.6 + j * 0.07, (i % 2 ? 0.2 : -0.2) + Math.sin(j * 2.1) * 0.24]));
      const b = vcMesh(bs); b.visible = false; g.add(b); g.userData.berries = b; break;
    }
    case 'flag': { m = vcMesh([part(box(0.08, 3.4, 0.08), 0x6b4a2b, [0, 1.7, 0]), part(ico(0.1, 0), 0xd9a520, [0, 3.45, 0])]); const c = new THREE.Mesh(UNIT_BOX, new THREE.MeshLambertMaterial({ color: 0xd9342b, side: THREE.DoubleSide })); c.scale.set(1.1, 0.7, 0.03); c.position.set(0.6, 2.95, 0); g.add(c); g.userData.cloth = c; break; }
  }
  g.add(m); g.userData.main = m; return g;
}

export { WOODC, planks, structureModel };
