// Diving: with a mask on, C takes you under. W swims where you look, Space goes up. The breath bar, and the speargun.
// The numbers are in src/data/reef.js, the rules in src/game/dive.js, the reef itself in src/world/reef.js.
// Older modules ask R: R.diveStep (src/player/movement.js, while R.dive), R.diveKey (the C key), R.spearClick (a click under
// water), R.masked (swimming costs less, src/player/swim.js) and R.swimDeep (how deep the bottom may be here).
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { cyl, part } from '../core/geometry.js';
import { vcMesh } from '../gfx/core.js';
import { G, R } from '../state.js';
import { BREATH, DIVE, SPEAR, LIFE } from '../data/reef.js';
import { FISH } from '../data/fish.js';
import { breathFor, breathe, spearHits, maySpear } from '../game/dive.js';
import { ifWrong } from '../game/limits.js';
import { levelOf } from '../data/difficulty.js';
import { recordCatch, weightOf } from '../game/fishing.js';
import { fits } from '../game/esky.js';
import { heightAt } from '../world/terrain.js';
import { waterLevel } from '../world/sea.js';
import { spotAt, reefAt } from '../world/spots.js';
import { collide } from '../world/collision.js';
import { puff } from '../world/sky.js';
import { REEF_NOW, aimedAt, dropFish } from '../world/reef.js';
import { inv, addXP } from './inventory.js';
import { swimLevel, SEA_LIMIT } from './swim.js';
import { groundAt } from './movement.js';
import { hint, toast } from '../ui/hud.js';
import { lesson, tipOnce } from '../ui/tips.js';
import { $ } from '../ui/dom.js';
import { sfx } from '../audio/audio.js';

/* left: breath, 0 to 1. t: seconds down. v: how you are moving. load: how far the rubber is back. fly: the spear in the water */
const D = { left: 1, t: 0, vx: 0, vy: 0, vz: 0, load: 1, fly: null, bar: null, name: null, said: 0, warned: null, bub: 0 };
const EYE = 0.35, top = () => waterLevel(G.p.x, G.p.z), _d = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0);
const armed = () => inv('speargun') > 0;

R.masked = () => inv('mask') > 0;
/** how deep the bottom may be where you swim: near a reef, or beside your boat, a mask makes it safe */
R.swimDeep = (x, z) => { if (!R.masked()) return SEA_LIMIT; const b = G.boat; if (b && Math.hypot(b.x - x, b.z - z) < 35) return DIVE.deep; for (let a = 0; a < 6; a++) if (reefAt(x + Math.cos(a * 1.05) * 15, z + Math.sin(a * 1.05) * 15) > 0.3) return DIVE.deep; return SEA_LIMIT; };

/** the C key. True: it was about diving */
R.diveKey = () => {
  if (R.dive) { D.vy = 2.6; return true; } if (!R.swim) return false;
  if (!R.masked()) { hint('You can\'t see a thing down there. <b>Old Mick</b> sells a mask and snorkel.', 4); sfx('deny'); return true; }
  if (top() - heightAt(G.p.x, G.p.z) < 1.35) { hint('Too shallow to dive. Swim out a bit.', 2.5); return true; }
  if (D.left < 0.3) { hint('Get your breath back first.', 2.5); return true; }
  down(); return true;
};
function down() {
  const p = G.p, y = R.camera.position.y; R.dive = true; R.swim = true; p.y = y - EYE; R.eye = EYE; Object.assign(D, { t: 0, vx: 0, vz: 0, vy: -2.6, load: 1, fly: null }); sfx('splash'); puff(p.x, top() + 0.08, p.z, 0xe8f6fa, 10, { size: 0.2, up: 1.6 });
  R.stowed = null; if (armed()) { G.p.held = 'spear'; R.spear = 'ready'; }
  lesson('dive', '🤿', 'You are under water', '<b>W</b> swims where you look.', '<b>Space</b> takes you up.', 'Watch your <b>breath</b>: 🫧.'); if (armed()) lesson('spear', '🔱', 'The speargun', 'Look at a fish. Its name shows if you may take it.', '<b>Click</b> to fire.');
}
function up() {
  const p = G.p, y = R.camera.position.y; R.dive = false; R.spear = null; p.y = Math.min(swimLevel(), y - EYE); p.y = Math.max(p.y, swimLevel() - 0.6); p.vy = 0; R.eye = y - p.y; if (G.p.held === 'spear') G.p.held = 'hands'; if (D.fly) { D.fly.m.visible = false; D.fly = null; }
  sfx('splash'); puff(p.x, top() + 0.1, p.z, 0xffffff, 8, { size: 0.18, up: 1.8 }); if (D.t > BREATH.count) R.practise('breath');
}
/** one step under water, instead of walking (src/player/movement.js) */
R.diveStep = dt => {
  const p = G.p, k = R.keys, free = !R.panel && !R.cinematic && !R.sleeping, cam = R.camera; let mx = 0, mz = 0, my = 0;
  if (free) {
    if (k.ArrowLeft) p.yaw += dt * 2.2; if (k.ArrowRight) p.yaw -= dt * 2.2; if (k.ArrowUp) p.pitch = Math.min(1.45, p.pitch + dt * 1.6); if (k.ArrowDown) p.pitch = Math.max(-1.45, p.pitch - dt * 1.6);
    if (k.KeyW) mz++; if (k.KeyS) mz--; if (k.KeyD) mx++; if (k.KeyA) mx--; if (R.joy) { mx += R.joy.x; mz += R.joy.y; } if (k.Space) my++; if (k.ShiftLeft || k.ShiftRight) my--;
  }
  const spent = D.left <= 0; if (spent) my = 1.6;   // out of breath: up you go
  const l = Math.max(1, Math.hypot(mx, mz)), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), v = DIVE.speed; mx /= l; mz /= l;
  const tx = (-sn * cp * mz + cs * mx) * v, tz = (-cs * cp * mz - sn * mx) * v, ty = (sp * mz + my) * v + (D.t > 1.2 && !mz && !my ? 0.12 : 0), a = Math.min(1, dt * (D.t < 0.7 ? 1 : 3.2));
  D.vx += (tx - D.vx) * a; D.vz += (tz - D.vz) * a; D.vy += (ty - D.vy) * a; D.t += dt;
  const go = (x, z) => { const c = collide(x, z, 0.35), g = heightAt(c[0], c[1]), surf = waterLevel(c[0], c[1]); if (surf - g < 0.8 || surf - g > R.swimDeep(c[0], c[1]) + 3) return false; p.x = c[0]; p.z = c[1]; return true; }, nx = p.x + D.vx * dt, nz = p.z + D.vz * dt; if (!go(nx, nz) && !go(nx, p.z)) go(p.x, nz);
  R.ground = groundAt(p.x, p.z); const s = top(), y = clamp(p.y + EYE + D.vy * dt, heightAt(p.x, p.z) + 0.32, s + 0.05); p.y = y - EYE; p.vy = 0; R.eye = EYE; R.sprinting = false; R.bob *= 0.9;
  D.left = breathe(D.left, dt, true, breathFor(G.skill)); if (spent && !D.said) { D.said = 1; hint('🫧 <b>Out of breath!</b> Up you go.', 3); sfx('bubbles'); }
  if ((D.bub -= dt) < 0) { D.bub = 2.5 + Math.random() * 2; puff(p.x + D.vx * 0.2, y - 0.1, p.z + D.vz * 0.2, 0xe0f6ff, 4, { size: 0.07, speed: 0.3, up: 1.3, g: -1.5, life: 1.4 }); if (Math.random() < 0.4) sfx('bubbles'); }
  cam.position.set(p.x, y, p.z); if (R.shake > 0) R.shake = Math.max(0, R.shake - dt * 1.6); cam.rotation.set(p.pitch, p.yaw, 0);
  if (y >= s - 0.14 && D.t > 0.9 && D.vy > 0) up();
};

/* ---------- the speargun ---------- */
const WHY = { safe: '🚫 Protected', look: '👀 Just looking', small: '❌ Too small', big: '❌ Too big', limit: '❌ You have enough', fresh: '🚫 Not in fresh water', night: '🚫 Not at night' };
const rule = f => maySpear(f.id, f.cm, { spot: spotAt(f.x, f.z), hour: G.hour, esky: R.kept() });
/** a click under water. True: used */
R.spearClick = () => {
  if (!R.dive) return false; if (!armed()) return true; if (R.spear !== 'ready') return true;
  const a = aimedAt(SPEAR.reach + 3); if (a && a.d <= SPEAR.reach) {
    const r = rule(a.f); if (!r.ok) {
      if (r.why === 'safe' || r.why === 'look' || r.why === 'fresh' || r.why === 'night' || ifWrong(r.why, levelOf(G)) === 'no') { sfx('deny'); hint(r.why === 'safe' ? 'Not that one. It is <b>protected</b>.' : r.why === 'look' ? 'Nobody eats those. Just look.' : r.why === 'limit' ? 'You have enough of those.' : r.why === 'night' ? 'No spearing barra after six at night.' : r.why === 'fresh' ? 'No spearing in fresh water.' : 'That one is the wrong size. Leave it.', 2.5); return true; }
      if (D.warned !== a.f) { D.warned = a.f; sfx('deny'); hint('⚠️ Wrong size. That is <b>against the rules</b>. Click again if you must.', 4); return true; }
    }
    if (!fits(G.esky, R.eskyNow(), weightOf(a.f.id, a.f.cm))) { sfx('deny'); hint('The esky is <b>full</b>.', 3); return true; }
  }
  R.spear = 'loading'; R.spearAt = 0; D.load = 0; sfx('swish'); R.swing = R.swingDur = 0.35; R.swingHit = true; for (const f of REEF_NOW.fish) if (Math.hypot(f.x - G.p.x, f.z - G.p.z) < 6 && (!a || f !== a.f)) { f.flee = 1.5; f.away = Math.atan2(f.x - G.p.x, f.z - G.p.z); }
  const hit = a && spearHits(a.d, a.off, a.len) ? a.f : null; shoot(hit); return true;
};
function shoot(hit) {
  if (!D.m) { D.m = vcMesh([part(cyl(0.006, 0.006, 1.1, 5), 0xc9d0d4, [0, 0, 0], [Math.PI / 2, 0, 0])]); D.m.castShadow = false; R.scene.add(D.m); }
  const c = R.camera, dir = c.getWorldDirection(_d).clone(), from = c.position.clone().addScaledVector(dir, 0.7); from.y -= 0.12; D.m.visible = true; D.fly = { m: D.m, dir, from, t: 0, hit };
}
function flying(dt) {
  const f = D.fly; if (!f) return; f.t += dt; const out = Math.min(SPEAR.reach, f.t * 24), to = f.hit ? _d.set(f.hit.x, f.hit.y, f.hit.z) : _d.copy(f.from).addScaledVector(f.dir, SPEAR.reach), all = f.from.distanceTo(to), k = Math.min(1, out / Math.max(0.1, all));
  if (f.got) { f.got.y += dt * 0.2; }
  f.m.position.lerpVectors(f.from, to, k); f.m.lookAt(to.x + f.dir.x, to.y + f.dir.y, to.z + f.dir.z);
  if (k >= 1 && f.hit) { land(f.hit); f.hit = null; f.m.visible = false; D.fly = null; return; } if (f.t > 0.5) { f.m.visible = false; D.fly = null; }
}
/** it is yours: into the bag, and from there into the esky */
function land(f) {
  const d = FISH[f.id], r = recordCatch(G.fish, f.id, f.cm), why = rule(f).why; dropFish(f); G.fish = r.book; G.stats.fish++; G.stats.speared = (G.stats.speared || 0) + 1; if (why) G.stats.wrongSize = (G.stats.wrongSize || 0) + 1; R.stow(f.id, f.cm); addXP(Math.round(d.xp * (0.6 + 0.4 * f.cm / d.cm[1])));
  hint(''); sfx(r.first || r.record ? 'discover' : 'catch'); toast(d.e + ' <b>' + d.n + '</b>, ' + f.cm + ' cm' + (r.first ? '. <b>Your first!</b>' : r.record ? '. <b>Your biggest!</b>' : ''), 'ok', 5000); if (R.onFish) R.onFish('speared', f);
}

/* ---------- what you see ---------- */
/** the breath bar, and the name of what you look at */
function draw() {
  if (!D.bar) { D.bar = document.createElement('div'); D.bar.id = 'breath'; D.bar.innerHTML = '<b>🫧</b><div><i></i></div>'; D.name = document.createElement('div'); D.name.id = 'fishname'; $('hud').append(D.bar, D.name); }
  const on = R.dive || R.swim && D.left < 0.99; D.bar.className = on ? D.left < BREATH.low ? 'on low' : 'on' : ''; if (on) D.bar.querySelector('i').style.width = (D.left * 100).toFixed(1) + '%';
  let t = '', c = ''; if (R.dive && !R.panel) { const a = aimedAt(8); if (a) { const f = a.f, L = LIFE[f.id], r = rule(f); t = '<b>' + (L || FISH[f.id]).n + '</b> ' + (L ? '' : f.cm + ' cm') + '<br>' + (r.ok ? a.d > SPEAR.reach && armed() ? 'Get closer' : '✅ OK to take' : WHY[r.why]); c = r.ok ? 'ok' : 'no'; } }
  if (D.name.innerHTML !== t && t !== D.html) { D.name.innerHTML = t; D.html = t; } D.name.className = t ? 'on ' + c : '';
}
function updateDive(dt) {
  if (!R.dive) { D.left = breathe(D.left, dt, false, 1); if (D.left > 0.5) D.said = 0; if (R.swim && R.masked() && REEF_NOW.near > 0.3) tipOnce('divekey', 'Press <b>C</b> to dive.'); }
  else { if (R.aboard || !R.started) R.dive = false; if (R.spear === 'loading') { D.load += dt / SPEAR.load; R.spearAt = Math.min(1, D.load); if (D.load >= 1) { R.spear = 'ready'; sfx('click'); } } if (armed() && G.p.held === 'hands') G.p.held = 'spear'; }
  flying(dt); draw();
}

export { D as DIVE_NOW, updateDive, down as diveDown, up as diveUp };
