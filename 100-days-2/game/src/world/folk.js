// The townspeople, moving: Jo, Mick, Nev, Ray and Mags go about their day along the paths of src/data/routines.js. A story comes first:
// while it has put somebody somewhere (placeFolk in town.js: q.away), nothing here touches them, and afterwards they walk back.
// R.noAlive (tests): everybody stands at their counter from opening to closing, as in the old days.
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { PLACES, CHAT } from '../data/town.js';
import { FOLK } from '../data/routines.js';
import { stopAt, way, plan, nearest } from '../game/routines.js';
import { TOWNSFOLK as T, placeOpen, visit } from './town.js';
import { heightAt } from './terrain.js';
import { collide } from './collision.js';
import { nightAmount } from './sky.js';
import { DECKS } from '../player/movement.js';
import { motion } from '../models/motion.js';
import { body } from './bodies.js';
import { POIS } from '../player/targeting.js';

const F = {}, ROUND = 0.3, SEEN = 70, CLOSE = 45;   // F: who is where; how round they are; metres
/** what they stand on here */
const floor = (x, z, f) => { if (f.inside) return PLACES[f.id].y; let y = heightAt(x, z); for (const d of DECKS) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) y = Math.max(y, d.y); return y; };
const dist = (f, x, z) => Math.hypot(f.x - x, f.z - z), you = f => R.aboard ? 99 : dist(f, G.p.x, G.p.z);
/** can you see them from here? */
const inView = f => { const dx = f.x - G.p.x, dz = f.z - G.p.z, d = Math.hypot(dx, dz); return d < SEEN && (d < 12 || (dx * -Math.sin(G.p.yaw) + dz * -Math.cos(G.p.yaw)) / d > 0.4); };

function arrive() {
  for (const id in PLACES) {
    const q = T.folk[id]; if (!q || !q.g) continue; const f = F[id] = { id, q, b: motion(q, 'People'), x: 0, z: 0, y: 0, yaw: 0, at: id, path: [], from: id, act: 'serve', v: 0, turn: 0, stop: 0, waited: 0, idle: 5 + Math.random() * 9, hello: 0, said: {}, inside: false, off: true, called: 0 };
    f.solid = body(() => q.g.visible && !q.away && !f.inside ? [[f.x, f.z, ROUND]] : null, { stuck() { f.stop = 0; } }); put(f, id);
    POIS.push(T.poi[id + '_out'] = { id: id + '_out', x: 0, y: -50, z: 0, reach: 3.2, tall: 0.9, on: () => out(f), label: 'Talk to ' + PLACES[id].who, act: () => talk(f) });
  }
}
R.folkArrive = arrive;
/** are they up and about, away from their counter, where you could talk to them? */
const out = f => f.q.g.visible && !f.q.away && !f.inside && f.act !== 'home' && dist(f, stopAt(f.id).x, stopAt(f.id).z) > 1.3;
/** E beside them: the same as at their counter, if they are open. If not, a word */
function talk(f) { f.stop = 0.1; f.waited = 0; if (placeOpen(f.id)) { visit(f.id); return; } const l = CHAT[PLACES[f.id].who]; f.word = (f.word === undefined ? G.day : f.word + 1); R.say([PLACES[f.id].who.toUpperCase() + ': ' + l[f.word % l.length]]); }
/** somebody pressed E at their counter: they answer from wherever they are, and come back */
R.folkCalled = id => { const f = F[id]; if (f && out(f) && you(f) > 5) f.called = 60; };

/** there, at once */
function put(f, stop) { const s = stopAt(stop); f.at = f.from = stop; f.path = []; f.x = s.x; f.z = s.z; if (s.yaw !== null) f.yaw = s.yaw; f.inside = s.in; f.y = floor(f.x, f.z, f); f.v = 0; show(f); f.b.moved(); }
function show(f) { f.q.g.position.set(f.x, f.y, f.z); f.q.g.rotation.y = f.q.yaw = f.yaw; }
/** the way from here to that stop */
function send(f, to) {
  if (f.path.length) {   // already on the way somewhere: on from the next stop, or back from the last one
    const a = f.path[0], b = f.from, wa = way(a, to), wb = way(b, to), la = wa && dist(f, stopAt(a).x, stopAt(a).z) + long(a, wa), lb = wb && dist(f, stopAt(b).x, stopAt(b).z) + long(b, wb); if (wa && (!wb || la <= lb)) f.path = [a, ...wa]; else if (wb) { f.path = [b, ...wb]; f.from = a; }
  } else f.path = way(f.at, to) || [];
  f.to = to;
}
const long = (a, l) => { let d = 0, p = stopAt(a); for (const n of l) { const q = stopAt(n); d += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return d; };
/** a story has finished with them (town.js asks): true if they walk back from here, false if they are simply there again */
R.folkBack = id => {
  const f = F[id]; if (!f || R.noAlive || f.off) return false; const g = f.q.g.position, n = nearest(g.x, g.z); f.x = g.x; f.z = g.z; if (n.far > 6 || Math.abs(g.y - floor(g.x, g.z, { inside: false })) > 0.6 || !inView(f)) { settle(f); return true; }
  f.y = g.y; f.yaw = f.q.g.rotation.y; f.inside = false; f.at = f.from = n.stop; f.path = [n.stop]; f.to = null; f.b.moved(); return true;
};
const want = f => { if (R.noAlive) return { at: f.id, act: placeOpen(f.id) ? 'serve' : 'home' }; const p = plan(f.id, G.day, G.hour, G.weather); return f.called > 0 && placeOpen(f.id) ? { at: f.id, act: 'serve' } : p; };
/** where they should be by now */
function settle(f) { const w = want(f); put(f, w.at); f.act = w.act; f.to = w.at; }

/* ---------- walking ---------- */
/** one step along the path. Returns true while they are on the way */
function stroll(f, dt) {
  const next = stopAt(f.path[0]), was = stopAt(f.from), indoors = next.in || was.in, dx = next.x - f.x, dz = next.z - f.z, d = Math.hypot(dx, dz); let ux = dx / (d || 1), uz = dz / (d || 1);
  if (!indoors) {   // round you, and round each other
    for (const [ox, oz, r] of around(f)) { const ax = ox - f.x, az = oz - f.z, on = ax * ux + az * uz, side = ax * -uz + az * ux, near = Math.hypot(ax, az); if (on < -0.2 || near > 1.9 || Math.abs(side) > r + ROUND + 0.25) continue; const k = clamp((1.9 - near) / 1.1, 0, 1) * 1.5, s = side > 0 ? -1 : 1; ux += -uz * s * k; uz += dx / (d || 1) * s * k; const l = Math.hypot(ux, uz); ux /= l; uz /= l; }
  }
  const to = Math.atan2(ux, uz), off = angDiff(f.yaw, to), left = d + (f.path.length > 1 ? 2 : 0), top = f.q.pace * (Math.abs(off) > 1.1 ? 0 : 1 - Math.abs(off) * 0.4) * (left < 0.8 ? 0.45 + 0.7 * left : 1) * (f.called > 0 ? 1.25 : 1);
  const turn = clamp(off * 4, -2.6, 2.6); f.yaw += clamp(off, -Math.abs(turn) * dt, Math.abs(turn) * dt); f.v += clamp(top - f.v, -2.4 * dt, 1.6 * dt); f.turn = turn;
  let nx = f.x + Math.sin(f.yaw) * f.v * dt, nz = f.z + Math.cos(f.yaw) * f.v * dt; if (indoors) { nx = f.x + ux * Math.min(d, f.v * dt); nz = f.z + uz * Math.min(d, f.v * dt); }
  if (!indoors) { const c = collide(nx, nz, ROUND - 0.04); nx = c[0]; nz = c[1]; } f.x = nx; f.z = nz;
  if (d < (f.path.length > 1 && !next.in && !stopAt(f.path[1]).in ? 0.55 : 0.09)) { f.from = f.at = f.path.shift(); f.inside = next.in; if (!f.path.length) f.settled = 0; }
  else if (indoors) f.inside = Math.hypot(f.x - (next.in ? next : was).x, f.z - (next.in ? next : was).z) < Math.hypot(f.x - (next.in ? was : next).x, f.z - (next.in ? was : next).z) || next.in && was.in;
  return f.path.length > 0;
}
/** who else is in the way: [x, z, how round] */
const around = f => { const l = []; if (!R.aboard && !R.dive) l.push([G.p.x, G.p.z, 0.42]); for (const id in F) { const o = F[id]; if (o !== f && o.q.g.visible && !o.inside) l.push([o.q.g.position.x, o.q.g.position.z, ROUND]); } for (const o of R.folkMeet || []) { const p = o(); if (p) l.push(p); } return l; };

/* ---------- every frame ---------- */
const IDLES = ['Shift', 'Hips', 'Scratch', 'Shift'];
R.folkStep = (dt, far) => {
  const gone = far > 260, held = R.cinematic || R.panel || R.lesson || R.sleeping; let home = 0;
  for (const id in F) {
    const f = F[id], q = f.q, g = q.g, w = want(f);
    if (q.away) { f.off = false; f.act = 'story'; const d = you({ x: g.position.x, z: g.position.z }); g.visible = !q.hide && Math.hypot(g.position.x - G.p.x, g.position.z - G.p.z) < SEEN; move(f, dt, d, 0, 0, null); continue; }
    const d = Math.hypot(f.x - G.p.x, f.z - G.p.z); if (f.called > 0) f.called -= dt;
    if (f.off || R.noAlive || gone || R.sleeping || d > 140 && f.to !== w.at) { if (f.off || f.to !== w.at || f.at !== w.at || f.path.length || R.noAlive) settle(f); f.act = w.act; f.off = false; }
    else if (f.to !== w.at) { send(f, w.at); f.to = w.at; f.act = w.act; } else f.act = w.act;
    let v = 0, turn = 0, look = null; const near = you(f);
    if (f.path.length && !held) {
      const stops = near < FOLK.near && !f.inside && f.waited < FOLK.wait && !f.called && !stopAt(f.path[0]).in;   // you came close: they stop, look, and go on when you leave
      if (stops) { f.waited += dt; f.v = Math.max(0, f.v - 3 * dt); look = G.p; if (f.waited > 0.6) turn = face(f, Math.atan2(G.p.x - f.x, G.p.z - f.z), dt, 0.5); if (f.v > 0) { const c = collide(f.x + Math.sin(f.yaw) * f.v * dt, f.z + Math.cos(f.yaw) * f.v * dt, ROUND - 0.04); f.x = c[0]; f.z = c[1]; } }
      else { if (near > FOLK.near + 1.5) f.waited = 0; stroll(f, dt); turn = f.turn; if (near < 6) look = G.p; }
      v = f.v;
    } else if (!held) {
      f.v = 0; const s = stopAt(f.at); if (s.yaw !== null) f.home = s.yaw; const rest = f.home === undefined ? f.yaw : f.home, to = near < 6 && f.act !== 'home' ? rest + clamp(angDiff(rest, Math.atan2(G.p.x - f.x, G.p.z - f.z)), -0.75, 0.75) : rest; turn = face(f, to, dt, 0.06); if (near < 8) look = G.p;
      if (!s.in && near < 1 && !R.noAlive) { const k = dt * 0.8, c = collide(f.x + (f.x - G.p.x) / near * k, f.z + (f.z - G.p.z) / near * k, ROUND); f.x = c[0]; f.z = c[1]; } else if (Math.hypot(s.x - f.x, s.z - f.z) > 0.12 && near > 1.6 && !f.inside) f.path = [f.at];
      f.idle -= dt * (near < 5 ? 0.4 : 1); if (f.idle < 0) { f.idle = 9 + Math.random() * 14; if (!q.doing()) q.play(IDLES[Math.random() * IDLES.length | 0], { once: true }); }
    } else { if (R.panel && near < 5) look = G.p; }
    if (v > 0.05 || Math.abs(turn) > 0.3) { if (q.doing() && q.doing() !== 'Wave' && q.doing() !== 'Nod') q.play(null); }
    greet(f, near, dt); f.y += (floor(f.x, f.z, f) - f.y) * Math.min(1, dt * 9); show(f);
    const shut = f.inside && f.act === 'home' && !f.path.length; if (shut) home++; g.visible = !gone && d < SEEN && !q.hide && (R.noAlive ? w.act !== 'home' : !(shut && (!T.doors[id] || T.doors[id].k > 0.95)));
    const o = T.poi[id + '_out']; o.x = f.x; o.y = f.y + 0.7; o.z = f.z; move(f, dt, d, v, turn, look);
  }
  doors(dt); if (T.windows) T.windows.emissiveIntensity = home ? nightAmount() * 0.9 : 0;
};
/** turn towards a direction. Returns how fast (radians a second), or 0 if it is close enough */
function face(f, to, dt, near) { const a = angDiff(f.yaw, to); if (Math.abs(a) < near) return 0; const v = clamp(a * 2.6, -1.9, 1.9); f.yaw += v * dt; return v; }
function move(f, dt, d, v, turn, look) { f.q.body.castShadow = d < 16; if (!f.q.g.visible || d > CLOSE) return; const at = look && { x: look.x, y: look.y + 1.5, z: look.z }; if (f.act === 'story' && d < 6 && !R.cinematic) { const g = f.q.g, rest = f.q.yaw; g.rotation.y += angDiff(g.rotation.y, rest + clamp(angDiff(rest, Math.atan2(G.p.x - g.position.x, G.p.z - g.position.z)), -0.75, 0.75)) * Math.min(1, dt * 4); } f.b.step(dt, { speed: v, turn, near: d, look: f.other || at, ground: f.inside || f.act === 'story' ? null : (x, z) => floor(x, z, f) }); f.other = null; }
/** a wave for you, once a day; and a nod or a wave for each other when they meet */
function greet(f, near, dt) {
  if (!f.q.g.visible || f.inside || f.act === 'home' || R.cinematic || R.panel || f.act === 'serve') return; const say = n => { if (!f.q.doing()) f.q.play(f.v > 0.05 && n === 'Wave' ? 'Wave' : n, { once: true }); };
  if (f.hello !== G.day && near < FOLK.hello && near > FOLK.near && inView(f) && Math.abs(angDiff(f.yaw, Math.atan2(G.p.x - f.x, G.p.z - f.z))) < 1.2 && f.v < 0.1) { f.hello = G.day; say('Wave'); return; }
  for (const id in F) { const o = F[id]; if (o === f || !o.q.g.visible || o.inside) continue; const d = dist(f, o.x, o.z); if (d > FOLK.greet) continue; const k = 'met' + id; if (d < FOLK.greet && !(R.t - (f.said[k] || -99) < 70)) { f.said[k] = R.t; o.said['met' + f.id] = R.t - 1; if (f.v < 0.1) say('Nod'); else if (o.v < 0.1 && !o.q.doing()) o.q.play('Nod', { once: true }); } if (R.t - f.said[k] < 1.8) f.other = { x: o.x, y: o.y + 1.5, z: o.z }; }
}
/** a door opens for whoever goes through it, and shuts behind them */
const DOORS = { coop: 'coopdoor', bait: 'baitdoor', museum: 'museumdoor', ranger: 'rangerdoor' };
function doors(dt) {
  for (const id in T.leaf) {
    const l = T.leaf[id], f = F[id], n = DOORS[id]; let to = 0; if (f && !f.q.away && f.q.g.visible) { const s = stopAt(n), using = f.path.length && (stopAt(f.path[0]).in || f.path[0] === n) && f.from !== undefined && (stopAt(f.from).in || f.from === n || stopAt(f.path[0]).in); if (using && dist(f, s.x, s.z) < 1.9) to = 1; }
    l.k += clamp(to - l.k, -dt / 0.8, dt / 0.55); const e = l.k * l.k * (3 - 2 * l.k); l.m.rotation.y = l.shut + (l.open - l.shut) * e;
  }
}
export { F as FOLK_NOW, settle as folkSettle };
