// Fishing: hold to cast, wait for the float to go under, then fight the fish to the bank
// (FISHING-PLAN.md; rewritten after the migration). The rules are in src/game/fishing.js and the
// fish in src/data/fish.js; this connects them to the water, the rod, the buttons and the sounds.
//
// R.fish is the cast under way, or null. Its phase:
//   'power' holding the button, the bar fills      'bite'  the float is under: click now!
//   'fly'   the float is in the air                'fight' hold to reel, let go to give line
//   'wait'  nothing yet                            'land'  the fish comes out of the water
//   'nibble' the float twitches; don't click
// The ice hole (src/story/landmarks.js) starts at 'wait': the line goes straight down.
import './bow.js';   // load order: runs after the previous part of the original script
import * as THREE from 'three';
import { dist2, lerp } from '../core/math.js';
import { box, cyl, sph, part } from '../core/geometry.js';
import { vcMesh } from '../gfx/core.js';
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { heightAt, LAKES } from '../world/terrain.js';
import { puff } from '../world/sky.js';
import { give, addXP } from './inventory.js';
import { _fwd } from './movement.js';
import { refreshViewModel } from './viewmodel.js';
import { badge, tipOnce } from '../story/quests.js';
import { hint } from '../ui/hud.js';
import { FISH } from '../data/fish.js';
import { levelOf } from '../data/difficulty.js';
import { castPower, castDistance, CAST_MIN, CAST_MAX, pickFish, fishLength, waitTime, nibbles, BITE_TIME, newFight, stepFight, recordCatch, caughtAll, caughtLegend } from '../game/fishing.js';
import { fishUI, showCatch, hideCatch } from '../ui/fishing.js';

const WET = -0.3;          // the ground must be this far under the water for the float
const held = () => !!(R.mouseDown || R.tAct);   // the left mouse button, or the touch action button

/* ---------- casting ---------- */
/** the point d metres in front of the player, the way they face */
const ahead = d => ({ x: G.p.x - Math.sin(G.p.yaw) * d, z: G.p.z - Math.cos(G.p.yaw) * d });
/** how far it is to the first water a throw can reach that way (0: none) */
function waterAhead() { for (let d = CAST_MIN; d <= CAST_MAX; d += 0.7) { const a = ahead(d); if (heightAt(a.x, a.z) < WET) return d; } return 0; }
/** is the player looking at water? (asked when there is something else in reach) */
function aimsAtWater() {
  const c = R.camera.position;
  for (let d = 3; d <= 17; d += 0.7) {
    const x = c.x + _fwd.x * d, y = c.y + _fwd.y * d + 0.3 - d * d * 0.012, z = c.z + _fwd.z * d, h = heightAt(x, z);
    if (y <= 0.05 && h < WET) return true;
    if (y < h) break;
  }
  return false;
}
const begin = f => Object.assign(f, { px: G.p.x, pz: G.p.z, hp: G.p.hp, down: held(), click: false });
/** the button went down with the rod in hand: start the power bar, if there is water to throw at */
function tryCast() {
  if (R.target && R.target.kind !== 'water' && !aimsAtWater()) return false;
  if (!waterAhead()) return false;
  hideCatch(); R.fish = begin({ phase: 'power', t: 0, hold: 0, power: 0 });
  return true;
}
function throwFloat(f) {
  const d = castDistance(f.power), a = ahead(d);
  makeBobber(); f.from = rodTip(new THREE.Vector3());
  Object.assign(f, { phase: 'fly', x: a.x, z: a.z, d, go: 0, fly: 0.35 + d * 0.035 });
  R.bobber.visible = true; R.bobber.position.copy(f.from);
  sfx('swish'); R.swing = R.swingDur = 0.4; R.swingHit = true;
}
/** the float is in the water at x, z. ice: in the ice hole, straight down */
function startFishing(x, z, ice) {
  makeBobber(); hideCatch();
  if (G.p.held !== 'rod') { G.p.held = 'rod'; refreshViewModel(); }
  if (!R.fish) R.fish = begin({});
  const f = R.fish, school = ice || !R.schoolAt ? 99 : R.schoolAt(x, z), scared = school < 1.1;
  R.bobber.visible = true; R.bobber.position.set(x, ice ? heightAt(x, z) + 0.1 : 0.05, z);
  Object.assign(f, { phase: 'wait', x, z, ice: !!ice, y0: R.bobber.position.y, click: false, twitch: 0, water: ice ? 'ice' : waterName(x, z) });
  f.t = waitTime({ near: school < 6, scared }, Math.random); f.nib = nibbles(Math.random);
  if (scared && R.scareSchool) R.scareSchool(x, z);
  sfx('splash'); puff(x, f.y0 + 0.1, z, 0xeaf6ff, 6, { size: 0.12, speed: 1.2, up: 1.6 });
  if (scared) hint('Splash! That scared the fish. Try landing <b>next to</b> them.', 3.5);
  else if (school < 6) hint('Good throw! There are fish right there.', 3);
  tipOnce('fishing', 'Small twitches are only <b>nibbles</b>: wait. When the float goes <b>right under</b>, click!');
}
function waterName(x, z) { const l = LAKES.find(q => dist2(x, z, q.x, q.z) < q.r + 12); return l ? l.id : 'sea'; }
function stopFishing() {
  R.fish = null; if (R.bobber) R.bobber.visible = false; if (R.fishLine) R.fishLine.visible = false;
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
  if (dist2(G.p.x, G.p.z, f.px, f.pz) > 3 || G.p.held !== 'rod') { if (f.phase === 'fight') hint('You walked off, and the fish got away.'); stopFishing(); return; }
  if (G.p.hp < f.hp - 1) { hint('Something hit you! You dropped the line.'); stopFishing(); return; }
  f.hp = G.p.hp;
  const down = held(); if (R.dragLook && down && !f.down) f.click = true; f.down = down;
  f.t -= dt;
  const b = R.bobber && R.bobber.position;
  if (f.phase === 'power') {
    f.hold += dt; f.power = castPower(f.hold);
    if (!down) throwFloat(f);
  } else if (f.phase === 'fly') {
    f.go = Math.min(1, f.go + dt / f.fly); const k = f.go, dry = heightAt(f.x, f.z);
    b.set(lerp(f.from.x, f.x, k), lerp(f.from.y, Math.max(0.05, dry + 0.05), k) + Math.sin(k * Math.PI) * (0.6 + f.d * 0.12), lerp(f.from.z, f.z, k));
    if (k >= 1) {
      if (dry >= WET) { sfx('thunk'); hint(waterAhead() > f.d ? 'It landed on the ground. Hold <b>longer</b> to throw further.' : 'It landed on the ground. Let go <b>sooner</b>.'); stopFishing(); return; }
      startFishing(f.x, f.z, false);
    }
  } else if (f.phase === 'wait' || f.phase === 'nibble') {
    f.twitch = Math.max(0, f.twitch - dt);
    b.y = f.y0 + Math.sin(R.t * 2.5) * 0.03 - (f.twitch > 0 ? Math.sin(f.twitch / 0.28 * Math.PI) * 0.07 : 0);
    if (f.click) { if (f.phase === 'nibble') { hint('Too soon! That was only a <b>nibble</b>. Wait until the float goes right under.', 3.5); sfx('deny'); } else hint('You reeled in.', 1.5); stopFishing(); return; }
    if (f.t <= 0) {
      f.phase = 'nibble';
      if (f.nib.length) { f.t = f.nib.shift(); f.twitch = 0.28; sfx('nibble'); puff(f.x, f.y0, f.z, 0xffffff, 2, { size: 0.07, speed: 0.5 }); }
      else {
        f.id = pickFish({ water: f.water, hour: G.hour, rain: G.weather === 'rain' || G.weather === 'storm' }, Math.random); f.cm = fishLength(f.id, Math.random);
        f.phase = 'bite'; f.t = BITE_TIME; sfx('bite'); puff(f.x, f.y0 + 0.1, f.z, 0xffffff, 7, { size: 0.12 });
      }
    }
  } else if (f.phase === 'bite') {
    b.y = f.y0 - 0.2 + Math.sin(R.t * 30) * 0.04;
    if (f.click) hook(f); else if (f.t <= 0) { hint('Too slow: the fish got away.'); stopFishing(); return; }
  } else if (f.phase === 'fight') fight(f, dt);
  else if (f.phase === 'land') landing(f, dt);
  if (!R.fish) return;
  f.click = false; fishUI(f);
}

/* ---------- the fight ---------- */
function hook(f) {
  Object.assign(f, { phase: 'fight', fight: newFight(), reach: Math.max(2.4, dist2(f.x, f.z, G.p.x, G.p.z)), ang: Math.atan2(f.x - G.p.x, f.z - G.p.z), side: 0, tick: 0, leap: 0 });
  sfx('splash'); puff(f.x, f.y0 + 0.15, f.z, 0xbfe6ff, 10, { size: 0.15, up: 2 });
  if (!f.ice) showFish(f);
  tipOnce('fishfight', '<b>Hold</b> to reel it in. When the fish <b>runs, let go</b>! Keep the line in the green.');
  if (FISH[f.id].legend) hint('🎣 Whoa! Something <b>HUGE</b> is on the line!', 3);
}
function fight(f, dt) {
  const was = f.fight.mode, reeling = f.pull = held(), k = stepFight(f.fight, f.id, reeling, levelOf(G), dt, Math.random), p = G.p, b = R.bobber.position;
  // the fish swims from side to side, wider and faster when it runs
  f.side += dt * (k.mode === 'run' ? 2.6 : k.mode === 'rest' ? 0.3 : 1);
  if (f.ice) b.set(f.x + Math.sin(f.side * 3) * 0.2, f.y0 - 0.1, f.z + Math.cos(f.side * 2) * 0.2);
  else {
    const r = lerp(2.2, f.reach, k.left), a = f.ang + Math.sin(f.side) * 0.22 * Math.min(1, 6 / r), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
    if (heightAt(x, z) < -0.15) { const s = Math.min(1, dt * 8); if (hooked && Math.hypot(x - b.x, z - b.z) > 0.02) hooked.yaw = Math.atan2(x - b.x, z - b.z); b.x += (x - b.x) * s; b.z += (z - b.z) * s; }
  }
  if (k.mode === 'run' && was !== 'run') { sfx('splash'); puff(b.x, f.y0 + 0.05, b.z, 0xffffff, 8, { size: 0.16, speed: 2, up: 2.4 }); }
  if (k.leap && !f.ice) f.leap = 0.8;
  if (Math.random() < dt * (k.mode === 'run' ? 14 : 4)) puff(b.x, f.y0 + 0.05, b.z, 0xffffff, 1, { size: 0.12, speed: 0.8 });
  moveFish(f, dt);
  f.tick -= dt * (reeling ? 9 : k.mode === 'run' ? 18 : 0);   // the reel clicks: faster when the fish takes line
  if (f.tick <= 0 && (reeling || k.mode === 'run')) { f.tick = 1; sfx('reel', reeling); }
  if (!k.end) return;
  if (k.end === 'land') {
    f.phase = 'land'; f.go = 0; f.leap = 0; f.from = b.clone(); showFish(f); sfx('splash'); puff(b.x, f.y0 + 0.2, b.z, 0xbfe6ff, 14, { size: 0.18, speed: 2, up: 3 }); return;
  }
  if (k.end === 'snap') { sfx('snap'); hint('💥 <b>The line snapped!</b> When the fish runs, let go.', 4); } else { sfx('deny'); hint('It got off the hook. <b>Keep the line tight</b>: hold to reel.', 4); }
  stopFishing();
}
/** up out of the water and into your hands */
function landing(f, dt) {
  f.go = Math.min(1, f.go + dt / 0.85);
  const k = f.go, c = R.camera.position, b = R.bobber.position, near = 1 + FISH[f.id].size * 0.45;
  b.set(lerp(f.from.x, c.x + _fwd.x * near, k), lerp(f.from.y, c.y + _fwd.y * near - 0.12 * near, k) + Math.sin(k * Math.PI) * 0.9, lerp(f.from.z, c.z + _fwd.z * near, k));
  if (hooked) { R.bobber.visible = false; hooked.g.position.copy(b); hooked.g.rotation.set(-0.35 + Math.sin(R.t * 20) * 0.22, G.p.yaw + Math.PI / 2, 0, 'YXZ'); hooked.swim(dt, 2); }   // side on, so you see what it is
  if (k < 1) return;
  const id = f.id, cm = f.cm, d = FISH[id], r = recordCatch(G.fish, id, cm); stopFishing();
  G.fish = r.book;   // only in a save once something has been caught, so older saves are unchanged
  if (d.raw) { give('rawfish', d.raw); G.stats.fish++; if (G.stats.fish >= 5) badge('angler'); }
  for (const it in d.junk || {}) give(it, d.junk[it]);
  addXP(d.xp); showCatch(id, cm, r); sfx(d.legend ? 'levelup' : r.first || r.record ? 'discover' : 'catch');
  if (caughtLegend(G.fish)) badge('legend');
  if (caughtAll(G.fish)) badge('allfish');
}

/* ---------- what you see ---------- */
function makeBobber() {
  if (R.bobber) return;
  R.bobber = vcMesh([part(sph(0.12, 10, 8), 0xe2334c, [0, 0.05, 0]), part(sph(0.1, 10, 8), 0xffffff, [0, -0.03, 0]), part(cyl(0.012, 0.012, 0.16, 5), 0x222222, [0, 0.2, 0])]);
  R.bobber.castShadow = false; R.scene.add(R.bobber);
}
let hooked = null;   // the fish on the line: { id, g, yaw, swim() }
/** the lake fish's model, coloured and sized for this kind (R.fishModel: src/creatures/sea.js), or a boot */
function showFish(f) {
  const d = FISH[f.id]; if (hooked && hooked.id !== f.id) { R.scene.remove(hooked.g); hooked = null; }
  if (!hooked) {
    const g = new THREE.Group(), m = d.cm && R.fishModel && R.fishModel(d.c); let swim = () => { };
    if (m) { m.g.scale.multiplyScalar(d.size * 1.25); g.add(m.g); const pose = { state: 'idle', st: 0, moving: 1, flash: 0, dead: false }; swim = (dt, fast) => m.anim(pose, dt * fast); }
    else if (!d.cm) g.add(vcMesh([part(box(0.16, 0.34, 0.17), d.c[0], [0, 0.12, -0.06]), part(box(0.16, 0.13, 0.34), d.c[0], [0, -0.08, 0.04]), part(box(0.18, 0.035, 0.38), d.c[1], [0, -0.16, 0.04]), part(box(0.175, 0.04, 0.19), 0x6b4a30, [0, 0.28, -0.06])]));
    R.scene.add(g); hooked = { id: f.id, g, yaw: f.ang || 0, swim };
  }
  hooked.g.visible = true; moveFish(f, 0);
}
function moveFish(f, dt) {
  if (f.ice || !hooked || !hooked.g.visible) return;
  const b = R.bobber.position, g = hooked.g; let y = -0.22, pitch = 0;
  if (f.leap > 0) {
    f.leap -= dt; const k = 1 - Math.max(0, f.leap) / 0.8; y += Math.sin(k * Math.PI) * 1.1; pitch = (0.5 - k) * 1.8;
    if (f.leap <= 0) { sfx('splash'); puff(b.x, 0.1, b.z, 0xffffff, 12, { size: 0.18, speed: 2.2, up: 2.6 }); }
  }
  R.bobber.visible = !(f.leap > 0); b.y = Math.max(0, y + 0.1); g.position.set(b.x, y, b.z); g.rotation.set(-pitch, hooked.yaw, 0, 'YXZ');
  hooked.swim(dt, f.fight && f.fight.mode === 'run' ? 3 : 1.5);
}
/** the natural rod's bend (a vector its shader reads: src/gfx/nature.js), if that is the rod in hand */
const bend = () => R.vm && R.vm.userData.bend;
const DEFAULT_TIP = new THREE.Vector3(0, 1.7, 0), LINE_N = 14, _tip = new THREE.Vector3(), _v = new THREE.Vector3();
/** where the line leaves the rod, in the world */
function rodTip(out) {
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
    _v.multiplyScalar(f.phase === 'fight' ? 0.12 + t * 0.62 : f.phase === 'bite' ? 0.16 : f.phase === 'power' ? 0 : 0.02); bend().lerp(_v, Math.min(1, dt * 12));
  }
  if (f.phase === 'power') return;
  if (!R.fishLine) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE_N * 3), 3));
    R.fishLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf2f6f4, transparent: true, opacity: 0.65 })); R.fishLine.frustumCulled = false; R.scene.add(R.fishLine);
  }
  rodTip(_tip);
  const pos = R.fishLine.geometry.attributes.position, sag = f.phase === 'fight' ? Math.max(0, 0.6 - t) * 1.1 : f.phase === 'fly' || f.phase === 'land' ? 0.15 : 0.9, floor = Math.min(f.ice ? f.y0 : 0.02, b.y);
  for (let i = 0; i < LINE_N; i++) { const k = i / (LINE_N - 1); pos.setXYZ(i, lerp(_tip.x, b.x, k), Math.max(floor, lerp(_tip.y, b.y + 0.1, k) - Math.sin(k * Math.PI) * sag), lerp(_tip.z, b.z, k)); }
  pos.needsUpdate = true; R.fishLine.visible = true;
}

export { startFishing, tryCast, stopFishing, fishClick, updateFishing, drawFishing };
