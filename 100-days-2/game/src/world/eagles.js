// The sea eagles in the running game: a pair, and later a brown young one. They sit high up, soar on stiff wings, come down in a long shallow glide, swing
// their feet forward, take a fish off the top of the water (or miss), and labour back to the tree to eat it. They go on doing it when you are far away, so
// what you see from the town is really them. The rules: src/game/eagles.js. R.noAlive (tests): they only sit.
import * as THREE from 'three';
import { box, cyl, sph, part, merge } from '../core/geometry.js';
import { angDiff, clamp } from '../core/math.js';
import { GU, MAT_VC } from '../gfx/core.js';
import { G, R } from '../state.js';
import { TREES, GROUNDS, EAGLE_FAR as FAR, EAGLE_GO as GO, EAGLE_LONG } from '../data/eagles.js';
import { eagleStage, eagleTree, eagleDoes, eagleGets, eagleLong, sitter } from '../game/eagles.js';
import { skyWords } from '../game/alive.js';
import { chance } from '../game/money.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { caughtFish } from '../models/fish.js';
import { lives, spellOf, alive } from './alive.js';
import { body } from './bodies.js';
import { heightAt } from './terrain.js';
import { seaDepth, seaLevel } from './sea.js';
import { sight } from './sights.js';
import { puff } from './sky.js';
import { sfx } from '../audio/audio.js';

lives('eagle', ['eagles']);
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), T = {}, ONE = { nest: null, chick: null }, E = { all: [], asked: false, asked2: false, hour: -1, day: 0, muddy: false };
const far = p => Math.hypot(G.p.x - p.x, G.p.z - p.z);

/* ---------- the two trees ---------- */
const BARK = 0xb9b2a4, DARK = 0x8d8578, _q = new THREE.Quaternion(), _e = new THREE.Euler();
/** a bit of branch from a to b */
function limb(out, a, b, r0, r1, col) { const d = new V3().subVectors(b, a), l = d.length(); _q.setFromUnitVectors(UP, d.divideScalar(l)); _e.setFromQuaternion(_q); out.push(part(cyl(r1, r0, l * 1.03, 8), col, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], [_e.x, _e.y, _e.z], null, 0.07)); }
/** an old dead tree with a bare top: a trunk that leans and turns, and branches that go out, up and out again to where they sit */
function tree(name) {
  const q = TREES[name], y = heightAt(q.x, q.z), at = (dx, h, dz) => new V3(q.x + dx, y + h, q.z + dz), out = [], bend = h => { const k = h / q.high; return [Math.sin(k * 2.4 + q.x) * 0.55 * k, Math.cos(k * 2.1 + q.z) * 0.5 * k]; }, on = h => { const [a, b] = bend(h); return at(a, h, b); }, thick = h => 0.40 * (1 - 0.80 * h / q.high) + 0.03;
  const steps = 9; for (let i = 0; i < steps; i++) { const h0 = i / steps * q.high - (i ? 0 : 0.4), h1 = (i + 1) / steps * q.high; limb(out, on(h0), on(h1), thick(h0) * (i ? 1 : 1.35), thick(h1), i % 3 ? BARK : 0xc4beb1); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; limb(out, at(Math.sin(a) * 0.62, -0.25, Math.cos(a) * 0.62), at(Math.sin(a) * 0.2, 0.75, Math.cos(a) * 0.2), 0.10, 0.14, DARK); }
  q.spots = q.perches.map(([d, h, a], i) => { const s = Math.sin(a), c = Math.cos(a), h0 = h - 1.5 - i * 0.2, p0 = on(h0), p1 = p0.clone().add(new V3(s * d * 0.45, 0.85, c * d * 0.45)), tip = at(s * d, h - 0.045, c * d), end = tip.clone().add(new V3(s * 0.75, 0.10, c * 0.75)); limb(out, p0, p1, 0.13, 0.085, BARK); limb(out, p1, tip, 0.085, 0.042, BARK); limb(out, tip, end, 0.042, 0.018, 0xc4beb1);
    limb(out, p1, p1.clone().add(new V3(c * 0.7, 0.5, -s * 0.7)), 0.05, 0.015, DARK); return { x: tip.x, y: y + h, z: tip.z, yaw: a }; });
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.9, h = q.high * (0.30 + 0.095 * i), p = on(h), l = 0.5 + (i * 0.37 % 1) * 0.9; limb(out, p, p.clone().add(new V3(Math.sin(a) * l, 0.28 + 0.2 * l, Math.cos(a) * l)), 0.055, 0.014, i % 2 ? DARK : BARK); }
  if (q.nest) {   // a very big pile of sticks: they use it again every year, and put more on
    const c = on(q.nest), a0 = 4.3; c.x += Math.sin(a0) * 0.55; c.z += Math.cos(a0) * 0.55; limb(out, on(q.nest - 1.7), c.clone().add(new V3(Math.sin(a0) * 0.5, -0.35, Math.cos(a0) * 0.5)), 0.13, 0.08, BARK); limb(out, on(q.nest - 1.4), c.clone().add(new V3(Math.cos(a0) * 0.6, -0.35, -Math.sin(a0) * 0.6)), 0.10, 0.06, BARK);
    out.push(part(cyl(0.66, 0.36, 0.55, 14), 0x5f5040, [c.x, c.y - 0.22, c.z], null, null, 0.2), part(cyl(0.52, 0.5, 0.05, 14), 0x8f9a5a, [c.x, c.y + 0.045, c.z], null, null, 0.2));   // (green leaves inside)
    for (let i = 0; i < 74; i++) { const a = i * 2.39996, k = i % 6 / 5, r = 0.42 + 0.30 * k, h = -0.44 + 0.56 * k, l = 0.55 + (i * 0.61 % 1) * 0.5; out.push(part(box(0.022, 0.020, l), [0x7a6852, 0x5c4c3c, 0x94836a][i % 3], [c.x + Math.sin(a) * r, c.y + h + (i * 0.27 % 1) * 0.05, c.z + Math.cos(a) * r], [(i * 0.43 % 1 - 0.5) * 0.5, a + 1.2 + (i * 0.31 % 1) * 0.8, 0], null, 0.15)); }
    q.rim = { x: c.x, y: c.y + 0.06, z: c.z, yaw: a0 }; q.edge = { x: c.x + Math.sin(a0 + 2.4) * 0.56, y: c.y + 0.115, z: c.z + Math.cos(a0 + 2.4) * 0.56, yaw: a0 + 2.4 + Math.PI };
  }
  const m = new THREE.Mesh(merge(out), MAT_VC); m.castShadow = m.receiveShadow = true; R.scene.add(m); q.y = y; q.mesh = m; body(() => [[q.x, q.z, 0.42]]); T[name] = q; return q;
}
function buildEagles() {
  tree('home'); tree('river'); const c = T.home.rim, W = 0xf3efe6, g = new THREE.Group(); g.add(new THREE.Mesh(merge([part(sph(0.085, 10, 8), W, [0, 0.05, 0], null, [1, 0.95, 1.2], 0.02), part(sph(0.050, 10, 8), W, [0, 0.155, 0.055], null, null, 0.02), part(cyl(0.030, 0.045, 0.10, 8), W, [0, 0.11, 0.035], [0.4, 0, 0], null, 0.02), part(cyl(0.002, 0.014, 0.045, 6), 0x3a3f46, [0, 0.147, 0.118], [1.75, 0, 0], null, 0), ...[-1, 1].map(s => part(sph(0.0085, 6, 5), 0x14100c, [s * 0.036, 0.168, 0.090], null, null, 0))]), MAT_VC));
  g.position.set(c.x, c.y, c.z); g.visible = false; R.scene.add(g); ONE.chick = g; for (const who of ['a', 'b', 'y']) E.all.push(eagle(who));
}

/* ---------- one eagle ---------- */
function eagle(who) {
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.visible = false; R.scene.add(g); const P = new V3(), VEL = new V3(), A = new V3(), i = who === 'a' ? 0 : who === 'b' ? 1 : 2;
  /* path: the legs still to fly; each { from, v0, to, v1, secs, t, clip } is one smooth curve */
  const q = { who, g, p: P, vel: VEL, m: null, fish: null, fishes: {}, act: 'rest', n: 0, wait: 5 + i * 9, yaw: 0, pitch: 0, roll: 0, path: [], air: false, at: null, tree: 'home', load: '', on: false, shown: '', set: 0, beats: i * 0.4, away: 0, ring: null, then: null, size: who === 'b' ? 1.07 : who === 'y' ? 1.02 : 0.97 };   // (the mother is bigger)
  const show = (n, o) => { if (!q.m || q.shown === n) return; q.shown = n; q.m.play(n, o); };
  q.show = show; q.carry = kind => { if (q.load === kind) return; q.load = kind; for (const k in q.fishes) q.fishes[k].visible = k === kind; };
  q.arrive = () => { if (q.m || !(q.m = wildlife(who === 'y' ? 'YoungEagle' : 'SeaEagle'))) return; q.m.g.scale.setScalar(q.size); g.add(q.m.g); const f = caughtFish('mullet') || caughtFish('whiting'); if (f) { f.g.scale.setScalar(0.40); f.g.castShadow = false; f.g.frustumCulled = true; g.add(f.g); q.fishes.fish = f.g; f.g.visible = false; } const s = new THREE.Mesh(merge([part(cyl(0.011, 0.014, 0.85, 5), 0x6f5c46, [0, 0, 0], [0, 0, 1.45], null, 0.1), part(cyl(0.005, 0.008, 0.3, 5), 0x6f5c46, [0.22, 0.04, 0.09], [0.9, 0, 1.0], null, 0.1)]), MAT_VC); s.visible = false; g.add(s); q.fishes.stick = s; };
  /** one more leg of the flight. v1: how it is moving when it gets there; pace: metres a second on the way */
  q.leg = (to, v1, pace, clip = '', then = null) => { const last = q.path[q.path.length - 1], from = last ? last.to : null; q.path.push({ to: new V3(to.x, to.y, to.z), v1: new V3(...v1), clip, then, t: 0, secs: 0, pace, from }); return q; };
  const start = l => { l.from = P.clone(); l.v0 = VEL.clone(); const d = l.from.distanceTo(l.to); l.secs = Math.max(0.6, d * (1 + 0.12 * Math.min(1, l.v1.lengthSq() ? 0 : 1)) / l.pace * (VEL.lengthSq() < 1 ? 1.25 : 1) + (l.v1.lengthSq() < 0.1 ? 1.3 : 0)); };
  /** back to this place on a tree */
  q.land = (s, pace, then) => { q.at = null; const a = Math.atan2(s.x - P.x, s.z - P.z), far = Math.hypot(s.x - P.x, s.z - P.z); if (far > 30) q.leg({ x: s.x - Math.sin(a) * 16, y: s.y + (q.load ? -1.5 : 1.0), z: s.z - Math.cos(a) * 16 }, [Math.sin(a) * pace * 0.8, 0.5, Math.cos(a) * pace * 0.8], pace); q.leg({ x: s.x, y: s.y, z: s.z }, [0, 0, 0], pace * 0.62, 'home', () => { q.air = false; VEL.set(0, 0, 0); q.at = s; P.set(s.x, s.y, s.z); q.shown = ''; show('Land', { once: true, fade: 0.12, then: () => { q.m.play(null); q.shown = ''; } }); if (far2() < 45) sfx('flap'); if (then) then(); }); };
  const far2 = () => far(P); q.up = () => { if (q.air) return; q.air = true; q.at = null; q.t0 = 0; q.shown = ''; VEL.set(0, 0, 0); if (q.m) show('Takeoff', { once: true, fade: 0.1 }); if (far2() < 45) sfx('flap'); };
  q.sit = s => { q.path.length = 0; q.ring = null; q.air = false; q.at = s; P.set(s.x, s.y, s.z); VEL.set(0, 0, 0); q.yaw = s.yaw; q.pitch = q.roll = 0; q.carry(''); q.shown = ''; if (q.m) q.m.play(null); };
  q.fly = dt => {
    q.t0 += dt; A.copy(P); let clip = '', up = 0;
    if (q.t0 < 0.42 && q.path.length && !q.path[0].secs) return;   // (still pushing off)
    if (q.ring) { const r = q.ring; r.t += dt; const w = 8.5 / r.r * r.way; r.a += w * dt; P.set(r.x + Math.cos(r.a) * r.r, P.y + clamp((r.y + Math.sin(r.t * 0.17) * 3 - P.y) * 0.35, -1.6, 1.6) * dt, r.z + Math.sin(r.a) * r.r); if (r.t > r.long) { q.ring = null; if (r.then) r.then(); } }
    else if (q.path.length) {
      const l = q.path[0]; if (!l.secs) start(l); l.t = Math.min(l.secs, l.t + dt); const s = l.t / l.secs, s2 = s * s, s3 = s2 * s, h0 = 2 * s3 - 3 * s2 + 1, h1 = s3 - 2 * s2 + s, h2 = 3 * s2 - 2 * s3, h3 = s3 - s2;
      for (const k of ['x', 'y', 'z']) P[k] = l.from[k] * h0 + l.v0[k] * l.secs * h1 + l.to[k] * h2 + l.v1[k] * l.secs * h3; clip = l.clip; if (clip === 'home') { up = l.secs - l.t; clip = up < 1.15 ? 'Brake' : ''; } if (clip === 'Snatch' && l.secs - l.t > 0.68) clip = 'Glide';
      if (l.t >= l.secs) { q.path.shift(); if (l.then) l.then(); if (!q.air) return; }
    }
    { const h = heightAt(P.x, P.z) + 3; q.over = (q.over || 0) + ((h > 4 && P.y < h ? h - P.y : 0) - (q.over || 0)) * Math.min(1, dt * 3); if (h > 4 && P.y < h) P.y = Math.max(P.y + q.over, h - 1.8); }   // (over the hill, not through it)
    VEL.subVectors(P, A).divideScalar(Math.max(dt, 1e-3)); const v = Math.hypot(VEL.x, VEL.z), last = clip === 'Brake' && q.path.length ? q.path[0] : null; let a = 0; if (v > 0.8) a = clamp(angDiff(q.yaw, Math.atan2(VEL.x, VEL.z)) * Math.min(1, dt * 6), -2.6 * dt, 2.6 * dt); q.yaw += a; if (last) q.yaw += angDiff(q.yaw, q.goal === undefined ? q.yaw : q.goal) * Math.min(1, dt * 0.8);
    q.roll += (clamp(-a / dt * 0.55, -0.7, 0.7) - q.roll) * Math.min(1, dt * 3); q.pitch += ((clip === 'Brake' || clip === 'Snatch' ? 0 : clamp(-Math.atan2(VEL.y, Math.max(3, v)) * 0.75, -0.45, 0.45)) - q.pitch) * Math.min(1, dt * 4);
    if (q.t0 < 1.02) return; if (clip) { show(clip, clip === 'Snatch' ? { once: true, fade: 0.2 } : { fade: 0.22 }); return; } if (q.hold > 0) { q.hold -= dt; return; }
    /* three to five beats and a glide; it works when it climbs or carries, and hardly at all when it goes down or round */
    const climb = VEL.y > 0.7 || q.load, down = VEL.y < -0.7; q.beats -= dt; if (q.beats < 0) { q.gl = !q.gl; q.beats = q.gl ? (q.ring ? 5 + Math.random() * 9 : 1.4 + Math.random() * 1.8) : (3 + Math.floor(Math.random() * 3)) * 0.6; } const glide = !climb && (down || q.gl); show(glide ? 'Glide' : q.load === 'fish' ? 'Carry' : 'Fly', { fade: 0.35 });
  };
  return q;
}

/* ---------- what they do ---------- */
const now = () => ({ day: G.day, hour: G.hour, spell: spellOf('eagles'), weather: G.weather, muddy: E.muddy, wind: GU.uWindAmp.value });
const there = q => q.who !== 'y' || eagleStage(G.day) === 'young', others = q => E.all.filter(o => o !== q && o.on && o.at);
/** its place in this tree: the first one that is free, and it doesn't always take the same */
function seat(q, tree) { const s = T[tree].spots, i = q.who === 'a' ? 0 : q.who === 'b' ? 1 : 2; return s[i]; }
const shy = q => !R.noAlive && !R.aboard && far(q.p) < FAR.shy || !R.noAlive && R.aboard && far(q.p) < FAR.shy * 0.7;
/** out from the tree, and round and round on stiff wings */
function round(q, r, up, long, then) {
  const y = T[q.tree].y + T[q.tree].high + up, a = q.yaw, s = Math.sin(a), c = Math.cos(a), side = q.n % 2 ? 1 : -1; q.up();
  q.leg({ x: q.p.x + s * 22, y: q.p.y + 3, z: q.p.z + c * 22 }, [s * 8.5, 1.5, c * 8.5], 8, '', () => { const k = Math.sin(q.yaw), l = Math.cos(q.yaw), f = Math.atan2(k * side, -l * side); q.ring = { x: q.p.x + l * side * r, z: q.p.z - k * side * r, y, r, a: f, way: l * Math.cos(f) - k * Math.sin(f) > 0 ? 1 : -1, t: 0, long, then }; });
}
const home = q => { const s = seat(q, q.tree); q.goal = s.yaw; q.land(s, q.load ? GO.carry : GO.fly, () => { if (q.load === 'fish') { q.act = 'eat'; q.wait = EAGLE_LONG.eat; } else { q.carry(''); q.act = 'rest'; q.wait = 12; } }); };
function hunt(q) {
  const list = GROUNDS[q.tree === 'river' ? 'river' : 'bay'], n = q.n; let c = null; for (let i = 0; i < 12 && !c; i++) { const g = list[(n + i) % list.length], a = chance(G.day * 70 + n * 13 + i, 'fx' + q.who) * 6.283, r = g[2] * Math.sqrt(chance(G.day * 70 + n * 13 + i, 'fr' + q.who)), x = g[0] + Math.sin(a) * r, z = g[1] + Math.cos(a) * r; if (seaDepth(x, z) > 0.5 && far({ x, z }) > 9) c = { x, z }; } if (!c) { q.act = 'rest'; q.wait = 10; return; }
  q.act = 'hunt'; q.up(); const p = q.p, a = Math.atan2(c.x - p.x, c.z - p.z), s = Math.sin(a), k = Math.cos(a), d = Math.hypot(c.x - p.x, c.z - p.z), w = seaLevel(), hit = eagleGets(q.who, G.day, n);
  /* down in a long shallow glide, level over the water, feet forward, and up again */
  if (d > 70) q.leg({ x: c.x - s * 52, y: w + 15, z: c.z - k * 52 }, [s * GO.stoop, -2.0, k * GO.stoop], GO.fly); q.leg({ x: c.x - s * 15, y: w + 1.5, z: c.z - k * 15 }, [s * GO.stoop, -1.2, k * GO.stoop], GO.stoop, 'Glide');
  q.leg({ x: c.x, y: w - 0.03, z: c.z }, [s * 9, 0, k * 9], 11, 'Snatch', () => { const near = far(c); if (near < 160) puff(c.x, w + 0.05, c.z, 0xffffff, hit ? 12 : 8, { size: 0.20, speed: 1.6, up: 1.5 }); if (near < 60) sfx('splash'); if (hit) q.carry('fish'); q.hold = 0.6; });
  q.leg({ x: c.x + s * 24, y: w + 4.5, z: c.z + k * 24 }, [s * 7.5, 1.8, k * 7.5], hit ? 7.5 : 8.5, '', () => { if (hit || q.miss) { q.miss = false; q.goback = true; } else { q.miss = true; q.again = true; } });
}
function stick(q) {   // away for a stick, and back to the nest with it
  q.act = 'stick'; const a = q.yaw + (chance(q.n, 'st' + q.who) - 0.5) * 1.5, x = q.p.x + Math.sin(a) * 70, z = q.p.z + Math.cos(a) * 70, y = Math.max(heightAt(x, z), seaLevel()) + 9; q.up(); q.leg({ x, y, z }, [Math.cos(a) * 7, 0, -Math.sin(a) * 7], GO.fly, '', () => { q.carry('stick'); q.goal = T.home.edge.yaw; q.land(T.home.edge, GO.carry, () => { q.act = 'mend'; q.wait = 9; }); });
}
function next(q) {
  const s = now(); q.n++; q.tree = eagleTree(q.who, s); const at = q.at, want = sitter(G.day) === q.who && s.hour > 6.8 ? T.home.rim : seat(q, q.tree); let act = R.noAlive ? 'rest' : eagleDoes(q.who, q.n, s);
  if (act === 'nest' || !at || at !== want && at !== T.home.edge && (act === 'rest' || act === 'sleep' || act === 'call') || at === T.home.edge) { if (at !== want) { q.act = 'move'; if (R.noAlive) { q.sit(want); q.act = 'rest'; q.wait = 20; return; } q.up(); q.goal = want.yaw; q.land(want, GO.fly, () => { q.act = 'rest'; q.wait = 8; }); return; } }
  q.act = act; q.wait = eagleLong(q.who, act === 'soar' ? 'soar' : 'rest', G.day, q.n);
  if (act === 'call') { call(q); q.wait = 9; } else if (act === 'ruffle') { q.shown = ''; q.show('Ruffle', { once: true, fade: 0.4, then: () => { q.m.play(null); q.shown = ''; } }); q.wait = 14; }
  else if (act === 'soar') round(q, 26 + chance(q.n, 'r' + q.who) * 14, 16, q.wait, () => home(q)); else if (act === 'hunt') hunt(q); else if (act === 'stick') stick(q);
}
/** one calls, and the other one answers */
function call(q, back = true) { q.shown = ''; q.show('Call', { once: true, fade: 0.25, then: () => { q.m.play(null); q.shown = ''; } }); const d = far(q.p); if (d < 170) sfx('eagle', Math.max(0.12, 1 - d / 170)); if (back) for (const o of others(q)) if (o.who !== 'y' && !o.air && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < 30) o.answer = 1.1; }
/** everybody in their place, for a morning you slept through */
function settle() { const s = now(); for (const q of E.all) { q.on = there(q); q.tree = eagleTree(q.who, s); q.miss = q.again = q.goback = false; q.sit(sitter(G.day) === q.who ? T.home.rim : seat(q, q.tree)); q.act = 'rest'; q.wait = 6 + 9 * chance(G.day, 'first' + q.who); } }
function think(q, dt) {
  q.wait -= dt; if (q.answer > 0 && (q.answer -= dt) <= 0 && !q.air) call(q, false);
  if (q.air) { if (!q.path.length && !q.ring) { if (q.again) { q.again = false; q.n++; const a = q.yaw; q.leg({ x: q.p.x + Math.sin(a) * 30 + Math.cos(a) * 26, y: seaLevel() + 17, z: q.p.z + Math.cos(a) * 30 - Math.sin(a) * 26 }, [Math.cos(a) * 9, 0, -Math.sin(a) * 9], 8.5, '', () => hunt(q)); } else { q.goback = false; home(q); } } return; }
  if (shy(q) && q.act !== 'sleep') { q.act = 'away'; q.n++; if (q.load) q.carry(''); round(q, 34, 15, FAR.wait, function back() { if (far(T[q.tree]) < FAR.back) { q.ring = { ...q.ringWas, t: 5, long: 12, then: back }; return; } home(q); }); return; }
  if (q.wait <= 0) { if (q.act === 'eat') { q.carry(''); q.m && q.m.play(null); q.shown = ''; } if (q.act === 'mend') q.carry(''); next(q); }
  const mum = q.at === T.home.edge || q.at === T.home.rim; if (q.act === 'eat') { if (eagleStage(G.day) === 'chick' && q.tree === 'home' && !mum) { q.act = 'move'; q.up(); q.goal = T.home.edge.yaw; q.land(T.home.edge, 6, () => { q.act = 'feed'; q.wait = 26; }); return; } q.show('Eating', { fade: 0.4 }); } else if (q.act === 'feed') q.show('Feed', { fade: 0.4 }); else if (q.act === 'mend') q.show('Eating', { fade: 0.4 });
  if (q.act === 'feed' && q.wait < 1) { q.act = 'eat'; q.wait = 0; }
}
function updateEagles(dt) {
  if (!R.started || !T.home) return; const p = G.p, dHome = far(T.home), dRiver = far(T.river); let near = Math.min(dHome, dRiver); const live = !R.panel && !R.sleeping && !R.cinematic;
  const jump = E.day !== G.day || Math.abs(G.hour - E.hour) > 0.7 || G.hour < E.hour; E.hour = G.hour; if (jump) { const w = skyWords(alive().sky, G.day); E.muddy = w.wetrun || R.flood > 0; E.day = G.day; settle(); for (const q of E.all) q.on = there(q); }
  if (!E.asked && near < 320 && !R.panel) { E.asked = true; loadWildlife(['SeaEagle']).then(() => { for (const q of E.all) if (q.who !== 'y') q.arrive(); }); } if (!E.asked2 && E.asked && eagleStage(G.day) === 'young') { E.asked2 = true; loadWildlife(['YoungEagle']).then(() => E.all[2].arrive()); }
  for (const q of E.all) {
    if (!q.on) { q.g.visible = false; continue; } if (live) { if (q.ring) q.ringWas = q.ring; think(q, dt); if (q.air) q.fly(dt); }
    const d = far(q.p), see = !!q.m && d < FAR.seen; q.g.visible = see; if (!see) continue;
    if (!q.air) { q.yaw += angDiff(q.yaw, q.at ? q.at.yaw : q.yaw) * Math.min(1, dt * 2.5); q.pitch *= Math.max(0, 1 - dt * 6); q.roll *= Math.max(0, 1 - dt * 6); }
    q.g.position.copy(q.p); q.g.rotation.set(q.pitch, q.yaw, q.roll); const f = q.fishes.fish, s = q.fishes.stick; if (q.load === 'fish' && f) { if (q.air) f.position.set(0, 0.02 * q.size, -0.03); else f.position.set(0.02, 0.035, 0.03); f.rotation.set(0, q.air ? 0.12 : 1.35, 0); } if (q.load === 'stick' && s) s.position.set(0, q.air ? 0.02 : 0.05, q.air ? -0.04 : 0.12);
    if (d < 30 !== q.shade) { q.shade = d < 30; q.m.g.traverse(o => { if (o.isMesh) o.castShadow = q.shade; }); } q.m.detail(d); if (live || !q.air) q.m.step(dt, 0);
  }
  const c = ONE.chick, st = eagleStage(G.day) === 'chick'; c.visible = st && dHome < 200; if (c.visible) { const fed = E.all.some(q => q.act === 'feed'), k = 0.8 + clamp((G.day - 36) / 24, 0, 1) * 1.1; c.scale.setScalar(k); c.position.y = T.home.rim.y + (E.all.some(q => q.on && q.at === T.home.rim) && !fed ? -0.12 : 0.02 + Math.abs(Math.sin(R.t * (fed ? 5 : 0.7))) * (fed ? 0.05 : 0.015)); c.rotation.y = fed ? T.home.edge.yaw + Math.PI : R.t * 0.05 + Math.sin(R.t * 0.4) * 0.8; }
}
sight('eagle', () => E.all.filter(q => q.on && q.g.visible).map(q => ({ x: q.p.x, y: q.p.y + 0.33, z: q.p.z, yaw: q.yaw, long: q.air ? 1.5 : 0.85, doing: q.act === 'eat' ? 'eat' : q.act === 'hunt' && q.shown === 'Snatch' || q.load === 'fish' && q.air ? 'fish' : '', spell: spellOf('eagles') })));
export { E as EAGLES, T as EAGLE_TREES, buildEagles, updateEagles, settle as eaglesSettle, hunt as eagleHunts };
