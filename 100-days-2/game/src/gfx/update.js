// Per-frame graphics update and the pool of fire/torch lights.

import './post.js';   // load order: runs after this
import * as THREE from 'three';
import { clamp, lerp, dist2 } from '../core/math.js';
import { GU, MAT_GLOW } from './core.js';
import { G, R } from '../state.js';
import { GFXQ } from './quality.js';
import { GFX } from './textures.js';
import { gfxStampGrass } from './terrain.js';
import { updateLife } from './life.js';
import { PP, gradeUpdate } from './post.js';
import { toast } from '../ui/hud.js';
import { saveSettings } from '../save.js';
import { setQuality } from '../boot.js';


/* ---------- lights: a fixed pool (no shader rebuilds), the nearest campfire can cast shadows on Ultra ---------- */
function gfxLightPool(n, fireShadow) {
  for (const L of R.lightPool) { R.scene.remove(L); if (L.shadow && L.shadow.map) L.shadow.map.dispose(); }
  R.lightPool.length = 0;
  for (let i = 0; i < n; i++) {
    const L = new THREE.PointLight(0xff9a48, 0, 22, 1.7); L.userData.base = 1; L.userData.on = false; L.position.set(0, -50, 0);
    if (i === 0 && fireShadow) { L.castShadow = true; L.shadow.mapSize.set(512, 512); L.shadow.bias = -0.004; L.shadow.camera.near = 0.3; L.shadow.camera.far = 28; }
    R.scene.add(L); R.lightPool.push(L);
  }
}

/* ---------- per-frame graphics update ---------- */
function gfxUpdate(dt) {
  GU.uTime.value = R.t; GU.uCamPos.value.copy(R.camera.position);
  const storm = G.weather === 'storm', rain = G.weather === 'rain', night = GU.uNight.value, forest = R.biome === 'forest', desert = R.biome === 'desert';
  const wa = (storm ? 2.3 : rain ? 1.2 : G.weather === 'cloudy' ? 0.75 : 0.45) + (desert ? 0.25 : 0) + (R.biome === 'snow' ? 0.3 : 0) + (R.gale || 0) * 2.2;   // (R.gale: the cyclone)
  GU.uWindAmp.value = lerp(GU.uWindAmp.value, wa * (0.85 + 0.15 * Math.sin(R.t * 0.21)), Math.min(1, dt * 0.4));
  const wd = 0.45 + Math.sin(R.t * 0.013) * 0.7; GU.uWind.value.set(Math.cos(wd), 0, Math.sin(wd));
  GU.uPlayer.value.set(G.p.x, G.p.y, G.p.z);
  const wetT = (rain || storm) && R.biome !== 'snow' ? 1 : 0;
  GU.uWet.value = clamp(GU.uWet.value + (wetT ? dt / 25 : -dt / 120), 0, 1);
  if (GFX.noGrassDirty) gfxStampGrass();
  const Q = R.Q || GFXQ[3];
  // ambient particles
  const vis = (m, on, op) => { m.visible = on && op > 0.01; if (m.visible) m.material.uniforms.uOp.value = op; };
  vis(R.fireflies, forest && Q.part > 0.5, night * (1 - (R.overcast || 0)) * 1.0);
  vis(R.motes, forest, (1 - night) * (1 - (R.overcast || 0)) * 0.45);
  vis(R.dust, desert, (1 - night * 0.6) * 0.45 * GU.uWindAmp.value);
  R.fireflies.geometry.setDrawRange(0, Math.floor(R.fireflies.userData.n * Q.part));
  R.motes.geometry.setDrawRange(0, Math.floor(R.motes.userData.n * Q.part));
  R.dust.geometry.setDrawRange(0, Math.floor(R.dust.userData.n * Q.part));
  // glowing things
  MAT_GLOW.emissiveIntensity = 0.75 + 0.35 * Math.sin(R.t * 1.7) + night * 1.3;
  // fires for embers
  const src = GFX.fireSrc || (GFX.fireSrc = []); src.length = 0;
  for (const s of G.structures) if ((s.k === 'campfire' && s.d.lit) || s.k === 'torchpost') { const d = dist2(s.x, s.z, G.p.x, G.p.z); if (d < 45) src.push({ x: s.x, y: s.y + (s.k === 'torchpost' ? 2.2 : 0.4), z: s.z, d, big: s.k === 'campfire' }); }
  updateLife(dt);
  if (PP.on) gradeUpdate(dt);
  // automatic step-down if the computer is struggling (only until the player picks a setting;
  // Settings -> Graphics -> Auto turns it back on). It keeps stepping down to Low if it must.
  if (R.started && !R.panel && !R.sleeping && !R.gfxManual && !R.gfxTuned && R.quality > 1) {
    GFX.fpsT = (GFX.fpsT || 0) + dt; if (GFX.fpsT > 4) GFX.fpsN = (GFX.fpsN || 0) + 1;
    if (GFX.fpsT > 14) {
      const fps = GFX.fpsN / (GFX.fpsT - 4); GFX.fpsT = 0; GFX.fpsN = 0;
      if (fps < 30) { setQuality(R.quality - 1); saveSettings(); toast('🖥️ Graphics set to <b>' + GFXQ[R.quality].n + '</b> so the game runs smoothly. You can change this in Settings.', 'tip', 7000); }
      else R.gfxTuned = true;
    }
  } else if (R.panel || R.sleeping) { GFX.fpsT = 0; GFX.fpsN = 0; }
}

export { gfxLightPool, gfxUpdate };
