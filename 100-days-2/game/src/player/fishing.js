// Fishing: hold to cast, get a bite, then fight the fish in (step 3 of PLAN.md). The rules are in src/game/fishing.js,
// fight.js, lure.js and limits.js, and the fish and the lures in src/data/. This connects them to the water, the
// rod, the buttons and the sounds.
//
// R.fish is the cast under way, or null. Its phase:
//   'power'  holding the button, the bar fills     'bite'  it has taken it: click now!
//   'fly'    the float or lure is in the air       'fight' hold to reel, let go to give line, A and D lean the rod
//   'wait'   bait: nothing yet                     'land'  the fish comes out of the water
//   'nibble' the float twitches; don't click       'show'  on the measuring mat: E keeps it, R lets it go
//   'work'   a lure: tap to twitch, hold to wind (f.chase: the fish that is following it)
import './targeting.js';   // load order: runs after this
import * as THREE from 'three';
import { dist2, lerp } from '../core/math.js';
import { cyl, sph, part } from '../core/geometry.js';
import { vcMesh } from '../gfx/core.js';
import { caughtFish, paintFish, oldBoot } from '../models/fish.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { heightAt } from '../world/terrain.js';
import { depthAt, waterLevel } from '../world/sea.js';
import { puff, nightAmount } from '../world/sky.js';
import { give, addXP, heldDef, heldId } from './inventory.js';
import { _fwd, groundAt } from './movement.js';
import { refreshViewModel } from './viewmodel.js';
import { tipOnce, lesson } from '../ui/tips.js';
import { hint } from '../ui/hud.js';
import { FISH } from '../data/fish.js';
import { BOATS } from '../data/boats.js';
import { levelOf } from '../data/difficulty.js';
import { LURES, RIGS, isBait } from '../data/lures.js';
import { keenNow, onlyLooks, castPower, castDistance, CAST_MIN, CAST_MAX, pickFish, fishLength, weightOf, waitTime, activity, nibbles, BITE_TIME, recordCatch } from '../game/fishing.js';
import { fits } from '../game/esky.js';
import { newFight, rodFor, stepFight } from '../game/fight.js';
import { castMore, greener } from '../game/camp.js';
import { newWork, stepWork, followRate, takesIt } from '../game/lure.js';
import { mayKeep, ifWrong } from '../game/limits.js';
import { tidePart, tideSpeed } from '../game/tide.js';
import { SURV } from '../game/survival.js';
import { spotAt, coverAt, holdAt } from '../world/spots.js';
import { fishUI, showCatch, hideCatch } from '../ui/fishing.js';

const WET = 0.3;           // how deep the water must be for the float
const held = () => !!(R.mouseDown || R.tAct);   // the left mouse button, or the touch action button

/* ---------- casting ---------- */
/** the point d metres in front of the player, the way they face */
const ahead = d => ({ x: G.p.x - Math.sin(G.p.yaw) * d, z: G.p.z - Math.cos(G.p.yaw) * d });
/** how far it is to the first water a throw can reach that way (0: none) */
function waterAhead() { for (let d = CAST_MIN; d <= CAST_MAX; d += 0.7) { const a = ahead(d); if (depthAt(a.x, a.z) > WET) return d; } return 0; }
/** is the player looking at water? (asked when there is something else in reach) */
function aimsAtWater() {
  const c = R.camera.position;
  for (let d = 3; d <= 17; d += 0.7) {
    const x = c.x + _fwd.x * d, y = c.y + _fwd.y * d + 0.3 - d * d * 0.012, z = c.z + _fwd.z * d, h = heightAt(x, z);
    if (y <= waterLevel(x, z) + 0.05 && depthAt(x, z) > WET) return true;
    if (y < h) break;
  }
  return false;
}
const begin = f => Object.assign(f, { px: G.p.x, pz: G.p.z, hp: G.p.hp, down: held(), click: false });
/** the button went down with the rod in hand: start the power bar, if there is water to throw at */
function tryCast() {
  if (R.swim) return false;   // (it takes both hands)
  if (!R.aboard && R.target && R.target.kind !== 'water' && !aimsAtWater()) return false;   // (in a boat it is water all round: throw whichever way you face)
  if (!waterAhead()) { if (R.aboard) hint('No water that way. Turn round.', 2); return false; }
  if (R.canCast && !R.canCast()) return false;
  if (LURES[G.tackle.lure].way === 'tow') { hint('That one is for <b>towing</b>. Press <b>Z</b> in a boat with rod holders, or press <b>Q</b> to pick another.', 4); sfx('deny'); return true; }
  hideCatch(); R.fish = begin({ phase: 'power', t: 0, hold: 0, power: 0 });
  return true;
}
function throwFloat(f) {
  const d = castDistance(f.power, G.tackle.line, castMore(G.skill) * ((heldDef().tool || {}).far || 1)), a = ahead(d); R.practise('cast');
  makeBobber(G.tackle.lure); f.from = rodTip(new THREE.Vector3());
  Object.assign(f, { phase: 'fly', x: a.x, z: a.z, d, go: 0, fly: 0.35 + d * 0.035 });
  if (R.onCast) R.onCast(d);   // (Kai wants to know: src/world/folk-things.js)
  R.bobber.visible = true; R.bobber.position.copy(f.from);
  sfx('swish'); R.swing = R.swingDur = 0.4; R.swingHit = true;
}
/** what the fish go by, where the line is now */
const conditions = f => ({ spot: f.spot, hour: G.hour, tide: tideSpeed(G.day, G.hour), part: tidePart(G.day, G.hour), lure: G.tackle.lure, line: G.tackle.line, rig: G.tackle.rig, good: f.x === undefined ? 1 : R.goodness(f), season: R.season, hold: f.hold ? f.hold[0] : 1 });
const sizeNow = id => R.season && R.season[id] || undefined;
/** the float or the lure is in the water at x, z */
function startFishing(x, z) {
  const lure = G.tackle.lure, bait = isBait(lure); makeBobber(lure); hideCatch();
  if (G.p.held !== 'rod') { G.p.held = 'rod'; refreshViewModel(); }
  if (!R.fish) R.fish = begin({});
  const f = R.fish; Object.assign(f, { x, z, y0: waterLevel(x, z) + 0.05, click: false, twitch: 0, lure, spot: spotAt(x, z), hold: holdAt(x, z), down: held() });
  if (f.hold[0] > 1) tipOnce('hold', '👀 <b>Good water:</b> ' + f.hold[1] + '. Places like this have more fish.');
  f.act = activity(conditions(f)); R.bobber.visible = true; R.bobber.position.set(x, f.y0, z);
  sfx('splash'); puff(x, f.y0 + 0.1, z, 0xeaf6ff, 6, { size: 0.12, speed: 1.2, up: 1.6 }); tell('cast', f);
  if (bait) {
    f.phase = 'wait'; f.id = pickFish(conditions(f), Math.random); f.cm = f.id ? fishLength(f.id, Math.random, sizeNow(f.id)) : 0; f.t = waitTime(f.act, Math.random); f.nib = nibbles(Math.random);
    if (!f.id) f.t = 1e9;
    lesson('fishing', '🎣', 'Watch the float', 'Little twitches: <b>wait</b>.', 'Float goes right under: <b>click!</b>');
  } else { f.phase = 'work'; f.w = newWork(lure); f.w.down = f.down; f.chase = null; lesson('lure_' + lure, LURES[lure].e, LURES[lure].n, LURES[lure].how); }
}
/** something took a towed lure (src/player/troll.js): you have `secs` seconds to click */
function strike(x, z, lure, id, cm, secs) {
  G.tackle.lure = lure; makeBobber(lure); hideCatch(); G.p.held = 'rod'; refreshViewModel(); R.stowed = null;
  R.fish = begin({ x, z, lure, id, cm, towed: 1, phase: 'bite', t: secs, twitch: 0, spot: spotAt(x, z), hold: holdAt(x, z), y0: waterLevel(x, z) + 0.05 }); R.fish.down = true; R.bobber.visible = true; R.bobber.position.set(x, R.fish.y0, z);
  sfx('bite'); sfx('reel'); R.shake = Math.max(R.shake, 0.3); puff(x, R.fish.y0 + 0.2, z, 0xffffff, 22, { size: 0.3, speed: 3, up: 3.6 }); hint('💥 <b>STRIKE!</b>', secs); tell('cast', R.fish);
}
function stopFishing() {
  R.fish = null; hideCatch(); if (R.bobber) R.bobber.visible = false; if (R.fishLine) R.fishLine.visible = false;
  if (hooked) hooked.g.visible = false;
  if (bend()) bend().set(0, 0, 0);
  fishUI(null);
}
/** the action button, while fishing (src/player/targeting.js). With drag-to-look it comes when the
 *  button is let go, so updateFishing() watches the button itself instead */
function fishClick() { if (R.fish && !R.dragLook) R.fish.click = true; }

/* ---------- every frame ---------- */
function updateFishing(dt) {
  const f = R.fish; if (!f) return;
  if (f.y0 !== undefined) f.y0 = waterLevel(R.bobber.position.x, R.bobber.position.z) + 0.05;   // the float rides the tide
  if (R.swim) { hint('You need both hands to swim. You dropped the line.'); stopFishing(); return; }
  if (R.aboard) { f.px = G.p.x; f.pz = G.p.z; }   // (a drifting boat takes you with it)
  if (dist2(G.p.x, G.p.z, f.px, f.pz) > 3 || G.p.held !== 'rod') { if (f.phase === 'fight') hint('You walked off, and the fish got away.'); stopFishing(); return; }
  if (G.p.hp < f.hp - 1) { hint(f.phase === 'show' ? 'Something hit you!' : 'Something hit you! You dropped the line.'); stopFishing(); return; }
  f.hp = G.p.hp;
  const down = held(); if (R.dragLook && down && !f.down) f.click = true; f.down = down;
  f.t -= dt;
  const b = R.bobber && R.bobber.position;
  if (f.phase === 'power') {
    if (R.dragLook && R.dragMoved > 12) { stopFishing(); return; }   // looking round with the button held, not throwing
    f.hold += dt; f.power = castPower(f.hold);
    if (!down) throwFloat(f);
  } else if (f.phase === 'fly') {
    f.go = Math.min(1, f.go + dt / f.fly); const k = f.go, dry = heightAt(f.x, f.z);
    b.set(lerp(f.from.x, f.x, k), lerp(f.from.y, Math.max(waterLevel(f.x, f.z), dry) + 0.05, k) + Math.sin(k * Math.PI) * (0.6 + f.d * 0.12), lerp(f.from.z, f.z, k));
    if (k >= 1) {
      if (depthAt(f.x, f.z) <= WET) { sfx('thunk'); hint(waterAhead() > f.d ? 'It landed on the ground. Hold <b>longer</b> to throw further.' : 'It landed on the ground. Let go <b>sooner</b>.'); stopFishing(); return; }
      startFishing(f.x, f.z);
    }
  } else if (f.phase === 'held') { b.y = f.y0 - 0.3; f.click = false; return; }   // (she is on; somebody is talking)
  else if (f.phase === 'wait' || f.phase === 'nibble') {
    if (meets(f, dt)) return;
    f.twitch = Math.max(0, f.twitch - dt); if (f.id) paintFish(f.id, 3);
    b.y = f.y0 + Math.sin(R.t * 2.5) * 0.03 - (f.twitch > 0 ? Math.sin(f.twitch / 0.28 * Math.PI) * 0.07 : 0);
    if (f.click) { if (f.phase === 'nibble') { hint('Too soon! That was only a <b>nibble</b>. Wait until the float goes right under.', 3.5); sfx('deny'); } else hint('You reeled in.', 1.5); stopFishing(); return; }
    if (f.t <= 0) {
      f.phase = 'nibble';
      if (f.nib.length) { f.t = f.nib.shift(); f.twitch = 0.28; sfx('nibble'); puff(f.x, f.y0, f.z, 0xffffff, 2, { size: 0.07, speed: 0.5 }); }
      else {
        f.phase = 'bite'; f.t = BITE_TIME; sfx('bite'); puff(f.x, f.y0 + 0.1, f.z, 0xffffff, 7, { size: 0.12 }); R.lostLure();   // (the bait is eaten either way)
      }
    }
  } else if (f.phase === 'work') { if (!workLure(f, down, dt)) return; }
  else if (f.phase === 'bite') {
    b.y = f.y0 - 0.2 + Math.sin(R.t * 30) * 0.04;
    if (f.click || !isBait(f.lure) && down && !f.towed) hook(f); else if (f.t <= 0) { hint('Too slow: the fish got away.'); stopFishing(); return; }
  } else if (f.phase === 'fight') fight(f, dt);
  else if (f.phase === 'land') landing(f, dt);
  else if (f.phase === 'show') { f.up += dt; bring(f, dt, 1); if (f.up > 0.7 && f.click) hint(R.touch || R.dragLook ? 'Use the buttons on the card.' : 'Press <b>E</b> to keep it, or <b>R</b> to let it go.', 2.5); }
  if (!R.fish) return;
  f.click = false; fishUI(f);
}

/* ---------- working a lure ---------- */
/** one step of the lure on its way back to you. False: that cast is over */
function meets(f, dt) { const plan = R.bigFish && R.bigFish(f.x, f.z, dt, f); if (plan) bigOne(f, plan); return !!plan; }   // (the river legend: src/world/story.js)
function workLure(f, down, dt) {
  if (meets(f, dt)) return true;
  const w = stepWork(f.w, down, dt), L = LURES[f.lure], b = R.bobber.position, p = G.p, d = Math.max(0.01, dist2(b.x, b.z, p.x, p.z)); f.id = f.chase ? f.chase.id : f.id; if (f.chase) paintFish(f.chase.id, 3);
  const k = w.move / d; b.x += (p.x - b.x) * k; b.z += (p.z - b.z) * k; f.x = b.x; f.z = b.z;
  if (w.did === 'twitch' || w.did === 'good' || w.did === 'bad') { f.twitch = 0.3; if (L.top) { sfx('splash'); puff(b.x, f.y0 + 0.05, b.z, 0xffffff, 6, { size: 0.12, speed: 1.4, up: 1.8 }); } else sfx('nibble'); }
  f.twitch = Math.max(0, f.twitch - dt); f.tick = (f.tick || 0) - dt * (w.held > 0.24 ? L.wind * 5 : 0); if (f.tick <= 0 && w.held > 0.24) { f.tick = 1; sfx('reel', true); }
  // a floating lure sits on top; a sinking one hops up and falls back again
  b.y = L.top ? f.y0 + Math.sin(R.t * 2.5) * 0.02 + f.twitch * 0.2 : f.y0 - (L.deep ? 0.35 + Math.min(0.6, w.held * 0.5) : Math.min(0.75, 0.12 + w.idle * 0.3)) + f.twitch * 0.5; R.bobber.rotation.y = Math.atan2(p.x - b.x, p.z - b.z);
  if (depthAt(b.x, b.z) < 0.12 || d < (R.aboard ? 2.6 : 2.2)) { if (f.follow) { R.followed(f); return false; } hint(f.chase ? 'It followed all the way in, then saw you!' : 'Nothing that time. Throw again.', 2); stopFishing(); return false; }
  if (f.follow) return true;
  if (!f.chase) {
    if (Math.random() < dt * followRate(w.score, f.act)) { const s = conditions({ spot: spotAt(b.x, b.z) }), id = pickFish(s, Math.random); if (id) { f.chase = { id, cm: fishLength(id, Math.random, sizeNow(id)), t: 1 + Math.random() * 1.6 }; hint('👀 <b>Something is following it!</b> Keep the rhythm going.', 2); } }
  } else {
    if (Math.random() < dt * 9) puff(b.x + (b.x - p.x) / d * 1.1 + Math.random() * 0.4 - 0.2, f.y0, b.z + (b.z - p.z) / d * 1.1 + Math.random() * 0.4 - 0.2, 0xd8f0fa, 1, { size: 0.14, speed: 0.4 });
    if ((f.chase.t -= dt) <= 0) {
      const keen = keenNow(f.chase.id, conditions({ spot: spotAt(b.x, b.z) }));
      if (takesIt(w.score) && Math.random() < onlyLooks(keen)) { hint('🥱 ' + (f.chase.id === 'barra' ? '<b>A barra!</b>' : 'It') + ' had a look and swam off. The water is too cold.'); f.chase = null; }
      else if (takesIt(w.score)) { f.id = f.chase.id; f.cm = f.chase.cm; f.phase = 'bite'; f.t = BITE_TIME; sfx('bite'); puff(b.x, f.y0 + 0.1, b.z, 0xffffff, L.top ? 16 : 8, { size: 0.16, speed: 2, up: 2.6 }); if (f.id === 'barra') hint('💥 <b>BOOF!</b>', 1.5); }
      else { f.chase = null; hint('It turned away. ' + L.how, 3.5); }
    }
  }
  return true;
}

/* ---------- the fight ---------- */
/** the fish that can't be landed yet: a run, one enormous leap, and the line goes (it is over in four seconds) */
function bigOne(f, plan) {
  f.id = 'barra'; f.cm = BIG_CM; f.chase = null; f.plan = plan; const go = o => { if (R.fish && R.fish !== f) return; R.fish = f; f.hp = G.p.hp; if (R.bobber) R.bobber.visible = true;   /* (a panel puts the rod away) */ if (isBait(f.lure) && plan.why !== 'cover') R.lostLure(); hook(f); f.big = 0; f.fight.load = 0;   /* (no rod breaks in the story) */ if (plan.quick) f.fight.plan = []; if (o && o.mick) f.mickFights = 1; f.fight.p = Math.min(f.fight.p, plan.real ? 1.05 : 1.2); R.shake = 0.35; };
  if (plan.before) { f.phase = 'held'; plan.before(go); } else go();
}
/** the longer meetings: a real fight, but she can't be landed, and your mistakes don't lose her. It ends when its time is up */
function longStep(f, dt, reeling, lean) {
  const k = f.fight, P = f.plan, t = f.big += dt; if (P.why === 'cover' && t > P.secs - 2.2 && k.mode !== 'dive') { k.mode = 'dive'; k.modeT = 9; k.dir = 1; } stepFight(k, reeling, lean, levelOf(G), dt, Math.random); k.left = Math.max(k.left, 1 - 0.75 * Math.min(1, t / P.secs));
  if (P.real) return k; k.left = Math.min(1.2, k.left); k.snag = P.why === 'cover' ? Math.min(0.98, Math.max(k.snag, (t - P.secs + 2.2) / 2.2)) : Math.min(k.snag, 0.7); for (const q of ['over', 'slack', 'air']) k[q] = Math.min(k[q], 0.3); k.end = t > P.secs ? P.why === 'cover' ? 'cover' : 'snap' : null; return k;
}
const BIG_CM = 134;
function bigStep(f, dt) {
  const k = f.fight, t = f.big, now = f.big += dt; k.leap = t < 0.9 && now >= 0.9; k.mode = now < 0.9 || now > 2 ? 'run' : 'leap'; k.dir = 1; k.left = 1; k.tension = Math.min(1, 0.5 + now * 0.12); k.end = now > 4 ? 'snap' : null;
  if (k.leap) R.shake = 0.3; if (t < 1.8 && now >= 1.8) { const b = R.bobber.position; R.shake = 0.6; for (const c of [0xffffff, 0xd8f0fa]) puff(b.x, f.y0 + 0.2, b.z, c, 34, { size: 0.34, speed: 4.4, up: 5 }); }
  return k;
}
function hook(f) {
  const b = R.bobber.position, rod = rodFor(f.guest || heldDef().tool || {}, weightOf(f.id, f.cm)); /* (guest: a visitor's rod and line, src/world/charter.js) */ Object.assign(f, { phase: 'fight', fight: newFight(f.id, f.cm, { line: f.guest ? 'game' : G.tackle.line, wide: greener(G.skill, G.p.perk) + rod.wide, grip: (isBait(f.lure) && (RIGS[G.tackle.rig] || {}).grip || 1) * rod.grip, rod: rod.rod, load: rod.load, small: rod.small, cover: coverAt(b.x, b.z), keen: keenNow(f.id, conditions(f)) }), reach: Math.max(2.4, dist2(b.x, b.z, G.p.x, G.p.z)), ang: Math.atan2(b.x - G.p.x, b.z - G.p.z), side: 0, tick: 0, leap: 0 });
  sfx('splash'); puff(f.x, f.y0 + 0.15, f.z, 0xbfe6ff, 10, { size: 0.15, up: 2 }); showFish(f);
  if (f.id !== 'barra') hint('');
  lesson('fishfight', '🐟', 'Fish on!', '<b>Hold</b> the button to reel it in.', 'When it runs, <b>let go</b>.', 'Keep the white mark in the <b>green</b>.');
  lesson('fishlean', '➡️', 'The big arrow', 'It shows which way to lean the rod.', 'Press the <b>letter</b> on the arrow.');
}
/** A and D, the left and right arrow keys, or the thumb stick, lean the rod to one side */
const leaning = () => { const k = R.keys, j = R.joy ? R.joy.x : 0; return Math.max(-1, Math.min(1, (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + (j > 0.35 ? 1 : j < -0.35 ? -1 : 0))); };
const TEACH = { leap: ['fishleap', '🌊', 'It jumped!', 'When a fish jumps, <b>let go</b>.'], dive: ['fishdive', '🌿', 'It is diving!', 'It wants to hide in the snags.', 'This time, <b>hold on tight</b>.'], shake: ['fishshake', '〰️', 'It is shaking its head', 'Pull, let go. Pull, let go.'] };
const LOST = {
  snap: '💥 <b>The line snapped!</b> When the fish runs, let go.', spit: 'It got off the hook. <b>Keep the line tight</b>: hold to reel.', threw: '🌊 <b>It threw the hook!</b> When a fish jumps, let go.',
  cover: '🌿 <b>It got into the snags and broke you off.</b> When it dives, hold on tight.', spool: '😮 <b>It took all your line!</b> That fish needs stronger line.'
};
function fight(f, dt) {
  const was = f.fight.mode, reeling = f.pull = held(), lean = f.lean = leaning(); f.fight.slow = G.p.rest < SURV.tired ? 0.8 : 1; const k = f.big !== undefined && !f.plan.real ? f.plan.quick ? bigStep(f, dt) : longStep(f, dt, reeling, lean) : stepFight(f.fight, reeling, lean, levelOf(G), dt, Math.random), p = G.p, b = R.bobber.position;
  // the fish swims to the side it is pulling to, wider and faster when it runs
  f.side += ((k.mode === 'run' || k.mode === 'dive' ? k.dir * 0.42 : Math.sin(R.t * 0.9) * 0.15) - f.side) * Math.min(1, dt * 1.6);
  const r = lerp(2.2, f.reach, Math.min(1.5, k.left)), a = f.ang - f.side * Math.min(1, 7 / r), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
  if (depthAt(x, z) > 0.15) { const s = Math.min(1, dt * 6); if (hooked && Math.hypot(x - b.x, z - b.z) > 0.02) hooked.yaw = Math.atan2(x - b.x, z - b.z); b.x += (x - b.x) * s; b.z += (z - b.z) * s; }
  if (k.mode !== was) {
    if (k.mode === 'run' || k.mode === 'dive') { sfx('splash'); puff(b.x, f.y0 + 0.05, b.z, 0xffffff, 8, { size: 0.16, speed: 2, up: 2.4 }); }
    if (TEACH[k.mode] && f.big === undefined) lesson(...TEACH[k.mode]);
  }
  if (k.leap) f.leap = 0.9;
  if (Math.random() < dt * (k.mode === 'run' ? 14 : 4)) puff(b.x, f.y0 + 0.05, b.z, 0xffffff, 1, { size: 0.12, speed: 0.8 });
  moveFish(f, dt);
  f.tick -= dt * (k.mode === 'run' && !reeling ? 22 : reeling ? 9 : 0);   // the reel clicks: it screams when the fish takes line
  if (f.tick <= 0 && (reeling || k.mode === 'run')) { f.tick = 1; sfx('reel', reeling); }
  if (k.creak > 0.3 * ((f.creaks || 0) + 1)) { f.creaks = (f.creaks || 0) + 1; sfx('rodcreak'); R.shake = Math.max(R.shake, 0.15); }   // it warns you twice or three times
  if (!k.end) return;
  if (k.end === 'land' && f.plan) { stopFishing(); tell('bigland', f); return; }
  if (k.end === 'land') {
    f.phase = 'land'; f.go = 0; f.leap = 0; f.from = b.clone(); showFish(f); sfx('splash'); puff(b.x, f.y0 + 0.2, b.z, 0xbfe6ff, 14, { size: 0.18, speed: 2, up: 3 }); return;
  }
  sfx(k.end === 'spit' || k.end === 'threw' ? 'deny' : 'snap'); if (f.big === undefined) k.end === 'rod' ? R.rodSnapped(G.p.held === 'rod' && heldId()) : hint(k.small > 0.3 && k.end !== 'spool' ? 'Too much rod! <b>Small fish need a lighter rod.</b>' : LOST[k.end], 4.5);
  if (k.end !== 'spit' && k.end !== 'threw') { G.stats.linesLost = (G.stats.linesLost || 0) + 1; if (!isBait(f.lure) && !f.guest) R.lostLure(); }   // line left in the water: a story remembers it later
  stopFishing(); tell(f.big === undefined ? 'lost' : 'big', f);
}
/** up out of the water, and onto the measuring mat */
function landing(f, dt) {
  f.go = Math.min(1, f.go + dt / 0.85);
  f.up = 0; bring(f, dt, f.go);
  if (f.go < 1) return;
  f.phase = 'show'; f.click = false; const d = FISH[f.id], kg = weightOf(f.id, f.cm), r = recordCatch(G.fish, f.id, f.cm);
  G.fish = r.book; G.stats.fish++; if (d.cm) R.practise('line'); addXP(Math.round(d.xp * (d.cm ? 0.6 + 0.4 * f.cm / d.cm[1] : 1)));
  f.may = mayKeep(f.id, f.cm, R.kept()); if (f.guest) f.may = { ok: true, guest: true }; tell('caught', f);
  showCatch(f.id, f.cm, kg, r, f.may, levelOf(G)); sfx(r.first || r.record ? 'discover' : 'catch');
}
/** the keys while a fish is on the mat (src/input/keyboard.js asks R.fishKey first). True: used */
function fishKey(code) {
  const f = R.fish; if (!f || f.phase !== 'show') return false;
  if (code === 'KeyE') keep(f); else if (code === 'KeyR') letGo(f); else return code !== 'Escape';
  return true;
}
function fitsNow(f) { if (fits(G.esky, R.eskyNow(), weightOf(f.id, f.cm))) return true; sfx('deny'); hint(R.eskyNow() !== G.eskySize ? 'No more room: a <b>kayak</b> only carries the small esky (12 kg). Clean one to eat (press <b>K</b> after this), or paddle home.' : 'The esky is <b>full</b>. Sell some, or clean one to eat (press <b>K</b> after this).', 4); return false; }
function keep(f) {
  if (f.guest) { letGo(f); return; }   // (a visitor's fish always goes back: src/world/charter.js)
  const d = FISH[f.id];
  if (f.may.why) {
    if (ifWrong(f.may.why, levelOf(G)) === 'no') { sfx('deny'); hint(f.may.why === 'limit' ? 'The esky lid won\'t shut on that one: you already have ' + f.may.n + '. Let it go.' : 'That one has to go back.', 3); return; }
    if (!fitsNow(f)) return;
    if (!f.warned) { f.warned = true; sfx('deny'); hint('⚠️ That is <b>against the rules</b>. Press <b>E</b> again to keep it anyway, or <b>R</b> to let it go.', 5); return; }
    G.stats.wrongSize = (G.stats.wrongSize || 0) + 1;
  }
  if (d.cm) { if (!fitsNow(f)) return; R.stow(f.id, f.cm); }
  for (const it in d.junk || {}) give(it, d.junk[it]);
  R.keptAt = R.t; sfx('pickup'); stopFishing(); tell('kept', f);
}
function letGo(f) {
  G.stats.released = (G.stats.released || 0) + 1; sfx('splash'); puff(f.from.x, waterLevel(f.from.x, f.from.z) + 0.1, f.from.z, 0xbfe6ff, 8, { size: 0.14, up: 1.8 });
  if (FISH[f.id].cm) hint(f.may.why === 'free' ? '🏷️ You put a little tag in it. It looks at you, and swims away.' : f.may.why === 'big' ? 'Off she goes: the big ones have the babies.' : 'It flicks its tail and is gone.', f.may.why === 'free' ? 5 : 2.5); stopFishing(); tell('free', f);
}
/** the stories want to know (src/world/story.js): 'cast', 'caught', 'kept', 'free', 'lost' or 'big' */
const tell = (what, f) => { if (R.onFish) R.onFish(what, f); };
R.fishKey = fishKey;

/** the giants that always go home stay in the water, beside the boat (or the bank): you look down at them */
function beside(f, dt, k) {
  const p = G.p, b = R.aboard && R.boat.b; if (b) { const q = p.yaw - b.yaw - Math.PI, off = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(off) < 1.1) p.yaw += ((off < 0 ? -1.1 : 1.1) - off) * Math.min(1, dt * 2.5); }   // look past the motor
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), len = hooked.len, K = b && BOATS[G.boat.kind]; let d = 2;
  if (b) for (; d < 9; d += 0.2) { const x = p.x - s * d - b.x, z = p.z - c * d - b.z, side = Math.abs(x * Math.cos(b.yaw) - z * Math.sin(b.yaw)), along = Math.abs(x * Math.sin(b.yaw) + z * Math.cos(b.yaw)); if (side > K.beam / 2 + 0.55 || along > K.len / 2 + 0.6) break; }
  const x = p.x - s * d, z = p.z - c * d, e = k * k * (3 - 2 * k), g = hooked.g; f.hands = null; p.pitch += (-0.42 - p.pitch) * Math.min(1, dt * 2);
  g.position.set(lerp(f.from.x, x, e), waterLevel(x, z) - 0.02 + Math.sin(R.t * 1.4) * 0.05, lerp(f.from.z, z, e)); g.rotation.set(0, p.yaw + Math.PI / 2 + Math.sin(R.t * 0.6) * 0.1, Math.sin(R.t * 0.9) * 0.12, 'YXZ'); hooked.swim(dt, 0.7);
  R.bobber.visible = false; R.bobber.position.set(g.position.x - c * len * 0.4, g.position.y, g.position.z + s * len * 0.4); if (Math.random() < dt * 5) puff(g.position.x + (Math.random() - 0.5) * len, g.position.y + 0.1, g.position.z, 0xf4faff, 1, { size: 0.12, speed: 0.4, up: 0.5 });
}
const goesHome = id => !!(FISH[id].legal || {}).free, bring = (f, dt, k) => (goesHome(f.id) ? beside : holdUp)(f, dt, k);
/** the fish in front of your eyes, side on and turning a little. k: how far it has come from the water */
const _at = new THREE.Vector3(), _nose = new THREE.Vector3();
function holdUp(f, dt, k) {
  const c = R.camera.position, len = hooked.len, near = 0.50 + len * 0.17, pitch = Math.max(-0.4, Math.min(0.6, G.p.pitch)), flat = Math.cos(pitch) * near, e = k * k * (3 - 2 * k), up = f.up;
  f.hands = hooked;   // (src/player/arms.js puts a hand under each of hooked.at)
  const right = near * 0.14;   // clear of the card
  _at.set(c.x - Math.sin(G.p.yaw) * flat + Math.cos(G.p.yaw) * right, c.y + Math.sin(pitch) * near - 0.11 * near, c.z - Math.cos(G.p.yaw) * flat - Math.sin(G.p.yaw) * right);
  _at.y = Math.max(_at.y, groundAt(_at.x, _at.z) + len * 0.2 + 0.08);
  const g = hooked.g, calm = Math.max(0, 1 - up / 3.5), flap = Math.max(0, Math.sin(up * 1.1 - 1.2)) ** 6;   // it flaps at first, then now and then
  g.position.set(lerp(f.from.x, _at.x, e), lerp(f.from.y, _at.y, e) + Math.sin(k * Math.PI) * 0.9, lerp(f.from.z, _at.z, e));
  g.rotation.set(-0.16 + Math.sin(R.t * 19) * 0.16 * (1 - k * 0.7) * Math.max(calm, flap * 0.6), G.p.yaw + Math.PI / 2 + Math.sin(up * 0.75) * 0.22, 0, 'YXZ');
  hooked.swim(dt, 0.35 + calm * 1.6 + flap * 1.5);
  if (hooked.mat) hooked.mat.color.setScalar(1.2 + nightAmount() * 6);   // bright enough to see at night
  R.bobber.visible = false; g.updateMatrixWorld(); g.localToWorld(_nose.set(0, 0, len * 0.49)); R.bobber.position.copy(_nose); R.bobber.position.y -= 0.1 * k;   // the line runs to its mouth
  if (Math.random() < dt * 7 * calm) puff(g.position.x, g.position.y - len * 0.1, g.position.z, 0xbfe6ff, 1, { size: 0.025, speed: 0.12, up: 0 });
}

/* ---------- what you see ---------- */
/** the float, or a lure */
function lureMesh(kind) {
  const [a, b] = LURES[kind].c, long = (w, h, l) => [part(sph(0.5, 8, 6), a, [0, h * 0.16, 0], null, [w, h * 0.8, l]), part(sph(0.5, 8, 6), b, [0, -h * 0.14, 0], null, [w * 0.92, h * 0.75, l * 0.96])], hookAt = z => part(cyl(0.008, 0.008, 0.07, 4), 0x555b60, [0, -0.06, z]);
  return vcMesh(isBait(kind) ? [part(sph(0.12, 10, 8), a, [0, 0.05, 0]), part(sph(0.1, 10, 8), b, [0, -0.03, 0]), part(cyl(0.012, 0.012, 0.16, 5), 0x222222, [0, 0.2, 0])]
    : kind === 'skirt' ? [part(sph(0.06, 10, 8), 0xe9f4f8, [0, 0, 0.14], null, [0.8, 0.8, 1.5]), part(sph(0.016, 6, 5), 0x1a1a1a, [0.045, 0.015, 0.17]), part(sph(0.016, 6, 5), 0x1a1a1a, [-0.045, 0.015, 0.17]), ...Array.from({ length: 12 }, (_, i) => part(cyl(0.006, 0.011, 0.34, 4), i % 2 ? b : a, [Math.cos(i * 0.524) * 0.045, Math.sin(i * 0.524) * 0.045, -0.06], [1.57 + Math.sin(i * 0.524) * 0.16, 0, Math.cos(i * 0.524) * 0.16])), hookAt(-0.18)]
    : kind === 'popper' ? [...long(0.11, 0.12, 0.3), part(cyl(0.065, 0.045, 0.05, 8), b, [0, 0, 0.15], [1.57, 0, 0]), hookAt(0.04), hookAt(-0.12)]
    : kind === 'spinner' ? [part(sph(0.05, 8, 6), a, [0, 0, 0], null, [1, 1, 1.6]), part(sph(0.09, 8, 6), b, [0, 0.03, 0.09], null, [0.7, 0.15, 1.2]), hookAt(-0.07)]
    : [...long(kind === 'slug' ? 0.05 : 0.07, kind === 'slug' ? 0.06 : 0.1, 0.27), hookAt(0.02), hookAt(-0.11)]);
}
function makeBobber(kind = 'bait') {
  if (R.bobber && R.bobber.userData.kind === kind) return;
  if (R.bobber) { R.scene.remove(R.bobber); R.bobber.geometry.dispose(); }
  R.bobber = lureMesh(kind);
  R.bobber.userData.kind = kind; R.bobber.castShadow = false; R.scene.add(R.bobber);
}
let hooked = null;   // the fish on the line: { id, cm, len, g, mat, yaw, swim() }
/** metres long in the game: a bit bigger than life, so you can see the small ones */
const lengthOf = cm => 0.24 + cm * 0.011;
/** where two hands go under it, one each side of the middle: [towards the head, towards the tail] */
function under(g, len) {
  const v = new THREE.Vector3(), d = Math.min(0.24, len * 0.24), low = [0, 0]; g.updateMatrixWorld(true); const back = g.matrixWorld.clone().invert();
  g.traverse(o => { const p = o.geometry && o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(back); [d, -d].forEach((z, j) => { if (Math.abs(v.z - z) < len * 0.05 && Math.abs(v.x) < len * 0.03) low[j] = Math.min(low[j], v.y); }); } });
  return [new THREE.Vector3(0, low[0], d), new THREE.Vector3(0, low[1], -d)];
}
/** this kind of fish (src/models/fish.js) as long as the one you hooked, or a boot */
function showFish(f) {
  const d = FISH[f.id]; if (hooked && (hooked.id !== f.id || hooked.cm !== f.cm)) { R.scene.remove(hooked.g); hooked = null; }
  if (!hooked) {
    const g = new THREE.Group(), m = d.cm && caughtFish(f.id), len = d.cm ? lengthOf(f.cm) : 0.42; let swim = () => { };
    if (m) { m.g.scale.setScalar(len); g.add(m.g); swim = m.swim; }
    else g.add(oldBoot());
    R.scene.add(g); hooked = { id: f.id, cm: f.cm, len, g, mat: m && m.mat, yaw: f.ang || 0, swim, at: under(g, len) };
  }
  if (hooked.mat) hooked.mat.color.setScalar(1);
  hooked.g.visible = true; moveFish(f, 0);
}
function moveFish(f, dt) {
  if (!hooked || !hooked.g.visible) return;
  const b = R.bobber.position, g = hooked.g, sea = waterLevel(b.x, b.z), mode = f.fight ? f.fight.mode : ''; let y = mode === 'dive' ? -0.7 : -0.22, pitch = mode === 'dive' ? -0.5 : 0;
  if (f.leap > 0) {
    f.leap -= dt; const k = 1 - Math.max(0, f.leap) / 0.9; y += Math.sin(k * Math.PI) * (0.8 + hooked.len * 0.5); pitch = (0.5 - k) * 1.8;
    if (f.leap <= 0) { sfx('splash'); puff(b.x, sea + 0.1, b.z, 0xffffff, 12, { size: 0.18, speed: 2.2, up: 2.6 }); }
  }
  R.bobber.visible = !(f.leap > 0); b.y = sea + Math.max(0, y + 0.1); g.position.set(b.x, sea + y, b.z); g.rotation.set(-pitch, hooked.yaw + (mode === 'shake' ? Math.sin(R.t * 22) * 0.4 : 0), f.leap > 0 ? Math.sin(R.t * 18) * 0.5 : 0, 'YXZ');
  hooked.swim(dt, mode === 'run' || mode === 'leap' ? 3 : mode === 'still' ? 0.5 : 1.5);
}
/** the natural rod's bend (a vector its shader reads: src/gfx/nature.js), if that is the rod in hand */
const bend = () => R.vm && R.vm.userData.bend;
const DEFAULT_TIP = new THREE.Vector3(0, 1.7, 0), LINE_N = 14, _tip = new THREE.Vector3(), _v = new THREE.Vector3();
/** where the line leaves the rod, in the world */
function rodTip(out) {
  if (R.mickTip) return out.copy(R.mickTip);   // (somebody else has the rod)
  const vm = R.vm; if (!vm || vm.userData.cls !== 'rod') return out.copy(R.camera.position);
  out.copy(vm.userData.tip || DEFAULT_TIP); if (bend()) out.add(bend());
  R.camera.updateMatrixWorld(); return vm.localToWorld(out);
}
/** the rod's bend and the line, after the rod has moved (src/boot.js) */
function drawFishing(dt) {
  const f = R.fish; if (!f) return;
  const t = f.phase === 'fight' ? f.fight.tension : 0, b = R.bobber && R.bobber.position;
  if (bend() && b) {   // the tip is drawn towards the float: the tighter the line, the more
    R.camera.updateMatrixWorld(); _v.copy(b); R.vm.worldToLocal(_v); _v.sub(R.vm.userData.tip).normalize();
    _v.multiplyScalar(f.phase === 'fight' ? 0.12 + t * 0.62 : f.phase === 'bite' ? 0.16 : f.phase === 'work' ? 0.04 + (f.twitch || 0) * 0.5 + (f.w.held > 0.24 ? 0.08 : 0) : f.phase === 'show' ? 0.1 : f.phase === 'power' ? 0 : 0.02); bend().lerp(_v, Math.min(1, dt * 12));
  }
  if (f.phase === 'power') return;
  if (!R.fishLine) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE_N * 3), 3));
    R.fishLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf2f6f4, transparent: true, opacity: 0.65 })); R.fishLine.frustumCulled = false; R.scene.add(R.fishLine);
  }
  rodTip(_tip);
  const pos = R.fishLine.geometry.attributes.position, sag = f.phase === 'fight' ? Math.max(0, 0.6 - t) * 1.1 : f.phase === 'fly' || f.phase === 'land' || f.phase === 'show' ? 0.1 : f.phase === 'work' && f.w.held > 0.24 ? 0.25 : 0.9, floor = Math.min(waterLevel(b.x, b.z) + 0.02, b.y);
  for (let i = 0; i < LINE_N; i++) { const k = i / (LINE_N - 1); pos.setXYZ(i, lerp(_tip.x, b.x, k), Math.max(floor, lerp(_tip.y, b.y + 0.1, k) - Math.sin(k * Math.PI) * sag), lerp(_tip.z, b.z, k)); }
  pos.needsUpdate = true; R.fishLine.visible = f.phase !== 'show';
}

export { strike, lureMesh, startFishing, tryCast, stopFishing, fishClick, fishKey, updateFishing, drawFishing };
