// The stories in the running game: who stands where, what you find, and what happens then. The rules are in
// src/game/story.js, the days and places in src/data/stories.js, the words in src/data/story-words.js.
//
// Nothing here is ever in the way: no story closes a shop, a place or a fish (tests/unit/story.test.js and the 20-day
// robot in tests/browser/twenty.test.js play without them). Other modules ask through R: R.storyTalk (talking to
// somebody), R.onFish, R.bigFish, R.saleWords, R.storyDay, R.storyMarks, R.scoutLabel and R.scoutAct.
// R.noStory turns it all off (the browser tests that are about something else).
import * as THREE from 'three';
import { angDiff, clamp } from '../core/math.js';
import { G, R } from '../state.js';
import { STORIES, AT, TANGLES, LINE_PAY, COMPS, WEEK_LAST } from '../data/stories.js';
import { SCENES, MICK_SEES, GONE, KAI_SAYS, KAI_MORE, GOALS, TURTLES, TORCH, fill } from '../data/story-words.js';
import { open, finish, newDay, tried, hintDue, has, mark, note, mickSees, counts, cupScore, cupPlace, cupTie, rivalHas, tanglesOn, yours } from '../game/story.js';
import { tideTable } from '../game/tide.js';
import { shopOpen, dayName } from '../game/money.js';
import { mayKeep } from '../game/limits.js';
import { levelOf } from '../data/difficulty.js';
import { PLACES } from '../data/town.js';
import { bigLog, oldHull, lostNet, barge, cupTable, lineBin, tangle, turtle, sandwich } from '../models/story-things.js';
import { tinnyModel, kayakModel } from '../models/boat.js';
import { animal } from '../models/animals.js';
import { person } from '../models/people.js';
import { TOWNSFOLK as T, placeFolk, placeOpen } from './town.js';
import { MOORING } from './jetty.js';
import { heightAt } from './terrain.js';
import { seaLevel } from './sea.js';
import { spotAt } from './spots.js';
import { addCollider } from './collision.js';
import { puff, nightAmount } from './sky.js';
import { NAMES } from '../data/names.js';
import { flyTo, snatch, mayorPost, MAYOR } from './mayor.js';
import { SCOUT, scoutHome, camp } from './scout.js';
import { DECKS } from '../player/movement.js';
import { POIS } from '../player/targeting.js';
import { give, addXP } from '../player/inventory.js';
import { refreshViewModel } from '../player/viewmodel.js';
import { earn } from '../player/purse.js';
import { trySleep } from '../build/sleep.js';
import { showDialog, showChoice, showAsk, showMessage } from '../ui/panels.js';
import { hint, toast, banner, hourStr, uiFade } from '../ui/hud.js';
import { tipOnce, lesson } from '../ui/tips.js';
import { showGoal, recipeHTML } from '../ui/story.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';

/** the later stories, each in its own file: { talk(id, go, shop), fish(what, f), big(x, z, dt, f), where(id), build(scene),
 *  step(dt, live), slow(), marks(), day(), arrives(), goal(), hull(), hullLabel(), kai(): these answer 'it was about me';
 *  join(k, go), joined(k), weigh(k, go), weighed(k, card): the comps }. All are optional */
const MORE = [];
const P = { log: null, hull: null, net: null, barge: null, cup: null, bin: null, turtle: null, tangles: [], shark: null, kai: null, vet: null, boat: null, box: null, sand: null };   // what there is to see
const N = { cine: null, look: null, t: 0, kick: 0, torch: null, sharkGo: null, boatGo: null, bigT: 0, slow: 0 };   // what is going on now (never saved)
const s = () => G.story, on = (id, ch) => !R.noStory && open(G.story, id, ch, G.day), did = k => has(G.story, k), far = (x, z) => Math.hypot(G.p.x - x, G.p.z - z);
const busy = () => !!(R.panel || R.cinematic || R.sleeping || R.lesson || R.fish || R.build || R.aboard || N.cine);
const lowToday = () => { const t = tideTable(G.day).filter(q => !q.high && q.hour > 6 && q.hour < 19.5)[0]; return t ? hourStr(t.hour) : 'night time'; };
const words = () => ({ name: s().name, turtle: s().turtle || 'the turtle', low: lowToday(), boat: s().boat.name || 'the boat', storm: NAMES.cyclone, town: s().town || NAMES.towns[0], left: R.leftNow ? R.leftNow() : 0, ...compWords('creekcup'), ...N.words });

/* ---------- talking ---------- */
/** play a scene from story-words.js, then go on with then() */
function scene(id, then) {
  const w = typeof id === 'string' ? SCENES[id] : id, q = Array.isArray(w) ? { say: w } : w, v = words(), put = a => a.map(l => fill(l, v)), last = () => q.end ? showDialog(put(q.end), then) : then && then();
  showDialog(put(q.say), () => { if (!q.ask) { last(); return; } showChoice('What do you say?', q.ask.map(([a, reply]) => [fill(a, v), '', () => showDialog(put(reply), last)]), true); });
}
/** write it in the journal */
function jot(k) { if (!note(s(), k, G.day)) return; R.jTab = 'notes'; toast('📝 New in your journal. Press <b>J</b>.', 'ok', 5000); sfx('page'); }

/* ---------- somebody has something to say before the usual (src/world/town.js) ---------- */
const dinnerFish = () => { const i = G.esky.map((q, i) => [q, i]).filter(([q]) => !mayKeep(q.id, q.cm, []).why).sort((a, b) => a[0].cm - b[0].cm)[0]; return i ? i[1] : G.inv.rawfish ? 'raw' : null; };
/** true: a scene is playing (a shop opens by itself afterwards) */
R.storyTalk = id => {
  if (R.noStory) return false; const q = s(), shop = said => R.openShop(id, said), go = (scn, then) => { scene(scn, then); return true; };
  for (const m of MORE) if (m.first && m.first(id, go, shop)) return true;   // (the night of the cyclone, and the last evening, come before anything else)
  if (id === 'ranger') {
    if (q.week && !did('rod')) { meetRay(); return true; }
    if (q.week && G.day === 1 && !did('dinner') && dinnerFish() !== null) { dinner(); return true; }
    if (did('turtle') && !did('line') && q.cleared >= 6) { lineDone(); return true; }
    if (did('scout') && mark(q, 'scoutray', G.day)) return go('scoutray');
    if (q.week && G.day === 4 && mark(q, 'forecast', G.day)) return go('forecast');
    if (on('ranger', 'net') && q.is.netwait !== G.day && !T.folk.ranger.away) { q.is.netwait = G.day; mark(q, 'netheard', G.day); jot('netheard'); return go('netwait'); }
  }
  for (const m of MORE) if (m.talk && m.talk(id, go, shop)) return true;
  if (id === 'bait') {
    if (did('log') && mark(q, 'jim', G.day)) { mark(q, 'mick', G.day); go('jim', () => { G.box.lures.minnow = (G.box.lures.minnow || 0) + 1; toast('🐟 +1 minnow, with chew marks', 'ok'); jot('jim'); shop(); }); return true; }
    if (G.day >= 5 && !did('log') && mark(q, 'mick', G.day)) return go('mick', () => { jot('dontlog'); shop(); });
    if (on('legend', 'log') && hintDue(q, 'log', G.day)) return go('jimbait', shop);
    const see = mickSees(q, G.fish); if (see) { mark(q, 'mick_' + see, G.day); if (see === 'dry') delete q.is.mick_dry, q.dry = 0; return go({ say: MICK_SEES[see] }, shop); }
  }
  if (id === 'coop' && q.week && G.day === 1 && mark(q, 'beat', G.day)) return go('beat', shop);
  if (id === 'shed' && did('hull') && mark(q, 'nev', G.day)) return go('nev', shop);
  if (id === 'museum') {
    if (did('bottle') && mark(q, 'mags', G.day)) return go('mags', () => { jot('mags'); addXP(20); });
    if (did('mags') && G.day > q.is.mags && mark(q, 'pearls', G.day)) return go('pearls');
  }
  const gone = GONE[id]; if (gone && G.day >= gone[0] && mark(q, 'gone_' + id, G.day)) { shop(gone[1]); return true; }
  return false;
};
R.saleWords = () => { if (R.noStory || !mark(s(), 'sold', G.day)) return null; return SCENES.market; };

/* ---------- day 1: off the boat ---------- */
const JB = () => { const d = DECKS[0]; return { x: d.x1 - 1.1, z: d.z0 + 3.4 }; };   // where you stand
/** a new game with the introduction (src/boot.js) */
function arrive() { const j = JB(), q = s(); q.week = 1; delete G.inv.rod; G.p.x = j.x; G.p.z = j.z; G.p.yaw = -Math.PI / 2; G.p.held = 'hands'; N.cine = { step: 0, t: 0 }; }
const lookAt = (x, y, z) => { N.look = { x, y, z }; };
function cineStep(dt) {
  const c = N.cine, j = JB(); c.t += dt; if (c.wait) return; R.cinematic = true;
  if (c.step === 0) {   // Jo's boat, alongside
    if (!P.boat) { P.boat = tinnyModel(); P.boat.scale.setScalar(1.35); P.boat.userData.power(20); P.boat.rotation.y = 0; R.scene.add(P.boat); } P.boat.visible = true; boatAt(MOORING.x + 0.5, MOORING.z + 0.4);
    if (!P.sand) { P.sand = sandwich(); P.sand.scale.setScalar(0.55); R.scene.add(P.sand); } P.sand.visible = true; lookAt(MOORING.x + 0.5, seaLevel() + 1.7, MOORING.z + 0.5); if (c.t > 2) { c.step = 1; c.wait = true; scene('boat', () => { c.wait = false; c.t = 0; c.step = 2; }); }
  } else if (c.step === 2) {   // here he comes
    const e = R.camera.position, f = new THREE.Vector3(); R.camera.getWorldDirection(f); lookAt(j.x + 3, e.y - 0.15, j.z - 0.6);
    if (!c.go) { c.go = 1; flyTo(() => ({ x: j.x + 0.95, y: e.y - 0.75, z: j.z - 0.12 }), 2.1, () => { P.sand.visible = false; snatch(true); sfx('deny'); s().buns++; mark(s(), 'mayor', G.day); flyTo(mayorPost(), 2.2, () => { snatch(false); c.wait = true; scene('thief', () => { const r = T.folk.ranger.g; if (r) lookAt(r.position.x, r.position.y + 1.4, r.position.z); scene('bye', () => { c.wait = false; c.step = 4; c.t = 0; }); }); }); c.step = 3; }); }
  } else if (c.step === 3) { const m = MAYOR.g.position; lookAt(m.x, m.y + 0.3, m.z); }
  else if (c.step === 4 && c.t > 0.6) { N.cine = null; N.look = null; R.cinematic = false; N.boatGo = 0; jot('mayor'); G.p.pitch = 0; lesson('walk', '🚶', 'Getting around', '<b>W A S D</b> to walk.', 'Move the <b>mouse</b> to look.', 'Press <b>E</b> to talk and pick things up.'); saveGame(); }
}
/** Jo's boat, with Jo standing in it */
function boatAt(x, z, yaw = 0) { const y = seaLevel() + 0.05 + Math.sin(R.t * 1.4) * 0.03; P.boat.position.set(x, y, z); P.boat.rotation.set(Math.sin(R.t * 1.1) * 0.02, yaw, Math.sin(R.t * 0.9) * 0.03); placeFolk('coop', { x: x + Math.sin(yaw) * 0.7, y: y + 0.05, z: z + Math.cos(yaw) * 0.7, yaw: N.boatGo === null ? -Math.PI / 2 : yaw + Math.PI }); }
function boatLeaves(dt) {
  const t = N.boatGo += dt, v = Math.min(1, t / 3), a = clamp((t - 3.2) / 2.2, 0, 1), d = P.boat.userData.way = (P.boat.userData.way || 0) + v * 6.5 * dt, yaw = -a * 1.35, k = Math.max(0, d - 14), x = MOORING.x + 0.5 + k * 0.96, z = MOORING.z + 0.4 - Math.min(d, 14) - k * 0.2;
  if (t < 0.1) sfx('thunk'); boatAt(x, z, yaw); if (P.boat.userData.prop) P.boat.userData.prop.rotation.z += dt * 30; if (Math.random() < dt * 9) puff(x - Math.sin(yaw) * -2.4, seaLevel() + 0.05, z + Math.cos(yaw) * 2.6, 0xffffff, 2, { size: 0.24, speed: 0.8, up: 0.5 });
  if (d > 105 || far(-226, 227) < 9) { N.boatGo = null; P.boat.visible = false; placeFolk('coop', null); }
}
/** Ray, at the shore end, with the rod */
function meetRay() {
  mark(s(), 'rod', G.day); scene('ray', () => { getRod(); scene('stew', () => { placeFolk('ranger', null); SCOUT.sit = null; lesson('rod', '🎣', 'Your first fish', 'Press <b>5</b> for your rod.', 'Look at the water. <b>Hold</b> the button, then let go.', 'Keep a fish for dinner.'); }); });
}
function getRod() { mark(s(), 'rod', G.day); if (!G.inv.rod) give('rod', 1); G.p.held = 'rod'; refreshViewModel(); jot('rod'); sfx('discover'); }
function dinner() {
  const i = dinnerFish(); mark(s(), 'dinner', G.day); if (i === 'raw') { G.inv.rawfish--; if (!G.inv.rawfish) delete G.inv.rawfish; } else G.esky.splice(i, 1);
  G.p.food = Math.min(100, G.p.food + 45); G.p.water = Math.min(100, G.p.water + 25); addXP(15); sfx('sizzle'); scene('dinner', () => scene('couch'));   // (as much as two cooked fish, and a drink)
}
const couchOK = () => !R.noStory && s().week && did('rod') && G.day <= WEEK_LAST;
const HAT = () => { const p = PLACES.ranger; return { x: p.x + p.d / 2, z: p.z - 0.6 }; };   // the station's door

/** the first week's one line at the top, and where the star on the compass points */
function goal() {
  const q = s(), hasFish = dinnerFish() !== null, at = id => { const f = T.folk[id] && T.folk[id].g; return f ? f.position : PLACES[id]; }; if (!q.week || N.cine) return null;
  if (!did('rod')) return ['ray', at('ranger')];
  if (G.day === 1) return !did('dinner') ? hasFish ? ['give', at('ranger')] : ['fish', null] : ['couch', G.hour > 18 ? HAT() : null];
  if (G.day === 2) return did('sold') || !shopOpen(2, G.hour).open ? null : G.esky.length ? ['sell', PLACES.coop] : ['catch', null];
  if (G.day === 3) return on('ranger', 'net') && G.hour < 19 ? ['net', AT.net] : null;
  if (G.day === 4) return G.hour < 18 ? ['rain', null] : null;
  if (G.day === 5) return !did('mick') && !did('log') ? shopOpen(5, G.hour).open ? ['mick', PLACES.bait] : null : did('mick') && !did('log') ? ['log', AT.log] : null;
  if (G.day === 6) return camp() ? null : ['camp', null];
  if (G.day === 7) return did('barge') || !bargeIn() ? null : ['barge', { x: AT.barge.x + 5, z: AT.barge.z }];
  return null;
}
function endWeek() { s().week = 0; lesson('week', '🌴', 'That was your first week', 'Now it is up to you.', 'Fish. Build. Explore.', 'People are always happy to talk.'); }

/* ---------- the Ranger: the lost net ---------- */
const NETY = () => heightAt(AT.net.x, AT.net.z), netLow = () => seaLevel() < AT.net.low;
function netAct() {
  const q = s(); if (!netLow()) { tried(q, 'net', G.day); hint('The net is under the water, and an animal is stuck in it!<br>Come back at <b>low tide</b> to help.', 5); return; }
  if (!did('netmet')) { mark(q, 'netmet', G.day); mark(q, 'netheard', G.day); scene('net'); return; }
  if (kicking()) { sfx('hurt'); R.shake = 0.25; hint('Snap! <b>Wait until she is still.</b>', 3); return; }
  q.cuts++; sfx('chop'); P.net.userData.cuts.forEach((m, i) => { m.visible = i >= q.cuts; }); N.kick = 1.1; addXP(3); if (q.cuts < 5) return;
  finish(q, 'ranger', 'net', G.day); N.sharkGo = 0; sfx('splash'); G.ranger.trust = Math.min(20, G.ranger.trust + 2);
  N.cine = { wait: true, t: 0 }; R.cinematic = true; setTimeout(() => { R.cinematic = false; N.cine = null; scene('free', () => scene('netend', () => { jot('net'); addXP(40); give('net', 4); give('rope', 2); toast('🕸️ You keep the good bits of the net.', 'ok', 5000); saveGame(); })); }, 3200);
}
/** she kicks for a second and a half, then lies still for three */
const kicking = () => { const t = R.t % 4.6; return t < 1.6 || N.kick > 0; };
function netStep(dt) {
  const q = s(), here = !R.noStory && (on('ranger', 'net') || N.sharkGo !== null), d = far(AT.net.x, AT.net.z); P.net.visible = here && d < 120 || !!R.showNet; N.kick = Math.max(0, N.kick - dt);
  if (!P.shark && P.net.visible) { P.shark = animal('shark'); if (P.shark) R.scene.add(P.shark.g); } if (!P.shark) return; const g = P.shark.g; g.visible = P.net.visible; if (!g.visible) return;
  if (N.sharkGo === null) { const k = kicking(); g.position.set(AT.net.x, NETY() + 0.03, AT.net.z); g.rotation.set(0, 0.5 + (k ? Math.sin(R.t * 17) * 0.3 : Math.sin(R.t * 1.5) * 0.03), k ? Math.sin(R.t * 13) * 0.35 : 0.12); P.shark.still(k ? 'Thrash' : 'Rest'); P.shark.step(dt, 0); if (k && d < 25 && Math.random() < dt * 9) puff(AT.net.x, NETY() + 0.3, AT.net.z, 0xd8e8ea, 2, { size: 0.12, speed: 1.4, up: 2 }); }
  else {   // off she goes, with the hat
    const t = N.sharkGo += dt, k = Math.min(1, t / 6), z = AT.net.z - k * k * 26, x = AT.net.x + k * 4; g.position.set(x, Math.max(Math.min(seaLevel() - 0.12, heightAt(x, z) + 0.6), heightAt(x, z) + 0.02), z); g.rotation.set(0, Math.PI + Math.sin(t * 9) * 0.22 * (1 - k * 0.5) - 0.15, 0); P.shark.step(dt, 2.3);
    if (!P.hat) { P.hat = hatModel(); P.shark.g.add(P.hat); } if (Math.random() < dt * 12) puff(x, seaLevel() + 0.05, z, 0xffffff, 2, { size: 0.16, speed: 1, up: 1.2 }); if (t > 9) { N.sharkGo = null; g.visible = false; P.net.visible = false; }
  }
}
function hatModel() { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.012, 16), new THREE.MeshLambertMaterial({ color: 0x80613a })), c = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.092, 0.10, 14), m.material); c.position.y = 0.05; g.add(m, c); g.position.set(0, 0.16, 0.62); g.rotation.set(0.5, 0, 0.25); return g; }

/* ---------- the Ranger: the turtle ---------- */
const dusk = () => G.hour >= 18.3 && G.hour < 23.5;
function turtleAct() {
  const q = s(); if (!did('turtlesick')) { mark(q, 'turtlesick', G.day); scene('turtle', () => jot('turtlesick')); return; }
  if (!dusk()) { hint('The turtle is resting. The vet is coming when it gets dark.', 4); return; }
  if (N.torch) return; scene('vet', () => { N.torch = { t: 0, said: 0 }; vetsTorch(true); hint('Keep looking at her <b>flipper</b>. Hold it there.', 6); });
}
/** a white light that shines a few metres ahead, instead of the burning kind in your hand */
function vetsTorch(on) { const l = R.torchLight; l.position.set(0.3, 0.1, on ? -2.9 : -0.5); refreshViewModel(); if (on) { l.userData.on = true; l.color.setHex(0xfff4dc); } }
const flipperAt = new THREE.Vector3(), aim = new THREE.Vector3();
function torchStep(dt) {
  const t = N.torch, u = P.turtle.userData; if (!R.torchLight.userData.on) vetsTorch(true);   // (you changed what you hold)
  if (far(AT.turtle.x, AT.turtle.z) > 9 || R.aboard) { N.torch = null; vetsTorch(false); return; }
  u.flipper.localToWorld(flipperAt.set(0.18, 0, -0.05)); aim.copy(flipperAt).sub(R.camera.position).normalize(); R.camera.getWorldDirection(N.dir || (N.dir = new THREE.Vector3())); const good = aim.dot(N.dir) > 0.985; if (good) t.t += dt;
  t.dark = good ? 0 : (t.dark || 0) + dt; if (t.dark > 4) { t.dark = 0; hint('A bit more light on her <b>flipper</b>, please.', 3); } if (t.said < TORCH.length && t.t > 2.5 + t.said * 2.5) hint(TORCH[t.said++].replace('VET: ', ''), 3);
  if (t.t < 8) return; N.torch = null; vetsTorch(false); u.line.visible = false; sfx('quest');
  scene('cut', () => showChoice('🐢 What is her name?', [...TURTLES.map(n => [n, '', () => nameHer(n)]), ['✏️ Something else', '', () => showAsk('🐢 What is her name?', TURTLES[0], nameHer)]], true));
}
function nameHer(n) {
  const q = s(); q.turtle = n; mark(q, 'turtle', G.day); finish(q, 'ranger', 'turtle', G.day); G.ranger.trust = Math.min(20, G.ranger.trust + 3); addXP(60);
  scene('named', () => { R.cinematic = true; uiFade(true, 700, () => { putPeople(); R.cinematic = false; uiFade(false, 700); jot('turtle'); toast('🧵 There is more old line round the jetty. You could pick it up.', 'tip', 8000); saveGame(); }); });
}
function lineAct(i) {
  const q = s(), first = !did('line'), mine = first && i < yours(G.stats.linesLost); q.tangles[i] = G.day; q.line++; sfx('pickup'); addXP(3);
  if (first) { q.cleared++; if (mine) hint('Oh no. This bit of line is <b>yours</b>. It has your knot in it.', 5); else hint('Old line. ' + (6 - q.cleared ? 6 - q.cleared + ' to go.' : 'That was the last one.'), 3); if (q.cleared >= 6) setTimeout(() => { if (!busy() && !did('line')) lineDone(); }, mine ? 5200 : 2600); }
  else hint('🧵 Old line. The bin is by the jetty.', 3);
}
function lineDone() { mark(s(), 'line', G.day); scene('lineall', () => { jot('line'); saveGame(); }); }
function binAct() { const q = s(); if (!q.line) { hint('Old line goes in here. You have none just now.', 3.5); return; } const n = q.line * LINE_PAY; G.stats.line = (G.stats.line || 0) + q.line; q.line = 0; earn(n); toast('🧵 Jo pays <b>$' + n + '</b> for the old line.', 'ok', 4000); }

/* ---------- the River Legend ---------- */
const byLog = (x, z) => Math.abs(x - AT.log.x) < 9 && Math.abs(z - (AT.log.z - 4)) < 13;
/** asked while a lure is in the water: is it time? */
R.bigFish = (x, z, dt, f) => {
  if (R.noStory) return false; for (const m of MORE) { const w = m.big && m.big(x, z, dt, f); if (w) return w; }
  if (f.lure === 'bait' || !on('legend', 'log') || !byLog(x, z)) { N.bigT = 0; return false; } return (N.bigT += dt) > 1.4 && { id: 'log', secs: 4, why: 'snap', quick: 1 };
};
R.onFish = (what, f) => {
  if (R.noStory) return; const q = s();
  if (what === 'cast') { q.today[0]++; if (f.lure === 'bait' && on('legend', 'log') && byLog(f.x, f.z)) tried(q, 'log', G.day); }
  if (what === 'caught') q.today[1]++;
  for (const m of MORE) if (m.fish && m.fish(what, f)) return;
  if (what === 'big') { N.bigT = 0; finish(q, 'legend', 'log', G.day); mark(q, 'log', G.day); addXP(30); setTimeout(() => scene('strike', () => { jot('log'); saveGame(); }), 900); }
  if (what === 'kept' || what === 'free' || what === 'speared') cupCounts(f, what === 'free');
};

/* ---------- the Wreck: the bottle ---------- */
const digging = () => on('wreck', 'bottle') && G.hour > 6 && G.hour < 19.5;
R.scoutLabel = () => SCOUT.dig ? 'See what Scout has dug up' : null;
R.scoutAct = () => {
  if (!SCOUT.dig || busy()) return false; const q = s(); finish(q, 'wreck', 'bottle', G.day); mark(q, 'bottle', G.day); SCOUT.dig = false; if (G.box.lures.bait > 3) G.box.lures.bait--;
  scene('bottle', () => R.showRecipe(() => { jot('bottle'); addXP(25); saveGame(); })); sfx('discover'); return true;
};
R.showRecipe = then => showMessage('', recipeHTML(), then, 'Fold it up');
R.puffDirt = (x, y, z) => puff(x, y, z, 0x8a6f4a, 3, { size: 0.12, speed: 1.2, up: 1.8 });

/* ---------- the Old Boat ---------- */
function hullAct() {
  for (const m of MORE) if (m.hull && m.hull()) return;
  const q = s(); if (on('boat', 'hull')) { finish(q, 'boat', 'hull', G.day); mark(q, 'hull', G.day); scene('hull', () => { jot('hull'); addXP(25); saveGame(); }); return; }
  if (did('hull') && mark(q, 'holes', G.day)) { scene('holes', () => jot('holes')); return; }
  hint(did('hull') ? 'The crab waves its claws at you. It is still the captain.' : 'An old boat. It is full of mud.', 3.5);
}

/* ---------- the Comps, and Kai (what is special about each one: src/world/comps.js) ---------- */
/** the comp that is on today, or in the next two days: its chapter, or null */
const compSoon = () => R.noStory ? null : Object.keys(COMPS).find(k => G.day >= COMPS[k].day - 2 && G.day <= COMPS[k].day) || null;
const compDay = () => { const k = compSoon(); return k && COMPS[k].day === G.day ? k : null; }, cupDay = () => !!compDay(), cupOut = () => !!compSoon() && G.hour < 19;
/** your card for that comp: { fish, in, place, points } */
const card = k => k === 'creekcup' ? s().cup : s().comps[k], newCard = k => { const c = { fish: [], in: 0, place: 0, points: 0 }; if (k === 'creekcup') s().cup = c; else s().comps[k] = c; return c; };
/** your points so far: your fish, and on the day in pairs your partner's */
const cupPoints = k => { const c = card(k), n = c ? cupScore(c.fish, COMPS[k]).points : 0; return n && COMPS[k].mate ? n + COMPS[k].mate : n; };
const compWords = k => { const c = COMPS[k], n = card(k); return { points: n ? n.points : 0, kai: rivalHas(c, levelOf(G)), rival: c.rival }; };
function cupCounts(f, free) {
  const k = compDay(); if (!k) return; const c = COMPS[k], from = f.from || G.p; if (!counts(f.id, f.cm, spotAt(from.x, from.z), G.hour, free, c)) return;
  const n = card(k) || newCard(k); if (n.place) return; n.fish.push({ id: f.id, cm: f.cm, free: free ? 1 : 0 }); if (n.in) hint('🏆 ' + c.n + ': <b>' + cupPoints(k) + ' points</b>', 3.5);
}
function cupAct() {
  const k = compSoon(), c = COMPS[k], q = s(); if (!cupDay()) { hint('The ' + c.n + ', on <b>Day ' + c.day + '</b>.<br>' + c.sub + '.<br>Weigh in at 4 pm.', 6); jot(k === 'creekcup' ? 'cupsoon' : k); return; }
  let n = card(k); if (n && n.place) { hint('The contest is over. The judge has gone to eat the fish.', 3); return; }
  if (G.hour >= c.till) { hint('The contest is over. Ask Kai what happened.', 4); return; }
  if (!n || !n.in) { n = n || newCard(k); if (G.hour < c.to) { const go = () => { n.in = 1; scene(k === 'creekcup' ? 'cupin' : k + 'in', () => { jot(k === 'creekcup' ? 'cupsoon' : k); for (const m of MORE) if (m.joined) m.joined(k); }); }; if (!MORE.some(m => m.join && m.join(k, go))) go(); return; } }
  if (G.hour < c.to) { const p = cupPoints(k); if (G.hour < 14) { hint('🏆 You have <b>' + p + ' points</b>. The weigh-in is at 4 pm.', 4.5); return; } showChoice('🏆 You have ' + p + ' points', [['Keep fishing', 'The weigh-in is at 4 pm', () => { }], ['Hand it in now', 'And see who won', weighIn]], true); return; }
  weighIn();
}
function weighIn() {
  const k = compDay(), q = s(), c = COMPS[k], n = card(k);
  if (P.kai) { const x = AT.cup.x + 1.1, z = AT.cup.z + (G.p.z > AT.cup.z ? -1.8 : 1.8); P.kai.g.position.set(x, heightAt(x, z), z);   // (at the other end of the table from you)
    P.kai.hide = false; P.kai.g.visible = true; P.kai.g.rotation.y = Math.atan2(G.p.x - P.kai.g.position.x, G.p.z - P.kai.g.position.z); }
  const result = () => {
    n.points = cupPoints(k); n.place = cupPlace(n.points, levelOf(G), c); finish(q, 'comps', k, G.day); mark(q, k === 'creekcup' ? 'cup' : 'done_' + k, G.day); mark(q, 'kai', G.day); G.stats.cups = (G.stats.cups || 0) + (n.place === 1 ? 1 : 0); addXP([80, 50, 25][n.place - 1]);
    N.words = compWords(k); const said = k === 'creekcup' ? ['cupfirst', 'cupsecond', 'cupnone'] : k === 'c5' ? [cupTie(n.points, levelOf(G), c) ? 'c5tie' : 'c5won', 'c5second', 'c5nothing'] : ['won', 'second', 'nothing'];
    scene(said[n.place - 1], () => { N.words = null; earn(c.prize[n.place - 1]); if (n.place === 1) { banner('YOU WON THE ' + c.n.toUpperCase() + '!', ''); sfx('levelup'); } toast('🏆 Prize: <b>$' + c.prize[n.place - 1] + '</b>', 'ok', 5000); jot(k === 'creekcup' ? 'cup' : 'r_' + k); saveGame(); for (const m of MORE) if (m.weighed) m.weighed(k, n); });
  };
  if (!MORE.some(m => m.weigh && m.weigh(k, result))) result();
}
R.kaiAway = () => !!(P.kai && P.kai.away);
const kaiHere = () => !R.noStory && G.day >= 14 && G.hour >= 8 && G.hour < 17.7;
/** what he says when there is nothing special: more of it as he gets to know you */
const kaiSays = () => { const q = s(), n = ['c2', 'c3', 'c4'].filter(k => did('done_' + k) || q.missed.includes(k)); return n.length ? KAI_MORE[n[n.length - 1]] : KAI_SAYS; };
function kaiAct() {
  for (const m of MORE) if (m.firstKai && m.firstKai()) return;
  const q = s(); if (mark(q, 'kai', G.day)) { const k = SCENES.kai; scene(G.day <= 15 ? k : { say: k.say, ask: k.ask }, () => { if (G.day <= 15) jot('cupsoon'); }); return; }
  for (const m of MORE) if (m.kai && m.kai()) return;
  if (q.missed.includes('creekcup') && mark(q, 'cupmissed', G.day)) { scene('cupmissed', () => jot('cup')); return; }
  const gone = q.missed.find(k => COMPS[k] && k !== 'creekcup' && !did('told_' + k) && !(k === 'c5' && did('c5open'))); if (gone) { mark(q, 'told_' + gone, G.day); scene('missed'); return; }
  for (const m of MORE) if (m.lastKai && m.lastKai()) return;   // (only when no story has a word to say)
  const says = kaiSays().filter(l => !l.includes('That knot you did') || q.is.towby === 1); q.kaiN = (q.kaiN === undefined ? G.day : q.kaiN + 1) % says.length; showDialog([says[q.kaiN % says.length]]);
}
/** the sign on the table says which comp it is */
function cupSign() { const k = compSoon(); if (!k || P.cup.userData.k === k) return; P.cup.userData.k = k; P.cup.userData.say(COMPS[k].n.toUpperCase(), 'Day ' + COMPS[k].day + '. Weigh in at 4 pm'); }

/* ---------- the Thursday barge ---------- */
const bargeDay = () => dayName(G.day) === 'Thursday';
/** how far away it still is, in metres; null: not here at all */
function bargeWay() { if (!bargeDay()) return null; const h = G.hour; return h < 7 || h > 17.5 ? null : h < 7.8 ? (1 - (h - 7) / 0.8) ** 1.6 * 230 : h > 16.7 ? ((h - 16.7) / 0.8) ** 1.6 * 230 : 0; }
const bargeIn = () => bargeWay() === 0;
function bargeAct() {
  const q = s(); if (!R.noStory && mark(q, 'barge', G.day)) { scene(G.own.kayak ? 'weekown' : 'week', () => { if (q.week) endWeek(); }); return; }
  hint(['The barge brings tins, nails, letters and a kayak. It comes every Thursday.', 'Somebody has ordered forty tins of peaches! It says "For Ray" on the box.', 'The price tag on the kayak says: STILL $450. Nobody has $450.'][G.day / 7 % 3 | 0], 5);
}

/* ---------- building it (src/boot.js, after the trees) ---------- */
function buildStory(scene) {
  const A = AT, put = (o, x, y, z, yaw = 0) => { o.position.set(x, y, z); o.rotation.y = yaw; scene.add(o); return o; }, poi = o => { POIS.push(o); return o; };
  P.log = put(bigLog(), A.log.x, 0, A.log.z); for (let i = 0; i < 9; i++) addCollider({ x: A.log.x + 0.15 - i * 0.09, z: A.log.z + 8.6 - i * 1.7, r: 0.6 });
  const yaw = Math.atan2(0.88, 0.47); P.hull = put(oldHull(), A.hull.x, heightAt(A.hull.x, A.hull.z) - 0.3, A.hull.z, yaw); P.hull.rotation.z = 0.17; P.hull.rotation.x = -0.05; P.hullBox = [-2, -1, 0, 1, 2].map(i => addCollider({ x: A.hull.x + Math.sin(yaw) * i * 1.45, z: A.hull.z + Math.cos(yaw) * i * 1.45, r: i === 2 ? 0.7 : 1.15 }));
  P.net = put(lostNet((x, z) => heightAt(A.net.x + x, A.net.z + z) - NETY() + 0.05 + Math.max(0, 0.42 * (1 - (Math.abs(x) * 0.8 + Math.abs(z)) / 1.1)) + 0.03 * Math.sin(x * 9 + z * 7)), A.net.x, NETY(), A.net.z);
  P.barge = barge(kayakModel()); scene.add(P.barge); P.box = addCollider({ x: A.barge.x, z: A.barge.z, hw: 6.5, hd: 2.3 });
  P.cup = put(cupTable(), A.cup.x, Math.max(...[-0.9, 0.9].map(d => heightAt(A.cup.x + 0.45, A.cup.z + d))), A.cup.z, Math.PI / 2); R.cupTop = P.cup.position.y + 0.86; P.cupBox = addCollider({ x: A.cup.x, z: A.cup.z, hw: 0.45, hd: 1.0 });
  P.bin = put(lineBin(), A.bin.x, heightAt(A.bin.x, A.bin.z), A.bin.z, 0.7); P.binBox = addCollider({ x: A.bin.x, z: A.bin.z, r: 0.36 });
  for (const m of MORE) if (m.build) m.build(scene);
  P.turtle = put(turtle(), A.turtle.x, 0, A.turtle.z, 1.9);
  poi({ id: 'net', x: A.net.x, y: NETY() + 0.4, z: A.net.z, reach: 4.6, on: () => on('ranger', 'net') && !N.cine, label: () => !netLow() ? 'Look into the water' : !did('netmet') ? 'Look at the net' : kicking() ? '⚠️ She is kicking. WAIT!' : 'Cut the net (' + s().cuts + ' of 5)', act: netAct });
  poi({ id: 'hull', x: A.hull.x, y: P.hull.position.y + 1.3, z: A.hull.z, reach: 6.5, tall: 1, boat: 8, on: () => !did('heave') || !!R.noStory, label: () => MORE.map(m => m.hullLabel && m.hullLabel()).find(Boolean) || (did('hull') ? 'Look at the old boat again' : 'Look at the old boat'), act: hullAct });
  poi({ id: 'barge', x: A.barge.x + 5, y: 2.0, z: A.barge.z + 1, reach: 5.2, tall: 0.6, on: bargeIn, label: () => 'Look at the price tag', act: bargeAct });
  poi({ id: 'cup', x: A.cup.x + 0.2, y: P.cup.position.y + 0.8, z: A.cup.z, reach: 3.6, tall: 0.4, on: cupOut, label: () => { const k = compSoon(), c = COMPS[k]; return !k ? '' : !cupDay() ? 'Read the sign' : card(k) && card(k).in && G.hour < c.to ? c.n + ': how are you doing?' : G.hour >= c.to ? 'The weigh-in' : 'Join the ' + c.n; }, act: cupAct });
  poi({ id: 'bin', x: A.bin.x, y: P.bin.position.y + 0.8, z: A.bin.z, reach: 3.2, tall: 0.5, on: () => did('line'), label: () => s().line ? 'Put ' + s().line + ' old line' + (s().line > 1 ? 's' : '') + ' in the bin ($' + s().line * LINE_PAY + ')' : 'The bin for old line', act: binAct });
  poi({ id: 'turtle', x: A.turtle.x, y: 0, z: A.turtle.z, reach: 6.2, tall: 0.2, on: () => on('ranger', 'turtle') && !N.torch, label: () => !did('turtlesick') ? 'Look over the side' : dusk() ? 'Help the vet' : 'Look at the turtle', act: turtleAct });
  poi({ id: 'couch', x: HAT().x + 0.3, y: PLACES.ranger.y + 1, z: HAT().z, reach: 3, tall: 0.8, on: couchOK, label: 'Sleep on Ray\'s couch', act: () => trySleep({ k: 'shelter' }) });
  poi({ id: 'kai', x: A.kai.x, y: 0, z: A.kai.z, reach: 3.7, tall: 0.9, on: () => !!P.kai && P.kai.g.visible && !P.kai.inside, label: 'Talk to Kai', act: kaiAct });
  TANGLES.forEach(([x, z], i) => poi({ id: 'line' + i, x, y: heightAt(x, z) + 0.15, z, reach: 3.4, on: () => tanglesOn(s(), G.day).includes(i), label: 'Pick up the old line', act: () => lineAct(i) }));
}
/** once the people and Scout have loaded (src/ui/loading.js) */
function storyArrives() {
  P.kai = person('Kai'); P.vet = person('Vet'); for (const q of [P.kai, P.vet]) if (q) { q.g.visible = false; R.scene.add(q.g); } if (P.kai && R.folkJoin) { P.kai.yaw = AT.kai.yaw; R.folkJoin('kai', P.kai); }   // (his days: src/world/folk.js)
  for (const m of MORE) if (m.arrives) m.arrives();
}

/* ---------- a new day ---------- */
R.storyDay = quiet => { if (R.noStory) return; const q = s(); newDay(q, G.day); for (const m of MORE) if (m.day) m.day(quiet); q.cuts = Math.min(q.cuts, 4); if (q.week && G.day === 4 && G.weather !== 'storm') { G.weather = 'rain'; G.weatherHrs = Math.max(G.weatherHrs, 9); } };
/** the places on the map you have seen or heard of */
R.storyMarks = () => [...R.crocMarks(), ...R.potMarks(), ...(R.noStory ? [] : [did('netheard') && on('ranger', 'net') && ['🕸️', AT.net.x, AT.net.z], (did('mick') || did('log')) && ['🪵', AT.log.x, AT.log.z], did('hull') && ['⚓', AT.hull.x, AT.hull.z], cupOut() && ['🏆', AT.cup.x, AT.cup.z], ...MORE.flatMap(m => m.marks ? m.marks() : [])].filter(Boolean))];

/* ---------- every frame ---------- */
/** who is where */
function putPeople() {
  const q = s(), f = T.folk.ranger; if (!f || !f.g) return; let at = null;
  if (!R.noStory) {
    if (q.week && !did('rod')) at = { x: -221.4, z: 219.8, yaw: Math.PI + 0.1 };
    else if ((on('ranger', 'net') || N.sharkGo !== null) && netLow() && far(AT.net.x, AT.net.z) < 95 && G.hour > 6 && G.hour < 20) at = { x: AT.net.x + 1.6, z: AT.net.z + 1.5, yaw: -2.3 };
    else if (on('ranger', 'turtle') && did('turtlesick') && dusk()) at = { x: DECKS[0].x0 + 0.55, z: AT.turtle.z + 2.1, yaw: -2.1 };
  }
  for (const id in T.folk) {   // everybody else, and Ray when nothing above wants him
    const o = T.folk[id]; if (!o || !o.g) continue; let w = id === 'ranger' ? at && { ...at, y: Math.max(heightAt(at.x, at.z), groundAtDeck(at.x, at.z)) } : null; if (!w && !R.noStory) for (const m of MORE) if (m.where && (w = m.where(id))) break;
    if (id === 'coop' && N.boatGo !== null) continue; o.hide = !!(w && w.hide); if (!!w !== !!o.away || w && Math.hypot(w.x - o.g.position.x, w.z - o.g.position.z) > 0.3) placeFolk(id, w); if (w && w.hide) { const p = PLACES[id], k = T.poi[id]; k.x = p.x + p.face * (p.d / 2 + 0.2); k.y = p.y + 0.7; k.z = p.z; }
  }
  SCOUT.sit = q.week && !did('rod') && !R.noStory ? { x: -220.4, z: 219.6 } : null;
  if (P.vet) { const v = on('ranger', 'turtle') && did('turtlesick') && dusk(); P.vet.g.visible = v && far(AT.turtle.x, AT.turtle.z) < 70; if (v) { P.vet.g.position.set(DECKS[0].x0 + 0.45, DECKS[0].y, AT.turtle.z - 0.6); P.vet.g.rotation.y = -Math.PI / 2; } }
  if (P.kai) { const k = P.kai.g, c = compDay(), over = !!(c && card(c) && card(c).place), v = kaiHere() && !over, stay = k.visible && over && far(k.position.x, k.position.z) < 12; const mine = !!(N.kaiAt || c), was = P.kai.away; P.kai.away = mine; P.kai.seen = N.kaiAt ? 140 : 70; if (!mine) { P.kai.hide = false; if (was && R.folkBack) R.folkBack('kai'); return; }   // (an ordinary day: he is one of the town)
    if (N.kaiAt) { P.kai.hide = false; k.visible = far(N.kaiAt.x, N.kaiAt.z) < 140; k.position.set(N.kaiAt.x, N.kaiAt.y, N.kaiAt.z); return; } k.visible = v && far(AT.kai.x, AT.kai.z) < 70 || !!stay; if (v) k.position.set(AT.kai.x, heightAt(AT.kai.x, AT.kai.z), AT.kai.z); P.kai.hide = !k.visible; }
}
const groundAtDeck = (x, z) => { const d = DECKS[0]; return x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 ? d.y : -99; };
/** once a second: things that start by themselves. They wait until your hands are free, and none of them stops you */
function slow() {
  const q = s(), p = G.p; putPeople(); if (R.noStory || busy()) return;
  if (q.week && !did('rod') && (G.day > 1 || G.hour > 11 || p.z > 236 || p.x < -245 || p.x > -200)) { getRod(); placeFolk('ranger', null); toast('🎣 Ray runs up, out of breath, and gives you his dad\'s old rod. Then he has to sit down.', 'tip', 8000); return; }
  if (q.week && !did('rod') && T.folk.ranger.g && far(T.folk.ranger.g.position.x, T.folk.ranger.g.position.z) < 3.4) { meetRay(); return; }
  if (q.week && G.day > WEEK_LAST) { endWeek(); return; }
  if (on('ranger', 'net') && G.hour > 6.4 && G.hour < 18 && mark(q, 'netheard', G.day)) { sfx('radio'); toast('📻 <b>RAY:</b> Kiddo! There\'s an old net on the river bank. Can you help me cut it up? Come at low tide. Today that\'s at ' + lowToday() + '.', 'tip', 12000); jot('netheard'); }
  if (q.week && G.day === 4 && G.hour > 6.2 && G.hour < 12 && mark(q, 'radio4', G.day)) { sfx('radio'); toast('📻 <b>RAY:</b> (weather voice) GOOD MORNING, COAST! Today it will rain. Tonight it will also rain!', 'tip', 9000); }
  const cd = compDay(), cc = cd && COMPS[cd], cn = cd && card(cd); cupSign();
  if (cd && G.hour > 6 && G.hour < 15 && q.is.cupcall !== G.day) { q.is.cupcall = G.day; toast('🏆 The <b>' + cc.n + '</b> is today. The table is by the co-op.', 'tip', 9000); jot(cd === 'creekcup' ? 'cupsoon' : cd); }
  if (cn && cn.in && !cn.place && G.hour >= cc.to && G.hour < cc.till && q.is.cupbell !== G.day && (q.is.cupbell = G.day)) { sfx('quest'); toast('🏆 It is four o\'clock. Bring your card to the table by the co-op, before six.', 'tip', 10000); }
  const c = G.day >= 6 && !did('scout') && camp(); if (c && SCOUT.m && far(c.x, c.z) < 14 && G.hour > 6 && G.hour < 22) { mark(q, 'scout', G.day); const h = scoutHome(); SCOUT.x = h.x; SCOUT.z = h.z; sfx('bark'); scene('scout', () => { jot('scout'); saveGame(); }); return; }
  SCOUT.dig = digging(); for (const m of MORE) if (m.slow) m.slow();
  if (far(AT.log.x, AT.log.z) < 26 && on('legend', 'log')) tipOnce('biglog', did('mick') ? 'This is the big log that Mick told you about. Throw a lure in!' : 'That is a very big log. A very big fish could hide under there!');
}
/** the wires: a bit of everything, every frame. live: the game is running (not behind a panel) */
function updateStory(dt, live) {
  if (!P.log || !R.started) return; const q = s(), d = Math.hypot; N.t += dt;
  if (N.cine) cineStep(dt);
  if (N.look && (!R.panel || N.cine)) { const p = G.p, e = R.camera.position, x = N.look.x - e.x, z = N.look.z - e.z, k = Math.min(1, dt * 4); p.yaw += angDiff(p.yaw, Math.atan2(-x, -z)) * k; p.pitch += (clamp(Math.atan2(N.look.y - e.y, d(x, z)), -0.7, 0.7) - p.pitch) * k; }
  if (P.sand && P.sand.visible) { const e = R.camera; P.sand.position.set(0.15, -0.16, -0.46); e.localToWorld(P.sand.position); P.sand.rotation.set(0.35, G.p.yaw + 0.5, 0.1); }
  if (N.boatGo !== null) { if (live) boatLeaves(dt); } else if (P.boat && P.boat.visible) boatAt(MOORING.x + 0.5, MOORING.z + 0.4);
  if (live && (N.slow -= dt) <= 0) { N.slow = 1; slow(); const g = R.noStory || R.fish && R.fish.phase === 'fight' ? null : goal() || MORE.map(m => m.goal && m.goal()).find(Boolean); showGoal(g ? fill(GOALS[g[0]] || g[0], words()) : ''); R.goalWp = g && g[1] ? { x: g[1].x, z: g[1].z } : null; }
  for (const m of MORE) if (m.step) m.step(dt, live);
  // what can be seen from here
  P.log.visible = far(AT.log.x, AT.log.z) < 330; P.hull.visible = far(AT.hull.x, AT.hull.z) < 240 && !did('heave'); for (const c of P.hullBox) c.off = did('heave'); netStep(live ? dt : 0);
  const w = bargeWay(), b = P.barge; b.visible = w !== null; P.box.off = w !== 0 || P.box.off && [G.p, G.boat || G.p].some(q => Math.abs(q.x - AT.barge.x) < 9 && Math.abs(q.z - AT.barge.z) < 5);   /* (it does not squash a boat that is in the way: it is solid once you have gone) */ if (w !== null) { b.position.set(AT.barge.x + Math.max(0, w - 12) * 0.97, seaLevel() + 0.12 + Math.sin(R.t * 0.8) * 0.02, AT.barge.z - Math.min(w, 12) * 0.9 - Math.max(0, w - 12) * 0.06); b.rotation.z = Math.sin(R.t * 0.6) * 0.004; }
  P.cup.visible = cupOut(); P.cupBox.off = !P.cup.visible; P.bin.visible = did('line') && !R.noStory; P.binBox.off = !P.bin.visible;
  const t = P.turtle, sick = on('ranger', 'turtle'); t.visible = sick; if (sick) { t.position.y = seaLevel() + 0.02 + Math.sin(R.t * 1.1) * 0.03; t.rotation.z = 0.34 + Math.sin(R.t * 0.7) * 0.05; t.userData.step(R.t, false); const o = POIS.find(o => o.id === 'turtle'); o.y = t.position.y + 0.1; } if (N.torch && live) torchStep(dt);
  if (P.kai && P.kai.g.visible) { const k = P.kai, g = k.g, e = d(G.p.x - g.position.x, G.p.z - g.position.z), o = N.kaiPoi || (N.kaiPoi = POIS.find(o => o.id === 'kai')); Object.assign(o, { x: g.position.x, y: g.position.y + 0.6, z: g.position.z }); if (e < 45 && k.away) k.yaw = g.rotation.y += angDiff(g.rotation.y, e < 7 ? Math.atan2(G.p.x - g.position.x, G.p.z - g.position.z) : AT.kai.yaw) * Math.min(1, dt * 4); }
  if (P.vet && P.vet.g.visible) P.vet.step(dt);
  const list = R.noStory ? [] : tanglesOn(q, G.day); TANGLES.forEach(([x, z], i) => { const here = list.includes(i) && far(x, z) < 60; if (here && !P.tangles[i]) { P.tangles[i] = tangle(i, i < yours(G.stats.linesLost) && !did('line')); P.tangles[i].position.set(x, heightAt(x, z), z); R.scene.add(P.tangles[i]); } if (P.tangles[i]) P.tangles[i].visible = here; });
}

export { COMPS, card as compCard, compDay, compSoon, cupPoints, MORE, jot, on, did, far, busy, words as storyWords, P as STORY_THINGS, N as STORY_NOW, arrive, scene, buildStory, storyArrives, updateStory, slow as storySlow, goal, kicking, netAct, turtleAct, cupAct, weighIn, hullAct, bargeAct, kaiAct, lineAct, binAct, bargeWay, lowToday, busy as storyBusy, putPeople };
