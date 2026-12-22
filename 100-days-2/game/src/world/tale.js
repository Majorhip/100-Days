// What the later stories share (oldboat.js, wreck.js, ranger.js, comps.js, scoutstash.js): a dark moment and light again,
// being held still for a picture, and trips in somebody else's boat, for things that happen out at sea. Everybody can go on
// those: you don't need a boat of your own for any story.
import { G, R } from '../state.js';
import { AT } from '../data/stories.js';
import './legend.js';   // (R.crocsOff, below)
import { groundAt } from '../player/movement.js';
import { swimLevel } from '../player/swim.js';
import { stopFishing } from '../player/fishing.js';
import { refreshViewModel } from '../player/viewmodel.js';
import { POIS } from '../player/targeting.js';
import '../player/pots.js';   // (R.boatNear, below)
import { tinnyModel } from '../models/boat.js';
import { consoleModel } from '../models/big-boats.js';
import { uiFade } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { TOWNSFOLK as T } from './town.js';
import { heightAt } from './terrain.js';
import { seaLevel, waterLevel } from './sea.js';
import { advanceTime } from './days.js';
import { MORE, did, far, STORY_NOW as N, putPeople } from './story.js';

const s = () => G.story;
/** as busy(), but being in a boat is fine */
const talking = () => !!(R.panel || R.cinematic || R.sleeping || R.lesson || R.fish || R.build || N.cine || R.troll || R.dive);
/** look at this, and nothing else, until letGo(). look: { x, y, z }; zoom: 1 is normal, 2 is twice as near */
function hold(look, zoom = 1) { N.cine = { wait: true, t: 0 }; R.cinematic = true; N.look = look || null; B.zoom = zoom; }
function letGo() { N.cine = null; N.look = null; R.cinematic = false; B.zoom = 1; }
function zoomStep(dt) { const c = R.camera, k = B.zoom || 1; if (k === 1 && !B.fov) return; B.fov = B.fov || c.fov; const to = B.fov / k; c.fov = Math.abs(c.fov - to) < 0.05 ? to : c.fov + (to - c.fov) * Math.min(1, dt * 2.5); c.updateProjectionMatrix(); if (k === 1 && c.fov === B.fov) B.fov = 0; }
/** dark; do it; light again; then go on */
function fade(mid, then, ms = 800) { const held = !!N.cine; if (!held) hold(); const c = N.cine; /* (mid may take hold of you itself: then it stays) */ uiFade(true, ms, () => { mid(); putPeople(); uiFade(false, ms); setTimeout(() => { if (!held && N.cine === c) letGo(); if (then) then(); }, ms + 120); }); }
/** stand (or float) here: { x, z, yaw } */
function put(at) {
  const p = G.p; if (R.fish) stopFishing(); if (R.aboard) R.leaveBoat(); R.dive = false; if (p.held === 'spear') p.held = 'hands';
  p.x = at.x; p.z = at.z; p.vy = 0; p.y = 99; const g = groundAt(at.x, at.z); R.ground = g; const wet = waterLevel(at.x, at.z) - g > 1.3; p.y = wet ? swimLevel() : g; R.swim = wet; if (at.yaw !== undefined) p.yaw = at.yaw; if (at.pitch !== undefined) p.pitch = at.pitch;
}
/** hours go by. Food, water and rest go down as they always do, but nobody drops on the way */
function later(h) { advanceTime(h, true); const p = G.p; p.food = Math.max(8, p.food - h * 3); p.water = Math.max(8, p.water - h * 3.8); p.rest = Math.max(8, p.rest - h * 2); }
/** the clock goes on to this hour (tomorrow, if it has gone past) */
const until = hour => later((hour - G.hour + 24) % 24);

/* ---------- trips ---------- */
/** id: { at: { x, z, yaw }: where the boat lies; you: { x, z, yaw }; who: 'ranger' or 'kai'; hours: to get there;
 *  hour: or, the time it is when you arrive; back: hours home; lend: things you may need; leave(): true, if there is something to say first; home(): when you are back }
 *  OUTINGS: where Ray can take you just now: { ok(), label, sub, go() } (src/world/ranger.js asks you) */
const TRIPS = {}, OUTINGS = [], B = { ray: null, kai: null, poi: null, held: null };
const now = () => TRIPS[s().trip] || null, HOME = { x: -222, z: 222, yaw: Math.PI };
function trip(id, then) {
  const t = TRIPS[id]; fade(() => { if (t.hour !== undefined) until(t.hour); else later(t.hours); s().trip = id; for (const i of t.lend || []) if (!G.inv[i]) { G.inv[i] = 1; if (!s().lent.includes(i)) s().lent.push(i); } put(t.you); boat(); }, () => { saveGame(); then(); }, 900);
}
function goHome(then) {
  const id = s().trip, t = TRIPS[id]; if (!t) return; fade(() => { if (t.next !== undefined && t.next()) until(6.2); else later(t.back || 1); s().trip = null; for (const i of s().lent) delete G.inv[i]; s().lent = []; put(HOME); boat(); refreshViewModel(); }, () => { saveGame(); if (t.home) t.home(); if (then) then(); }, 900);
}
/** the boat that brought you, with somebody in it */
function boat() {
  const t = now(); for (const k of ['ray', 'kai']) if (B[k]) B[k].visible = false; if (!t) return; const k = t.who === 'kai' ? 'kai' : 'ray';
  if (!B[k]) { B[k] = k === 'kai' ? tinnyModel() : consoleModel(); if (B[k].userData.power) B[k].userData.power(k === 'kai' ? 15 : 60); B[k].rotation.order = 'YXZ'; R.scene.add(B[k]); } B[k].visible = true; seat(0);
}
/** where somebody sits in it: metres forward and to the side */
const inBoat = (t, z, x = 0) => { const c = Math.cos(t.at.yaw), n = Math.sin(t.at.yaw); return { x: t.at.x + n * z + c * x, z: t.at.z + c * z - n * x }; };
function seat(dt) {
  const t = now(); if (!t) return; const k = t.who === 'kai' ? 'kai' : 'ray', g = B[k]; if (!g) { boat(); return; } const y = Math.max(seaLevel(), heightAt(t.at.x, t.at.z) + 0.25) + 0.05 + Math.sin(R.t * 1.2) * 0.03;
  g.position.set(t.at.x, y, t.at.z); g.rotation.set(Math.sin(R.t * 1.0) * 0.015, t.at.yaw, Math.sin(R.t * 0.8) * 0.025); const q = inBoat(t, k === 'kai' ? 0.9 : 0.55, k === 'kai' ? 0 : -0.05), deck = g.userData.deck || 0.12;
  if (k === 'kai') N.kaiAt = { x: q.x, y: y + deck, z: q.z }; else if (T.folk.ranger && T.folk.ranger.away) T.folk.ranger.g.position.y = y + deck;
  Object.assign(B.poi, { x: t.at.x, y: y + 0.6, z: t.at.z }); const p = G.p; if (R.swim && !R.dive && far(t.at.x, t.at.z) < 7) p.stam = Math.min(100, p.stam + dt * 9);   // (you can hold on to it)
}
/** Ray, while he is out with you (story.js asks where everybody is) */
function where(id) { const t = now(); if (id !== 'ranger' || !t || t.who === 'kai') return null; const q = inBoat(t, 0.55, -0.05); return { ...q, y: seaLevel() + 0.2, yaw: Math.atan2(G.p.x - q.x, G.p.z - q.z) }; }
POIS.push(B.poi = { id: 'tripboat', x: 0, y: -50, z: 0, reach: 6.5, tall: 1.2, on: () => !!now() && !N.cine && !R.dive && !(now().stay && now().stay()), label: () => 'Go home with ' + (now().who === 'kai' ? 'Kai' : 'Ray'), act: () => { const t = now(); if (!(t.leave && t.leave())) goHome(); } });
let was = null;
function step(dt) {
  zoomStep(0.02); const t = now(); if (t !== was) { if (was && was.who === 'kai' && !t) N.kaiAt = null; was = t; } if (!t) { if (B.poi.y > -40) { B.poi.y = -50; boat(); } return; }
  if (!N.cine && !R.cinematic && far(t.at.x, t.at.z) > 260) { s().trip = null; for (const i of s().lent) delete G.inv[i]; s().lent = []; boat(); return; }   // (you got home some other way)
  seat(dt);
}
MORE.push({ step, where });

/* ---------- things in a story that you can do from your boat ---------- */
/** no croc comes near while a story has hold of you, on a trip, or by Nev's boat in the mud */
const calm = R.crocsOff; R.crocsOff = () => !!N.cine || !!now() || did('drawing') && !did('heave') && far(AT.hull.x, AT.hull.z) < 13 || !!(calm && calm());
const pots = R.boatNear;
/** a POI with boat: how many metres away you can do it from */
R.boatNear = () => { const pot = pots(); if (pot) return pot; /* your own crab pot, right beside you, comes first */ const b = G.boat; if (b && R.boat && Math.abs(R.boat.b.u) < 2) for (const o of POIS) if (o.boat && Math.hypot(o.x - b.x, o.z - b.z) < o.boat && (!o.on || o.on()) && (typeof o.label !== 'function' || o.label())) return o; return null; };

const tooLate = (from, to) => G.hour < from || G.hour > to;
/** a passenger's place in your own boat: { x, y, z, yaw }. aft: beside you, not in front */
function inMyBoat(aft) { const g = R.boatModel, k = G.boat.kind, v = k === 'tinny' ? [-0.25, -1.25] : k === 'console' ? [0.72, aft ? 1.5 : 1.9] : [0.85, 1.9], c = Math.cos(R.boat.b.yaw), n = Math.sin(R.boat.b.yaw); return { x: R.boat.b.x + c * v[0] + n * v[1], y: g.position.y + (g.userData.deck || 0.12), z: R.boat.b.z - n * v[0] + c * v[1], yaw: R.boat.b.yaw + Math.PI }; }
/** use up some of these: { wood: 4 }. False: you don't have them, and it says so */
function use(cost) { for (const k in cost) if ((G.inv[k] || 0) < cost[k]) return false; for (const k in cost) { G.inv[k] -= cost[k]; if (!G.inv[k]) delete G.inv[k]; } return true; }
const flash = () => { document.body.classList.add('flash'); sfx('click'); setTimeout(() => document.body.classList.remove('flash'), 420); };

export { TRIPS, OUTINGS, trip, goHome, now as tripNow, hold, letGo, fade, put, later, until, talking, inMyBoat, tooLate, use, flash };
