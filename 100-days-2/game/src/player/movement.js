// Ground height (including built floors) and player movement.

import './health.js';   // load order: runs after this
import * as THREE from 'three';
import { clamp, lerp, rnd } from '../core/math.js';
import { HALF, BUILD_CELL } from '../core/constants.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { heightAt } from '../world/terrain.js';
import { collide } from '../world/collision.js';
import { hint } from '../ui/hud.js';
import { SEA_LIMIT, waterY, swimTire, swimStep } from './swim.js';


/* ---------- ground + movement ---------- */
const FLOORS = new Map();   // "cx,cz" -> top height of a built floor
const DECKS = [];   // { x0, x1, z0, z1, y }: a jetty to walk on (src/world/jetty.js)
function groundAt(x, z) {
  let h = heightAt(x, z);
  for (const d of DECKS) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 && d.y > h && G.p.y > d.y - 0.75) h = d.y;   // (only from on top: you can swim underneath)
  if (FLOORS.size) { const f = FLOORS.get(Math.floor(x / BUILD_CELL) + ',' + Math.floor(z / BUILD_CELL)); if (f !== undefined && f > h && f < h + 2.2) h = f; }
  return h;
}
const _fwd = new THREE.Vector3();
function updatePlayer(dt) {
  if (R.ride) { R.ride(dt); R.camera.getWorldDirection(_fwd); return; }   // somebody is taking you: src/world/cyclone.js
  if (R.aboard) { R.aboard(dt); R.camera.getWorldDirection(_fwd); return; }   // in a boat: src/player/boat.js
  if (R.dive) { R.diveStep(dt); R.camera.getWorldDirection(_fwd); return; }   // under water: src/player/dive.js
  const p = G.p, k = R.keys, free = !R.panel && !R.cinematic && !R.sleeping;
  if (free) {   // arrow keys also turn the camera (handy on a trackpad)
    if (!(R.fish && R.fish.phase === 'fight')) { if (k.ArrowLeft) p.yaw += dt * 2.2; if (k.ArrowRight) p.yaw -= dt * 2.2; }   // (in a fight they lean the rod)
    if (k.ArrowUp) p.pitch = Math.min(1.45, p.pitch + dt * 1.6); if (k.ArrowDown) p.pitch = Math.max(-1.45, p.pitch - dt * 1.6);
  }
  let mx = 0, mz = 0;
  if (free && !(R.fish && (R.fish.phase === 'fight' || R.fish.phase === 'land'))) {   // (with a fish on, A and D lean the rod)
    if (k.KeyW) mz += 1; if (k.KeyS) mz -= 1; if (k.KeyD) mx += 1; if (k.KeyA) mx -= 1; if (R.joy) { mx += R.joy.x; mz += R.joy.y; }
  }
  const moving = mx !== 0 || mz !== 0, grounded = p.y <= R.ground + 0.02;
  const sea = waterY(), wading = p.y < sea - 0.25, sprint = moving && (k.ShiftLeft || k.ShiftRight || (R.joy && R.joy.mag > 0.93 && free)) && p.stam > 1 && !wading && !R.fish;
  R.sprinting = sprint;
  if (sprint) p.stam = Math.max(0, p.stam - 13 * dt); else if (R.swim) swimTire(p, dt, moving); else p.stam = Math.min(100, p.stam + (moving ? 9 : 16) * dt);
  let speed = sprint ? 8.4 : 5.0; if (wading) speed *= 0.55; if (p.rest < 10) speed *= 0.8;
  if (moving) {
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
    const dx = (-sn * mz + cs * mx) * speed * dt, dz = (-cs * mz - sn * mx) * speed * dt;
    const tryMove = (ax, az) => {
      let nx = clamp(p.x + ax, -HALF + 4, HALF - 4), nz = clamp(p.z + az, -HALF + 4, HALF - 4);
      if (R.solid) { const b = R.solid(p.x, p.z, nx, nz); nx = b[0]; nz = b[1]; }   // an animal in the way: src/world/bodies.js
      const c = collide(nx, nz, 0.42); nx = c[0]; nz = c[1];
      const gh = groundAt(nx, nz), run = Math.hypot(nx - p.x, nz - p.z);
      if (gh < R.ground && gh < sea - SEA_LIMIT && gh < sea - (R.swimDeep ? R.swimDeep(nx, nz) : SEA_LIMIT)) { if (!R.tips.deep) { R.tips.deep = 1; hint('The sea is too rough out here. Swim back to the beach!'); setTimeout(() => R.tips.deep = 0, 6000); } return false; }
      if (run > 0.0001 && (gh - (grounded ? R.ground : p.y)) / run > 1.45) return false;   // too steep (a jump gets you up a ledge)
      G.stats.dist += run; R.stepAcc += run; p.x = nx; p.z = nz; return true;
    };
    if (!tryMove(dx, dz)) { if (!tryMove(dx, 0)) tryMove(0, dz); }
  } else { const c = collide(p.x, p.z, 0.42); p.x = c[0]; p.z = c[1]; }
  R.ground = groundAt(p.x, p.z);
  if (free && k.Space && grounded && !wading) { p.vy = 6.6; sfx('step', R.stepKind); }
  if (!swimStep(p, dt)) { p.vy -= 19 * dt; p.y += p.vy * dt; }   // afloat: src/player/swim.js
  if (R.swim) { /* afloat */ } else if (p.y <= R.ground) { if (p.vy < -9) { R.shake = Math.max(R.shake, 0.2); sfx('thunk'); } p.y = R.ground; p.vy = 0; }
  else if (p.vy <= 0 && p.y - R.ground < 0.45) { p.y = R.ground; p.vy = 0; }   // stick to slopes when walking downhill
  // footsteps + head bob
  if (R.stepAcc > (sprint ? 3.0 : 2.3) && grounded) { R.stepAcc = 0; sfx('step', R.stepKind); }
  R.bob = moving && grounded ? R.bob + dt * (sprint ? 13 : 9) : R.bob * 0.9;
  const cam = R.camera, bobY = Math.sin(R.bob) * (moving && grounded ? 0.055 : 0), eye = wading && !R.swim ? Math.max(1.25, sea + 0.4 - p.y) : R.seat ? 0.95 : 1.62;   // (R.seat: sitting down, src/world/folk-things.js)
  R.eye = lerp(R.eye || 1.62, eye, Math.min(1, dt * 6));
  cam.position.set(p.x, p.y + R.eye + bobY, p.z);
  if (R.shake > 0) { R.shake = Math.max(0, R.shake - dt * 1.6); cam.position.x += rnd(-1, 1) * R.shake * 0.25; cam.position.y += rnd(-1, 1) * R.shake * 0.25; }
  cam.rotation.set(p.pitch, p.yaw, 0);
  cam.getWorldDirection(_fwd);
  if (R.invuln > 0) R.invuln -= dt;
}

export { FLOORS, DECKS, groundAt, _fwd, updatePlayer };
