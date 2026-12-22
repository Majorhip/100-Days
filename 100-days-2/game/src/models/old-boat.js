// Nev's boat on the slipway, being put back together: the same 9 m hull as reefBoatModel() in big-boats.js.
// oldBoat(stage): 0 bare ribs, with the old bottom planks and the neat round holes; 1 new planks; 2 painted, her wheelhouse still bare
// timber; 3 ready, with everything on. y = 0 is the ground, her bow points along -z, and the slipway's rails run along z.
// userData: boat (the group that would float away), lift (how far up she sits), holes (where the holes are, stage 0 only)
import * as THREE from 'three';
import { box, cyl, part } from '../core/geometry.js';
import { MAT_VC_DS } from '../gfx/core.js';
import { V, mix, dice, fuse, bar, tube } from './shapes.js';
import { reefBoatModel, REEF, reefHull, reefInside, wheelhouse } from './big-boats.js';

const mesh = parts => { const m = new THREE.Mesh(fuse(parts), MAT_VC_DS); m.castShadow = m.receiveShadow = true; return m; }, LIFT = 1.12, NEW = 0xb98f5c, OLD = 0x6a5238;
/** two rails on sleepers, and the cradle she stands in, with props against her sides */
function slipway() {
  const p = [], r = dice(3); for (const s of [-1, 1]) { p.push(part(box(0.10, 0.12, 15), 0x6e4a34, [s * 0.95, 0.16, 0], null, null, 0.08), part(box(0.18, 0.16, 7.2), 0x7a5f42, [s * 0.95, 0.36, 0.2], null, null, 0.08)); for (const z of [-2.4, 0, 2.6]) p.push(part(cyl(0.11, 0.11, 0.10, 12), 0x4c4440, [s * 0.95, 0.24, z], [0, 0, Math.PI / 2])); }
  for (let i = 0; i < 17; i++) p.push(part(box(2.7 + r() * 0.3, 0.12, 0.24), 0x5f4c36, [0, 0.04, -7.2 + i * 0.9], [0, (r() - 0.5) * 0.06, 0], null, 0.12));
  for (const z of [-2.6, -0.2, 2.4]) { const t = 0.5 - z / 9, k = REEF.cut(t)[5] + LIFT - 0.12; p.push(part(box(2.3, 0.14, 0.20), 0x7a5f42, [0, 0.48, z], null, null, 0.08), part(box(0.24, Math.max(0.03, k - 0.52), 0.24), 0x8a6d4a, [0, (k + 0.55) / 2 - 0.02, z], null, null, 0.08)); for (const s of [-1, 1]) { const q = REEF.at(t, 0.62, s); p.push(bar([s * 1.75, 0.03, z + 0.05], [q[0], q[1] + LIFT, z], 0.055, 0x8a6d4a, 7), part(box(0.06, 0.22, 0.22), 0x8a6d4a, [q[0] + s * 0.03, q[1] + LIFT, z], [0, 0, -s * 0.25])); } } return mesh(p);
}
function bones() {
  const H = REEF, p = [], holes = []; for (let i = 0; i < 17; i++) p.push(...H.rib(0.035 + i * 0.0575, 0.038, i % 3 === 1 ? NEW : OLD, 1, 0.05, 6)); const keel = []; for (let i = 0; i <= 14; i++) { const q = H.at(i / 14, 0, 1); keel.push([0, q[1] - 0.05, q[2]]); } keel.push([0, H.at(1, 1, 1)[1] + 0.10, H.z(1) - 0.05]); p.push(tube(keel, 0.065, OLD, 7));
  const along = (u, col, r) => [-1, 1].forEach(s => { const pts = []; for (let i = 0; i <= 20; i++) pts.push(H.at(i / 20 * 0.995, u, s, 0.02)); p.push(tube(pts, r, col, 5)); }); along(1, NEW, 0.040); along(0.74, OLD, 0.026);
  for (const t of [0.10, 0.24, 0.38, 0.52, 0.66, 0.80]) { const q = H.at(t, 1, 1, 0.06); p.push(part(box(q[0] * 2, 0.09, 0.09), t === 0.38 ? NEW : OLD, [0, q[1] - 0.09, q[2]], null, null, 0.08)); } p.push(...[0, 0.5, 1].map(u => { const a = H.at(0, 0.45 + u * 0.55, -1), b = H.at(0, 0.45 + u * 0.55, 1); return bar(a, b, 0.045, OLD, 6); }), bar([0, H.at(0, 0, 1)[1], H.z(0)], [0, H.at(0, 1, 1)[1], H.z(0)], 0.06, OLD, 6));
  for (let i = 0; i < 7; i++) p.push(...H.band(0, 0.985, i / 15 + 0.004, (i + 1) / 15 - 0.004, 24, 1, (t, u) => mix([0x7f948c, 0x8fa39b, 0x74877d][(i + Math.floor(t * 5)) % 3], 0x5d5b45, i < 3 ? 0.6 : 0.15)));
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const t = 0.20 + i * 0.075, a = V(...H.at(t, 0.415, s)), b = V(...H.at(t, 0.44, s)), c = V(...H.at(t + 0.01, 0.415, s)), n = b.clone().sub(a).cross(c.sub(a)).normalize(); if (n.x * s < 0) n.negate(); a.addScaledVector(n, 0.012); holes.push(a.clone()); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), e = new THREE.Euler().setFromQuaternion(q), at = a.toArray(), rot = [e.x, e.y, e.z]; p.push(part(new THREE.CircleGeometry(0.045, 14), 0x0c0a08, at, rot, null, 0), part(new THREE.TorusGeometry(0.050, 0.008, 5, 14), 0xc9b48c, at, rot, null, 0)); }
  return { g: mesh(p), holes };
}
/** planks waiting to go on, a pot of paint, a saw horse: whatever the stage needs lying about */
function clutter(stage) {
  const p = []; if (stage < 2) { for (let i = 0; i < 6 - stage * 3; i++) p.push(part(box(0.20, 0.04, 3.6), NEW, [2.7 + (i % 2) * 0.24, 0.06 + (i >> 1) * 0.045, 0.6 + (i % 3) * 0.08], [0, 0.03 * i, 0], null, 0.1)); }
  for (const z of [-0.7, 0.7]) { for (const s of [-1, 1]) p.push(bar([2.75 + s * 0.28, 0, -2.6 + z], [2.75, 0.66, -2.6 + z], 0.028, 0x8a6d4a, 6)); } p.push(part(box(0.12, 0.08, 1.7), 0x8a6d4a, [2.75, 0.68, -2.6]), part(box(0.16, 0.035, 2.3), NEW, [2.76, 0.74, -2.5], [0, 0.06, 0]));
  if (stage === 1 || stage === 2) [[0xf2efe6, 2.3, 2.9], [0x2f6d62, 2.65, 3.05], [0x9c3b2c, 2.45, 3.3]].forEach(([c, x, z]) => p.push(part(cyl(0.10, 0.10, 0.20, 14), 0xaab2b6, [x, 0.10, z]), part(cyl(0.088, 0.088, 0.02, 14), c, [x, 0.195, z], null, null, 0))); return mesh(p);
}
function oldBoat(stage) {
  const g = new THREE.Group(), boat = new THREE.Group(); boat.position.y = LIFT; g.add(slipway(), boat); if (stage < 3) g.add(clutter(stage)); g.userData = { boat, lift: LIFT, holes: [] };
  if (stage <= 0) { const b = bones(); boat.add(b.g); g.userData.holes = b.holes; } else if (stage === 1) boat.add(mesh([...reefHull('planks'), ...reefInside(false)])); else if (stage === 2) boat.add(mesh([...reefHull('paint'), ...reefInside(true), ...wheelhouse(false)])); else boat.add(reefBoatModel()); return g;
}

export { oldBoat };
