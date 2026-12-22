// The people of the town. They are made by tools/people/people.mjs: seven bodies on one skeleton ('Man' by
// Quaternius, CC0), packed small in one file. loadPeople() reads it once, behind the loading bar.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { litMat } from '../gfx/core.js';
import url from '../../assets/people/people.glb?url';

/* metres to one of the skeleton's units (tools/people/people.mjs), and how tall each is next to Ray */
const SIZE = 0.36877507741296717, TALL = { Ray: 1, Jo: 0.96, Mick: 0.95, Nev: 0.98, Mags: 0.93, Kai: 0.79, Vet: 0.96, Tess: 0.95, Bo: 1.02, Pam: 0.92, Lil: 0.70 }, HEAD = { Kai: 1.18, Lil: 1.22 };   // (HEAD: a child's head is big for the body)
const FILE = { scene: null, clips: {} }; let mat = null, loading = null;
/* the file keeps its numbers as scaled whole ones; r128 reads them right only on the graphics chip, so turn them back */
const NORM = [[Int8Array, 127], [Uint8Array, 255], [Int16Array, 32767], [Uint16Array, 65535]];
function unquantize(geo) {
  for (const name in geo.attributes) {
    const a = geo.attributes[name], arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (!a.normalized) continue;
    const n = NORM.find(([T]) => arr instanceof T); if (!n) continue;
    const out = new Float32Array(a.count * a.itemSize), get = ['getX', 'getY', 'getZ', 'getW'];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = Math.max(a[get[k]](i) / n[1], -1);
    geo.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
  }
}
function loadPeople() {
  return loading = loading || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(f => {
    f.scene.traverse(o => { if (o.isMesh) unquantize(o.geometry); }); FILE.scene = f.scene; for (const a of f.animations) FILE.clips[a.name] = a;
    mat = litMat({ vc: true, spec: 0x0c0a08, shininess: 10 }); mat.skinning = true;
  }).catch(e => console.warn('The people did not load.', e));
}
/** somebody to stand at g.position, looking along +z: { g, step(dt), play(name) }. null if they did not load */
function person(who) {
  if (!FILE.scene) return null;
  const inner = SkeletonUtils.clone(FILE.scene), off = [], g = new THREE.Group(); let head = null, body = null;
  inner.traverse(o => { if (o.isMesh) { if (o.name !== who) off.push(o); else { body = o; o.material = mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } } if (o.isBone && o.name === 'Head') head = o; }); for (const o of off) o.parent.remove(o);
  if (HEAD[who] && head) head.scale.multiplyScalar(HEAD[who]);
  inner.scale.multiplyScalar(SIZE * (TALL[who] || 1)); g.add(inner); const mixer = new THREE.AnimationMixer(inner), act = {}; for (const n in FILE.clips) act[n] = mixer.clipAction(FILE.clips[n]);
  let now = act.Idle; if (now) { now.play(); now.time = Math.random() * 3; } mixer.update(0);
  return { g, head, body, step: dt => mixer.update(dt), play(name) { const a = act[name]; if (!a || a === now) return; a.reset().play(); if (now) now.crossFadeTo(a, 0.25, false); now = a; } };
}

export { loadPeople, person, unquantize };
