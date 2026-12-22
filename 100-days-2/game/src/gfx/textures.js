// Generated textures and shared graphics state (GFX).

import './quality.js';   // load order: runs after this
import * as THREE from 'three';
import { lerp } from '../core/math.js';


/* ---------- procedural textures ---------- */
function makeNoiseTex() {
  const S = 256, data = new Uint8Array(S * S * 4), lat = {};
  let seed = 9173;
  const latt = P => { if (lat[P]) return lat[P]; const a = new Float32Array(P * P); for (let i = 0; i < a.length; i++) { seed = (seed * 16807) % 2147483647; a[i] = seed / 2147483647; } return (lat[P] = a); };
  const vn = (P, x, y) => {
    const a = latt(P), ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const g = (i, j) => a[(((j % P) + P) % P) * P + (((i % P) + P) % P)];
    return lerp(lerp(g(ix, iy), g(ix + 1, iy), ux), lerp(g(ix, iy + 1), g(ix + 1, iy + 1), ux), uy);
  };
  const fb = (u, v, P0, oct) => { let s = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { const P = P0 << o; s += a * vn(P, u * P, v * P); n += a; a *= 0.5; } return s / n; };
  // tileable cellular noise for caustics / sparkle
  const CN = 10, pts = []; for (let i = 0; i < CN * CN; i++) { seed = (seed * 16807) % 2147483647; const r1 = seed / 2147483647; seed = (seed * 16807) % 2147483647; pts.push([r1, seed / 2147483647]); }
  const cell = (u, v) => {
    const x = u * CN, y = v * CN, ix = Math.floor(x), iy = Math.floor(y); let best = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = ix + i, cy = iy + j, p = pts[(((cy % CN) + CN) % CN) * CN + (((cx % CN) + CN) % CN)]; const d = Math.hypot(cx + p[0] - x, cy + p[1] - y); if (d < best) best = d; }
    return Math.min(1, best);
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    data[i] = fb(u, v, 16, 3) * 255; data[i + 1] = fb(u, v, 4, 4) * 255; data[i + 2] = fb(u, v, 8, 3) * 255; data[i + 3] = cell(u, v) * 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function makeSoftTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
}
const GFX = { noGrassDirty: true };

export { makeNoiseTex, makeSoftTex, GFX };
