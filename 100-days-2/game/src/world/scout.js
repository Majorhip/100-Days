// Scout, Uncle Ray's dog. He lives by the ranger station until you have a camp of your own; from day 6 he lives there.
// He walks about, comes to say hello, and can be patted. He doesn't need feeding, and nothing can hurt him.
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { animal } from '../models/animals.js';
import { groundAt } from '../player/movement.js';
import { collide } from './collision.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';
import { POIS } from '../player/targeting.js';
import { dmgNumber, hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';

const D = { m: null, x: 0, z: 0, y: 0, yaw: 0, to: null, wait: 2, dig: false, poi: null, sit: null, loft: null };
const RAYS = { x: -228.4, z: 247.2 };
/** your camp: the first bed or lean-to you still have */
const camp = () => G.structures.find(s => s.k === 'bed') || G.structures.find(s => s.k === 'shelter') || null;
/** where he lives now. (D.sit: where a story wants him) */
function home() { if (D.sit) return D.sit; const c = G.story.is.scout !== undefined && camp(); return c ? { x: c.x + Math.sin(c.ry || 0) * 3.2 + 0.6, z: c.z + Math.cos(c.ry || 0) * 3.2 } : RAYS; }
function scoutArrives() {
  D.m = animal('scout'); if (!D.m) return; R.scene.add(D.m.g); move(RAYS);
  D.poi = { id: 'scout', x: 0, y: 0, z: 0, reach: 3.2, tall: 0.3, on: () => D.m.g.visible, label: () => R.scoutLabel && R.scoutLabel() || 'Pat Scout', act: () => { if (R.scoutAct && R.scoutAct()) return; pat(); } }; POIS.push(D.poi);
}
function move(p) { D.x = p.x; D.z = p.z; D.to = null; D.y = groundAt(p.x, p.z); }
function pat() {
  for (let i = 0; i < 4; i++) setTimeout(() => dmgNumber(D.x + (i - 1.5) * 0.2, D.y + 0.8 + i * 0.1, D.z, '❤', 'heart'), i * 130); sfx('heart'); sfx('bark'); D.wait = 3; D.to = null;
  hint(['Scout leans on you until you nearly fall over.', 'Scout\'s tail goes round like a propeller.', 'Scout gives you a stick. It is wet.', 'Scout rolls over. This may take a while.'][Math.floor(R.t) % 4], 3);
}
const dry = (x, z) => heightAt(x, z) > seaLevel() + 0.12 || groundAt(x, z) > heightAt(x, z) + 0.2;
function updateScout(dt) {
  if (!D.m || !R.started) return; if (D.loft) { const a = D.loft, g = D.m.g; g.visible = Math.hypot(G.p.x - a.x, G.p.z - a.z) < 50; g.position.set(a.x, a.y, a.z); g.rotation.y = a.yaw; D.poi.y = -50; if (g.visible) D.m.step(dt, 0, false); return; }   // (hiding: src/world/friends.js)
  const p = G.p, h = home(), g = D.m.g; let d = Math.hypot(p.x - D.x, p.z - D.z); const off = Math.hypot(D.x - h.x, D.z - h.z);
  if (off > 45 || off > 14 && d > 60) { move(h); d = Math.hypot(p.x - D.x, p.z - D.z); }   // (nobody saw)
  g.visible = d < 70; if (!g.visible) return;
  const near = Math.hypot(p.x - h.x, p.z - h.z); let speed = 0;
  if (!R.panel && !R.sleeping) {
    if (D.dig) D.to = off > 0.6 ? { x: h.x, z: h.z, v: 2.2 } : null;
    else if (near < 13 && d > 2.6 && !D.sit) D.to = { x: p.x + (D.x - p.x) / d * 1.9, z: p.z + (D.z - p.z) / d * 1.9, v: d > 6 ? 4.2 : 2.2 };   // here you are!
    else if (!D.to && (D.wait -= dt) <= 0) { D.wait = 3 + Math.random() * 6; const a = Math.random() * 6.28, r = D.sit ? 0.2 : 1 + Math.random() * 3.5; D.to = { x: h.x + Math.cos(a) * r, z: h.z + Math.sin(a) * r, v: 1.1 }; }
    if (D.to) {
      const dx = D.to.x - D.x, dz = D.to.z - D.z, l = Math.hypot(dx, dz); if (l < 0.25) D.to = null;
      else { const s = Math.min(D.to.v, l / dt), nx = D.x + dx / l * s * dt, nz = D.z + dz / l * s * dt; if (!dry(nx, nz)) D.to = null; else { const c = collide(nx, nz, 0.25), go = Math.hypot(c[0] - D.x, c[1] - D.z); D.x = c[0]; D.z = c[1]; speed = go / Math.max(dt, 1e-4); if (go < s * dt * 0.2) D.to = null; } D.yaw += angDiff(D.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 9); }
    } else if (d < 8 && !D.dig) D.yaw += angDiff(D.yaw, Math.atan2(p.x - D.x, p.z - D.z)) * Math.min(1, dt * 4);
  }
  D.y += (groundAt(D.x, D.z) - D.y) * Math.min(1, dt * 14); g.position.set(D.x, D.y, D.z); g.rotation.y = D.yaw; if (d < 40) D.m.step(dt, clamp(speed, 0, 6), D.dig && speed < 0.05);
  if (D.dig && speed < 0.05) { D.digT = (D.digT || 0) - dt; if (D.digT <= 0 && d < 25) { D.digT = 0.35; R.puffDirt(D.x - Math.sin(D.yaw) * 0.3, D.y + 0.1, D.z - Math.cos(D.yaw) * 0.3); } }
  Object.assign(D.poi, { x: D.x, y: D.y + 0.4, z: D.z });
}
export { D as SCOUT, scoutArrives, updateScout, camp, home as scoutHome, move as moveScout };
