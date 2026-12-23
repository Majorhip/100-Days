// The two reef sharks in the running game. The whitetip sleeps under its flat stone by day, its mouth working, and swims round the reef from dusk; come nearer
// than 3 metres and it moves off, and comes back when you have gone. The little blacktip follows the edge of the water while the tide comes in, its fin just out, and
// turns away from you. Nobody is ever bitten. The rules: src/game/sharks.js.
import { G, R } from '../state.js';
import { LEDGES, BED, EDGES, EDGE, SHARK_FAR as FAR, SHARK_GO as GO, SHARK_LONG as LONG } from '../data/sharks.js';
import { whitetipDay, blacktipHere, whitetipMinds, blacktipMinds } from '../game/sharks.js';
import { tidePart } from '../game/tide.js';
import { animal } from '../models/animals.js';
import { ledge } from '../models/ledge.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { lives, spellOf } from './alive.js';
import { heightAt, shoreX } from './terrain.js';
import { seaDepth, seaLevel } from './sea.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { swimmer } from './swimmer.js';

lives('whitetip', ['whitetip']); lives('blacktip', ['blacktip']);
const W = Object.assign(swimmer({ deep: 1.4, turn: 0.8, quick: 0.9, low: 0.25 }), { m: null, on: false, act: 'sleep', at: 0, home: null, n: 0, goal: null, stones: [] });
const B = Object.assign(swimmer({ deep: EDGE.least, turn: 1.6, quick: 1.6, low: 0.04 }), { m: null, on: false, act: 'edge', at: 0, home: null, way: 1, dart: 8 });
const dist = (x, z) => Math.hypot(G.p.x - x, G.p.z - z), eye = q => Math.hypot(R.camera.position.x - q.x, R.camera.position.y - q.y - 0.2, R.camera.position.z - q.z), wet = () => !R.aboard && (R.swim || R.dive || seaDepth(G.p.x, G.p.z) > 0.3);
const make = (tips, long) => { const m = animal('shark', { tips }); if (!m) return null; m.g.scale.setScalar(long / 0.93); m.g.rotation.order = 'YXZ'; m.g.visible = false; m.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); R.scene.add(m.g); return m; };
const to = (q, act) => { q.act = act; q.at = 0; q.goal = null; };
/** once: nobody needs to be afraid of them */
function kind(q, n, words) { if (G.flags[n] || eye(q) > 7 || R.toastBusy()) return; G.flags[n] = 1; hint(words, 5); }
/** its movement for how it swims now */
function swim(q, dt, long) { const k = long / 0.93, bend = Math.abs(q.bend) > 0.45; q.u = (q.u || 0) + dt; const glide = q.u % 9 > 6.2 && q.v < 1.1 && !bend; q.m.still(bend ? (q.bend > 0 ? 'TurnL' : 'TurnR') : 'Glide'); q.m.step(dt, bend && q.v < 1.5 || glide ? 0 : Math.max(0.3, q.v / k)); }

/* ---------- the whitetip ---------- */
const bed = l => [l.x + BED.x * BED.k, l.z + BED.z * BED.k];
function whitetip(dt, live) {
  const l = LEDGES[spellOf('whitetip')]; for (const k in LEDGES) { const q = LEDGES[k], near = dist(q.x, q.z) < 85; if (near && !W.stones[k]) { W.stones[k] = ledge(q.x, heightAt(q.x, q.z), q.z, BED.k); R.scene.add(W.stones[k]); } if (W.stones[k]) W.stones[k].visible = near; }
  if (!l || dist(l.x, l.z) > FAR.see || G.weather === 'storm' || R.flood > 0) { if (W.on && (!l || dist(W.x, W.z) > 20)) { W.on = false; W.m.g.visible = false; } if (!W.on) return; } if (!W.m && !(W.m = make(0xf2f2ea, LONG.whitetip))) return;
  const day = whitetipDay(G.hour), [bx, bz] = l ? bed(l) : [W.x, W.z];
  if (!W.on || l && W.home !== l && dist(W.x, W.z) > 25) { W.on = true; W.home = l; W.m.g.visible = true; Object.assign(W, { v: 0, bend: 0, vy: 0, pitch: 0, roll: 0 }); if (day === 'sleep') { Object.assign(W, { x: bx, z: bz, y: heightAt(bx, bz) + 0.03, yaw: BED.yaw }); to(W, 'sleep'); } else { Object.assign(W, { x: l.x + 10, z: l.z, y: heightAt(l.x + 10, l.z) + 0.9, yaw: 0, v: GO.cruise }); to(W, 'cruise'); } }
  if (!live) { W.m.step(0, 0); return; } W.at += dt; const d = eye(W), h = W.home || l;
  if (W.act === 'sleep') {
    if (R.dive && whitetipMinds(d)) { W.away = Math.atan2(W.x - G.p.x, W.z - G.p.z); to(W, 'off'); kind(W, 'whitetip', '🦈 A <b>reef shark</b>. It only wants to sleep. It won\'t hurt you.'); } else if (day !== 'sleep') to(W, 'cruise');
    W.y += (heightAt(W.x, W.z) + 0.03 - W.y) * Math.min(1, dt * 3); W.pitch *= 1 - Math.min(1, dt * 3); W.roll *= 1 - Math.min(1, dt * 3); W.m.still('Rest'); W.m.step(dt, 0); W.put(W.m.g); return;
  }
  if (W.act === 'off') { W.swim(dt, W.away, GO.off, heightAt(W.x, W.z) + 0.9, 1.8); if (W.at > 6) to(W, 'cruise'); }
  else if (W.act === 'home') { const s = Math.hypot(bx - W.x, bz - W.z), last = s < 2; W.swim(dt, last ? BED.yaw : Math.atan2(bx - W.x, bz - W.z), last ? 0.25 : GO.cruise * 0.8, heightAt(W.x, W.z) + (s < 4 ? 0.12 : 0.7), last ? 2 : 1); if (last) { W.x += (bx - W.x) * Math.min(1, dt * 0.9); W.z += (bz - W.z) * Math.min(1, dt * 0.9); if (s < 0.25 && W.at > 3) to(W, 'sleep'); } if (dist(bx, bz) < FAR.wake && R.dive || day !== 'sleep') to(W, 'cruise'); }
  else {
    if (W.goal && W.v < 0.25 && W.at > 3) W.goal = null; if (!W.goal || Math.hypot(W.goal[0] - W.x, W.goal[1] - W.z) < 2.5) { const a = (W.a = (W.a || 0) + 0.8 + (++W.n % 3) * 0.12), r = FAR.round[W.n % 2]; const x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; W.goal = seaDepth(x, z) > 2.2 ? [x, z] : null; if (!W.goal) return; }
    if (wet() && whitetipMinds(d)) { W.away = Math.atan2(W.x - G.p.x, W.z - G.p.z); to(W, 'off'); return; } W.swim(dt, Math.atan2(W.goal[0] - W.x, W.goal[1] - W.z), GO.cruise, heightAt(W.x, W.z) + 0.8 + 0.3 * Math.sin(R.t * 0.2)); if (day === 'sleep' && W.at > 25 && dist(bx, bz) > FAR.back) to(W, 'home');
  }
  swim(W, dt, LONG.whitetip); W.put(W.m.g);
}

/* ---------- the blacktip ---------- */
/** the edge at z: as far out as the water is `deep` */
function edgeX(z, deep) { let x = shoreX(z) - 6; const end = x + 34; while (x < end && seaDepth(x, z) < deep) x += 0.4; return x; }
function blacktip(dt, live) {
  const e = EDGES[spellOf('blacktip')], here = e && blacktipHere(G.hour, tidePart(G.day, G.hour)) && !(R.flood > 0), [z0, z1] = e ? e.z : [0, 0], p = G.p; if (!B.on && (!here || p.z < z0 - 40 || p.z > z1 + 40 || Math.abs(p.x - shoreX(p.z)) > 60)) return; if (!B.m && !(B.m = make(0x17191a, LONG.blacktip))) return;
  if (!B.on) { let z = 0; for (let i = 0; i < 8; i++) { z = z0 + Math.random() * (z1 - z0); if (Math.abs(z - p.z) > 22) break; } if (Math.abs(z - p.z) < 22) return; const x = edgeX(z, EDGE.deep); B.way = z > p.z ? -1 : 1; Object.assign(B, { on: true, home: e, x, z, y: seaLevel() - 0.32, yaw: B.way > 0 ? 0 : Math.PI, v: GO.edge, bend: 0, vy: 0, pitch: 0, roll: 0, dart: 6 + Math.random() * 10 }); B.m.g.visible = true; to(B, 'edge'); }
  if (!live) { B.m.step(0, 0); return; } B.at += dt; const d = dist(B.x, B.z), fin = seaLevel() - 0.32;
  if (!here || B.home !== e) { if (B.act !== 'leave') to(B, 'leave'); } else if (B.act !== 'shy' && wet() && blacktipMinds(d)) { to(B, 'shy'); B.way = B.z > p.z ? 1 : -1; kind(B, 'blacktip', '🦈 A little <b>reef shark</b>. It is afraid of you!'); if (d < 20) sfx('splash', 0.15); }
  if (B.act === 'shy') { B.swim(dt, Math.atan2(Math.max(3, B.x - p.x), (B.z - p.z) * 1.4 || B.way), GO.shy, fin - 0.25, 2.4); if (B.at > 4 && d > 11) to(B, 'edge'); }
  else if (B.act === 'leave') { B.swim(dt, Math.PI / 2, GO.edge * 1.4, fin - Math.min(1.2, B.at * 0.12), 1); if (B.at > 22 || d > 70) { B.on = false; B.m.g.visible = false; } }
  else {
    const [a, b] = B.home.z; if (B.z > b) B.way = -1; else if (B.z < a) B.way = 1; B.dart -= dt; const run = B.dart < 0; if (B.dart < -1.4) B.dart = 14 + Math.random() * 22; if (run && !B.ran && d < 40) { sfx('splash', Math.max(0.05, 0.3 - d / 130)); puff(B.x, seaLevel() + 0.05, B.z, 0xffffff, 6, { size: 0.12, speed: 1, up: 1.1 }); } B.ran = run;
    const z = B.z + B.way * 4, x = edgeX(z, EDGE.deep + 0.12 * Math.sin(R.t * 0.13)); B.swim(dt, Math.atan2(x - B.x, z - B.z), run ? GO.dart : GO.edge, fin, run ? 2 : 1.3);
  }
  swim(B, dt, LONG.blacktip); B.put(B.m.g); if (d > 110) { B.on = false; B.m.g.visible = false; }
}
function updateSharks(dt) { if (!R.started) return; const live = !R.panel && !R.sleeping && !R.cinematic; whitetip(dt, live); blacktip(dt, live); }
sight('whitetip', () => !W.on ? null : { x: W.x, y: W.y + 0.25, z: W.z, yaw: W.yaw, doing: W.act === 'sleep' ? 'sleep' : '', spell: spellOf('whitetip') });
sight('blacktip', () => !B.on ? null : { x: B.x, y: B.y + 0.2, z: B.z, yaw: B.yaw, spell: spellOf('blacktip') });
export { W as WHITETIP, B as BLACKTIP, updateSharks, edgeX };
