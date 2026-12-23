// A flat stone on two others, on the sea floor: somewhere to sleep under. For the turtle and the whitetip shark.
import * as THREE from 'three';
import { box, cyl, part, merge, sph } from '../core/geometry.js';
import { MAT_VC } from '../gfx/core.js';
/** x, y, z: the floor in its middle; k: how big */
function ledge(x, y, z, k = 1) {
  const s = [part(box(2.6 * k, 0.32 * k, 1.9 * k), 0x7d7362, [x, y + 0.92 * k, z], [0.05, 0.3, -0.10], null, 0.10), part(sph(1, 8, 6), 0x877b68, [x + 1.25 * k, y + 0.30 * k, z - 0.2 * k], null, [0.50 * k, 0.62 * k, 0.80 * k], 0.10), part(sph(1, 8, 6), 0x74695a, [x - 0.6 * k, y + 0.26 * k, z - 0.95 * k], null, [0.75 * k, 0.60 * k, 0.35 * k], 0.10),
    part(cyl(0.20 * k, 0.30 * k, 0.22 * k, 8), 0xb0705c, [x + 0.4 * k, y + 1.16 * k, z + 0.3 * k], null, null, 0.08), part(sph(1, 8, 5), 0x9a8f4a, [x - 0.5 * k, y + 1.10 * k, z - 0.3 * k], null, [0.30 * k, 0.18 * k, 0.28 * k], 0.08)];
  const m = new THREE.Mesh(merge(s), MAT_VC); m.castShadow = false; m.receiveShadow = true; return m;
}
export { ledge };
