// What the people of the town have in their hands: a hammer, a broom, a mug. A movement brings its own things (HOLDS), and puts them away.
// Each is made from numbers, standing the way it is held, with the hand at 0. The movement turns the hand (hold in tools/people/moves.mjs);
// at says how far the hand is tipped when the thing is the way it is made here. Colours are on the corners, so no new shaders.
import * as THREE from 'three';
import { box, cyl, sph, part, merge } from '../core/geometry.js';

const WOOD = 0xa9824f, DARK = 0x6a5038, STEEL = 0x8d949a, UP = new THREE.Vector3(0, 1, 0);
/** a round stick from a to b */
function stick(a, b, r, col, r2 = r, seg = 6) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())), m = A.addScaledVector(d, 0.5); return part(cyl(r2, r, d.length(), seg), col, [m.x, m.y, m.z], [e.x, e.y, e.z]); }
/* on: 'R', 'L' (a hand) or 'body' (in front of them, measured from the ground) */
const PROPS = {
  hammer: { on: 'R', at: 0, make: () => [stick([0, 0, -0.09], [0, 0, 0.24], 0.013, WOOD), part(box(0.035, 0.13, 0.04), STEEL, [0, -0.005, 0.24]), part(cyl(0.022, 0.022, 0.03, 8), 0xa9b0b6, [0, -0.078, 0.24])] },
  block: { on: 'R', at: -1.2, make: () => [part(box(0.17, 0.045, 0.09), WOOD, [0.05, -0.045, 0.03]), part(box(0.17, 0.008, 0.09), 0xb0512e, [0.05, -0.072, 0.03])] },
  broom: { on: 'R', at: -1.99, make: () => [stick([0, 0.40, -0.18], [0, -0.74, 0.333], 0.013, WOOD), part(box(0.34, 0.045, 0.06), DARK, [0, -0.755, 0.34], [-0.42, 0, 0]), part(box(0.33, 0.11, 0.045), 0xd2b064, [0, -0.825, 0.372], [-0.42, 0, 0], null, 0.12)] },
  box: { on: 'body', make: () => [part(box(0.385, 0.27, 0.29), 0xe9eef0, [0, 1.0, 0.355]), part(box(0.40, 0.05, 0.305), 0x4f86a6, [0, 1.15, 0.355]), part(box(0.15, 0.09, 0.005), 0x3a6f8f, [0, 0.98, 0.502])] },
  mug: { on: 'R', at: -1.35, make: () => [part(cyl(0.043, 0.038, 0.10, 12), 0xf1ead8, [0.012, 0.01, 0.03]), part(cyl(0.036, 0.036, 0.004, 12), 0x5a3a20, [0.012, 0.0595, 0.03]), part(new THREE.TorusGeometry(0.026, 0.007, 5, 10), 0xf1ead8, [-0.036, 0.01, 0.03])] },
  notebook: { on: 'L', at: -1.0, make: () => [part(box(0.135, 0.014, 0.19), 0x2f4a5c, [-0.02, 0.03, 0.03], [-0.62, 0, 0]), part(box(0.125, 0.006, 0.178), 0xf5efdc, [-0.02, 0.038, 0.024], [-0.62, 0, 0])] },
  pencil: { on: 'R', at: -1.2, make: () => [stick([0.01, -0.03, 0.05], [-0.02, 0.10, -0.04], 0.005, 0xe2a83c), stick([0.01, -0.03, 0.05], [0.014, -0.046, 0.061], 0.004, 0x2a2420, 0.001)] },
  book: { on: 'L', at: -0.95, make: () => [-1, 1].flatMap(s => [part(box(0.155, 0.012, 0.225), 0x8a2f2f, [-0.10 + s * 0.076, 0.030, 0.02], [-0.72, 0, s * 0.16]), part(box(0.145, 0.014, 0.21), 0xf4ecd6, [-0.10 + s * 0.073, 0.040, 0.013], [-0.72, 0, s * 0.16])]) },
  rod: { on: 'R', at: 0, make: () => [stick([0, 0, -0.30], [0, 0, 0.26], 0.014, 0x2a2623), stick([0, 0, 0.26], [0, 0, 1.15], 0.009, 0x2e5f7a, 0.006), stick([0, 0, 1.15], [0, 0.03, 1.95], 0.006, 0xd9e4e8, 0.002), part(cyl(0.032, 0.032, 0.04, 10), 0x22272b, [0, -0.055, 0.12], [0, 0, Math.PI / 2]), stick([0, -0.055, 0.12], [0, 0, 0.12], 0.008, 0x22272b)] },
  line: { on: 'body', make: () => [stick([-0.13, 2.18, 1.80], [-0.13, 1.2, 2.55], 0.0022, 0xf2f6f6, 0.0022, 3), stick([-0.13, 1.2, 2.55], [-0.13, -2.6, 4.2], 0.0022, 0xf2f6f6, 0.0022, 3)] },
  can: { on: 'R', at: -1.25, make: () => [part(cyl(0.075, 0.085, 0.16, 14), 0x4f8f7a, [0.01, -0.13, 0.06]), part(new THREE.TorusGeometry(0.075, 0.009, 6, 14, Math.PI), 0x3f7a68, [0.01, -0.055, 0.03], [0, Math.PI / 2, 0]), stick([0.01, -0.16, 0.13], [0.01, 0.0, 0.31], 0.014, 0x4f8f7a, 0.010), part(cyl(0.032, 0.014, 0.03, 10), 0x3f7a68, [0.01, 0.008, 0.322], [0.75, 0, 0]), ...[-1, 0, 1].map(s => stick([0.01 + s * 0.012, 0.0, 0.33], [0.01 + s * 0.05, -0.42, 0.44], 0.003, 0xbfe0ea))] },
  twig: { on: 'R', at: -0.55, make: () => [stick([0, 0.10, -0.05], [0, -0.21, 0.05], 0.009, 0x7a5c3c, 0.005)] },
  chalk: { on: 'R', at: -1.9, make: () => [part(cyl(0.007, 0.007, 0.05, 6), 0xffffff, [0, 0.03, 0.05], [1.2, 0, 0])] },
  cloth: { on: 'R', at: -1.5, make: () => [part(box(0.18, 0.012, 0.15), 0xd8655a, [0.01, -0.028, -0.03], null, null, 0.12)] }
};
/* which movement needs what */
const HOLDS = { Hammer: ['hammer'], Sand: ['block'], Sweep: ['broom'], Carry: ['box'], CarryWalk: ['box'], Drink: ['mug'], Write: ['notebook', 'pencil'], Read: ['book'], MagsWalk: ['book'], Rod: ['rod', 'line'], Cast: ['rod'], RodWalk: ['rod'], Chalk: ['chalk'], Wipe: ['cloth'], Water: ['can'], Draw: ['twig'] };
const MADE = {}, shape = n => MADE[n] = MADE[n] || merge(PROPS[n].make());
/** the hands of one person. g: they stand in it; bone(name); tall: how big they are; mat: what the things are painted with. Call it before they move: it looks at how their hands hang.
 *  Returns use(movement): the right things in the right hands */
function hands(g, bone, tall, mat) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), at = { body: new THREE.Group() }, mine = {}; at.body.scale.setScalar(tall); g.add(at.body);
  for (const s of ['R', 'L']) { const b = bone('Palm' + s); if (!b) continue; const q = new THREE.Quaternion(), k = new THREE.Vector3(), p = new THREE.Vector3(); inv.clone().multiply(b.matrixWorld).decompose(p, q, k); const h = at[s] = new THREE.Group(); h.quaternion.copy(q).invert(); h.scale.set(tall / k.x, tall / k.y, tall / k.z); h.position.set(0, -0.085 * tall, 0.012 * tall).applyQuaternion(h.quaternion).divide(k); b.add(h); }
  let was = null;
  return { use(clip) {
    if (clip === was) return; was = clip; const want = HOLDS[clip] || []; for (const n in mine) mine[n].visible = want.includes(n);
    for (const n of want) if (!mine[n] && at[PROPS[n].on]) { const m = mine[n] = new THREE.Mesh(shape(n), mat); m.name = n; m.castShadow = n !== 'line'; m.frustumCulled = false; m.rotation.x = -(PROPS[n].at || 0); at[PROPS[n].on].add(m); }
  }, mine };
}
export { PROPS, HOLDS, hands, shape };
