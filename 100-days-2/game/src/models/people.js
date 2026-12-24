// The people of the town. They are made by tools/people/people.mjs: seven bodies on one skeleton ('Man' by
// Quaternius, CC0), packed small in one file. loadPeople() reads it once, behind the loading bar.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { litMat, MAT_VC } from '../gfx/core.js';
import { GAITS, gaitSpeed } from '../data/gaits.js';
import { hands } from './props.js';
import url from '../../assets/people/people.glb?url';

/* metres to one of the skeleton's units (tools/people/people.mjs), and how tall each is next to Ray */
const SIZE = 0.36877507741296717, TALL = { Ray: 1, Jo: 0.96, Mick: 0.95, Nev: 0.98, Mags: 0.93, Kai: 0.79, Vet: 0.96, Tess: 0.95, Bo: 1.02, Pam: 0.92, Lil: 0.70, Gus: 1.01, Dot: 0.87, Priya: 0.93, Theo: 0.74, Hank: 1.02, Ivy: 0.92, Otto: 1.05, Marge: 0.94 }, HEAD = { Kai: 1.18, Lil: 1.22, Theo: 1.2 };   // (HEAD: a child's head is big for the body)
const FILE = { scene: null, clips: {} }; let mat = null, loading = null;
/* the file keeps its numbers as scaled whole ones; r128 reads them right only on the graphics chip, so turn them back */
const NORM = [[Int8Array, 127], [Uint8Array, 255], [Int16Array, 32767], [Uint16Array, 65535]];
function unquantize(geo, done = new Map()) {   // done: what has been turned back already (two shapes can share their corners)
  for (const name in geo.attributes) {
    const a = geo.attributes[name], arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (!a.normalized) continue;
    const n = NORM.find(([T]) => arr instanceof T); if (!n) continue; if (done.has(a)) { geo.setAttribute(name, done.get(a)); continue; }
    const out = new Float32Array(a.count * a.itemSize), get = ['getX', 'getY', 'getZ', 'getW'];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = Math.max(a[get[k]](i) / n[1], -1);
    const b = new THREE.BufferAttribute(out, a.itemSize); done.set(a, b); geo.setAttribute(name, b);
  }
}
function loadPeople() {
  return loading = loading || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(f => {
    const done = new Map(); f.scene.traverse(o => { if (o.isMesh) unquantize(o.geometry, done); }); FILE.scene = f.scene; for (const a of f.animations) FILE.clips[a.name] = a;
    mat = litMat({ vc: true, spec: 0x0c0a08, shininess: 10 }); mat.skinning = true;
  }).catch(e => console.warn('The people did not load.', e));
}
/* from so far away, in metres, everybody gets a light body: looked at every frame (src/world/town.js), whoever they are and whatever they do */
const NEAR = 15, ALL = [], _w = new THREE.Vector3();
/** cam: the camera. (looking through something that brings them closer counts as closer) */
function peopleSizes(cam) { const k = Math.tan(cam.fov * Math.PI / 360) / 0.7265; for (const q of ALL) if (q.g.visible && q.g.parent) q.size(q.g.getWorldPosition(_w).distanceTo(cam.position) * k); }
/** somebody to stand at g.position, looking along +z. null if they did not load.
 *  { g, head, body, pace: how fast they walk, bone(name), step(dt, speed, turn), play(name, { once, then }), still(name), now() } */
function person(who) {
  if (!FILE.scene) return null;
  const inner = SkeletonUtils.clone(FILE.scene), off = [], g = new THREE.Group(), bones = {}, tall = TALL[who] || 1; let head = null, body = null, light = null;
  inner.traverse(o => { if (o.isMesh) { if (o.name !== who && o.name !== who + 'Far') off.push(o); else { if (o.name === who) body = o; else { light = o; o.visible = false; } o.material = mat; o.receiveShadow = true; o.castShadow = o.name === who; o.frustumCulled = false; } } if (o.isBone) { bones[o.name] = o; if (o.name === 'Head') head = o; } }); for (const o of off) o.parent.remove(o);
  if (HEAD[who] && head) head.scale.multiplyScalar(HEAD[who]);
  inner.scale.multiplyScalar(SIZE * tall); g.add(inner); const hold = hands(g, n => bones[n], tall, MAT_VC), mixer = new THREE.AnimationMixer(inner), act = {}, gaits = GAITS.People; for (const n in FILE.clips) act[n] = mixer.clipAction(FILE.clips[n]);
  const own = act[who + 'Walk'] ? who + 'Walk' : 'Walk'; let go = own, now = act.Idle, held = null, rest = 'Idle'; if (now) { now.play(); now.time = Math.random() * 3; } mixer.update(0);
  const to = (n, fade = 0.3) => { const a = act[n]; if (!a || a === now) return a; a.reset().setEffectiveTimeScale(1).setEffectiveWeight(1); a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; a.play(); if (now) now.crossFadeTo(a, fade, false); now = a; return a; };
  mixer.addEventListener('finished', e => { if (!held || e.action !== act[held.name]) return; const then = held.then; held = null; if (then) then(); });
  const me = {
    g, head, body, light, who, bone: n => bones[n], get pace() { return gaits[go] ? gaitSpeed(gaits[go]) * tall : 1; }, things: hold.mine,
    /** how they walk from now on: 'CarryWalk', 'RodWalk', or null for their own way */
    walks(n) { go = act[n] ? n : own; },
    /** a movement until told otherwise, or once. play('Idle') and play(null) let go of it */
    play(n, { once = false, fade = 0.3, then = null } = {}) { if (!n || n === 'Idle') { held = null; to(rest, fade); return; } if (!act[n]) return; if (once && act[n] === now) now = null; const a = to(n, fade); held = { name: n, then }; if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } },
    /** what they do when they do nothing: 'Idle', or for instance 'Sit' */
    still(n) { if (act[n]) rest = n; },
    doing: () => held && held.name,
    now: () => ({ name: now.getClip().name, u: now.time / now.getClip().duration }),
    /** every frame. speed: metres a second they have really gone, so the feet keep up; turn: radians a second, to the left */
    step(dt, speed = 0, turn = 0) {
      if (held) { /* until it is over */ } else if (speed > 0.05 && act[go]) to(go).setEffectiveTimeScale(Math.min(2.5, Math.max(0.4, speed / (gaitSpeed(gaits[go]) * tall)))); else if (Math.abs(turn) > 0.25 && act.TurnL) to(turn > 0 ? 'TurnL' : 'TurnR', 0.2).setEffectiveTimeScale(Math.min(2.5, Math.max(0.5, Math.abs(turn) / gaitSpeed(gaits.Turn)))); else to(rest, 0.35);
      hold.use(now.getClip().name); mixer.update(dt);
    },
    /** d metres away: the full body, or the light one with a fifth of the faces */
    size(d) { if (light && light.visible !== d > (light.visible ? NEAR - 1 : NEAR)) { light.visible = !light.visible; body.visible = !light.visible; } }
  };
  ALL.push(me); return me;
}

export { peopleSizes, TALL, loadPeople, person, unquantize };
