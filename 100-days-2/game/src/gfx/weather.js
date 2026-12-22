// Rain, snow and lightning.

import './sky.js';   // load order: runs after this
import * as THREE from 'three';
import { TAU, lerp, rnd } from '../core/math.js';
import { GU, GLSL_HGT } from './core.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { heightAt } from '../world/terrain.js';
import { waterLevel } from '../world/sea.js';
import { GFXQ } from './quality.js';
import { GFX } from './textures.js';
import { uiFlash } from '../ui/hud.js';


/* ---------- GPU particle fields that wrap around the camera (rain, snow, fireflies, pollen, dust) ---------- */
function rainField(n) {
  const base = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position);
  const p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = rnd(40); p[i * 3 + 1] = rnd(30); p[i * 3 + 2] = rnd(40); r[i] = rnd(); }
  g.setAttribute('aPos', new THREE.InstancedBufferAttribute(p, 3)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 1)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uBox: { value: new THREE.Vector3(40, 30, 40) }, uVel: { value: new THREE.Vector3(2, -26, 1) }, uCol: { value: new THREE.Color(0.7, 0.75, 0.85) }, uOp: { value: 0.35 } },
    vertexShader: `attribute vec3 aPos; attribute float aR; uniform vec3 uBox; uniform vec3 uVel; uniform float uTime; varying float vA; varying float vX;
      void main(){ vec3 p = aPos + uVel * uTime * (0.85 + 0.3 * aR); vec3 org = cameraPosition - uBox * 0.5; vec3 wp = org + mod(p - org, uBox);
        vec3 dir = normalize(uVel), toC = normalize(cameraPosition - wp), side = normalize(cross(dir, toC));
        wp += side * position.x * 0.018 + dir * position.y * 0.75;
        float d = length(wp - cameraPosition); vA = (1.0 - smoothstep(8.0, 19.0, d)) * smoothstep(0.4, 1.5, d); vX = position.x;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
    fragmentShader: 'uniform vec3 uCol; uniform float uOp; varying float vA; varying float vX; void main(){ gl_FragColor = vec4(uCol, uOp * vA * (1.0 - abs(vX) * 1.6)); }'
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.userData.n = n; return mesh;
}
function pointField(n, o) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { p[i * 3] = rnd(o.box[0]); p[i * 3 + 1] = rnd(o.box[1]); p[i * 3 + 2] = rnd(o.box[2]); for (let k = 0; k < 4; k++) r[i * 4 + k] = rnd(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uBox: { value: new THREE.Vector3().fromArray(o.box) }, uVel: { value: new THREE.Vector3().fromArray(o.vel) }, uSwirl: { value: o.swirl || 0 }, uSize: { value: o.size }, uPx: GFX.uPx,
      uCol: { value: o.col.clone() }, uOp: { value: o.op === undefined ? 1 : o.op }, uBlink: { value: o.blink || 0 }, uGround: { value: o.ground ? 1 : 0 } },
    vertexShader: `attribute vec4 aR; uniform vec3 uBox; uniform vec3 uVel; uniform float uSwirl; uniform float uSize; uniform float uPx; uniform float uTime; uniform float uGround; varying float vA; varying vec4 vR;
      ${GLSL_HGT}
      void main(){
        vec3 p = position + uVel * uTime * (0.7 + 0.6 * aR.x) + uSwirl * vec3(sin(uTime * 0.5 + aR.y * 40.0), 0.6 * sin(uTime * 0.7 + aR.z * 30.0), cos(uTime * 0.45 + aR.w * 50.0));
        vec3 org = cameraPosition - uBox * 0.5; vec3 wp = org + mod(p - org, uBox);
        if (uGround > 0.5) wp.y = terrainH(wp.xz) + 0.2 + mod(p.y, uBox.y);
        vec4 mv = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mv;
        float d = length(wp - cameraPosition); vA = (1.0 - smoothstep(uBox.x * 0.32, uBox.x * 0.5, d)) * smoothstep(0.25, 1.0, d); vR = aR;
        gl_PointSize = clamp(uSize * (0.5 + aR.w) * uPx / max(-mv.z, 0.1), 0.0, 64.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uOp; uniform float uBlink; uniform float uTime; varying float vA; varying vec4 vR;
      void main(){ float r = length(gl_PointCoord - 0.5); float a = (1.0 - smoothstep(0.08, 0.5, r));
        float bl = mix(1.0, pow(0.5 + 0.5 * sin(uTime * (1.2 + vR.y * 2.0) + vR.x * 40.0), 5.0), uBlink);
        gl_FragColor = vec4(uCol * (0.8 + 0.4 * vR.z) * bl, a * vA * uOp * bl); }`
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; pts.userData.n = n; return pts;
}
function buildPrecip(scene) {
  GFX.uPx = { value: 400 };
  R.rain = rainField(9000); R.rain.visible = false; scene.add(R.rain);
  R.snow = pointField(7000, { box: [44, 26, 44], vel: [0.6, -1.6, 0.25], swirl: 0.9, size: 0.09, col: new THREE.Color(1, 1, 1), op: 0.95 }); R.snow.visible = false; scene.add(R.snow);
  R.fireflies = pointField(260, { box: [70, 3.5, 70], vel: [0, 0, 0], swirl: 1.4, size: 0.11, col: new THREE.Color(2.6, 3.4, 1.1), add: true, blink: 1, ground: true }); scene.add(R.fireflies);
  R.motes = pointField(220, { box: [18, 2.5, 18], vel: [0.2, 0.03, 0.08], swirl: 0.7, size: 0.014, col: new THREE.Color(1.2, 1.15, 0.9), op: 0.3, add: true, ground: true }); scene.add(R.motes);
  R.dust = pointField(1400, { box: [40, 1.2, 40], vel: [5.5, 0.1, 1.8], swirl: 0.3, size: 0.045, col: new THREE.Color(0.8, 0.66, 0.48), op: 0.3, ground: true }); scene.add(R.dust);
  // lightning bolt
  R.bolt = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color(6, 6, 8), fog: false, transparent: true }));
  R.bolt.frustumCulled = false; R.bolt.visible = false; scene.add(R.bolt);
}
function makeBolt() {
  const cam = R.camera.position, a = rnd(TAU), d = rnd(140, 320), x0 = cam.x + Math.cos(a) * d, z0 = cam.z + Math.sin(a) * d, gy = Math.max(waterLevel(x0, z0), heightAt(x0, z0));
  const pts = []; const branch = (x, y, z, len, depth) => {
    let px = x, py = y, pz = z; const steps = Math.floor(len / 9);
    for (let i = 0; i < steps && py > gy; i++) { const nx = px + rnd(-7, 7), ny = py - rnd(6, 12), nz = pz + rnd(-7, 7); pts.push(px, py, pz, nx, ny, nz); if (depth < 2 && Math.random() < 0.18) branch(nx, ny, nz, len * 0.35, depth + 1); px = nx; py = ny; pz = nz; }
  };
  branch(x0, 160, z0, 170, 0);
  R.bolt.geometry.dispose(); R.bolt.geometry = new THREE.BufferGeometry(); R.bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  R.bolt.visible = true; R.boltT = 0.32;
}
function updatePrecip(dt) {
  const wet = G.weather === 'rain' || G.weather === 'storm', inSnow = R.biome === 'snow', storm = G.weather === 'storm', Q = R.Q || GFXQ[3];
  R.overcast = lerp(R.overcast || 0, wet ? 1 : G.weather === 'cloudy' ? 0.45 : 0, Math.min(1, dt * 0.5));
  R.rain.visible = wet && !inSnow && !R.indoors; R.snow.visible = inSnow;
  R.rain.geometry.instanceCount = Math.floor(R.rain.userData.n * Q.part * (storm ? 1 : 0.6));
  R.rain.material.uniforms.uVel.value.set(GU.uWind.value.x * (storm ? 9 + 12 * (R.gale || 0) : 3), storm ? -32 : -25, GU.uWind.value.z * (storm ? 9 + 12 * (R.gale || 0) : 3));
  R.rain.material.uniforms.uCol.value.copy(GU.uSkyHor.value).multiplyScalar(0.85).addScalar(0.12);
  R.snow.geometry.setDrawRange(0, Math.floor(R.snow.userData.n * Q.part * (wet ? 1 : 0.45)));
  R.snow.material.uniforms.uVel.value.set(0.6 + GU.uWind.value.x * (wet ? 3 : 1), wet ? -2.6 : -1.5, GU.uWind.value.z * (wet ? 3 : 1));
  R.snow.material.uniforms.uCol.value.setScalar(lerp(1.0, 0.35, GU.uNight.value));
  if (G.weather === 'storm' && !R.sleeping && Math.random() < dt * (0.09)) { R.flashT = 0.28; makeBolt(); setTimeout(() => sfx('thunder'), 300 + Math.random() * 1500); uiFlash('#fff', 0.35); }
  if (R.boltT > 0) { R.boltT -= dt; R.bolt.material.opacity = Math.random() > 0.3 ? 1 : 0.25; if (R.boltT <= 0) R.bolt.visible = false; }
}

export { rainField, pointField, buildPrecip, makeBolt, updatePrecip };
