// The cassowary in the running game: a big shy bird that eats the fruit under the trees by the rainforest creek. First two of them, then dad alone on the eggs, and
// from day 61 dad with two striped chicks. Come too near, and it stands up tall and rumbles. Its rules: src/game/cassowary.js; how it walks: walker.js.
// R.noAlive (tests): it stands under its tree, and takes no notice of you.
import * as THREE from 'three';
import { angDiff, clamp } from '../core/math.js';
import { G, R } from '../state.js';
import { box, cyl, sph, part, merge } from '../core/geometry.js';
import { MAT_VC } from '../gfx/core.js';
import { CASS_AT as AT, CASS_FAR as FAR, CASS_KICK as KICK, CASS_GO as GO, CASS_SAYS as SAYS } from '../data/cassowary.js';
import { cassStage, chickSize, cassDay, cassDoes, cassLong, cassNext, kickCost } from '../game/cassowary.js';
import { levelOf } from '../data/difficulty.js';
import { chance } from '../game/money.js';
import { lives, spellOf, alive } from './alive.js';
import { walker } from './walker.js';
import { body } from './bodies.js';
import { collide } from './collision.js';
import { NODES } from './nodes.js';
import { heightAt, creekAt } from './terrain.js';
import { sight } from './sights.js';
import { SCOUT_MEETS } from './scout.js';
import { POIS } from '../player/targeting.js';
import { hurtPlayer } from '../player/health.js';
import { banner, hint, toast } from '../ui/hud.js';
import { showMessage } from '../ui/panels.js';
import { sfx } from '../audio/audio.js';

lives('cassowary', ['cassowary']);
const C = { w: null, mate: null, chicks: [], s: { mode: 'calm', t: 0, over: 0 }, on: false, day: 0, trees: [], fruit: null, nest: null, stage: '', what: null, left: 0, at: null, n: 0, tree: 0, you: null, push: null, moved: 0 };
const ok = (x, z) => creekAt(x, z) > 1.2 && Math.hypot(x - AT.at[0], z - AT.at[1]) < AT.most;
function buildCassowary(scene) {
  C.w = walker('Cassowary', { wide: 0.4, seen: 85, round: 2.6, speed: 4, ok }); C.mate = walker('Cassowary', { wide: 0.4, seen: 85, round: 2.6, speed: 4, size: 1.07, ok }); C.chicks = [0, 1].map(i => ({ i, w: walker('Chick', { wide: 0.12, seen: 45, round: 6, speed: 6, ok }), what: 'look', left: 0 }));
  // what has fallen from its tree: blue plums, some of them eaten; and the eggs, green as limes, on a bed of leaves
  const f = []; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 1.0 + Math.sqrt(i / 34) * 3.4; f.push([Math.cos(a) * r, Math.sin(a) * r, i % 6 === 5]); } C.plums = f; C.fruit = new THREE.Mesh(new THREE.BufferGeometry(), MAT_VC); C.fruit.visible = false; scene.add(C.fruit);
  const [nx, nz] = AT.nest, ny = heightAt(nx, nz), n = []; for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i / 70) * 0.8, lx = nx + Math.cos(a) * r, lz = nz + Math.sin(a) * r; n.push(part(box(0.24, 0.012, 0.09), [0x7a6238, 0x5d6b34, 0x8c7444][i % 3], [lx, heightAt(lx, lz) + 0.02 + (i % 4) * 0.008, lz], [0.1, a * 1.7, 0.1])); } for (let i = 0; i < 4; i++) n.push(part(sph(0.047, 12, 9), 0x8fb04a, [nx + [0.06, -0.06, 0.02, -0.02][i], ny + 0.065, nz + [0.05, 0.03, -0.07, 0.12][i]], [0, i, 0], [1, 1, 1.42]));
  C.nest = new THREE.Mesh(merge(n), MAT_VC); C.nest.receiveShadow = true; C.nest.visible = false; scene.add(C.nest);
  // Ray's sign, beside the creek
  const [x, z] = AT.sign, y = heightAt(x, z), yaw = Math.atan2(-740 - x, -284 - z), p = (px, py, pz) => [x + Math.cos(yaw) * px + Math.sin(yaw) * pz, y + py, z - Math.sin(yaw) * px + Math.cos(yaw) * pz], q = [part(cyl(0.05, 0.06, 2, 7), 0x77603f, p(0, 0.8, 0)), part(box(0.95, 0.80, 0.05), 0xf2c230, p(0, 1.6, 0.06), [0, yaw, 0]), part(box(0.84, 0.69, 0.02), 0x1f1d1a, p(0, 1.6, 0.09), [0, yaw, 0])];
  for (const [px, py, w, h, r, c] of [[-0.06, 1.62, 0.34, 0.20, 0.12, 0xf2c230], [0.13, 1.74, 0.06, 0.24, -0.15, 0x3f86d6], [0.19, 1.85, 0.12, 0.06, 0, 0x3f86d6], [0.15, 1.90, 0.05, 0.09, 0.2, 0xb79a6a], [-0.10, 1.44, 0.035, 0.24, 0.1, 0xf2c230], [0.03, 1.44, 0.035, 0.24, -0.15, 0xf2c230]]) q.push(part(box(w, h, 0.02), c, p(px, py, 0.105), [0, yaw, r]));
  const m = new THREE.Mesh(merge(q), MAT_VC); m.castShadow = m.receiveShadow = true; scene.add(m); POIS.push({ id: 'casssign', x, y: y + 1.5, z, reach: 4.2, tall: 0.3, label: 'Read the sign', act: () => showMessage('🦤 Cassowary', 'Too close? <b>Face it.</b><br><b>Back away, slowly.</b><br><br><span class="dim">Never run. Never feed it. Yes, it is a bird. No, it is not a big chicken. RAY</span>', null, 'OK') });
  body(() => C.on && C.w.g && C.w.g.visible ? [[C.w.x, C.w.z, 0.34]] : null);
  C.trees = AT.trees.map(([x, z]) => NODES.filter(n => (n.t === 'fig' || n.t === 'strangler') && Math.hypot(n.x - x, n.z - z) < 25).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]).filter(Boolean).map(n => ({ x: n.x, z: n.z, r: n.col ? n.col.r : 0.6 }));
}
/** the tree that has fruit now: another one every time it moves on */
const treeNow = () => { const q = alive().who.cassowary; return C.trees[((q ? q.n || 0 : 0) + Math.floor(((q && q.d) || 0) / 7)) % C.trees.length]; };
function litter(t) { const k = t.x + ',' + t.z; if (C.under === k) return; C.under = k; const l = []; for (const [dx, dz, half] of C.plums) { const x = t.x + dx, z = t.z + dz; if (creekAt(x, z) < 0.5) continue; l.push(part(sph(0.030, 8, 6), half ? 0xc9b98a : 0x3a4fb0, [x, heightAt(x, z) + 0.018, z], [dx, dz, 0], [1, half ? 0.6 : 1, 1.15])); } C.fruit.geometry.dispose(); C.fruit.geometry = merge(l); }
const spot = (k, r0, r1, x, z) => { for (let i = 0; i < 12; i++) { const a = chance(k + i * 7, 'cassa') * 6.28, r = r0 + (r1 - r0) * chance(k + i * 7, 'cassr'), p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (C.w.free(...p)) return p; } return [x, z + r1]; };
/** where that is: under its tree, on the bank, from tree to tree */
function place(where, n) { const t = treeNow(); if (where === 'bed') return AT.bed; if (where === 'nest') return AT.nest; if (where === 'drink') return AT.drink; if (where === 'walk') { const q = C.trees[Math.floor(n / 3) % C.trees.length]; return spot(G.day * 40 + n, 2, 7, q.x, q.z); } return spot(G.day * 40 + n, t.r + 0.9, 4.6, t.x, t.z); }
function start() {   // you come near: it is already there, in the middle of its day
  C.stage = cassStage(G.day); const where = R.noAlive ? 'tree' : cassDay(G.day, G.hour, spellOf('cassowary')); C.what = null; C.n = Math.floor(G.hour * 3); C.s = { mode: 'calm', t: 0, over: 0 }; C.push = null; const [x, z] = place(where, C.n); C.w.put(x, z, G.day * 2.4);
  C.mate.put(...spot(G.day + 3, 5, 9, x, z), G.day); C.mate.what = null; for (const q of C.chicks) { q.w.put(...spot(G.day * 3 + q.i, 1, 2.2, x, z), q.i); q.what = 'look'; q.left = 0; } C.nest.visible = C.stage === 'eggs'; if (C.mate.g) C.mate.g.visible = false; for (const q of C.chicks) if (q.w.g) q.w.g.visible = false; litter(treeNow());
}
/** left alone. where: from its rules */
function day(w, q, dt, where, far = 0) {
  if (!q.what || (q.left -= dt) <= 0 || q.where !== where) { q.n = (q.n || 0) + 1; q.where = where; q.what = R.noAlive ? 'look' : cassDoes(G.day, G.hour, where, q.n + far * 50); q.left = cassLong(G.day, q.what, q.n); const p = where === 'nest' || where === 'bed' ? place(where, 0) : q.what === 'drink' ? AT.drink : place(where, q.n + far * 11); q.at = far && (where === 'bed' || q.what === 'drink') ? [p[0] + 2, p[1] + 2.4] : p; if (q.what === 'look' || q.what === 'sit' && where !== 'bed' && where !== 'nest') q.at = null; }
  w.m && w.m.gait(null); if (R.noAlive) { w.still('Idle'); w.v = 0; return; } if (q.at) { w.still('Idle'); if (w.walk(...q.at, GO.walk, dt, where === 'nest' ? 0.12 : 0.35)) q.at = null; else { q.left += dt; return; } }
  if (q.what === 'drink' && !w.face(Math.atan2(-715 - w.x, -300 - w.z), dt, 0.25)) return; w.still({ eat: 'Eating', drink: 'Drink', sit: 'Sit' }[q.what] || 'Idle');
}
/** a story's day, or your hands are full: it leaves you in peace */
const busy = () => !!(R.noAlive || R.fish || R.aboard || R.ride || R.dive || R.seat || R.panel);
function mood(next) {
  const s = C.s, was = s.mode; s.mode = next.mode; s.t = 0; const w = C.w; w.busy = false; C.what = null;
  if (next.mode === 'warn') { s.ran = false; s.rumble = 1.3; if (was !== 'stand') { banner(...SAYS.sign); } } if (next.mode === 'calm') s.over = next.over || 0; if (next.mode === 'charge') { s.ran = s.ran || C.you.speed > GO.fast; sfx('claws'); }
  if (next.mode === 'stand') { sfx('rumble'); hint(SAYS.bluff, 4); }
  if (next.mode === 'kick') { w.once('Kick'); s.hit = 0.52; }
  if (next.well) { const a = alive().helped, first = !a.cassowary; if (first) a.cassowary = G.day; if (first || !(C.praise === G.day)) { C.praise = G.day; toast(SAYS.good, 'ok', 5000); if (first) sfx('discover'); } }
}
function kicked() {
  const p = G.p, w = C.w, a = Math.atan2(p.x - w.x, p.z - w.z); C.push = { x: Math.sin(a), z: Math.cos(a), left: KICK.push }; const n = kickCost(levelOf(G), p.hp);
  if (n > 0) hurtPlayer(n, 'kick'); else { R.shake = 0.3; sfx('thunk'); } hint(KICK[levelOf(G)] ? SAYS.kick : SAYS.shove, 5);
}
function chick(q, dt, scared) {   // beside him, a peck here and there, and behind him when it gets loud
  const w = q.w, d = C.w, k = q.i ? 1 : -1, big = chickSize(G.day), a = scared ? d.you() + Math.PI + k * 0.5 : d.yaw + Math.PI + k * 1.0, r = scared ? 1.7 : 1.5, x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r, l = w.far(x, z), sit = d.m && d.m.now().name === 'Sit';
  if (l > (q.go ? 0.45 : scared ? 0.8 : 1.5)) { q.go = true; w.m && w.m.gait(null); w.still('Idle'); if (w.walk(x, z, scared || l > 2.2 ? 1.9 * Math.sqrt(big) : 0.55 * big, dt, 0.4)) q.go = false; return; } q.go = false; if (scared) { w.still('Idle'); w.v = 0; w.face(d.you(), dt, 0.4); return; }
  if ((q.left -= dt) <= 0) { q.left = 2 + Math.random() * 5; q.what = q.what === 'eat' ? 'look' : 'eat'; if (Math.random() < 0.10) sfx('cheep'); } w.v = 0; w.still(sit ? 'Sit' : q.what === 'eat' ? 'Eating' : 'Idle');
}
function updateCassowary(dt) {
  const p = G.p, d = Math.hypot(p.x - AT.at[0], p.z - AT.at[1]), w = C.w; if (C.push) { const s = Math.min(C.push.left, dt * 9), c = collide(p.x + C.push.x * s, p.z + C.push.z * s, 0.35); p.x = c[0]; p.z = c[1]; if ((C.push.left -= s) <= 0) C.push = null; }
  if (d > 175) { if (C.on) { C.on = false; for (const q of [w, C.mate, ...C.chicks.map(c => c.w)]) { q.near = 1e9; if (q.g) q.g.visible = false; } C.fruit.visible = C.nest.visible = false; } return; } if (!C.on || C.stage !== cassStage(G.day)) { C.on = true; start(); }
  C.fruit.visible = d < 90; litter(treeNow()); const live = R.started && !R.panel && !R.sleeping && !R.cinematic, s = C.s, two = C.stage === 'pair', kids = C.stage === 'chicks'; w.begin(); C.mate.hide = !two; for (const q of C.chicks) { q.w.hide = !kids; const k = chickSize(G.day); if (q.w.size !== k) { q.w.size = k; if (q.w.g) q.w.g.scale.setScalar(k); } }
  if (live) {
    const y = C.you, speed = y ? Math.hypot(p.x - y.x, p.z - y.z) / Math.max(dt, 1e-3) : 0; C.moved += (Math.min(speed, 12) - C.moved) * Math.min(1, dt * 5); const a = w.you() + Math.PI, you = { x: p.x, z: p.z, far: w.near, speed: C.moved, facing: Math.cos(p.yaw - Math.PI - a) > 0.4, out: !ok(p.x, p.z), busy: busy() }; C.you = you;
    s.t += dt; if (s.over > 0) s.over -= dt; const next = cassNext(s, you); if (next) mood(next); const m = s.mode;
    if (m === 'calm') day(w, C, dt, R.noAlive ? 'tree' : cassDay(G.day, G.hour, spellOf('cassowary')));
    else if (m === 'look') { w.v = 0; if (C.stage === 'eggs') w.still('Sit'); else { w.still('Idle'); w.face(w.you(), dt, 0.7); } }
    else if (m === 'warn') { w.v = 0; w.face(w.you(), dt, 0.3); s.rumble -= dt; if (s.rumble > 0) w.still('Tall'); else { w.still('Threat'); if (s.rumble < -0.35 && !s.heard) { s.heard = true; sfx('rumble'); } if (s.rumble < -2.35) { s.rumble = 1.2; s.heard = false; } } }
    else if (m === 'charge') { const near = FAR.stop - 0.5, b = w.you(); w.still('Tall'); w.m && w.m.gait(null); w.walk(p.x - Math.sin(b) * 0.2, p.z - Math.cos(b) * 0.2, GO.run, dt, near); }
    else if (m === 'stand') { w.still(s.t < 1.4 ? 'Threat' : 'Tall'); w.v = 0; w.face(w.you(), dt, 0.25); }
    else if (m === 'kick') { w.v = 0; if (s.hit > 0 && (s.hit -= dt) <= 0) { if (w.near < FAR.kick + 0.8) kicked(); } }
    else { w.v = 0; w.still('Tall'); }
    if (two) { const q = C.mate; q.begin(); if (m === 'calm' || m === 'look') day(q, q, dt, cassDay(G.day, G.hour, spellOf('cassowary')), 1); else { q.what = null; if (q.near < 14) { const b = q.you() + Math.PI; q.m && q.m.gait('Trot'); q.walk(q.x + Math.sin(b) * 4, q.z + Math.cos(b) * 4, GO.trot, dt, 0.5); } else { q.m && q.m.gait(null); q.v = 0; q.still('Tall'); } } }
    if (kids) for (const q of C.chicks) { q.w.begin(); chick(q, dt, m !== 'calm' && m !== 'look'); }
  } else { w.v = 0; C.you = null; if (two) { C.mate.begin(); C.mate.v = 0; } if (kids) for (const q of C.chicks) { q.w.begin(); q.w.v = 0; } }
  const eye = o => { const n = o.m && o.m.now().name; return o.near < FAR.look && (n === 'Idle' || n === 'Tall' || n === 'Sit') && Math.abs(angDiff(o.yaw, o.you())) < 2 ? { look: { x: p.x, y: p.y + 1.5, z: p.z } } : {}; }; w.show(dt, eye(w)); if (two) C.mate.show(dt, eye(C.mate)); if (kids) for (const q of C.chicks) q.w.show(dt, eye(q.w));
}
SCOUT_MEETS.push(() => C.on && C.w.near < 50 && C.w.m ? { x: C.w.x, z: C.w.z, kind: 'cassowary' } : null);
sight('cassowary', () => C.on && C.w.g && C.w.g.visible ? { x: C.w.x, y: C.w.y + 0.95, z: C.w.z, yaw: C.w.yaw, doing: C.stage === 'chicks' ? 'chicks' : '', spell: C.stage === 'eggs' ? 'eggs' : spellOf('cassowary') } : null);
export { C as CASS, buildCassowary, updateCassowary };
