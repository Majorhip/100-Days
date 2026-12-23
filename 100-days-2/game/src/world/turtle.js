// The green turtle in the running game. She eats sea grass early and late, sleeps under a flat stone at midday and at night, and comes up for a breath about
// every 75 seconds. Slow swimmers may stay beside her; chase her and she is gone. On a reef that is not hers, one comes past now and then, as before.
// If the turtle of the story is free, she is the one on the grass, with the name you gave her. The rules: src/game/turtle.js. R.noAlive (tests): the same.
import * as THREE from 'three';
import { box, cyl, part, merge, sph } from '../core/geometry.js';
import { angDiff } from '../core/math.js';
import { MAT_VC, MAT_VC_DS } from '../gfx/core.js';
import { G, R } from '../state.js';
import { FIELDS, BREATH, TURTLE_FAR as FAR, TURTLE_GO as GO } from '../data/turtle.js';
import { turtleDay, nextBreath, turtleMinds } from '../game/turtle.js';
import { chance } from '../game/money.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { lives, spellOf } from './alive.js';
import { heightAt } from './terrain.js';
import { seaDepth, seaLevel } from './sea.js';
import { reefAt } from './spots.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { meet, REEF_NOW } from './reef.js';
import { swimmer } from './swimmer.js';
import { ring, softly, scared } from './used.js';

lives('turtle', ['turtle']);
/* t: seconds until one comes past on a reef; home: her field, or null for a passer-by; breath: seconds to the next; act: go, eat, sleep, rise, breathe, sink, flee */
const T = REEF_NOW.turtle = Object.assign(swimmer({ deep: GO.deep, turn: 0.7, quick: 0.8, steep: 0.55, low: 0.22 }), { m: null, asked: false, on: false, t: 6, act: 'go', at: 0, home: null, breath: 20, n: 0, breaths: 0, goal: null, left: 0, u: 0, field: '', mesh: null });
const dist = (x, z) => Math.hypot(G.p.x - x, G.p.z - z), eye = () => R.camera.position, away = () => Math.hypot(eye().x - T.x, eye().y - T.y, eye().z - T.z);
const calm = () => G.weather !== 'storm' && !(R.flood > 0);
/** her field of these days, if you are near it */
const field = () => { const f = FIELDS[spellOf('turtle')]; return f && dist(f.x, f.z) < 75 ? f : null; };
const storied = () => G.story && G.story.turtle && G.story.is && G.story.is.named ? G.story.turtle : '';

/* ---------- the grass, and the flat stone ---------- */
function plant() {
  const k = Object.keys(FIELDS).find(k => dist(FIELDS[k].x, FIELDS[k].z) < 90) || ''; if (k === T.field) return; T.field = k; if (T.mesh) { for (const m of T.mesh) { R.scene.remove(m); m.geometry.dispose(); } T.mesh = null; } if (!k) return;
  const f = FIELDS[k], l = [], n = 330; for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / n) * (f.r + 1.5) + chance(i, 'g') * 0.5, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r, y = heightAt(x, z), h = 0.16 + 0.20 * chance(i, 'h') * (r > f.r ? 0.6 : 1); for (let q = 0; q < 3; q++) { const b = a + q * 2.1; l.push(part(new THREE.PlaneGeometry(0.035, h, 1, 1), [0x4f7a35, 0x5f8a3c, 0x456b34][(i + q) % 3], [x + Math.sin(b) * 0.06, y + h * 0.46, z + Math.cos(b) * 0.06], [0.25 * Math.sin(b), b, 0.3 * Math.cos(b * 2)], null, 0.05)); } }
  const g = new THREE.Mesh(merge(l), MAT_VC_DS), sx = f.x + f.ledge[0], sz = f.z + f.ledge[1], sy = heightAt(sx, sz), s = [part(box(2.6, 0.32, 1.9), 0x7d7362, [sx, sy + 0.92, sz], [0.05, 0.3, -0.10], null, 0.10), part(sph(1, 8, 6), 0x877b68, [sx + 1.25, sy + 0.30, sz - 0.2], null, [0.50, 0.62, 0.80], 0.10), part(sph(1, 8, 6), 0x74695a, [sx - 0.6, sy + 0.26, sz - 0.95], null, [0.75, 0.60, 0.35], 0.10), part(cyl(0.20, 0.30, 0.22, 8), 0xb0705c, [sx + 0.4, sy + 1.16, sz + 0.3], null, null, 0.08), part(sph(1, 8, 5), 0x9a8f4a, [sx - 0.5, sy + 1.10, sz - 0.3], null, [0.30, 0.18, 0.28], 0.08)];
  const st = new THREE.Mesh(merge(s), MAT_VC); T.mesh = [g, st]; for (const m of T.mesh) { m.castShadow = false; m.receiveShadow = true; R.scene.add(m); }
}
const bed = f => [f.x + f.ledge[0] - 0.35, f.z + f.ledge[1] + 0.25];

/* ---------- what she does ---------- */
const to = act => { T.act = act; T.at = 0; };
function somewhere() {
  const f = T.home; if (f) { const a = chance(G.day * 60 + ++T.n, 'eat') * 6.283, r = Math.sqrt(chance(T.n, 'eatr')) * (f.r - 1); T.goal = [f.x + Math.sin(a) * r, f.z + Math.cos(a) * r]; return; }
  const a = T.yaw + (Math.random() - 0.5) * 1.2; T.goal = [T.x + Math.sin(a) * 9, T.z + Math.cos(a) * 9];
}
function arrive() {
  const f = calm() ? field() : null; T.home = f; const [b0, b1] = BREATH.first; T.breath = b0 + Math.random() * (b1 - b0); T.pitch = T.roll = T.bend = T.vy = 0; T.goal = null;
  if (f) { const sleeps = turtleDay(G.hour) === 'sleep', [x, z] = sleeps ? bed(f) : [f.x + 2, f.z - 2]; Object.assign(T, { on: true, x, z, yaw: sleeps ? -1.9 : 1, v: 0, left: 5 + Math.random() * 12 }); T.y = heightAt(x, z) + (sleeps ? 0.13 : 0.24); to(sleeps ? 'sleep' : 'eat'); }
  else {
    if (!calm() || !R.swim && !R.dive || REEF_NOW.near < 0.3 || (T.t > 0)) return; let q = null; for (let i = 0; i < 10 && !q; i++) { const a = Math.random() * 6.28, d = 17 + Math.random() * 9, x = G.p.x + Math.cos(a) * d, z = G.p.z + Math.sin(a) * d; if (reefAt(x, z) > 0.2 && seaDepth(x, z) > 1.6) q = [x, z]; } if (!q) { T.t = 3; return; }
    const w = Math.atan2(G.p.x - q[0], G.p.z - q[1]); Object.assign(T, { on: true, x: q[0], z: q[1], y: heightAt(q[0], q[1]) + 0.8, yaw: w + 0.35, v: 0.7, life: 70 }); T.goal = [G.p.x + Math.cos(w) * 3.5, G.p.z - Math.sin(w) * 3.5]; to('go');
  }
  T.m.g.visible = true; T.m.play(null);
}
function leave() { T.on = false; T.m.g.visible = false; T.t = 25 + Math.random() * 50; }
/** beats, and long glides between them. true once she is there */
function cruise(dt, [x, z], y, pace = GO.swim) { const d = Math.hypot(x - T.x, z - T.z); T.u += dt; const glide = T.u % 11 > 6.6 && d > 2; T.swim(dt, Math.atan2(x - T.x, z - T.z), d < 1.2 ? 0.3 : glide ? GO.coast : pace, y); T.move = glide ? 'Glide' : Math.abs(T.bend) > 0.38 ? (T.bend > 0 ? 'TurnL' : 'TurnR') : 'Swim'; return d < 0.55; }
const sink = (y, dt) => { T.y += Math.max(-0.4 * dt, Math.min(0.4 * dt, (y - T.y) * dt * 1.5)); };
function think(dt, speed) {
  const p = G.p, floor = heightAt(T.x, T.z), top = seaLevel(), d = R.aboard ? 99 : away(), close = R.swim || R.dive, r = T.home ? ring('turtle') : 1; T.at += dt; T.breath -= dt; T.move = null; const nap = turtleDay(G.hour) === 'sleep';
  const mind = !close || T.act === 'flee' ? '' : turtleMinds(d, speed, r); if (T.home && close && d < FAR.kind && !mind && speed < FAR.fast) softly('turtle', dt);
  if (mind === 'flee') { if (T.home) scared('turtle'); T.away = Math.atan2(T.x - p.x, T.z - p.z); T.m.play(null); to('flee'); }
  else if (mind === 'turn' && T.act !== 'breathe' && T.act !== 'rise' && T.act !== 'round') { T.away = Math.atan2(T.x - p.x, T.z - p.z); T.m.play(null); to('round'); }
  if (T.act === 'flee') { T.swim(dt, T.away, GO.flee, Math.max(floor + 0.7, top - 2.2), 2); T.move = 'Swim'; if (T.at > 5 && d > 9) to('go'); }
  else if (T.act === 'round') { T.swim(dt, T.away + 0.5, GO.swim, floor + 0.9, 1.4); T.move = Math.abs(T.bend) > 0.38 ? (T.bend > 0 ? 'TurnL' : 'TurnR') : 'Swim'; if (T.at > 3 && d > FAR.turn * r + 0.6 || T.at > 9) to('go'); }
  else if (T.act === 'breathe') { T.swim(dt, T.yaw, 0.25, top - 0.12); T.y += (top - 0.12 - T.y) * Math.min(1, dt * 4); T.pitch *= 1 - Math.min(1, dt * 4); if (!T.blew && T.at > 0.7) { T.blew = true; T.breaths++; const x = T.x + Math.sin(T.yaw) * 0.6, z = T.z + Math.cos(T.yaw) * 0.6; if (dist(x, z) < 40) { sfx('blow', Math.max(0.05, 0.35 - dist(x, z) / 100)); puff(x, top + 0.3, z, 0xe8f2f4, 4, { size: 0.09, speed: 0.4, up: 0.7, life: 0.7 }); } } if (T.at > 2.7) { T.breath = nextBreath(G.day, ++T.n); T.blew = false; to('go'); if (T.home) T.goal = nap ? bed(T.home) : T.goal; } }
  else if (T.act === 'rise') { T.swim(dt, T.yaw, GO.rise + 0.15, top + 0.3); T.move = 'Swim'; if (T.y > top - 0.22) { T.y = Math.min(T.y, top - 0.10); T.m.play('Breathe', { once: true, fade: 0.3 }); to('breathe'); } }
  else if (T.breath < 0) { T.m.play(null); to('rise'); }
  else if (T.act === 'sleep') { const [x, z] = bed(T.home || FIELDS.grass); T.v = 0; T.x += (x - T.x) * Math.min(1, dt); T.z += (z - T.z) * Math.min(1, dt); sink(floor + 0.13, dt); T.pitch *= 1 - Math.min(1, dt * 2); T.roll *= 1 - Math.min(1, dt * 2); T.m.still('Sleep'); if (!nap) { T.goal = null; to('go'); } }
  else if (T.act === 'eat') { T.v *= 1 - Math.min(1, dt * 2); sink(floor + 0.24, dt); T.pitch *= 1 - Math.min(1, dt * 2); T.roll *= 1 - Math.min(1, dt * 2); T.m.still('Eating'); if ((T.left -= dt) < 0 || nap) { T.goal = null; to('go'); } }
  else { if (!T.goal) { if (T.home && nap) T.goal = bed(T.home); else somewhere(); } const last = Math.hypot(T.goal[0] - T.x, T.goal[1] - T.z), lies = T.home && nap, y = floor + (T.home && last < 3.5 ? 0.3 : 0.85); if (cruise(dt, T.goal, Math.min(y, top - 0.3)) || T.at > 60) { const high = T.y > floor + 0.7 && T.at < 60; if (lies && last < 1 && !high) to('sleep'); else if (T.home && high) { if (!lies) T.goal = null; } else if (T.home) { T.left = 9 + Math.random() * 16; to('eat'); } else { T.goal = null; to('go'); } } }
  if (!T.home && (T.life -= dt) < 0 && T.act === 'go') { T.goal = [T.x + Math.sin(Math.atan2(T.x - p.x, T.z - p.z)) * 9, T.z + Math.cos(Math.atan2(T.x - p.x, T.z - p.z)) * 9]; }
}
function updateTurtle(dt) {
  const p = G.p; if (!R.started) return; plant(); if (!T.m) { if (!T.asked && !R.panel && (REEF_NOW.near > 0.3 || field())) { T.asked = true; loadWildlife(['Turtle']).then(() => { const m = wildlife('Turtle'); if (!m) return; m.g.rotation.order = 'YXZ'; m.g.visible = false; m.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); R.scene.add(m.g); T.m = m; }); } return; }
  const speed = Math.hypot(p.x - T.px, p.z - T.pz) / Math.max(dt, 1e-3); T.px = p.x; T.pz = p.z; T.fast = (T.fast || 0) + ((speed < 30 ? speed : 0) - (T.fast || 0)) * Math.min(1, dt * 6);
  if (!T.on) { T.t -= dt; arrive(); if (!T.on) return; } const live = !R.panel && !R.sleeping && !R.cinematic; if (live) think(dt, T.fast);
  const d = away(), g = T.m.g; T.put(g); T.m.detail(d); const sw = T.move === 'Swim'; if (T.move && !sw) T.m.still(T.move); else if (sw) T.m.still('Glide'); T.m.step(live ? dt : 0, sw ? Math.max(0.35, T.v) : 0);
  if (!R.aboard && (R.dive && d < 5.5)) meet('turtle');
  if (T.home && live && storied() && d < 8 && T.said !== G.day && !R.toastBusy()) { T.said = G.day; hint('🐢 It\'s <b>' + storied().replace(/[<>&]/g, '') + '</b>! She has her tag on.', 4); }
  if (T.home ? !field() || !calm() && d > 30 : dist(T.x, T.z) > 30) leave();
}
sight('turtle', () => !T.on || !T.m.g.visible ? null : { x: T.x, y: T.y + 0.05, z: T.z, yaw: T.yaw, doing: T.act === 'breathe' ? 'breath' : '', spell: spellOf('turtle') });
export { T as TURTLE, updateTurtle, storied as turtleName };
