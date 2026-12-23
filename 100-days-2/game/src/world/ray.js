// The stingray in the running game. It comes over the sand with a wave running along its edges, digs a pit, and beats the sand over itself until only its
// eyes stick out. They follow you. Go softly, and it slides away; run, and it is off in a cloud, lies down again further on, and buries itself again. It never
// just disappears near you. The rules: src/game/ray.js. R.noAlive (tests): it lies still where it first was.
import * as THREE from 'three';
import { cyl, part, merge, sph } from '../core/geometry.js';
import { angDiff, clamp } from '../core/math.js';
import { MAT_VC } from '../gfx/core.js';
import { G, R } from '../state.js';
import { FLATS, RAY_FAR as FAR, RAY_GO as GO } from '../data/ray.js';
import { rayLikes, rayMinds, raySting } from '../game/ray.js';
import { seasonAt } from '../game/season.js';
import { tidePart } from '../game/tide.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { hurtPlayer } from '../player/health.js';
import { hint } from '../ui/hud.js';
import { lives, spellOf } from './alive.js';
import { heightAt } from './terrain.js';
import { seaDepth, seaLevel } from './sea.js';
import { spotAt, reefAt } from './spots.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { coralIn, meet, REEF_NOW } from './reef.js';

lives('ray', ['ray']);
const SAND = 0xcdbb93, SEE = 24, GAP = 1.9;
/* act: come, dig, lie (buried or not), slide, flee. sunk: 0 on the sand, 1 under it, eyes out */
const V = { m: null, asked: false, on: false, act: 'lie', t: 6, x: 0, y: 0, z: 0, yaw: 0, v: 0, sunk: 0, to: null, gone: 0, warned: false, at: 0, pits: null, flat: '', eyes: [], look: 0 };
const far = (x, z) => Math.hypot(G.p.x - x, G.p.z - z), slope = (x, z) => Math.max(Math.abs(heightAt(x + 0.5, z) - heightAt(x - 0.5, z)), Math.abs(heightAt(x, z + 0.5) - heightAt(x, z - 0.5)));
const sandy = (x, z) => { const s = spotAt(x, z); return (s === 'beach' || s === 'reef' && reefAt(x, z) < 0.6) && !coralIn(Math.floor(x / GAP), Math.floor(z / GAP)); };
const suits = (x, z) => sandy(x, z) && slope(x, z) < 0.35 && rayLikes(seaDepth(x, z), tidePart(G.day, G.hour), spellOf('ray'), seasonAt(G.day).water);
/** the flat of these days, if you are near it */
const flat = () => { const f = FLATS[spellOf('ray')]; return f && far(...f) < 60 ? f : null; };
function place(a0, r0, r1, x0 = G.p.x, z0 = G.p.z, wide = 6.28) { for (let i = 0; i < 9; i++) { const a = a0 + (Math.random() - 0.5) * wide, d = r0 + Math.random() * (r1 - r0), x = x0 + Math.sin(a) * d, z = z0 + Math.cos(a) * d; if (suits(x, z)) return [x, z]; } return null; }
/** the pits it digs for its food: round dishes in the sand, all in one place, a new one every day it is there */
function pits() {
  const s = spellOf('ray'), f = FLATS[s] && far(...FLATS[s]) < 130 ? FLATS[s] : null, k = f ? s + G.day : ''; if (V.flat === k) return; V.flat = k; if (V.pits) { R.scene.remove(V.pits); V.pits.geometry.dispose(); V.pits = null; } if (!f) return;
  const l = [], n = 5 + G.day % 4; for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, r = 1.4 + Math.sqrt(i) * 2.3, x = f[0] + Math.sin(a) * r, z = f[1] + Math.cos(a) * r, y = heightAt(x, z), fresh = i > n - 3 ? 1 : 0.72, tx = Math.atan((heightAt(x, z + 0.4) - heightAt(x, z - 0.4)) / 0.8), tz = Math.atan((heightAt(x + 0.4, z) - heightAt(x - 0.4, z)) / 0.8);
    l.push(part(cyl(0.44, 0.34, 0.012, 18), i > n - 3 ? 0x8d7a56 : 0xa8956c, [x, y + 0.012, z], [-tx, 0, tz], null, 0.02), part(cyl(0.22, 0.18, 0.012, 14), i > n - 3 ? 0x6f5f42 : 0x937f5a, [x, y + 0.020, z], [-tx, 0, tz], null, 0.02)); for (let q = 0; q < 12; q++) { const b = q / 12 * 6.283, px = x + Math.sin(b) * 0.50, pz = z + Math.cos(b) * 0.50; l.push(part(sph(1, 7, 4), SAND, [px, heightAt(px, pz) - 0.01, pz], [0, b, 0], [0.16, 0.055 * fresh, 0.09], 0.03)); } }
  V.pits = new THREE.Mesh(merge(l), MAT_VC); V.pits.receiveShadow = true; R.scene.add(V.pits);
}
const cloud = (n, up = 0.4) => puff(V.x, V.y + 0.12, V.z, SAND, n, { size: 0.35, speed: 1, up });
function to(act) { V.act = act; V.t = 0; V.gone = 0; }
const away = () => { V.on = false; V.m.g.visible = false; V.t = 25 + Math.random() * 50; };
/** swims on, over the sand, never where it is too shallow. true when it got there */
function swim(yaw, pace, dt, turn = 2.2) {
  V.v += (pace - V.v) * Math.min(1, dt * (pace > 2 ? 7 : 1.8)); const deep = a => { const x = V.x + Math.sin(a) * (0.9 + V.v * 0.5), z = V.z + Math.cos(a) * (0.9 + V.v * 0.5); return seaDepth(x, z) > 0.38; }; let want = yaw; if (!deep(want)) for (const a of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) if (deep(yaw + a)) { want = yaw + a; break; }
  const off = angDiff(V.yaw, want), k = clamp(off * 4, -turn, turn) * dt; V.yaw += k; V.lean += (clamp(-off, -0.6, 0.6) * 0.6 - V.lean) * Math.min(1, dt * 4); const nx = V.x + Math.sin(V.yaw) * V.v * dt, nz = V.z + Math.cos(V.yaw) * V.v * dt; if (seaDepth(nx, nz) > 0.3) { V.gone += Math.hypot(nx - V.x, nz - V.z); V.x = nx; V.z = nz; } else V.v *= 0.8;
}
function arrive() {
  const f = flat(), p = G.p, near = f ? place(0, 0, 7, f[0], f[1]) : null, a = near && far(...near) > 6 ? near : place(0, 8, 14); if (!a) { V.t = 4; return; }
  Object.assign(V, { on: true, warned: false, v: 0, lean: 0, sunk: 0, to: a, x: a[0], z: a[1], yaw: Math.random() * 6.28 }); V.y = heightAt(V.x, V.z) + 0.07; V.m.g.visible = true; V.m.play(null);
  /* it swims in from where you can't see it, or it has been here all along */
  const from = R.noAlive ? null : place(Math.atan2(a[0] - p.x, a[1] - p.z), 9, 13, a[0], a[1], 2); if (from && far(...from) > 15) { V.x = from[0]; V.z = from[1]; V.yaw = Math.atan2(a[0] - from[0], a[1] - from[1]); V.y = heightAt(V.x, V.z) + 0.4; to('come'); } else { V.sunk = R.noAlive ? 0 : 1; to('lie'); }
}
function think(dt, speed) {
  const p = G.p, d = far(V.x, V.z), floating = R.dive || R.aboard, moved = V.act === 'come' || V.act === 'flee' || V.act === 'slide'; V.t += dt; let mind = R.aboard ? '' : rayMinds(d, speed); if (R.noAlive && mind === 'slide') mind = 'tail';
  if (V.act === 'lie' || V.act === 'dig') {
    if (mind && mind !== 'eyes' && !V.warned) { V.warned = true; if (!G.flags.ray) { G.flags.ray = 1; hint('🟤 A <b>stingray</b> on the bottom. Give it room.', 4); } if (V.act === 'dig') to('lie'); V.m.play('Threat', { once: true }); }
    if (mind === 'go') { const hurt = raySting(d, speed, floating); if (hurt) { hurtPlayer(hurt, 'hurt'); hint('Ouch! You stood on a <b>stingray</b>. Shuffle your feet.', 4); } V.m.play(null); V.way = Math.atan2(V.x - p.x, V.z - p.z); V.yaw += clamp(angDiff(V.yaw, V.way), -1.2, 1.2); cloud(12); meet('stingray'); to('flee'); return; }
    if (mind === 'slide') { V.m.play(null); V.way = Math.atan2(V.x - p.x, V.z - p.z) + (Math.random() - 0.5) * 0.8; cloud(3, 0.15); meet('stingray'); to('slide'); return; }
  }
  if (V.act === 'come') { const [x, z] = V.to, l = Math.hypot(x - V.x, z - V.z); swim(Math.atan2(x - V.x, z - V.z), Math.min(GO.swim, 0.25 + l * 0.6), dt); if (l < 0.35 || V.t > 30 || mind === 'go') to(mind === 'go' ? 'slide' : 'dig'); }
  else if (V.act === 'slide') { swim(V.way, V.gone > GO.slide - 1 ? 0.4 : GO.swim, dt); if (V.gone > GO.slide && d > 3 || V.t > 14) to('dig'); }
  else if (V.act === 'flee') { swim(V.way, V.gone > GO.settle - 2.5 ? 1 : GO.flee, dt, 4); if (V.gone > GO.settle || V.t > 12) to('dig'); }
  else if (V.act === 'dig') { V.v *= Math.max(0, 1 - dt * 3); if (!V.beat && V.t > 0.7) { V.beat = true; V.m.play('Bury', { once: true, fade: 0.2 }); } if (V.t > 0.7 && V.t < 2.9) { V.sunk = Math.min(1, (V.t - 0.7) / 2.2); if ((V.dust = (V.dust || 0) - dt) < 0) { V.dust = 0.22; cloud(4, 0.35); } } if (V.t > 3.1) to('lie'); }
  else if (!R.noAlive && V.sunk < 0.9 && d > FAR.eyes && V.t > 3) to('dig');   // (you came while it was at it)
  else if (!R.noAlive && V.sunk > 0.9 && d > 9 && V.t > 45 && Math.random() < dt / 30) { const a = place(Math.random() * 6.28, 3, 8, V.x, V.z); if (a) { V.to = a; to('come'); } }   // (another pit)
  if (V.act !== 'dig') V.beat = false; if (moved) { V.sunk = Math.max(0, V.sunk - dt * 3); if (d > 6) V.warned = false; } if (V.act === 'lie' && V.warned && d > 7) V.warned = false;
}
function updateRay(dt) {
  const p = G.p; if (!R.started) return; pits(); if (!V.m) { if (!V.asked && !R.panel && (seaDepth(p.x, p.z) > -0.3 && Math.abs(p.x) < 900 && sandy(p.x, p.z) || REEF_NOW.near > 0.3)) { V.asked = true; loadWildlife(['Stingray']).then(() => { const m = V.m = wildlife('Stingray'); if (!m) return; m.g.rotation.order = 'YXZ'; m.g.visible = false; m.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); V.eyes = ['EyeL', 'EyeR'].map(n => m.bone(n)).filter(Boolean); R.scene.add(m.g); }); } return; }
  const speed = Math.hypot(p.x - V.px, p.z - V.pz) / Math.max(dt, 1e-3); V.px = p.x; V.pz = p.z; V.fast = (V.fast || 0) + ((speed < 30 ? speed : 0) - (V.fast || 0)) * Math.min(1, dt * 8);
  if (!V.on) { if ((V.t -= dt) > 0 || seaDepth(p.x, p.z) < 0.35 || R.flood > 0) return; arrive(); return; }
  const live = !R.panel && !R.sleeping && !R.cinematic; if (live) think(dt, V.fast);
  const d = far(V.x, V.z), floor = heightAt(V.x, V.z), swims = V.act === 'come' || V.act === 'flee' || V.act === 'slide', up = swims ? Math.min(0.42, Math.max(0.12, seaDepth(V.x, V.z) - 0.22)) : 0.05 - V.sunk * 0.108, y = floor + up; V.y += (y - V.y) * Math.min(1, dt * (swims ? 2.5 : 4)); if (V.act === 'lie') V.y = Math.min(V.y, y + 0.05);
  const g = V.m.g, e = 0.35, sx = Math.sin(V.yaw), cz = Math.cos(V.yaw), flatK = swims ? 0 : 1, tip = Math.atan2(heightAt(V.x + sx * e, V.z + cz * e) - heightAt(V.x - sx * e, V.z - cz * e), 2 * e), roll = Math.atan2(heightAt(V.x + cz * e, V.z - sx * e) - heightAt(V.x - cz * e, V.z + sx * e), 2 * e); V.lean = swims ? V.lean : V.lean * Math.max(0, 1 - dt * 4);
  g.position.set(V.x, V.y, V.z); g.rotation.set(-tip * (flatK || 0.5), V.yaw, roll * flatK + V.lean); V.m.detail(d); V.m.still(swims ? (V.v < 0.35 ? 'Glide' : 'Idle') : V.sunk > 0.6 ? 'Buried' : 'Idle'); V.m.step(dt, swims && V.v > 0.3 ? V.v : 0);
  /* its eyes: on you, from 5 metres */
  const see = d < FAR.eyes + 1 && !R.aboard ? clamp(angDiff(V.yaw, Math.atan2(p.x - V.x, p.z - V.z)), -1.3, 1.3) : 0; V.look += (see - V.look) * Math.min(1, dt * 6); for (const b of V.eyes) b.rotation.y = V.look;
  if (d > SEE + (V.act === 'flee' ? 6 : 0)) away();
}
sight('ray', () => !V.on || !V.m.g.visible ? null : { x: V.x, y: V.y + 0.04, z: V.z, yaw: V.yaw, doing: V.m.now().name === 'Threat' ? 'tail' : '', spell: spellOf('ray') });
export { V as RAY, updateRay, arrive as rayComes };
