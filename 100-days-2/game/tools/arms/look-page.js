import * as THREE from 'three';
import { GLTFLoader } from '/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/three/examples/jsm/libs/meshopt_decoder.module.js';
import { HANDS, measure, closeRound, makeLimb, onHandle } from '/limb.js';
const NORM = [[Int8Array, 127], [Uint8Array, 255], [Int16Array, 32767], [Uint16Array, 65535]];
function plain(geo) { for (const name in geo.attributes) { const a = geo.attributes[name], arr = a.isInterleavedBufferAttribute ? a.data.array : a.array; if (!a.normalized) continue; const n = NORM.find(([T]) => arr instanceof T)[1], out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = Math.max(a[['getX', 'getY', 'getZ', 'getW'][k]](i) / n, -1); geo.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize)); } }
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); R.setSize(1500, 1250); R.setScissorTest(true); R.outputEncoding = THREE.LinearEncoding;
const file = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/assets/arm.glb'); file.scene.traverse(o => { if (o.isMesh) plain(o.geometry); }); const D = measure(file.scene);
const tex = async u => { const t = await new THREE.TextureLoader().loadAsync(u); t.flipY = false; t.anisotropy = 4; return t; }, map = await tex('/assets/arm.webp'), normalMap = await tex('/assets/armN.webp');
const mat = new THREE.MeshPhongMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, -1), specular: 0x1d1714, shininess: 16, skinning: true }), grey = new THREE.MeshPhongMaterial({ color: 0x6b5138 });
const S = new THREE.Scene(); S.background = new THREE.Color(0x9fb4bc); const sun = new THREE.DirectionalLight(0xfff1dc, 0.95); sun.position.set(-1.5, 3, 1.5); S.add(sun, new THREE.HemisphereLight(0xcfe2ee, 0x8a7a60, 0.62));
const V = (x, y, z) => new THREE.Vector3(x, y, z), E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const FIST = {}; window.fist = r => FIST[r] || (FIST[r] = closeRound(D, r));
/** views: [{ hand: name or radius, at, turn: [x,y,z], side, cam: [from, to], handle }] */
window.look = (list, cols = 4, rows = 3) => {
  const W = 1500 / cols, H = 1250 / rows, said = [];
  list.forEach((v, i) => {
    const extra = [], arms = (v.arms || [v]).map(a => { const limb = makeLimb(file.scene, D, a.side || 1, mat); S.add(limb.g); extra.push(limb.g);
      const o = { at: V(...(a.at || [0, 0, -0.45])), turn: E(...(a.turn || [0, 0, 0])), shoulder: V(...(a.shoulder || [0.18, -0.28, 0.02])), out: V(...(a.out || [0.5, -1, 0])), fingers: typeof a.hand === 'number' ? window.fist(a.hand) : HANDS[a.hand || 'easy'], jump: true };
      if (typeof a.hand === 'number' && !a.free) { const m = new THREE.Matrix4().compose(V(...(a.at || [0, 0, -0.45])), E(...(a.turn || [0, 0, 0])), V(1, 1, 1)); onHandle(m, a.y || 0, a.hand, a.round || 0, a.down, o); if (!a.bare) { const h = new THREE.Mesh(new THREE.CylinderGeometry(a.hand, a.hand, 0.5, 14), grey); h.applyMatrix4(m); S.add(h); extra.push(h); } }
      limb.pose(o); said.push((v.name || i) + ': wrist bend ' + (limb.info.bend * 57.3).toFixed(0) + ', turn ' + (limb.info.twist * 57.3).toFixed(0) + ', reach ' + limb.info.reach.toFixed(2)); return { limb, o }; });
    const cam = new THREE.PerspectiveCamera(v.fov || 36, W / H, 0.02, 20); if (v.cam) { const a0 = v.arms ? v.arms[0] : v, t = v.cam[1] ? V(...v.cam[1]) : typeof a0.hand === 'number' ? V(...(a0.at || [0, 0, -0.45])) : arms[0].o.at.clone().add(V(0, 0, -0.06)); cam.position.copy(t).add(V(...v.cam[0])); cam.lookAt(t); } else { cam.fov = 72; cam.updateProjectionMatrix(); }
    R.setViewport((i % cols) * W, 1250 - (Math.floor(i / cols) + 1) * H, W, H); R.setScissor((i % cols) * W, 1250 - (Math.floor(i / cols) + 1) * H, W - 2, H - 2); R.render(S, cam); extra.forEach(e => S.remove(e));
  });
  return said.join('\n');
};
