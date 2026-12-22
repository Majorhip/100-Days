// Post-processing: HDR, bloom, sun shafts, colour grade; the final render.

import './life.js';   // load order: runs after this
import * as THREE from 'three';
import { lerp, sstep } from '../core/math.js';
import { GU } from './core.js';
import { G, R } from '../state.js';
import { GFXQ } from './quality.js';


/* ---------- post-processing: HDR, bloom, sun shafts, colour grading ---------- */
const PP = { on: false, w: 0, h: 0 };
const PP_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function ppMat(fs, uni, add) {
  return new THREE.ShaderMaterial({ uniforms: uni, vertexShader: PP_VS, fragmentShader: fs, depthTest: false, depthWrite: false, fog: false, transparent: !!add, blending: add ? THREE.AdditiveBlending : THREE.NoBlending });
}
function ppInit() {
  const r = R.renderer; PP.ok = r.capabilities.isWebGL2;
  if (!PP.ok) return;
  PP.hdr = !!r.extensions.get('EXT_color_buffer_float');
  PP.type = PP.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  PP.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); PP.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); PP.quad.frustumCulled = false;
  PP.scene = new THREE.Scene(); PP.scene.add(PP.quad);
  PP.bright = ppMat(`uniform sampler2D tSrc; uniform vec2 uTex; uniform float uTh; uniform float uKnee; varying vec2 vUv;
    void main(){ vec3 c = (texture2D(tSrc, vUv + uTex * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTex * vec2(0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTex * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + uTex * vec2(0.5, 0.5)).rgb) * 0.25;
      float br = max(c.r, max(c.g, c.b)); float sft = clamp(br - uTh + uKnee, 0.0, 2.0 * uKnee); sft = sft * sft / (4.0 * uKnee + 1e-4);
      gl_FragColor = vec4(min(c * max(sft, br - uTh) / max(br, 1e-4), vec3(40.0)), 1.0); }`,
    { tSrc: { value: null }, uTex: { value: new THREE.Vector2() }, uTh: { value: 1 }, uKnee: { value: 0.5 } });
  PP.down = ppMat(`uniform sampler2D tSrc; uniform vec2 uTex; varying vec2 vUv;
    void main(){ vec3 s = texture2D(tSrc, vUv).rgb * 4.0 + texture2D(tSrc, vUv - uTex).rgb + texture2D(tSrc, vUv + uTex).rgb + texture2D(tSrc, vUv + vec2(uTex.x, -uTex.y)).rgb + texture2D(tSrc, vUv - vec2(uTex.x, -uTex.y)).rgb; gl_FragColor = vec4(s / 8.0, 1.0); }`,
    { tSrc: { value: null }, uTex: { value: new THREE.Vector2() } });
  PP.up = ppMat(`uniform sampler2D tSrc; uniform vec2 uTex; uniform float uW; varying vec2 vUv;
    void main(){ vec2 h = uTex * 0.5; vec3 s = texture2D(tSrc, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture2D(tSrc, vUv + vec2(-h.x, h.y)).rgb * 2.0 + texture2D(tSrc, vUv + vec2(0.0, h.y * 2.0)).rgb + texture2D(tSrc, vUv + vec2(h.x, h.y)).rgb * 2.0
      + texture2D(tSrc, vUv + vec2(h.x * 2.0, 0.0)).rgb + texture2D(tSrc, vUv + vec2(h.x, -h.y)).rgb * 2.0 + texture2D(tSrc, vUv + vec2(0.0, -h.y * 2.0)).rgb + texture2D(tSrc, vUv + vec2(-h.x, -h.y)).rgb * 2.0;
      gl_FragColor = vec4(s / 12.0 * uW, 1.0); }`,
    { tSrc: { value: null }, uTex: { value: new THREE.Vector2() }, uW: { value: 1 } }, true);
  PP.mask = ppMat(`uniform sampler2D tSrc; uniform vec2 uSun; uniform float uAsp; varying vec2 vUv;
    void main(){ vec4 s = texture2D(tSrc, vUv); float sky = 1.0 - clamp(s.a, 0.0, 1.0); float d = length((vUv - uSun) * vec2(uAsp, 1.0));
      float l = min(dot(s.rgb, vec3(0.33)), 3.0); gl_FragColor = vec4(vec3(sky * l * (1.0 - smoothstep(0.0, 0.9, d))), 1.0); }`,
    { tSrc: { value: null }, uSun: { value: new THREE.Vector2() }, uAsp: { value: 1 } });
  PP.rays = ppMat(`uniform sampler2D tSrc; uniform vec2 uSun; varying vec2 vUv;
    void main(){ vec2 dl = (vUv - uSun) * (0.92 / 56.0); vec2 uv = vUv; float il = 1.0, sum = 0.0;
      for (int i = 0; i < 56; i++){ uv -= dl; sum += texture2D(tSrc, uv).r * il; il *= 0.962; }
      gl_FragColor = vec4(vec3(sum * 0.045), 1.0); }`,
    { tSrc: { value: null }, uSun: { value: new THREE.Vector2() } });
  PP.comp = ppMat(`uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tRays; uniform float uBloom; uniform float uRays; uniform vec3 uRayCol;
    uniform float uExp; uniform float uSat; uniform float uCon; uniform vec3 uTint; uniform vec3 uLift; uniform float uVig; uniform float uTime; uniform float uUnder; uniform float uHurt; uniform float uHdr; uniform float uHeat; uniform float uHorY; varying vec2 vUv;
    float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 shoulder(vec3 x){ vec3 k = vec3(0.78); vec3 o = k + (1.0 - k) * (1.0 - exp(-(x - k) / (1.0 - k))); return mix(x, o, step(k, x)); }
    void main(){
      vec2 uv = vUv;
      if (uUnder > 0.0) uv += vec2(sin(uv.y * 30.0 + uTime * 2.0), cos(uv.x * 26.0 + uTime * 1.7)) * 0.003 * uUnder;
      if (uHeat > 0.0) { float band = 1.0 - smoothstep(0.0, 0.07, abs(uv.y - uHorY + 0.015)); uv.x += sin(uv.y * 260.0 + uTime * 5.0) * 0.0011 * band * uHeat; uv.y += cos(uv.x * 180.0 + uTime * 4.0) * 0.0006 * band * uHeat; }
      vec3 c = texture2D(tScene, uv).rgb;
      c += texture2D(tBloom, uv).rgb * uBloom;
      c += texture2D(tRays, uv).rgb * uRayCol * uRays;
      c *= uExp * uTint;
      c = shoulder(c);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, uSat);
      c = (c - 0.5) * uCon + 0.5;
      c += uLift * (1.0 - c);
      if (uUnder > 0.0) { float dd = smoothstep(0.0, 1.0, length(vUv - 0.5)); c = mix(c, vec3(0.05, 0.28, 0.38) + c * vec3(0.2, 0.5, 0.6), 0.55 * uUnder) * (1.0 - dd * 0.4 * uUnder); }
      vec2 q = vUv - 0.5; float v = 1.0 - dot(q, q) * uVig; c *= v;
      if (uHurt > 0.0) { float e = smoothstep(0.2, 0.75, length(q * vec2(1.3, 1.0))); c = mix(c, vec3(dot(c, vec3(0.33))), uHurt * 0.55); c = mix(c, vec3(0.55, 0.02, 0.02), e * uHurt * (0.45 + 0.2 * sin(uTime * 6.0))); }
      c += (hsh(vUv * 913.7 + fract(uTime) * 37.0) - 0.5) / 160.0;
      gl_FragColor = vec4(max(c, 0.0), 1.0); }`,
    { tScene: { value: null }, tBloom: { value: null }, tRays: { value: null }, uBloom: { value: 0.6 }, uRays: { value: 0 }, uRayCol: { value: new THREE.Color(1, 0.9, 0.7) },
      uExp: { value: 1 }, uSat: { value: 1 }, uCon: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: new THREE.Vector3() }, uVig: { value: 0.9 }, uTime: GU.uTime, uUnder: { value: 0 }, uHurt: { value: 0 }, uHdr: { value: 1 }, uHeat: { value: 0 }, uHorY: { value: 0.5 } });
  PP.grade = { exp: 1, sat: 1, con: 1, tint: new THREE.Vector3(1, 1, 1), lift: new THREE.Vector3(), bloom: 0.6, rays: 0, hurt: 0 };
}
function ppResize() {
  if (!PP.ok) return;
  const v = R.renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, v.x | 0), h = Math.max(2, v.y | 0), Q = R.Q || GFXQ[3];
  const samples = Math.min(Q.msaa, R.renderer.capabilities.maxSamples || 4);
  if (PP.w === w && PP.h === h && PP.samples === samples) return;
  PP.w = w; PP.h = h; PP.samples = samples;
  const dispose = t => t && t.dispose();
  dispose(PP.rtScene); (PP.rtB || []).forEach(dispose); dispose(PP.rtM); dispose(PP.rtR);
  const opt = { format: THREE.RGBAFormat, type: PP.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false };
  if (samples > 0) { PP.rtScene = new THREE.WebGLMultisampleRenderTarget(w, h, { format: THREE.RGBAFormat, type: PP.type }); PP.rtScene.samples = samples; }
  else PP.rtScene = new THREE.WebGLRenderTarget(w, h, { format: THREE.RGBAFormat, type: PP.type });
  PP.rtB = []; let bw = w, bh = h;
  for (let i = 0; i < 6; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); PP.rtB.push(new THREE.WebGLRenderTarget(bw, bh, opt)); }
  PP.rtM = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), opt); PP.rtR = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), opt);
}
function ppPass(mat, target) { PP.quad.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(PP.scene, PP.cam); }
const _sp = new THREE.Vector3(), _cf = new THREE.Vector3();
let beat = 0;
function gfxRender() {
  const r = R.renderer;
  // the shadows are drawn afresh every second frame: that saves half their cost and nobody can see it
  r.shadowMap.autoUpdate = false; if (++beat % 2 || !R.sun.shadow.map) r.shadowMap.needsUpdate = true;
  if (!PP.on) { r.setRenderTarget(null); r.render(R.scene, R.camera); return; }
  ppResize();
  r.setRenderTarget(PP.rtScene); r.render(R.scene, R.camera);
  const src = PP.rtScene.texture, B = PP.rtB, gr = PP.grade;
  // bloom
  PP.bright.uniforms.tSrc.value = src; PP.bright.uniforms.uTex.value.set(1 / PP.w, 1 / PP.h);
  PP.bright.uniforms.uTh.value = PP.hdr ? 1.8 : 0.9; PP.bright.uniforms.uKnee.value = PP.hdr ? 0.4 : 0.08;
  ppPass(PP.bright, B[0]);
  for (let i = 1; i < B.length; i++) { PP.down.uniforms.tSrc.value = B[i - 1].texture; PP.down.uniforms.uTex.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); ppPass(PP.down, B[i]); }
  r.autoClear = false;
  for (let i = B.length - 1; i > 0; i--) { PP.up.uniforms.tSrc.value = B[i].texture; PP.up.uniforms.uTex.value.set(1 / B[i].width, 1 / B[i].height); PP.up.uniforms.uW.value = 0.85; ppPass(PP.up, B[i - 1]); }
  r.autoClear = true;
  // sun shafts
  let rays = 0;
  if ((R.Q || GFXQ[3]).rays && gr.rays > 0.01) {
    R.camera.getWorldDirection(_cf); const fd = _cf.dot(GU.fgSunDir.value);
    if (fd > 0.05) {
      _sp.copy(R.camera.position).addScaledVector(GU.fgSunDir.value, 500).project(R.camera);
      const sx = _sp.x * 0.5 + 0.5, sy = _sp.y * 0.5 + 0.5;
      rays = gr.rays * sstep(0.05, 0.45, fd) * sstep(1.6, 0.6, Math.max(Math.abs(_sp.x), Math.abs(_sp.y)));
      if (rays > 0.01) {
        PP.mask.uniforms.tSrc.value = src; PP.mask.uniforms.uSun.value.set(sx, sy); PP.mask.uniforms.uAsp.value = PP.w / PP.h; ppPass(PP.mask, PP.rtM);
        PP.rays.uniforms.tSrc.value = PP.rtM.texture; PP.rays.uniforms.uSun.value.set(sx, sy); ppPass(PP.rays, PP.rtR);
      }
    }
  }
  const u = PP.comp.uniforms;
  u.tScene.value = src; u.tBloom.value = B[0].texture; u.tRays.value = PP.rtR.texture; u.uRays.value = rays;
  u.uBloom.value = gr.bloom * (PP.hdr ? 1 : 0.6); u.uExp.value = gr.exp; u.uSat.value = gr.sat; u.uCon.value = gr.con; u.uTint.value.copy(gr.tint); u.uLift.value.copy(gr.lift);
  u.uRayCol.value.copy(GU.fgSunCol.value); u.uHurt.value = gr.hurt;
  u.uUnder.value = R.camera.position.y < R.water.position.y - 0.02 ? 1 : 0;
  R.camera.getWorldDirection(_cf); _cf.y = 0; _cf.normalize(); _sp.copy(R.camera.position).addScaledVector(_cf, 600); _sp.y = R.camera.position.y; _sp.project(R.camera);
  u.uHorY.value = _sp.y * 0.5 + 0.5; u.uHeat.value = gr.heat || 0;
  ppPass(PP.comp, null);
}
/* the colour grade drifts smoothly toward a look that suits the place, the hour and the weather */
const _gt = new THREE.Vector3(), _gl = new THREE.Vector3(), _gv = new THREE.Vector3();
function gradeUpdate(dt) {
  const gr = PP.grade, night = GU.uNight.value, wet = R.overcast || 0, h = G.hour;
  const gold = (sstep(5.4, 6.6, h) * sstep(9.0, 7.0, h)) + (sstep(16.3, 18.0, h) * sstep(20.5, 19.0, h));
  let exp = 0.96, sat = 1.0, con = 1.06, bloom = 0.7;
  _gt.set(1, 1, 1); _gl.set(0, 0, 0);
  if (R.biome === 'desert') { _gt.set(1.05, 1.0, 0.9); sat = 1.06; }
  else if (R.biome === 'snow') { _gt.set(0.95, 0.99, 1.06); sat = 0.95; exp = 0.97; }
  else { _gt.set(1.0, 1.0, 0.96); sat = 0.95; }
  _gt.lerp(_gv.set(1.07, 0.98, 0.88), gold * 0.75); con += gold * 0.05; sat += gold * 0.06;
  _gt.lerp(_gv.set(0.84, 0.92, 1.16), night); sat = lerp(sat, 0.8, night); _gl.set(0.0, 0.012, 0.03).multiplyScalar(night); bloom += night * 0.25;
  sat *= 1 - wet * 0.2; con -= wet * 0.03;
  const hurt = G.p && R.started && G.p.hp < 30 ? (30 - G.p.hp) / 30 : 0;
  const k = Math.min(1, dt * 0.8);
  gr.exp = lerp(gr.exp, exp, k); gr.sat = lerp(gr.sat, sat, k); gr.con = lerp(gr.con, con, k); gr.tint.lerp(_gt, k); gr.lift.lerp(_gl, k); gr.bloom = lerp(gr.bloom, bloom, k);
  gr.rays = lerp(gr.rays, (1 - night) * (0.35 + gold * 0.75) * (1 - wet * 0.7), k);
  gr.heat = lerp(gr.heat || 0, R.biome === 'desert' ? sstep(9, 12, h) * sstep(18, 15.5, h) * (1 - wet) : 0, Math.min(1, dt * 0.5)); gr.hurt = lerp(gr.hurt, hurt, Math.min(1, dt * 3));
}

export { PP, PP_VS, ppMat, ppInit, ppResize, ppPass, _sp, _cf, gfxRender, _gt, _gl, _gv, gradeUpdate };
