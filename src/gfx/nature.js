// The natural look (added after the migration; REALISM-PLAN.md, steps 2 to 6): real tree shapes,
// leaves, bark, rocks and ground textures, the tools and the hand, the buildings and the landmarks.
//
// The models come from Blender (tools/nature/models.py to models5.py, hand.py). The textures come from
// ambientCG, CC0 (tools/nature/textures.mjs), or are drawn by a script (textures2.mjs, textures3.mjs). Both are embedded in the game file. They load behind the loading
// bar; if they can't, the game keeps the simple shapes.
//
// The original shapes in NODE_MESH stay as the hidden master copies that gathering, saves and the
// island fingerprint use. setLook() in cull.js only changes what is drawn in their place.
import * as THREE from 'three';
import { WORLD, HALF } from '../core/constants.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { gfxInject, litMat, litPatch, MAT_GLOW, windGLSL, windOn, WIND_UNI } from './core.js';
import { NODE_WIND } from './grass.js';
import { GROUND } from './terrain.js';
import { R } from '../state.js';
import { NODE_MESH } from '../world/nodes.js';
import { refreshViewModel } from '../player/viewmodel.js';
import { setLook, setShape } from './cull.js';
import glbUrl from '../../assets/nature/game/nature.glb?url';
import foliageUrl from '../../assets/nature/game/foliage.webp?url';
import barkUrl from '../../assets/nature/game/bark.webp?url';
import grassUrl from '../../assets/nature/game/grass.webp?url';
import floorUrl from '../../assets/nature/game/floor.webp?url';
import woodUrl from '../../assets/nature/game/wood.webp?url';
import glb2Url from '../../assets/nature/game/nature2.glb?url';
import foliage2Url from '../../assets/nature/game/foliage2.webp?url';
import bark2Url from '../../assets/nature/game/bark2.webp?url';
import glb3Url from '../../assets/nature/game/nature3.glb?url';
import glb4Url from '../../assets/nature/game/nature4.glb?url';
import glb5Url from '../../assets/nature/game/nature5.glb?url';
import buildUrl from '../../assets/nature/game/build.webp?url';
import handGlbUrl from '../../assets/nature/game/hand.glb?url';
import handUrl from '../../assets/nature/game/hand.webp?url';
import handNUrl from '../../assets/nature/game/handN.webp?url';
import detailUrl from '../../assets/nature/game/detail.webp?url';

const NAT = { geo: {}, tex: {}, ready: false, farTint: { pine: [0.78, 0.78, 0.79], oak: [0.64, 0.64, 0.66], snowpine: [1.0, 0.97, 0.93] } };
let loading = null;

const picture = url => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
function texture(img, repeat) {
  const t = new THREE.Texture(img); t.flipY = false; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/** foliage.webp has the colours on top and the leaves' shape, in grey, below: put them together */
function cutOut(img) {
  const w = img.width, h = img.height / 2, c = document.createElement('canvas'); c.width = w; c.height = h * 2;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const col = x.getImageData(0, 0, w, h).data, shape = x.getImageData(0, h, w, h).data, d = new Uint8Array(w * h * 4);
  for (let i = 0; i < d.length; i += 4) { d[i] = col[i]; d[i + 1] = col[i + 1]; d[i + 2] = col[i + 2]; d[i + 3] = shape[i]; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** detail.webp is four grey pictures, one above the other (sand, snow, rock, ice): one for each channel */
function fourInOne(img) {
  const w = img.width, h = img.height / 4, c = document.createElement('canvas'); c.width = w; c.height = h * 4;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = new Uint8Array(w * h * 4);
  for (let k = 0; k < 4; k++) { const p = x.getImageData(0, h * k, w, h).data; for (let i = 0; i < w * h; i++) d[i * 4 + k] = p[i * 4]; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/** start loading (src/models/gltf-load.js); resolves to whether it worked */
function loadNature() {
  if (loading) return loading;
  loading = Promise.all([new GLTFLoader().loadAsync(glbUrl), picture(foliageUrl), picture(barkUrl), picture(grassUrl), picture(floorUrl), picture(woodUrl), new GLTFLoader().loadAsync(glb2Url), picture(foliage2Url), picture(bark2Url), picture(detailUrl), new GLTFLoader().loadAsync(glb3Url), new GLTFLoader().loadAsync(glb4Url), picture(buildUrl), new GLTFLoader().loadAsync(handGlbUrl), picture(handUrl), picture(handNUrl), new GLTFLoader().loadAsync(glb5Url)]).then(([gltf, fo, ba, gr, fl, wo, gltf2, fo2, ba2, de, gltf3, gltf4, bu, gltf5, ha, hn, gltf6]) => {
    for (const g of [gltf, gltf2, gltf3, gltf4, gltf5, gltf6]) g.scene.traverse(o => { if (o.isMesh) NAT.geo[o.name] = o.geometry; });
    for (const t of ['pine', 'oak', 'bush', 'snowpine', 'palm']) outsideIn(NAT.geo[t]);
    NAT.tex = { foliage: cutOut(fo), bark: texture(ba, true), grass: texture(gr, true), floor: texture(fl, true), wood: texture(wo, true), foliage2: cutOut(fo2), bark2: texture(ba2, true), detail: fourInOne(de), build: texture(bu, true), hand: texture(ha), handN: texture(hn) };
    NAT.tex.build.anisotropy = 8; for (const k in NAT.geo) NAT.geo[k].userData.shared = true;   // one copy for every wall there is, so never thrown away (src/build/structures.js)
    return (NAT.ready = true);
  }).catch(e => { console.warn('The natural look did not load; using the simple shapes.', e); return false; });
  return loading;
}

/* ---------- leaves and bark in one material: texture coordinates with u of 2 or more are bark ---------- */
// leaves are cut out of flat cards. Far away a cut-out thins to nothing, so its shape is strengthened
// there; the edge is then spread over one pixel for the anti-aliasing (alphaToCoverage).
const SHAPE_GLSL = `
  bool gBark = vUv.x > 1.5;
  vec4 gTx = texture2D(map, vUv); vec2 gBx = dFdx(vUv), gBy = dFdy(vUv);
  vec2 gDx = gBx * 1024.0, gDy = gBy * 1024.0;
  float gLod = max(0.0, 0.5 * log2(max(dot(gDx, gDx), dot(gDy, gDy))));
  float gA = gTx.a * (1.0 + gLod * 0.28);
  gA = gBark ? 1.0 : clamp((gA - 0.5) / max(fwidth(gA), 0.001) + 0.5, 0.0, 1.0);
  if (gA < 0.05) discard;`;
const COLOUR_GLSL = `
  diffuseColor = vec4(diffuse * (gBark ? texture2DGradEXT(uBark, vUv, gBx, gBy).rgb : gTx.rgb), gA);`;
/** put a tree's outermost pieces first and its trunk last: from outside, the front is then mostly
 *  drawn before what it hides, and the graphics card can skip the hidden part */
function outsideIn(geo) {
  const p = geo.attributes.position, ix = geo.index.array, n = ix.length / 3, far = new Float32Array(n), order = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < n; i++) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += p.getX(ix[i * 3 + k]); z += p.getZ(ix[i * 3 + k]); } far[i] = Math.hypot(x, z); }
  order.sort((a, b) => far[b] - far[a]);
  const out = new Uint16Array(ix.length); order.forEach((t, i) => { for (let k = 0; k < 3; k++) out[i * 3 + k] = ix[t * 3 + k]; });
  geo.setIndex(new THREE.BufferAttribute(out, 1)); return geo;
}
/** near: for trees close by. A tree is many layers of branches. While a shader is cutting out leaves,
 *  the graphics card can't skip the layers that are hidden, and lighting them all was most of a tree's
 *  cost. So near trees are drawn twice: first only their shape, unseen and cheaply (userData.pre, drawn
 *  by src/gfx/cull.js), then their colours, only where the depth is exactly the same. `invariant` makes
 *  sure that both come out at the same depth. */
function leafMat(wind, gain, leaves = NAT.tex.foliage, bark = NAT.tex.bark, near = false) {
  const o = { vc: true, wind, foliage: true, rim: false, ao: false, side: THREE.DoubleSide, color: new THREE.Color(gain, gain, gain) };
  const m = litMat(o); m.map = leaves; if (near) { m.depthWrite = false; m.depthFunc = THREE.EqualDepth; } else m.alphaToCoverage = true;
  m.customProgramCacheKey = () => 'leaf|' + (near ? 'near|' : '') + (wind ? 'w' : '');
  m.onBeforeCompile = sh => {
    litPatch(sh, o); sh.uniforms.uBark = { value: bark };
    sh.fragmentShader = 'uniform sampler2D uBark;\n' + sh.fragmentShader.replace('#include <map_fragment>', (near ? SHAPE_GLSL.replace(/float gLod[^]*$/, 'float gA = 1.0;') : SHAPE_GLSL) + COLOUR_GLSL)
      // lit by the roundness of the whole tree, the same from both sides of a card
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;');
  };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaves, alphaTest: 0.4, side: THREE.DoubleSide });
  d.customProgramCacheKey = () => 'leafdepth|' + (wind ? 'w' : '');
  d.onBeforeCompile = sh => {
    gfxInject(sh);
    if (wind) windOn(sh, wind), sh.vertexShader = WIND_UNI + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + windGLSL());
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a = vUv.x > 1.5 ? 1.0 : texture2D(map, vUv).a;');
  };
  m.userData.depth = d;
  if (near) {
    sameDepth(m);
    const p = m.userData.pre = new THREE.MeshBasicMaterial({ map: leaves, side: THREE.DoubleSide, colorWrite: false, fog: false }); p.alphaToCoverage = true;
    p.customProgramCacheKey = () => 'leafshape';
    p.onBeforeCompile = sh => { gfxInject(sh); windOn(sh, wind); sh.vertexShader = WIND_UNI + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + windGLSL()); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', SHAPE_GLSL + ' diffuseColor = vec4(gA);'); };
    sameDepth(p);
  }
  return m;
}
function sameDepth(m) { const was = m.onBeforeCompile; m.onBeforeCompile = sh => { was(sh); sh.vertexShader = 'invariant gl_Position;\n' + sh.vertexShader; }; }

/** bark or a cactus's skin all over, with no leaves */
function barkMat(map, wind) { const m = litMat({ vc: true, wind, spec: 0x0a0a08, shininess: 8 }); m.map = map; return m; }

/* ---------- rock: one shape, coloured by where it stands ---------- */
// Grey with moss in the forest, sandy in the desert, capped with snow in the north. The surface is
// laid on from three sides by the place in the world, so it has no seams and any size looks right.
/** fine: how small its pattern is; own: keep the model's own colours (iron ore, flint) */
function rockMat(fine, own) {
  const o = { vc: true, spec: own === 'flint' ? 0x1c1e22 : 0x0c0c0c, shininess: own === 'flint' ? 30 : 10 }, m = litMat(o);
  m.customProgramCacheKey = () => 'rock|' + fine + '|' + (own || '');
  m.onBeforeCompile = sh => {
    litPatch(sh, o); Object.assign(sh.uniforms, { uTxDetail: GROUND.uTxDetail });
    sh.vertexShader = 'varying vec3 vRN;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
  { vec3 rn = normal;
  #ifdef USE_INSTANCING
    rn = mat3(instanceMatrix) * rn;
  #endif
    vRN = mat3(modelMatrix) * rn; }`);
    sh.fragmentShader = 'varying vec3 vRN; uniform sampler2D uTxDetail;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 rn = normalize(vRN), rw = rn * rn; rw *= rw; rw /= rw.x + rw.y + rw.z; vec3 rp = vGW * vec3(1.0, -1.0, 1.0) * ${fine.toFixed(3)};
    float rd = texture2D(uTxDetail, rp.zy).b * rw.x + texture2D(uTxDetail, rp.xz).b * rw.y + texture2D(uTxDetail, rp.xy).b * rw.z;
    vec4 bio = texture2D(uBiome, (vGW.xz + ${HALF.toFixed(1)}) / ${WORLD.toFixed(1)}); float rnz = texture2D(uNoise, vGW.xz * 0.31 + vGW.y * 0.13).r;
    float shade = 0.22 + 1.56 * rd;
    ${own ? 'diffuseColor.rgb *= shade * ' + (own === 'flint' ? '1.0' : '0.82') + ';' : `
    vec3 stone = mix(mix(vec3(0.50, 0.49, 0.455), vec3(0.70, 0.53, 0.39), bio.g), vec3(0.47, 0.48, 0.505), bio.r);
    diffuseColor.rgb *= stone * shade;
    float moss = smoothstep(0.25, 0.75, rn.y + (rnz - 0.55) * 1.5) * (1.0 - bio.g) * (1.0 - bio.r) * ${fine > 0.8 ? '0.0' : '0.5'};
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.30, 0.11) * (0.55 + 0.9 * rd), moss);`}
    float cap = smoothstep(0.42, 0.62, rn.y + (rd - 0.5) * 0.7 + (rnz - 0.5) * 0.35) * smoothstep(0.35, 0.7, bio.r);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.935, 0.98), cap); }`);
  };
  return m;
}

/** a far-away tree: two crossed pictures of it. w, h: what the picture covers, as in models.py */
function farTree(u0, u1, w, h) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (const a of [0.3, 0.3 + Math.PI / 2]) {
    const c = Math.cos(a), s = Math.sin(a), b = pos.length / 3;
    for (const [y, k] of [[0, 0.6], [0.27, 0.6], [0.36, 1], [1, 1]]) for (const x of [-1, 1]) {   // k: the trunk is in the shade
       pos.push(x * w / 2 * c, y * h, x * w / 2 * s); nor.push(x * c * 0.6, 0.75, x * s * 0.6); uv.push(x < 0 ? u0 : u1, 1 - y * 0.5); col.push(k, k, k);
    }
    for (let r = 0; r < 6; r += 2) idx.push(b + r, b + r + 1, b + r + 3, b + r, b + r + 3, b + r + 2);
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  return g;
}
/** berries in threes, where the original's were, so the bush is as easy to spot */
function berries() {
  const at = [[0.1, 0.95, 0.35], [0.62, 0.7, 0.45], [-0.45, 0.8, 0.3], [0.5, 0.75, -0.35], [-0.2, 1.0, -0.2], [-0.62, 0.55, -0.1], [0.3, 0.5, 0.68], [0.85, 0.5, 0.05]];
  const s = new THREE.SphereGeometry(0.052, 8, 6), n = s.attributes.position.count, pos = [], nor = [], col = [], idx = []; let b = 0;
  at.forEach((p, i) => { for (let k = 0; k < 4; k++) {
    const a = k * 2.1 + i, l = Math.hypot(p[0], p[2]), ox = p[0] / l * 0.10 + Math.cos(a) * 0.055, oy = Math.sin(a * 1.7) * 0.05 + 0.03, oz = p[2] / l * 0.10 + Math.sin(a) * 0.055, sh = 0.85 + 0.15 * Math.sin(a * 3);
    for (let v = 0; v < n; v++) { pos.push(s.attributes.position.getX(v) + p[0] + ox, s.attributes.position.getY(v) + p[1] + oy, s.attributes.position.getZ(v) + p[2] + oz); nor.push(s.attributes.normal.getX(v), s.attributes.normal.getY(v), s.attributes.normal.getZ(v)); col.push(0.80 * sh, 0.10 * sh, 0.12 * sh); }
    for (let v = 0; v < s.index.count; v++) idx.push(s.index.getX(v) + b); b += n;
  } });
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

/** the tufts of the Low level: thin blades in place of three small cones */
function tuft() {
  const pos = [], nor = [], col = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, r = 0.02 + 0.012 * i, h = 0.24 + 0.26 * Math.abs(Math.sin(i * 1.7)), x = Math.cos(a) * r, z = Math.sin(a) * r, w = 0.014, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, b = 0.10 + 0.10 * Math.abs(Math.cos(i * 2.3));
    for (const [px, py, pz, k] of [[x - sx, 0, z - sz, 0.5], [x + sx, 0, z + sz, 0.5], [x + Math.cos(a) * b, h, z + Math.sin(a) * b, 1]]) { pos.push(px, py, pz); nor.push(Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2); col.push(0.37 * k, 0.48 * k, 0.17 * k); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g;
}

/* ---------- the hand and the tools ---------- */
// What each tool is made of: the parts in nature.glb and nature3.glb. A part's last letter says which
// material it gets: W wood, M metal, P plain (its own colours).
const ROD_PARTS = ['rodCaneW', 'rodGripP', 'rodReelM', 'rodLineP'];
const TOOL_PARTS = {
  axe: iron => ['axeHandleW', iron ? 'axeIronM' : 'axeStoneP', 'axeBindingP'], pick: iron => ['pickHandleW', iron ? 'pickIronM' : 'pickStoneP', 'pickCordP'],
  sword: () => ['swordBladeM', 'swordGuardM', 'swordGripP'], spear: (iron, tool) => ['spearShaftW', 'spearCordP', tool.glow ? 'spearCrystalP' : iron ? 'spearIronM' : 'spearStoneP'],
  torch: (iron, tool) => tool.crystal ? ['lanternGripW', 'lanternFrameM', 'lanternCrystalP'] : ['torchStickW', 'torchHeadP'],
  rod: () => ROD_PARTS, bow: () => ['bowLimbsW', 'bowGripP', 'bowStringP'], hands: () => []
};
// the axe and the pickaxe are turned in the hand, so you see the side of the head and not just its end
const TOOL_TURN = { axe: 0.85, pick: 0.7, sword: 0.6 };
// where the wrist is, and which way the forearm points in each hand model (tools/nature/hand.py prints these).
// src/player/viewmodel.js turns the sleeve about the wrist, towards the elbow
const WRIST = new THREE.Vector3(0.040, -0.048, 0.066), ARM = { grip: new THREE.Vector3(-0.06, 0.621, -0.781), open: new THREE.Vector3(0.06, 0.691, -0.721) };
// long tools lie across the palm, so the arm is more in line with them
const HAND_TILT = { spear: 0.3, rod: 0.22 };
/** the rod bends: how far its tip is pulled sideways, forwards and down (src/player/fishing.js) */
const ROD_BEND = { value: new THREE.Vector3() }, ROD_LEN = 1.7;
function bending(m, name) {
  const was = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'rod|' + name;
  m.onBeforeCompile = sh => {
    was.call(m, sh); sh.uniforms.uRodBend = ROD_BEND;
    sh.vertexShader = 'uniform vec3 uRodBend;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  { float bk = clamp((position.y - 0.15) / ' + (ROD_LEN - 0.15).toFixed(2) + ', 0.0, 1.0); transformed += uRodBend * bk * bk; }');
  };
  return m;
}
function toolMats() {
  const make = bend => {
    const P = litMat({ vc: true, spec: 0x111111, shininess: 12 }), W = litMat({ vc: true, spec: 0x0c0a08, shininess: 10 }), M = litMat({ vc: true, spec: 0xb8c0cc, shininess: 42 });
    W.map = NAT.tex.wood; W.customProgramCacheKey = () => 'lit|wood';
    return bend ? { P: bending(P, 'P'), W: bending(W, 'W'), M: bending(M, 'M') } : { P, W, M };
  };
  // skin and cloth: their fine shape comes from a picture of which way each bit faces
  const H = litMat({ spec: 0x1d1714, shininess: 16 }); H.map = NAT.tex.hand; H.normalMap = NAT.tex.handN; H.normalMapType = THREE.ObjectSpaceNormalMap; H.customProgramCacheKey = () => 'lit|hand';
  NAT.tex.hand.anisotropy = NAT.tex.handN.anisotropy = 4;
  return { still: make(false), rod: make(true), glow: {}, hand: H };
}
/** crystal that shines by itself: spear tips and the lantern */
function glowMat(hex, k) { const T = NAT.toolMats; return T.glow[hex] || (T.glow[hex] = new THREE.MeshLambertMaterial({ vertexColors: true, color: hex, emissive: hex, emissiveIntensity: k })); }
/** the parts for a tool held in the hand, or null for a kind there is no model of.
 *  kind: its class ('hands', 'axe'...); iron: an iron head, not stone; tool: its entry in ITEMS */
function handModel(kind, iron, tool = {}) {
  const list = TOOL_PARTS[kind]; if (!list) return null;
  const g = new THREE.Group(), T = NAT.toolMats || (NAT.toolMats = toolMats()), mats = kind === 'rod' ? T.rod : T.still;
  const add = (name, mat, to = g) => { const m = new THREE.Mesh(NAT.geo[name], mat); m.castShadow = m.receiveShadow = false; if (kind === 'rod') m.frustumCulled = false; to.add(m); return m; };
  const tilt = HAND_TILT[kind] || 0, hand = add(kind === 'hands' ? 'handOpen' : 'handGrip', T.hand); hand.rotation.x = tilt;
  const sleeve = add('handSleeve', T.hand); sleeve.position.copy(WRIST).applyEuler(hand.rotation); sleeve.frustumCulled = false; g.userData.sleeve = sleeve; g.userData.arm = ARM[kind === 'hands' ? 'open' : 'grip'].clone().applyEuler(hand.rotation);
  for (const name of list(iron, tool)) {
    const glows = name === 'spearCrystalP' ? tool.glow : name === 'lanternCrystalP' ? 0x8fefff : 0;
    const m = add(NAT.geo[name] ? name : name.slice(0, -1), glows ? glowMat(glows, name === 'lanternCrystalP' ? 0.75 : 0.4) : mats[name.slice(-1)]);   // (the axe's parts have no letter in nature.glb)
    if (TOOL_TURN[kind]) m.rotation.y = TOOL_TURN[kind];
  }
  if (kind === 'bow') { const a = new THREE.Group(); add('arrowP', T.still.P, a); add('arrowTipP', T.still.P, a); g.add(a); g.userData.arrow = a; }
  if (kind === 'rod') { g.userData.tip = new THREE.Vector3(0, ROD_LEN, -0.03); g.userData.bend = ROD_BEND.value; }
  return g;
}

/* ---------- buildings (step 5) ---------- */
// What each building is made of, if it is more than the one part with its own name (nature4.glb,
// tools/nature/models4.py). Stone: the rock material; Glow: embers, which shine.
const BUILD_PARTS = { campfire: ['campfire', 'campfireStone', 'campfireLogs', 'campfireGlow'], furnace: ['furnaceStone', 'furnaceGlow'], garden: ['garden', 'gardenBerries'], flag: ['flag', 'flagCloth'] };
const FIRE_TONGUES = [[0.13, 0.05, 0.62], [-0.12, 0.09, 0.55], [0.02, -0.14, 0.58]];   // beside the tall flame in the middle: x, z, size
function buildMats() {
  const B = litMat({ vc: true, snow: true, spec: 0x0b0a08, shininess: 9 }); B.map = NAT.tex.build;
  return { B, Stone: rockMat(1.9), Glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
}
/** put this building's parts into g, and note the moving ones (src/models/structures.js). Returns whether there are any */
function buildingLook(id, g, drawOnly) {
  const names = BUILD_PARTS[id] || [id]; if (!NAT.geo[names[0]]) return false;
  const M = NAT.buildMats || (NAT.buildMats = buildMats()), u = g.userData;
  for (const n of names) {
    const glow = n.endsWith('Glow'), m = new THREE.Mesh(NAT.geo[n], n.endsWith('Stone') ? M.Stone : glow ? M.Glow : M.B);
    m.castShadow = !glow && n !== 'floor' && n !== 'gardenBerries'; m.receiveShadow = !glow; if (drawOnly) m.userData.drawOnly = true;
    if (n === 'campfireLogs') u.logs = m; if (n === 'campfireGlow') u.embers = m; if (n === 'gardenBerries') u.berries = m;
    if (n === 'flagCloth') { m.position.set(0.04, 2.95, 0); u.cloth = m; }
    g.add(m);
  }
  if (id === 'campfire' && u.flame) for (const [x, z, s] of FIRE_TONGUES) { const t = u.flame.children[0].clone(); t.scale.set(s, s * 0.8, 1); t.position.set(x, 0, z); if (drawOnly) t.userData.drawOnly = true; u.flame.add(t); }
  return true;
}
/** the few that were built before the models had loaded (Uncle Ray's camp and cabin): the original stays, hidden, for
 *  the island fingerprint */
function dressEarly() { for (const [id, g] of R.earlyBuilds || []) if (buildingLook(id, g, true)) { g.userData.main.visible = false; if (g.userData.embers) g.userData.embers.visible = g.userData.flame.visible; } R.earlyBuilds = null; }

/* ---------- landmarks and story props (step 6) ---------- */
// Their models (nature5.glb, tools/nature/models5.py) are drawn instead of the originals, which keep their
// place, shape and turning parts. The end of a part's name says what it is made of.
const LOOK_PARTS = ['', 'In', 'Stone', 'Glow', 'Shine', 'Own'];
const UNDRAWN = new THREE.MeshBasicMaterial(); UNDRAWN.visible = false;
const PROP_MATS = { '': () => NAT.buildMats.B, Stone: () => NAT.propStone || (NAT.propStone = rockMat(0.42)), Glow: () => NAT.buildMats.Glow, In: () => NAT.propIn || (NAT.propIn = indoors()), Shine: () => MAT_GLOW };
/** the buildings' material, but no snow settles on it: for rooms */
function indoors() { const m = litMat({ vc: true, spec: 0x0b0a08, shininess: 9 }); m.map = NAT.tex.build; m.customProgramCacheKey = () => 'lit|wood'; return m; }
/** a heap of rocks in one mesh. list: as rocks() in src/story/props.js has it */
function heapOf(list) {
  const geos = list.map((r, i) => {
    const k = r[2], h = k * (r[3] || 0.8), flat = r[3] < 0.6;   // (the flat ones lie across two others, as a roof)
    return NAT.geo['crag' + i % 4 + 'Stone'].clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(r[0], (r[4] || 0) + h * 0.45, r[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(flat ? 0.1 : Math.sin(i * 1.3) * 0.25, i * 2.1, flat ? -0.08 : Math.sin(i * 0.7) * 0.25)), new THREE.Vector3(k * 1.1, h * (flat ? 1.5 : 1.12), k * 1.1)));
  });
  const out = new THREE.BufferGeometry(), index = []; let n = 0;
  for (const g of geos) { for (const v of g.index.array) index.push(v + n); n += g.attributes.position.count; }
  for (const a of ['position', 'normal', 'color', 'uv']) { const s = geos[0].attributes[a].itemSize, d = new Float32Array(n * s); let o = 0; for (const g of geos) { const A = g.attributes[a], f = A.normalized ? 1 / (A.array.BYTES_PER_ELEMENT === 2 ? 65535 : 255) : 1; for (let i = 0; i < A.count; i++) for (let c = 0; c < s; c++) d[o++] = [A.getX, A.getY, A.getZ, A.getW][c].call(A, i) * f; } out.setAttribute(a, new THREE.BufferAttribute(d, s)); }
  out.setIndex(index); for (const g of geos) g.dispose(); return out;
}
/** draw a prop's natural model in place of mesh m (look() in src/story/props.js) */
function propLook(m, name, heap) {
  if (!NAT.buildMats) NAT.buildMats = buildMats();
  const own = m.material, add = (geo, mat, shadow) => { const q = new THREE.Mesh(geo, mat); q.castShadow = shadow && m.castShadow; q.receiveShadow = shadow; q.userData.drawOnly = true; q.renderOrder = m.renderOrder; m.add(q); return q; };
  let any = false;
  if (heap) { add(heapOf(heap), PROP_MATS.Stone(), true); any = true; }
  else if (name === 'stove') { any = true; }   // its fire is part of the cabin's model
  else for (const end of LOOK_PARTS) { const g = NAT.geo[name + end]; if (g) { add(g, end === 'Own' ? own : PROP_MATS[end](), end !== 'Glow' && end !== 'Shine'); any = true; } }
  if (any) m.material = UNDRAWN;
}

/** once, behind the loading bar (src/ui/loading.js): swap in what has loaded. Returns objects whose
 *  shaders should be ready before they are first seen: a falling tree, the tools */
function applyNature() {
  if (!NAT.ready) return [];
  const W = t => [NODE_WIND[t][0], NODE_WIND[t][1]], nearMat = (t, leaves, bark) => leafMat(W(t), 1, leaves, bark, true), tree = nearMat('pine'), oak = nearMat('oak'), bush = nearMat('bush'), fall = leafMat(null, 1);
  const FARC = NAT.farTint;   // a far tree gets no shade from its own branches, so it is darkened to match a near one
  const farMat = t => { const m = leafMat(null, 1); m.color.setRGB(...FARC[t]); return m; };
  setLook('pine', { near: NAT.geo.pine, far: farTree(0.5, 0.75, 4.6, 6.6), mat: tree, farMat: farMat('pine'), fall });
  setLook('oak', { near: NAT.geo.oak, far: farTree(0.75, 1, 5.0, 6.6), mat: oak, farMat: farMat('oak'), fall });
  setLook('bush', { near: NAT.geo.bush, mat: bush, over: berries(), overMat: litMat({ vc: true, spec: 0x555555, shininess: 30, wind: [NODE_WIND.bush[0], NODE_WIND.bush[1]] }) });
  // step 3: the snow, the desert and the small finds
  const T = NAT.tex, g = NAT.geo, plain = litMat({ vc: true, spec: 0x111111, shininess: 12 });
  const snowFar = leafMat(null, 1, T.foliage2); snowFar.color.setRGB(...FARC.snowpine);
  setLook('snowpine', { near: g.snowpine, far: farTree(0.5, 0.75, 4.6, 6.6), mat: nearMat('snowpine', T.foliage2), farMat: snowFar, fall: leafMat(null, 1, T.foliage2) });
  setLook('palm', { near: g.palm, far: g.palmFar, mat: nearMat('palm', T.foliage2, T.bark2), farMat: leafMat(W('palm'), 1, T.foliage2, T.bark2), over: g.coconuts, overMat: litMat({ vc: true, spec: 0x222222, shininess: 14, wind: W('palm') }) });
  const skin = barkMat(T.bark2), dead = barkMat(T.bark, W('deadtree'));
  setLook('cactus', { near: g.cactus, far: g.cactusFar, mat: skin, farMat: skin, over: g.cactusFruit, overMat: plain });
  setLook('deadtree', { near: g.deadtree, far: g.deadtreeFar, mat: dead, farMat: dead, fall: barkMat(T.bark) });
  setLook('reed', { near: g.reed, mat: leafMat(W('reed'), 1, T.foliage2, T.bark2) });
  const stone = rockMat(0.42), iron = rockMat(0.42, 'iron');
  GROUND.uTxDetail.value = T.detail;
  setLook('boulder', { near: g.boulder, far: g.boulderFar, mat: stone, farMat: stone });
  setLook('ironrock', { near: g.ironrock, far: g.ironrockFar, mat: iron, farMat: iron });
  setLook('stones', { near: g.stones, mat: rockMat(1.5) });
  setLook('flintp', { near: g.flintp, mat: rockMat(2.2, 'flint') });
  setLook('sticks', { near: g.sticks, mat: barkMat(T.bark) });
  setLook('mushroom', { near: g.mushroom, mat: plain });
  setLook('herb', { near: g.herb, mat: litMat({ vc: true, side: THREE.DoubleSide, rim: false, ao: false, wind: W('herb') }) });
  GROUND.uTxGrass.value = NAT.tex.grass; GROUND.uTxFloor.value = NAT.tex.floor; GROUND.uTxOn.value = 1;
  if (R.grass) setShape(R.grass, tuft(), litMat({ vc: true, side: THREE.DoubleSide, rim: false, ao: false, foliage: true }));
  R.handModel = handModel;   // src/models/tools.js asks for it
  for (const a of R.earlyLooks || []) propLook(...a); R.earlyLooks = null; R.propLook = propLook;   // src/story/props.js asks for it
  dressEarly(); R.buildingLook = buildingLook;   // src/models/structures.js asks for it
  if (R.vm) { R.vmId = null; refreshViewModel(); }
  const f = new THREE.Mesh(NAT.geo.pine, fall); f.customDepthMaterial = fall.userData.depth; f.castShadow = true;
  const h = new THREE.Group(); h.add(f);
  for (const [k, iron, tool] of [['axe', true], ['axe', false], ['spear', true, { glow: 0x55e0ff }], ['torch', true, { crystal: true }], ['rod', false], ['bow', false]]) h.add(handModel(k, iron, tool));
  buildingLook('furnace', h); buildingLook('wall', h);
  return [h];
}

export { NAT, loadNature, applyNature, handModel };
