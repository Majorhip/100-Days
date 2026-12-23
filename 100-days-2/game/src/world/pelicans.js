// A pelican that can walk, fly, land, float and circle: the Mayor (mayor.js) and the ones on the sandbar (below) are the same bird.
// Only how it moves is here. Where it goes is decided by whoever owns it.
import * as THREE from 'three';
import { clamp, angDiff } from '../core/math.js';
import { G, R } from '../state.js';
import { GAITS, gaitSpeed } from '../data/gaits.js';
import { mayorPose, bitAt, flockAt } from '../game/mayor.js';
import { chance } from '../game/money.js';
import { seasonAt } from '../game/season.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { motion } from '../models/motion.js';
import { DECKS } from '../player/movement.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';
import { puff } from './sky.js';
import { sight } from './sights.js';
import { sfx } from '../audio/audio.js';

const PACE = gaitSpeed(GAITS.Pelican.Walk), FLOAT = 0.34, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** what a bird stands on here: a deck, or the ground. (groundAt, in movement.js, is for you: it goes by how high you are) */
const floorAt = (x, z) => { let y = heightAt(x, z); for (const d of DECKS) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) y = Math.max(y, d.y); return y; };
const far = g => Math.hypot(G.p.x - g.position.x, G.p.z - g.position.z);
/** y of a bird that floats here, or stands if it is shallow; and whether it floats */
const rest = (x, z) => { const h = heightAt(x, z), w = seaLevel() - FLOAT; return w > h + 0.02 ? [w, true] : [h, false]; };

function bird(seed = 0) {
  const g = new THREE.Group(), S = new THREE.Vector3(); g.rotation.order = 'YXZ';
  const B = {
    g, m: null, b: null, yaw: 0, roll: 0, pitch: 0, fly: null, walk: null, ring: null, wet: false, still: 'Idle', shown: '', flap: 0, beats: seed * 1.3, air: false,
    /** once the model has loaded */
    arrive() { if (B.m || !(B.m = wildlife('Pelican'))) return; B.b = motion(B.m, 'Pelican'); const k = 0.97 + (seed * 0.37 % 1) * 0.06; B.m.g.scale.setScalar(k); g.add(B.m.g); },
    put(x, y, z, yaw) { B.fly = B.walk = B.ring = null; B.air = false; g.position.set(x, y, z); if (yaw !== undefined) B.yaw = yaw; B.roll = B.pitch = 0; g.rotation.set(0, B.yaw, 0); if (B.m) B.m.play(null); B.shown = ''; if (B.b) B.b.moved(); },
    show(n, o) { if (B.shown === n || !B.m) return; B.shown = n; B.m.play(n, o); },
    /** one small thing, and then back to what it was doing */
    bit(n) { if (!B.m || B.fly || B.ring || B.walk) return; B.m.play(n, { once: true, fade: 0.35, then: () => B.m.play(null) }); },
    /** fly there: to = { x, y, z, yaw } or a function that says where it is now. wet: it lands on water. ring: it goes on circling: { x, z, r, y } */
    go(to, secs, then, o = {}) {
      const up = B.air || !!B.ring; B.walk = null; if (B.ring) B.ring = null; B.fly = { from: g.position.clone(), to, t: 0, secs, then, up, water: B.wet && !up, lag: up ? 0 : Math.min(B.wet ? 0.1 : 0.34, secs * 0.16), ...o }; B.air = true; B.shown = ''; B.flap = 0.25;
    },
    /** how long it takes to fly there, in seconds */
    secs: to => 1.6 + Math.hypot(to.x - g.position.x, to.z - g.position.z, (to.y - g.position.y) * 1.5) / 6.5,
    /** on foot. pace: 1 is a stroll */
    to(x, z, pace = 1, then = null) { B.walk = { x, z, pace, then, t: 0 }; if (B.m) B.m.play(null); },
    /** every frame. look: something to watch */
    step(dt, look = null) {
      const p = g.position, d = far(g); let speed = 0, turn = 0; const was = B.yaw;
      if (B.fly) flight(dt); else if (B.ring) circle(dt); else if (B.walk) {
        const w = B.walk, dx = w.x - p.x, dz = w.z - p.z, l = Math.hypot(dx, dz); w.t += dt; if (l < 0.06 || w.t > 30) { B.walk = null; if (w.then) w.then(); } else {
          const a = angDiff(B.yaw, Math.atan2(dx, dz)); B.yaw += clamp(a, -2.1 * dt, 2.1 * dt); if (Math.abs(a) < 0.7) { speed = Math.min(PACE * w.pace, l / dt); p.x += Math.sin(B.yaw) * speed * dt; p.z += Math.cos(B.yaw) * speed * dt; p.y = floorAt(p.x, p.z); } }
      }
      turn = angDiff(was, B.yaw) / Math.max(dt, 1e-3); if (!B.air) { B.roll -= B.roll * Math.min(1, dt * 5); B.pitch -= B.pitch * Math.min(1, dt * 5); }
      g.rotation.set(B.pitch, B.yaw, B.roll); g.visible = d < 170; if (!B.m || !g.visible) return; B.m.g.visible = true;
      if (!B.air) B.m.still(B.still); B.b.step(dt, { speed: B.air || B.wet ? 0 : speed, turn: B.air || B.wet || speed ? 0 : turn, near: B.air ? 99 : d, look: B.still === 'Sleep' || B.air ? null : look, ground: null });
      if (d > 24 !== B.dim) { B.dim = d > 24; B.m.g.traverse(o => { if (o.isMesh) o.castShadow = !B.dim; }); }
    }
  };
  const beat = (dt, every) => { if ((B.flap -= dt) <= 0) { B.flap = every; if (far(g) < 32) sfx('flap'); } };
  function flight(dt) {
    const f = B.fly, p = g.position, to = typeof f.to === 'function' ? f.to() : f.to, long = Math.hypot(to.x - f.from.x, to.z - f.from.z); f.t = Math.min(f.secs, f.t + dt); const left = f.secs - f.t, k = clamp((f.t - f.lag) / (f.secs - f.lag), 0, 1), e = k * k * (3 - 2 * k); S.copy(p);
    p.set(f.from.x + (to.x - f.from.x) * e, f.from.y + (to.y - f.from.y) * e + Math.sin(k * Math.PI) * (f.arch === undefined ? 0.5 + 0.12 * long : f.arch), f.from.z + (to.z - f.from.z) * e); if (f.water && k < 0.2) p.y = Math.min(p.y, f.from.y + 0.06 + ss(0.08, 0.2, k) * (p.y - f.from.y));
    const vx = (p.x - S.x) / dt, vz = (p.z - S.z) / dt, v = Math.hypot(vx, vz), home = left < 0.9 && to.yaw !== undefined && !f.ring ? to.yaw : null; let a = 0; if (home !== null) a = angDiff(B.yaw, home) * Math.min(1, dt * 5); else if (v > 0.3) a = clamp(angDiff(B.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 6), -3.2 * dt, 3.2 * dt); B.yaw += a;
    B.roll += (clamp(-a / dt * 0.28, -0.6, 0.6) * (left < 0.9 ? 0.3 : 1) - B.roll) * Math.min(1, dt * 3); B.pitch += ((left > 0.9 ? clamp(-Math.atan2((p.y - S.y) / dt, Math.max(2, v)) * 0.6, -0.45, 0.35) : 0) - B.pitch) * Math.min(1, dt * 4);
    if (!f.up && !f.water && f.t < Math.min(1.05, f.secs * 0.5)) { if (B.shown !== 'Takeoff') { B.show('Takeoff', { once: true, fade: 0.12 }); if (B.m) B.m.rate(Math.max(1, 1.05 / Math.min(1.05, f.secs * 0.5))); } }
    else if (f.water && f.t < 1.5) { B.show('Patter', { fade: 0.2 }); if ((f.slap = (f.slap || 0) - dt) <= 0) { f.slap = 0.22; if (far(g) < 40) { puff(p.x - Math.sin(B.yaw) * 0.3, seaLevel() + 0.03, p.z - Math.cos(B.yaw) * 0.3, 0xffffff, 2, { size: 0.10, speed: 0.6, up: 0.6 }); if (far(g) < 25) sfx('step', 'water'); } } }
    else if (left < (f.wet ? 1.15 : 0.95) && !f.ring) { B.show(f.wet ? 'Ski' : 'Brake', { fade: 0.25 }); if (!f.wet) beat(dt, 0.42); else if (left < 0.45 && far(g) < 60) puff(p.x + Math.sin(B.yaw) * 0.3, seaLevel() + 0.03, p.z + Math.cos(B.yaw) * 0.3, 0xffffff, 1, { size: 0.12, speed: 0.8, up: 0.7 }); }
    else { const soar = k > 0.3 && f.secs > 5 && (f.t + B.beats) % 4.9 > 3.36; B.show(soar ? 'Glide' : 'Fly', { fade: 0.3 }); if (!soar) beat(dt, 0.56); }
    if (f.t < f.secs) return; B.fly = null; if (f.ring) { B.ring = { ...f.ring, a: Math.atan2(p.z - f.ring.z, p.x - f.ring.x) }; if (f.then) f.then(); return; }
    p.set(to.x, to.y, to.z); B.wet = !!f.wet; if (f.then) f.then(to); if (B.fly) return; B.air = false; if (B.wet) { if (far(g) < 30) sfx('splash'); puff(p.x, seaLevel() + 0.05, p.z, 0xffffff, 6, { size: 0.16, speed: 1.2 }); B.show('Swim', { fade: 0.4 }); if (B.m) B.m.play(null); B.shown = ''; } else { B.show('Land', { once: true, fade: 0.12, then: () => { B.m.play(null); B.shown = ''; } }); }
  }
  function circle(dt) {
    const c = B.ring, p = g.position, w = 7.5 / c.r; c.a += w * dt; p.set(c.x + Math.cos(c.a) * c.r, p.y + (c.y + Math.sin(R.t * 0.21) * 2 - p.y) * Math.min(1, dt * 0.4), c.z + Math.sin(c.a) * c.r); B.yaw += clamp(angDiff(B.yaw, Math.atan2(-Math.sin(c.a), Math.cos(c.a))), -1.5 * dt, 1.5 * dt); B.roll += (0.38 - B.roll) * Math.min(1, dt); B.pitch -= B.pitch * Math.min(1, dt);
    B.show((R.t + B.beats * 3) % 11 < 1.7 ? 'Fly' : 'Glide', { fade: 0.6 });
  }
  return B;
}

/* ---------- the ones on the sandbar, across the river from the jetty ---------- */
const BAR = { x: -186, z: 133 }, SHY = 11, FLOCK = [];
/** the n-th place on the bar (0 is the Mayor's) */
const barSpot = n => { const a = n * 2.4, r = n ? 1.6 + (n % 3) * 1.3 : 0, x = BAR.x + Math.cos(a) * r * 1.7, z = BAR.z + Math.sin(a) * r * 0.7; return { x, z, yaw: chance(n, 'barface') * 6.28 }; };
let file = null;
function buildPelicans(scene) { file = loadWildlife(['Pelican']); for (let i = 1; i <= 6; i++) { const b = bird(i); b.at = barSpot(i); b.id = 'pelican' + i; b.n = 0; b.wait = 4 + i * 1.7; b.g.visible = false; scene.add(b.g); FLOCK.push(b); } }
const pelicansArrive = extra => file.then(() => { for (const b of [...FLOCK, extra]) b.arrive(); });
function updatePelicans(dt) {
  const dx = G.p.x - BAR.x, dz = G.p.z - BAR.z, d = Math.hypot(dx, dz), n = R.noAlive ? 0 : flockAt(G.day), hot = seasonAt(G.day).day >= 30;
  FLOCK.forEach((b, i) => {
    if (d > 165 || i >= n) { b.g.visible = false; b.set = false; return; } const at = b.at, [y, wet] = rest(at.x, at.z), pose = wet ? 'Swim' : mayorPose(G.hour, 'bar', G.weather, hot);
    if (!b.set) { b.set = true; b.off = false; b.wet = wet; b.put(at.x, y, at.z, at.yaw); }
    if (!b.fly) {
      const p = b.g.position; if (!b.off) { b.wet = wet; p.y = y; if (Math.hypot(G.p.x - p.x, G.p.z - p.z) < SHY) { b.off = true; b.back = 45; const a = Math.atan2(p.z - G.p.z, p.x - G.p.x) * 0.4 + 0.5 + i * 0.12, x = BAR.x + 25 + Math.cos(a) * 28, z = BAR.z + 22 + Math.sin(a) * 14; b.go(() => ({ x, y: seaLevel() - FLOAT, z }), 6 + i * 0.4, null, { wet: true }); } }
      else { p.y = seaLevel() - FLOAT; if (d > 26 && (b.back -= dt) < 0) { b.off = false; b.back = 0; b.go(() => ({ x: at.x, y: rest(at.x, at.z)[0], z: at.z, yaw: at.yaw }), 7 + i * 0.5, null, { wet }); } }
      if (!b.fly) { b.still = b.wet ? 'Swim' : pose; if ((b.wait -= dt) < 0) { b.wait = 9 + chance(G.day * 50 + b.n, b.id) * 16; const q = bitAt(G.day, b.id, b.n++); if (pose !== 'Sleep') b.bit(b.wet ? 'Dip' : q); } }
    }
    b.step(dt, d < 30 ? { x: G.p.x, y: G.p.y + 1.5, z: G.p.z } : null);
  });
}
sight('pelican', () => FLOCK.filter(b => b.g.visible).map(b => ({ x: b.g.position.x, y: b.g.position.y + 0.45, z: b.g.position.z, doing: b.air ? 'fly' : '' })));
export { bird, rest, floorAt, barSpot, buildPelicans, pelicansArrive, updatePelicans, FLOCK, BAR, FLOAT };
