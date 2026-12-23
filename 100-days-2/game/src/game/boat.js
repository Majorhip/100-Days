// How a boat with an outboard moves. Pure rules: plain values in, results out (BUILD-NOTES.md, step 2).
//
// b: { x, z, yaw, vx, vz, r, thr, pitch, roll, aground }. It points along -z when yaw is 0, as the player does.
// r is how fast it is turning, thr the throttle (-1 to 1).
import { clamp } from '../core/math.js';

const newBoat = (x, z, yaw) => ({ x, z, yaw, vx: 0, vz: 0, r: 0, thr: 0, pitch: 0, roll: 0, aground: false });

/** the speed where drag is worst: the boat is climbing its own bow wave. Past it, the boat planes */
const humpSpeed = len => 0.5 * Math.sqrt(9.81 * len);
const hump = (u, len) => { const h = humpSpeed(len), k = (u - h) / (h * 0.32); return Math.exp(-k * k); };
/** how hard the water holds the boat back at speed u, in metres a second, each second. A slim boat (the kayak)
 *  cuts through its bow wave instead of climbing it */
function drag(u, len, slim) { return 0.12 * u + 0.006 * u * u + (slim ? 0 : 0.6 * hump(u, len)); }
/** the motor's push. It is set so that flat out settles at exactly the motor's speed; a big motor's push
 *  is capped, or the boat would jump out from under you (a really big one still has to beat the drag at its own top speed) */
const PUSH_MAX = 3, FADE = 0.45;
function push(u, len, top, slim) { return Math.min(Math.max(PUSH_MAX, drag(top, len, slim) * 1.02), drag(top, len, slim) / (1 - FADE) * (1 - FADE * clamp(u / top, 0, 1.6))); }
/** 0 sitting in the water, 1 skimming over it */
const planing = (u, len) => clamp((u - humpSpeed(len) * 1.15) / (humpSpeed(len) * 0.6), 0, 1);

/** how fast it can turn at this speed and throttle, in radians a second. An outboard steers by pushing the
 *  back of the boat sideways, so with the throttle shut it hardly steers */
function turnRate(u, thr) { const a = Math.abs(u); return Math.sign(u || thr) * 0.95 * a / (a + 1.6) * (0.35 + 0.65 * Math.min(1, Math.abs(thr) * 2)) + 0.28 * thr * Math.max(0, 1 - a / 3); }
/** a paddle turns it on the spot too */
const paddleTurn = u => 0.95 * Math.max(0.35, 1 - Math.abs(u) / 7);

/* Running up the sand. from: the slowest it can be going and still slide, in m/s (slower, it just stops); grip: how hard sand holds the
   whole hull back, in m/s a second; plough: more at speed, times the speed squared; steep: a bank that rises more than this stops it dead */
const SAND = { from: 1.5, grip: 5.5, plough: 0.012, steep: 0.35 };

/** one step. inp: { gas: -1..1, steer: -1 left..1 right }. env: { depth(x, z), boat, top, hold, soft(x, z): is it sand or mud here? } */
function stepBoat(b, inp, env, dt) {
  const { len, draft } = env.boat, gas = env.hold ? 0 : clamp(inp.gas, -1, 1);
  b.thr += clamp(gas - b.thr, -dt * 2.5, dt * 1.6);                         // the throttle takes a moment to open
  const fx = -Math.sin(b.yaw), fz = -Math.cos(b.yaw);
  let u = b.vx * fx + b.vz * fz, s = b.vx * -fz + b.vz * fx;                // forwards, and sideways to the right
  const au = Math.abs(u), back = b.thr < 0 ? 0.35 : 1;
  u += b.thr * back * (b.thr > 0 ? 1 - (b.load || 0) : 1) * push(Math.max(0, u * Math.sign(b.thr || 1)), len, env.top, env.boat.paddle) * dt;
  u -= Math.sign(u) * Math.min(Math.abs(u), (drag(au, len, env.boat.paddle) + Math.abs(s) * 0.12) * dt);
  s *= Math.exp(-(1.1 + 0.13 * au) * dt);                                   // it slides a little before it follows the bow
  if (env.hold) { const k = Math.exp(-3 * dt); u *= k; s *= k; }
  b.r += (-inp.steer * (env.boat.paddle && !env.hold ? paddleTurn(u) : turnRate(u, b.thr)) - b.r) * Math.min(1, dt / 0.35);
  b.vx = fx * u - fz * s; b.vz = fz * u + fx * s;
  // the bottom: it may slide off into deeper water, but not up into shallower
  const at = (x, z, yaw) => { const sx = -Math.sin(yaw) * len * 0.42, sz = -Math.cos(yaw) * len * 0.42; return Math.min(env.depth(x, z), env.depth(x + sx, z + sz), env.depth(x - sx, z - sz)); };
  const now = at(b.x, b.z, b.yaw), nx = b.x + b.vx * dt, nz = b.z + b.vz * dt, nyaw = b.yaw + b.r * dt, next = at(nx, nz, nyaw);
  b.aground = now < draft;
  b.hit = 0; b.slide = 0; b.load = 0;
  // fast onto sand or mud: it runs up it. load: how much of its weight is on the ground
  const v = Math.hypot(b.vx, b.vz);
  if (env.soft && next < draft && v > (b.sliding ? 0.05 : SAND.from) && (b.sliding || next < now)) {
    const dx = b.vx / v, dz = b.vz / v, tip = len * 0.42 * (dx * fx + dz * fz < 0 ? -1 : 1), ex = b.x + fx * tip, ez = b.z + fz * tip, ahead = env.depth(ex + dx * 0.8, ez + dz * 0.8), slope = (env.depth(ex, ez) - ahead) / 0.8;
    if (ahead >= draft || slope < SAND.steep && env.soft(ex + dx * 0.8, ez + dz * 0.8)) {
      for (const k of [-1, 0, 1]) b.load += clamp((draft - env.depth(b.x + fx * len * 0.42 * k, b.z + fz * len * 0.42 * k)) / draft, 0, 1) / 3;
      const left = Math.max(0, v - b.load * (SAND.grip + 9.81 * slope + SAND.plough * v * v) * dt) / v;
      b.vx *= left; b.vz *= left; b.r *= Math.exp(-4 * b.load * dt); b.slide = v * left; b.sliding = left > 0;
      b.x += b.vx * dt; b.z += b.vz * dt; b.yaw += b.r * dt;
    } else b.sliding = false;
  } else b.sliding = false;
  if (b.sliding) { /* (moved already) */ }
  else if (next >= draft || next > now + 1e-5) { b.x = nx; b.z = nz; b.yaw = nyaw; if (b.aground) { const k = Math.exp(-2 * dt); b.vx *= k; b.vz *= k; } }
  else { b.hit = Math.hypot(b.vx, b.vz); b.vx = b.vz = b.r = 0; }
  // how it sits: the bow climbs at the hump, then settles; it leans into turns
  const p = env.boat.paddle ? 0 : planing(au, len), rise = env.boat.paddle ? 0 : Math.max(0, b.thr) * (0.03 + 0.13 * hump(au, len)) + 0.035 * p, k = Math.min(1, dt * 3);
  b.pitch += (rise - b.pitch) * k; b.roll += (clamp(b.r * u * 0.035, -0.34, 0.34) - b.roll) * k;
  b.u = u; b.plane = p;
  return b;
}

export { SAND, newBoat, humpSpeed, hump, drag, push, planing, turnRate, paddleTurn, stepBoat };
