// The townspeople, moving: Jo, Mick, Nev, Ray and Mags go about their day along the paths of src/data/routines.js. A story comes first:
// while it has put somebody somewhere (placeFolk in town.js: q.away), nothing here touches them, and afterwards they walk back.
// Their work, and what they have in their hands: WORK in src/data/routines.js. What stands about in the street for it: src/world/folk-things.js.
// R.noAlive (tests): everybody stands at their counter from opening to closing, as in the old days.
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { PLACES, CHAT } from '../data/town.js';
import { FOLK, WORK, HABITS, HELLO, FREE } from '../data/routines.js';
import { stopAt, way, plan, nearest, jobOn, flagAt, crazeOn, upAt } from '../game/routines.js';
import { TOWNSFOLK as T, placeOpen, visit } from './town.js';
import { heightAt } from './terrain.js';
import { collide } from './collision.js';
import { nightAmount } from './sky.js';
import { DECKS } from '../player/movement.js';
import { motion } from '../models/motion.js';
import { person } from '../models/people.js';
import { body } from './bodies.js';
import { POIS } from '../player/targeting.js';

const WHO = id => PLACES[id] || FREE[id], HOUSE = id => PLACES[id] ? id : FREE[id].house;   // (whose door they use, if any)
const F = {}, ROUND = 0.3, SEEN = 70, CLOSE = 45;   // F: who is where; how round they are; metres
/** what they stand on here */
const floor = (x, z, f) => { if (f.inside) return PLACES[HOUSE(f.id)].y; let y = heightAt(x, z); for (const d of DECKS) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) y = Math.max(y, d.y); return y; };
const dist = (f, x, z) => Math.hypot(f.x - x, f.z - z), you = f => R.aboard ? 99 : dist(f, G.p.x, G.p.z);
/** can you see them from here? */
const inView = f => { const dx = f.x - G.p.x, dz = f.z - G.p.z, d = Math.hypot(dx, dz); return d < SEEN && (d < 12 || (dx * -Math.sin(G.p.yaw) + dz * -Math.cos(G.p.yaw)) / d > 0.4); };

function arrive() { for (const id in PLACES) if (T.folk[id] && T.folk[id].g) join(id, T.folk[id]);
  for (const id in FREE) if (!FREE[id].house) { const q = person(FREE[id].who); if (q) { q.g.visible = false; q.yaw = 0; R.scene.add(q.g); join(id, q); } }   // the three from up the road
  if (R.folkBuild) R.folkBuild(F); }
/** somebody more in town (Kai: src/world/story.js) */
function join(id, q) {
  const f = F[id] = { id, q, b: motion(q, 'People'), x: 0, z: 0, y: 0, yaw: 0, at: id, path: [], from: id, act: 'serve', v: 0, turn: 0, stop: 0, waited: 0, idle: 5 + Math.random() * 9, hello: 0, said: {}, inside: false, off: true, called: 0, sat: 0, back: 0, box: false, rod: false };
  f.solid = body(() => q.g.visible && !q.away && !f.inside ? [[f.x - Math.sin(f.yaw) * f.back, f.z - Math.cos(f.yaw) * f.back, ROUND]] : null, { stuck() { f.stop = 0; } }); put(f, WHO(id).say ? stopHome(f) : id);
  if (PLACES[id] || WHO(id).say) POIS.push(T.poi[id + '_out'] = { id: id + '_out', x: 0, y: -50, z: 0, reach: 3.2, tall: 0.9, on: () => out(f), label: () => R.folkSit && R.folkSit(f, true) || 'Talk to ' + WHO(id).who, act: () => talk(f) });
}
R.folkJoin = join;
R.folkArrive = arrive;
/** are they up and about, away from their counter, where you could talk to them? */
const out = f => f.q.g.visible && !f.q.away && !f.inside && f.act !== 'home' && (!PLACES[f.id] || dist(f, stopAt(f.id).x, stopAt(f.id).z) > 1.3);
/** E beside them: the same as at their counter, if they are open. If not, a word */
function talk(f) { if (R.folkSit && R.folkSit(f)) return; f.stop = 0.1; f.waited = 0; const say = WHO(f.id).say; if (say) { f.word = f.word === undefined ? G.day : f.word + 1; R.say([say[f.word % say.length]]); return; } if (placeOpen(f.id)) { visit(f.id); return; } const l = CHAT[PLACES[f.id].who]; f.word = (f.word === undefined ? G.day : f.word + 1); R.say([PLACES[f.id].who.toUpperCase() + ': ' + l[f.word % l.length]]); }
/** somebody pressed E at their counter: they answer from wherever they are, and come back */
R.folkCalled = id => { const f = F[id]; if (f && out(f) && you(f) > 5) f.called = 60; };

/** there, at once */
function put(f, stop) { const s = stopAt(stop); up(f); f.at = f.from = stop; f.path = []; f.x = s.x; f.z = s.z; if (s.yaw !== null) f.yaw = s.yaw; f.inside = s.in; f.y = floor(f.x, f.z, f); f.v = 0; show(f); f.b.moved(); }
function show(f) { f.q.g.position.set(f.x - Math.sin(f.yaw) * f.back, f.y, f.z - Math.cos(f.yaw) * f.back); f.q.g.rotation.y = f.q.yaw = f.yaw; }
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
  const f = F[id]; if (!f || R.noAlive || f.off) return false; up(f); const g = f.q.g.position, n = nearest(g.x, g.z); f.x = g.x; f.z = g.z; if (n.far > 6 || Math.abs(g.y - floor(g.x, g.z, { inside: false })) > 0.6 || !inView(f)) { settle(f); return true; }
  f.y = g.y; f.yaw = f.q.g.rotation.y; f.inside = false; f.at = f.from = n.stop; f.path = [n.stop]; f.to = null; f.b.moved(); return true;
};
const want = f => { const kai = f.id === 'kai'; if (R.noAlive && WHO(f.id).say) return { at: stopHome(f), act: 'home' }; if (kai && R.noStory && !R.kaiToo) return { at: stopHome(f), act: 'home' }; const p = plan(f.id, G.day, G.hour, G.weather); if (R.noAlive) return { at: f.id, act: kai ? upAt('kai', G.day, G.hour) ? 'serve' : 'home' : placeOpen(f.id) ? 'serve' : 'home' }; return f.called > 0 && PLACES[f.id] && placeOpen(f.id) ? { at: f.id, act: 'serve' } : p; };
const stopHome = f => plan(f.id, 1, 3, 'clear').at;
/** where they should be by now */
function settle(f) { const w = want(f), k = WORK[w.act] || {}; put(f, w.at); f.act = w.act; f.to = w.at; f.box = false; f.rod = f.id === 'kai' && (w.act === 'rod' || w.act === 'edge'); f.q.play(null); if (k.seat && !R.noAlive) { f.sat = 2; f.seat = k.seat; f.back = k.seat === 'chair' ? BACK : 0; f.q.still(k.still); show(f); f.b.moved(); } }

/* ---------- sitting ---------- */
/* a chair is this far behind where they stand; and how the sitting down and the getting up go (sit() in tools/people/moves.mjs) */
const BACK = 0.24, ease = (a, b, u) => { const t = clamp((u - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** on their feet again, at once */
function up(f) { if (!f.sat) return; f.sat = 0; f.back = 0; f.q.still('Idle'); f.q.play(null); }
/** sit: they want to be on their seat. f.sat: 0 no, 1 going down, 2 sitting, 3 getting up. true while they can't do anything else */
function seat(f, sit, work, quick) {
  const q = f.q; if (quick) { if (f.sat && !sit) up(f); else if (sit && f.sat !== 2) { f.sat = 2; f.seat = work.seat; q.play(null); q.still(work.still); } f.back = f.sat && f.seat === 'chair' ? BACK : 0; return f.sat > 0; }
  if (!f.sat && sit) { f.seat = work.seat; q.still(work.still); if (f.seat === 'chair') { f.sat = 1; q.play('SitDown', { once: true, then: () => { f.sat = 2; } }); } else { f.sat = 2; q.play(null); } }
  else if (f.sat === 2 && !sit) { q.still('Idle'); if (f.seat === 'chair') { f.sat = 3; q.play('SitUp', { once: true, then: () => { f.sat = 0; f.back = 0; } }); } else { f.sat = 0; q.play(null); } }
  else if (f.sat === 2 && q.doing() === null) q.still(work.still || 'Sit');
  if (f.sat && f.seat === 'chair') { const n = q.now(); f.back = BACK * (f.sat === 2 ? 1 : f.sat === 1 ? n.name === 'SitDown' ? ease(0.05, 0.92, n.u) : 0 : n.name === 'SitUp' ? 1 - ease(0.08, 0.95, n.u) : 1); } return f.sat > 0;
}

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
/** what their work looks like now: a movement, or 'Idle' */
function work(f, near) {
  const k = WORK[f.act] || {}; if (f.act === 'flag') return R.flagUp !== undefined && Math.abs(R.flagUp - flagAt(G.hour, G.weather)) > 0.004 ? 'Rope' : 'Idle';
  if (R.folkBusy === f.id) return 'Hammer'; if (!k.still || near < FOLK.near && f.act !== 'tea' && f.act !== 'rod') return 'Idle';
  if (f.act === 'craze') return crazeOn(G.day) === 'Skip' ? 'Skip' : 'Draw'; if (f.act === 'job') { const j = jobOn(G.day); return j.work === 'paint' || j.work === 'planks' && Math.floor(G.hour * 5) % 3 === 0 ? 'Sand' : 'Hammer'; } return k.still;
}
/** who is speaking: their hands speak too */
const SAYS = { line: null, f: null };
function speak() {
  const a = R.panel === 'dialog' && R.panelArg, line = a && a.lines ? a.lines[a.i] : null; if (line === SAYS.line) return; SAYS.line = line; if (SAYS.f && /^Talk/.test(SAYS.f.q.doing() || '')) SAYS.f.q.play(null); SAYS.f = null; const m = line && /^([A-Z]+):/.exec(line); if (!m) return;
  for (const id in F) if (WHO(id).who.toUpperCase() === m[1]) { const f = F[id], g = f.q.g; if (g.visible && !f.sat && !f.inside && Math.hypot(g.position.x - G.p.x, g.position.z - G.p.z) < 9) { SAYS.f = f; f.q.play(line.length > 45 ? 'Talk2' : 'Talk', { once: true }); } }
}
/* a box in their arms, when they set off from here to do this */
const BOX = { carry: 'coop', haul: 'coopside', unload: 'j3' };
R.folkStep = (dt, far) => {
  const gone = far > 260, held = R.cinematic || R.panel || R.lesson || R.sleeping; let home = 0; speak();
  for (const id in F) {
    const f = F[id], q = f.q, g = q.g, w = want(f);
    if (q.away) { f.off = false; up(f); f.rod = f.box = false; q.walks(null); q.still('Idle'); f.act = 'story'; q.inside = false; const d = you({ x: g.position.x, z: g.position.z }); g.visible = !q.hide && Math.hypot(g.position.x - G.p.x, g.position.z - G.p.z) < (q.seen || SEEN); move(f, dt, d, 0, 0, null); continue; }
    const d = Math.hypot(f.x - G.p.x, f.z - G.p.z); if (f.called > 0) f.called -= dt;
    if (f.off || R.noAlive || gone || R.sleeping || d > 140 && f.to !== w.at) { if (f.off || f.to !== w.at || f.at !== w.at || f.path.length || R.noAlive) settle(f); f.act = w.act; f.off = false; }
    else if (f.to !== w.at) { send(f, w.at); f.to = w.at; f.act = w.act; } else f.act = w.act;
    let v = 0, turn = 0, look = null; const near = you(f), k = R.noAlive ? {} : WORK[f.act] || {};
    if (f.path.length && f.from === BOX[f.act]) f.box = true; else if (f.box && !BOX[f.act]) f.box = false; if (f.act === 'rod') f.rod = true; if (f.act === 'ball' || f.inside && !f.path.length) f.rod = false; if (f.box && !f.path.length) { if (f.act === 'carry' && !f.inside && R.folkPut) R.folkPut(f); f.box = false; } q.walks(f.box ? 'CarryWalk' : f.rod ? 'RodWalk' : null);
    const s0 = stopAt(f.at), rested = !f.path.length && f.at === f.to && Math.abs(angDiff(f.yaw, s0.yaw === null ? f.yaw : s0.yaw)) < 0.12, sat = seat(f, !!k.seat && !f.path.length && (f.sat > 0 || rested) && !held || f.sat === 2 && !!held, k, d > CLOSE || !g.visible || gone);
    if (sat) { if (near < 8) look = f.act === 'doze' && near > 3 ? null : G.p; }
    else if (f.path.length && !held) {
      q.still(f.box ? 'Carry' : f.rod ? 'Rod' : 'Idle');
      const stops = near < FOLK.near && !f.inside && f.waited < FOLK.wait && !f.called && !stopAt(f.path[0]).in;   // you came close: they stop, look, and go on when you leave
      if (stops) { f.waited += dt; f.v = Math.max(0, f.v - 3 * dt); look = G.p; if (f.waited > 0.6) turn = face(f, Math.atan2(G.p.x - f.x, G.p.z - f.z), dt, 0.5); if (f.v > 0) { const c = collide(f.x + Math.sin(f.yaw) * f.v * dt, f.z + Math.cos(f.yaw) * f.v * dt, ROUND - 0.04); f.x = c[0]; f.z = c[1]; } }
      else { if (near > FOLK.near + 1.5) f.waited = 0; stroll(f, dt); turn = f.turn; if (near < 6) look = G.p; }
      v = f.v;
    } else if (!held) {
      f.v = 0; const s = stopAt(f.at); if (s.yaw !== null) f.home = s.yaw; const rest = f.home === undefined ? f.yaw : f.home, to = near < 6 && f.act !== 'home' ? rest + clamp(angDiff(rest, Math.atan2(G.p.x - f.x, G.p.z - f.z)), -0.75, 0.75) : rest; turn = face(f, to, dt, 0.06); if (near < 8) look = G.p;
      if (!s.in && near < 1 && !R.noAlive) { const k = dt * 0.8, c = collide(f.x + (f.x - G.p.x) / near * k, f.z + (f.z - G.p.z) / near * k, ROUND); f.x = c[0]; f.z = c[1]; } else if (Math.hypot(s.x - f.x, s.z - f.z) > 0.12 && near > 1.6 && !f.inside) f.path = [f.at];
      q.still(R.noAlive ? 'Idle' : work(f, near)); const l = k.now || (k.still || f.act === 'flag' ? null : HABITS[id]), e = k.every || [9, 23];
      f.idle -= dt * (near < 5 && !k.now ? 0.4 : 1); if (f.idle < 0 && l) { f.idle = e[0] + Math.random() * (e[1] - e[0]); if (!q.doing() && R.folkBusy !== id) { const n = f.act === 'serve' && id === 'coop' && f.at === id && Math.random() < 0.5 ? 'Wipe' : l[Math.random() * l.length | 0]; q.play(n, { once: true }); if (R.folkDoes) R.folkDoes(f, n, near); } }
      if (id === 'bait' && near < 4 && q.doing() === 'Write') q.play(null);   // (he shuts it if you look)
    } else { if (R.panel && near < 5) look = G.p; }
    if (v > 0.05 || Math.abs(turn) > 0.3) { if (q.doing() && q.doing() !== 'Wave' && q.doing() !== 'Nod' && q.doing() !== 'TipHat' && !sat) q.play(null); }
    if (!sat) greet(f, near, dt); f.y += (floor(f.x, f.z, f) - f.y) * Math.min(1, dt * 9); show(f);
    q.inside = f.inside; const door = T.doors[HOUSE(id)], free = !HOUSE(id), shut = (f.inside || free) && f.act === 'home' && !f.path.length; if (shut && !free) home++; g.visible = !gone && d < SEEN && !q.hide && (R.noAlive ? w.act !== 'home' : !(shut && (free ? !g.visible || d > 40 || !inView(f) : !door || door.k > 0.95)));
    const o = T.poi[id + '_out']; if (o) { o.x = f.x; o.y = f.y + 0.7; o.z = f.z; } move(f, dt, d, v, turn, look);
  }
  if (R.folkThings) R.folkThings(dt, gone); doors(dt); if (T.windows) T.windows.emissiveIntensity = home ? nightAmount() * 0.9 : 0;
};
/** turn towards a direction. Returns how fast (radians a second), or 0 if it is close enough */
function face(f, to, dt, near) { const a = angDiff(f.yaw, to); if (Math.abs(a) < near) return 0; const v = clamp(a * 2.6, -1.9, 1.9); f.yaw += v * dt; return v; }
function move(f, dt, d, v, turn, look) { f.q.body.castShadow = d < 16; if (!f.q.g.visible || d > CLOSE) return; const at = look && { x: look.x, y: look.y + 1.5, z: look.z }; if (f.act === 'story' && d < 6 && !R.cinematic) { const g = f.q.g, rest = f.q.yaw; g.rotation.y += angDiff(g.rotation.y, rest + clamp(angDiff(rest, Math.atan2(G.p.x - g.position.x, G.p.z - g.position.z)), -0.75, 0.75)) * Math.min(1, dt * 4); } f.b.step(dt, { speed: v, turn, near: d, look: f.other || at, ground: f.inside || f.sat || f.act === 'story' ? null : (x, z) => floor(x, z, f) }); f.other = null; }
/** a wave for you, once a day; and a nod or a wave for each other when they meet */
function greet(f, near, dt) {
  if (!f.q.g.visible || f.inside || f.act === 'home' || R.cinematic || R.panel || f.act === 'serve') return; const say = n => { if (!f.q.doing()) f.q.play(f.v > 0.05 && n === 'Wave' ? 'Wave' : n, { once: true }); };
  const hi = HELLO[f.id] || 'Wave'; if (f.hello !== G.day && near < FOLK.hello && near > FOLK.near && inView(f) && Math.abs(angDiff(f.yaw, Math.atan2(G.p.x - f.x, G.p.z - f.z))) < 1.2 && f.v < 0.1) { f.hello = G.day; say(hi); return; }
  for (const id in F) { const o = F[id]; if (o === f || !o.q.g.visible || o.inside) continue; const d = dist(f, o.x, o.z); if (d > FOLK.greet) continue; const k = 'met' + id; if (d < FOLK.greet && !(R.t - (f.said[k] || -99) < 70)) { f.said[k] = R.t; o.said['met' + f.id] = R.t - 1; if (f.v < 0.1) say('Nod'); else if (o.v < 0.1 && !o.q.doing()) o.q.play('Nod', { once: true }); } if (R.t - f.said[k] < 1.8) f.other = { x: o.x, y: o.y + 1.5, z: o.z }; }
}
/** a door opens for whoever goes through it, and shuts behind them */
const DOORS = { coop: 'coopdoor', bait: 'baitdoor', museum: 'museumdoor', ranger: 'rangerdoor' };
function doors(dt) {
  for (const id in T.leaf) {
    const l = T.leaf[id], n = DOORS[id]; let to = 0; for (const f of [F[id], id === FREE.kai.house && F.kai]) if (f && !f.q.away && (f.q.g.visible || f.path.length)) { const s = stopAt(n), using = f.path.length && (stopAt(f.path[0]).in || f.path[0] === n) && f.from !== undefined && (stopAt(f.from).in || f.from === n || stopAt(f.path[0]).in); if (using && dist(f, s.x, s.z) < 1.9) to = 1; }
    l.k += clamp(to - l.k, -dt / 0.8, dt / 0.55); const e = l.k * l.k * (3 - 2 * l.k); l.m.rotation.y = l.shut + (l.open - l.shut) * e;
  }
}
export { F as FOLK_NOW, settle as folkSettle };
