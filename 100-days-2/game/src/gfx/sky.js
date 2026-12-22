// Shader sky, sun, moon, stars and lighting through the day.

import './water.js';   // load order: runs after this
import * as THREE from 'three';
import { clamp, lerp, sstep } from '../core/math.js';
import { GU } from './core.js';
import { G, R } from '../state.js';
import { heightAt } from '../world/terrain.js';
import { SEA_FLOOR, seaLevel } from '../world/sea.js';
import { SKY_KEYS, _c1, _c2, nightAmount } from '../world/sky.js';
import { GFXQ } from './quality.js';
import { makeNoiseTex } from './textures.js';


/* ---------- sky: gradient, sun and moon, clouds that thicken with weather, stars, milky way, aurora ---------- */
function buildSky(scene) {
  GU.uNoise.value = GU.uNoise.value || makeNoiseTex();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, glow: { value: 1 },
      moonDir: { value: new THREE.Vector3(0, -1, 0) }, uCloud: { value: 0.2 }, uAurora: { value: 0 }, uMoonC: { value: new THREE.Color(0.6, 0.7, 1) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position,1.0)).xyww; }',   // .xyww: as far away as can be, so it can be painted last
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float glow; uniform vec3 moonDir; uniform float uCloud; uniform float uAurora; uniform vec3 uMoonC;
      uniform float uNight; uniform float uTime; uniform sampler2D uNoise; varying vec3 vD;
      float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float cfbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * texture2D(uNoise, p).g; p = p * 2.07 + vec2(0.13, 0.29); a *= 0.5; } return s / 0.9375; }
      void main(){
        vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(hor, top, pow(h, 0.45));
        c = mix(c, hor * 0.82, (1.0 - smoothstep(-0.3, 0.0, d.y)));
        float s = max(dot(d, sunDir), 0.0);
        float stars = 0.0;
        if (uNight > 0.01 && d.y > -0.05) {
          vec3 sp = d * 230.0, cell = floor(sp); float r = hash3(cell);
          vec3 f = fract(sp) - 0.5 - (vec3(hash3(cell + 7.1), hash3(cell + 3.7), hash3(cell + 1.3)) - 0.5) * 0.5;
          float mw = exp(-pow(dot(d, normalize(vec3(0.35, 0.3, -0.88))), 2.0) * 12.0);
          float thr = 0.972 - mw * 0.025, tw = 0.6 + 0.4 * sin(uTime * (1.5 + r * 4.0) + r * 70.0);
          stars = step(thr, r) * (1.0 - smoothstep(0.0, 0.24, length(f))) * tw * (0.5 + 2.2 * (r - thr) / (1.0 - thr));
          vec3 mwc = vec3(0.5, 0.55, 0.85) * mw * (0.2 + 0.6 * texture2D(uNoise, d.xz * 1.1 + d.y * 0.7).g) * 0.32;
          c += (vec3(0.95, 0.97, 1.1) * stars * 1.5 + mwc) * uNight * smoothstep(-0.02, 0.18, d.y);
        }
        if (uAurora > 0.01 && d.y > 0.0) {
          float az = atan(d.x, -d.z), el = asin(d.y);
          vec3 ac = vec3(0.0);
          for (int i = 0; i < 2; i++) {
            float fi = float(i);
            float base = 0.16 + fi * 0.07 + 0.09 * (texture2D(uNoise, vec2(az * 0.12 + uTime * 0.0035 + fi * 0.37, 0.3 + fi * 0.2)).g - 0.5) * 2.0;
            float up = el - base;
            float curtain = smoothstep(-0.015, 0.012, up) * exp(-max(up, 0.0) * (6.0 + fi * 3.0));
            float rays = texture2D(uNoise, vec2(az * 1.6 + fi * 0.5 + uTime * 0.006, 0.1)).r;
            rays = 0.35 + 0.65 * pow(rays, 2.0) * (0.6 + 0.4 * sin(az * 30.0 + uTime * 0.5 + fi));
            vec3 colA = mix(vec3(0.08, 1.0, 0.55), vec3(0.65, 0.25, 1.0), clamp(up * 4.0, 0.0, 1.0));
            ac += colA * curtain * rays * (1.0 - fi * 0.35);
          }
          float north = (1.0 - smoothstep(-0.55, 0.25, d.z));
          c += ac * north * uAurora * uNight * 1.3;
        }
        if (uNight > 0.3 && d.y > 0.15) {
          float st = uTime / 7.0, seg = floor(st), fr = fract(st);
          float h1 = hash3(vec3(seg, 1.7, 3.1)), h2 = hash3(vec3(seg, 5.3, 0.9)), h3 = hash3(vec3(seg, 2.2, 7.7));
          if (h3 > 0.35 && fr < 0.1) {
            vec2 sp = d.xz / (d.y + 1.0);
            vec2 p0 = vec2(h1 - 0.5, h2 - 0.5) * 0.9, dir = normalize(vec2(h2 - 0.4, -0.6 - h1 * 0.4));
            vec2 head = p0 + dir * (fr / 0.1) * 0.35;
            vec2 pa = sp - head; float along = clamp(dot(pa, -dir), 0.0, 0.12); float dd = length(pa + dir * along);
            float ss = (1.0 - smoothstep(0.0, 0.0025, dd)) * (1.0 - along / 0.12) * sin(fr / 0.1 * 3.14159);
            c += vec3(1.6, 1.7, 2.0) * ss * uNight;
          }
        }
        float cl = 0.0;
        if (d.y > 0.0) {
          vec2 cp = d.xz / (d.y + 0.1) * 0.06 + uTime * vec2(0.0016, 0.0006);
          float n = cfbm(cp);
          float cov = mix(0.6, 0.18, uCloud);
          cl = smoothstep(cov, cov + 0.2, n) * smoothstep(0.0, 0.16, d.y);
          float n2 = cfbm(cp + sunDir.xz * 0.012);
          float lit = clamp(0.62 + (n - n2) * 5.0, 0.0, 1.0);
          float gold = 1.0 - smoothstep(0.0, 0.45, sunDir.y);
          vec3 cDay = mix(vec3(0.6, 0.64, 0.72), vec3(1.03), lit);
          cDay = mix(cDay, cDay * sunCol * 1.15, gold * 0.75);
          vec3 cNight = vec3(0.06, 0.07, 0.12) + vec3(0.1, 0.12, 0.18) * lit;
          vec3 cc = mix(cDay, cNight, uNight);
          cc = mix(cc, cc * vec3(0.5, 0.53, 0.58), uCloud * uCloud);
          cc += sunCol * pow(s, 10.0) * (1.0 - smoothstep(0.3, 0.9, cl)) * 1.4 * (1.0 - uNight);
          cc += uMoonC * pow(max(dot(d, moonDir), 0.0), 10.0) * 0.35 * uNight * (1.0 - cl);
          c = mix(c, cc, cl * 0.96);
        }
        float disc = smoothstep(0.99935, 0.99972, s);
        c += sunCol * (disc * 9.0 * (1.0 - cl) + pow(s, 220.0) * 0.7 * (1.0 - cl * 0.7) + pow(s, 12.0) * 0.18 + pow(s, 3.0) * 0.05) * glow;
        float m = max(dot(d, moonDir), 0.0);
        c += uMoonC * (pow(m, 90.0) * 0.4 + pow(m, 14.0) * 0.07) * uNight * (1.0 - cl * 0.6);
        gl_FragColor = vec4(c, cl);
      }`
  });
  R.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), mat); R.sky.frustumCulled = false; R.sky.renderOrder = 5; scene.add(R.sky);   // (was -10) the last solid thing, so hidden sky costs nothing
  R.stars = null; R.clouds = [];
  R.moon = new THREE.Mesh(new THREE.SphereGeometry(26, 20, 14), new THREE.MeshBasicMaterial({ color: 0xe8ecff, fog: false })); R.moon.renderOrder = -9; scene.add(R.moon);
  R.hemi = new THREE.HemisphereLight(0xbfd9ff, 0x4a5a3a, 0.7); scene.add(R.hemi);
  R.sun = new THREE.DirectionalLight(0xffffff, 1); R.sun.castShadow = true;
  const sc = R.sun.shadow.camera; sc.left = -75; sc.right = 75; sc.top = 75; sc.bottom = -75; sc.near = 10; sc.far = 460;
  R.sun.shadow.mapSize.set(2048, 2048); R.sun.shadow.bias = -0.00045; R.sun.shadow.normalBias = 0.3;
  scene.add(R.sun); scene.add(R.sun.target);
  R.flash = new THREE.AmbientLight(0xcfe0ff, 0); scene.add(R.flash);
  scene.fog = new THREE.Fog(0xc6e6ff, 70, 420);
}
const _sunDir = new THREE.Vector3(), _shR = new THREE.Vector3(), _shU = new THREE.Vector3(), _shC = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0);
function updateSky(dt) {
  const h = G.hour; let i = 0; while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1][0] <= h) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), u = R.sky.material.uniforms;
  const wet = R.overcast || 0, snowB = R.biome === 'snow' ? 0.35 : 0, night = nightAmount();
  const Q = R.Q || GFXQ[3];
  u.top.value.copy(_c1.set(a[1])).lerp(_c2.set(b[1]), t).lerp(_c2.set(night > 0.5 ? 0x0c1020 : 0x6f7f90), wet * 0.85);
  u.hor.value.copy(_c1.set(a[2])).lerp(_c2.set(b[2]), t).lerp(_c2.set(night > 0.5 ? 0x1a2030 : 0xa4adb6), wet * 0.9).lerp(_c2.set(0xe8f0f8), snowB * (1 - night));
  u.sunCol.value.copy(_c1.set(a[3])).lerp(_c2.set(b[3]), t); u.glow.value = 1 - wet * 0.9;
  const dayT = (h - 6) / 14, isDay = h >= 5.6 && h <= 20.4;
  let ang = isDay ? clamp(dayT, -0.03, 1.03) * Math.PI : ((h >= 20.4 ? h - 20.4 : h + 3.6) / 9.2) * Math.PI;
  _sunDir.set(Math.cos(ang), Math.sin(ang) * 0.92 + 0.08, 0.35).normalize();
  u.sunDir.value.copy(isDay ? _sunDir : _sunDir.clone().negate().setY(-0.5).normalize());
  if (isDay) u.moonDir.value.set(0, -1, 0); else u.moonDir.value.copy(_sunDir);
  u.uCloud.value = clamp(0.18 + wet * 0.95, 0, 1);
  GU.uCloudCov.value = u.uCloud.value; GU.uCloudSh.value = (isDay ? 0.34 : 0.12) * (1 - sstep(0.55, 0.95, wet)) * sstep(0.02, 0.2, _sunDir.y + (isDay ? 0 : 1));
  u.uAurora.value = 0;   // no northern lights this far north of anywhere cold
  u.uMoonC.value.set(0x9ab0ff);
  R.moon.visible = !isDay; R.moon.position.copy(R.camera.position).addScaledVector(_sunDir, 800);
  R.moon.material.color.setRGB(1.7, 1.75, 1.9);
  R.sky.position.copy(R.camera.position);
  const inten = lerp(a[4], b[4], t) * (1 - wet * 0.45), amb = lerp(a[5], b[5], t) * (1 - wet * 0.2);
  R.sun.color.copy(u.sunCol.value); R.sun.intensity = inten;
  R.hemi.intensity = amb; R.hemi.color.copy(u.top.value).lerp(_c2.set(0xffffff), 0.55); R.hemi.groundColor.copy(u.hor.value).multiplyScalar(0.55);
  R.scene.fog.color.copy(u.hor.value);
  const fogFar = (R.biome === 'snow' ? 230 : R.biome === 'desert' ? 460 : 640) * Q.fog;
  R.scene.fog.far = lerp(R.scene.fog.far, fogFar * (1 - wet * 0.45) * (1 - night * 0.25), Math.min(1, dt * 0.6));
  R.scene.fog.near = R.scene.fog.far * 0.14;
  // shared shader values
  const gold = isDay ? 1 - sstep(0.0, 0.5, _sunDir.y) : 0;
  GU.uSkyTop.value.copy(u.top.value); GU.uSkyHor.value.copy(u.hor.value);
  GU.uSunCol.value.copy(u.sunCol.value).multiplyScalar(isDay ? inten : inten * 0.6);
  GU.uNight.value = night;
  GU.fgSunDir.value.copy(_sunDir);
  GU.fgSunCol.value.copy(u.hor.value).lerp(u.sunCol.value, 0.65).multiplyScalar(isDay ? 1.15 : 0.6);
  GU.fgSunStr.value = (isDay ? 0.35 + gold * 0.55 : 0.25) * (1 - wet * 0.8);
  const mist = R.biome === 'forest' ? sstep(4.6, 6.2, h) * sstep(9.5, 7.2, h) : 0;
  GU.fgH.value.set(1.5, 0.22, mist * 0.55 + wet * 0.12 + night * 0.06);
  // sun / moon shadow: centred a little ahead of the player, snapped to shadow texels so edges never shimmer
  const ext = R.shExt || 75, cam = R.camera.position;
  _shC.set(cam.x - Math.sin(G.p.yaw) * ext * 0.3, 0, cam.z - Math.cos(G.p.yaw) * ext * 0.3); _shC.y = heightAt(_shC.x, _shC.z);
  _shR.crossVectors(_UP, _sunDir).normalize(); _shU.crossVectors(_sunDir, _shR);
  const tex = 2 * ext / R.sun.shadow.mapSize.x;
  const pa = Math.round(_shC.dot(_shR) / tex) * tex, pb = Math.round(_shC.dot(_shU) / tex) * tex, pc = _shC.dot(_sunDir);
  R.sun.target.position.copy(_shR).multiplyScalar(pa).addScaledVector(_shU, pb).addScaledVector(_sunDir, pc);
  R.sun.position.copy(R.sun.target.position).addScaledVector(_sunDir, 230);
  R.water.position.set(R.camera.position.x, seaLevel() + Math.sin(R.t * 0.7) * 0.05, R.camera.position.z);   // the sheet of water follows you
  R.seaFloor.position.set(R.camera.position.x, SEA_FLOOR, R.camera.position.z); GU.uSea.value = R.water.position.y;
  if (R.flashT > 0) { R.flashT -= dt; R.flash.intensity = R.flashT > 0 ? (Math.random() > 0.4 ? 1.6 : 0.5) : 0; }
}

export { buildSky, _sunDir, _shR, _shU, _shC, _UP, updateSky };
