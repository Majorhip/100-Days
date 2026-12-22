// Structures over time: fuel burn, new day, nearest flame, per-frame update.

import './use.js';   // load order: runs after this
import { dist2 } from '../core/math.js';
import { G, R } from '../state.js';
import { biomeAt } from '../world/terrain.js';
import { nightAmount, puff } from '../world/sky.js';
import { isRoofed, douse } from './use.js';
import { toast } from '../ui/hud.js';
import { smokeStep } from '../game/camp.js';

/** all time-based structure logic, in game hours (also used while sleeping) */
function structuresStep(gh) {
  const wet = G.weather === 'rain' || G.weather === 'storm';
  for (const s of G.structures) {
    if (s.k === 'campfire' && s.d.lit) {
      s.d.fuel -= gh; if (s.d.fuel <= 0) { s.d.fuel = 0; douse(s, '🔥 Your campfire burned out.'); R.report.fireOut = true; }
      else if (wet && !isRoofed(s.x, s.z) && biomeAt(s.x, s.z) !== 'snow') { douse(s, '🌧️ The rain put out your campfire! Build a roof over it.'); R.report.fireRain = true; }
    }
    if (s.k === 'collector' && wet) s.d.water = Math.min(10, s.d.water + gh * 1.5);
    if (s.k === 'tank' && wet) s.d.water = Math.min(30, s.d.water + gh * 4);   // (a tin roof and a funnel catch more)
    if (s.k === 'smokehouse' && smokeStep(s.d, gh)) { R.report.smoked = true; if (!R.sleeping) toast('💨 <b>Your smoked fish is ready.</b>', 'ok', 5000); }
  }
}
function structuresNewDay() {
  for (const s of G.structures) {
    if (s.k === 'garden') { s.d.berries = Math.min(8, s.d.berries + 4); s._g.userData.berries.visible = true; }
    if (s.k === 'collector') s.d.water = Math.min(10, s.d.water + 2);
    if (s.k === 'tank') s.d.water = Math.min(30, s.d.water + 3);
  }
}
/** nearest lit fire or torch post: used for warmth and lights */
function nearestFlame(x, z, maxD, firesOnly) {
  let best = null, bd = maxD;
  for (const s of G.structures) {
    if (!((s.k === 'campfire' && s.d.lit) || (!firesOnly && s.k === 'torchpost'))) continue;
    const d = dist2(s.x, s.z, x, z); if (d < bd) { bd = d; best = s; }
  }
  return best ? { s: best, d: bd } : null;
}
function updateStructures(dt) {
  const p = G.p;
  // shelter + warmth sources around the player
  let sh = isRoofed(p.x, p.z) || !!R.indoors;
  if (!sh) for (const s of G.structures) if (s.k === 'shelter' && dist2(s.x, s.z, p.x, p.z) < 2.3) { sh = true; break; }
 
  R.sheltered = sh;
  const nf = nearestFlame(p.x, p.z, 10, true); R.nearFire = nf ? nf.s : null; R.nearFireDist = nf ? nf.d : 99;
  // flame flicker + up to 3 real lights on the closest flames
  R.lightT = (R.lightT || 0) - dt;
  if (R.lightT <= 0) {
    R.lightT = 0.5; const src = [];
    for (const s of G.structures) if ((s.k === 'campfire' && s.d.lit) || s.k === 'torchpost') src.push({ x: s.x, y: s.y + (s.k === 'torchpost' ? 2.3 : 1), z: s.z, d: dist2(s.x, s.z, p.x, p.z), big: s.k === 'campfire' });
    for (const l of R.lamps || []) { const d = dist2(l.x, l.z, p.x, p.z); if (d < 12 || nightAmount() > 0.15) src.push({ ...l, d, big: false }); }   // the town's lamps: by day only the one you stand at, so faces under the roof can be seen
    src.sort((a, b) => a.d - b.d);
    R.lightPool.forEach((L, i) => { const s = src[i]; if (s && s.d < 70) { L.userData.on = true; L.position.set(s.x, s.y, s.z); L.userData.base = s.big ? 1.5 : 1.0; L.distance = s.big ? 26 : 18; } else L.userData.on = false; });
  }
  const fl = 1 + Math.sin(R.t * 19) * 0.08 + Math.sin(R.t * 7.3) * 0.08;
  for (const L of R.lightPool) L.intensity = L.userData.on ? L.userData.base * fl * (0.35 + nightAmount() * 0.75) : 0;
  for (const s of G.structures) {
    const f = s._g.userData.flame; if (f && f.visible) { const k = s.k === 'campfire' ? 1.9 : 0.9; f.scale.set(k * (1 + Math.sin(R.t * 21 + s.id) * 0.1), k * (1 + Math.sin(R.t * 15 + s.id * 2) * 0.18), k); if (s.k === 'campfire' && Math.random() < dt * 2.5) puff(s.x, s.y + 1.2, s.z, 0x777777, 1, { size: 0.16, up: 1.4, g: -1.2, speed: 0.3, life: 2.2, grow: 3 }); }
    if (s._g.userData.logs) { s._g.userData.logs.visible = s.d.fuel > 0; const e = s._g.userData.embers; e.visible = !!s.d.lit; if (s.d.lit) e.material.color.setScalar(1.05 + Math.sin(R.t * 2.1) * 0.18 + Math.sin(R.t * 5.3) * 0.1); }   // an empty fire has only ash in it
    if (s.k === 'smokehouse' && s.d.left > 0 && Math.random() < dt * 4 && dist2(s.x, s.z, p.x, p.z) < 60) puff(s.x + Math.cos(s.ry) * 0.28 + Math.sin(s.ry) * 0.1, s.y + 2.7, s.z - Math.sin(s.ry) * 0.28 + Math.cos(s.ry) * 0.1, 0xa8a8a4, 1, { size: 0.18, up: 1.1, g: -1, speed: 0.3, life: 2.6, grow: 3 });
    const c = s._g.userData.cloth; if (c) c.rotation.y = Math.sin(R.t * 2.2 + s.id) * 0.25;
  }
}

export { structuresStep, structuresNewDay, nearestFlame, updateStructures };
