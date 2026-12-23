// Scout and the small shark: game 1's animated models (assets/animals/), with their fur and skin. Read once, behind
// the loading bar. Scout is 'Shiba Inu' and the shark is 'Shark', both by Quaternius (CC0); game 1's tools
// (tools/animals/) made the files, and the way they are read here is from its src/models/gltf-animals.js and coats.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { litMat } from '../gfx/core.js';
import { R } from '../state.js';
import { unquantize } from './people.js';
import { player } from './wildlife.js';
import { GAITS, gaitSpeed } from '../data/gaits.js';
import { posedBox } from './posed-box.js';
import { loadHides, readCoat, dress, furNear } from './coats.js';
import scoutUrl from '../../assets/animals/Scout.glb?url';
import sharkUrl from '../../assets/animals/Shark.glb?url';

/* height: metres to the top; walk, run: the speed at which its feet don't slide (Scout's walk and trot: src/data/gaits.js; run: his gallop, measured); collar: its colour */
const KINDS = { scout: { url: scoutUrl, height: 0.62, own: true, go: 'Trot', fast: 'Gallop', walk: gaitSpeed(GAITS.Scout.Trot), run: gaitSpeed(GAITS.Scout.Gallop), collar: 0xd9342b }, shark: { url: sharkUrl, height: 0.34, at: 0.34, own: true, go: 'Swim', fast: 'Fast', walk: 0.62, run: 2.1 } };
const PACE = [0.95, 2.3];   // metres a second: he walks up to the first, trots up to the second, and then he gallops
const MODELS = {}; let loading = null;
function loadAnimals() {
  if (loading) return loading; const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return loading = Promise.all([loadHides(), ...Object.keys(KINDS).map(name => loader.loadAsync(KINDS[name].url).then(f => {
    const scene = f.scene, clips = {}; scene.traverse(o => { if (o.isMesh) unquantize(o.geometry); }); readCoat(scene); for (const a of f.animations) clips[a.name] = a;
    const mixer = new THREE.AnimationMixer(scene); if (clips.Idle) mixer.clipAction(clips.Idle).play(); mixer.update(0); const b = posedBox(scene); mixer.stopAllAction(); mixer.uncacheRoot(scene); MODELS[name] = { scene, clips, box: b };
  }))]).catch(e => console.warn('The animals did not load.', e));
}
const TIPS = {};
/** the shark with the ends of its back fin, tail and side fins painted: a reef shark is named after them. g: it, standing at 0, 0, 0 */
function paintTips(g, o, hex) {
  const key = hex + o.name; if (!TIPS[key]) {
    const geo = new THREE.BufferGeometry(), C = o.geometry.attributes.color.clone(), P = o.geometry.attributes.position, c = new THREE.Color(hex), v = new THREE.Vector3(), up = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }; g.updateMatrixWorld(true);
    for (let i = 0; i < P.count; i++) { o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); const k = Math.max(up(0.275, 0.292, v.y), v.z < -0.33 ? Math.max(up(0.235, 0.255, v.y), up(0.050, 0.036, v.y)) : 0, up(0.160, 0.172, Math.abs(v.x))); if (k) C.setXYZ(i, C.getX(i) + (c.r - C.getX(i)) * k, C.getY(i) + (c.g - C.getY(i)) * k, C.getZ(i) + (c.b - C.getZ(i)) * k); }
    for (const a in o.geometry.attributes) geo.setAttribute(a, a === 'color' ? C : o.geometry.attributes[a]); geo.setIndex(o.geometry.index); TIPS[key] = geo;
  }
  o.geometry = TIPS[key];
}
/** a new one, standing at g.position and looking along +z: { g, step(dt, speed, dig), play(name) }. null if it did not load. tips: the colour of the ends of its fins */
function animal(name, { tips } = {}) {
  const k = KINDS[name], src = MODELS[name]; if (!src) return null;
  const inner = SkeletonUtils.clone(src.scene), from = {}, skins = [], mats = {}, furs = []; src.scene.traverse(o => { if (o.isMesh && o.material.userData.coat) from[o.name] = o; });
  inner.traverse(o => {
    if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; if (from[o.name]) { skins.push(o); return; }
    const m = o.material, key = m.name + (o.isSkinnedMesh ? '|s' : ''), eye = /^Eye/.test(m.name); if (!mats[key]) { const q = mats[key] = litMat({ color: eye ? 0x1a100a : m.color.clone().convertLinearToSRGB().getHex(), spec: eye ? 0xa0a0a0 : 0, shininess: eye ? 70 : 6 }); q.skinning = !!o.isSkinnedMesh; if (m.map) { m.map.encoding = THREE.LinearEncoding; q.map = m.map; } } o.material = mats[key];
  });
  for (const o of skins) { const f = dress(o, from[o.name], 0, []); if (f) furs.push(f); }
  const b = src.box, s = k.height / (b.max.y - b.min.y); inner.scale.multiplyScalar(s); inner.position.set(-(b.min.x + b.max.x) / 2 * s, -b.min.y * s, -(b.min.z + b.max.z) / 2 * s);
  const g = new THREE.Group(); g.add(inner); if (k.collar) collar(inner, k.collar, k.height);
  if (k.own) {
    const bones = {}; inner.traverse(o => { if (o.isBone) bones[o.name] = o; }); if (name !== 'scout') { const m = Object.assign(player({ g, bones, inner, clips: src.clips, k }), { furs }); if (tips !== undefined) for (const o of skins) paintTips(g, o, tips); return m; } const p = player({ g, bones, inner, clips: src.clips, k, gaits: GAITS.Scout }), step = p.step;
    return Object.assign(p, { furs, step(dt, speed = 0, turn = 0) { furNear(p); p.gait(speed < PACE[0] ? 'Walk' : speed < PACE[1] ? 'Trot' : null); step(dt, speed, turn); } });
  }
  const mixer = new THREE.AnimationMixer(inner), act = {}; for (const n in src.clips) act[n] = mixer.clipAction(src.clips[n]); let now = null;
  const play = (n, fade = 0.25) => { const a = act[n] || act.Idle; if (!a || a === now) return a; a.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play(); if (now) now.crossFadeTo(a, fade, false); now = a; return a; }; play('Idle', 0);
  const m = { g, furs, play, step(dt, speed = 0, dig = false) {
    furNear(m); const v = speed * k.at / k.height;
    if (v > 0.05) { const run = v >= k.runAt; play(run ? 'Gallop' : 'Walk').setEffectiveTimeScale(Math.min(3.5, Math.max(0.5, v / (run ? k.run : k.walk)))); } else if (dig && act.Eating) { const a = play('Eating'); if (a.time > a.getClip().duration - 0.35) a.time = 0.4; } else play('Idle');
    mixer.update(dt);
  } }; return m;
}
function collar(inner, color, height) {
  inner.updateMatrixWorld(true); let neck = null, head = null; inner.traverse(o => { if (o.isBone && o.name === 'Neck1') neck = o; if (o.isBone && o.name === 'Head') head = o; }); if (!neck || !head) return;
  const ws = neck.getWorldScale(new THREE.Vector3()).x, r = height * 0.150, ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 8, 20), litMat({ color })); ring.position.copy(neck.worldToLocal(head.getWorldPosition(new THREE.Vector3()))).multiplyScalar(0.35); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(1 / ws); ring.castShadow = true; neck.add(ring);
}

export { loadAnimals, animal };
