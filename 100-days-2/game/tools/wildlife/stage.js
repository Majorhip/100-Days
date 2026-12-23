// What the film strips (strip-page.js) and the movement pages (player-page.js) share: reading a model, putting it at a moment, its colours.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { hands } from '../../src/models/props.js';

/* one colour for each foot, in this order (checked for colour-blind eyes); the crab's eight legs get one for each side */
export const COLOURS = ['#257de0', '#f47230', '#00b894', '#f2a600'], colour = (i, n) => COLOURS[n > 4 ? i % 2 : i];
export const clipName = n => n.replace(/^.*\|(Man_)?/, ''), bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
/* packed files keep their numbers as scaled whole ones; three.js r128 does not turn them back when it reads them here (see src/models/people.js) */
const NORM = [[Int8Array, 127], [Uint8Array, 255], [Int16Array, 32767], [Uint16Array, 65535]];
function plain(geo) { for (const n in geo.attributes) { const a = geo.attributes[n], arr = a.isInterleavedBufferAttribute ? a.data.array : a.array, k = NORM.find(([T]) => arr instanceof T); if (!a.normalized || !k) continue; const o = new Float32Array(a.count * a.itemSize), get = ['getX', 'getY', 'getZ', 'getW']; for (let i = 0; i < a.count; i++) for (let q = 0; q < a.itemSize; q++) o[i * a.itemSize + q] = Math.max(a[get[q]](i) / k[1], -1); geo.setAttribute(n, new THREE.BufferAttribute(o, a.itemSize)); } }

/** data: { glb (base64), info (what feet.mjs measured), tall, head (how each person differs) } */
export async function model({ glb, info, tall = {}, head = {} }) {
  const f = await new Promise((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes(glb).buffer, '', ok, no)), inner = f.scene, g = new THREE.Group(), clips = {}, skins = []; g.add(inner); let skull = null;
  inner.traverse(o => {
    if (o.isBone && o.name === 'Head') skull = o; if (!o.isMesh) return; if (o.name === 'Far') { o.visible = false; return; } plain(o.geometry); if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); const clear = /Clear/.test(o.material.name), painted = !!o.geometry.attributes.color, eye = /^Eye/.test(o.material.name);
    o.material = new THREE.MeshPhongMaterial({ vertexColors: painted, color: painted ? 0xffffff : eye ? 0x1a100a : o.material.color.clone().convertLinearToSRGB(), skinning: !!o.isSkinnedMesh, specular: 0x141414, shininess: 18, transparent: clear, opacity: clear ? 0.42 : 1, depthWrite: !clear }); o.frustumCulled = false; skins.push(o);
  });
  for (const a of f.animations) clips[clipName(a.name)] = a; inner.scale.multiplyScalar(info.scale); inner.position.y -= info.base; const size0 = inner.scale.x, skull0 = skull && skull.scale.clone();
  const hold = skins.some(o => o.name in tall) ? hands(g, n => inner.getObjectByName(n), 1, new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x141414, shininess: 18 })) : null;   // (what they have in their hands)
  const mixer = new THREE.AnimationMixer(inner), v = new THREE.Vector3(); let on = null;
  const m = {
    g, info, clips, people: skins.filter(o => o.name in tall).map(o => o.name),
    who(name) { for (const o of skins) o.visible = o.name === name; inner.scale.setScalar(size0 * (tall[name] || 1)); if (skull) skull.scale.copy(skull0).multiplyScalar(head[name] || 1); },
    /** at: 0 to 1 through the movement */
    pose(clip, at) { const a = clips[clip]; if (!a) return false; if (on !== a) { mixer.stopAllAction(); const c = mixer.clipAction(a); c.setLoop(THREE.LoopOnce, 1); c.clampWhenFinished = true; c.play(); on = a; } const c = mixer.clipAction(a); c.paused = false; c.enabled = true; c.time = Math.min(at, 0.99999) * a.duration; mixer.update(0); if (hold) hold.use(clip); g.updateMatrixWorld(true); return true; },
    box(every = 5) { const b = new THREE.Box3(); g.updateMatrixWorld(true); for (const o of skins) { if (!o.visible) continue; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += every) { if (o.isSkinnedMesh) o.boneTransform(i, v); else v.fromBufferAttribute(p, i); b.expandByPoint(v.applyMatrix4(o.matrixWorld)); } } if (hold) for (const n in hold.mine) if (hold.mine[n].visible && n !== 'line') b.expandByObject(hold.mine[n]); return b; },
    /** is the pose at its end the pose at its start? */
    joins(clip) { const P = [0, 1].map(t => { m.pose(clip, t); const out = []; inner.traverse(o => { if (o.isBone) out.push(o.getWorldPosition(new THREE.Vector3())); }); return out; }); return P[0].every((p, i) => p.distanceTo(P[1][i]) < 0.03 * info.size.y); },
    foot(joint, tip, to = new THREE.Vector3()) { const b = inner.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(joint)); return b ? to.fromArray(tip || [0, 0, 0]).applyMatrix4(b.matrixWorld) : null; }
  };
  if (m.people.length) m.who(m.people[0]); return m;
}
export const lights = () => { const s = new THREE.DirectionalLight(0xfff2dd, 0.85); s.position.set(-1, 2.4, 1.2); return [s, new THREE.HemisphereLight(0xe4f0ff, 0x9a8f76, 0.62)]; };
/** a round distance between two marks of the ruler, at least `least` metres */
export const marks = least => { for (let k = 0.01; ; k *= 10) for (const q of [1, 2, 5]) if (k * q >= least) return k * q; };
export const metres = v => { const a = Math.abs(v) < 1e-6 ? 0 : v; return Math.abs(a * 10 - Math.round(a * 10)) < 1e-6 ? a.toFixed(Number.isInteger(+a.toFixed(3)) ? 0 : 1) : a.toFixed(2); };
/** the foot chart: a bar for each foot while it is down. x, y, w: where; now: 0 to 1, a line; ticks: the moments in the pictures */
export function footChart(c, clip, { x, y, w, row = 26, label = 130, font = 20, ticks = [], now }) {
  const X = x + label, W = w - label - 8, F = clip.feet, H = F.length * row; c.textBaseline = 'middle'; c.font = `${font}px system-ui, "Segoe UI", sans-serif`;
  F.forEach((f, i) => { const Y = y + i * row; c.fillStyle = '#ececea'; c.fillRect(X, Y + 4, W, row - 8); c.fillStyle = '#191919'; c.textAlign = 'left'; c.fillText(f.name, x, Y + row / 2); c.fillStyle = colour(i, F.length); const n = f.down.length; for (let a = 0; a < n; a++) if (f.down[a] === '1') { let b = a; while (b < n && f.down[b] === '1') b++; c.fillRect(X + a / n * W, Y + 4, (b - a) / n * W, row - 8); a = b; } });
  c.strokeStyle = '#191919'; c.lineWidth = 1; ticks.forEach(t => { c.globalAlpha = 0.35; c.beginPath(); c.moveTo(X + t * W, y); c.lineTo(X + t * W, y + H); c.stroke(); c.globalAlpha = 1; });
  if (now !== undefined) { c.lineWidth = 3; c.beginPath(); c.moveTo(X + now * W, y - 2); c.lineTo(X + now * W, y + H + 2); c.stroke(); }
  return { X, W, H };
}
