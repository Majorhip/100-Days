// Draw only the trees, rocks and plants that can be seen (from
// game 1's REALISM-PLAN.md, step 1). The picture is the same; the graphics card just does less.
//
// src/world/nodes.js makes one InstancedMesh per kind with every one on the island in it
// (NODE_MESH), and gathering, rarer finds and saves hide and show them there. Those stay the
// master copy, in node order, but they are not drawn any more. Instead each has draw copies:
//   view   the ones inside the camera's view
//   shade  the ones close enough to cast a shadow into the sun's (or moon's) shadow map. It draws
//          nothing in the picture itself, so a tree behind you still casts its shadow in front
// The copies are refilled when the camera, the sun or a master changes.
//
// setLook() gives a kind a different shape to draw (src/gfx/nature.js), with a simpler one for far
// away. The master keeps the original's shape: it is the record of the island.
//
// Draw copies carry userData.drawOnly, which the island fingerprint skips: it checks the masters.
import * as THREE from 'three';
import { R } from '../state.js';
import { NODE_MESH } from '../world/nodes.js';
import { _shR, _shU } from './sky.js';
import { updateGrassTiles } from './grass.js';

const SETS = [];
const _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _last = [];
const SWAY = 1.5;   // metres of leeway round each one, for the wind and the terrain skirt

/** the shade copies' own material, one per side: they are never seen, and sharing the trees'
 *  material would make three.js switch its shader back and forth every frame */
const SHADE = {};
const shadeMat = side => SHADE[side] || (SHADE[side] = new THREE.MeshBasicMaterial({ side }));

/** a draw copy of a master mesh: same shape, room for all of them, none yet */
function copyOf(src, mat, colours) {
  const m = new THREE.InstancedMesh(src.geometry, mat, src.instanceMatrix.count);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (colours && src.instanceColor) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(src.instanceColor.array.length), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  m.count = 0; m.frustumCulled = false; m.receiveShadow = src.receiveShadow; m.userData.drawOnly = true;
  if (src.customDepthMaterial) m.customDepthMaterial = src.customDepthMaterial;
  return m;
}
/** take over the drawing of one master mesh. on: an optional test for whether it is drawn at all */
function addSet(src, scene, on) {
  if (!src.geometry.boundingSphere) src.geometry.computeBoundingSphere();
  const s = { src, on, sphere: src.geometry.boundingSphere, view: copyOf(src, src.material, true), far: null, shade: null, shadeFar: null, ver: -1, was: null };
  s.view.castShadow = false; scene.add(s.view);
  if (src.castShadow) addShade(s, scene);
  src.visible = false; SETS.push(s); return s;
}
/** far: for the simple shape of far-off trees, which cast simple shadows too */
function addShade(s, scene, far) {
  const d = s[far ? 'shadeFar' : 'shade'] = copyOf(s.src, shadeMat(s.view.material.side), false); d.castShadow = true; d.receiveShadow = false; d.userData.n = 0;
  d.geometry = far || s.view.geometry; if (s.view.customDepthMaterial) d.customDepthMaterial = s.view.customDepthMaterial;
  // the shadow pass draws without calling these, so only the picture skips it
  d.onBeforeRender = () => { d.count = 0; }; d.onAfterRender = () => { d.count = d.userData.n; };
  scene.add(d);
}
/** draw a master's copies with another shape and material */
function setShape(src, geo, mat) {
  const q = SETS.find(s => s.src === src); if (!q) return null;
  q.view.geometry = geo; q.view.material = mat; q.view.customDepthMaterial = mat.userData.depth; geo.computeBoundingSphere(); q.sphere = geo.boundingSphere.clone(); q.ver = -1;
  if (q.shade) { R.scene.remove(q.shade); q.shade.dispose(); addShade(q, R.scene); }
  if (mat.userData.pre) {   // its shape, unseen, before its colours (leafMat in src/gfx/nature.js). The colours go after
    // everything else that is solid: measured, that saves 12 ms a frame among snowy pines on Low, 4 ms on Medium
    q.view.renderOrder = 0.5;
    const p = q.pre = new THREE.InstancedMesh(geo, mat.userData.pre, 0); p.instanceMatrix = q.view.instanceMatrix; p.frustumCulled = false; p.renderOrder = -1; p.userData.drawOnly = true; R.scene.add(p);
  }
  return q;
}
/** draw a kind of tree or plant with another shape. look: { near, mat, far, over, overMat, fall }: near and far are
 *  geometries (far has its own material, farMat), over is the one for its fruit, and fall is the material for a tree coming down */
function setLook(t, look) {
  const nm = NODE_MESH[t]; if (!nm) return;
  const s = setShape(nm.m, look.near, look.mat); if (!s) return;
  if (look.far) { s.far = copyOf(s.src, look.farMat, true); s.far.receiveShadow = false;   // (its crossed pictures would shade each other)
    s.far.geometry = look.far; s.far.castShadow = false; s.sphere.radius += 0.4; R.scene.add(s.far); if (s.shade) addShade(s, R.scene, look.far); }
  if (look.over && nm.ov) setShape(nm.ov, look.over, look.overMat);
  nm.look = look;
}
/* how far off each small thing is drawn, as a share of treeFar: nobody can see a stick 400 m away */
const REACH = { fanpalm: 0.3, fern: 0.15, treefern: 0.28, sapling: 0.18, pandanus: 0.4, log: 0.6, bush: 0.5, boulder: 0.7, reed: 0.35, sticks: 0.25, stones: 0.2, flintp: 0.2, herb: 0.25 };
/* how far off each small thing still throws a shadow, in metres. Past that nobody can tell: a fern's shadow lies under the fern, in the shade of the
   trees. On the creek it saves half of all that is drawn for the shadows (ALIVE-PLAN.md, step 6) */
const SHADE_TO = { fern: 16, sapling: 22, bush: 26, reed: 16, herb: 12, sticks: 12, stones: 10, flintp: 10, fanpalm: 30, treefern: 32, pandanus: 40, log: 34, boulder: 40 };
/* several kinds of tree grow together, so each gets only part of the number that are detailed at once (trees in quality.js) */
const SHARE = { ash: 0.7, paperbark: 0.7, casuarina: 0.5, beautyleaf: 0.4, pandanus: 0.4, palm: 0.7, mangrove: 0.7, greymangrove: 0.6, strangler: 0.4, kingpalm: 0.5 };
/** once, after the trees are placed (src/boot.js) */
function initCull(scene) {
  for (const t in NODE_MESH) { const nm = NODE_MESH[t]; for (const m of [nm.m, nm.ov]) if (m) { addSet(m, scene); const s = SETS[SETS.length - 1]; s.reach = REACH[t]; s.share = SHARE[t]; s.shadeTo = SHADE_TO[t]; } }
  for (const t of ['palm', 'bush']) { const ov = NODE_MESH[t] && NODE_MESH[t].ov; if (ov) SETS.find(s => s.src === ov).reach = 0.3; }   // fruit
  if (R.grass) addSet(R.grass, scene, () => R.tuftsOn).reach = 0.3;   // the simple grass tufts of the Low level
}

/** the map is far too big to look at every tree on it each frame. Each kind's are sorted once into squares of
 *  SQ metres, and only the squares in view, and near enough, are looked at one by one */
const SQ = 80;
function squares(s) {
  const M = s.src.instanceMatrix.array, n = s.src.count, by = new Map();
  for (let i = 0; i < n; i++) { const x = M[i * 16 + 12], z = M[i * 16 + 14], k = Math.floor(x / SQ) * 4096 + Math.floor(z / SQ); let q = by.get(k); if (!q) by.set(k, q = { ids: [], x: (Math.floor(x / SQ) + 0.5) * SQ, z: (Math.floor(z / SQ) + 0.5) * SQ, lo: 1e9, hi: -1e9 }); q.ids.push(i); const y = M[i * 16 + 13]; if (y < q.lo) q.lo = y; if (y > q.hi) q.hi = y; }
  return [...by.values()].map(q => ({ ids: q.ids, x: q.x, y: (q.lo + q.hi) / 2 + 4, z: q.z, r: Math.hypot(SQ * 0.71, (q.hi - q.lo) / 2 + 9) }));
}
/* the forest thins out with distance: up to THICK of the limit every tree is drawn, then fewer and fewer, each with
 * a limit of its own where it shrinks away. The ones that are left are drawn a little bigger, to fill the gaps */
const THICK = 0.4, thin = i => { const q = Math.sin(i * 12.9898) * 43758.5453; return q - Math.floor(q); };
const _seq = [], _key = new Float32Array(65536);
function refill(s, ext, shadows, all) {
  const M = s.src.instanceMatrix.array, b = s.sphere, pl = _f.planes;
  const V = s.view.instanceMatrix.array, C = s.view.instanceColor ? s.view.instanceColor.array : null, SC = C && s.src.instanceColor.array;
  const D = s.shade && shadows ? s.shade.instanceMatrix.array : null, T = R.sun.target.position;
  const E = D && s.shadeFar ? s.shadeFar.instanceMatrix.array : null;
  const tr = T.x * _shR.x + T.y * _shR.y + T.z * _shR.z, tu = T.x * _shU.x + T.y * _shU.y + T.z * _shU.z;
  const F = s.far ? s.far.instanceMatrix.array : null, FC = F && s.far.instanceColor.array, cx = R.camera.position.x, cz = R.camera.position.z; let reach = (R.Q && R.Q.treeNear) || 45;
  const limit = all ? 1e9 : ((R.Q && R.Q.treeFar) || 430) * (s.reach || 1);   // past the limit nothing is drawn
  if (!s.sq) s.sq = squares(s);
  const dark = all || !s.shadeTo ? 1e9 : s.shadeTo;
  let v = 0, d = 0, f = 0, e = 0;
  const seq = _seq; seq.length = 0;
  for (const q of s.sq) {
    const away = Math.hypot(q.x - cx, q.z - cz) - q.r; if (away > limit) continue;
    let seen = true; if (!all) for (let p = 0; p < 6; p++) { const a = pl[p].normal; if (a.x * q.x + a.y * q.y + a.z * q.z + pl[p].constant < -q.r) { seen = false; break; } }
    if (!seen && !(D && away < ext * 1.6) && !(F && away < reach * 1.5)) continue;
    for (const i of q.ids) if (M[i * 16 + 5] >= 0.001) { _key[i] = Math.hypot(M[i * 16 + 12] - cx, M[i * 16 + 14] - cz); if (_key[i] < limit) seq.push(i); }
  }
  // the detailed trees go nearest first, so the graphics card can skip what they hide. In thick forest only the nearest few are detailed: `reach` is
  // how far off the last of them is. It must move smoothly as you walk, or trees flicker between their two shapes. So how far off a tree is always
  // counts its size (a bigger tree looks nearer), trees behind you count too, and a tree changes back a little further off than it changed
  const was = F && (s.fine || (s.fine = new Uint8Array(s.src.instanceMatrix.count)));
  if (F) {
    const off = i => _key[i] / M[i * 16 + 5], near = seq.filter(i => off(i) < reach * 1.1).sort((a, b) => off(a) - off(b)), rest = seq.filter(i => off(i) >= reach * 1.1), most = Math.ceil(((R.Q && R.Q.trees) || 60) * (s.share || 1));
    if (!all && near.length > most) reach = Math.min(reach, Math.max(14, off(near[most])));
    seq.length = 0; for (const i of near) seq.push(i); for (const i of rest) seq.push(i);
  }
  for (let q = 0; q < seq.length; q++) {
    const i = seq[q], o = i * 16, k = M[o + 5];
    const away = F && _key[i] > reach * k * (was[i] ? 1.08 : 1), own = F ? limit * (THICK + (1 - THICK) * thin(i)) : limit, small = _key[i] < own * 0.86 ? F ? 1 + 0.3 * Math.max(0, _key[i] / limit - THICK) : 1 : (own - _key[i]) / (own * 0.14);   // k: a bigger tree looks nearer
    if (F && !all) was[i] = away ? 0 : 1;
    // the middle of it in the world (they only turn about the vertical and scale evenly)
    const c = b.center, x = M[o] * c.x + M[o + 8] * c.z + M[o + 12], y = k * c.y + M[o + 13], z = M[o + 2] * c.x + M[o + 10] * c.z + M[o + 14], r = b.radius * k + SWAY;
    let seen = all || small > 0.02;
    if (!all && seen) for (let p = 0; p < 6; p++) { const q = pl[p], a = q.normal; if (a.x * x + a.y * y + a.z * z + q.constant < -r) { seen = false; break; } }
    if (seen) {
      const to = away ? F : V, n = (away ? f++ : v++), TC = away ? FC : C;
      for (let j = 0; j < 16; j++) to[n * 16 + j] = j < 12 ? M[o + j] * small : M[o + j];
      if (TC) { TC[n * 3] = SC[i * 3]; TC[n * 3 + 1] = SC[i * 3 + 1]; TC[n * 3 + 2] = SC[i * 3 + 2]; }
    }
    if (D && _key[i] < dark * k && (all || Math.abs(x * _shR.x + y * _shR.y + z * _shR.z - tr) < ext + r && Math.abs(x * _shU.x + y * _shU.y + z * _shU.z - tu) < ext + r)) {
      if (E && away) { for (let j = 0; j < 16; j++) E[e * 16 + j] = M[o + j]; e++; }
      else { for (let j = 0; j < 16; j++) D[d * 16 + j] = M[o + j]; d++; }
    }
  }
  const send = (a, size, count) => { if (!count) return; a.updateRange.offset = 0; a.updateRange.count = count * size; a.needsUpdate = true; };
  s.view.count = v; s.view.visible = v > 0; send(s.view.instanceMatrix, 16, v); if (C) send(s.view.instanceColor, 3, v);
  if (s.pre) { s.pre.count = v; s.pre.visible = v > 0; }
  if (F) { s.far.count = f; s.far.visible = f > 0; send(s.far.instanceMatrix, 16, f); send(s.far.instanceColor, 3, f); }
  if (s.shade) { s.shade.count = s.shade.userData.n = d; s.shade.visible = d > 0; if (d) send(s.shade.instanceMatrix, 16, d); }
  if (s.shadeFar) { s.shadeFar.count = s.shadeFar.userData.n = e; s.shadeFar.visible = e > 0; if (e) send(s.shadeFar.instanceMatrix, 16, e); }
}

/** every frame, after the camera and the sun have moved and before drawing (src/boot.js).
 *  all: take everything as seen, for tests/golden/cullcheck.mjs */
function updateCull(all) {
  if (!SETS.length) return;
  const cam = R.camera; cam.updateMatrixWorld();
  _m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix); _f.setFromProjectionMatrix(_m);
  updateGrassTiles(_f, cam.position, all);
  const ext = R.shExt || 75, shadows = R.sun.castShadow, T = R.sun.target.position;
  let moved = !!all;
  const now = (i, v) => { if (_last[i] !== v) { _last[i] = v; moved = true; } };
  for (let i = 0; i < 16; i++) now(i, _m.elements[i]);
  now(16, T.x); now(17, T.y); now(18, T.z); now(19, _shR.x); now(20, _shU.x); now(21, _shU.y); now(22, ext); now(23, shadows ? 1 : 0); now(24, all ? 1 : 0);
  for (const s of SETS) {
    const on = !s.on || !!s.on(), ver = s.src.instanceMatrix.version;
    if (!on) { s.view.visible = false; if (s.pre) s.pre.visible = false; if (s.far) s.far.visible = false; if (s.shade) s.shade.visible = false; if (s.shadeFar) s.shadeFar.visible = false; s.was = false; continue; }
    if (!moved && s.ver === ver && s.was) continue;
    s.ver = ver; s.was = true; refill(s, ext, shadows, all);
  }
}

export { initCull, setLook, setShape, updateCull };
