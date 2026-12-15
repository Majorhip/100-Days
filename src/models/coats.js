// The animals' coats (added after the migration; REALISM-PLAN.md, step 7).
//
// tools/animals/coat.mjs paints each animal and notes how long its fur is and which way it lies. Here the fur
// is grown: LAYERS see-through copies of the skin, one over the other, each a little further out along the hairs
// and each keeping fewer of them (hides/fur.webp says how tall the hair stands at every spot). They are one mesh
// on the same bones, drawn only for animals near you, and they cast no shadow. Nothing here is a new shader:
// which hairs a layer keeps is in the see-through part of its corners' colours.
import * as THREE from 'three';
import { litMat } from '../gfx/core.js';
import { R } from '../state.js';
import furUrl from '../../assets/animals/hides/fur.webp?url';
import skinUrl from '../../assets/animals/hides/skin.webp?url';
import clothUrl from '../../assets/animals/hides/cloth.webp?url';
import scalesUrl from '../../assets/animals/hides/scales.webp?url';

const HIDES = {};            // the pictures, once loaded
const LAYERS = 8;            // layers of fur
const NEAR = [9, 16, 26, 34]; // fur is drawn within this many metres, by graphics level (1 Low to 4 Ultra)
/** the animals' pictures: load them with the models */
function loadHides() {
  const one = (name, url) => new THREE.TextureLoader().loadAsync(url).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; HIDES[name] = t; });
  return Promise.all([one('fur', furUrl), one('skin', skinUrl), one('scales', scalesUrl), one('cloth', clothUrl)]).catch(() => { });
}
/** once per model, after loading: put its sizes right (packing scales them) and grow its fur. (The fur is kept on
 *  the geometry, not on the mesh: three.js copies a mesh's userData as text each time the mesh is copied) */
function readCoat(scene) {
  const parts = []; scene.traverse(o => { if (o.isMesh && o.material.userData.coat) parts.push(o); }); if (!parts.length) return;
  const box = new THREE.Box3(), size = new THREE.Vector3(); for (const o of parts[0].parent.children) if (o.isSkinnedMesh) box.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position)); box.getSize(size);
  for (const o of parts) {
    const c = o.material.userData.coat, g = o.geometry, k = Math.max(size.x, size.y, size.z) / c.span, uv = g.attributes.uv, out = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) { out[i * 2] = uv.getX(i) * c.uv; out[i * 2 + 1] = uv.getY(i) * c.uv; }
    g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
    if (g.attributes._fur) g.userData.fur = grow(g, c.fur * k, 0.004 * c.metre * k);
  }
}
/** the layers of fur over skin g. most: the longest hair; least: shorter than this is left bare (both in g's units) */
function grow(g, most, least) {
  const P = g.attributes.position, N = g.attributes.normal, F = g.attributes._fur, U = g.attributes.uv, J = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index, n = P.count;
  const hairy = i => F.getW(i) * most > least, tri = []; for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (hairy(a) || hairy(b) || hairy(c)) tri.push(a, b, c); }
  if (!tri.length) return null;
  const pos = new Float32Array(n * LAYERS * 3), nor = new Float32Array(n * LAYERS * 3), uv = new Float32Array(n * LAYERS * 2), si = new Uint16Array(n * LAYERS * 4), sw = new Float32Array(n * LAYERS * 4), ix = [];
  for (let l = 0; l < LAYERS; l++) {
    const t = (l + 1) / LAYERS, o = l * n;
    for (let i = 0; i < n; i++) {
      const j = o + i, w = F.getW(i) * most * t, q = most * t * t;
      pos[j * 3] = P.getX(i) + N.getX(i) * w + F.getX(i) * q; pos[j * 3 + 1] = P.getY(i) + N.getY(i) * w + F.getY(i) * q; pos[j * 3 + 2] = P.getZ(i) + N.getZ(i) * w + F.getZ(i) * q;
      nor[j * 3] = N.getX(i); nor[j * 3 + 1] = N.getY(i); nor[j * 3 + 2] = N.getZ(i); uv[j * 2] = U.getX(i); uv[j * 2 + 1] = U.getY(i);
      si[j * 4] = J.getX(i); si[j * 4 + 1] = J.getY(i); si[j * 4 + 2] = J.getZ(i); si[j * 4 + 3] = J.getW(i); sw[j * 4] = W.getX(i); sw[j * 4 + 1] = W.getY(i); sw[j * 4 + 2] = W.getZ(i); sw[j * 4 + 3] = W.getW(i);
    }
  }
  for (const odd of [1, 0]) for (let l = odd; l < LAYERS; l += 2) for (const i of tri) ix.push(l * n + i);   // (every second layer first, the outermost among them: Low draws only those)
  const s = new THREE.BufferGeometry();
  s.setAttribute('position', new THREE.BufferAttribute(pos, 3)); s.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); s.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); s.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); s.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  s.setIndex(n * LAYERS > 65535 ? new THREE.Uint32BufferAttribute(ix, 1) : new THREE.Uint16BufferAttribute(ix, 1)); s.userData.shared = true; return s;
}
/** geometry g wearing the colours of the kind'th animal that uses this model; made once */
function coloured(o, kind, fur) {
  const g = o.geometry, key = fur ? 'furs' : 'skins', made = g.userData[key] || (g.userData[key] = {}); if (made[kind]) return made[kind];
  const C = g.attributes[kind ? '_col' + kind : 'color'] || g.attributes.color, F = g.attributes._fur, n = C.count, src = fur || g, s = new THREE.BufferGeometry();
  for (const a of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) s.setAttribute(a, src.attributes[a]); s.setIndex(src.index);
  if (!fur) {   // the skin: darker where fur grows over it
    const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = F && g.userData.fur ? 1 - 0.30 * Math.min(1, F.getW(i) * 3) : 1; c[i * 3] = C.getX(i) * k; c[i * 3 + 1] = C.getY(i) * k; c[i * 3 + 2] = C.getZ(i) * k; } s.setAttribute('color', new THREE.BufferAttribute(c, 3));
  } else {
    const c = new Float32Array(n * LAYERS * 4);
    for (let l = 0; l < LAYERS; l++) { const t = (l + 1) / LAYERS, k = 0.66 + 0.46 * t, keep = 0.5 / (0.12 + 0.66 * t); for (let i = 0; i < n; i++) { const j = (l * n + i) * 4; c[j] = C.getX(i) * k; c[j + 1] = C.getY(i) * k; c[j + 2] = C.getZ(i) * k; c[j + 3] = keep; } }
    s.setAttribute('color', new THREE.BufferAttribute(c, 4));
  }
  s.userData.shared = true; return (made[kind] = s);
}
/** dress mesh o (a Coat or Hide of a fresh copy of a model) for kind number `kind`. src: the model's own mesh.
 *  mats gets its materials, for the flash when it is hit. Returns the fur, if it has any */
function dress(o, src, kind, mats) {
  const c = src.material.userData.coat, hair = HIDES[c.hair], bare = c.hair !== 'fur' && c.hair !== 'cloth', dry = /^Ray/.test(src.name), mat = more => { const m = litMat({ vc: true, spec: bare ? (dry ? 0x100c0a : c.hair === 'scales' ? 0x161512 : 0x262824) : 0x0a0a09, shininess: bare ? (dry ? 14 : 34) : 8 }); m.skinning = true; m.map = hair; m.color.setScalar(c.hair === 'cloth' ? 1.2 : 1.5); m.name = src.material.name; Object.assign(m, more); mats.push(m); return m; };
  o.geometry = coloured(src, kind); o.material = mat();
  const f = src.geometry.userData.fur; if (!f || !hair) return null;
  const s = new THREE.SkinnedMesh(coloured(src, kind, f), mat({ alphaTest: 0.5, vertexAlphas: true }));
  s.bind(o.skeleton, o.bindMatrix); s.position.copy(o.position); s.quaternion.copy(o.quaternion); s.scale.copy(o.scale); s.frustumCulled = false; s.castShadow = false; o.parent.add(s); return s;
}
/** every frame: fur only on animals near enough to see it. m: the model, with its furs */
function furNear(m) {
  if (!m.furs || !m.furs.length) return;
  const c = R.camera.position, p = m.g.position, d = Math.hypot(c.x - p.x, c.z - p.z), on = d < NEAR[(R.quality || 3) - 1] * Math.max(1, m.g.scale.x);
  for (const f of m.furs) { f.visible = on; if (on) f.geometry.setDrawRange(0, f.geometry.index.count / (R.quality === 1 ? 2 : 1)); }
}
export { loadHides, readCoat, dress, furNear };
