// The new animals: the croc, mud crab, goanna, wallaby, cassowary, pelican, sea eagle, hen, turtle, dolphin, stingray,
// whale, box jellyfish and black marlin. tools/wildlife/make.mjs makes them (assets/wildlife/); ../WILDLIFE.md says what each can do.
// Nothing loads until loadWildlife() is told which ones, so call it behind the loading bar with the ones that are used.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { litMat } from '../gfx/core.js';
import { GAITS, gaitSpeed } from '../data/gaits.js';
import { unquantize } from './people.js';
import { R } from '../state.js';
import croc from '../../assets/wildlife/Croc.glb?url';
import mudCrab from '../../assets/wildlife/MudCrab.glb?url';
import goanna from '../../assets/wildlife/Goanna.glb?url';
import wallaby from '../../assets/wildlife/Wallaby.glb?url';
import cassowary from '../../assets/wildlife/Cassowary.glb?url';
import chick from '../../assets/wildlife/Chick.glb?url';
import pelican from '../../assets/wildlife/Pelican.glb?url';
import seaEagle from '../../assets/wildlife/SeaEagle.glb?url';
import youngEagle from '../../assets/wildlife/YoungEagle.glb?url';
import gull from '../../assets/wildlife/Gull.glb?url';
import youngGull from '../../assets/wildlife/YoungGull.glb?url';
import hermit from '../../assets/wildlife/Hermit.glb?url';
import hermitTall from '../../assets/wildlife/HermitTall.glb?url';
import goby from '../../assets/wildlife/Goby.glb?url';
import hen from '../../assets/wildlife/Hen.glb?url';
import turtle from '../../assets/wildlife/Turtle.glb?url';
import dolphin from '../../assets/wildlife/Dolphin.glb?url';
import stingray from '../../assets/wildlife/Stingray.glb?url';
import whale from '../../assets/wildlife/Whale.glb?url';
import boxJelly from '../../assets/wildlife/BoxJelly.glb?url';
import marlin from '../../assets/wildlife/Marlin.glb?url';

/* go, fast: the movements for moving, and moving at speed; walk, run: metres a second at which those look right (for the animals in
   src/data/gaits.js, those come from there) */
const KINDS = {
  Croc: { url: croc, go: 'Walk', shine: 1 }, MudCrab: { url: mudCrab, go: 'Walk', fast: 'Gallop', shine: 1 }, Goanna: { url: goanna, go: 'Walk', fast: 'Gallop', shine: 1 },
  Wallaby: { url: wallaby, go: 'Walk', fast: 'Hop' }, Cassowary: { url: cassowary, go: 'Walk', fast: 'Gallop' }, Chick: { url: chick, go: 'Walk', fast: 'Gallop' }, Pelican: { url: pelican, go: 'Walk', walk: 0.42 }, SeaEagle: { url: seaEagle, go: 'Fly', walk: 10.5 }, YoungEagle: { url: youngEagle, go: 'Fly', walk: 10.5 }, Hen: { url: hen, go: 'Walk', fast: 'Gallop', walk: 0.39, run: 1.2 },
  Gull: { url: gull, go: 'Walk', fast: 'Gallop' }, YoungGull: { url: youngGull, go: 'Walk', fast: 'Gallop' },
  Hermit: { url: hermit, go: 'Walk' }, HermitTall: { url: hermitTall, go: 'Walk' }, Goby: { url: goby, go: 'Dart' },
  Turtle: { url: turtle, go: 'Swim', walk: 0.8, shine: 1 }, Dolphin: { url: dolphin, go: 'Swim', walk: 3, shine: 2 }, Stingray: { url: stingray, go: 'Swim', fast: 'Flee', walk: 0.9, run: 3, shine: 1 }, Whale: { url: whale, go: 'Swim', walk: 1.9, shine: 2 }, BoxJelly: { url: boxJelly, go: 'Swim', walk: 0.25, shine: 2 },
  Marlin: { url: marlin, go: 'Swim', fast: 'Run', walk: 2.4, run: 9, shine: 2 }
};
for (const n in GAITS) { const k = KINDS[n], g = GAITS[n]; if (!k) continue; if (g[k.go]) k.walk = gaitSpeed(g[k.go]); if (g[k.fast]) k.run = gaitSpeed(g[k.fast]); }
const FILES = {}, WAIT = {}, MATS = {};
/** read these kinds: loadWildlife(['Croc', 'MudCrab']) */
function loadWildlife(names) {
  return Promise.all(names.map(name => WAIT[name] = WAIT[name] || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(KINDS[name].url).then(f => {
    const clips = {}; f.scene.traverse(o => { if (o.isMesh) unquantize(o.geometry); }); for (const a of f.animations) clips[a.name] = a; FILES[name] = { scene: f.scene, clips };
  }).catch(e => console.warn('An animal did not load: ' + name, e))));
}
/** one material for each sort of skin, shared by all the animals */
function skinMat(shine, clear) {
  const key = shine + (clear ? 'c' : ''); if (MATS[key]) return MATS[key];
  const m = MATS[key] = litMat({ vc: true, spec: [0x0c0a08, 0x1c1b18, 0x2c3032][shine], shininess: [10, 26, 40][shine] }); m.skinning = true; if (clear) { m.transparent = true; m.opacity = 0.42; m.depthWrite = false; } return m;
}
const size = g => { if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); return Math.max(s.x, s.y, s.z); };
/** a new one, at g.position (its feet; the middle of the body for what swims) and looking along +z. null if it did not load.
 *  { g, bone(name), step(dt, speed, turn), play(name, { once, fade, then }), still(name), gait(name), rate(k), now() } */
function wildlife(name) {
  const file = FILES[name], k = KINDS[name]; if (!file) return null;
  const inner = SkeletonUtils.clone(file.scene), g = new THREE.Group(), bones = {}, far = [], fine = []; g.add(inner);
  inner.traverse(o => { if (o.isBone) bones[o.name] = o; if (!o.isMesh) return; const clear = o.material.name === 'Clear'; o.material = skinMat(k.shine || 0, clear); o.castShadow = !clear; o.receiveShadow = !clear; o.frustumCulled = false; if (o.name === 'Far') { far.push(o); o.visible = false; } else if (!clear) fine.push(o); });
  /* some way off, a lighter copy of the skin is drawn: nobody can see the difference, and it is a fifth of the work. near: metres from you */
  const long = fine.length ? size(fine[0].geometry) : 1; let away = false; const detail = near => { if (!far.length) return; const to = Math.min(14, Math.max(2.5, long * g.scale.y * 4.5)) * ((R.quality || 2) < 2 ? 0.6 : 1), on = near > to * (away ? 0.9 : 1); if (on !== away) { away = on; for (const o of far) o.visible = on; for (const o of fine) o.visible = !on; } };
  return Object.assign(player({ g, bones, inner, clips: file.clips, k, gaits: GAITS[name] }), { detail });
}
/** still shapes of an animal, from its light copy: { name: [movement, seconds into it] } gives { name: geometry }, for a flock drawn all together */
function bakeWildlife(name, poses) {
  const file = FILES[name]; if (!file) return null; const inner = SkeletonUtils.clone(file.scene), mixer = new THREE.AnimationMixer(inner), out = {}, M = new THREE.Matrix4(), S = new THREE.Matrix4(), v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let far = null; inner.traverse(o => { if (o.isMesh && (o.name === 'Far' || !far)) far = o; });
  for (const p in poses) {
    const [clip, at] = poses[p]; mixer.stopAllAction(); mixer.clipAction(file.clips[clip]).play(); mixer.setTime(at); inner.updateMatrixWorld(true); const geo = new THREE.BufferGeometry(), g = far.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, k = far.skeleton, pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { a.set(0, 0, 0); b.set(0, 0, 0); for (const c of ['X', 'Y', 'Z', 'W']) { const w = W['get' + c](i); if (!w) continue; const j = I['get' + c](i); S.multiplyMatrices(k.bones[j].matrixWorld, k.boneInverses[j]); M.multiplyMatrices(S, far.bindMatrix); v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(M); a.addScaledVector(v, w); n.set(N.getX(i), N.getY(i), N.getZ(i)).transformDirection(M); b.addScaledVector(n, w); } a.toArray(pos, i * 3); b.normalize().toArray(nor, i * 3); }
    geo.setIndex(g.index); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', g.attributes.color); out[p] = geo;
  } return out;
}
/** what plays an animal's movements (Scout's too: src/models/animals.js). k: { go, fast, walk, run }; gaits: its part of src/data/gaits.js */
function player({ g, bones, inner, clips, k, gaits = {} }) {
  const mixer = new THREE.AnimationMixer(inner), act = {}; let now = null, held = null, rest = 'Idle', soft = 0.35, go = null; for (const n in clips) act[n] = mixer.clipAction(clips[n]);
  const to = (n, fade) => { const a = act[n]; if (!a || a === now) return a; a.reset().setEffectiveTimeScale(1).setEffectiveWeight(1); a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; a.play(); if (now) { const was = now.getClip(), is = a.getClip(); if (gaits[was.name] && gaits[is.name]) a.time = now.time / was.duration * is.duration; now.crossFadeTo(a, fade, false); } now = a; return a; };   // (from one gait to another at the same point of the step, so the legs don't cross)
  mixer.addEventListener('finished', e => { if (!held || e.action !== act[held.name]) return; const then = held.then; held = null; if (then) then(); });
  to('Idle', 0); now.time = Math.random() * now.getClip().duration; mixer.update(0);
  return {
    g, bone: n => bones[n],
    /** play a movement until told otherwise, or once: then step() goes back to standing or walking. play(null) lets go of it */
    play(n, { once = false, fade = 0.25, then = null } = {}) { if (!n) { held = null; return; } if (!act[n]) return; if (once && act[n] === now) now = null; const a = to(n, fade); held = { name: n, then }; if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } },
    /** what it does when it stands: 'Idle', or for instance 'Gape', 'Asleep', 'Float', 'Glide', 'Eating' */
    still(n) { if (act[n] && n !== rest) { soft = n === 'Lie' || rest === 'Lie' ? 1.1 : 0.35; rest = n; } },
    /** which gait to move with, such as 'Crawl'; null: whichever suits the speed */
    gait(n) { go = act[n] ? n : null; },
    /** how fast it does the movement it is in: 1 is as it was made */
    rate(k) { now.setEffectiveTimeScale(k); },
    /** what it is doing, and how far through it is, 0 to 1 */
    now: () => ({ name: now.getClip().name, u: now.time / now.getClip().duration }),
    /** every frame. speed: metres a second it has really gone, so the feet keep up; turn: radians a second, to the left */
    step(dt, speed = 0, turn = 0) {
      const own = go || speed > 0.02 && gaits[k.go] && !(k.fast && speed > (k.walk + k.run) / 2) && k.go;
      if (held) { /* until it is over */ } else if (speed > 0.02 && gaits[own]) to(own, 0.25).setEffectiveTimeScale(Math.min(3, speed / gaitSpeed(gaits[own]))); else if (Math.abs(turn) > 0.08 && gaits.Turn && !(speed > 0.02)) to(turn > 0 ? 'TurnL' : 'TurnR', 0.25).setEffectiveTimeScale(Math.min(3, Math.abs(turn) / gaitSpeed(gaits.Turn)));
      else { if (speed > 0.02) { const fast = k.fast && speed > (k.walk + k.run) / 2; to(fast ? k.fast : k.go, 0.25).setEffectiveTimeScale(Math.min(3, Math.max(0.5, speed / (fast ? k.run : k.walk)))); } else to(rest, soft); }
      mixer.update(dt);
    }
  };
}
export { KINDS as WILDLIFE, loadWildlife, wildlife, bakeWildlife, player };
