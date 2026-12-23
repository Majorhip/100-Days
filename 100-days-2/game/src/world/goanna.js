// The goanna in the running game: it warms up, walks for hours with its nose in every hole, stands up to look, and goes up a tree if you come too near,
// always on the far side of the trunk. Its day: src/game/goanna.js; how it walks: walker.js. R.noAlive (tests): it lies in the sun.
import * as THREE from 'three';
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { GOANNA_AT as AT, GOANNA_TREES as TREES, GOANNA_FAR as FAR, GOANNA_GO as GO } from '../data/goanna.js';
import { goannaDay, goannaDoes, goannaLong, goannaFear } from '../game/goanna.js';
import { seasonAt } from '../game/season.js';
import { lives, spellOf } from './alive.js';
import { ring, softly, scared } from './used.js';
import { walker } from './walker.js';
import { NODES } from './nodes.js';
import { heightAt } from './terrain.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { SCOUT_MEETS } from './scout.js';
import { sfx } from '../audio/audio.js';

lives('goanna', ['goanna']);
const Q = { w: null, on: false, act: 'day', t: 0, n: 0, stop: 0, what: null, left: 0, tree: null, high: 0, side: 0, to: 0, k: 0, down: 0, calm: 0, bed: null, trees: null };
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), A = new THREE.Quaternion(), B = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function buildGoanna() { Q.w = walker('Goanna', { wide: 0.18, seen: 60, round: 3.4, speed: 8, slope: true }); Q.w.hold = onTree; }
const trees = () => Q.trees = Q.trees || NODES.filter(n => TREES[n.t] && n.col && Math.hypot(n.x - AT.bed[0], n.z - AT.bed[1]) < 130);
const nearest = (x, z) => trees().filter(n => !n.gone).reduce((b, n) => { const d = Math.hypot(n.x - x, n.z - z); return d < b[0] ? [d, n] : b; }, [1e9, null])[1];
const cool = () => seasonAt(G.day).day < 28.5;
/** it lies along the trunk: nose up, or nose down; k: 0 on the ground, 1 all of it on the tree */
function onTree(g) {
  const t = Q.tree; if (!t || Q.k <= 0) return; const s = Math.sin(Q.side), c = Math.cos(Q.side), r = trunkAt(t, Q.side, Q.high); Y.set(s, 0, c); X.crossVectors(UP, Y); Z.copy(UP).multiplyScalar(Math.cos(Q.down * Math.PI)).addScaledVector(X, Math.sin(Q.down * Math.PI)); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); A.setFromRotationMatrix(M);
  const k = Q.k * Q.k * (3 - 2 * Q.k); B.copy(g.quaternion).slerp(A, k); g.quaternion.copy(B); g.position.set(g.position.x + (t.x + s * r - g.position.x) * k, g.position.y + (heightAt(t.x, t.z) + Q.high - g.position.y) * k, g.position.z + (t.z + c * r - g.position.z) * k);
}
/** how thick the trunk is here: from its middle to the bark, on this side, so high up */
function trunkAt(t, side, h) { const rows = TREES[t.t], y = clamp((h / t.s - 0.4) / 0.6, 0, rows.length - 1.001), a = ((side - t.ry) / (Math.PI / 4) % 8 + 8) % 8, i = Math.floor(y), j = Math.floor(a), at = r => rows[r][j] + (rows[r][(j + 1) % 8] - rows[r][j]) * (a - j); return (at(i) + (at(i + 1) - at(i)) * (y - i)) * t.s; }
/** up that one. high: how far */
function climb(t, high) { Q.tree = t; Q.act = 'climb'; Q.t = 0; Q.to = high; Q.high = 0.45; Q.k = 0; Q.down = 0; Q.base = null; }
function put(day) {   // somewhere sensible for this hour, the first time you come near
  const w = Q.w; Q.bed = nearest(...AT.bed); Q.act = 'day'; Q.what = null; Q.k = 0; Q.tree = null; Q.calm = 0; Q.n = 0; if (day === 'tree') { Q.tree = Q.bed; Q.act = 'up'; Q.k = 1; Q.down = 0; Q.high = Q.to = GO.bed; Q.side = 0.7; w.put(Q.bed.x + Math.sin(Q.side), Q.bed.z + Math.cos(Q.side), Q.side + Math.PI); return; }
  const p = day === 'sun' ? sunny() : round()[Q.stop % round().length]; w.put(p[0], p[1], G.day);
}
const sunny = () => AT.sun[spellOf('goanna') === 'spot' ? 0 : G.day % AT.sun.length];
/** its round; and past your camp, if that is near: a fire, a table, a chest may smell of fish */
function round() { const s = G.structures.find(s => ['table', 'smoker', 'campfire', 'chest'].includes(s.k) && Math.hypot(s.x - AT.sun[0][0], s.z - AT.sun[0][1]) < AT.camp); if (!s) return AT.round; const a = Math.atan2(AT.sun[0][0] - s.x, AT.sun[0][1] - s.z); return [...AT.round, [s.x + Math.sin(a) * 1.3, s.z + Math.cos(a) * 1.3]]; }
function think(dt, day) {
  const w = Q.w, p = G.p, near = w.near, fear = R.noAlive || R.ride || R.aboard ? 0 : goannaFear(near / ring('goanna')); Q.t += dt;
  const pace = Math.hypot(p.x - (Q.px || p.x), p.z - (Q.pz || p.z)) / Math.max(dt, 1e-3); Q.px = p.x; Q.pz = p.z; if (Q.act === 'day' && fear < 2 && near < FAR.care * 1.6 && pace < 3) softly('goanna', dt); else if (Q.act === 'day' && fear === 3 && pace > 4 && pace < 30) scared('goanna');
  if (Q.act === 'climb') {   // to the foot of it, and up
    const t = Q.tree, a = Q.base = Q.base === null ? Math.atan2(w.x - t.x, w.z - t.z) : Q.base, r = t.col.r + 0.42; if (Q.k <= 0) { if (!w.walk(t.x + Math.sin(a) * r, t.z + Math.cos(a) * r, day === 'tree' && near > 12 ? GO.walk : GO.run, dt, 0.16)) { if (Q.t < 160) return; } if (!w.face(a + Math.PI, dt, 0.3) && Q.t < 162) return; Q.side = a; }
    w.v = 0; Q.k = Math.min(1, Q.k + dt / 0.55); if (Q.k >= 1) { Q.act = 'up'; Q.calm = 0; if (near < 12) sfx('scrape'); } return;
  }
  if (Q.act === 'up') {   // round to the side where you are not
    const dh = Q.to - Q.high; Q.vh = clamp(dh * 3, -GO.climb, GO.climb); Q.high += Q.vh * dt; Q.down += (0 - Q.down) * Math.min(1, dt * 3); if (near < 14) { const far = Math.atan2(Q.tree.x - p.x, Q.tree.z - p.z), off = angDiff(Q.side, far); if (Math.abs(off) > 0.35) { Q.side += clamp(off, -1.1 * dt, 1.1 * dt); Q.vh = 0.3; } }
    w.x = Q.tree.x + Math.sin(Q.side) * (Q.tree.col.r + 0.3); w.z = Q.tree.z + Math.cos(Q.side) * (Q.tree.col.r + 0.3); Q.to = day === 'tree' ? GO.bed : GO.high; Q.calm = near > FAR.down ? Q.calm + dt : 0; if (day !== 'tree' && Q.calm > FAR.calm) { Q.act = 'down'; Q.t = 0; } return;
  }
  if (Q.act === 'down') {   // it turns round, comes down nose first, and off it goes
    if (near < FAR.puff + 1 && Q.k >= 1) { Q.act = 'up'; Q.calm = 0; return; } Q.vh = 0; if (Q.down < 1) { Q.down = Math.min(1, Q.down + dt / 1.1); Q.vh = 0.25; return; } if (Q.high > 0.42) { Q.vh = GO.climb * 0.7; Q.high -= Q.vh * dt; return; }
    w.yaw = Q.side; Q.k = Math.max(0, Q.k - dt / 0.6); if (Q.k <= 0) { Q.act = 'day'; Q.what = null; Q.tree = null; w.x += Math.sin(Q.side) * 0.05; w.b && w.b.moved(); } return;
  }
  if (fear === 3) { const t = nearest(w.x + Math.sin(w.you() + Math.PI) * 3, w.z + Math.cos(w.you() + Math.PI) * 3); if (t && w.far(t.x, t.z) < 40) { climb(t, GO.high); return; } }
  if (Q.act === 'puff') { w.v = 0; w.still('Threat'); w.face(w.you() + 0.75, dt, 0.25); if (!Q.hissed) { Q.hissed = true; sfx('hiss2'); } if (near > FAR.puff + 0.8) { Q.act = 'day'; Q.what = null; Q.hissed = false; } return; }
  if (fear === 2) { Q.act = 'puff'; return; } if (R.noAlive) { w.still('Bask'); return; }
  if (day === 'tree') { climb(Q.bed, GO.bed); return; }
  if (day === 'sun') { const [x, z] = sunny(); if (w.far(x, z) > 0.5 && !(Q.what === 'sun')) { w.still('Idle'); if (w.walk(x, z, GO.walk, dt, 0.4)) Q.what = 'sun'; } else { Q.what = 'sun'; w.still(fear ? 'Idle' : 'Bask'); } return; }
  const l = round(); if (Q.what === 'sun' || !Q.what) { Q.what = 'go'; Q.w.still('Idle'); }
  if (Q.what === 'go') { const [x, z] = l[Q.stop % l.length]; if (w.walk(x, z, GO.walk, dt, 0.3)) { Q.n++; Q.what = Q.stop % l.length >= AT.round.length ? 'nose' : goannaDoes(G.day, Q.n); Q.left = goannaLong(G.day, Q.what, Q.n); Q.stop++; } return; }
  w.still({ nose: 'Eating', dig: 'Dig', tall: 'Tall' }[Q.what] || 'Idle'); if (Q.what === 'dig' && w.near < 18 && (Q.dust = (Q.dust || 0) - dt) <= 0) { Q.dust = 0.45; puff(w.x + Math.sin(w.yaw) * 0.1, w.y + 0.04, w.z + Math.cos(w.yaw) * 0.1, 0x8a7050, 3, { size: 0.04, speed: 0.8, up: 0.6 }); } if ((Q.left -= dt) <= 0) Q.what = 'go';
}
function updateGoanna(dt) {
  const w = Q.w, p = G.p, d = Math.hypot(p.x - AT.sun[0][0], p.z - AT.sun[0][1]), live = R.started && !R.panel && !R.sleeping && !R.cinematic; R.goannaAt = null; if (d > 140) { if (Q.on) { Q.on = false; w.near = 1e9; if (w.g) w.g.visible = false; } return; }
  const day = R.noAlive ? 'sun' : goannaDay(G.hour, G.weather, spellOf('goanna'), cool()); if (!Q.on) { Q.on = true; put(day); } w.begin(); if (w.m) w.m.gait(Q.k > 0 ? 'Climb' : null); Q.vh = Q.vh || 0; if (live) think(dt, day); else { w.v = 0; Q.vh = 0; }
  if (Q.k > 0) w.still(Q.act === 'up' && Math.abs(Q.vh) < 0.04 ? 'Cling' : 'Cling'); const n = w.m && w.m.now().name;
  w.show(dt, Q.k > 0 ? { ground: null, turn: 0, speed: Q.k < 1 ? 0.4 : Math.abs(Q.vh) > 0.04 ? Math.abs(Q.vh) : 0 } : { look: w.near < FAR.care && (n === 'Idle' || n === 'Threat' || n === 'Bask') ? { x: p.x, y: p.y + 1, z: p.z } : null }); if (Q.act === 'day' || Q.act === 'puff') R.goannaAt = w;
}
SCOUT_MEETS.push(() => { const w = Q.w; return Q.on && w && w.near < 50 && Q.act === 'day' && w.m ? { x: w.x, z: w.z, kind: 'goanna' } : null; });
sight('goanna', () => Q.on && Q.w.g && Q.w.g.visible ? { x: Q.w.g.position.x, y: Q.w.g.position.y + 0.15, z: Q.w.g.position.z, yaw: Q.w.yaw, doing: Q.w.m.now().name === 'Tall' ? 'tall' : '', spell: spellOf('goanna') } : null);
export { Q as GOANNA, buildGoanna, updateGoanna };
