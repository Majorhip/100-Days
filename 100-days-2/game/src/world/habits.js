// What the fish on the reef are doing: waiting under a ledge, biting the coral, digging, queueing to be cleaned, sleeping in a bubble; the trevally that sweep
// through; and the ones that belong to one place: the clownfish and the giant clam. reef.js moves the fish and lets them leave when you come too near (that hasn't
// changed); here is only what they do when nobody bothers them. The rules: src/game/habits.js, the numbers: src/data/habits.js.
import * as THREE from 'three';
import { angDiff, clamp } from '../core/math.js';
import { MAT_VC_DS } from '../gfx/core.js';
import { G, R } from '../state.js';
import { LAST, SWEEP, GATHER, NEMO, CLAM } from '../data/habits.js';
import { SWIMMERS } from '../data/reef.js';
import { nextHabit, howLong, sweeps, often, howMany, gathers, shadowOn, isNight } from '../game/habits.js';
import { skyWords } from '../game/alive.js';
import { tinyGeos } from '../models/reef.js';
import { sfx } from '../audio/audio.js';
import { alive, lives, spellOf } from './alive.js';
import { heightAt } from './terrain.js';
import { seaDepth } from './sea.js';
import { puff } from './sky.js';

lives('trevally', ['trevally']);
/* corals: the ones that stand near you now (reef.js gives them); station: where fish are cleaned; hide: seconds the small ones stay hidden; gang: the surgeonfish */
const H = { corals: [], station: null, queue: [], hide: 0, sweep: 20, gang: { t: 0, yaw: 0, x: 0, z: 0, eat: false }, nemos: [], clams: [], tiny: null, cocoons: [], bumps: 0, sweeps: 0 };
const rnd = (a, b) => a + Math.random() * (b - a), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), LEDGE = c => (c.k === 'table' || c.k === 'plate') && c.s > 1.05, FOOD = c => c.k === 'brain' || c.k === 'staghorn' || c.k === 'table';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const lay = (mesh, i, x, y, z, yaw, pitch, sx, sy = sx, sz = sx) => mesh.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, 0)), _s.set(sx, sy, sz)));
const nearest = (list, f, ok, most) => { let best = null, d = most; for (const c of list) if (ok(c)) { const e = far(c, f); if (e < d) { d = e; best = c; } } return best; };

/* ---------- what stands here ---------- */
/** reef.js has put new coral round you: which of it matters to whom */
function planted(corals) {
  H.corals = corals; H.station = nearest(corals, G.p, c => c.k === 'brain' && c.s > 1.15, 20); const old = H.nemos; H.clams = []; H.nemos = [];
  for (const c of corals) { if (c.k === 'clam') H.clams.push({ c, i: H.clams.length, k: 1, t: 0 }); if (c.k === 'anemone' && H.nemos.length < NEMO.most - 1) for (const n of [0, 1]) { const was = old.find(q => q.n === n && far(q.c, c) < 0.1); H.nemos.push(was ? Object.assign(was, { c }) : { c, n, x: c.x, y: c.y + 0.4 * c.s, z: c.z, yaw: 0, t: 0, to: [0, 0, 0], v: 0 }); } }
}

/* ---------- what a fish does next ---------- */
const act = (f, name, secs, x, z, more = {}) => { f.act = name; f.t = secs + 8; f.stay = secs; f.goal = { x, z }; f.want = 0.55; f.hold = null; Object.assign(f, more); };
/** beside something, on the side the fish comes from: { x, z, yaw towards it } */
const beside = (c, f, d) => { const a = Math.atan2(f.x - c.x, f.z - c.z); return [c.x + Math.sin(a) * d, c.z + Math.cos(a) * d, a + Math.PI]; };
/** the trout and the cod each have a stone. A stone has one of them, or four trout on the days they come together */
function stoneFor(f) { const many = f.id === 'coraltrout' && gathers(G.day) ? GATHER.many : 1; return nearest(H.corals, f, c => LEDGE(c) && (c.at || []).filter(q => q !== f && q.on).length < many, 9); }
/** f has nothing to do. S: the reef's fish. Returns true if it has now */
function plan(f, S) {
  const y = heightAt(f.x, f.z), stone = f.id === 'coraltrout' || f.id === 'cod' ? f.stone && far(f.stone, f) < 12 && H.corals.find(c => far(c, f.stone) < 0.1) || stoneFor(f) : null;
  const food = nearest(H.corals, f, FOOD, 8), sand = !H.corals.some(c => far(c, f) < c.s * 0.6 + 0.4), what = nextHabit(f.id, G.hour, { ledge: !!stone, coral: !!food, sand, station: !!H.station && H.queue.length < 4 && far(H.station, f) < 12 }, Math.random()); f.nose = 0;
  if (what === 'ledge') { if (f.stone !== stone) { f.stone = stone; (stone.at = stone.at || []).push(f); f.on = true; } const n = stone.at.indexOf(f), a = (f.slot = f.slot === undefined ? stone.turn + n * 1.57 : f.slot), r = stone.s * (n % 2 ? 0.62 : 0.34); act(f, 'ledge', howLong('ledge', Math.random()), stone.x + Math.sin(a) * r, stone.z + Math.cos(a) * r, { hold: { yaw: a, up: 0.24 }, want: 0.7 }); return true; }
  if (what === 'bite') { const some = H.corals.filter(c => FOOD(c) && far(c, f) < 8), c = some[Math.floor(Math.random() * some.length)] || food, len = f.cm / 100 * 0.68, [x, z, a] = beside(c, f, c.s * 0.42 + len); act(f, 'bite', howLong('bite', Math.random()), x, z, { hold: { yaw: a, up: Math.min(0.55, c.s * 0.30) + 0.05 }, nose: 0.35, bit: 0 }); return true; }
  if (what === 'dig') { const a = f.yaw + rnd(-1, 1), d = rnd(0.8, 2); act(f, 'dig', howLong('dig', Math.random()), f.x + Math.sin(a) * d, f.z + Math.cos(a) * d, { hold: { yaw: a, up: 0.10 + f.cm / 100 * 0.42 }, nose: 0.95, bit: 0 }); return true; }
  if (what === 'clean') { H.queue.push(f); act(f, 'clean', 30, f.x, f.z); return true; }
  if (what === 'sleep') { const [x, z, a] = beside(food, f, food.s * 0.5 + f.cm / 100 * 0.6); act(f, 'sleep', 600, x, z, { hold: { yaw: a + 1.5, up: 0.16 + f.cm / 100 * 0.12 }, want: 0.4 }); return true; }
  if (what === 'gang') { const i = S.fish.indexOf(f); f.off = f.off || [Math.sin(i * 2.4) * (0.35 + i % 6 * 0.13), Math.cos(i * 2.4) * (0.35 + i % 6 * 0.13)]; f.act = 'gang'; f.t = 1e9; return true; }
  f.act = 'go'; return false;
}
/** it is off, or gone: whatever it was doing, it isn't now */
function drop(f, gone) { const i = H.queue.indexOf(f); if (i >= 0) H.queue.splice(i, 1); if (f.act && f.act !== 'gang') f.act = ''; f.nose = 0; f.hold = null; if (gone) f.on = false; }
/** every frame, for a fish that isn't leaving. Returns how it holds itself: { yaw, up, nose, still } or null (it just swims) */
function doing(f, dt, S) {
  const c = f.act; if (!c || c === 'go') return null;
  if (c === 'gang') { const g = H.gang; f.goal = { x: g.x + f.off[0], z: g.z + f.off[1] }; f.want = clamp(Math.hypot(f.goal.x - f.x, f.goal.z - f.z) * 0.8, 0.12, 1.3); f.nose = g.eat ? 0.7 : 0; return { yaw: g.yaw, up: g.eat ? 0.28 : f.up, nose: f.nose, still: Math.hypot(f.goal.x - f.x, f.goal.z - f.z) < 0.5, move: g.eat ? 0.05 : 0.35 }; }
  if (c === 'sweep') return { yaw: f.away, straight: true, up: 1.2 };
  if (c === 'clean') return queue(f, dt);
  const left = Math.hypot(f.goal.x - f.x, f.goal.z - f.z), there = left < 0.22; if (c !== 'hide') f.want = Math.min(0.75, 0.10 + left * 0.8); if (!there && !f.set) { if (f.t < f.stay) { f.t = -1; f.act = ''; } return { up: f.hold.up + 0.15 }; } f.set = true; f.stay -= dt; const h = f.hold; if (f.stay < 0) { f.set = false; f.nose = 0; if (c === 'ledge') { const a = f.slot + rnd(-0.6, 0.6); f.act = 'go'; f.goal = { x: f.x + Math.sin(a) * 3.4, z: f.z + Math.cos(a) * 3.4 }; f.want = 2.4; f.t = howLong('dash', Math.random()); f.home = { x: f.stone.x, z: f.stone.z }; } else { f.act = ''; f.t = -1; } return null; }
  if (c === 'bite') { const u = (f.stay % LAST.every) / LAST.every, n = Math.floor(f.stay / LAST.every); if (n !== f.bit) { f.bit = n; if (far(f, G.p) < 4) sfx('crunch', 0.10); if (Math.random() < 0.22) puff(f.x - Math.sin(f.yaw) * f.cm / 180, f.y - 0.05, f.z - Math.cos(f.yaw) * f.cm / 180, 0xf4ecd4, 5, { size: 0.05, speed: 0.12, up: -0.25, g: 0.15, life: 1.8 }); } return { yaw: h.yaw, up: h.up, nose: 0.25 + 0.35 * Math.sin(u * Math.PI) ** 4, still: true, push: 0.10 * Math.sin(u * Math.PI) ** 6 }; }
  if (c === 'dig') { const n = Math.floor(f.stay / 0.7); if (n !== f.bit) { f.bit = n; puff(f.x + Math.sin(f.yaw) * f.cm / 250, heightAt(f.x, f.z) + 0.05, f.z + Math.cos(f.yaw) * f.cm / 250, 0xd8c9a0, 4, { size: 0.08, speed: 0.25, up: 0.35, g: 0.5, life: 1.6 }); } const L = f.cm / 100, r = 0.40 * L; return { yaw: h.yaw + 0.15 * Math.sin(f.stay * 5), up: heightAt(f.x + Math.sin(f.yaw) * r, f.z + Math.cos(f.yaw) * r) - heightAt(f.x, f.z) + 0.03 + 0.55 * L, nose: 0.95 + 0.08 * Math.sin(f.stay * 9), still: true }; }
  if (c === 'sleep') { if (!isNight(G.hour)) f.stay = 0; return { yaw: h.yaw, up: h.up, still: true, asleep: true }; }
  if (c === 'hide' && H.hide <= 0) f.stay = 0; return { yaw: h.yaw, up: h.up, still: true };
}
/** at the cleaners': the first holds still over the coral with its nose up, the others wait in a line behind it */
function queue(f, dt) {
  const c = H.station, i = H.queue.indexOf(f); if (!c || i < 0) { drop(f); f.t = -1; return null; } const a = c.turn, len = f.cm / 100, d = i ? c.s * 0.5 + 0.35 + i * 0.75 : 0, x = c.x - Math.sin(a) * d, z = c.z - Math.cos(a) * d; f.goal = { x, z }; const off = Math.hypot(x - f.x, z - f.z), there = off < 0.25; f.want = Math.min(0.8, 0.2 + off); f.t = 30; f.slow = (f.slow || 0) + dt;
  if (!i && there) { f.stay = f.stay > 12 ? howLong('clean', Math.random()) : f.stay - dt; if (f.stay < 0) { drop(f); f.t = -1; f.act = ''; f.slow = 0; return null; } } else if (f.slow > 70) { drop(f); f.t = -1; f.slow = 0; return null; }
  return { yaw: there ? a : undefined, up: i ? 0.5 : c.s * 0.46 + 0.10 + len * 0.18, nose: there ? (i ? -0.1 : -0.35) : 0, still: there };
}
/** the trevally come: everybody small to the nearest coral */
function hideAll(S) { H.hide = howLong('hide', Math.random()); for (const f of S.fish) if (SWEEP.hides.includes(f.id) && !f.flee && f.act !== 'sleep') { const c = nearest(H.corals, f, c => c.s > 0.7, 9); if (!c) continue; drop(f); const [x, z, a] = beside(c, f, c.s * 0.42 + 0.12); act(f, 'hide', H.hide, x, z, { hold: { yaw: a + 1.3, up: 0.22 }, want: 2 }); f.set = false; f.off = f.off || [0, 0]; } }
/** S: the reef; add: reef.js's addFish */
function sweepBy(dt, S, add) {
  H.hide = Math.max(0, H.hide - dt); if (!R.swim && !R.dive || !sweeps(G.hour, spellOf('trevally')) || (H.sweep -= dt) > 0) return; H.sweep = howLong('sweep', Math.random()); const p = G.p;
  for (let k = 0; k < 10; k++) { const a = Math.random() * 6.28, side = Math.random() < 0.5 ? -1 : 1, x = p.x - Math.sin(a) * 15 + Math.cos(a) * SWEEP.beside * side, z = p.z - Math.cos(a) * 15 - Math.sin(a) * SWEEP.beside * side; let ok = true; for (let d = 0; d <= 28; d += 4) if (seaDepth(x + Math.sin(a) * d, z + Math.cos(a) * d) < 1.6) ok = false; if (!ok) continue;
    for (let i = 0; i < SWEEP.many; i++) { const f = add('gt', x - Math.sin(a) * i * 1.3 + rnd(-0.4, 0.4), z - Math.cos(a) * i * 1.3 + rnd(-0.4, 0.4)); if (!f) continue; Object.assign(f, { act: 'sweep', away: a, yaw: a, want: SWEEP.pace, spd: SWEEP.pace, t: 1e9 }); } H.sweeps++; hideAll(S); return; }
}
/** the surgeonfish go together, and turn together */
function gangGo(dt, S) {
  const l = S.fish.filter(f => f.act === 'gang'), g = H.gang; if (!l.length) { g.on = false; return; } if (!g.on) { g.on = true; g.x = l[0].x; g.z = l[0].z; g.t = 0; g.eat = false; }
  if ((g.t -= dt) < 0) { g.t = howLong('gang', Math.random()); g.eat = !g.eat && Math.random() < 0.55; if (!g.eat) { const c = nearest(H.corals, { x: g.x + rnd(-5, 5), z: g.z + rnd(-5, 5) }, () => true, 8); g.to = c ? Math.atan2(c.x - g.x, c.z - g.z) : rnd(0, 6.28); } } if (g.to === undefined) g.to = 0;
  if (!g.eat) { g.yaw += clamp(angDiff(g.yaw, g.to), -1, 1) * Math.min(1, dt * 3); const x = g.x + Math.sin(g.yaw) * 0.7 * dt, z = g.z + Math.cos(g.yaw) * 0.7 * dt; if (seaDepth(x, z) > 1) { g.x = x; g.z = z; } else { g.to = g.yaw + 2.5; } }
}
/** how likely each kind is now, and how many fish there are after a storm */
const many = most => howMany(most, skyWords(alive().sky, G.day).storm), likely = kind => often(kind, spellOf('trevally'));

/* ---------- the clownfish, the cleaners, the bubbles and the clam ---------- */
let still = 0, bumper = null, cx = 0, cy = 0, cz = 0;
function build(scene, nClean = 2) { const t = tinyGeos(), mesh = (g, n) => { const m = new THREE.InstancedMesh(g, MAT_VC_DS, n); m.count = 0; m.frustumCulled = false; m.castShadow = false; scene.add(m); return m; }; H.tiny = { nemo: mesh(t.nemo, NEMO.most), cleaner: mesh(t.cleaner, nClean) }; H.wipe = Array.from({ length: nClean }, (_, i) => ({ u: i * 2 })); H.slime = new THREE.MeshBasicMaterial({ color: 0xdff6f4, transparent: true, opacity: 0.38, depthWrite: false }); H.ball = new THREE.SphereGeometry(1, 14, 10); }
function clownfish(dt) {
  const m = H.tiny.nemo, c = R.camera.position, v = Math.hypot(c.x - cx, c.y - cy, c.z - cz) / Math.max(dt, 1e-3); cx = c.x; cy = c.y; cz = c.z; if (dt) still = R.dive && v < 0.35 ? still + dt : 0; let n = 0;
  for (const q of H.nemos) {
    const o = q.c, d = Math.hypot(o.x - c.x, o.y + 0.4 - c.y, o.z - c.z); if (d < NEMO.near && dt) {
      if (!bumper && !q.n && d < NEMO.from && still > NEMO.bump) { bumper = q; q.b = 0; }
      if (bumper === q) { q.b += dt; const w = R.camera.getWorldDirection(_p), tx = c.x + w.x * 0.27, ty = c.y + w.y * 0.27 - 0.02, tz = c.z + w.z * 0.27, back = q.b > 1.1, k = Math.min(1, dt * (back ? 5 : 4)); if (!back) { q.x += (tx - q.x) * k; q.y += (ty - q.y) * k; q.z += (tz - q.z) * k; q.yaw = Math.atan2(c.x - q.x, c.z - q.z); if (!q.hit && Math.hypot(tx - q.x, ty - q.y, tz - q.z) < 0.07) { q.hit = true; H.bumps++; sfx('nibble'); R.shake = Math.max(R.shake || 0, 0.05); } } if (back || q.hit || d > 3) { bumper = null; q.hit = false; still = -14; q.t = 0; } }
      else { const shy = d < 2.6 && v > 1.1; if ((q.t -= dt) < 0 || shy && q.to[1] > 0.3) { q.t = shy ? 1.6 : rnd(0.4, 1.9); const a = Math.random() * 6.28, r = shy ? 0.05 : rnd(0.08, 0.34); q.to = [Math.sin(a) * r, shy ? 0.22 : rnd(0.30, 0.58), Math.cos(a) * r]; q.pace = shy ? 9 : rnd(2, 6); }
        const tx = o.x + q.to[0] * o.s, ty = o.y + q.to[1] * o.s, tz = o.z + q.to[2] * o.s, k = Math.min(1, dt * q.pace), l = Math.hypot(tx - q.x, tz - q.z); if (l > 0.05) q.yaw += angDiff(q.yaw, Math.atan2(tx - q.x, tz - q.z)) * Math.min(1, dt * 10); q.x += (tx - q.x) * k; q.y += (ty - q.y) * k; q.z += (tz - q.z) * k; }
    }
    lay(m, n++, q.x, q.y, q.z, q.yaw + 0.22 * Math.sin(R.t * 13 + q.n * 2 + o.x), 0, q.n ? 0.95 : 1.25);
  }
  if (bumper && !H.nemos.includes(bumper)) bumper = null; m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
}
function cleaners(dt) {
  const m = H.tiny.cleaner, c = H.station, f = H.queue[0]; m.visible = !!c && far(c, G.p) < 14 && !isNight(G.hour); m.count = m.visible ? H.wipe.length : 0; if (!m.visible) return;
  const busy = f && f.stay < 12 && Math.hypot(f.x - c.x, f.z - c.z) < 0.6, L = busy ? f.cm / 100 : 0; H.wipe.forEach((w, i) => { w.u += dt * (busy ? 1.6 : 0.9); const a = w.u + i * 3.1, s = i ? 1 : -1, x = busy ? f.x + Math.cos(f.yaw) * s * L * 0.16 + Math.sin(f.yaw) * L * 0.42 * Math.sin(a) : c.x + Math.sin(a) * c.s * 0.3, z = busy ? f.z - Math.sin(f.yaw) * s * L * 0.16 + Math.cos(f.yaw) * L * 0.42 * Math.sin(a) : c.z + Math.cos(a) * c.s * 0.3, y = busy ? f.y + L * 0.12 * Math.sin(a * 1.7) : c.y + c.s * 0.44 + 0.10 + 0.05 * Math.sin(a * 2.3), yaw = w.x === undefined ? 0 : Math.hypot(x - w.x, z - w.z) > 1e-4 ? Math.atan2(x - w.x, z - w.z) : w.yaw; w.x = x; w.z = z; w.yaw = yaw; lay(m, i, x, y, z, yaw + 0.2 * Math.sin(R.t * 15 + i), 0, 0.95); }); m.instanceMatrix.needsUpdate = true;
}
/** the bubbles of the ones that sleep */
function cocoons(S) { const l = S.fish.filter(f => f.act === 'sleep' && f.set && !f.flee); while (H.cocoons.length < l.length) { const b = new THREE.Mesh(H.ball, H.slime); b.castShadow = false; b.renderOrder = 2; R.scene.add(b); H.cocoons.push(b); } H.cocoons.forEach((b, i) => { const f = l[i]; b.visible = !!f; if (!f) return; const L = f.cm / 100 * 1.35, k = 1 + 0.02 * Math.sin(R.t * 1.3 + i); b.position.set(f.x, f.y, f.z); b.rotation.y = f.yaw; b.scale.set(L * 0.30 * k, L * 0.30 * k, L * 0.66); }); }
/** the giant clam: your shadow, and it shuts; a while later it opens, slowly */
function clams(dt, mesh) {
  if (!mesh || !H.clams.length) return; let moved = false; const p = R.camera.position, up = G.hour > 6 && G.hour < 18.6; for (const q of H.clams) { const c = q.c; if (up && shadowOn(Math.hypot(p.x - c.x, p.z - c.z), p.y - c.y - 0.3, c.s)) { if (q.t <= 0) sfx('nibble'); q.t = Math.max(q.t, howLong('shut', 0.5)); } q.t -= dt; const to = q.t > 0 ? CLAM.shut : 1, was = q.k; q.k += (to - q.k) * Math.min(1, dt * (q.t > 0 ? 5 : 0.6)); if (Math.abs(q.k - was) > 1e-4) { moved = true; lay(mesh, q.i, c.x, c.y, c.z, c.turn, 0, c.s, c.s * (0.96 + 0.04 * q.k), c.s * q.k); } } if (moved) mesh.instanceMatrix.needsUpdate = true;
}
/** every frame, near a reef. S: the reef's fish, add: how to make one */
function updateHabits(dt, S, add) { if (!H.tiny) return; const live = R.panel ? 0 : dt; if (live) { sweepBy(live, S, add); gangGo(live, S); clams(live, S.kinds.clam); } clownfish(live); cleaners(live); cocoons(S); }
function noHabits() { if (!H.tiny) return; H.tiny.nemo.visible = H.tiny.cleaner.visible = false; for (const b of H.cocoons) b.visible = false; H.nemos = []; H.clams = []; H.corals = []; H.station = null; }
export { H as HABITS_NOW, planted, plan, drop, doing, many, likely, build as buildHabits, updateHabits, noHabits, hideAll };
