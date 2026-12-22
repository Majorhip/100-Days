// The water that stands higher than the sea: the clear creek with its steps and its waterfall, and the rockpools.
// The ground under it is in src/world/terrain.js, and pondAt() there says how high it is.
import * as THREE from 'three';
import { R } from '../state.js';
import { RIVERS, HEAD } from '../data/coast.js';
import { trace, levelOn, stepOn } from '../world/terrain.js';
import { waterMaterial } from './water.js';

/** where the waterfall is: its lip and its foot, and which way the water runs. Set by buildCreek() */
const FALLS = { x: 0, z: 0, top: 0, foot: 0, dx: 0, dz: 1, wide: 4 };
const STEPS = [];   // the little steps: { x, z, y }

function buildCreek(scene) {
  const river = RIVERS.find(r => r.rise), line = trace(river.pts), end = line[line.length - 1], len = end[4], ACROSS = 10;
  const at = s => { let i = 1; while (i < line.length - 1 && line[i][4] < s) i++; const a = line[i - 1], b = line[i], t = Math.min(1.6, (s - a[4]) / (b[4] - a[4] || 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, w: a[2] + (b[2] - a[2]) * Math.min(1, t), dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l }; };
  const fall = river.rise.reduce((a, b) => b[1] > a[1] ? b : a), s0 = river.rise[0][0] - 2, pos = [], flow = [], idx = [];
  let row = 0;
  const strip = (s, w, x, z, dx, dz, y, white, bulge) => {   // one row of points across the water
    for (let k = 0; k <= ACROSS; k++) { const u = (k / ACROSS * 2 - 1) * w, m = 1 - (k / ACROSS * 2 - 1) ** 2; pos.push(x - dz * u - dx * bulge * (0.4 + 0.6 * m), y, z + dx * u - dz * bulge * (0.4 + 0.6 * m)); flow.push(u, s, white); }
    if (row++) for (let k = 0; k < ACROSS; k++) { const a = (row - 2) * (ACROSS + 1) + k, b = a + ACROSS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  for (let s = s0; s < len + end[2] + 3;) {
    const q = at(Math.min(s, len)), past = Math.max(0, s - len), near = s > fall[0] - 1 && s < fall[0] + fall[2] + 1, k = (s - fall[0]) / fall[2];
    // the falling water leaves the rock and comes down in a curve
    strip(s, near ? q.w * 0.82 : q.w + 3.5, q.x + q.dx * past, q.z + q.dz * past, q.dx, q.dz, levelOn(river, s) + (near ? 0.12 : 0), stepOn(river, s) * (k > -0.25 && k < 1.2 ? 1.6 : 1), k > 0 && k < 1 ? Math.sin(Math.PI * Math.sqrt(k)) * 1.5 : 0);
    s += near ? 0.3 : river.rise.some(r => s > r[0] - 4 && s < r[0] + r[2] + 4) ? 0.7 : 3;
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 3));
  const mat = waterMaterial(true), m = new THREE.Mesh(g, mat); m.renderOrder = 2.1; m.userData.drawOnly = true; scene.add(m); R.creek = m;
  for (const r of river.rise) { const q = at(r[0] + r[2] / 2); STEPS.push({ x: q.x, z: q.z, y: levelOn(river, r[0]) + r[1] / 2, big: r === fall }); }
  const f = at(fall[0] - 1); Object.assign(FALLS, { x: f.x, z: f.z, top: levelOn(river, fall[0] + fall[2]), foot: levelOn(river, fall[0]), dx: f.dx, dz: f.dz, wide: f.w });
  // what the sea leaves behind in the rockpools
  const P = [], F = [], I = []; for (const [x, z, y] of HEAD.pools) { const o = P.length / 3, n = 20; P.push(x, y, z); F.push(0, 0, -1); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = 2.75; P.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); F.push(Math.cos(a) * r, Math.sin(a) * r, -1); I.push(o, o + 1 + (i + 1) % n, o + 1 + i); } }
  const pg = new THREE.BufferGeometry(); pg.setIndex(I); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 3));
  R.poolWater = new THREE.Mesh(pg, mat); R.poolWater.renderOrder = 1.9; R.poolWater.userData.drawOnly = true; scene.add(R.poolWater);
}

export { FALLS, STEPS, buildCreek };
