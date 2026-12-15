// The natural look (added after the migration; REALISM-PLAN.md, step 2): real tree shapes, leaves,
// bark and ground textures, the axe and the hand.
//
// The models come from Blender (tools/nature/models.py) and the textures from ambientCG, CC0
// (tools/nature/textures.mjs). Both are embedded in the game file. They load behind the loading
// bar; if they can't, the game keeps the simple shapes.
//
// The original shapes in NODE_MESH stay as the hidden master copies that gathering, saves and the
// island fingerprint use. setLook() in cull.js only changes what is drawn in their place.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { gfxInject, litMat, litPatch, windGLSL, WIND_UNI } from './core.js';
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

const NAT = { geo: {}, tex: {}, ready: false, farTint: { pine: [0.78, 0.78, 0.79], oak: [0.64, 0.64, 0.66] } };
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
/** start loading (src/models/gltf-load.js); resolves to whether it worked */
function loadNature() {
  if (loading) return loading;
  loading = Promise.all([new GLTFLoader().loadAsync(glbUrl), picture(foliageUrl), picture(barkUrl), picture(grassUrl), picture(floorUrl), picture(woodUrl)]).then(([gltf, fo, ba, gr, fl, wo]) => {
    gltf.scene.traverse(o => { if (o.isMesh) NAT.geo[o.name] = o.geometry; });
    for (const t of ['pine', 'oak', 'bush']) outsideIn(NAT.geo[t]);
    NAT.tex = { foliage: cutOut(fo), bark: texture(ba, true), grass: texture(gr, true), floor: texture(fl, true), wood: texture(wo, true) };
    return (NAT.ready = true);
  }).catch(e => { console.warn('The natural look did not load; using the simple shapes.', e); return false; });
  return loading;
}

/* ---------- leaves and bark in one material: texture coordinates with u of 2 or more are bark ---------- */
// leaves are cut out of flat cards. Far away a cut-out thins to nothing, so its shape is strengthened
// there; the edge is then spread over one pixel for the anti-aliasing (alphaToCoverage).
const LEAF_GLSL = `
  bool gBark = vUv.x > 1.5;
  vec4 gTx = texture2D(map, vUv); vec3 gBk = texture2D(uBark, vUv).rgb;
  vec2 gDx = dFdx(vUv) * 1024.0, gDy = dFdy(vUv) * 1024.0;
  float gLod = max(0.0, 0.5 * log2(max(dot(gDx, gDx), dot(gDy, gDy))));
  float gA = gTx.a * (1.0 + gLod * 0.28);
  gA = gBark ? 1.0 : clamp((gA - 0.5) / max(fwidth(gA), 0.001) + 0.5, 0.0, 1.0);
  if (gA < 0.05) discard;
  diffuseColor = vec4(diffuse * (gBark ? gBk : gTx.rgb), gA);`;
/** put a tree's outermost pieces first and its trunk last: from outside, the front is then mostly
 *  drawn before what it hides, and the graphics card can skip the hidden part */
function outsideIn(geo) {
  const p = geo.attributes.position, ix = geo.index.array, n = ix.length / 3, far = new Float32Array(n), order = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < n; i++) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += p.getX(ix[i * 3 + k]); z += p.getZ(ix[i * 3 + k]); } far[i] = Math.hypot(x, z); }
  order.sort((a, b) => far[b] - far[a]);
  const out = new Uint16Array(ix.length); order.forEach((t, i) => { for (let k = 0; k < 3; k++) out[i * 3 + k] = ix[t * 3 + k]; });
  geo.setIndex(new THREE.BufferAttribute(out, 1)); return geo;
}
function leafMat(wind, gain) {
  const o = { vc: true, wind, foliage: true, rim: false, ao: false, side: THREE.DoubleSide, color: new THREE.Color(gain, gain, gain) };
  const m = litMat(o); m.map = NAT.tex.foliage; m.alphaToCoverage = true;
  m.customProgramCacheKey = () => 'leaf|' + (wind ? wind.join(',') : '');
  m.onBeforeCompile = sh => {
    litPatch(sh, o); sh.uniforms.uBark = { value: NAT.tex.bark };
    sh.fragmentShader = 'uniform sampler2D uBark;\n' + sh.fragmentShader.replace('#include <map_fragment>', LEAF_GLSL)
      // lit by the roundness of the whole tree, the same from both sides of a card
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;');
  };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: NAT.tex.foliage, alphaTest: 0.4, side: THREE.DoubleSide });
  d.customProgramCacheKey = () => 'leafdepth|' + (wind ? wind.join(',') : '');
  d.onBeforeCompile = sh => {
    gfxInject(sh);
    if (wind) sh.vertexShader = WIND_UNI + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + windGLSL(wind[0], wind[1]));
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a = vUv.x > 1.5 ? 1.0 : texture2D(map, vUv).a;');
  };
  m.userData.depth = d; return m;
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

/* ---------- the hand and the axe ---------- */
/** the parts for a tool held in the hand; kind: 'fist' (just the hand), 'axe' with an iron or stone head */
function handModel(kind, iron) {
  const g = new THREE.Group(), T = NAT.toolMats || (NAT.toolMats = (() => {
    const plain = litMat({ vc: true, spec: 0x111111, shininess: 12 }), wood = litMat({ vc: true, spec: 0x0c0a08, shininess: 10 }), metal = litMat({ vc: true, spec: 0xb8c0cc, shininess: 42 });
    wood.map = NAT.tex.wood; wood.customProgramCacheKey = () => 'lit|wood'; return { plain, wood, metal };
  })());
  const add = (name, mat) => { const m = new THREE.Mesh(NAT.geo[name], mat); m.castShadow = m.receiveShadow = false; g.add(m); return m; };
  add('hand', T.plain); add('sleeve', T.plain);
  // the axe is turned in the hand, so you see the side of its head and not just the back
  if (kind === 'axe') for (const m of [add('axeHandle', T.wood), add(iron ? 'axeIron' : 'axeStone', iron ? T.metal : T.plain), add('axeBinding', T.plain)]) m.rotation.y = 0.85;
  return g;
}

/** once, behind the loading bar (src/ui/loading.js): swap in what has loaded. Returns objects whose
 *  shaders should be ready before they are first seen: a falling tree, the tools */
function applyNature() {
  if (!NAT.ready) return [];
  const tree = leafMat([NODE_WIND.pine[0], NODE_WIND.pine[1]], 1), oak = leafMat([NODE_WIND.oak[0], NODE_WIND.oak[1]], 1), bush = leafMat([NODE_WIND.bush[0], NODE_WIND.bush[1]], 1), fall = leafMat(null, 1);
  const FARC = NAT.farTint;   // a far tree gets no shade from its own branches, so it is darkened to match a near one
  const farMat = t => { const m = leafMat(null, 1); m.color.setRGB(...FARC[t]); return m; };
  setLook('pine', { near: NAT.geo.pine, far: farTree(0.5, 0.75, 4.6, 6.6), mat: tree, farMat: farMat('pine'), fall });
  setLook('oak', { near: NAT.geo.oak, far: farTree(0.75, 1, 5.0, 6.6), mat: oak, farMat: farMat('oak'), fall });
  setLook('bush', { near: NAT.geo.bush, mat: bush, over: berries(), overMat: litMat({ vc: true, spec: 0x555555, shininess: 30, wind: [NODE_WIND.bush[0], NODE_WIND.bush[1]] }) });
  GROUND.uTxGrass.value = NAT.tex.grass; GROUND.uTxFloor.value = NAT.tex.floor; GROUND.uTxOn.value = 1;
  if (R.grass) setShape(R.grass, tuft(), litMat({ vc: true, side: THREE.DoubleSide, rim: false, ao: false, foliage: true }));
  R.handModel = handModel;   // src/models/tools.js asks for it
  if (R.vm) { R.vmId = null; refreshViewModel(); }
  const f = new THREE.Mesh(NAT.geo.pine, fall); f.customDepthMaterial = fall.userData.depth; f.castShadow = true;
  const h = new THREE.Group(); h.add(f, handModel('axe', true), handModel('axe', false)); return [h];
}

export { NAT, loadNature, applyNature, handModel };
