// The Wreck after the bottle (STORIES.md, section 6): the arrow in the rock, the bent spoon, the biscuit, the Wren herself, the
// bell, and the pudding. The words are in src/data/story-words-mid.js. The Wren is always there, story or not.
import * as THREE from 'three';
import { angDiff, clamp } from '../core/math.js';
import { G, R } from '../state.js';
import { AT } from '../data/stories.js';
import { CREW, CARDS } from '../data/story-words.js';
import { finish, mark, tried, hintDue } from '../game/story.js';
import { shopOpen } from '../game/money.js';
import { wreckModel, bell } from '../models/wreck.js';
import { northRock, rustyTin, statue, bellPost, liftBag } from '../models/story-more.js';
import { caughtFish, paintFish } from '../models/fish.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { earn } from '../player/purse.js';
import { showChoice, showMessage } from '../ui/panels.js';
import { hint, toast, esc } from '../ui/hud.js';
import { tipOnce } from '../ui/tips.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { SCOUT, moveScout } from './scout.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';
import { puff } from './sky.js';
import { addCollider } from './collision.js';
import { MORE, scene, jot, on, did, far } from './story.js';
import { TRIPS, OUTINGS, trip, hold, letGo, tooLate, flash, tripNow } from './tale.js';

const s = () => G.story, W = { m: null, on: {}, lady: null, bag: [], cap: null, cook: null, post: null, tin: null, swing: 0, up: {}, box: [], raysaid: 0 };
const A = AT.wreck, OUTGOING = { console: 1, reefer: 1 }, canGo = () => Object.keys(OUTGOING).some(k => G.own[k]), photos = () => Object.keys(s().photos).length;
/* what Mags wants pictures of. at: the part of the model; near: how close you have to be */
const SHOTS = { stove: { n: 'the stove', near: 4 }, bell: { n: 'the bell', near: 4 }, wheel: { n: 'the wheel', near: 4.4 } };
const wrecking = () => on('wreck', 'w4') || on('wreck', 'w5') && did('permit');

/* ---------- on the headland ---------- */
const poolLow = () => seaLevel() < -0.15;
function markAct() { if (mark(s(), 'north', G.day)) scene('northmark', () => { jot('north'); addXP(15); saveGame(); }); else hint('An old arrow, cut in the rock. It points <b>north</b>, to a rockpool.', 4); }
const tinThere = () => on('wreck', 'w2') && did('north'); R.tinPool = tinThere;   // (the ordinary rockpool waits its turn: src/world/wild.js)
function tinAct() {
  if (!poolLow()) { tried(s(), 'w2', G.day); hint('There is something shiny down there! But the water is too deep.<br>Come back at <b>low tide</b>.', 6); return; }
  finish(s(), 'wreck', 'w2', G.day); mark(s(), 'north', G.day); sfx('discover'); scene('spoontin', () => { mark(s(), 'tin', G.day); jot('tin'); addXP(40); saveGame(); });
}

/* ---------- the museum ---------- */
function talk(id, go) {
  const q = s(), day = G.day;
  if (id !== 'museum') return false;
  if (did('tin') && mark(q, 'spoon', day)) return go('spoon');
  if (on('wreck', 'w3') && did('spoon') && day > q.is.spoon) { biscuit(); return true; }
  if (on('wreck', 'w5') && !did('permit')) { mark(q, 'permit', day); return go('permit', () => { jot('permit'); saveGame(); }); }
  if (on('wreck', 'w6')) { pudding(); return true; }
  if (on('wreck', 'w2') && hintDue(q, 'w2', day)) return go({ say: ['MAGS: The recipe says "Wait until the tide has gone OUT!" So go to the rockpool at LOW TIDE!'] });
  if (on('wreck', 'w2') && did('pearls') && !did('whichhead') && day > q.is.pearls) { mark(q, 'whichhead', day); return go({ say: ['MAGS: I worked out the first clue! "Take one headland!" It means the big rocky hill at the south end of the beach!', 'MAGS: The next clue is "Add a pinch of NORTH!" So look for something that points north! Go and see!'] }); }
  return false;
}
/** Scout has the biscuit. He runs for the door, and off down the street */
function biscuit() {
  const m = { x: -228.6, z: 256.5 }; SCOUT.sit = { x: m.x, z: m.z }; moveScout(m);
  scene('biscuit', () => { SCOUT.sit = null; sfx('bark'); scene('mapmade', () => { finish(s(), 'wreck', 'w3', G.day); mark(s(), 'map', G.day); jot('map'); addXP(50); saveGame(); }); });
}
function pudding() {
  hold(); scene('pudding', () => { sfx('mine'); toast('⚪ A pearl!', 'ok', 5000); scene('names', () => showMessage('📜 In the cook\'s own writing', '<div class="paper"><div class="pbody"><p>' + CREW.map(esc).join('<br>') + '</p></div></div>', () => scene('every', () => showChoice('✏️ What should the museum\'s card say?', CARDS.map((c, i) => [c, '', () => card(i)]), true)), 'All twelve')); });
}
function card(i) {
  letGo(); finish(s(), 'wreck', 'w6', G.day); mark(s(), 'pudding', G.day); s().is.card = i + 1; sfx('quest'); scene('carddone', () => { earn(600); toast('🏅 The finder\'s reward: <b>$600</b>', 'ok', 6000); jot('pudding'); addXP(200); saveGame(); });
}

/* ---------- down there ---------- */
function snap(k) {
  if (k === 'wheel' && W.lady && W.lady.k < 1) { tipOnce('landlady', SCENES_LADY); return; }
  s().photos[k] = G.day; flash(); hint('📷 Got it! ' + photos() + ' of 3', 2.5); addXP(10);
}
const SCENES_LADY = 'A fish as big as a couch lives in here. <b>Wait</b>, and she will move over.';
function lift(k) { const q = s(); if (!mark(q, 'up_' + k, G.day)) return; sfx('bubbles'); W.up[k] = 0.01; scene(k === 'bell' ? 'bellup' : 'tinup'); }
/** all three pictures, or both things up: said when you are back at the top */
function surfaced() {
  const q = s(); if (R.dive || busyHere()) return; if (on('wreck', 'w4') && photos() >= 3) { finish(q, 'wreck', 'w4', G.day); sfx('radio'); scene('shots', () => { mark(q, 'wren', G.day); jot('wren'); addXP(120); saveGame(); }); return; }
  if (on('wreck', 'w5') && did('up_bell') && did('up_tin')) { finish(q, 'wreck', 'w5', G.day); sfx('radio'); scene('bothup', () => { mark(q, 'bothup', G.day); addXP(80); saveGame(); }); return; }
}
const busyHere = () => !!(R.panel || R.cinematic || R.sleeping || R.lesson || R.fish);
TRIPS.wreck = { at: { x: AT.wreckboat.x, z: AT.wreckboat.z, yaw: 2.2 }, you: { x: AT.wreckboat.x + 5, z: AT.wreckboat.z - 5, yaw: -0.7, pitch: -0.5 }, who: 'ranger', hours: 2, back: 2, lend: ['mask', 'suit'] };

/* ---------- building it (src/world/story.js) ---------- */
function build(sceneNow) {
  const put = (o, x, z, yaw = 0, dy = 0) => { o.position.set(x, heightAt(x, z) + dy, z); o.rotation.y = yaw; sceneNow.add(o); return o; };
  W.rock = put(northRock(), AT.north.x, AT.north.z, 0, -0.12); W.tin = put(rustyTin(), AT.spoon.x + 0.3, AT.spoon.z + 0.2, 0.4, 0.02); W.tin.visible = false;
  POIS.push({ id: 'northmark', x: AT.north.x, y: W.rock.position.y + 0.55, z: AT.north.z, reach: 3.8, tall: 0.2, on: () => !R.noStory && did('bottle') && seaLevel() < W.rock.position.y + 0.5, label: 'Look at the mark in the rock', act: markAct });
  POIS.push({ id: 'spoontin', x: AT.spoon.x, y: heightAt(AT.spoon.x, AT.spoon.z) + 0.1, z: AT.spoon.z, reach: 3.8, tall: 0.6, on: tinThere, label: () => poolLow() ? 'Reach into the rockpool' : 'Look into the rockpool', act: tinAct });
  // the Wren
  const m = W.m = wreckModel(); m.position.set(A.x, heightAt(A.x, A.z), A.z); m.rotation.y = A.yaw; m.traverse(o => { if (o.isMesh) o.castShadow = false; }); sceneNow.add(m); m.updateMatrixWorld(true); m.visible = false;
  const u = m.userData, w = v => m.localToWorld(v.clone()), stove = new THREE.Vector3(), bellAt = new THREE.Vector3(); u.stove.getWorldPosition(stove); u.bell.getWorldPosition(bellAt); W.on = { stove: stove.clone().add(new THREE.Vector3(0, 0.5, 0)), bell: bellAt.clone().add(new THREE.Vector3(0, -0.15, 0)), wheel: w(u.wheelhouse) };
  for (const k in SHOTS) POIS.push({ id: 'shot_' + k, x: W.on[k].x, y: W.on[k].y, z: W.on[k].z, reach: SHOTS[k].near, tall: 0.1, on: () => R.dive && on('wreck', 'w4') && !s().photos[k], label: () => k === 'wheel' && W.lady && W.lady.k < 1 ? 'Wait. Somebody lives here' : '📷 Take a photo of ' + SHOTS[k].n, act: () => snap(k) });
  for (const [k, p, l] of [['bell', 'bell', 'Tie the lifting bag to the bell'], ['tin', 'stove', 'Look inside the stove']]) POIS.push({ id: 'lift_' + k, x: W.on[p].x, y: W.on[p].y, z: W.on[p].z, reach: 4, tall: 0.1, on: () => R.dive && on('wreck', 'w5') && did('permit') && !did('up_' + k), label: l, act: () => lift(k) });
  POIS.push({ id: 'bell', x: AT.bell.x, y: heightAt(AT.bell.x, AT.bell.z) + 1.7, z: AT.bell.z, reach: 3.6, tall: 0.5, on: () => did('pudding') && !R.noStory, label: 'Ring the Wren\'s bell', act: ring });
  POIS.push({ id: 'captain', x: AT.captain.x - 0.6, y: heightAt(AT.captain.x, AT.captain.z) + 0.9, z: AT.captain.z, reach: 3.6, tall: 1, label: 'Read the statue', act: () => hint(did('pudding') ? 'CAPTAIN PLUNKETT. He saved everybody on the Wren.<br>Mags has crossed it out, and written: <b>NO, FINCH DID!</b>' : 'CAPTAIN PLUNKETT. He saved everybody when his ship, the Wren, sank.<br>There is bird poo on his hat. Thank you, Mayor.', 6) });
  W.capBox = addCollider({ x: AT.captain.x, z: AT.captain.z, r: 0.85 }); W.cookBox = addCollider({ x: AT.cook.x, z: AT.cook.z, r: 0.85 }); W.cookBox.off = true; W.bellBox = addCollider({ x: AT.bell.x, z: AT.bell.z, hw: 0.6, hd: 0.2 }); W.bellBox.off = true;
}
/** once the people have loaded: the statues are made from two of them */
function arrives() { const put = (o, p) => { let y = 9; for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) y = Math.min(y, heightAt(p.x + a, p.z + b)); o.position.set(p.x, y, p.z); o.rotation.y = -Math.PI / 2; R.scene.add(o); return o; }; W.cap = put(statue(false), AT.captain); W.cook = put(statue(true), AT.cook); W.cook.visible = false; }
function ring() { const night = R.bellRung && R.bellRung(); if (night === true) return; W.swing = 1; sfx('till'); setTimeout(() => sfx('till'), 500); if (!night) hint('DONG! Everybody looks up, and waves at you.', 3); }

/* ---------- every frame ---------- */
const _p = new THREE.Vector3();
function step(dt) {
  const m = W.m; if (!m) return; const d = far(A.x, A.z), q = s(); m.visible = d < 95; if (W.cap) W.cap.visible = far(AT.captain.x, AT.captain.z) < 130; const done = did('pudding') && !R.noStory; if (W.cook) { W.cook.visible = done && W.cap.visible; W.cookBox.off = !done; }
  W.tin.visible = !R.noStory && on('wreck', 'w2') && did('north') && far(AT.spoon.x, AT.spoon.z) < 40;
  if (done && !W.post) { W.post = bellPost(bell()); W.post.position.set(AT.bell.x, heightAt(AT.bell.x, AT.bell.z), AT.bell.z); R.scene.add(W.post); } if (W.post) { W.post.visible = done; W.bellBox.off = !done; W.swing = Math.max(0, W.swing - dt * 0.35); W.post.userData.bell.rotation.x = Math.sin(R.t * 7) * W.swing * 0.6; }
  if (!m.visible) { if (W.lady) W.lady.m.g.visible = false; return; }
  if (R.dive && d < 14) { _p.copy(R.camera.position); m.worldToLocal(_p); if (m.userData.push(_p, 0.42)) { m.localToWorld(_p); const p = G.p, y = _p.y - R.camera.position.y; p.x = _p.x; p.z = _p.z; p.y += y; R.camera.position.copy(_p); } }   // (you can't swim through the planks)
  if (did('up_bell')) m.userData.bell.visible = false;
  // the Landlady, in the wheelhouse. She moves over if you wait
  if (!W.lady) { if (d < 60 && paintFish('cod', 6)) { const c = caughtFish('cod', { own: true, style: 'body' }); if (c) { c.g.scale.setScalar(2.5); c.g.rotation.order = 'YXZ'; c.g.castShadow = false; R.scene.add(c.g); W.lady = { m: c, k: 0, yaw: 0 }; } } }
  const L = W.lady; if (L) { const h = W.on.wheel, near = Math.hypot(R.camera.position.x - h.x, R.camera.position.y - h.y, R.camera.position.z - h.z), slow = !R.dive || Math.hypot(R.camera.position.x - (L.cx || 0), R.camera.position.z - (L.cz || 0)) < dt * 1.3; L.cx = R.camera.position.x; L.cz = R.camera.position.z;
    if (R.dive && near < 5 && slow) { L.k = Math.min(1, L.k + dt / 5); tipOnce('landlady', SCENES_LADY); } else if (near > 14) L.k = Math.max(0, L.k - dt / 6);
    const k = L.k * L.k * (3 - 2 * L.k), side = A.yaw + Math.PI / 2, x = h.x + Math.sin(side) * k * 2.6, z = h.z + Math.cos(side) * k * 2.6, at = Math.atan2(R.camera.position.x - x, R.camera.position.z - z), eye = angDiff(at, L.yaw) < 0 ? -1.25 : 1.25, want = near < 9 ? at + eye : A.yaw, v = clamp(angDiff(L.yaw, want) * 0.8, -0.5, 0.5); L.v = (L.v || 0) + (v - (L.v || 0)) * Math.min(1, dt * 1.5); L.yaw += L.v * dt; /* side-on, one eye on you; and she breathes */ L.m.g.scale.set(2.5 * (1 + 0.035 * Math.sin(R.t * 1.7)), 2.5 * (1 + 0.012 * Math.sin(R.t * 1.7)), 2.5); L.m.g.visible = d < 60; L.m.g.position.set(x, h.y - 0.25 + k * 0.5 + Math.sin(R.t * 0.8) * 0.05, z); L.m.g.rotation.set(0, L.yaw, 0); L.m.swim(dt, 0.35 + (L.k > 0 && L.k < 1 ? 0.5 : 0)); }
  // what is on its way up, under a yellow bag
  for (const k in W.up) { const t = W.up[k] += dt, from = W.on[k === 'bell' ? 'bell' : 'stove']; if (!W.bag[k]) { const g = new THREE.Group(); g.add(liftBag()); if (k === 'bell') { const b = bell(); b.position.y = 0; g.add(b); } else { const o = rustyTin(); o.position.y = -0.12; g.add(o); } R.scene.add(g); W.bag[k] = g; } const y = Math.min(seaLevel() - 1.4, from.y + Math.max(0, t - 1) * 0.55); W.bag[k].position.set(from.x, y, from.z); W.bag[k].rotation.y = t * 0.3; if (Math.random() < dt * 8) puff(from.x, y + 1.9, from.z, 0xe0f6ff, 2, { size: 0.08, speed: 0.3, up: 1.4, g: -1.5, life: 1.2 }); if (t > 60 || did('bothup')) { W.bag[k].visible = false; delete W.up[k]; } }
}
/** once a second, in a boat too */
let wait = 0;
function look(dt) {
  if ((wait -= dt) > 0) return; wait = 1; const q = s(); if (R.noStory) return; const d = far(A.x, A.z);
  if (on('wreck', 'w4') && d < 26 && !busyHere() && !R.dive && mark(q, 'sawline', G.day)) { sfx('radio'); scene('line'); return; } if (d < 60) surfaced();
}
function slow() { if (!tripNow() && on('wreck', 'w2') && did('mags') && far(AT.north.x, AT.north.z) < 24 && seaLevel() < 0.3) tipOnce('northrock', 'Somebody cut a mark in that rock. Go and look at it!'); if (on('wreck', 'w5') && !did('permit') && shopOpen(G.day, G.hour).open && far(-228, 256) < 60) tipOnce('permit', 'Mags is waving at you from the museum. She has some big news!'); }
const marks = () => [did('north') && !did('tin') && ['🧭', AT.spoon.x, AT.spoon.z], (did('map') || did('wren')) && ['❌', A.x, A.z]];
OUTINGS.push({ ok: () => wrecking() && !canGo() && !tooLate(6, 14), label: '⚓ To the Wren', sub: 'It takes two hours', go: () => trip('wreck', () => hint('The Wren is right under you. Press <b>C</b> to dive.', 6)) });
MORE.push({ talk, build, arrives, step: (dt, live) => { step(live ? dt : 0); if (live) look(dt); }, slow, marks });

export { W as WRECK_NOW, wrecking, photos as wreckPhotos };
