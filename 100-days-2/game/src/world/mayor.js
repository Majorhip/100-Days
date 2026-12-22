// The Mayor: a pelican. He lives on the post at the end of the jetty, judges the Creek Cup, and steals food.
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { PELICAN } from '../data/town.js';
import { AT, COMPS } from '../data/stories.js';
import { pelican } from '../models/story-things.js';
import { DECKS } from '../player/movement.js';
import { take, inv } from '../player/inventory.js';
import { heightAt } from './terrain.js';
import { POIS } from '../player/targeting.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { mark } from '../game/story.js';

const M = { g: null, at: null, fly: null, gulp: 0, yaw: 0, poi: null, n: 0, flapT: 0 };
/** his post */
const post = () => { const d = DECKS[0]; return { x: d.x1, y: d.y + 0.75, z: d.z0 + 0.3, yaw: 0 }; };
/** where he should be: the judge's table on the day of the Creek Cup */
const seat = () => R.mayorAt && R.mayorAt() || (Object.values(COMPS).some(c => c.day === G.day) && G.hour > 5.5 && G.hour < 18 ? { x: AT.cup.x - 0.62, y: R.cupTop || heightAt(AT.cup.x, AT.cup.z) + 0.88, z: AT.cup.z - 0.1, yaw: Math.PI / 2 } : post());
function buildMayor(scene) {
  M.g = pelican(); scene.add(M.g); sit(post());
  M.poi = { id: 'pelican', x: 0, y: 0, z: 0, reach: 3, tall: 0.3, on: () => !M.fly, label: 'Greet the Mayor', act: greet }; POIS.push(M.poi);
}
function sit(s) { M.at = s; M.fly = null; M.g.position.set(s.x, s.y, s.z); M.yaw = M.g.rotation.y = s.yaw; }
/** fly there in a curve: to = { x, y, z, yaw }, or a function that says where it is now. then() when he gets there */
function flyTo(to, secs, then) { M.fly = { from: M.g.position.clone(), to, t: 0, secs, then }; sfx('flap'); }
/** he has it. show: what he carries is a sandwich */
function snatch(show) { M.g.userData.lunch.visible = !!show; if (!show) { M.gulp = 1; sfx('eat'); } }
function greet() {
  if (R.mayorSays && R.mayorSays()) return;
  if (inv('pie') && !R.noStory && G.day >= (G.story.is.pie === undefined ? 0 : G.story.is.pie + 4)) {   // (once in a while)
    take('pie', 1); G.story.is.pie = G.day; G.story.buns++; M.gulp = 1; sfx('eat'); mark(G.story, 'mayor', G.day); hint('🥧 The Mayor eats your pie. Then he looks at you, as if YOU did it.', 5); return;
  }
  hint(PELICAN[M.n++ % PELICAN.length], 3.5); sfx('click');
}
function updateMayor(dt) {
  if (!M.g || !R.started) return; const u = M.g.userData, f = M.fly, p = M.g.position; let air = 0;
  if (f) {
    f.t = Math.min(1, f.t + dt / f.secs); const k = f.t, e = k * k * (3 - 2 * k), to = typeof f.to === 'function' ? f.to() : f.to, x = p.x, z = p.z; air = clamp(Math.min(k, 1 - k) * 7, 0, 1);
    p.set(f.from.x + (to.x - f.from.x) * e, f.from.y + (to.y - f.from.y) * e + Math.sin(k * Math.PI) * (0.5 + 0.12 * Math.hypot(to.x - f.from.x, to.z - f.from.z)), f.from.z + (to.z - f.from.z) * e); if (Math.hypot(p.x - x, p.z - z) > 0.001) M.yaw += angDiff(M.yaw, Math.atan2(p.x - x, p.z - z)) * Math.min(1, dt * 9);
    if ((M.flapT -= dt) <= 0) { M.flapT = 0.8; sfx('flap'); } if (k >= 1) { M.fly = null; if (!f.keep) { M.at = to; if (to.yaw !== undefined) M.yaw = to.yaw; } if (f.then) f.then(); }
  } else {
    const s = seat(); if (!R.cinematic && (Math.abs(s.x - M.at.x) > 0.5 || Math.abs(s.z - M.at.z) > 0.5)) sit(s);
    const d = Math.hypot(G.p.x - p.x, G.p.z - p.z), to = d < 6 ? M.at.yaw + clamp(angDiff(M.at.yaw, Math.atan2(G.p.x - p.x, G.p.z - p.z)), -1.3, 1.3) : M.at.yaw; M.yaw += angDiff(M.yaw, to) * Math.min(1, dt * 2.5);
  }
  M.gulp = Math.max(0, M.gulp - dt / 1.6); M.g.rotation.y = M.yaw; M.g.visible = Math.hypot(G.p.x - p.x, G.p.z - p.z) < 160; if (M.g.visible) u.pose(air, Math.sin(M.gulp * Math.PI), R.t, Math.sin(R.t * 0.43) * 0.5);
  Object.assign(M.poi, { x: p.x, y: p.y + 0.4, z: p.z });
}
export { M as MAYOR, buildMayor, updateMayor, flyTo, snatch, sit as mayorSits, post as mayorPost };
