// Water shader.

import './terrain.js';   // load order: runs after this
import * as THREE from 'three';
import { HALF } from '../core/constants.js';
import { GU, GLSL_HGT, gfxInject } from './core.js';


/* ---------- water ---------- */
/** creek: clear running water, laid on the ground by src/gfx/creek.js. aFlow: metres across, metres along, and how white it is */
function waterMaterial(creek) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false, uniforms: u, defines: creek ? { CREEK: 1 } : {}, side: creek ? THREE.DoubleSide : THREE.FrontSide,
    vertexShader: `varying vec3 vW;
      #ifdef CREEK
      attribute vec3 aFlow; varying vec3 vF;
      #endif
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
      #ifdef CREEK
      vF = aFlow;
      #endif
      vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D uNoise; uniform sampler2D uBiome; uniform float uTime; uniform float uWet; uniform float uNight; uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform vec3 uSunCol; uniform vec3 uWSun; uniform float uWindAmp; uniform vec3 uLamp;
      varying vec3 vW;
      #ifdef CREEK
      varying vec3 vF;
      #endif
      ${GLSL_HGT}
      #include <fog_pars_fragment>
      void main(){
        vec2 p = vW.xz;
        float th = (abs(p.x) < ${HALF.toFixed(1)} && abs(p.y) < ${HALF.toFixed(1)}) ? terrainH(p) : -20.0;
        vec4 bio = texture2D(uBiome, (p + ${HALF.toFixed(1)}) / ${(HALF * 2).toFixed(1)}); float mud = bio.b, clear = bio.a;
        #ifdef CREEK
        mud = 0.0; clear = 1.0; p = vec2(vF.x, vF.y + uTime * 0.6);
        #endif
        float depth = max(vW.y - th, 0.0);
        float t = uTime;
        vec4 a = texture2D(uNoise, p * 0.035 + vec2(t * 0.012, t * 0.008));
        vec4 b = texture2D(uNoise, p * 0.09 - vec2(t * 0.017, -t * 0.011));
        vec4 cN = texture2D(uNoise, p * 0.32 + vec2(t * 0.05, t * 0.03));
        float k = 0.35 + uWindAmp * 0.25 + uWet * 0.3;
        vec3 N = normalize(vec3((a.r - 0.5) + (b.b - 0.5) + (cN.r - 0.5) * uWet * 1.4, 1.6 / k, (a.b - 0.5) + (b.r - 0.5) + (cN.b - 0.5) * uWet * 1.4));
        vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
        float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y);
        vec3 sky = mix(uSkyHor, uSkyTop, pow(clamp(Rf.y, 0.0, 1.0), 0.45));
        float light = mix(1.0, 0.28, uNight) * (1.0 - uWet * 0.25);
        vec3 shallow = vec3(0.18, 0.62, 0.6), deep = vec3(0.03, 0.2, 0.34);
        shallow = mix(shallow, vec3(0.30, 0.33, 0.20), mud); deep = mix(deep, vec3(0.10, 0.16, 0.13), mud);   // the river is brown
        shallow = mix(shallow, vec3(0.20, 0.33, 0.24), clear); deep = mix(deep, vec3(0.02, 0.10, 0.085), clear);   // the creek is clear, and green where it is deep
        vec3 col = mix(shallow, deep, smoothstep(0.0, mix(mix(8.0, 3.5, mud), 3.2, clear), depth)) * light;
        col = mix(col, sky, clamp(F * 0.85, 0.0, 1.0));
        float sd = max(dot(Rf, uWSun), 0.0);
        col += uSunCol * (pow(sd, 700.0) * 9.0 + pow(sd, 70.0) * 0.25) * (1.0 - uWet * 0.8) * (1.0 - uNight * 0.6);
        float fn = texture2D(uNoise, p * 0.4 + vec2(t * 0.04, 0.0)).g;
        float foamLine = (1.0 - smoothstep(0.0, 0.55, depth + (fn - 0.5) * 0.5)) * (0.65 + 0.35 * sin(t * 1.6 - depth * 18.0 + fn * 6.0)) * (1.0 - 0.9 * mud);   // (there are no waves on the mudflats)
        #ifdef CREEK
        foamLine *= 0.25; float run = vF.z > 1.05 ? 3.4 : 1.1;   // white water: streaks that run down the steps
        float s1 = texture2D(uNoise, vec2(vF.x * 0.42, vF.y * 0.10 + t * 0.16 * run)).r, s2 = texture2D(uNoise, vec2(vF.x * 1.3 + 0.4, vF.y * 0.22 + t * 0.27 * run)).b;
        float tear = 1.0; if (vF.z > 1.05) {   // the waterfall: ropes of white with wet rock between them, ragged at the sides
          float u = abs(vF.x) / 4.2, rope = texture2D(uNoise, vec2(vF.x * 0.09 + 0.3, t * 0.01)).r * 0.6 + texture2D(uNoise, vec2(vF.x * 0.31, vF.y * 0.03 + t * 0.08)).g * 0.55;
          tear = smoothstep(1.0, 0.72, u + (rope - 0.55) * 0.9); foamLine = clamp(0.30 + (s1 - 0.42) * 1.9 + (s2 - 0.45) * 1.5 + (rope - 0.5) * 1.1, 0.0, 1.0); col = mix(col, vec3(0.42, 0.56, 0.56) * light, 0.85);
        } else foamLine = max(foamLine, smoothstep(0.62, 0.95, vF.z * 0.62 + (s1 - 0.5) * 1.1 + (s2 - 0.5) * 0.8));
        if (vF.z < -0.5) col = mix(col, vec3(0.16, 0.50, 0.50) * light, 0.55);   // a rockpool
        #endif
        col = mix(col, vec3(0.92, 0.96, 1.0) * light, clamp(foamLine, 0.0, 1.0) * 0.85);
        if (uLamp.y > 0.0) {   // the spotlight: a cone from where you stand
          vec2 lv = vW.xz - cameraPosition.xz; float ll = length(lv), beam = uLamp.y * smoothstep(0.86, 0.985, dot(lv / max(ll, 0.01), uLamp.xz)) * smoothstep(1.5, 7.0, ll) / (1.0 + ll * ll * 0.0016);
          col += (mix(shallow, deep, smoothstep(0.0, 6.0, depth)) * 0.9 + vec3(0.10, 0.10, 0.08) + vec3(0.55) * pow(clamp(abs(N.x) + abs(N.z), 0.0, 1.0), 2.0)) * beam * 2.0;
        }
        float alpha = mix(mix(0.22, 0.10, clear), mix(0.93, 0.82, clear), smoothstep(0.0, mix(mix(4.5, 1.5, mud), 3.4, clear), depth));
        alpha = max(alpha, clamp(foamLine, 0.0, 1.0) * 0.9); alpha = mix(alpha, 1.0, F * 0.6);
        alpha = mix(alpha, 0.96, smoothstep(60.0, 200.0, dist));
        #ifdef CREEK
        if (vF.z > 1.05) alpha = mix(0.45, 0.97, foamLine) * tear; if (vF.z < -0.5) alpha = max(alpha, 0.42 * smoothstep(0.0, 0.10, depth));
        if (vW.y < th - 0.02) discard;
        #endif
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
      }`
  });
  m.uniforms.uWSun = { value: GU.fgSunDir.value };
  m.onBeforeCompile = sh => { gfxInject(sh); sh.uniforms.uWSun = m.uniforms.uWSun; };
  return m;
}

export { waterMaterial };
