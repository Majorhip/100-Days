// Loads the player's arm (made by tools/arms/) and puts two of them in front of the camera: R.limbs = [right, left].
// How an arm bends is in limb.js; what the arms do is in src/player/arms.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { R } from '../state.js';
import { litMat } from '../gfx/core.js';
import { unquantize } from './people.js';
import { measure, makeLimb, closeRound } from './limb.js';
import url from '../../assets/arms/arm.glb?url';
import colours from '../../assets/arms/arm.webp?url';
import shape from '../../assets/arms/armN.webp?url';

const ARM = { D: null }, fists = {}; let loading = null;
const picture = u => new Promise((res, rej) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; res(t); }; i.onerror = rej; i.src = u; });
/** once, behind the loading bar. Without them the tools are held by nobody, and the game goes on */
function loadLimbs() {
  return loading = loading || Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), picture(colours), picture(shape)]).then(([f, map, normalMap]) => {
    f.scene.traverse(o => { if (o.isMesh) unquantize(o.geometry); }); ARM.D = measure(f.scene);
    const mat = litMat({ spec: 0x1d1714, shininess: 16 }); Object.assign(mat, { map, normalMap, skinning: true }); mat.normalScale.set(1, -1); mat.customProgramCacheKey = () => 'lit|arm';
    R.limbs = [1, -1].map(side => { const l = makeLimb(f.scene, ARM.D, side, mat); l.g.visible = false; R.camera.add(l.g); return l; });
  }).catch(e => console.warn('The arms did not load.', e));
}
/** the fingers closed round a handle this thick (its radius, in metres), and slanted this much across the palm (limb.js) */
const fist = (r, slant) => fists[r + '|' + slant] || (fists[r + '|' + slant] = closeRound(ARM.D, r, slant));
export { ARM, loadLimbs, fist };
