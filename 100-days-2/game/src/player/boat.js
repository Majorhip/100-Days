// The boat: getting in and out, driving it, the wake and the sound. The rules are in src/game/boat.js.
//
// G.boat is what is saved: { kind, x, z, yaw, hp, fuel, in } (null: you don't have one). G.own is what you own. R.boat is the boat as it moves now. Older modules don't import this
// one; they ask R: R.aboard (moves you with the boat, instead of walking), R.boatTarget, R.leaveBoat.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { HALF, HOUR_SECONDS } from '../core/constants.js';
import { G, R } from '../state.js';
import { AU, noiseLoop, sfx } from '../audio/audio.js';
import { BOATS, SWELL, fuelUsed } from '../data/boats.js';
import { fuelIn, hasFit, motorOn, putFuel, putMotor, swellAt } from '../game/fleet.js';
import { TOW } from '../data/shop.js';
import { newBoat, stepBoat } from '../game/boat.js';
import { tinnyModel, kayakModel } from '../models/boat.js';
import { consoleModel, reefBoatModel, trollRod } from '../models/big-boats.js';
import { fittings } from '../models/camp-things.js';
import { heightAt, mudAt, sandAt } from '../world/terrain.js';
import { seaDepth, seaLevel } from '../world/sea.js';
import { collide } from '../world/collision.js';
import { MOORING } from '../world/jetty.js';
import { puff } from '../world/sky.js';
import { DECKS, groundAt } from './movement.js';
import { stow } from './inventory.js';
import { refreshViewModel } from './viewmodel.js';
import { POIS } from './targeting.js';
import { hint, toast } from '../ui/hud.js';
import { lesson } from '../ui/tips.js';

// your eyes: beside the middle, above the water, and this far behind the middle. cast: where you stand to fish, on the bigger boats
const SEATS = { tinny: { y: 1.2, z: 1.0 }, kayak: { y: 1.02, z: 0.42 }, console: { cast: { x: 0, y: 1.78, z: 1.75 } }, reefer: { cast: { x: 0, y: 1.95, z: 2.7 } } };
const TINNY_RODS = [[-0.62, 0.5, 1.35], [0.62, 0.5, 1.35]], NAME = () => G.boat.kind === 'kayak' ? 'kayak' : 'boat';
const PUSH_SPEED = 1.3, ROW = 1.1, HUM = 2.4;   // metres a second: walking a boat back to the water; paddling with your hands; the electric motor
const MODELS = {}; let FIT = null, KIND = BOATS.tinny, SEAT = SEATS.tinny; const RODS = {};
const dry = () => !KIND.paddle && !(G.boat.fuel > 0 && G.boat.hp);   // out of fuel
const quiet = () => hasFit(G.own, G.boat.kind, 'electric');   // the electric one still works
const POI = { id: 'boat', byKey: true, x: 0, y: 0, z: 0, reach: 4.6, on: () => !!R.boat && !R.aboard, label: () => { const n = NAME(); return highAndDry() ? (R.pushing ? 'Let go of the ' + n : 'Push the ' + n + ' to the water') : 'Get in the ' + n; }, act: () => { if (highAndDry()) push(); else if (R.t - swapped > SWAP) getIn(); } };
// E would throw you overboard by mistake: on the second tap after keeping a fish, or with the rod still in your hand.
// So out on deep water the first E only puts the rod away, and E waits a moment after it has kept a fish, or got you in or out.
const SWAP = 0.4, AFTER_KEEP = 1.2, PUT_AWAY = 0.6; let swapped = -9, putAway = -9;   // seconds
const rodOut = () => G.p.held === 'rod' && !KIND.bunk && seaDepth(R.boat.b.x, R.boat.b.z) > 1.6 && !DECKS.some(d => R.boat.b.x > d.x0 - 5.6 && R.boat.b.x < d.x1 + 5.6 && R.boat.b.z > d.z0 - 5.6 && R.boat.b.z < d.z1 + 5.6);
const tooSoon = () => R.t - swapped < SWAP || R.t - putAway < PUT_AWAY || R.t - (R.keptAt || -9) < AFTER_KEEP;
const OUT = { id: 'boatout', label: () => R.boat.b.u > 2.5 ? '' : dry() ? 'Out of fuel: what now?' : KIND.bunk ? 'Get out, or sleep' : rodOut() ? 'Put the rod away' : 'Get out of the ' + NAME(), act: () => { if (tooSoon()) return; if (dry()) outOfFuel(); else if (KIND.bunk) bunk(); else if (rodOut()) { putAway = R.t; G.p.held = 'hands'; R.stowed = null; refreshViewModel(); sfx('click'); } else getOut(); } };
const bunk = () => R.choose('⚓ The anchor is down', [['🛏️ Sleep in the bunk', 'She rocks you to sleep.', () => R.trySleep({ k: 'bunk', x: G.p.x, z: G.p.z })], ['🚶 Get out', '', getOut], ['Stay aboard', '', () => {}]]);
const soft = (x, z) => sandAt(x, z) > 0.5 || mudAt(x, z) > 0.5;   // ground a boat can slide up
const highAndDry = () => seaDepth(R.boat.b.x, R.boat.b.z) < KIND.draft + 0.05;

/** once, when the world is built (src/boot.js) */
function buildBoat(scene) {
  for (const [k, make] of [['tinny', tinnyModel], ['kayak', kayakModel], ['console', consoleModel], ['reefer', reefBoatModel]]) {
    const g = MODELS[k] = make(); g.rotation.order = 'YXZ'; g.position.y = -300; scene.add(g); if (g.userData.eye) { const e = g.userData.eye; Object.assign(SEATS[k], { x: e.x, y: e.y, z: e.z }); }
    if (k !== 'kayak') RODS[k] = (g.userData.rods || TINNY_RODS).slice(0, 2).map(p => { const r = trollRod(); r.position.set(...p); r.rotation.y = p[0] < 0 ? -0.35 : 0.35; g.add(r); return r; });
  } R.boatModel = MODELS.tinny; MODELS.tinny.add(FIT = fittings()); POIS.push(POI); makeWake(scene);
}
/** put the boat where the save says. You may not have one yet */
function placeBoat() {
  fitBoat();
  WAKE.pts.length = 0; for (const k in MODELS) MODELS[k].visible = !!G.boat && G.boat.kind === k; R.pushing = false;
  if (!G.boat) { R.boat = null; R.aboard = null; return; }
  KIND = BOATS[G.boat.kind]; POI.reach = 3 + KIND.len * 0.43; WAKE.back = KIND.len * 0.46; SEAT = SEATS[G.boat.kind]; R.boatModel = MODELS[G.boat.kind]; R.boat = { b: newBoat(G.boat.x, G.boat.z, G.boat.yaw) }; if (R.boatModel.userData.power) R.boatModel.userData.power(G.boat.hp);
  R.aboard = G.boat.in ? drive : null; float(0);
}

/** what Nev has bolted on (src/data/shop.js) */
function fitBoat() { const own = G.own.fit || {}; for (const k in FIT.userData) FIT.userData[k].visible = !!own[k]; for (const r of RODS.tinny || []) r.visible = !!own.rods; }
const fitted = k => !!R.aboard && hasFit(G.own, G.boat.kind, k); R.rods = () => RODS[G.boat.kind] || [];
R.fitBoat = fitBoat; R.fitted = fitted;
/** what is in the water goes back on the rack: remember its motor and its fuel */
function stowBoat() { const b = G.boat; if (b && !BOATS[b.kind].paddle) { putMotor(G.own, b.kind, b.hp); putFuel(G.own, b.kind, b.fuel); } }
/** put this one in the water: at the town's jetty (src/player/purse.js), or at yours (src/player/crafts.js) */
function setBoat(kind, at = MOORING) { stowBoat(); if (R.aboard) leaveBoat(); const wide = Math.max(0, BOATS[kind].beam - BOATS.tinny.beam) * 0.55, long = Math.max(0, BOATS[kind].len - 4) * 0.3; G.boat = { kind, x: at.x + wide * Math.cos(at.yaw), z: at.z - wide * Math.sin(at.yaw) - long, yaw: at.yaw, hp: motorOn(G.own, kind) || (kind === 'tinny' && !G.own.tinny ? 4 : 0), fuel: fuelIn(G.own, kind), in: false }; placeBoat(); }
/** no fuel left, out on the water */
function outOfFuel() {
  const cost = Math.min(G.money, TOW);
  R.choose('⛽ Out of fuel', [['📻 Call Jo for a tow', 'Two hours, and $' + cost + (cost < TOW ? ' (all you have)' : '') + '. She will also tell you off', () => R.tow()], quiet() ? ['🔋 Use the electric motor', 'Slow, quiet, and it will get you home.', () => {}] : ['🤚 Paddle with your hands', 'It is slow, and you look very silly', () => {}], ['🏊 Get out', '', getOut]]);
}

/* ---------- in and out ---------- */
function getIn() {
  if (R.build || R.fish) return; if (!KIND.paddle && !G.boat.hp) { hint('This boat has no motor. Nev sells them, at the boat shed.'); sfx('deny'); return; }
  swapped = R.t; G.boat.in = true; R.aboard = drive; G.p.vy = 0; R.swim = false; R.sprinting = false; G.p.yaw = R.boat.b.yaw; G.p.pitch = -0.06; sfx('thunk');
  if (KIND.paddle) { stow(); lesson('kayak', '🛶', 'Your kayak', '<b>W</b> to paddle. <b>S</b> to go back.', '<b>A</b> and <b>D</b> to turn.', 'To fish, stop and press <b>5</b>.'); }
  else lesson('boat', '🚤', 'Your boat', '<b>W</b> to go. <b>S</b> to slow down.', '<b>A</b> and <b>D</b> to steer.', 'It has no brakes!');
}
/** step out onto the jetty if it is close, then the shallowest water beside the boat */
function getOut() {
  const b = R.boat.b; if (Math.abs(b.u) > 2.5) { hint('Slow down first.'); return; }
  let best = null, score = -1e9; const c = seaLevel();
  for (let i = 0; i < 24; i++) for (const r of [1.5, 2.4, 3.3, 4.4, 5.6]) {
    const a = i / 24 * Math.PI * 2, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, q = collide(x, z, 0.42); if (Math.hypot(q[0] - x, q[1] - z) > 0.05) continue;
    const deck = DECKS.find(d => x > d.x0 + 0.3 && x < d.x1 - 0.3 && z > d.z0 + 0.3 && z < d.z1), y = deck ? deck.y : heightAt(x, z), s = (deck ? 50 : 0) + Math.min(0.5, y - c) * 4 - r;
    if (s > score) { score = s; best = { x, z, y: deck ? deck.y : Math.max(y, c - 1.2) }; }
  }
  swapped = R.t; leaveBoat(); if (!best) return; const p = G.p; p.x = best.x; p.z = best.z; p.y = best.y + 0.02; p.vy = 0; R.ground = groundAt(p.x, p.z); sfx(best.y < c - 0.3 ? 'splash' : 'step', 'wood');
}
/** no longer aboard, wherever you go next (blacking out uses this too) */
function leaveBoat() { if (!R.aboard) return; R.aboard = null; G.boat.in = false; R.boat.b.thr = 0; R.boat.gas = R.boat.steer = 0; keep(); }
/** left dry by the tide: walk it back to the water */
function push() { R.pushing = !R.pushing; if (R.pushing) hint('Heave! Stay close to the boat.', 2.5); }
function pushStep(dt) {
  const b = R.boat.b, p = G.p; if (!highAndDry()) { R.pushing = false; hint('She floats! Press <b>E</b> to get in.', 3); sfx('splash'); return; }
  if (Math.hypot(p.x - b.x, p.z - b.z) > 5 || R.build) { R.pushing = false; return; }
  let best = null, low = seaDepth(b.x, b.z);
  for (const r of [3, 8, 16, 30, 60]) { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, d = seaDepth(b.x + Math.cos(a) * r, b.z + Math.sin(a) * r); if (d > low + 0.05) { low = d; best = a; } } if (best !== null && low > KIND.draft) break; }
  if (best === null) { R.pushing = false; hint('There is no water near enough. Wait for the tide.'); return; }
  const dx = Math.cos(best) * PUSH_SPEED * dt, dz = Math.sin(best) * PUSH_SPEED * dt, q = collide(b.x + dx, b.z + dz, 0.9);
  b.x = q[0]; b.z = q[1]; p.x += dx; p.z += dz; b.vx = b.vz = 0; R.pushT = (R.pushT || 0) - dt; if (R.pushT < 0) { R.pushT = 0.7; sfx('step', 'sand'); }
  keep();
}
const boatTarget = () => R.fish || R.net ? null : { kind: 'poi', ref: R.boatNear && R.boatNear() || OUT, d: 0 };
const keep = () => { const b = R.boat.b; G.boat.x = b.x; G.boat.z = b.z; G.boat.yaw = b.yaw; };

/* ---------- driving ---------- */
function drive(dt) {
  const q = R.boat, b = q.b, p = G.p, k = R.keys, free = !R.panel && !R.cinematic && !R.sleeping;
  let gas = 0, steer = 0;
  if (free) {
    if (k.KeyW) gas += 1; if (k.KeyS) gas -= 1; if (k.KeyA) steer -= 1; if (k.KeyD) steer += 1; if (R.joy) { gas += R.joy.y; steer += R.joy.x; }
    if (!(R.fish && R.fish.phase === 'fight')) { if (k.ArrowLeft) p.yaw += dt * 2.2; if (k.ArrowRight) p.yaw -= dt * 2.2; }   // (in a fight they lean the rod)
    if (k.ArrowUp) p.pitch = Math.min(1.45, p.pitch + dt * 1.6); if (k.ArrowDown) p.pitch = Math.max(-1.45, p.pitch - dt * 1.6);
  }
  if ((KIND.paddle || dry() && !quiet()) && Math.abs(gas) + Math.abs(steer) > 0.1) {   // it takes both hands: the rod goes away, unless a line is out
    if (!R.fish) stow(); else if (gas && ['wait', 'nibble', 'work'].includes(R.fish.phase) && !R.tips.reel) { R.tips.reel = 1; hint('You are fishing. Reel in first, then paddle.'); setTimeout(() => R.tips.reel = 0, 9000); }
  }
  q.gas = clamp(gas, -1, 1); q.steer = lerp(q.steer || 0, clamp(steer, -1, 1), Math.min(1, dt * 7));
  const yaw0 = b.yaw, x0 = b.x, z0 = b.z, env = { depth: seaDepth, boat: KIND, top: dry() ? quiet() ? HUM : ROW : KIND.motors[G.boat.hp].v, hold: !!R.fish, soft };
  for (let t = dt; t > 1e-6; t -= 1 / 60) stepBoat(b, { gas: q.gas, steer: q.steer }, env, Math.min(t, 1 / 60));
  swell(b, dt);
  const E = HALF - 40; if (Math.abs(b.x) > E || Math.abs(b.z) > E) { b.x = clamp(b.x, -E, E); b.z = clamp(b.z, -E, E); b.vx *= 0.5; b.vz *= 0.5; if (!R.tips.edge) { R.tips.edge = 1; hint('Only open ocean out here. Turn back!'); setTimeout(() => R.tips.edge = 0, 8000); } }
  const c = collide(b.x, b.z, Math.max(0.85, KIND.beam * 0.55)); if (c[0] !== b.x || c[1] !== b.z) {   // it glances off logs, rocks and posts, and slides along them
    const nx = c[0] - b.x, nz = c[1] - b.z, l = Math.hypot(nx, nz), v = Math.max(0, -(b.vx * nx + b.vz * nz) / l); if (v > 2) { sfx('thunk'); R.shake = Math.max(R.shake, Math.min(0.4, v * 0.04)); } b.x = c[0]; b.z = c[1]; b.vx = (b.vx + nx / l * v * 1.1) * 0.985; b.vz = (b.vz + nz / l * v * 1.1) * 0.985; }
  if (b.slide > 0.3) {   // running up the sand: a bump as it touches, then it scrapes and throws sand
    if (!q.slid) { q.slid = b.slide; sfx('thunk'); R.shake = Math.max(R.shake, Math.min(0.35, b.slide * 0.03)); }
    R.shake = Math.max(R.shake, Math.min(0.12, b.slide * 0.012) * b.load);
    if (Math.random() < dt * b.slide * 6 * b.load) { const s = Math.random() < 0.5 ? -1 : 1, f = Math.random() * KIND.len * 0.3, x = b.x - Math.sin(b.yaw) * f + Math.cos(b.yaw) * s * KIND.beam * 0.5, z = b.z - Math.cos(b.yaw) * f - Math.sin(b.yaw) * s * KIND.beam * 0.5; puff(x, Math.max(seaLevel(), heightAt(x, z)) + 0.08, z, 0xd9c08c, 1, { size: 0.09, speed: 0.6 + b.slide * 0.12, up: 0.5 + b.slide * 0.08 }); }
  } else if (q.slid && !b.sliding) { q.slid = 0; if (highAndDry()) hint('Up on the sand! Press <b>E</b> to get out and push.', 4); }
  if (b.hit > 0.8) { sfx('thunk'); R.shake = Math.max(R.shake, Math.min(0.45, b.hit * 0.06)); hint('Too shallow! Go <b>back</b>, or wait for the tide.', 3); }
  if (KIND.paddle) { const on = Math.abs(q.gas) + Math.abs(q.steer) > 0.1 && !R.fish; q.work = lerp(q.work || 0, on ? 1 : 0, Math.min(1, dt * 6)); if (on) { const s = q.stroke || 0; q.stroke = s + dt * 3.4 * (q.gas < 0 ? -1 : 1); const side = Math.floor(q.stroke / Math.PI) % 2 ? 1 : -1; if (Math.floor(s / Math.PI) !== Math.floor(q.stroke / Math.PI) && (q.gas || q.steer * side < 0.3)) { sfx('paddle'); const s = side; puff(b.x - Math.sin(b.yaw) * 0.6 + Math.cos(b.yaw) * s * 0.95, seaLevel() + 0.04, b.z - Math.cos(b.yaw) * 0.6 - Math.sin(b.yaw) * s * 0.95, 0xf4faff, 2, { size: 0.03, speed: 0.5, up: 0.5 }); } } }
  else if (!dry()) { const was = G.boat.fuel; G.boat.fuel = Math.max(0, was - fuelUsed(G.boat.hp, b.thr, dt / HOUR_SECONDS, G.boat.kind)); if (was > 5 && G.boat.fuel <= 5) { toast('⛽ <b>Only 5 litres of fuel left.</b> Time to go home!', 'warn', 6000); sfx('deny'); } if (!G.boat.fuel) { sfx('thunk'); toast('⛽ The motor coughs twice and stops. <b>Out of fuel.</b> Press <b>E</b>.', 'warn', 8000); } }
  G.stats.dist += Math.hypot(b.x - x0, b.z - z0);
  p.yaw += b.yaw - yaw0;                                  // you turn with the boat, and can still look around
  float(dt); seat(); keep();
}
/** a long way out the swell is too big for a small boat: it slows you down, then carries you home. It never sinks you */
function swell(b, dt) {
  const k = swellAt(b.x, G.boat.kind, G.weather); if (!k.near) { if (b.x < 300) R.tips.swell = 0; return; }
  if (!R.tips.swell) { R.tips.swell = 1; sfx('deny'); toast('🌊 <b>Big waves out here.</b> Too big for this boat. Turn back.', 'warn', 7000); }
  if (b.vx > k.east) b.vx += (k.east - b.vx) * Math.min(1, dt * 4); if (k.back) { const x = b.x - k.back * dt; if (seaDepth(x, b.z) > KIND.draft) b.x = x; }
}
/** sit in the boat, and put the camera there. On the bigger ones you walk to the back to fish */
const AT = { x: 0, y: 1.2, z: 1, k: null };
function seat() {
  const b = R.boat.b, p = G.p, g = R.boatModel, cam = R.camera, s = Math.sin(b.yaw), c = Math.cos(b.yaw), to = SEAT.cast && (R.fish || p.held === 'rod' && Math.abs(R.boat.gas || 0) < 0.1 && Math.abs(b.u || 0) < 1.2) ? SEAT.cast : SEAT, near = AT.k === G.boat.kind ? 0.06 : 1; AT.k = G.boat.kind;
  AT.x += ((to.x || 0) - AT.x) * near; AT.y += (to.y - AT.y) * near; AT.z += (to.z - AT.z) * near;
  p.x = b.x + s * AT.z + c * AT.x; p.z = b.z + c * AT.z - s * AT.x; p.y = g.position.y + (g.userData.deck || 0.1); R.ground = p.y; R.swim = false; R.sprinting = false; R.bob *= 0.9; p.stam = Math.min(100, p.stam + 0.25);
  cam.position.set(AT.x, AT.y, AT.z).applyEuler(g.rotation).add(g.position); R.eye = cam.position.y - p.y;
  if (R.shake > 0) { R.shake = Math.max(0, R.shake - 1.6 / 60); cam.position.y += (Math.random() - 0.5) * R.shake * 0.4; }
  cam.rotation.set(p.pitch + g.rotation.x * 0.5, p.yaw, g.rotation.z * 0.5);
}
/** how the boat sits on the water, or on the sand */
function float(dt) {
  const b = R.boat.b, g = R.boatModel, t = R.t, rough = { rain: 1.5, storm: 2.4 }[G.weather] || 1, afloat = clamp(seaDepth(b.x, b.z) / KIND.draft, 0, 1), calm = 1 - (b.plane || 0) * 0.4, far = clamp((b.x - 450) / 300, 0, 1), w = rough * afloat * (1 + (b.plane || 0) * 0.6) * (1 + far * 0.7) * (KIND.len > 5 ? 0.75 : 1);
  const sea = seaLevel() + (Math.sin(t * 1.1 + b.x * 0.2) * 0.035 + Math.sin(t * 1.9 + b.z * 0.3) * 0.02) * w * calm + (b.plane || 0) * 0.07 + Math.abs(Math.sin(t * 5.2)) * (b.plane || 0) * 0.03 * rough;
  // on the ground it lies along the slope: from what is under the bow, the middle and the stern
  const L = KIND.len * 0.42, fx = -Math.sin(b.yaw) * L, fz = -Math.cos(b.yaw) * L, bow = Math.max(sea, heightAt(b.x + fx, b.z + fz) + 0.19), stern = Math.max(sea, heightAt(b.x - fx, b.z - fz) + 0.19);
  g.position.set(b.x, Math.max(heightAt(b.x, b.z) + 0.19, (bow + stern) / 2), b.z);
  g.rotation.set(b.pitch + Math.atan2(bow - stern, L * 2) + Math.sin(t * 1.3 + b.z * 0.2) * 0.014 * w, b.yaw, b.roll + Math.sin(t * 0.9 + b.x * 0.2) * 0.022 * w + (1 - afloat) * 0.09);   // left dry, it leans on its side
  const u = g.userData, w2 = R.boat.stroke || 0, holding = R.aboard && G.p.held === 'hands'; if (u.motor) { u.motor.rotation.y = -(R.boat.steer || 0) * 0.55; if (!dry()) u.prop.rotation.z += dt * b.thr * 45; if (u.wheel) u.wheel.rotation.z = -(R.boat.steer || 0) * 1.6; }
  if (u.paddle) {   // in your hands, or lying on the deck. The low blade goes in at the front and comes back past you; to turn, you paddle on the other side
    const k = R.boat.work || 0, turn = R.boat.steer || 0;
    // (so near, and turned no further than this, your arms can reach it and the wrists stay easy: tests/browser/paddle.test.js)
    if (holding) { u.paddle.position.set(0, 0.64, -0.04); u.paddle.rotation.set(Math.cos(w2) * 0.08 * k, -Math.cos(w2) * 0.22 * k, k * (Math.sin(w2) * 0.46 * (1 - Math.abs(turn) * 0.35) + turn * 0.16)); g.rotation.z += Math.sin(w2) * 0.02 * k; }
    else { u.paddle.position.set(0, 0.27, -0.2); u.paddle.rotation.set(0, 1.35, 0); }
  }
}

/* ---------- the wake: two lines of foam that spread out and fade ---------- */
const WAKE = { n: 0, back: 1.7, max: 46, pts: [], mesh: null, t: 0 };
function makeWake(scene) {
  const g = new THREE.BufferGeometry(), N = WAKE.max, idx = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4 * 4), 4));
  for (let i = 0; i < N - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o; idx.push(a, a + 1, a + 4, a + 4, a + 1, a + 5); }
  g.setIndex(idx); const m = WAKE.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m);
}
function wake(dt) {
  const b = R.boat.b, u = Math.abs(b.u || 0), P = WAKE.pts, light = 0.35 + 0.6 * R.hemi.intensity;
  WAKE.t -= dt; for (const q of P) q.age += dt;
  while (P.length && P[P.length - 1].age > 5) P.pop();
  if (u > 0.7 && (WAKE.t <= 0 || !P.length)) { WAKE.t = Math.max(0.05, 0.5 / u); P.unshift({ x: b.x + Math.sin(b.yaw) * WAKE.back, z: b.z + Math.cos(b.yaw) * WAKE.back, sx: Math.cos(b.yaw), sz: -Math.sin(b.yaw), k: Math.min(1, u / 5), age: 0 }); if (P.length > WAKE.max) P.pop(); }
  const m = WAKE.mesh; m.visible = P.length > 1; if (!m.visible) return;
  const pos = m.geometry.attributes.position.array, col = m.geometry.attributes.color.array, y = seaLevel() + 0.07;
  for (let i = 0; i < WAKE.max; i++) {
    const q = P[Math.min(i, P.length - 1)], wide = KIND.beam * 0.23 + q.age * 0.9 * q.k, a = i < P.length ? Math.max(0, 1 - q.age / 5) * 0.62 * q.k : 0;
    [-wide, -wide + 0.15 + q.age * 0.22, wide - 0.15 - q.age * 0.22, wide].forEach((s, j) => { const o = i * 4 + j; pos[o * 3] = q.x + q.sx * s; pos[o * 3 + 1] = y; pos[o * 3 + 2] = q.z + q.sz * s; col[o * 4] = col[o * 4 + 1] = col[o * 4 + 2] = Math.min(1, light); col[o * 4 + 3] = j === 0 || j === 3 ? a * 0.15 : a; });
  }
  m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
  if (!KIND.paddle && Math.random() < dt * u * 5) { const s = Math.random() < 0.5 ? -1 : 1, f = 0.4 + Math.random() * 0.6; puff(b.x - Math.sin(b.yaw) * f + Math.cos(b.yaw) * s * 0.75, seaLevel() + 0.08, b.z - Math.cos(b.yaw) * f - Math.sin(b.yaw) * s * 0.75, 0xf4faff, 1, { size: 0.08 + u * 0.012, speed: 0.5 + u * 0.16, up: 0.5 + u * 0.12 }); }
  if (R.aboard && !KIND.paddle && !dry() && b.thr > 0.2 && Math.random() < dt * 16) puff(b.x + Math.sin(b.yaw) * 2, seaLevel() + 0.05, b.z + Math.cos(b.yaw) * 2, 0xffffff, 1, { size: 0.16, speed: 0.6, up: 0.8 });
}

/* ---------- the motor's sound: two rough notes and a rush of water ---------- */
let SOUND = null;
function motorSound() {
  if (!AU.ready) return;
  if (!SOUND) {
    if (!R.aboard) return;
    const c = AU.ctx, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0; f.connect(g); g.connect(AU.master);
    const o = ['sawtooth', 'square'].map(type => { const n = c.createOscillator(); n.type = type; n.frequency.value = 40; n.connect(f); n.start(); return n; }); SOUND = { o, f, g, rush: noiseLoop('bandpass', 700, 0) };
  }
  const t = AU.ctx.currentTime, b = R.boat.b, on = R.aboard && !KIND.paddle && !dry() && !R.paused && !R.panel && !R.fish ? 1 : 0, rush = R.aboard && !R.paused && !R.panel && !R.fish ? 1 : 0, th = Math.abs(b.thr), hz = lerp(34, { 4: 96, 8: 88, 15: 80, 20: 76, 40: 72, 60: 68, 90: 64, 115: 60, 150: 56 }[G.boat.hp] || 90, th * 0.75 + (b.plane || 0) * 0.25);
  SOUND.o[0].frequency.setTargetAtTime(hz, t, 0.12); SOUND.o[1].frequency.setTargetAtTime(hz * 0.5 + 1.5, t, 0.12); SOUND.f.frequency.setTargetAtTime(260 + th * 620, t, 0.15); SOUND.g.gain.setTargetAtTime(on * (0.022 + th * 0.05), t, 0.15);
  SOUND.rush.g.gain.setTargetAtTime(rush * (b.sliding ? Math.min(0.3, 0.08 + b.slide * 0.025) : Math.min(0.1, Math.abs(b.u || 0) * 0.008)), t, b.sliding ? 0.05 : 0.25); SOUND.rush.f.frequency.setTargetAtTime(b.sliding ? 1500 : 700, t, 0.05);   // (sand is a harsher hiss than water)
}

/** every frame, aboard or not (src/boot.js) */
function updateBoat(dt) {
  if (!R.boat) return;
  if (!R.aboard) {
    const b = R.boat.b;
    if (R.pushing) pushStep(dt); else if (Math.abs(b.vx) + Math.abs(b.vz) > 0.01 || Math.abs(b.r) > 0.01) { stepBoat(b, { gas: 0, steer: 0 }, { depth: seaDepth, boat: KIND, top: 6, hold: true }, Math.min(dt, 1 / 30)); keep(); }
    float(dt);
  } else if (R.panel || R.sleeping) { float(dt); seat(); }   // the tide may have moved while time passed
  POI.x = R.boat.b.x; POI.z = R.boat.b.z; POI.y = R.boatModel.position.y + 0.4; POI.tall = 0;
  wake(dt); motorSound();
}
R.boatTarget = boatTarget; R.leaveBoat = leaveBoat;

export { buildBoat, placeBoat, updateBoat, getIn, getOut, leaveBoat, setBoat, stowBoat, highAndDry, push, WAKE };
