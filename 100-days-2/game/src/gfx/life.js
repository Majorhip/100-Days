// Wildlife flourishes: small ambient animated life (visual only).

import './grass.js';   // load order: runs after this
import * as THREE from 'three';
import { TAU, angDiff, clamp, rnd } from '../core/math.js';
import { GU, gfxInject } from './core.js';
import { G, R } from '../state.js';
import { heightAt } from '../world/terrain.js';
import { _c1 } from '../world/sky.js';
import { GFX } from './textures.js';
import { nodeNear } from '../world/gathering.js';
import { NODE_MESH, NT } from '../world/nodes.js';


/* ---------- life: falling leaves and birds ---------- */
function buildLife(scene) {
  const lg = new THREE.PlaneGeometry(0.1, 0.07);
  R.leaves = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 70); R.leaves.frustumCulled = false;
  GFX.leaves = []; const lc = [0xc9a43a, 0x9bb84a, 0xd87a2c, 0x7fa83f, 0xb8562a];
  for (let i = 0; i < 70; i++) { GFX.leaves.push({ x: 0, y: -999, z: 0, life: 0, rx: rnd(TAU), ry: rnd(TAU), sp: rnd(2, 5) }); R.leaves.setColorAt(i, _c1.set(lc[i % lc.length])); }
  R.leaves.instanceColor.needsUpdate = true; scene.add(R.leaves);
  // birds: two triangles that flap in the vertex shader
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, -1, 0, -0.1, 0, 0, -0.2, 0, 0, 0.25, 0, 0, -0.2, 1, 0, -0.1], 3)); bg.computeVertexNormals();
  const bm = new THREE.MeshBasicMaterial({ color: 0x2a2a30, side: THREE.DoubleSide });
  bm.customProgramCacheKey = () => 'bird';
  bm.onBeforeCompile = sh => { gfxInject(sh); sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = uTime * 7.0 + instanceMatrix[3].x * 0.3 + instanceMatrix[3].z * 0.2; transformed.y += sin(ph) * 0.55 * abs(position.x); transformed.x *= 0.85 + 0.15 * cos(ph);'); };
  R.birds = new THREE.InstancedMesh(bg, bm, 24); R.birds.frustumCulled = false; scene.add(R.birds);
  GFX.flocks = [{ x: 60, z: -40, r: 60, h: 34, sp: 0.06, n: 8, a: 0, sea: true, roost: [-216, 104] }, { x: -120, z: 60, r: 80, h: 62, sp: -0.045, n: 7, a: 2, sea: false, roost: [-258, 102] }, { x: 90, z: 150, r: 45, h: 26, sp: 0.08, n: 9, a: 4, sea: true, roost: [-206, 292] }];
}
/* ---------- where the birds sleep ---------- */
/** a place at the top of a tree near the flock's roost for every bird: [x, y, z, tree]. Chosen again each evening, so never in one you have cut down */
function perches(f) { const l = []; for (let r = 24; r <= 120 && l.length < 3; r += 32) { l.length = 0; nodeNear(...f.roost, r, n => { if (NT[n.t].tall && NODE_MESH[n.t]) l.push(n); }); } l.sort((a, b) => Math.hypot(a.x - f.roost[0], a.z - f.roost[1]) - Math.hypot(b.x - f.roost[0], b.z - f.roost[1])); if (!l.length) return null;
  return Array.from({ length: f.n }, (_, i) => { const n = l[i % Math.min(l.length, 4)], g = NODE_MESH[n.t].geo; if (!g.boundingBox) g.computeBoundingBox(); const a = i * 2.4 + n.x, d = 0.35 + 0.35 * (i % 3); return [n.x + Math.sin(a) * d, n.y + g.boundingBox.max.y * n.s * 0.97, n.z + Math.cos(a) * d, n]; }); }
/** 1: they sleep, or sit out a storm. 0: they fly */
const birdsRest = (day, weather) => day < 0.45 || weather === 'storm' ? 1 : 0;
const _lm = new THREE.Matrix4(), _lq = new THREE.Quaternion(), _le = new THREE.Euler(), _lp = new THREE.Vector3(), _ls = new THREE.Vector3(1, 1, 1);
function updateLife(dt) {
  const p = G.p, day = 1 - GU.uNight.value, forest = R.biome === 'forest', w = GU.uWind.value, wa = GU.uWindAmp.value;
  // leaves drift down from nearby trees in the forest by day
  const L = GFX.leaves;
  if (forest && day > 0.5 && Math.random() < dt * (1.5 + wa * 3)) {
    const l = L.find(l => l.life <= 0); let tr = null; nodeNear(p.x, p.z, 16, n => { if (!tr && !n.gone && NT[n.t].tall && NT[n.t].cls === 'tree' && Math.random() < 0.3) tr = n; });
    if (l && tr) { const x = tr.x + rnd(-1.5, 1.5), z = tr.z + rnd(-1.5, 1.5); l.x = x; l.z = z; l.y = heightAt(x, z) + rnd(2.5, 4.5) * tr.s; l.life = 9; }
  }
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (l.life > 0) {
      l.life -= dt; const g = heightAt(l.x, l.z);
      if (l.y > g + 0.05) { l.y -= dt * 0.7; l.x += (w.x * wa * 1.6 + Math.sin(R.t * l.sp + i) * 0.6) * dt; l.z += (w.z * wa * 1.6 + Math.cos(R.t * l.sp * 0.8 + i) * 0.6) * dt; l.rx += dt * l.sp; l.ry += dt * l.sp * 0.7; }
      if (l.life <= 0) l.y = -999;
    }
    _le.set(l.rx, l.ry, 0); _lq.setFromEuler(_le); _lp.set(l.x, l.y, l.z); R.leaves.setMatrixAt(i, _lm.compose(_lp, _lq, _ls));
  }
  R.leaves.instanceMatrix.needsUpdate = true;
  // birds circle by day, and at dusk they go home to their trees
  let k = 0;
  for (const f of GFX.flocks) {
    f.a += f.sp * dt; const cx = f.x + Math.cos(f.a) * f.r, cz = f.z + Math.sin(f.a) * f.r, dir = f.a + Math.sign(f.sp) * Math.PI / 2;
    const rest = birdsRest(day, G.weather); if (rest && (!f.at || f.k === 0 || f.k === 1 && f.at.some(q => q[3].gone))) { f.at = perches(f); if (f.k === 1) f.k = 0; }
    const far = f.at ? Math.hypot(f.at[0][0] - cx, f.at[0][2] - cz) : 200; f.k = f.k === undefined || dt > 1 || R.sleeping ? rest : clamp(f.k + (rest ? 1 : -1) * dt / Math.max(8, far / 11), 0, 1);
    for (let i = 0; i < f.n && k < 24; i++, k++) {
      const row = Math.ceil(i / 2), sideS = i % 2 ? 1 : -1, ox = -Math.sin(dir) * row * 1.6 + Math.cos(dir) * sideS * row * 1.4, oz = -Math.cos(dir) * row * 1.6 - Math.sin(dir) * sideS * row * 1.4;
      _le.set(0, Math.atan2(Math.cos(dir), Math.sin(dir)), Math.sin(R.t * 0.7 + i) * 0.15); _lq.setFromEuler(_le);
      _lp.set(cx + ox + Math.sin(R.t * 0.9 + i * 1.7) * 0.6, f.h + Math.sin(R.t * 0.6 + i) * 1.2, cz + oz);
      const s = f.sea ? 0.8 : 0.65; _ls.setScalar(s); const q = f.k > 0 && f.at && f.at[i];
      if (q) {   // each a little after the one before; and down into the tree at the end, wings shut
        const late = 0.12 * i / f.n, u = clamp((f.k - late) / 0.88, 0, 1), e = u * u * (3 - 2 * u), dx = q[0] - _lp.x, dz = q[2] - _lp.z, turn = clamp(Math.min(u * 8, (1 - u) * 8 + 0.3), 0, 1), to = Math.atan2(rest ? dx : -dx, rest ? dz : -dz), yaw = _le.y + angDiff(_le.y, to) * turn, shut = clamp((u - 0.985) / 0.015, 0, 1);
        _lp.set(_lp.x + dx * e, f.h + (_lp.y - f.h) * (1 - e) + (q[1] - f.h) * e * e, _lp.z + dz * e); _le.set(0, yaw, _le.z * (1 - shut)); _lq.setFromEuler(_le); _ls.set(s * (1 - 0.72 * shut), s * (1 - 0.6 * shut), s * (1 - 0.25 * shut));
      }
      R.birds.setMatrixAt(k, _lm.compose(_lp, _lq, _ls));
    }
  }
  _ls.set(1, 1, 1); R.birds.count = k; R.birds.instanceMatrix.needsUpdate = true;
  R.birds.material.color.set(GFX.flocks.length && R.biome === 'snow' ? 0x3a3a44 : 0x2a2a30);
}

export { buildLife, _lm, _lq, _le, _lp, _ls, updateLife, birdsRest };
