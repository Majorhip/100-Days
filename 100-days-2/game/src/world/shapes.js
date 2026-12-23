// Dark shapes under a boat or a jetty: fish, seen from above in clear, shallow water. A picture only: it says nothing about where they bite.
import * as THREE from 'three';
import { clamp, angDiff } from '../core/math.js';
import { MAT_VC_DS } from '../gfx/core.js';
import { G, R } from '../state.js';
import { SHAPES } from '../data/habits.js';
import { tinyGeos } from '../models/reef.js';
import { heightAt } from './terrain.js';
import { seaDepth, seaLevel } from './sea.js';
import { spotAt } from './spots.js';

/* gangs: { x, z, yaw, to, t, n, long, off: where each is in the gang } */
const F = { gangs: [], mesh: null, wait: 0, k: 0 };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a);
const good = (x, z) => { const d = seaDepth(x, z); return d > SHAPES.deep[0] && d < SHAPES.deep[1] && SHAPES.where.includes(spotAt(x, z)); };
/** are you standing over the water, looking down? */
const above = () => !R.swim && !R.dive && !R.flood && (R.aboard || R.ground - heightAt(G.p.x, G.p.z) > 0.8 && seaDepth(G.p.x, G.p.z) > -0.5);
function updateShapes(dt) {
  if (!R.started || R.panel) return; const p = G.p, on = above(); F.k = clamp(F.k + (on ? dt : -dt * 2), 0, 1); if (!on && F.k === 0) { if (F.gangs.length) { F.gangs = []; F.mesh.visible = false; } return; }
  if (!F.mesh) { F.mesh = new THREE.InstancedMesh(tinyGeos().shape, MAT_VC_DS, SHAPES.most); F.mesh.count = 0; F.mesh.frustumCulled = false; F.mesh.castShadow = false; R.scene.add(F.mesh); }
  if ((F.wait -= dt) < 0) { F.wait = 0.8; F.gangs = F.gangs.filter(g => Math.hypot(g.x - p.x, g.z - p.z) < SHAPES.far + 9); if (F.gangs.length < 4) for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, d = rnd(SHAPES.far * 0.75, SHAPES.far), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!good(x, z)) continue; const n = Math.round(rnd(...SHAPES.gang)), yaw = a + Math.PI + rnd(-0.7, 0.7); F.gangs.push({ x, z, yaw, to: yaw, t: rnd(4, 9), n, long: rnd(0.22, 0.42), off: Array.from({ length: n }, () => [rnd(-0.9, 0.9), rnd(-1.1, 1.1), rnd(0, 6), rnd(0.8, 1.15)]) }); break; } }
  let i = 0; for (const g of F.gangs) {
    if ((g.t -= dt) < 0) { g.t = rnd(4, 10); g.to = g.yaw + rnd(-1.3, 1.3); } if (!good(g.x + Math.sin(g.yaw) * 2.2, g.z + Math.cos(g.yaw) * 2.2)) { g.to = g.yaw + 1.9; g.t = 2; } const b = R.aboard ? Math.hypot(g.x - p.x, g.z - p.z) : 9; if (b < 2.2) g.to = Math.atan2(g.x - p.x, g.z - p.z);   // (they get out from under a boat)
    g.yaw += clamp(angDiff(g.yaw, g.to), -1, 1) * Math.min(1, dt * 1.4); const v = b < 2.2 ? 1.4 : 0.38; g.x += Math.sin(g.yaw) * v * dt; g.z += Math.cos(g.yaw) * v * dt; const s = Math.sin(g.yaw), c = Math.cos(g.yaw);
    for (const [ox, oz, q, k] of g.off) { if (i >= SHAPES.most) break; const w = 0.12 * Math.sin(R.t * 0.5 + q), x = g.x + c * (ox + w) + s * oz, z = g.z - s * (ox + w) + c * oz, y = Math.min(seaLevel() - 0.35, heightAt(x, z) + 0.35 + 0.25 * k); F.mesh.setMatrixAt(i++, _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, g.yaw + 0.10 * Math.sin(R.t * 5 * k + q)), _s.setScalar(g.long * k * F.k))); }
  }
  F.mesh.count = i; F.mesh.visible = i > 0; F.mesh.instanceMatrix.needsUpdate = true;
}
export { F as SHAPES_NOW, updateShapes };
