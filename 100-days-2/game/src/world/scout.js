// Scout, Uncle Ray's dog. He lives by the ranger station until you have a camp of your own; from day 6 he lives there.
// He has a day and weeks of his own (src/data/scout.js, src/data/alive.js), comes to say hello, walks with you as far as he knows the way, fetches a
// stick, and stays when you say so. He doesn't need feeding, nothing can hurt him, and he can't get lost. A story comes first: D.sit (where it wants
// him), D.dig (he digs by his bed), D.loft (he is hiding), moveScout, R.scoutLabel, R.scoutAct.
// R.noAlive (tests): he sits by his bed, and comes when you are near.
import * as THREE from 'three';
import { clamp, angDiff } from '../core/math.js';
import { cyl, sph, part, merge } from '../core/geometry.js';
import { MAT_VC } from '../gfx/core.js';
import { G, R } from '../state.js';
import { SCOUT_FAR as FAR, SCOUT_GO as GO, STICK } from '../data/scout.js';
import { ACTS } from '../data/alive.js';
import { scoutDay, scoutLong, roundAt, comesAlong } from '../game/scout.js';
import { chance } from '../game/money.js';
import { seasonAt } from '../game/season.js';
import { animal } from '../models/animals.js';
import { motion } from '../models/motion.js';
import { groundAt } from '../player/movement.js';
import { isRoofed } from '../build/use.js';
import { lives, spellOf } from './alive.js';
import { sight } from './sights.js';
import { collide } from './collision.js';
import { heightAt } from './terrain.js';
import { NODES, NT } from './nodes.js';
import { seaLevel } from './sea.js';
import { puff } from './sky.js';
import { POIS } from '../player/targeting.js';
import { dmgNumber, hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';

lives('scout', ['scout']);
/* act: one of ACTS.scout; t: for how long; pose: stand, sit or lie, and change: he is on his way to another; n, what, what_t: the n-th thing he does at home today;
   to: where he is going { x, z, v }; v: how fast he goes now; patted: seconds since; hello: seconds until he says hello again */
const D = { m: null, b: null, x: 0, z: 0, y: 0, yaw: 0, v: 0, turn: 0, to: null, act: 'home', t: 0, pose: 'stand', change: false, n: 0, what: null, left: 0, i: 0, patted: 999, hello: 0, still: 0, wet: 0, side: 1, sideT: 0, dig: false, poi: null, sit: null, loft: null, stick: null, play: null, near: 99, stuck: 0, hole: null };
const RAYS = { x: -228.4, z: 247.2 }, MEET = [];   // MEET: () => { x, z, kind: 'hen', 'goanna' or 'cassowary' } or null: who else is there (for those files to add to)
/** your camp: the first bed or lean-to you still have */
const camp = () => G.structures.find(s => s.k === 'bed') || G.structures.find(s => s.k === 'shelter') || null;
/** where he lives now. (D.sit: where a story wants him) */
function home() { if (D.sit) return D.sit; const c = G.story.is.scout !== undefined && camp(); return c ? { x: c.x + Math.sin(c.ry || 0) * 3.2 + 0.6, z: c.z + Math.cos(c.ry || 0) * 3.2 } : RAYS; }
function scoutArrives() {
  D.m = animal('scout'); if (!D.m) return; D.b = motion(D.m, 'Scout'); R.scene.add(D.m.g); move(RAYS);
  D.stick = new THREE.Mesh(merge([part(cyl(0.013, 0.017, 0.36, 7), 0x7a5a38, [0, 0, 0], [0, 0, Math.PI / 2]), part(cyl(0.006, 0.009, 0.07, 5), 0x6d4f30, [0.07, 0.03, 0], [0, 0, -0.6])]), MAT_VC); D.stick.castShadow = true; D.stick.visible = false; R.scene.add(D.stick);
  D.poi = { id: 'scout', x: 0, y: 0, z: 0, reach: 3.2, tall: 0.3, on: () => D.m.g.visible, label: () => R.scoutLabel && R.scoutLabel() || say(), act: () => { if (R.scoutAct && R.scoutAct()) return; press(); } }; POIS.push(D.poi);
}
function move(p) { D.x = p.x; D.z = p.z; D.to = null; D.v = 0; D.y = groundAt(p.x, p.z); go('home'); up(); if (D.b) D.b.moved(); }
const go = act => { D.act = act; D.t = 0; D.stuck = 0; if (act === 'home') { D.what = null; D.to = null; } };
const far = (x, z) => Math.hypot(D.x - x, D.z - z), dry = (x, z) => heightAt(x, z) > seaLevel() + 0.12 || groundAt(x, z) > heightAt(x, z) + 0.2;
/** nowhere near the crocs' water */
const safe = (x, z) => !R.crocEdge || R.crocEdge(x, z) >= FAR.shy;

/* ---------- what you can do ---------- */
/** what E does now */
function say() {
  if (D.act === 'stay') return 'Tell Scout to come'; if (D.play && D.play.stage === 'here') return 'Throw the stick'; const h = home();
  return D.act === 'along' && D.patted > 12 && far(h.x, h.z) > 14 ? 'Tell Scout to stay' : 'Pat Scout';
}
function press() {
  const l = say(); if (l === 'Throw the stick') throwIt(); else if (l === 'Tell Scout to stay') { go('stay'); sfx('bark'); hint('Scout sits down. He will wait.', 3); } else if (l === 'Tell Scout to come') { go('along'); D.patted = 0; sfx('bark'); } else pat();
}
function pat() {
  for (let i = 0; i < 4; i++) setTimeout(() => dmgNumber(D.x + (i - 1.5) * 0.2, D.y + 0.8 + i * 0.1, D.z, '❤', 'heart'), i * 130); sfx('heart'); sfx('bark'); D.patted = 0; go('lean'); D.to = null;
  const k = Math.floor(R.t) % 4; hint(['Scout leans on you until you nearly fall over.', 'Scout\'s tail goes round like a propeller.', 'Scout gives you a stick. It is wet.', 'Scout wants to play. He has a stick.'][k], 3); if (!D.dig && !D.sit && !R.noAlive) D.play = { stage: 'here', t: 0, x: D.x + (G.p.x - D.x) * 0.5, z: D.z + (G.p.z - D.z) * 0.5 };
}
/** the first of these places in front of you that he can get to */
function throwIt() {
  const p = G.p, h = home(); for (const r of STICK.throw) for (const a of [0, 0.35, -0.35, 0.8, -0.8]) {
    const x = p.x - Math.sin(p.yaw + a) * r, z = p.z - Math.cos(p.yaw + a) * r, c = collide(x, z, 0.4); if (!dry(x, z) || !safe(x, z) || Math.hypot(c[0] - x, c[1] - z) > 0.02 || Math.hypot(x - h.x, z - h.z) > FAR.known) continue;
    D.play = { stage: 'fly', t: 0, x0: p.x - Math.sin(p.yaw) * 0.4, y0: p.y + 1.4, z0: p.z - Math.cos(p.yaw) * 0.4, x, z }; go('play'); up(); sfx('swish'); return;
  } hint('Not here. There is no room to throw.', 3);
}

/* ---------- how he holds himself ---------- */
const POSE = { sit: ['SitDown', 'SitUp', 'Sit'], lie: ['LieDown', 'LieUp', 'Lie'] };
/** on his feet, at once */
function up() { D.pose = 'stand'; D.change = false; if (D.m) { D.m.play(null); D.m.still('Idle'); } }
/** stand, sit or lie down, and then do `still`. true when he is there */
function pose(want, still) {
  if (D.change) return false; if (D.near > 38) { D.pose = want; D.m.play(null); }
  if (D.pose === want) { D.m.still(still || (want === 'stand' ? 'Idle' : POSE[want][2])); return true; } const down = D.pose === 'stand', k = POSE[down ? want : D.pose]; D.change = true; if (!down) D.m.still('Idle'); else D.m.still(k[2]);
  if (want === 'lie' && down && D.near < 9) sfx('sigh'); D.m.play(k[down ? 0 : 1], { once: true, then: () => { D.pose = down ? want : 'stand'; D.change = false; } }); return false;
}
/** a movement, once, on his feet (or as he sits) */
function once(n, then) { if (D.change) return; if (D.near > 38) { if (then) then(); return; } D.change = true; D.m.play(n, { once: true, then: () => { D.change = false; if (then) then(); } }); }

/* ---------- getting about ---------- */
/** off to (x, z), at this pace. near: close enough. true when he is there */
function walk(x, z, pace, dt, near = 0.25) {
  const dx = x - D.x, dz = z - D.z, l = Math.hypot(dx, dz); if (l < near) return true; if (D.pose !== 'stand' || D.change) { if (!D.change) pose('stand'); return false; }
  const to = round(Math.atan2(dx, dz), Math.min(l, 0.8), dt), off = angDiff(D.yaw, to), top = Math.abs(off) > 1.2 ? 0 : pace * (1 - 0.5 * Math.abs(off)) * Math.min(1, 0.35 + (l - near) / (pace * 0.8)); D.v += clamp(top - D.v, -dt * 6, dt * 4);
  D.turn = clamp(off * 6, -4.2, 4.2); D.yaw += clamp(off, -Math.abs(D.turn) * dt, Math.abs(D.turn) * dt); const nx = D.x + Math.sin(D.yaw) * D.v * dt, nz = D.z + Math.cos(D.yaw) * D.v * dt, was = [D.x, D.z];
  if (D.v > 0.01 && dry(nx, nz) && !(!safe(nx, nz) && safe(D.x, D.z))) { const c = collide(nx, nz, 0.25); D.x = c[0]; D.z = c[1]; } else D.v = 0;
  D.gone = Math.hypot(D.x - was[0], D.z - was[1]) / Math.max(dt, 1e-4); if (top > 0 && D.gone < pace * 0.15) { D.stuck += dt; if (D.stuck > 1.2) { D.stuck = 0; return true; } } else D.stuck = Math.max(0, D.stuck - dt); return false;
}
/** the way to go, round whatever stands in it. He keeps to the side he took */
function round(to, l, dt) {
  const free = a => { const x = D.x + Math.sin(a) * l, z = D.z + Math.cos(a) * l, c = collide(x, z, 0.25); return Math.hypot(c[0] - x, c[1] - z) < 0.03 && dry(x, z); }; if (D.sideT > 0) D.sideT -= dt; if (free(to)) return to;
  const s = D.sideT > 0 ? D.side : 1; for (const a of [0.5, 0.9, 1.3, 1.7]) for (const k of D.sideT > 0 ? [s] : [s, -s]) if (free(to + a * k)) { D.side = k; D.sideT = 1.5; return to + a * k; } D.side = -s; D.sideT = 1; return to;
}
/** turn on the spot. true when he looks there */
function face(to, dt, near = 0.25) { const off = angDiff(D.yaw, to); if (Math.abs(off) < near) return true; if (D.pose !== 'stand' || D.change) { if (!D.change) pose('stand'); return false; } D.turn = clamp(off * 4, -2.6, 2.6); D.yaw += clamp(off, -Math.abs(D.turn) * dt, Math.abs(D.turn) * dt); return false; }
const you = () => Math.atan2(G.p.x - D.x, G.p.z - D.z);

/* ---------- at home ---------- */
/** the nearest lit fire to his bed; and a tree with shade */
const fire = h => G.structures.find(s => s.k === 'campfire' && s.d.lit && Math.hypot(s.x - h.x, s.z - h.z) < 12);
function shade(h) { const key = h.x.toFixed(0) + ',' + h.z.toFixed(0); if (D.tree && D.tree.key === key) return D.tree.at; let best = null, d = 10; for (const n of NODES) { if (!n || !(NT[n.t] || {}).tall) continue; const e = Math.hypot(n.x - h.x, n.z - h.z); if (e < d && dry(n.x + 1, n.z) && safe(n.x, n.z)) { d = e; best = n; } } const at = best ? { x: best.x + (h.x - best.x) / d * 1.0, z: best.z + (h.z - best.z) / d * 1.0 } : h; D.tree = { key, at }; return at; }
const edge = h => { const a = chance(G.day, 'guard') * 6.28; return { x: h.x + Math.cos(a) * FAR.roam, z: h.z + Math.sin(a) * FAR.roam, a }; };
const holeAt = h => { const q = G.alive && G.alive.who && G.alive.who.scout, a = chance(q && q.d || 1, 'hole') * 6.28; return { x: h.x + Math.cos(a) * 3.2, z: h.z + Math.sin(a) * 3.2 }; };
function atHome(dt, h) {
  const spell = R.noAlive ? null : spellOf('scout'), f = fire(h); if (!D.what || (D.left -= dt) <= 0) { D.n++; D.i = 0; D.what = R.noAlive ? 'look' : scoutDay(G.day, G.hour, G.weather, spell, D.n, !!f); D.left = scoutLong(G.day, D.what, D.n); D.at = null; }
  const night = scoutDay(G.day, G.hour, G.weather, spell, 0) === 'sleep'; if (night !== (D.what === 'sleep') && !R.noAlive) { D.what = null; return; }   // (bedtime, or morning)
  const w = D.what, pace = far(h.x, h.z) > 9 ? GO.trot : GO.walk;
  if (w === 'round') { if (!D.at) { const [x, z] = roundAt(G.day, D.n, D.i++); D.at = { x: h.x + x, z: h.z + z, t: 2.5 + chance(D.i, 'sniff') * 3 }; } if (walk(D.at.x, D.at.z, pace, dt)) { if (D.at.t > 0) { if (pose('stand', 'Sniff')) { if (!D.at.said && D.near < 7) { D.at.said = true; sfx('sniff'); } D.at.t -= dt; } } else { D.at = null; if (chance(D.i + D.n, 'itch') < 0.2 && D.left > 6) { D.what = 'itch'; D.left = 9; } } } return; }
  if (w === 'itch') { if (pose('sit') && !D.itched) { D.itched = true; once('Scratch', () => { D.itched = false; D.left = 0; }); } return; }
  if (w === 'stretch') { if (pose('stand') && !D.at) { D.at = {}; once('Stretch', () => { D.left = 0; }); } return; }
  const s = w === 'shade' ? shade(h) : w === 'fire' && f ? { x: f.x + (h.x - f.x) / Math.max(0.1, Math.hypot(h.x - f.x, h.z - f.z)) * 1.7, z: f.z + (h.z - f.z) / Math.max(0.1, Math.hypot(h.x - f.x, h.z - f.z)) * 1.7 } : w === 'edge' ? edge(h) : w === 'hole' ? holeAt(h) : h;
  if (!D.at) { if (walk(s.x, s.z, pace, dt)) D.at = { x: D.x, z: D.z, t: 0 }; return; }
  if (Math.hypot(D.at.x - D.x, D.at.z - D.z) > 1.2) { D.at = null; return; }
  if (w === 'hole') { if (pose('stand', 'Dig')) dirt(dt); return; } if (w === 'fire' && !D.at.t && !face(Math.atan2(f.x - D.x, f.z - D.z), dt)) return; if (w === 'edge' && !D.at.t && !face(Math.PI / 2 - s.a, dt)) return; D.at.t = 1;
  pose(w === 'look' ? 'sit' : 'lie', w === 'sleep' || w === 'shade' ? 'Sleep' : null);
}
function dirt(dt) { D.digT = (D.digT || 0) - dt; if (D.digT <= 0 && D.near < 25) { D.digT = 0.35; R.puffDirt(D.x - Math.sin(D.yaw) * 0.3, D.y + 0.1, D.z - Math.cos(D.yaw) * 0.3); } }
/** the hole he is digging these days: bigger every day. It closes behind him */
function holeStep(h) {
  const q = !R.noAlive && spellOf('scout') === 'digging' && G.alive.who.scout, n = q ? G.day - q.d + 1 : 0, key = n ? q.d + ' ' + n + ' ' + h.x.toFixed(0) + ' ' + h.z.toFixed(0) : ''; if (key === D.holeKey || D.near < 9 && !n) return; D.holeKey = key;
  if (D.hole) { R.scene.remove(D.hole); D.hole.geometry.dispose(); D.hole = null; } if (!n) return; const at = holeAt(h), r = 0.13 + 0.06 * n, p = [part(cyl(r, r, 0.012, 16), 0x2c1f14, [0, 0.012, 0])], y = heightAt(at.x, at.z);
  for (let i = 0; i < 9; i++) { const a = 2.2 + i / 8 * 2.4, k = r * (1.25 + 0.25 * (i % 2)); p.push(part(sph(1, 7, 5), i % 2 ? 0x8a6f4a : 0x7a603e, [Math.cos(a) * k, 0.01, Math.sin(a) * k], null, [r * 0.42, 0.035 + 0.03 * n, r * 0.36])); } D.hole = new THREE.Mesh(merge(p), MAT_VC); D.hole.position.set(at.x + 0.22, y, at.z); D.hole.receiveShadow = true; R.scene.add(D.hole);
}

/* ---------- the stick ---------- */
function stickStep(dt) {
  const q = D.play, m = D.stick, p = G.p; if (!q) { if (m.visible) m.visible = false; return; } q.t += dt; const lie = (x, z) => { m.visible = true; m.position.set(x, groundAt(x, z) + 0.02, z); m.rotation.set(0, 0.7, 0); };
  if (q.stage === 'here') { lie(q.x, q.z); if (q.t > STICK.keep || Math.hypot(p.x - q.x, p.z - q.z) > 9) { D.play = null; } return; }
  if (q.stage === 'fly' || q.stage === 'lies') {
    const u = q.t / 1.05; if (u < 1) { const y1 = groundAt(q.x, q.z) + 0.03; m.visible = true; m.position.set(q.x0 + (q.x - q.x0) * u, q.y0 + (y1 - q.y0) * u + 1.5 * 4 * u * (1 - u) * 0.6, q.z0 + (q.z - q.z0) * u); m.rotation.set(0, q.t * 11, 0.3); } else { if (q.stage === 'fly') { q.stage = 'lies'; if (D.near < 20) sfx('thunk'); } lie(q.x, q.z); }
    if (q.t > 0.3 && !q.at && walk(q.x, q.z, GO.run, dt, 0.42)) q.at = q.t; if (q.at && u >= 1 && !q.pick) { q.pick = true; D.v = 0; once('Pick', () => { q.stage = 'back'; }); } if (q.pick && D.m.now().name === 'Pick' && D.m.now().u > 0.5) mouth(); return;
  }
  if (q.stage === 'back') { mouth(); if (walk(p.x + (D.x - p.x) / Math.max(0.1, D.near) * 1.3, p.z + (D.z - p.z) / Math.max(0.1, D.near) * 1.3, D.near > 6 ? 2.6 : GO.trot, dt, 0.35) && face(you(), dt, 0.4)) { q.stage = 'drop'; once('Pick', () => { D.play = { stage: 'here', t: 0, x: D.x + Math.sin(D.yaw) * 0.42, z: D.z + Math.cos(D.yaw) * 0.42 }; D.patted = 0; go('hello'); D.said = true; }); } return; }
  if (q.stage === 'drop') { if (D.m.now().name === 'Pick' && D.m.now().u > 0.45) lie(D.x + Math.sin(D.yaw) * 0.42, D.z + Math.cos(D.yaw) * 0.42); else mouth(); }
}
const HEAD = new THREE.Vector3();
/** across his mouth */
function mouth() { const b = D.m.bone('Head'); b.updateWorldMatrix(true, false); HEAD.setFromMatrixPosition(b.matrixWorld); const s = D.m.now().name === 'Pick' ? sinPick() : 0; D.stick.visible = true; D.stick.position.set(HEAD.x + Math.sin(D.yaw) * (0.115 - 0.02 * s), HEAD.y - 0.045 - 0.03 * s, HEAD.z + Math.cos(D.yaw) * (0.115 - 0.02 * s)); D.stick.rotation.set(0, D.yaw, 0.06); }
const sinPick = () => Math.sin(clamp(D.m.now().u, 0, 1) * Math.PI);

/* ---------- every frame ---------- */
/** somebody he meets: a croc first of all */
function meets(h) {
  const c = R.crocHere && R.crocHere(); if (c && far(c.x, c.z) < FAR.croc) return { x: c.x, z: c.z, kind: 'croc' }; if (R.noAlive || D.sit || D.dig || D.act === 'play') return null;
  let best = null, d = 7; for (const f of MEET) { const q = f(); if (q && far(q.x, q.z) < d) { d = far(q.x, q.z); best = q; } } return best && !(D.bored && D.bored[best.kind] > R.t) ? best : null;
}
/** behind you, seen from (x, z) */
const behind = (x, z, r = 1.5) => { const p = G.p, a = Math.atan2(p.x - x, p.z - z); return { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; };
function act(dt, h, who) {
  const p = G.p, near = D.near, yours = Math.hypot(p.x - h.x, p.z - h.z), spell = R.noAlive ? null : spellOf('scout'), top = ACTS.scout[D.act]; D.t += dt; if (D.t > top.most) go(top.next);
  if (D.sit) { if (walk(h.x, h.z, far(h.x, h.z) > 6 ? GO.run : GO.trot, dt, 0.3) && (near > 6 || D.pose === 'sit' || face(you(), dt, 0.5))) pose('sit'); return; }
  if (D.dig) { if (walk(h.x, h.z, GO.trot, dt, 0.6) && pose('stand', 'Dig')) dirt(dt); return; }
  if (D.act === 'play') { if (!D.play || D.play.stage === 'here') go('home'); return; }   // (stickStep moves him)
  if (who && who.kind === 'croc') {
    if (D.act !== 'shy') { go('shy'); D.growled = false; } const close = far(who.x, who.z), b = near < 12 ? behind(who.x, who.z) : { x: D.x + (D.x - who.x) / close * 3, z: D.z + (D.z - who.z) / close * 3 }, away = close < FAR.shy + 1.5 || !safe(D.x, D.z);
    if (near < 12 ? walk(b.x, b.z, near > 5 ? GO.run : GO.trot, dt, 0.6) : !away || walk(b.x, b.z, GO.trot, dt)) { if (face(Math.atan2(who.x - D.x, who.z - D.z), dt, 0.35) && pose('stand', 'Growl') && !D.growled) { D.growled = true; if (near < 25) sfx('growl'); } } return;
  }
  if (D.act === 'shy') go('home');
  if (who) { if (D.act !== 'meet') { go('meet'); D.did = 0; } meet(dt, who); return; } if (D.act === 'meet') go('home');
  if (D.act === 'stay') { pose(D.t > 25 ? 'lie' : 'sit'); if (scoutDay(G.day, G.hour, 'clear', spell, 0) === 'sleep') go('home'); return; }
  if (D.act === 'lean') { D.v = 0; if (pose('sit', 'Lean') || D.pose === 'sit') { /* he leans */ } if (near > 3.2) go(comesAlong(spell, D.patted, yours) ? 'along' : 'home'); return; }
  const night = D.what === 'sleep' && D.act === 'home';
  if (D.act === 'home' && !night) {
    if (R.noAlive ? yours < FAR.greet && near > 2.6 : yours < FAR.greet && near > 2 && D.hello <= 0 && spell !== 'lazy') { go('hello'); D.said = false; } else if (yours < FAR.known && near < 5 && near > 3 && spell === 'shadow' && G.hour > 5.6 && G.hour < 21.5) go('along');
  }
  if (D.act === 'hello') {
    const x = p.x + (D.x - p.x) / near * 1.5, z = p.z + (D.z - p.z) / near * 1.5; if (near > 2.2 && !walk(x, z, near > 7 && !D.said ? GO.run : GO.trot, dt, 0.35)) return; if (!face(you(), dt, 0.5)) return;
    if (!D.said) { if (pose('stand', 'Wag')) { if (!D.wags) { D.wags = 2.6; if (chance(G.day * 24 + Math.floor(G.hour), 'woof') < 0.5) sfx('bark'); } if ((D.wags -= dt) <= 0) { D.wags = 0; D.said = true; D.hello = 60; } } } else { pose('sit'); if (D.t > 9 && D.t - dt <= 9 && D.pose === 'sit') once('Tilt'); }
    if (near > 6 && D.said) go(comesAlong(spell, D.patted, yours) ? 'along' : 'home'); return;
  }
  const late = !R.noAlive && spell && scoutDay(G.day, G.hour, 'clear', spell, 0) === 'sleep'; if (late && (D.act === 'along' || D.act === 'watch')) { go('home'); return; }   // home by dark
  if (D.act === 'along') {
    if (yours > FAR.known) { go('watch'); return; } if (!comesAlong(spell, D.patted, yours) && yours < FAR.greet) { go('home'); return; } if (spell !== 'shadow') D.patted = Math.min(D.patted, 40);   // (once he has come along, he comes all the way)
    D.still = near < 3.4 ? D.still + dt : 0; if (near > 2.4 && (near > 3.4 || D.v > 0.1)) { const a = p.yaw + 2.5, x = p.x - Math.sin(a) * 1.7, z = p.z - Math.cos(a) * 1.7; walk(x, z, near > 7 ? GO.run : GO.trot, dt, 0.5); } else { D.v = 0; pose(D.still > 26 ? 'lie' : D.still > 4 ? 'sit' : 'stand'); } return;
  }
  if (D.act === 'watch') { D.v = 0; if (yours < FAR.known - 3) { go('along'); return; } if (face(you(), dt, 0.4)) pose('sit'); return; }
  atHome(dt, h);
}
/** the others: hens are for playing with, a goanna is for one bark and then hiding behind you, a cassowary is for sitting very still, and gulls are for running at */
function meet(dt, q) {
  const to = Math.atan2(q.x - D.x, q.z - D.z), bored = () => { D.bored = { ...D.bored, [q.kind]: R.t + 90 }; go('home'); };
  if (q.kind === 'cassowary') { const b = behind(q.x, q.z); if (D.near > 14 || walk(b.x, b.z, GO.trot, dt, 0.6)) pose('sit'); return; }
  if (q.kind === 'goanna') { if (!D.did) { if (face(to, dt)) { D.did = 1; once('Bark'); if (D.near < 25) sfx('bark'); } } else { const b = behind(q.x, q.z); if (D.near > 12 || walk(b.x, b.z, GO.trot, dt, 0.6)) { pose('sit'); if (D.t > 9) bored(); } } return; }
  if (q.kind === 'gull') { walk(q.x, q.z, GO.run, dt, 0.3); if (!D.did && D.near < 25) { D.did = 1; sfx('bark'); } if (D.t > 8) bored(); return; }   // (he has never caught one)
  if (!D.did) { if (far(q.x, q.z) > 2.2) walk(q.x, q.z, GO.trot, dt, 2); else if (face(to, dt)) { D.did = 1; once('Bow', () => { D.did = 2; if (D.near < 20) sfx('bark'); }); } } else if (D.did === 2) bored();
}
/** rain in his coat: he shakes it out when it is over, or when he is under a roof */
function weather(dt) { const rain = G.weather === 'rain' || G.weather === 'storm', dryHere = !rain || isRoofed(D.x, D.z); if (!dryHere) { D.wet = Math.min(20, D.wet + dt); return; } if (D.wet < 8) { D.wet = 0; return; } if (D.pose !== 'stand' || D.change || D.v > 0.05) { if (!D.change && D.v <= 0.05 && D.act === 'home') pose('stand'); return; } D.wet = 0; once('Shake'); if (D.near < 12) sfx('flap'); for (let i = 0; i < 3; i++) setTimeout(() => puff(D.x, D.y + 0.35, D.z, 0xcfe4ea, 7, { size: 0.05, speed: 1.6, up: 1.2 }), 250 + i * 260); }
function updateScout(dt) {
  if (!D.m || !R.started) return; if (D.loft) { const a = D.loft, g = D.m.g; g.visible = Math.hypot(G.p.x - a.x, G.p.z - a.z) < 50; g.position.set(a.x, a.y, a.z); g.rotation.y = a.yaw; D.poi.y = -50; D.play = null; D.stick.visible = false; D.near = 5; if (g.visible) { if (D.pose !== 'sit') pose('sit'); D.b.step(dt, { near: 5 }); } return; }   // (hiding: src/world/friends.js)
  const p = G.p, h = home(), g = D.m.g; let d = D.near = Math.hypot(p.x - D.x, p.z - D.z); const off = Math.hypot(D.x - h.x, D.z - h.z);
  if (off > FAR.known + 12 || off > 14 && d > 60) { move(h); d = D.near = Math.hypot(p.x - D.x, p.z - D.z); }   // (nobody saw)
  g.visible = d < 70; if (!g.visible) { D.play = null; D.stick.visible = false; return; } const v0 = D.v; D.turn = 0; D.patted += dt; D.hello -= dt; if (d > 25) D.hello = 0;
  if (!R.panel && !R.sleeping && !R.cinematic) {
    const x = D.x, z = D.z; act(dt, h, meets(h)); stickStep(dt); weather(dt); holeStep(h); if (Math.hypot(D.x - x, D.z - z) < 1e-5) D.v = Math.max(0, D.v - dt * 5);
    if (d < 0.62 && !R.aboard) { const k = dt * 1.1, c = collide(D.x + (D.x - p.x) / Math.max(d, 0.05) * k, D.z + (D.z - p.z) / Math.max(d, 0.05) * k, 0.2); if (dry(c[0], c[1])) { D.x = c[0]; D.z = c[1]; } }   // he makes room, so he is never in a doorway
    if (seasonAt(G.day).day >= 30 && d < 4.5 && D.v < 0.1 && D.act !== 'home' && (D.pantT = (D.pantT || 3) - dt) <= 0) { D.pantT = 4 + Math.random() * 5; sfx('pant'); }
  } else D.v = 0;
  D.y += (groundAt(D.x, D.z) - D.y) * Math.min(1, dt * 14); g.position.set(D.x, D.y, D.z); g.rotation.y = D.yaw; const n = D.m.now().name, eyes = n === 'Sleep' || n === 'Sniff' || n === 'Dig' || n === 'Pick' || n === 'Growl' || d > 9 || v0 > 2.4;
  if (d < 40) D.b.step(dt, { speed: D.change ? 0 : clamp(D.v, 0, 6), turn: D.v > 0.05 || D.pose !== 'stand' ? 0 : D.turn, near: d, look: eyes ? null : { x: p.x, y: p.y + 1.3, z: p.z }, ground: D.pose === 'stand' ? groundAt : null }); if (D.play && (D.play.stage === 'back')) mouth();
  Object.assign(D.poi, { x: D.x, y: D.y + 0.4, z: D.z });
}
sight('scout', () => !D.m || !D.m.g.visible ? null : { x: D.m.g.position.x, y: D.m.g.position.y + 0.3, z: D.m.g.position.z, doing: D.play && (D.play.stage === 'back' || D.play.stage === 'drop') ? 'stick' : '', spell: spellOf('scout') });
export { D as SCOUT, MEET as SCOUT_MEETS, scoutArrives, updateScout, camp, home as scoutHome, move as moveScout, go as scoutGo };
