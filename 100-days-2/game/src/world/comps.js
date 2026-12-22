// What is special about each comp after the Creek Cup (STORIES.md, section 8): Kai adrift, the squeezed fish, and Reef Day in
// pairs. How comps work (the table, the card, the weigh-in) is in src/world/story.js; the numbers are in src/data/stories.js.
import { G, R } from '../state.js';
import { AT } from '../data/stories.js';
import { SCENES } from '../data/story-words.js';
import { mark } from '../game/story.js';
import { tinnyModel } from '../models/boat.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { showChoice, showDialog } from '../ui/panels.js';
import { toast } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { seaLevel } from './sea.js';
import { MORE, scene, jot, did, far, compDay, compCard, STORY_THINGS as P, STORY_NOW as N } from './story.js';
import { TRIPS, trip, tripNow, fade, later, inMyBoat, talking } from './tale.js';

const s = () => G.story, K = { boat: null, poi: null, fun: 0, was: false }, D = AT.kaidrift;

/* ---------- the Mangrove Classic: Kai is drifting on purpose ---------- */
const adrift = () => compDay() === 'c2' && G.hour > 9 && G.hour < 15.5 && !did('tow');
const motor = () => !!G.boat && !!R.aboard && G.boat.kind !== 'kayak';
function driftAct() {
  scene('drift', () => { const help = (how, id, h) => { s().is.tow = G.day; s().is.towby = how; fade(() => later(h), () => scene(id, () => addXP(30))); };
    showChoice('Help Kai?', [...(R.aboard ? [[motor() ? '🪢 Tow him in' : '🪢 Tow him in, very slowly', 'It takes an hour', () => help(1, 'towed', 1)]] : []), ['📻 Call Jo', 'She has a bigger boat', () => help(2, 'jotow', 0)], ['Leave him to it', '', () => { }]]); });
}

/* ---------- the Barra Cup: 57 ---------- */
function weigh(k, go) {
  if (k !== 'c3' || did('squeeze')) return false;
  const how = (n, id) => () => { s().is.squeeze = G.day; s().is.squeezed = n; showDialog(SCENES[id], () => scene('squeezed', () => { jot('squeeze'); addXP(n === 3 ? 0 : 20); go(); })); };
  scene('squeeze', () => showChoice('What do you do?', [['Ask Jo to measure it again', '', how(1, 'sq_tell')], ['Tell Kai, quietly', '', how(2, 'sq_quiet')], ['Say nothing', '', how(3, 'sq_none')]], true)); return true;
}
/** Kai has something to say (story.js asks when you talk to him) */
function kai() {
  if (did('squeeze') && G.day > s().is.squeeze && mark(s(), 'kaisits', G.day)) { scene('kaisits', () => addXP(20)); return true; }
  if (G.day >= 76 && G.day <= 79 && !(compCard('c4') || {}).place && mark(s(), 'pairask', G.day)) { scene('pairask', () => jot('c4')); return true; }
  return false;
}

/* ---------- Reef Day: a boat with two seats ---------- */
TRIPS.reefday = { at: { x: AT.kaibeach.x + 9, z: AT.kaibeach.z, yaw: 0.6 }, you: { x: AT.kaibeach.x, z: AT.kaibeach.z, yaw: -Math.PI / 2 }, who: 'kai', hours: 1, back: 1 };
const pairs = () => compDay() === 'c4' && (compCard('c4') || {}).in && !compCard('c4').place && G.hour < 17.9;
const join = (k, go) => k === 'c4' && !did('pairask') && !!mark(s(), 'pairask', G.day) && (scene('pairask', go), true);
function joined(k) {
  if (k !== 'c4') return; const l = G.box.lures; l.plastic = (l.plastic || 0) + 1; toast('🦞 +1 <b>soft plastic prawn</b>. It is Kai\'s best one.', 'ok', 5000); s().is.pairin = 1;
  const his = () => { s().is.pairin = 2; trip('reefday', () => { }); };
  if (!G.boat || G.boat.kind === 'kayak') { his(); return; } showChoice('Whose boat?', [['🚤 Mine', 'Kai gets the other seat', () => { }], ['🚤 Kai\'s', 'He takes you to the island. One hour', his]], true);
}
function fish(what) { if ((what === 'kept' || what === 'free') && pairs() && !did('cucumber')) K.fun = 2.5; return false; }
function weighed(k) { if (k === 'c4') setTimeout(() => { if (!R.panel) scene('pairdone'); }, 900); }

/* ---------- every frame ---------- */
function step(dt, live) {
  const drift = adrift(), near = far(D.x, D.z) < 150, o = K.poi; let at = null;
  if (drift && near) {
    if (!K.boat) { K.boat = tinnyModel(); K.boat.userData.power(15); K.boat.rotation.order = 'YXZ'; R.scene.add(K.boat); } const y = seaLevel() + 0.05 + Math.sin(R.t * 1.2) * 0.03, yaw = R.t * 0.14, x = D.x + Math.sin(R.t * 0.05) * 1.5, z = D.z + Math.cos(R.t * 0.05) * 1.5;
    K.boat.position.set(x, y, z); K.boat.rotation.set(0, yaw, Math.sin(R.t) * 0.03); at = { x: x + Math.sin(yaw) * 0.6, y: y + 0.12, z: z + Math.cos(yaw) * 0.6 }; Object.assign(o, { x, y: y + 0.7, z });
  } else o.y = -50; if (K.boat) K.boat.visible = drift && near;
  if (pairs() && s().is.pairin === 1 && !tripNow() && R.boat && G.boat.kind !== 'kayak' && far(AT.cup.x, AT.cup.z) > 14) at = inMyBoat(0);
  if (at || K.was && !tripNow()) N.kaiAt = at; K.was = !!at; if (at && P.kai) P.kai.g.position.set(at.x, at.y, at.z);
  if (live && K.fun > 0 && (K.fun -= dt) <= 0) { if (R.fish || R.panel || R.cinematic || !pairs()) K.fun = pairs() ? 1 : 0; else if (mark(s(), 'cucumber', G.day)) { sfx('splash'); showDialog(SCENES.cucumber); } }
}
/** the radio, once: somebody can see him going round */
function slow() { if (adrift() && G.hour > 10 && compCard('c2') && compCard('c2').in && !talking() && mark(s(), 'driftsaid', G.day)) { sfx('radio'); toast('📻 <b>JO:</b> Kai is going round in circles by the big log. He says he is fine. He isn\'t.', 'tip', 9000); } }
const marks = () => [adrift() && did('driftsaid') && ['🛟', D.x, D.z]];
function build() { POIS.push(K.poi = { id: 'kaidrift', x: D.x, y: -50, z: D.z, reach: 9, tall: 1, boat: 12, on: adrift, label: 'Talk to Kai. He looks stuck', act: driftAct }); }
MORE.push({ build, step, slow, marks, kai, join, joined, weigh, weighed, fish });

export { K as COMPS_NOW, driftAct, pairs };
