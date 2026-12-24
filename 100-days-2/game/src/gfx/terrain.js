// Terrain mesh, material and the baked grass/height maps.

import './textures.js';   // load order: runs after this
import * as THREE from 'three';
import { clamp, lerp, sstep } from '../core/math.js';
import { fbm } from '../core/noise.js';
import { WORLD, HALF, GRID, CELL } from '../core/constants.js';
import { PLACES } from '../data/town.js';
import { END_AT } from '../data/ending.js';
import { ROOM as MUSEUM_ROOM } from '../data/museum.js';
import { GU, GLSL_CLOUDSH, gfxInject } from './core.js';
import { G, R } from '../state.js';
import { buildCoast, HGT, SAND, MUD, REEF, WOOD, terrainColor, ROCK, LUSH, CRK } from '../world/terrain.js';
import { SEA_FLOOR } from '../world/sea.js';
import { makeNoiseTex, GFX } from './textures.js';
import { waterMaterial } from './water.js';
import { NT, NODES } from '../world/nodes.js';


/* ---------- terrain: smooth shading, baked forest shade, detail, wetness, sparkle, caustics ---------- */
/* (game 1's REALISM-PLAN.md, steps 2 and 3) The ground textures. src/gfx/nature.js
   turns them on once they have loaded; until then the ground has its plain colours. NATURAL_GLSL makes
   the original's bright greens calmer, for the ground and the grass blades alike. uTxDetail has four
   grey patterns in one: sand, snow, rock and ice (tools/nature/textures2.mjs). */
const GROUND = { uTxOn: { value: 0 }, uTxGrass: { value: null }, uTxFloor: { value: null }, uTxDetail: { value: null } };
// (how green it is for its brightness, so the pale green where grass meets snow or sand isn't taken for grass)
const NATURAL_GLSL = `
uniform float uTxOn;
float greenOf(vec3 c){ return smoothstep(0.06, 0.34, (c.g - max(c.r, c.b)) / max(c.g, 0.05)) * uTxOn; }
uniform float uDry;
vec3 calmed(vec3 c, float dry){ return mix(c, c * mix(vec3(1.00, 0.76, 0.84), vec3(1.42, 0.86, 0.80), dry), greenOf(c)); }
vec3 calm(vec3 c){ return calmed(c, uDry); }   // greener in the wet, straw in the dry
`;
// Each kind of ground reads only its own patterns: the gradients are worked out first (gx, gy), so the
// graphics card can really skip the rest. Past 60 m no patterns are read at all, only colours: the ground is the
// dearest thing in the picture, and most of it is far away. (Game 1's snow, desert and ice are gone.)
// vT: x lush (rainforest: stays green in the dry), y flat bare rock, z sand, mud or reef, w bare forest floor
const GROUND_GLSL = `
  if (uTxOn > 0.5) {
    vec3 bs = diffuseColor.rgb, nw = normalize(vTN);
    const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8); vec2 tq = TURN * tp, gx = dFdx(tp), gy = dFdy(tp), hx = TURN * gx, hy = TURN * gy; float yx = dFdx(vTW.y), yy = dFdy(vTW.y);
    float away = smoothstep(35.0, 60.0, distance(vTW, cameraPosition));
    float pn = nA.r + 0.5 * nB.g, cl = smoothstep(0.80, 0.67, nw.y + (pn - 0.75) * 0.14);   // pn: ragged edges; cl: steep, so bare rock
    vec3 c = bs;
    if (cl < 0.99) {
      float gg = greenOf(bs), sd = (1.0 - gg) * vT.z, fl = smoothstep(0.35, 0.75, vT.w * 1.25 + (pn - 0.75) * 0.9);
      vec3 g1 = vec3(1.0), g2 = vec3(1.0), f1 = vec3(0.37, 0.32, 0.25); float d1 = 0.5, d2 = 0.5;
      if (away < 1.0) {
        if (sd < 0.99) {
          g1 = mix(texture2DGradEXT(uTxGrass, tp * 0.40, gx * 0.40, gy * 0.40).rgb / vec3(0.596, 0.588, 0.329), g1, away);
          g2 = mix(texture2DGradEXT(uTxGrass, tq * 0.093, hx * 0.093, hy * 0.093).rgb / vec3(0.596, 0.588, 0.329), g2, away);
          if (fl > 0.0) f1 = mix(texture2DGradEXT(uTxFloor, tp * 0.45, gx * 0.45, gy * 0.45).rgb, f1, away);
        }
        if (sd > 0.0) { d1 = mix(texture2DGradEXT(uTxDetail, tp * 0.28, gx * 0.28, gy * 0.28).r, d1, away); d2 = mix(texture2DGradEXT(uTxDetail, tq * 0.067, hx * 0.067, hy * 0.067).r, d2, away); }
      }
      vec3 turf = calmed(bs, uDry * (1.0 - vT.x)) * mix(vec3(1.0), g1, 0.85) * mix(vec3(1.0), g2, 0.5);
      turf = mix(turf, mix(vec3(dot(f1, vec3(0.333))), f1, 0.7) * (0.8 + 0.4 * nB.r) * 0.74 * clamp(dot(bs, vec3(0.333)) / 0.37, 0.4, 1.15), fl);
      c = mix(bs * mix(1.0, dot(g1, vec3(0.333)), 0.7), turf, gg);
      c = mix(c, mix(vec3(dot(bs, vec3(0.3, 0.5, 0.2))), bs, 0.60) * (1.0 + (d1 - 0.5) * 0.70 + (d2 - 0.5) * 0.35), sd);
      if (vT.y > 0.01) {   // flat rock: cracked, weathered, and dark where weed grows
        float rk = 0.5; if (away < 1.0) rk = mix(0.62 * texture2DGradEXT(uTxDetail, tp * 0.15, gx * 0.15, gy * 0.15).b + 0.38 * texture2DGradEXT(uTxDetail, tq * 0.39, hx * 0.39, hy * 0.39).b, rk, away);
        vec3 slab = mix(vec3(0.56, 0.50, 0.41), vec3(0.24, 0.27, 0.16), smoothstep(0.42, 0.72, nB.r + (0.5 - rk) * 0.9 + vT.x * 0.25)) * (0.10 + 1.7 * rk);
        c = mix(c, slab, smoothstep(0.25, 0.7, vT.y + (pn - 0.75) * 0.5));
      }
    }
    if (cl > 0.004) {   // the rock's pattern is laid on from the sides
      float rd = 0.5;
      if (away < 1.0) {
        vec2 sw = nw.xz * nw.xz; sw /= sw.x + sw.y + 0.0001; vec2 ux = vec2(vTW.z, -vTW.y), uz = vec2(vTW.x, -vTW.y), ax = vec2(gx.y, -yx), ay = vec2(gy.y, -yy), bx = vec2(gx.x, -yx), by = vec2(gy.x, -yy); float q = 0.0;
        if (sw.x > 0.02) q += sw.x * (0.6 * texture2DGradEXT(uTxDetail, ux * 0.17, ax * 0.17, ay * 0.17).b + 0.4 * texture2DGradEXT(uTxDetail, ux * 0.041, ax * 0.041, ay * 0.041).b); else q += sw.x * 0.5;
        if (sw.y > 0.02) q += sw.y * (0.6 * texture2DGradEXT(uTxDetail, uz * 0.17, bx * 0.17, by * 0.17).b + 0.4 * texture2DGradEXT(uTxDetail, uz * 0.041, bx * 0.041, by * 0.041).b); else q += sw.y * 0.5;
        rd = mix(q, 0.4 + 0.2 * nB.r, away);
      } else rd = 0.4 + 0.2 * nB.r;
      c = mix(c, mix(vec3(0.45, 0.43, 0.39), vec3(0.27, 0.30, 0.20), vT.x * smoothstep(0.35, 0.65, pn - 0.25)) * (0.18 + 1.64 * rd), cl);   // mossy in the rainforest
    }
    diffuseColor.rgb = c;
  }`;
function terrainMaterial() {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x8a96a6, shininess: 38 });
  m.customProgramCacheKey = () => 'terrain';
  m.onBeforeCompile = sh => {
    gfxInject(sh); Object.assign(sh.uniforms, GROUND);
    sh.vertexShader = 'attribute vec4 aT; varying vec4 vT; varying vec3 vTW; varying vec3 vTN;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vT = aT; vTW = (modelMatrix * vec4(transformed, 1.0)).xyz; vTN = normal;');
    sh.fragmentShader = NATURAL_GLSL + 'uniform sampler2D uTxGrass; uniform sampler2D uTxFloor; uniform sampler2D uTxDetail;\nvarying vec4 vT; varying vec3 vTW; varying vec3 vTN; uniform sampler2D uNoise; uniform float uTime; uniform float uSea; uniform float uWet; uniform float uNight; uniform vec3 uSunCol; uniform float uCloudSh; uniform float uCloudCov;\n#ifndef USE_FOG\nuniform vec3 fgSunDir;\n#endif\n' + GLSL_CLOUDSH + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 tp = vTW.xz;
  vec4 nA = texture2D(uNoise, tp * 0.045), nB = texture2D(uNoise, tp * 0.21), nC = texture2D(uNoise, tp * 0.008);
  float green = (1.0 - vT.z) * (1.0 - vT.y);
${GROUND_GLSL}
  diffuseColor.rgb *= 0.84 + 0.2 * nA.r + 0.14 * (nB.r - 0.5) + 0.1 * (nC.g - 0.5);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.04, 0.72), green * smoothstep(0.45, 0.72, nC.b) * 0.7);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.82, 0.95, 0.9), green * (1.0 - smoothstep(0.3, 0.55, nC.r)) * 0.5);
  float wetM = uWet;
  float above = vTW.y - uSea;   // the sand the tide has just left is dark and wet; higher up it has begun to dry
  float shoreWet = vT.z * max((1.0 - smoothstep(0.15, 0.7, above)) * 0.75, (1.0 - smoothstep(1.2, 1.6, vTW.y)) * 0.3);
  diffuseColor.rgb *= 1.0 - 0.3 * max(wetM, shoreWet);
  if (above < 0.1) {
    float dpt = clamp(-above, 0.0, 6.0);
    vec2 cu = tp * 0.18 + vec2(uTime * 0.03, uTime * 0.02);
    float ca = texture2D(uNoise, cu).a, cb = texture2D(uNoise, tp * 0.23 - vec2(uTime * 0.025, -uTime * 0.018)).a;
    float caus = pow(1.0 - min(ca, cb), 6.0) * 1.6 * smoothstep(0.0, 0.6, dpt) * (1.0 - uNight * 0.8);
    diffuseColor.rgb = diffuseColor.rgb * mix(vec3(1.0), vec3(0.55, 0.82, 0.9), smoothstep(0.0, 3.0, dpt)) + vec3(0.6, 0.9, 1.0) * caus * 0.35;
  }`)
      .replace('#include <specularmap_fragment>', `float specularStrength = max(wetM, shoreWet) * 0.8;`)
      .replace('#include <envmap_fragment>', `#include <envmap_fragment>
  outgoingLight *= cloudShadow(vTW, fgSunDir);`);
  };
  return m;
}
/* The ground is cut into squares of 32 x 32 cells (96 m). Each is drawn at one of four levels of detail, by how
 * far away it is: every point, every 2nd, 4th or 8th. They share one set of points and one long index, and each
 * square only says which part of the index to draw. A skirt hanging down round the edge of every square hides
 * the cracks between a fine one and a coarse one. */
const SQ = 32, SIDE = GRID / SQ, LEVELS = [1, 2, 4, 8], STEPS = [130, 270, 560], SKIRT = 3;
const HIDDEN = -9;   // squares that are nowhere higher than this are left out: the deep sea hides them
const SQUARES = [];
function buildTerrain(scene) {
  buildCoast();
  const N1 = GRID + 1, nG = N1 * N1, edge = SQ * 4, H = (ix, iz) => HGT[clamp(iz, 0, GRID) * N1 + clamp(ix, 0, GRID)];
  const used = [];
  for (let sz = 0; sz < SIDE; sz++) for (let sx = 0; sx < SIDE; sx++) {
    let lo = 1e9, hi = -1e9; for (let j = 0; j <= SQ; j++) for (let i = 0; i <= SQ; i++) { const h = HGT[(sz * SQ + j) * N1 + sx * SQ + i]; if (h < lo) lo = h; if (h > hi) hi = h; }
    if (hi > HIDDEN) used.push({ sx, sz, lo, hi });
  }
  const nV = nG + used.length * edge, pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), col = new Float32Array(nV * 3), tt = new Float32Array(nV * 4), c = [0, 0, 0];
  for (let iz = 0; iz <= GRID; iz++) for (let ix = 0; ix <= GRID; ix++) {
    const i = iz * N1 + ix, x = -HALF + ix * CELL, z = -HALF + iz * CELL, h = HGT[i];
    const nx = H(ix - 1, iz) - H(ix + 1, iz), nz = H(ix, iz - 1) - H(ix, iz + 1), ny = 2 * CELL, nl = Math.hypot(nx, ny, nz);
    if (h > HIDDEN - 8) terrainColor(x, z, h, ny / nl, c, i);
    pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
    nor[i * 3] = nx / nl; nor[i * 3 + 1] = ny / nl; nor[i * 3 + 2] = nz / nl;
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    tt[i * 4] = LUSH[i]; tt[i * 4 + 1] = ROCK[i];
    tt[i * 4 + 2] = Math.max(SAND[i], MUD[i] * 0.6, REEF[i] * 0.7) * (1 - ROCK[i]);
  }
  // the skirts: a copy of each point round the edge, lower down. SK says which point each one copies
  const SK = new Uint32Array(used.length * edge), idx = [];
  const tri = (a, b, cc) => idx.push(a, b, cc);
  used.forEach((q, n) => {
    const at = (i, j) => (q.sz * SQ + j) * N1 + q.sx * SQ + i, round = k => k < SQ ? at(k, 0) : k < SQ * 2 ? at(SQ, k - SQ) : k < SQ * 3 ? at(SQ * 3 - k, SQ) : at(0, SQ * 4 - k), s0 = nG + n * edge;
    for (let k = 0; k < edge; k++) { const v = round(k), s = s0 + k; SK[n * edge + k] = v; for (let m = 0; m < 3; m++) { pos[s * 3 + m] = pos[v * 3 + m]; nor[s * 3 + m] = nor[v * 3 + m]; } pos[s * 3 + 1] -= SKIRT; }
    q.parts = LEVELS.map(st => {
      const start = idx.length;
      for (let j = 0; j < SQ; j += st) for (let i = 0; i < SQ; i += st) { const a = at(i, j), b = at(i, j + st), cc = at(i + st, j), d = at(i + st, j + st); tri(a, b, cc); tri(cc, b, d); }
      for (let k = 0; k < edge; k += st) { const k2 = (k + st) % edge; tri(round(k), round(k2), s0 + k); tri(round(k2), s0 + k2, s0 + k); }
      return { start, count: idx.length - start };
    });
  });
  const share = new THREE.BufferGeometry(), index = new THREE.BufferAttribute(new Uint32Array(idx), 1);
  for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aT', tt, 4]]) share.setAttribute(k, new THREE.BufferAttribute(a, n));
  R.terrain = new THREE.Group(); R.terrain.geometry = share; R.terrain.userData.skirt = SK; scene.add(R.terrain);
  const mat = terrainMaterial();
  for (const q of used) {
    const g = new THREE.BufferGeometry(); for (const k in share.attributes) g.setAttribute(k, share.attributes[k]); g.setIndex(index);
    const w = SQ * CELL, x = -HALF + (q.sx + 0.5) * w, z = -HALF + (q.sz + 0.5) * w, y = (q.lo + q.hi) / 2 - SKIRT / 2;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), Math.hypot(w * 0.7072, (q.hi - q.lo + SKIRT) / 2));
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 2; m.matrixAutoUpdate = false;   // (renderOrder:) after the things on it, so ground they hide is not painted
    m.userData.drawOnly = true; R.terrain.add(m); g.setDrawRange(q.parts[0].start, q.parts[0].count); SQUARES.push({ m, g, x, z, half: w / 2, parts: q.parts, level: 0 });
  }
  GFX.baseCol = col.slice(0, nG * 3);
  // heightmap for the GPU (grass placement, water depth, contact shadows)
  const ht = new THREE.DataTexture(HGT, N1, N1, THREE.RedFormat, THREE.FloatType);
  ht.magFilter = ht.minFilter = THREE.NearestFilter; ht.needsUpdate = true; GU.uHgt.value = ht;
  GU.uNoise.value = GU.uNoise.value || makeNoiseTex();
  // the sea: a flat sheet that follows the camera (src/gfx/sky.js), and a floor under the deep parts
  R.water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600, 1, 1).rotateX(-Math.PI / 2), waterMaterial());
  R.water.renderOrder = 2; R.water.frustumCulled = false; scene.add(R.water);
  R.seaFloor = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0e3a58 }));
  R.seaFloor.position.y = SEA_FLOOR; scene.add(R.seaFloor);
}
/** every frame, before drawing: how finely to draw each square, and leave out what the haze hides */
function updateGround() {
  const c = R.camera.position, fine = R.Q ? R.Q.ground : 1, far = R.scene.fog.far + 20;
  for (const s of SQUARES) {
    const d = Math.hypot(Math.max(0, Math.abs(c.x - s.x) - s.half), Math.max(0, Math.abs(c.z - s.z) - s.half));
    s.m.visible = d < far; if (!s.m.visible) continue;
    let l = 0; while (l < 3 && d > STEPS[l] * fine) l++;
    if (l !== s.level) { s.level = l; s.g.setDrawRange(s.parts[l].start, s.parts[l].count); }
  }
}
/* how dark the ground is under each, and how far out, in metres */
const SHADY = { ash: [0.10, 4.5], paperbark: [0.15, 4.2], casuarina: [0.12, 4], beautyleaf: [0.20, 5.5], pandanus: [0.08, 3], mangrove: [0.16, 4.2], greymangrove: [0.13, 4.2], fig: [0.24, 6.5], strangler: [0.26, 7], palm: [0.07, 4.5], bush: [0.05, 4.5] };
/** after trees are placed: darken the forest floor under canopies; build the grass mask */
function gfxBakeTerrain() {
  const N1 = GRID + 1, g = R.terrain.geometry, col = g.attributes.color.array, base = GFX.baseCol, shade = new Float32Array(N1 * N1).fill(1);
  for (const n of NODES) {
    if (!SHADY[n.t]) continue;
    const [k, wide] = SHADY[n.t], r = wide * n.s, i0 = Math.floor((n.x - r + HALF) / CELL), i1 = Math.ceil((n.x + r + HALF) / CELL), j0 = Math.floor((n.z - r + HALF) / CELL), j1 = Math.ceil((n.z + r + HALF) / CELL);
    for (let j = Math.max(0, j0); j <= Math.min(GRID, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GRID, i1); i++) {
      const d = Math.hypot(-HALF + i * CELL - n.x, -HALF + j * CELL - n.z); if (d < r) shade[j * N1 + i] *= 1 - k * sstep(r, r * 0.25, d);
    }
  }
  const mask = new Uint8Array(N1 * N1 * 4), tt2 = SAND;
  for (let j = 0; j <= GRID; j++) for (let i = 0; i <= GRID; i++) {
    const v = j * N1 + i, x = -HALF + i * CELL, z = -HALF + j * CELL, h = HGT[v], s = Math.max(0.55, shade[v]);
    let r = base[v * 3] * s, gg = base[v * 3 + 1] * s, b = base[v * 3 + 2] * s * 0.97;
    col[v * 3] = r; col[v * 3 + 1] = gg; col[v * 3 + 2] = b;
    g.attributes.aT.array[v * 4 + 3] = sstep(0.98, 0.78, shade[v]) * (1 - tt2[v]);   // how much bare forest floor shows
    // grass density + colour
    const sl = Math.hypot(H2(i - 1, j) - H2(i + 1, j), H2(i, j - 1) - H2(i, j + 1)) / (2 * CELL);
    const patch = fbm(x * 0.03 + 11, z * 0.03 + 5, 2);
    let dens = sstep(1.9, 2.7, h) * sstep(0.75, 0.45, sl) * clamp(0.35 + patch * 1.1, 0, 1);
    dens *= sstep(0, 1.6, CRK[v]) * (1 - ROCK[v]) * (1 - LUSH[v] * 0.6) * (1 - sstep(0.15, 0.7, SAND[v])) * (1 - WOOD[v] * 0.5) * (shade[v] < 0.8 ? 0.55 : 1);
    mask[v * 4] = clamp(base[v * 3] * s * 255, 0, 255);
    mask[v * 4 + 1] = clamp(base[v * 3 + 1] * 1.04 * s * 255, 0, 255);
    mask[v * 4 + 2] = clamp(base[v * 3 + 2] * 0.8 * s * 255, 0, 255);
    mask[v * 4 + 3] = dens * 255;
  }
  const SK = R.terrain.userData.skirt, aT = g.attributes.aT.array, nG = N1 * N1;
  for (let k = 0; k < SK.length; k++) { const v = SK[k], s = nG + k; for (let m = 0; m < 3; m++) col[s * 3 + m] = col[v * 3 + m]; for (let m = 0; m < 4; m++) aT[s * 4 + m] = aT[v * 4 + m]; }
  g.attributes.color.needsUpdate = true; g.attributes.aT.needsUpdate = true;
  const murk = murkyWater(), bio = new Uint8Array(N1 * N1 * 4); for (let j = 0; j <= GRID; j++) for (let i = 0; i <= GRID; i++) { const v = j * N1 + i; bio[v * 4 + 2] = murk[v] * 255; bio[v * 4 + 3] = clamp(1 - CRK[v] / 14, 0, 1) * 255; }   // a: the clear creek
  const bt = new THREE.DataTexture(bio, N1, N1, THREE.RGBAFormat); bt.magFilter = bt.minFilter = THREE.LinearFilter; bt.needsUpdate = true; GU.uBiome.value = bt;
  const mt = new THREE.DataTexture(mask, N1, N1, THREE.RGBAFormat); mt.magFilter = mt.minFilter = THREE.LinearFilter; mt.needsUpdate = true; GFX.grassMask = mt;
  const NG = WORLD / 2; GFX.noGrass = new Uint8Array(NG * NG); GFX.noGrassTex = new THREE.DataTexture(GFX.noGrass, NG, NG, THREE.RedFormat, THREE.UnsignedByteType);
  GFX.noGrassTex.magFilter = GFX.noGrassTex.minFilter = THREE.LinearFilter; GFX.NG = NG;
  gfxStampGrass();
}
/** how brown the water is, 0 to 1: by the mud under it, spread out softly to the sea at the river mouth */
function murkyWater() {
  const N1 = GRID + 1, a = MUD.slice(), b = new Float32Array(a.length), r = 5;
  for (const [src, dst, step] of [[a, b, 1], [b, a, N1], [a, b, 1], [b, a, N1]]) for (let j = 0; j < N1; j++) {   // a blur, along and then down
    let sum = 0; const o = step === 1 ? j * N1 : j; for (let k = -r; k <= r; k++) sum += src[o + clamp(k, 0, GRID) * step];
    for (let i = 0; i < N1; i++) { dst[o + i * step] = sum / (2 * r + 1); sum += src[o + clamp(i + r + 1, 0, GRID) * step] - src[o + clamp(i - r, 0, GRID) * step]; }
  }
  return a;
}
function H2(i, j) { return HGT[clamp(j, 0, GRID) * (GRID + 1) + clamp(i, 0, GRID)]; }
/** keep grass out of buildings, floors and fires */
function gfxStampGrass() {
  if (!GFX.noGrass) return;
  const NG = GFX.NG, a = GFX.noGrass, cs = WORLD / NG; a.fill(255);
  const stamp = (x, z, r, v) => {
    const i0 = Math.floor((x - r + HALF) / cs), i1 = Math.ceil((x + r + HALF) / cs), j0 = Math.floor((z - r + HALF) / cs), j1 = Math.ceil((z + r + HALF) / cs);
    for (let j = Math.max(0, j0); j <= Math.min(NG - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NG - 1, i1); i++) {
      const d = Math.hypot(-HALF + (i + 0.5) * cs - x, -HALF + (j + 0.5) * cs - z); if (d < r) a[j * NG + i] = Math.min(a[j * NG + i], v !== undefined ? v : d < r - cs ? 0 : 110);
    }
  };
  for (const s of G.structures) stamp(s.x, s.z, s.k === 'floor' || s.k === 'wall' || s.k === 'door' || s.k === 'roof' ? 2.4 : s.k === 'shelter' ? 2.8 : s.k === 'garden' ? 2.2 : 1.7);
  for (const a of [END_AT.hall, END_AT.green]) for (let i = -6; i <= 6; i += 1.5) for (let j = -7.5; j <= 7.5; j += 1.5) stamp(a.x + i, a.z + j, 2.2, 0);   // (the hall and the bowling green)
  for (let i = -5; i <= 7; i += 1.5) for (let j = -3.9; j <= 3.9; j += 1.3) stamp(MUSEUM_ROOM.x + i, MUSEUM_ROOM.z + j, 2.2, 0);   // (the museum's big room)
  for (const id in PLACES) { const p = PLACES[id]; for (let a = -p.d / 2; a <= p.d / 2 + 2; a += 1.5) for (let b = -p.w / 2; b <= p.w / 2; b += 1.5) stamp(p.x + a * p.face, p.z + b, 2.2, 0); }
  // keep small pickups (sticks, stones, flint, mushrooms, herbs) easy to spot
  for (const n of NODES) if (NT[n.t].cls === 'pick' && n.t !== 'reed' && !n.absent) stamp(n.x, n.z, 1.6, 35);
  GFX.noGrassTex.needsUpdate = true; GFX.noGrassDirty = false;
}

export { GROUND, NATURAL_GLSL, SQUARES, updateGround, terrainMaterial, buildTerrain, gfxBakeTerrain, H2, gfxStampGrass };
