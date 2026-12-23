// The three dolphins in the running game. They come from far away, travel, breathe, feed in a ring, rest, and leave by swimming away: nobody pops in or out.
// Drive steadily and not too fast, and they ride on your bow. From the shore you see their fins go by; on their river days they come in over the bar.
// The rules: src/game/dolphins.js.
import { angDiff, clamp } from '../core/math.js';
import { G, R } from '../state.js';
import { POD, POD_GO as GO, POD_T as TIME, POD_FAR as FAR, MOUTH } from '../data/dolphins.js';
import { podBoat, podHere, between } from '../game/dolphins.js';
import { BOATS } from '../data/boats.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { hint } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { lives, spellOf } from './alive.js';
import { seaDepth, seaLevel } from './sea.js';
import { spotAt } from './spots.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { meet, REEF_NOW } from './reef.js';
import { swimmer } from './swimmer.js';

lives('dolphins', ['dolphins']);
/* f: the middle of the group, which they keep to. act: come, pass, bow, stay, leave. at: seconds of it; stay: how long it lasts */
const D = REEF_NOW.dolphin = { asked: false, all: [], on: false, t: TIME.first, act: 'come', at: 0, len: 60, f: swimmer({ deep: FAR.deep, turn: 0.5, quick: 0.7 }), goal: null, fret: 0, n: 0, ring: 0, yaw0: 0, turn: 0 };
const dist = (x, z) => Math.hypot(G.p.x - x, G.p.z - z), watery = (x, z) => seaDepth(x, z) > FAR.deep + 0.5, boat = () => R.aboard && R.boat && R.boat.b;
const nearMouth = () => Math.hypot(G.p.x + 100, G.p.z - 182) < MOUTH.near && G.p.x < 40, bar = () => seaDepth(-90, 185);
const inRiver = () => { const s = spotAt(G.p.x, G.p.z); return s === 'river' || s === 'mangrove' || s === 'creek' || nearMouth() && !boat() || nearMouth() && G.p.x < -110; };
/** ok all the way? (every 6 metres) */
const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let i = 0; i <= n; i++) if (!watery(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
const to = (act, len) => { D.act = act; D.at = 0; D.fret = 0; if (len) D.len = between(len, G.day, 'pod' + act, ++D.n); };

/** they come. Where from, and where past */
function arrive() {
  const p = G.p, b = boat(), river = inRiver(), spell = spellOf('dolphins'); D.t = 4; if (!podHere(spell, G.weather, river, bar())) return; let from = null, past = null;
  if (river) { from = MOUTH.out; past = MOUTH.in; if (dist(...from) < 45) return; }
  else {
    /* in a boat they come to you; on land, or swimming, they go by further out */
    for (let i = 0; i < 14 && !from; i++) { const a = Math.random() * 6.283, d = FAR.from[0] + Math.random() * (FAR.from[1] - FAR.from[0]), q = [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d]; if (Math.abs(q[0]) > 1150 || Math.abs(q[1]) > 1150 || !watery(...q)) continue; let c = b ? [b.x, b.z] : null;
      if (!c) for (let k = 0; k < 12 && !c; k++) { const e = k * 0.524, r = R.swim || R.dive ? 14 : FAR.shore, w = [p.x + Math.sin(e) * r, p.z + Math.cos(e) * r]; if (watery(...w) && clear(q, w)) c = w; } if (c && clear(q, c)) { from = q; past = c; } }
    if (!from) return;
  }
  const w = Math.atan2(past[0] - from[0], past[1] - from[1]); Object.assign(D, { on: true, goal: past, leaving: null, river }); Object.assign(D.f, { x: from[0], z: from[1], y: -1, yaw: w, v: GO.travel, bend: 0 }); to('come');
  D.all.forEach((q, i) => { const [sx, sz] = POD.travel[i]; Object.assign(q.s, { x: from[0] + Math.cos(w) * sx + Math.sin(w) * sz, z: from[1] - Math.sin(w) * sx + Math.cos(w) * sz, y: seaLevel() - 2.4, yaw: w, v: GO.travel, bend: 0, vy: 0, pitch: 0, roll: 0 }); q.breath = 1.5 + i * 3.7; q.leap = 6 + i * 5; q.doing = ''; q.m.g.visible = true; q.m.play(null); });
}
function leave() {
  if (D.act === 'leave') return; const p = boat() || G.p, f = D.f; let best = null; if (D.river) best = [MOUTH.out[0] + 90, MOUTH.out[1]]; else for (let i = 0; i < 12; i++) { const a = Math.atan2(f.x - p.x, f.z - p.z) + (i % 2 ? 1 : -1) * i * 0.26, q = [f.x + Math.sin(a) * 150, f.z + Math.cos(a) * 150]; if (clear([f.x, f.z], q)) { best = q; break; } }
  D.goal = best || [f.x + (f.x - p.x) * 5, f.z + (f.z - p.z) * 5]; to('leave');
}
const gone = () => { D.on = false; for (const q of D.all) q.m.g.visible = false; D.t = between(TIME.wait, G.day, 'podwait', ++D.n); };

/** the middle of the group */
function lead(dt) {
  const f = D.f, b = boat(), p = G.p; D.at += dt; const near = dist(f.x, f.z), go = (pace, hard) => { const [x, z] = D.goal; f.swim(dt, Math.atan2(x - f.x, z - f.z), pace, -1, hard); return Math.hypot(x - f.x, z - f.z); };
  if (b) { const y = angDiff(D.yaw0, b.yaw) / Math.max(dt, 1e-3); D.yaw0 = b.yaw; D.turn += (y - D.turn) * Math.min(1, dt * 4); }
  if (D.act === 'come') {
    if (b && !D.river) D.goal = [b.x, b.z]; const left = go(b ? clamp(Math.abs(b.u) + (near - 10) / 5, GO.travel, GO.most) : GO.travel);
    if (b && near < 20) { to(podBoat(Math.abs(b.u), 0, 0, 0).act === 'bow' ? 'bow' : 'stay', TIME.stay); if (D.act === 'bow') D.len = between(TIME.ride, G.day, 'ride', ++D.n); } else if (left < 5) { if (D.river || Math.random() < 0.6) to('stay', TIME.stay); else leave(); } else if (D.at > 150) leave();
  } else if (D.act === 'bow' || D.act === 'stay' && b && !D.river) {
    if (!b) { to('stay', TIME.stay); return; } const q = podBoat(Math.abs(b.u), D.turn, D.fret, dt), was = D.act; D.fret = q.fret; if (q.act === 'leave' || D.at > D.len) { leave(); return; }
    if (q.act === 'bow') { D.act = 'bow'; if (was !== 'bow') D.goal = null; const s = -Math.sin(b.yaw), c = -Math.cos(b.yaw), l = BOATS[G.boat.kind].len / 2; f.x = b.x + s * l; f.z = b.z + c * l; f.yaw = b.yaw + Math.PI; f.v = Math.max(1, b.u); if (!G.flags.steady && D.at > 0.5 && near < 12) { G.flags.steady = 1; hint('🐬 <b>Hold it steady.</b>', 5); } }
    else { if (was === 'bow' || !D.goal) { D.act = 'stay'; const a = b.yaw + Math.PI + (D.n % 2 ? 0.9 : -0.9); D.goal = [b.x + Math.sin(a) * 13, b.z + Math.cos(a) * 13]; if (!watery(...D.goal)) D.goal = [f.x, f.z]; } if (go(GO.ring) < 3) f.v *= 0.9; if (Math.hypot(b.x - f.x, b.z - f.z) > 26) D.goal = null; }
  } else if (D.act === 'stay') { D.goal = D.goal || [f.x, f.z]; if (Math.hypot(D.goal[0] - f.x, D.goal[1] - f.z) > 2) go(GO.ring); if (D.at > D.len || b && !D.river && near < 20 && Math.abs(b.u) > GO.calm) leave(); }
  else { const left = go(GO.travel * (D.at < 6 ? 1.6 : 1.1)); if (near > FAR.gone || left < 6 && near > 70 || D.at > 80) gone(); else if (left < 6) { D.act = ''; leave(); } }
}
/** one of them */
function each(q, i, dt) {
  const s = q.s, f = D.f, top = seaLevel(), b = boat(), ring = D.act === 'stay' && (D.n + (D.at > D.len * 0.55 ? 1 : 0)) % 2 === 0; q.breath -= dt; q.leap -= dt; let gx, gz, pace;
  if (D.act === 'stay') { if (ring) { const a = D.at * 0.34 + i * 2.09, r = 5.5; gx = f.x + Math.sin(a + 0.5) * r; gz = f.z + Math.cos(a + 0.5) * r; pace = GO.ring; } else { const a = f.yaw + D.at * 0.05, [sx, sz] = POD.rest[i]; gx = f.x + Math.sin(a) * 6 + Math.cos(a) * sx + Math.sin(a) * sz; gz = f.z + Math.cos(a) * 6 - Math.sin(a) * sx + Math.cos(a) * sz; pace = GO.rest; } }
  else { const [sx, sz] = (D.act === 'bow' ? POD.bow : POD.travel)[i], k = D.act === 'bow' ? 0.35 : 0.6, ox = sx + Math.sin(R.t * 0.7 + i * 2) * k, oz = sz + Math.sin(R.t * 0.43 + i * 1.7) * k; gx = f.x + Math.cos(f.yaw) * ox + Math.sin(f.yaw) * oz; gz = f.z - Math.sin(f.yaw) * ox + Math.cos(f.yaw) * oz; pace = f.v; }
  const dx = gx - s.x, dz = gz - s.z, d = Math.hypot(dx, dz), ahead = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), moving = D.act !== 'stay', want = moving ? Math.atan2(gx + Math.sin(f.yaw) * (4 + f.v) - s.x, gz + Math.cos(f.yaw) * (4 + f.v) - s.z) : Math.atan2(dx, dz); pace = clamp(moving ? pace + ahead * 0.9 : Math.min(pace, 0.35 + d * 0.5), 0.3, D.act === 'bow' ? GO.most : Math.max(GO.travel * 1.8, f.v * 1.4));
  /* down between breaths, just under the top; the leaper goes a bit deeper first */
  let y = top - (D.act === 'leave' && dist(s.x, s.z) > 95 ? 2.6 : D.act === 'come' && D.at < 5 ? 1.8 : 0.72 + 0.16 * Math.sin(R.t * 0.5 + i * 2.2)); if (q.doing === 'dip') y = top - 1.25;
  s.swim(dt, want, pace, y, D.act === 'bow' ? 2.2 : 1.2);
  /* never through each other, and never through your boat */
  D.all.forEach((o, j) => { if (j === i) return; const ex = s.x - o.s.x, ez = s.z - o.s.z, e = Math.hypot(ex, ez) || 0.01; if (e < 1.5) { s.x += ex / e * dt * 1.6; s.z += ez / e * dt * 1.6; } });
  if (b) { const c = Math.cos(b.yaw), n = Math.sin(b.yaw), ex = s.x - b.x, ez = s.z - b.z, lx = ex * c - ez * n, lz = ex * n + ez * c, K = BOATS[G.boat.kind], side = K.beam / 2 + 0.75; if (Math.abs(lz) < K.len / 2 + 0.9 && Math.abs(lx) < side) { const k = (side - Math.abs(lx)) * (lx < 0 ? -1 : 1) * Math.min(1, dt * 9); s.x += c * k; s.z -= n * k; } }
  if (R.swim || R.dive) { const e = dist(s.x, s.z) || 0.01; if (e < 4) { s.x += (s.x - G.p.x) / e * dt * 3; s.z += (s.z - G.p.z) / e * dt * 3; } }
  const now = q.m.now(), g = q.m.g, close = dist(s.x, s.z), white = (n, z, up) => puff(s.x, top + 0.1, s.z, 0xffffff, n, { size: z, up });
  if (q.doing === 'leap') { if (!q.down && now.u > 0.80) { q.down = true; if (close < 60) { sfx('splash', Math.max(0.1, 1 - close / 45)); white(12, 0.24, 1.5); } } if (now.u > 0.97 || now.name !== 'Leap') { q.doing = ''; q.m.play(null, {}); s.y = top - 1.2; s.vy = -0.3; s.pitch = 0.9; q.leap = between(TIME.leap, G.day, 'leap' + i, ++D.n); q.fresh = 1; } }
  else if (q.doing === 'breathe') { if (!q.blew && now.u > 0.22) { q.blew = true; q.breaths = (q.breaths || 0) + 1; if (close < 90) { if (close < 45) sfx('blow', 0.5 * (1 - close / 50)); puff(s.x + Math.sin(s.yaw) * 0.8, top + 0.35, s.z + Math.cos(s.yaw) * 0.8, 0xf2f8fa, 5, { size: 0.13, speed: 0.5, up: 1.1, life: 0.8 }); } } if (now.u > 0.96 || now.name !== 'Breathe') { q.doing = ''; q.m.play(null); q.breath = between(TIME.breath, G.day, 'breath' + i, ++D.n); } }
  else if (q.doing === 'look') { if (now.u > 0.95 || !now.name.startsWith('Look')) { q.doing = ''; q.m.play(null); } }
  else if (q.doing === 'dip') { if (s.y < top - 1.1 && s.v > 2.4) { q.doing = 'leap'; q.down = false; q.m.play('Leap', { once: true, fade: 0.1 }); if (close < 60) { sfx('splash', Math.max(0.05, 0.6 - close / 60)); white(8, 0.2, 1.8); } } else if (q.leap < -4) { q.doing = ''; q.leap = 4; } }
  else if (q.breath < 0 && s.y > top - 1.4) { q.doing = 'breathe'; q.blew = false; q.m.play('Breathe', { once: true, fade: 0.2 }); }
  else if (q.leap < 0 && s.v > 2.2 && seaDepth(s.x, s.z) > 2.4 && !D.all.some(o => o.doing === 'leap' || o.doing === 'dip')) q.doing = 'dip';
  else if (q.leap < 0) q.leap = 3;
  else if (close < 11 && q.breath > 4 && q.leap > 4 && !D.all.some(o => o.doing === 'look') && (q.looked = (q.looked || 0) - dt) < 0) { q.looked = 14 + i * 5; q.doing = 'look'; q.m.play(angDiff(s.yaw, Math.atan2(G.p.x - s.x, G.p.z - s.z)) > 0 ? 'LookL' : 'LookR', { once: true, fade: 0.3 }); }
  /* its place: on a jump the movement itself lifts it out of the water; on a breath it comes up a little */
  const jump = q.doing === 'leap', up = q.doing === 'breathe' ? Math.sin(clamp(now.u, 0, 1) * Math.PI) * 0.55 : 0; g.position.set(s.x, jump ? top : s.y + up, s.z); g.rotation.set(jump ? 0 : s.pitch, s.yaw, jump ? 0 : s.roll); if (q.fresh) q.fresh = 0;
  const glide = !jump && (R.t + i * 1.3) % 5.2 > 3.4 && s.v < 5; q.m.still('Glide'); q.m.detail(close); q.m.step(dt, glide || s.v < 0.45 ? 0 : s.v);
}
function updateDolphins(dt) {
  if (!R.started) return; const b = boat(); if (!D.all.length) { if (D.asked || R.panel || !b && !(dist(-200, G.p.z) < 120)) return; D.asked = true; loadWildlife(['Dolphin']).then(() => { for (let i = 0; i < 3; i++) { const m = wildlife('Dolphin'); if (!m) return; m.g.rotation.order = 'YXZ'; m.g.visible = false; m.g.scale.setScalar([1, 0.93, 1.05][i]); R.scene.add(m.g); D.all.push({ m, s: swimmer({ deep: 1.3, turn: 1.6, quick: 1.4, steep: 0.5 }), breath: 0, leap: 0, doing: '' }); } }); return; }
  if (R.panel || R.sleeping || R.cinematic) return; if (!D.on) { if ((D.t -= dt) < 0) arrive(); return; }
  if (D.act !== 'leave' && (!podHere(spellOf('dolphins'), G.weather, D.river, bar()) || R.flood > 0)) leave();
  lead(dt); if (!D.on) return; D.all.forEach((q, i) => each(q, i, dt)); if (D.all.some(q => dist(q.s.x, q.s.z) < (b ? 8 : 5))) meet('dolphin');
}
sight('dolphin', () => !D.on ? null : D.all.map(q => ({ x: q.s.x, y: q.doing === 'leap' ? seaLevel() + 1.2 : q.m.g.position.y, z: q.s.z, yaw: q.s.yaw, doing: q.doing === 'leap' && q.m.now().u > 0.2 && q.m.now().u < 0.8 ? 'jump' : '', spell: spellOf('dolphins') })));
export { D as DOLPHINS, updateDolphins, arrive as dolphinsCome };
