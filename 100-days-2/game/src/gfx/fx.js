// Particle puffs and fire flames.

import './weather.js';   // load order: runs after this
import * as THREE from 'three';
import { lerp, rnd } from '../core/math.js';
import { GU } from './core.js';
import { R } from '../state.js';
import { makeSoftTex, GFX } from './textures.js';


/* ---------- soft puffs (dust, smoke, sparks) ---------- */
function buildFx(scene) {
  R.fxPool = []; GFX.soft = GFX.soft || makeSoftTex();
  const g = new THREE.PlaneGeometry(1.7, 1.7);
  for (let i = 0; i < 120; i++) {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, map: GFX.soft, transparent: true, depthWrite: false }));
    m.visible = false; m.renderOrder = 4; scene.add(m); R.fxPool.push({ m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0, s0: 1, s1: 1 });
  }
  // embers above fires
  const n = 220, p = new Float32Array(n * 3); GFX.embers = []; for (let i = 0; i < n; i++) { p[i * 3 + 1] = -999; GFX.embers.push({ life: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0 }); }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  R.embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: new THREE.Color(3.2, 1.3, 0.35), size: 0.07, map: GFX.soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  R.embers.frustumCulled = false; scene.add(R.embers);
}
function updateFx(dt) {
  const q = R.camera.quaternion;
  for (const p of R.fxPool) {
    if (p.life <= 0) continue;
    p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; }
    const k = 1 - p.life / p.max;
    p.vy -= p.g * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
    p.m.scale.setScalar(lerp(p.s0, p.s1, k)); p.m.material.opacity = 1 - k * k; p.m.quaternion.copy(q);
  }
  // embers: spawn from nearby lit fires
  const src = GFX.fireSrc || [], E = GFX.embers, arr = R.embers.geometry.attributes.position.array;
  for (const f of src) if (f.d < 45 && Math.random() < dt * (f.big ? 9 : 3)) { const e = E.find(e => e.life <= 0); if (e) { e.life = rnd(1.2, 2.6); e.x = f.x + rnd(-0.3, 0.3); e.y = f.y + 0.3; e.z = f.z + rnd(-0.3, 0.3); e.vx = rnd(-0.4, 0.4); e.vy = rnd(1.2, 2.6); e.vz = rnd(-0.4, 0.4); } }
  const w = GU.uWind.value, wa = GU.uWindAmp.value;
  for (let i = 0; i < E.length; i++) {
    const e = E[i]; if (e.life > 0) { e.life -= dt; e.vy -= dt * 0.25; e.x += (e.vx + w.x * wa * 0.8 + Math.sin(R.t * 3 + i) * 0.3) * dt; e.y += e.vy * dt; e.z += (e.vz + w.z * wa * 0.8) * dt; if (e.life <= 0) e.y = -999; }
    arr[i * 3] = e.x; arr[i * 3 + 1] = e.y; arr[i * 3 + 2] = e.z;
  }
  R.embers.geometry.attributes.position.needsUpdate = true;
}

/* ---------- flames: animated, glowing, always face you ---------- */
const FLAME_GEO = new THREE.PlaneGeometry(0.38, 0.66).translate(0, 0.3, 0);
let FLAME_MAT = null;
function flameMat() {
  if (FLAME_MAT) return FLAME_MAT;
  FLAME_MAT = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {},
    vertexShader: `varying vec2 vUv; varying float vSeed;
      void main(){ vUv = uv; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float sx = length(modelMatrix[0].xyz), sy = length(modelMatrix[1].xyz);
        vec3 toC = cameraPosition - c; vec3 rt = cross(vec3(0.0, 1.0, 0.0), toC); float rl = length(rt); rt = rl > 1e-4 ? rt / rl : vec3(1.0, 0.0, 0.0);
        vec3 wp = c + rt * position.x * sx + vec3(0.0, 1.0, 0.0) * position.y * sy;
        vSeed = fract(c.x * 0.371 + c.z * 0.713 + c.y * 0.19);
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
    fragmentShader: `uniform float uTime; uniform sampler2D uNoise; varying vec2 vUv; varying float vSeed;
      void main(){
        float y = vUv.y, t = uTime;
        float n = texture2D(uNoise, vec2(vUv.x * 0.5 + vSeed, y * 0.45 - t * 1.3)).r;
        float n2 = texture2D(uNoise, vec2(vUv.x * 1.1 - vSeed, y * 0.9 - t * 2.1)).b;
        float x = (vUv.x - 0.5) * 2.0 + (n - 0.5) * 0.9 * y;
        float w = 0.92 * pow(max(1.0 - y, 0.0), 0.75) * smoothstep(-0.05, 0.18, y);
        float shape = (1.0 - smoothstep(w * 0.45, w, abs(x))) * (1.0 - smoothstep(0.45 + n2 * 0.4, 1.0, y));
        float core = (1.0 - smoothstep(0.0, w * 0.55, abs(x))) * (1.0 - smoothstep(0.1, 0.7, y)) * smoothstep(0.0, 0.12, y);
        vec3 col = mix(vec3(1.0, 0.22, 0.03), vec3(1.0, 0.58, 0.12), clamp(shape * 1.4 - y * 0.4, 0.0, 1.0));
        col = mix(col, vec3(1.0, 0.92, 0.62), core);
        gl_FragColor = vec4(col * (1.15 + core * 1.5), clamp(shape * 0.92, 0.0, 1.0));
      }`
  });
  return FLAME_MAT;
}
function flameGroup(s) {
  const g = new THREE.Group();
  const a = new THREE.Mesh(FLAME_GEO, flameMat()); a.frustumCulled = false; a.renderOrder = 7;
  const b = new THREE.Mesh(FLAME_GEO, flameMat()); b.frustumCulled = false; b.renderOrder = 7; b.scale.set(0.62, 0.7, 1); b.position.set(0.06, 0, 0.04);
  g.add(a); g.add(b); g.scale.setScalar(s || 1); g.userData.flame = true; return g;
}

export { buildFx, updateFx, FLAME_GEO, FLAME_MAT, flameMat, flameGroup };
