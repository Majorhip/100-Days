// GPU grass field and wind on trees and plants.

import './fx.js';   // load order: runs after this
import * as THREE from 'three';
import { WORLD, HALF, GRID, CELL } from '../core/constants.js';
import { sstep } from '../core/math.js';
import { GLSL_HGT, GLSL_CLOUDSH, gfxInject, litMat, MAT_VC, MAT_GLOW } from './core.js';
import { R } from '../state.js';
import { GFX } from './textures.js';
import { GROUND, NATURAL_GLSL } from './terrain.js';
import { heightAt } from '../world/terrain.js';


const TUFT = 5, TUFT_FAR = 3, FAR0 = 0.28, FAR1 = 0.42;   // blades in a tuft, near and far; the rest shrink away between these parts of the field's radius
/* ---------- dense grass: a field of blades that follows the player, swaying in gusts, parting as you walk ---------- */
function gfxBuildGrass(n, rad) {
  if (R.grassField) { R.scene.remove(R.grassField); R.grassField.geometry.dispose(); R.grassField.children.forEach(c => c.geometry.dispose()); R.grassField = null; }
  if (!n || !GFX.grassMask) return;
  const ys = [0, 0, 0.36, 0.36, 0.7, 0.7, 1], xs = [-0.5, 0.5, -0.4, 0.4, -0.24, 0.24, 0];
  const pos = new Float32Array(21), nor = new Float32Array(21), col = new Float32Array(21).fill(1);
  for (let i = 0; i < 7; i++) { pos[i * 3] = xs[i]; pos[i * 3 + 1] = ys[i]; nor[i * 3 + 1] = 1; }
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const S = rad * 2, side = Math.ceil(Math.sqrt(n)), cell = S / side, off = new Float32Array(n * 2), rn = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const gx = i % side, gz = Math.floor(i / side); off[i * 2] = (gx + Math.random()) * cell; off[i * 2 + 1] = (gz + Math.random()) * cell; for (let k = 0; k < 4; k++) rn[i * 4 + k] = Math.random(); }
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rn, 4)); g.instanceCount = n;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const uni = { uGS: { value: S }, uGR: { value: rad }, uGMask: { value: GFX.grassMask }, uGNo: { value: GFX.noGrassTex } };
  m.customProgramCacheKey = () => 'grass';
  m.onBeforeCompile = sh => {
    gfxInject(sh); Object.assign(sh.uniforms, uni, { uTxOn: GROUND.uTxOn });
    sh.vertexShader = `attribute vec2 aOff; attribute vec4 aRnd; uniform float uGS; uniform float uGR; uniform sampler2D uGMask; uniform sampler2D uGNo;
      uniform vec3 uCamPos; uniform float uTime; uniform vec3 uWind; uniform float uWindAmp; uniform vec3 uPlayer; uniform float uNight; uniform vec3 fgSunDir; varying float vGT; varying float vGCS;
      uniform sampler2D uNoise; uniform float uCloudSh; uniform float uCloudCov;
      ${GLSL_HGT}${GLSL_CLOUDSH}${NATURAL_GLSL}\n` + sh.vertexShader
      .replace('#include <color_vertex>', `
      vec2 gOrg = uCamPos.xz - uGS * 0.5; vec2 gP = gOrg + mod(aOff - gOrg, uGS);
      vec2 gUV = (gP + ${HALF.toFixed(1)}) / ${WORLD.toFixed(1)};
      vec4 gM = texture2D(uGMask, gUV); float gNo = texture2D(uGNo, gUV).r;
      if (aRnd.x > gM.a * gNo) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // no grass here: stop early
      float gTH = terrainH(gP);
      float gDist = length(vec3(gP.x, gTH, gP.y) - uCamPos);
      float gKeep = mix(1.0, 0.32, smoothstep(uGR * 0.22, uGR, gDist));
      float gVis = step(aRnd.x, gM.a * gNo) * step(aRnd.y, gKeep) * (1.0 - smoothstep(uGR * 0.72, uGR, gDist)) * step(0.05, gTH);
      if (gVis <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float gThin = 1.0 - step(${(TUFT_FAR - 0.5).toFixed(1)}, position.z) * smoothstep(uGR * ${FAR0}, uGR * ${FAR1}, gDist);
      float gTall = gThin * (0.75 + 0.6 * texture2D(uNoise, gP * 0.06).g);   // longer and shorter patches
      float gB = position.z; vec4 gR2 = fract(aRnd * (gB * 7.31 + 1.0) + gB * vec4(0.37, 0.61, 0.23, 0.83));   // this blade's own numbers
      float gHgt = (0.14 + 0.36 * gR2.z * gR2.z + 0.12 * aRnd.w) * gTall * (0.6 + 0.5 * gM.a) * gVis * mix(0.3, 1.0, gNo);
      float gWid = 0.015 * (0.75 + 0.6 * gR2.w) * gVis * gThin * (1.0 + gDist * 0.16);   // thin up close; far off, never thinner than a pixel
      float gA = aRnd.w * 6.2832 + aRnd.z * 2.1 + gB * 2.4; vec2 gFace = vec2(cos(gA), sin(gA)); vec2 gSide = vec2(-gFace.y, gFace.x);
      float gWave = sin(dot(gP, uWind.xz) * 0.17 - uTime * 2.0 + aRnd.x * 0.7) * 0.5 + 0.5;
      float gBA = 0.22 + gR2.y * 0.5 + uWindAmp * (0.12 + 0.6 * gWave * gWave);
      vec2 gBD = normalize(gSide * (0.35 + 0.4 * aRnd.z) + uWind.xz * uWindAmp * (0.3 + gWave));
      vec2 gPD = gP - uPlayer.xz; float gPL = length(gPD);
      float gPush = (1.0 - smoothstep(0.25, 1.4, gPL)) * step(abs(uPlayer.y - gTH), 2.2);
      gBD = normalize(mix(gBD, gPD / max(gPL, 0.01), gPush)); gBA = mix(gBA, 1.5, gPush);
      float gY = position.y;
      vec3 gPos = vec3(gP.x, gTH - 0.05, gP.y); gPos.xz += vec2(cos(gA * 1.7), sin(gA * 1.7)) * (0.03 + 0.11 * gR2.x) * step(0.5, gB);
      gPos.xz += gFace * position.x * gWid + gBD * gY * gY * gBA * gHgt * 0.9;
      gPos.y += gY * gHgt * (1.0 - 0.22 * gBA * gBA);
      vec3 gCol = calm(gM.rgb) * (0.82 + 0.36 * gR2.w) * mix(0.50, 1.12, gY);
      gCol = mix(gCol, gCol * vec3(1.3, 1.12, 0.55), step(0.86, gR2.y) * gY * 0.7);
      float gFl = step(aRnd.x, gM.a * 0.03) * step(0.95, gY) * step(gB, 0.5) * step(gM.r * 1.6, gM.g); gWid *= 1.0 + gFl * 2.0;
      vec3 gFc = aRnd.z < 0.3 ? vec3(1.0, 0.95, 0.85) : aRnd.z < 0.55 ? vec3(1.0, 0.85, 0.2) : aRnd.z < 0.8 ? vec3(0.75, 0.45, 1.0) : vec3(1.0, 0.45, 0.6);
      gCol = mix(gCol, gFc, gFl);
      if (uTxOn > 0.5) gCol = mix(gCol, mix(vec3(dot(gCol, vec3(0.333))), gCol, 0.8), gFl);   // (gentler flowers)
      vColor = gCol;
      vGT = pow(max(dot(normalize(gPos - uCamPos), fgSunDir), 0.0), 4.0) * gY * (1.0 - uNight); vGCS = cloudShadow(gPos, fgSunDir);`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(gBD.x * 0.25, 1.0, gBD.y * 0.25));')
      .replace('#include <begin_vertex>', 'vec3 transformed = gPos;');
    sh.fragmentShader = 'varying float vGT; varying float vGCS; uniform vec3 uSunCol;\n' + sh.fragmentShader.replace(/:\s*vLightBack/g, ': vLightFront').replace(/:\s*vIndirectBack/g, ': vIndirectFront').replace('#include <envmap_fragment>', '#include <envmap_fragment>\n outgoingLight += uSunCol * diffuseColor.rgb * vGT * 0.7;\n outgoingLight *= vGCS;');
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 1;
  R.scene.add(mesh); R.grassField = mesh;
  grassTiles(mesh, off, rn, n, S);
}
/** (game 1's REALISM-PLAN.md, step 2) what the tiles draw in place of the one wide
 *  blade above, which stays as the hidden master: a tuft of thin blades; z says which blade */
function tuftGeo() {
  const ys = [0, 0, 0.5, 0.5, 1], xs = [-0.5, 0.5, -0.36, 0.36, 0];
  const nb = TUFT, pos = new Float32Array(nb * 15), nor = new Float32Array(nb * 15), col = new Float32Array(nb * 15).fill(1), index = [];
  for (let b = 0; b < nb; b++) {
    for (let i = 0; i < 5; i++) { const o = (b * 5 + i) * 3; pos[o] = xs[i]; pos[o + 1] = ys[i]; pos[o + 2] = b; nor[o + 1] = 1; }
    index.push(...[0, 1, 2, 2, 1, 3, 2, 3, 4].map(v => v + b * 5));
  }
  const g = new THREE.BufferGeometry(); g.setIndex(index);
  for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(v, 3));
  return g;
}
/* (game 1's REALISM-PLAN.md, step 1) The blades above are one square field that
   follows you, so half of them are always behind you. Here the same blades are sorted into
   TILES x TILES tiles, and updateGrassTiles() draws only the tiles in view. A blade's place repeats
   every S metres (the shader puts it in the copy nearest the camera), so a tile does the same,
   and a tile over the edge of the field is partly on each side. */
const TILES = 10, _gs = new THREE.Sphere();
function grassTiles(mesh, off, rn, n, S) {
  const w = S / TILES, at = new Uint16Array(n), size = new Uint32Array(TILES * TILES), tiles = [], tuft = tuftGeo();
  const cell = v => Math.min(TILES - 1, Math.floor((v % S) / w));
  for (let i = 0; i < n; i++) { at[i] = cell(off[i * 2]) * TILES + cell(off[i * 2 + 1]); size[at[i]]++; }
  for (let t = 0; t < TILES * TILES; t++) {
    const g = new THREE.InstancedBufferGeometry(); g.index = tuft.index;
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, tuft.attributes[k]);
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(size[t] * 2), 2)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(new Float32Array(size[t] * 4), 4)); g.instanceCount = size[t];
    const m = new THREE.Mesh(g, mesh.material); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = mesh.renderOrder; m.userData.drawOnly = true;
    mesh.add(m); tiles.push({ m, x: (Math.floor(t / TILES) + 0.5) * w, z: (t % TILES + 0.5) * w, k: 0 });
  }
  // in each tile the tufts that are kept furthest away (the smallest aRnd.y: gKeep in the shader) come
  // first, so a far tile can leave out the rest, which would be hidden there anyway
  const order = new Uint32Array(n).map((_, i) => i).sort((a, b) => rn[a * 4 + 1] - rn[b * 4 + 1]);
  for (const i of order) {
    const t = tiles[at[i]], a = t.m.geometry.attributes, k = t.k++;
    a.aOff.array[k * 2] = off[i * 2]; a.aOff.array[k * 2 + 1] = off[i * 2 + 1];
    for (let j = 0; j < 4; j++) a.aRnd.array[k * 4 + j] = rn[i * 4 + j];
  }
  mesh.geometry.instanceCount = 0;   // the tiles draw it all
  mesh.userData.tiles = tiles; mesh.userData.S = S;
}
/** show the tiles the camera can see (called from src/gfx/cull.js with the view's frustum) */
function updateGrassTiles(frustum, camPos, all) {
  const mesh = R.grassField; if (!mesh || !mesh.userData.tiles) return;
  const S = mesh.userData.S, w = S / TILES, ox = camPos.x - S * 0.5, oz = camPos.z - S * 0.5, wrap = v => ((v % S) + S) % S;
  const M = GFX.grassMask.image.data, N1 = GRID + 1, cl = v => Math.max(0, Math.min(GRID, v));
  // is there any grass on this tile? (none in the snow, on beaches or out at sea)
  const grows = (x, z) => {
    // (one cell more all round: the shader blends between neighbours)
    const i1 = cl(Math.ceil((x + w / 2 + HALF) / CELL) + 1), j1 = cl(Math.ceil((z + w / 2 + HALF) / CELL) + 1);
    for (let j = cl(Math.floor((z - w / 2 + HALF) / CELL) - 1); j <= j1; j++) for (let i = cl(Math.floor((x - w / 2 + HALF) / CELL) - 1); i <= i1; i++) if (M[(j * N1 + i) * 4 + 3] > 1) return true;
    return false;
  };
  const inView = (x, z) => {
    if (all) return true;
    if (!grows(x, z)) return false;
    // the ground can be steep: take the tile's lowest and highest points
    let lo = 1e9, hi = -1e9;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const h = heightAt(x + i * w * 0.5, z + j * w * 0.5); if (h < lo) lo = h; if (h > hi) hi = h; }
    _gs.center.set(x, (lo + hi) / 2, z); _gs.radius = Math.hypot(w * 0.71, (hi - lo) / 2 + 1) + 1;
    return frustum.intersectsSphere(_gs);
  };
  for (const t of mesh.userData.tiles) {
    const x = ox + wrap(t.x - ox), z = oz + wrap(t.z - oz), dx = x - camPos.x, dz = z - camPos.z;
    // a tile over the edge of the field has the rest of its blades on the far side
    const x2 = Math.abs(dx) > (S - w) / 2 ? x - Math.sign(dx) * S : x, z2 = Math.abs(dz) > (S - w) / 2 ? z - Math.sign(dz) * S : z;
    // far tiles leave out the blades that have shrunk to nothing there
    const px = Math.max(0, Math.min(Math.abs(dx), Math.abs(x2 - camPos.x)) - w / 2), pz = Math.max(0, Math.min(Math.abs(dz), Math.abs(z2 - camPos.z)) - w / 2);
    const g = t.m.geometry, rad = S / 2, near = Math.hypot(px, pz);
    g.setDrawRange(0, 9 * (!all && near > rad * FAR1 ? TUFT_FAR : TUFT));
    let c = t.k;
    if (!all) { const keep = 1 - 0.68 * sstep(rad * 0.22, rad, near) + 0.001, r = g.attributes.aRnd.array; let lo = 0; while (lo < c) { const m = (lo + c) >> 1; if (r[m * 4 + 1] > keep) c = m; else lo = m + 1; } }
    g.instanceCount = c;
    t.m.visible = c > 0 && (all || near < rad) && (inView(x, z) || (x2 !== x && inView(x2, z)) || (z2 !== z && inView(x, z2)) || (x2 !== x && z2 !== z && inView(x2, z2)));
  }
}

/* ---------- plants sway, crystals glow: per-type materials for the instanced world nodes ---------- */
const NODE_WIND = {
  ash: [0.004, 0.05, 1], paperbark: [0.004, 0.06, 1], casuarina: [0.005, 0.07, 1], beautyleaf: [0.004, 0.03, 1], pandanus: [0.008, 0.04, 1], mangrove: [0.005, 0.03, 1], greymangrove: [0.005, 0.03, 1],
  fig: [0.002, 0.04, 1], strangler: [0.002, 0.04, 1], kingpalm: [0.004, 0.06, 1], treefern: [0.012, 0.03, 1], sapling: [0.02, 0.03, 1], fern: [0.09, 0.02, 1], fanpalm: [0.008, 0.05, 1], palm: [0.011, 0.06, 1], bush: [0.05, 0.04, 1], reed: [0.09, 0.02, 1], herb: [0.4, 0.02, 1] };
function gfxNodeMat(t) {
  if (t === 'crystal') return MAT_GLOW;
  const w = NODE_WIND[t]; if (!w) return MAT_VC;
  return litMat({ vc: true, wind: [w[0], w[1]], foliage: !!w[2], snow: false });
}

export { gfxBuildGrass, grassTiles, updateGrassTiles, NODE_WIND, gfxNodeMat };
