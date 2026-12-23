// The River Legend after the first meeting (STORIES.md, section 4): the follow, the pool, the night, the letter and the big
// tide. The words are in src/data/story-words.js. It joins src/world/story.js through MORE, as every later story does.
import * as THREE from 'three';
import { cyl, sph, part } from '../core/geometry.js';
import { angDiff } from '../core/math.js';
import { vcMesh } from '../gfx/core.js';
import { G, R } from '../state.js';
import { AT, BIG } from '../data/stories.js';
import { finish, tried, hintDue, mark } from '../game/story.js';
import { recordCatch } from '../game/fishing.js';
import { tideAt } from '../game/tide.js';
import { shopOpen, dayName } from '../game/money.js';
import { PLACES } from '../data/town.js';
import { LURES } from '../data/lures.js';
import { caughtFish } from '../models/fish.js';
import { TOWNSFOLK as T } from './town.js';
import { heightAt } from './terrain.js';
import { depthAt, seaLevel, waterLevel } from './sea.js';
import { puff } from './sky.js';
import { advanceTime } from './days.js';
import { MORE, scene, jot, on, did, far, busy, STORY_NOW as N } from './story.js';
import { POIS } from '../player/targeting.js';
import { give, addXP } from '../player/inventory.js';
import { stopFishing } from '../player/fishing.js';
import { showChoice, showMessage } from '../ui/panels.js';
import { hint, toast, banner, uiFade } from '../ui/hud.js';
import { lesson, tipOnce } from '../ui/tips.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';

const s = () => G.story, L = { t: 0, shadow: null, lamp: null, gone: 0, boof: 20, mick: null, bye: null };
const near = (p, x, z) => Math.hypot(x - p.x, z - p.z) < p.r, best = id => G.fish && G.fish[id] ? G.fish[id].best : 0, landed = id => G.fish && G.fish[id] ? G.fish[id].n : 0;
const swimsDeep = l => !!(LURES[l] && LURES[l].deep) || l === 'mullet', night = () => G.hour >= 19 && G.hour < 23.5, dusk = () => G.hour >= BIG.from && G.hour < BIG.to;
/** has Mick seen you land a really good one? */
const goodOne = () => Object.entries(BIG.good).some(([id, cm]) => best(id) >= cm);
/** coming up, or full */
const rising = () => tideAt(G.day, G.hour + 0.4) > tideAt(G.day, G.hour) || tideAt(G.day, G.hour) > 0.75;
const askedTonight = () => s().is.nightask !== undefined;

/* ---------- something big is under your lure (src/player/fishing.js asks while the line is out) ---------- */
/** a plan for the fight: { id, secs: how long she gives you, why: how it ends }, or false */
function big(x, z, dt, f) {
  const P = AT, wait = n => (L.t += dt) > n;
  if (on('legend', 'l2') && near(P.logwater, x, z) && landed('barra') >= 2 && f.phase === 'work') { if (!f.follow && wait(1.2)) { f.follow = 1; f.chase = null; hint('👀 Something <b>BIG</b> is following it!', 3); sfx('nibble'); } return false; }
  if (on('legend', 'l3') && near(P.pool, x, z)) { if (!swimsDeep(f.lure)) { tried(s(), 'l3', G.day); if (wait(3) && !f.boiled) { f.boiled = 1; boil(x, z); hint('Something huge rolled over, <b>deep down</b>. It never came up.', 4); } return false; } return wait(1.6) && { id: 'l3', secs: 13, why: 'cover' }; }
  if (on('legend', 'l4') && night() && askedTonight() && did('lantern') && near(P.logwater, x, z)) { f.t = Math.max(f.t, 0.3); /* no other fish takes the bait first */ return wait(2.5) && { id: 'l4', secs: 24, why: 'mick' }; }
  if (on('legend', 'l5') && did('jean') && s().is.jeantry !== G.day && near(P.mouth, x, z)) {
    if (dusk() && rising() && swimsDeep(f.lure)) return did('jeanready') && wait(2.5) && { id: 'l5', real: 1, before: go => strike(go) };
    tried(s(), 'l5', G.day);
  }
  L.t = 0; return false;
}
const boil = (x, z) => { const y = waterLevel(x, z) + 0.05; sfx('splash'); for (const c of [0xffffff, 0xcfe6ee]) puff(x, y, z, c, 16, { size: 0.3, speed: 2.4, up: 1.6 }); };
/** the lure is back at the bank, and she has come all the way with it */
function followed(f) {
  const b = R.bobber.position; L.shadow.bye = { x: b.x, z: b.z, t: 0 }; stopFishing(); N.cine = { wait: true, t: 0 }; R.cinematic = true; N.look = { x: b.x, y: seaLevel() - 0.2, z: b.z };
  setTimeout(() => { sfx('bubbles'); puff(b.x, seaLevel() + 0.08, b.z, 0xe8f6f8, 5, { size: 0.3, speed: 0.4, up: 0.7 }); }, 2300);
  setTimeout(() => { N.cine = null; N.look = null; R.cinematic = false; finish(s(), 'legend', 'l2', G.day); mark(s(), 'follow', G.day); addXP(30); scene('follow', () => { jot('follow'); saveGame(); }); }, 4300);
}
/** dusk, a big tide, and there she is. Nothing moves until you have read it and chosen */
function strike(go) { scene('bigstrike', () => showChoice('Who fights her?', [['🎣 I will', 'Mick gets the net', () => { s().is.jeanby = 1; go({}); }], ['🤝 Take it, Mick', 'You tell him when to pull', () => { s().is.jeanby = 2; mickTakes(); lesson('mickfight', '🤝', 'You and Mick', '<b>Hold</b> the button: "PULL!"', '<b>Let go</b>: "LET HER RUN!"'); go({ mick: 1 }); }]], true)); }
/** he stands next to you with the rod; you tell him when */
function mickTakes() {
  const p = G.p; let at = null; for (const a of [1.2, -1.2, 1.9, -1.9, 3]) { const x = p.x - Math.sin(p.yaw + a) * 1.5, z = p.z - Math.cos(p.yaw + a) * 1.5; if (depthAt(x, z) < 0.3) { at = { x, z }; break; } } if (!at || R.aboard) at = { x: p.x - Math.cos(p.yaw) * 1.3, z: p.z + Math.sin(p.yaw) * 1.3 };
  L.mick = { ...at, y: Math.max(heightAt(at.x, at.z), seaLevel() - 0.4), yaw: p.yaw + Math.PI }; if (!L.rod) { L.rod = vcMesh([part(cyl(0.008, 0.02, 2.5, 6), 0x3a2d22, [0, 1.25, 0]), part(cyl(0.05, 0.05, 0.05, 10), 0x8a8f94, [0, 0.32, 0.05], [Math.PI / 2, 0, 0])]); R.scene.add(L.rod); }
}
/** how it went. what: 'big' (she is gone) or 'bigland' */
function fish(what, f) {
  const q = s(); if (what !== 'big' && what !== 'bigland' || !f.plan) return false; const id = f.plan.id; if (id === 'log') return false; /* (the first meeting is in story.js) */ L.t = 0;
  if (id === 'l3') { finish(q, 'legend', 'l3', G.day); mark(q, 'pool', G.day); addXP(40); setTimeout(() => scene('pool', () => { jot('pool'); saveGame(); }), 900); }
  else if (id === 'l4') { finish(q, 'legend', 'l4', G.day); mark(q, 'grab', G.day); N.cine = { wait: true, t: 0 }; R.cinematic = true; const m = L.mick; if (m) N.look = { x: m.x, y: m.y + 1.4, z: m.z }; setTimeout(() => { R.cinematic = false; N.cine = null; N.look = null; scene('grab', () => { uiFade(true, 900, () => { mickHome(); uiFade(false, 900); jot('grab'); saveGame(); }); }); }, 1500); }
  else if (id === 'l5' && what === 'big') { q.is.jeantry = G.day; setTimeout(() => scene('jeanoff', saveGame), 900); }
  else if (id === 'l5') won(f);
  return true;
}
/** one photo in the water, and off she goes */
function won(f) {
  const q = s(), b = R.bobber.position, p = G.p, d = Math.max(0.1, Math.hypot(b.x - p.x, b.z - p.z)), x = b.x, z = b.z; G.fish = recordCatch(G.fish, 'barra', BIG.cm).book; G.stats.fish++; G.stats.released = (G.stats.released || 0) + 1; finish(q, 'legend', 'l5', G.day); mark(q, 'jeanwon', G.day); addXP(250);
  shadow(true); L.shadow.bye = { x, z, t: 0, stay: 1, yaw: Math.atan2(x - p.x, z - p.z) + 1.4 }; L.shadow.net = d; N.cine = { wait: true, t: 0 }; R.cinematic = true; N.look = { x, y: seaLevel() - 0.05, z }; sfx('quest'); banner('BIG JEAN', '134 cm');
  setTimeout(() => scene(q.is.jeanby === 2 ? 'jeanmick' : 'jeanyou', () => { document.body.classList.add('flash'); sfx('click'); setTimeout(() => document.body.classList.remove('flash'), 420); setTimeout(() => scene('jeango', () => { if (L.shadow && L.shadow.bye) { L.shadow.bye.stay = 0; L.shadow.bye.t = 2.6; } sfx('splash'); setTimeout(() => { R.cinematic = false; N.cine = null; N.look = null; scene('jeanrod', () => { give('mickrod', 1); G.p.held = 'hands'; jot('jeanwon'); toast('🎣 <b>Mick\'s own rod.</b> It throws further.', 'ok', 6000); saveGame(); }); }, 3400); }), 700); }), 2600);
}

/* ---------- Mick, the shop and the letter ---------- */
const shopWords = ['I\'m still sorry about your fish. I don\'t want to talk about it. You can look at my old photos, if you like.', 'I\'m a bit sad today. The prawns are nice and fresh, though. And my old photos are on the wall.'];
/** true: a scene is playing. go(scene, then) plays one; shop(words) opens the shop */
function talk(id, go, shop) {
  const q = s(), day = G.day, since = (k, n = 1) => did(k) && day >= q.is[k] + n;
  if (id === 'coop' && did('grab') && !did('clue') && day > q.is.grab && G.esky.some(e => e.id === 'barra')) return mark(q, 'clue', day), go('jotess', shop);
  if (id !== 'bait') return false;
  if (day >= 86 && on('legend', 'l5') && T.folk.bait.away && dusk()) { if (mark(q, 'jeanready', day)) return go('mouth', () => jot('mouth')); return go({ say: [!rising() ? 'MICK: Big Jean isn\'t here yet. Wait until the tide starts coming in.' : 'MICK: Big Jean stays deep down. Use a lure that dives, or a live mullet.'] }); }
  if (T.folk.bait.away && night() && on('legend', 'l4')) { if (mark(q, 'lantern', day)) return go('lantern', () => { G.p.food = Math.min(100, G.p.food + 40); toast('🥪 You eat three of Mick\'s sandwiches. There are fourteen left.', 'ok', 5000); }); return go({ say: ['MICK: Throw your lure out by the log. Any lure will do.', 'MICK: And have another sandwich. PLEASE. I made far too many.'] }); }
  if (did('jeanwon') && mark(q, 'jeanafter', day)) return go('jeanafter', shop);
  if (did('grab') && !did('shehad')) {
    if (shut()) return go('tin', shop); if (did('clue')) { mark(q, 'shehad', day); return go('shehad', () => { jot('shehad'); shop('Thanks for listening. Now, do you need some prawns?'); }); }
    shop(shopWords[day % 2]); return true;
  }
  if (since('shehad') && mark(q, 'jean', day)) return go('jean', () => { jot('jean'); saveGame(); });
  if (since('jean') && !did('letter')) { mark(q, 'letter', day); return go('letter', () => { jot('letter'); shop(); }); }
  if (on('legend', 'l5') && did('jean') && mark(q, 'last', day)) return go('lastpage', () => { jot('lastpage'); shop(); });
  if (on('legend', 'l5') && hintDue(q, 'l5', day)) return go({ say: ['MICK: Meet me at the river mouth when the sun goes down. Bring a lure that dives, or a live mullet.', 'MICK: I\'ll be there every evening. I\'ll be the one with the net on his head.'] }, shop);
  if (did('follow') && mark(q, 'book', day)) return go('book', () => { jot('book'); shop(); });
  if (on('legend', 'l4') && did('pool') && goodOne() && !askedTonight()) { mark(q, 'nightask', day); return go('nightask', () => { jot('nightask'); shop(); }); }
  if (did('pool') && mark(q, 'poolmick', day)) return go('poolmick', shop);
  if (on('legend', 'l3') && !G.own.kayak && !G.own.tinny && G.hour < 16 && did('book') && q.is.punt !== day) {
    showChoice('MICK: You don\'t have a boat? I can row you up the river to the deep pool.', [['🚣 Yes please, Mick', 'It takes an hour', () => { q.is.punt = day; go('punt', () => row(AT.poolbank)); }], ['Not today', '', () => shop()]]); return true;
  }
  if (on('legend', 'l3') && hintDue(q, 'l3', day)) return go({ say: ['MICK: Big Jim stays on the bottom of the deep pool. So your lure has to go down deep, too.', 'MICK: Buy a deep diver from me. Or catch a live mullet, and use that.'] }, shop);
  return false;
}
/** he shuts the shop for three days. You can still buy things: there is a tin for the money */
const shut = () => did('grab') && !did('clue') && G.day < s().is.grab + 3;
function row(to) { R.cinematic = true; uiFade(true, 800, () => { advanceTime(1, true); const p = G.p; p.x = to.x; p.z = to.z; p.y = R.ground = heightAt(to.x, to.z); p.vy = 0; p.yaw = to.yaw || 0; R.cinematic = false; uiFade(false, 800); }); }
function mickHome() { L.home = G.day; }

/** where somebody is, if not at work: { x, y, z, yaw } */
function where(id) {
  if (id === 'bait') {
    if (shut()) return { x: -211, y: -60, z: 226, yaw: 0, hide: 1 };
    if (on('legend', 'l4') && askedTonight() && night() && L.home !== G.day && far(AT.logbank.x, AT.logbank.z) < 110) return L.mick = { ...AT.logbank, y: heightAt(AT.logbank.x, AT.logbank.z) };
    if (did('jean') && on('legend', 'l5') && dusk() && s().is.jeantry !== G.day && far(AT.mouthbank.x, AT.mouthbank.z) < 110) return L.mick = { ...AT.mouthbank, y: heightAt(AT.mouthbank.x, AT.mouthbank.z) };
    if (R.fish && R.fish.plan && L.mick) return L.mick; if (N.cine && did('jeanwon') && L.mick) return L.mick;
  }
  if (id === 'ranger' && did('shehad') && !did('jean') && G.day > s().is.shehad && shopOpen(G.day, G.hour).open && far(AT.jean.x, AT.jean.z) < 60) return { ...AT.jean, y: heightAt(AT.jean.x, AT.jean.z) };
  return null;
}

/* ---------- things to look at ---------- */
function photos() {
  const q = s(); let t = '<b>Mick\'s wall.</b><br>These are the rods that Big Jim broke. There is a date under each one.<br>There are a lot of rods.';
  if (did('grab')) { t = 'An old photo of Mick, from thirty years ago. He looks very sad.<br><br><b>A child\'s hand is holding the rod.</b> But you can\'t see who it is. Maybe Mick will tell you.'; if (mark(q, 'clue', G.day)) jot('hand'); }
  if (did('jeanwon')) t = 'A <b>new</b> photo. You, Mick, and 134 cm of fish.<br>Mick is wet. There is a net on his head.<br><br>It is the first one where somebody is smiling.';
  showMessage('🖼️ The wall of broken rods', t, null, 'OK');
}
function build(sceneNow) {
  const w = PLACES.bait; POIS.push({ id: 'photos', x: w.x - w.d / 2 - 0.1, y: w.y + 1.5, z: w.z + 2.6, reach: 3.2, tall: 0.6, on: () => !R.noStory && did('jim'), label: () => shut() ? 'Read the sign' : 'Look at the photos', act: () => shut() ? showMessage('🪧 GONE FISHING', 'Under it, somebody wrote: <b>not really</b>.<br><br>There is a tin on the counter. The note says: <b>Take what you need. Put the money in the tin.</b>', () => photos(), 'Look at the photos') : photos() });
  const t = AT.tlure, m = new THREE.Group(); m.add(vcMesh([part(sph(0.05, 10, 8), 0xf0b429, [0, 0, 0], null, [0.8, 1, 2.6]), part(sph(0.022, 8, 6), 0xffffff, [0.035, 0.02, 0.08]), part(sph(0.022, 8, 6), 0xffffff, [-0.035, 0.02, 0.08]), part(sph(0.01, 6, 5), 0x111111, [0.052, 0.02, 0.088]), part(sph(0.01, 6, 5), 0x111111, [-0.052, 0.02, 0.088]), part(cyl(0.05, 0.08, 1.7, 7), 0x5b4b39, [0.1, -0.5, -0.1], [0.5, 0, 0.3])]));
  m.position.set(t.x, heightAt(t.x, t.z) + 0.75, t.z); m.visible = false; sceneNow.add(m); L.lure = m;
  POIS.push({ id: 'tlure', x: t.x, y: m.position.y, z: t.z, reach: 3.6, tall: 0.3, on: () => !R.noStory && did('pool') && !did('tlure'), label: 'Something is caught on this branch', act: () => { mark(s(), 'tlure', G.day); mark(s(), 'clue', G.day); give('tlure', 1, true); sfx('discover'); scene('tlure', () => { jot('tlure'); saveGame(); }); } });
  L.lamp = vcMesh([part(cyl(0.09, 0.1, 0.03, 10), 0x2d3338, [0, 0.02, 0]), part(cyl(0.07, 0.07, 0.2, 10), 0xffd27a, [0, 0.14, 0]), part(cyl(0.1, 0.05, 0.05, 10), 0x2d3338, [0, 0.27, 0])]); L.lamp.visible = false; sceneNow.add(L.lamp); L.glow = { x: 0, y: -50, z: 0 };   // (it gives light as the town's lamps do: src/build/update.js)
}
/** her, just under the water */
function shadow(show) {
  if (!L.shadow) { const m = caughtFish('barra'); if (!m) return null; m.g.scale.setScalar(1.75); m.g.visible = false; R.scene.add(m.g); L.shadow = m; } L.shadow.g.visible = show; return L.shadow;
}
function step(dt, live) {
  const f = R.fish, m = L.shadow, q = s();
  if (f && f.follow && f.phase === 'work' && R.bobber) { const n = shadow(true), b = R.bobber.position, a = Math.atan2(G.p.x - b.x, G.p.z - b.z), g = n.g; g.position.set(b.x - Math.sin(a) * 1.5, Math.max(heightAt(b.x, b.z) + 0.25, seaLevel() - 0.34), b.z - Math.cos(a) * 1.5); g.rotation.set(0, a, 0); n.swim(dt, 0.7); if (Math.random() < dt * 5) puff(g.position.x, seaLevel() + 0.03, g.position.z, 0xd8f0fa, 1, { size: 0.2, speed: 0.4 }); }
  else if (m && m.bye) {   // she looks at you, and goes
    const w = m.bye, g = m.g; w.t = w.stay ? Math.min(2.5, w.t + dt) : w.t + dt;   /* (she waits while you read) */ g.visible = true; m.swim(dt, w.t < 2.6 ? 0.35 : 1.5); const y = seaLevel() - (w.stay ? 0.12 : 0.3), out = Math.max(0, w.t - 2.6); if (w.yaw === undefined) { w.yaw = Math.atan2(G.p.x - w.x, G.p.z - w.z); w.x -= Math.sin(w.yaw) * 1.1; w.z -= Math.cos(w.yaw) * 1.1; }
    if (!w.stay && w.t > 2.6) { const to = Math.atan2(w.x - G.p.x, w.z - G.p.z); w.yaw += angDiff(w.yaw, to) * Math.min(1, dt * 3); w.x += Math.sin(w.yaw) * dt * out * 1.6; w.z += Math.cos(w.yaw) * dt * out * 1.6; }
    g.position.set(w.x, y - out * 0.3, w.z); g.rotation.set(0, w.yaw, 0); if (out > 3.2) { m.bye = null; g.visible = false; }
  } else if (m) m.g.visible = false;
  const mk = T.folk.bait, lamp = L.lamp; lamp.visible = !!(mk && mk.away && !shut() && G.hour > 17.5 && mk.g.visible); if (lamp.visible) { const at = L.mick || mk.g.position; lamp.position.set(at.x + 0.7, heightAt(at.x + 0.7, at.z) + 0.02, at.z); }
  const lit = R.lamps && L.glow; if (lit) { const i = R.lamps.indexOf(L.glow); if (lamp.visible) { L.glow.x = lamp.position.x; L.glow.y = lamp.position.y + 0.9; L.glow.z = lamp.position.z; if (i < 0) R.lamps.push(L.glow); } else if (i >= 0) R.lamps.splice(i, 1); }
  if (L.lure) L.lure.visible = !R.noStory && did('pool') && !did('tlure') && far(AT.tlure.x, AT.tlure.z) < 60;
  // "Take it, Mick": the rod is in his hands, and you stand beside him
  const his = !!(f && f.mickFights); R.handsOff = his || !!R.ride; if (L.rod) L.rod.visible = his; R.mickTip = null;
  if (his) { const a = L.mick, w = a.yaw, t = f.fight.tension, r = L.rod; r.position.set(a.x + Math.sin(w) * 0.32, a.y + 0.95, a.z + Math.cos(w) * 0.32); r.rotation.set(0.45 + t * 0.35, w, 0, 'YXZ'); r.updateMatrixWorld(); R.mickTip = r.localToWorld((L.tip = L.tip || new THREE.Vector3()).set(0, 2.5, 0)); }
  if (!live) return;
  if (!R.noStory && did('log') && (L.boof -= dt) < 0) { L.boof = 45 + Math.random() * 70; const P = [AT.logwater, AT.pool, AT.mouth].find(p => far(p.x, p.z) < 45); if (P && !busy() && (G.hour < 8 || G.hour > 16)) { const a = Math.random() * 6.28, x = P.x + Math.cos(a) * 5, z = P.z + Math.sin(a) * 5; if (depthAt(x, z) > 1) { boil(x, z); tipOnce('boof', '<b>BOOF!</b> That was a very big fish!'); } } }
}
/** once a second */
function slow() {
  const q = s(); if (on('legend', 'l4') && askedTonight() && !did('lantern') && G.hour > 17.5 && G.hour < 19 && q.is.nightsaid !== G.day && q.is.nightask !== G.day - 9) { q.is.nightsaid = G.day; if (G.day <= q.is.nightask + 2) toast('🥪 <b>MICK</b> will be at the big log when it gets dark. He is bringing sandwiches.', 'tip', 9000); }
  if (did('letter') && !did('posted') && dayName(G.day) === 'Thursday' && G.hour > 9 && G.day > q.is.letter) { mark(q, 'posted', G.day); toast('✉️ Mick\'s letter to Tess went on the barge today.', 'tip', 8000); }
  if (on('legend', 'l5') && did('jean') && dusk() && far(AT.mouth.x, AT.mouth.z) < 50) tipOnce('mouth', '<b>Mick</b> is waiting for you on the bank. Go and talk to him.');
}
const marks = () => [did('book') && !did('pool') && ['📓', AT.pool.x, AT.pool.z], did('last') && !did('jeanwon') && ['📓', AT.mouth.x, AT.mouth.z]];
R.followed = followed;
MORE.push({ talk, fish, big, where, build, step, slow, marks });
/** crocs keep well away from Mick, his lantern and his singing */
R.crocsOff = () => !!(T.folk.bait && T.folk.bait.away && L.mick && far(L.mick.x, L.mick.z) < 28);

export { L as LEGEND_NOW, goodOne, shut as mickShut, photos };
