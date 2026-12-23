// The cyclone: a swirl on day 90, a town meeting on 91, everybody in the hall from the evening of 92, and the main street by
// boat on 94 (STORIES.md, section 10). The rules and the weather are in src/game/ending.js, the words in src/data/story-words-end.js.
// While you are in the hall the clock waits for you (R.waits): there is no hurry in there. Older modules ask R: R.waits, R.ride
// (you are being driven), R.flood (how high the water stands), R.gale, R.indoors, R.noSleep, R.mayorAt, R.mayorSays, R.bellRung.
import * as THREE from 'three';
import { G, R } from '../state.js';
import { STORM, END_AT, JOBS, JUNK_AT, BROWN } from '../data/ending.js';
import { NAMES } from '../data/names.js';
import { PLACES } from '../data/town.js';
import { AT } from '../data/stories.js';
import { SCENES } from '../data/story-words.js';
import { mark } from '../game/story.js';
import { stormSky, gale, brown, newStorm, jobsLeft, kaiHelps, helps, mickHome } from '../game/ending.js';
import { HALL, HALL_LAMPS, hall, bowlingGreen, sandbags, waterDrum, rainTank, shutter, junk, piano, crate } from '../models/story-end.js';
import { consoleModel, reefBoatModel } from '../models/big-boats.js';
import { tinnyModel } from '../models/boat.js';
import { priceTag } from '../models/story-things.js';
import { loadWildlife, wildlife } from '../models/wildlife.js';
import { litMat } from '../gfx/core.js';
import { DECKS } from '../player/movement.js';
import { POIS } from '../player/targeting.js';
import { setBoat } from '../player/boat.js';
import { addXP } from '../player/inventory.js';
import { showAsk, showChoice, showDialog } from '../ui/panels.js';
import { hint, toast, banner } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { addCollider } from './collision.js';
import { heightAt } from './terrain.js';
import { MOORING } from './jetty.js';
import { puff } from './sky.js';
import { seaLevel } from './sea.js';
import { spotAt } from './spots.js';
import { SCOUT, moveScout } from './scout.js';
import { TOWNSFOLK as T } from './town.js';
import { MORE, scene, jot, did, far, STORY_THINGS as P, STORY_NOW as N } from './story.js';
import { fade, hold, letGo, put, later, until, talking, goHome } from './tale.js';

const s = () => G.story, st = () => s().storm || (s().storm = newStorm());
const C = { hall: null, y: 0, door: null, doorBox: null, green: null, trevor: null, drums: [], bags: [], shut: null, junk: [], bell: null, boat: null, mick: null, reefer: null, ride: null, hands: null, was: 0, kai: false, scout: false, swing: 0 };
const H = END_AT.hall, D2 = HALL.d / 2, W2 = HALL.w / 2;
/** from the hall's own directions (its door is at +z) to the world: the door faces the street, to the east */
const inHall = (x, z, y = 0) => ({ x: H.x + z, y: C.y + y, z: H.z - x }), YAW = Math.PI / 2;
const inside = (m = 0) => Math.abs(G.p.x - H.x) < D2 - m && Math.abs(G.p.z - H.z) < W2 - m;
const day = d => G.day === d && !R.noStory, stage = () => R.noStory || !s().storm ? 0 : s().storm.in;   // 1: coming in, 2: the first night, 3: the wind, 4: the boat ride

/* ---------- where everybody is ---------- */
const SEATS = { ranger: [-3.5, -3.7, 0.2], coop: [-4.6, 2.2, 1.2], shed: [2.6, -2.2, 0], museum: [2.0, -3.55, 0], bait: [-1.9, 1.1, 0], kai: [3.9, 1.75, 0], vet: [0.2, 1.0, 0.4] };
const STAND = { ranger: [-2.2, 0.8, 0], coop: [0, -3.0, 0], shed: [2.0, -1.6, -0.3], museum: [3.1, -0.4, -0.7], bait: [-3.4, 1.6, 0.6], kai: [2.6, 1.6, -0.8] };
const seatOf = (map, id) => { const a = map[id]; return a ? { ...inHall(a[0], a[1]), yaw: YAW + a[2] } : null; };
const gathered = () => day(STORM.meet) && !did('meeting') && G.hour > 7.4 && G.hour < 11;
function where(id) {
  const n = stage(); if (n >= 1 && n <= 3) { if (id === 'bait' && !did('mickin')) return C.bell && C.mick && C.mick.visible ? micksPlace() : { ...inHall(0, -20), y: -30, yaw: 0 }; if (id === 'ranger' && C.bell) return { x: AT.bell.x + 1.5, z: AT.bell.z - 0.6, y: heightAt(AT.bell.x + 1.5, AT.bell.z - 0.6), yaw: -1.2 }; return seatOf(SEATS, id); }
  if (n === 4) { if (id === 'ranger' && C.ride) return raysPlace(); if (id === 'coop') { const p = PLACES.coop; return { x: p.x + p.d / 2 + 0.85, y: FLOOD + 0.16, z: p.z, yaw: YAW }; } return null; }
  if (gathered()) return seatOf(STAND, id);
  if (id === 'coop' && day(STORM.flood) && did('flooded') && G.hour < 18.5) return { x: -224.2, z: 233, y: heightAt(-224.2, 233), yaw: 0.3 };
  return null;
}

/* ---------- days 90 and 91 ---------- */
function named(n) { const q = s(); q.town = n; mark(q, 'named', G.day); scene('named_t', () => { jot('town'); banner(n.toUpperCase(), 'is our town\'s name now!'); sfx('levelup'); addXP(40); setTimeout(() => scene('jobs', () => { jot('jobs'); letGo(); saveGame(); }), 2600); }); }
function meeting() {
  if (!mark(s(), 'meeting', G.day)) return; const g = T.folk.coop && T.folk.coop.g; hold(g ? { x: g.position.x, y: g.position.y + 1.4, z: g.position.z } : null);
  scene('meeting', () => scene('naming', () => showChoice('🪧 What is the town called?', [...NAMES.towns.map(n => [n, '', () => named(n)]), ['✏️ Something else', '', () => showAsk('🪧 What is the town called?', NAMES.towns[0], named)]], true)));
}

/* ---------- the jobs ---------- */
const working = () => !R.noStory && did('meeting') && !stage() && (G.day === STORM.meet || G.day === STORM.ready && G.hour < STORM.inside), left = () => jobsLeft(st(), !!G.boat);
const jobAt = k => { const m = k.match(/^([a-z]+)(\d)$/); return m ? JOBS[m[1]].at[+m[2]] : END_AT.tie; };
function doJob(k) {
  const t = st(), kind = k.replace(/\d/, ''); t.jobs[k] = G.day; later(0.25); addXP(12); sfx(kind === 'water' ? 'splash' : kind === 'shut' ? 'chop' : 'thunk'); show();
  const n = left().length; if (!n) ready(); else hint((kind === 'sand' ? 'That sandbag weighs more than Scout!' : kind === 'water' ? 'The drum is full of clean water.' : 'The shutters are up. The wind can\'t get in now.') + '<br>' + n + ' to go.', 3);
}
function ready() { if (!mark(s(), 'allready', G.day)) return; sfx('quest'); addXP(60); toast('🧰 <b>All the jobs are done!</b> The town is ready for the storm.', 'ok', 7000); }
/** up the creek with it. mine: you did it yourself */
function tieUp(mine) { const t = st(); if (!G.boat || t.tied) return; t.tied = mine ? G.day : -1; setBoat(G.boat.kind, { x: END_AT.tie.x, z: END_AT.tie.z, yaw: 0.4 }); }
function tieAct() { fade(() => { tieUp(true); later(1); put({ x: -222, z: 222, yaw: Math.PI }); }, () => scene('tied', () => { addXP(30); if (!left().length) ready(); saveGame(); })); }

/* ---------- day 92: in you come ---------- */
/** wherever you are. fetched: Ray had to come and get you */
function enter(fetched) {
  const t = st(); if (t.in || C.busy) return; C.busy = true; const go = () => fade(() => { R.clearToasts(); t.in = 1; if (!did('meeting')) { mark(s(), 'meeting', G.day); s().town = s().town || NAMES.towns[0]; } if (G.day === STORM.ready && G.hour < STORM.inside) until(STORM.inside); tieUp(false); R.dive = false; put({ ...inHall(0, 3.4), yaw: YAW }); G.p.y = C.y; doors(); }, () => { C.busy = false; night(); });
  if (fetched) scene('fetched', go); else go();
}
/** the first night: everybody is here but Mick. It starts again from the top if you load a save in the middle of it */
function night() {
  if (C.night) return; C.night = true; saveGame(); const h = helps(s()), how = mickHome(s()), g = T.folk.coop && T.folk.coop.g; hold(g && { x: g.position.x, y: g.position.y + 1.4, z: g.position.z });
  const home = () => { mark(s(), 'mickin', G.day); s().is.mickhow = how === 'bell' ? 1 : how === 'bend' ? 2 : 3; put({ ...inHall(0.4, 2.2), yaw: YAW }); G.p.y = C.y; }, last = () => { letGo(); hold({ ...inHall(SEATS.bait[0], SEATS.bait[1], 1.4) }); scene(did('letter') ? 'mickin_tess' : 'mickin_book', () => scene('settle', () => { letGo(); st().in = 2; C.night = false; jot('hall'); addXP(80); saveGame(); })); };
  const bell = () => scene('bellask', () => fade(() => { letGo(); put({ x: AT.bell.x + 1.3, z: AT.bell.z + 1.7, yaw: 0.65, pitch: 0.05 }); C.bell = { n: 0, t: 0, quiet: 0, k: 0 }; micksBoat(true); doors(); }, () => hint('Ring the bell! Press <b>E</b>. Keep ringing.', 6)));
  C.home = () => fade(() => { C.bell = null; micksBoat(false); home(); doors(); }, last);
  scene('hall', () => { const then = how === 'bell' ? bell : () => fade(home, last); if (h.legend) scene('bend', then); else if (how === 'radio') scene('jotalks', then); else then(); });
}
/* ringing him home: every ring brings the light a bit nearer. There is no way to do it wrong */
const RINGS = 8, FROM = { x: -322, z: 172 }, TO = { x: -226.2, z: 206 };
const micksPlace = () => { const b = C.mick.position, y = C.mick.rotation.y; return { x: b.x + Math.sin(y) * 0.9, y: b.y + 0.12, z: b.z + Math.cos(y) * 0.9, yaw: y + Math.PI };   /* (the boats point along -z) */ };
function micksBoat(on) {
  if (on && !C.mick) { C.mick = tinnyModel(); C.mick.userData.power(15); C.mick.rotation.order = 'YXZ'; const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), litMat({ color: 0xffe0a0, emissive: 0xffc060, emissiveIntensity: 2.4 })); l.position.set(0, 1.25, -1.2); C.mick.add(l); R.scene.add(C.mick); C.glow = { x: 0, y: 0, z: 0 }; }
  if (C.mick) C.mick.visible = !!on; const i = C.glow ? R.lamps.indexOf(C.glow) : -1; if (on && i < 0) R.lamps.push(C.glow); if (!on && i >= 0) R.lamps.splice(i, 1);
}
R.bellRung = () => { const b = C.bell; if (!b) return false; if (b.done || R.t - b.t < 0.55) return true; b.t = R.t; b.n++; b.quiet = 0; R.shake = 0.06; if (b.n === 3) hint('There! A light!', 2.5); if (b.n >= RINGS) { b.done = true; setTimeout(() => { hold({ x: TO.x, y: 1.6, z: TO.z }); scene('bellseen', () => { letGo(); C.home(); }); }, 2200); } return 'dong'; };
function bellStep(dt, live) {
  const b = C.bell; b.k += (Math.min(1, b.n / RINGS) - b.k) * Math.min(1, dt * 0.9); const k = b.k, x = FROM.x + (TO.x - FROM.x) * k, z = FROM.z + (TO.z - FROM.z) * k, y = seaLevel() + 0.05 + Math.sin(R.t * 2.1) * 0.13;
  C.mick.position.set(x, y, z); C.mick.rotation.set(Math.sin(R.t * 1.9) * 0.08, Math.atan2(TO.x - FROM.x, TO.z - FROM.z) + Math.PI, Math.sin(R.t * 1.6) * 0.1); Object.assign(C.glow, { x, y: y + 1.6, z }); const q = T.folk.bait; if (q && q.g && q.away) { const a = micksPlace(); q.g.position.set(a.x, a.y, a.z); q.g.rotation.y = a.yaw; }
  if (!live || b.done) return; if ((b.quiet += dt) > 14) { hint('Ray takes a turn. DONG!', 2.5); b.t = 0; const o = POIS.find(q => q.id === 'bell'); if (o) o.act(); }
  if (far(AT.bell.x, AT.bell.z) > 9) { put({ x: AT.bell.x + 1.3, z: AT.bell.z + 1.7, yaw: 0.65 }); hint('RAY: Stay by the bell, kiddo!', 3); }
}

/* ---------- in the hall ---------- */
const HERE = { ranger: 'h_ray', coop: 'h_jo', shed: 'h_nev', museum: 'h_mags', bait: 'h_mick' };
/** the first time they have something to say; after that they say a bit of it again */
function chat(key) { const w = SCENES[key]; if (mark(s(), key, G.day)) { scene(key, () => addXP(10)); return true; } showDialog([w.say[(G.day + (C.said = (C.said || 0) + 1)) % w.say.length].replace('{name}', s().name)]); return true; }
const settled = () => stage() === 2 || stage() === 3;
function talk(id, go, shop) {
  if (id === 'ranger' && day(STORM.swirl) && mark(s(), 'swirl', G.day)) return go('swirl', () => jot('swirl'));
  if (settled() && HERE[id]) return chat(HERE[id]);
  if (id === 'coop' && (day(STORM.meet) || day(STORM.ready)) && !did('meeting')) { meeting(); return true; }
  if (id === 'coop' && (day(STORM.flood) || day(STORM.clean)) && did('flooded') && !did('clean') && mark(s(), 'cleanask', G.day)) return go('clean', () => { if (G.day === STORM.clean) shop(); });
  if (id === 'coop' && day(STORM.flood) && did('flooded')) { showDialog(['JO: ' + (did('clean') ? 'The shop opens again tomorrow. Everything is still a bit wet.' : 'Can you pick up some of the mess in the street? Thank you!')]); return true; }
  return false;
}
function kai() { if (settled()) return chat('h_kai'); if (gathered()) { showDialog(['KAI: Shh! Jo is talking. She\'s my grandma. She can hear EVERYTHING.']); return true; } return false; }
function bed() {
  const first = G.day === STORM.ready, p = G.p; fade(() => { if (first) until(8); else later((STORM.flood - G.day) * 24 + 8.6 - G.hour); p.rest = p.stam = 100; p.food = Math.max(p.food, 85); p.water = Math.max(p.water, 85); p.hp = Math.min(p.maxHp, p.hp + 40); put({ ...inHall(4.6, -3.4), yaw: -YAW - 0.6 }); p.y = C.y; st().in = first ? 3 : 4; }, () => { saveGame(); if (first) { sfx('thunder'); scene('blow'); } else scene('after', () => startRide()); }, 1100);
}
const lookOut = () => scene(G.day === STORM.blow && mark(s(), 'windowkai', G.day) ? 'windowkai' : 'window');
R.mayorAt = () => { const n = stage(); if (n >= 1 && n <= 3) return { ...inHall(-2.4, -4.35, 0.905), yaw: YAW }; return gathered() ? { ...inHall(-1.1, -0.9, 0.78), yaw: YAW } : null; };
R.mayorSays = () => settled() && (scene('mayorhat'), true);
R.noSleep = dropped => { if (R.noStory || G.day < STORM.ready || G.day > STORM.blow || G.day === STORM.ready && G.hour < 12) return false; if (stage()) return true; if (dropped || G.hour > STORM.call) enter(true); else hint('Not tonight. Everybody is going to the hall.', 3.5); return true; };

/* ---------- day 94: down the main street by boat ---------- */
const WAY = [[-256, 252], [-252, 252], [-248, 252], [-244, 254], [-240, 258], [-236, 261.8], [-232, 261.8], [-228, 260], [-226.4, 256], [-225, 250.5], [-225, 238.5], [-225, 229], [-223.6, 226.4], [-222.6, 230], [-223.4, 238], [-223.6, 247], [-224, 255], [-226, 259], [-228.4, 263], [-230, 267], [-230, 278], [-232, 283], [-232, 287], [-231, 291], [-231, 298], [-234, 302], [-237.6, 305.6]];
const FLOOD = 4.24, SPEED = 3.3; let ROUTE = null;
function route() { if (ROUTE) return ROUTE; const at = [0]; for (let i = 1; i < WAY.length; i++) at.push(at[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1])); return ROUTE = { at, len: at[at.length - 1] }; }
function along(d) { const r = route(), k = Math.max(0, Math.min(r.len, d)); let i = 1; while (i < WAY.length - 1 && r.at[i] < k) i++; const a = WAY[i - 1], b = WAY[i], t = (k - r.at[i - 1]) / (r.at[i] - r.at[i - 1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
/** the way, with its corners rounded off */
function onWay(d) { const a = along(d - 1.8), b = along(d), c = along(d + 1.8); return { x: (a[0] + b[0] * 2 + c[0]) / 4, z: (a[1] + b[1] * 2 + c[1]) / 4, yaw: Math.atan2(c[0] - a[0], c[1] - a[1]) }; }
/* how far along each stop is: the waypoint it is at */
const STOPS = () => { const at = route().at, h = helps(s()), p = PLACES; return [
  { d: at[11], id: 'ridejo', look: { x: p.coop.x + 3.2, y: p.coop.y + 2.3, z: p.coop.z } },
  { d: at[14], id: h.boat ? 'ridepiano' : 'ridenev', look: h.boat ? { x: -217.4, y: FLOOD + 1.2, z: 243 } : { x: p.shed.x - 5, y: p.shed.y + 1.4, z: p.shed.z } },
  { d: at[15] - 0.6, duck: 1 },
  { d: at[17], id: 'ridemags', look: { x: p.museum.x + 2.6, y: p.museum.y + 1.5, z: p.museum.z } },
  { d: at[26] - 0.4, id: h.ranger ? 'ridetrevor2' : 'ridetrevor', look: { x: END_AT.green.x, y: 4.7, z: END_AT.green.z - 1 } }]; };
const raysPlace = () => { const b = C.boat, y = b.rotation.y; return { x: b.position.x + Math.sin(y) * 0.5, y: b.position.y + (b.userData.deck || 0.12), z: b.position.z + Math.cos(y) * 0.5, yaw: y + Math.PI }; };
function startRide() {
  fade(() => {
    letGo(); R.clearToasts(); if (!C.boat) { C.boat = consoleModel(); C.boat.userData.power(60); C.boat.rotation.order = 'YXZ'; R.scene.add(C.boat); } C.boat.visible = true;
    if (!C.crate) { const p = PLACES.coop; C.crate = crate(); C.crate.position.set(p.x + p.d / 2 + 0.85, FLOOD - 0.60, p.z); C.crate.rotation.y = YAW; R.scene.add(C.crate); }
    if (helps(s()).boat && !C.reefer) { C.reefer = reefBoatModel(); const m = piano(); m.position.set(0, C.reefer.userData.deck + 0.02, 1.7); m.rotation.y = Math.PI; C.reefer.add(m); R.scene.add(C.reefer); }
    R.flood = FLOOD; C.ride = { d: 0, v: 0, stops: STOPS(), duck: 0, wait: false, eye: 1.3 }; R.ride = drive; R.handsOff = true; const a = onWay(0); G.p.yaw = a.yaw + Math.PI; G.p.pitch = 0; doors(); drive(0);
  }, () => { hint('Look around with the <b>mouse</b>.', 4); });
}
function drive(dt) {
  const r = C.ride, b = C.boat, p = G.p, t = r.stops[0]; if (!r) return; const togo = t ? t.d - r.d : 0, want = r.wait || !t ? 0 : t.duck ? SPEED : Math.min(SPEED, 0.35 + togo * 0.8);
  r.v += (want - r.v) * Math.min(1, dt * 1.6); r.d += r.v * dt; const a = onWay(r.d), y = R.flood + 0.05 + Math.sin(R.t * 1.3) * 0.025, turn = Math.atan2(Math.sin(a.yaw - (r.yaw === undefined ? a.yaw : r.yaw)), Math.cos(a.yaw - (r.yaw === undefined ? a.yaw : r.yaw)));
  r.yaw = a.yaw; b.position.set(a.x, y, a.z); b.rotation.set(Math.sin(R.t) * 0.012 + r.v * 0.006, a.yaw + Math.PI, Math.sin(R.t * 0.8) * 0.02); if (b.userData.prop) b.userData.prop.rotation.z += r.v * dt * 9;
  p.yaw += turn; if (r.turn > 0) { r.turn -= dt; const k = Math.min(1, dt * 3), to = a.yaw + Math.PI - p.yaw; p.yaw += Math.atan2(Math.sin(to), Math.cos(to)) * k; p.pitch *= 1 - k; }   /* after a stop, look ahead again */
  r.duck = Math.max(0, r.duck - dt); r.eye += ((r.duck > 0 ? 0.85 : 1.3) - r.eye) * Math.min(1, dt * 5);
  const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw); p.x = a.x + sn * 1.55 + cs * 0.35; p.z = a.z + cs * 1.55 - sn * 0.35; p.y = y; p.vy = 0; R.ground = y; R.swim = false; const c = R.camera; c.position.set(p.x, y + 0.2 + r.eye, p.z); c.rotation.set(p.pitch, p.yaw, 0);
  if (r.v > 1 && Math.random() < dt * 10) puff(a.x - sn * 2.6, R.flood + 0.04, a.z - cs * 2.6, 0xd8c8a8, 2, { size: 0.2, speed: 0.7, up: 0.5 });
  if (R.cinematic && !r.wait || r.wait || !t || togo > (t.duck ? 0 : 0.5)) return;
  r.stops.shift(); if (t.duck) { r.duck = 1.7; hint(SCENES.flags[0], 2.2); sfx('flap'); return; } r.wait = true; hold(t.look); setTimeout(() => scene(t.id, () => { if (r.stops.length) { letGo(); r.wait = false; r.turn = 1.4; } else scene('rideend', endRide); }), 900);
}
function endRide() {
  fade(() => { letGo(); dry(); G.hour = Math.max(G.hour, 12); if (G.boat && st().tied) setBoat(G.boat.kind, MOORING); put({ x: -223, z: 238, yaw: 0.3 }); mark(s(), 'flooded', G.day); st().in = 0; }, () => { jot('flood'); addXP(120); banner('CYCLONE ' + NAMES.cyclone.toUpperCase() + ' HAS GONE', 'Everybody is safe'); toast('🎣 The creeks are brown. The <b>river mouth</b> and the <b>beach</b> are full of fish.', 'tip', 11000); if (G.boat) toast('🚤 Nev has brought your boat back to the jetty.', 'ok', 8000); saveGame(); });
}
/** the water goes back where it belongs */
function dry() { R.flood = 0; R.ride = null; R.handsOff = false; C.ride = null; if (C.boat) C.boat.visible = false; }

/* ---------- picking it all up ---------- */
const JUNKED = ['A palm leaf. It is taller than Ray!', 'A bit of somebody\'s roof. They will want that back.', 'A chair! It flew here all by itself.', 'Some good planks. Nev can use them.', 'The bin! It has been on a long trip.', 'The flags. They are wet, but they still flap.'];
const messy = () => !R.noStory && did('flooded') && !did('clean') && G.day >= STORM.flood && G.day <= BROWN.to, junkLeft = () => JUNK_AT.map((_, i) => i).filter(i => !st().junk[i]);
function pickUp(i) { st().junk[i] = G.day; sfx('pickup'); addXP(8); const n = junkLeft().length; hint(JUNKED[i] + (n ? '<br>' + n + ' to go.' : ''), 3); if (n) return; mark(s(), 'clean', G.day); setTimeout(() => scene('cleandone', () => { jot('clean'); addXP(60); saveGame(); }), 1500); }

/* ---------- once a second, and on a new day ---------- */
const radio = (k, words, ms = 11000) => { if (!mark(s(), k, G.day)) return; sfx('radio'); toast('📻 ' + words, 'tip', ms); };
function slow() {
  const h = G.hour; if (stage()) return;
  if (day(STORM.swirl) && h > 6.3 && h < 20) radio('r_swirl', '<b>RAY:</b> Kiddo, come and see me. There\'s something on my weather map.');
  if (day(STORM.meet) && h > 6.3 && h < 17 && !did('meeting')) radio('r_meet', '<b>JO:</b> A cyclone is coming. Meeting at the hall, behind the museum. It\'s at eight.');
  if (gathered() && inside(0.4)) { meeting(); return; }
  if (day(STORM.ready)) {
    if (h > 6.3) radio('r_ready', '<b>RAY:</b> Cyclone ' + NAMES.cyclone + ' gets here tonight. Everybody to the hall by seven, please.');
    if (h > 6.5 && h < 13 && helps(s()).comps && !st().kai && left().length > 2 && far(-222, 235) < 45) { mark(s(), 'kaijobs', G.day); scene('kaijobs', () => { kaiHelps(st(), G.day); show(); addXP(20); if (!left().length) ready(); }); return; }
    if (h > STORM.call) radio('r_in', '<b>JO:</b> Everybody to the hall. NOW, please.');
    if (h > STORM.call && inside(0.4)) { enter(false); return; }
  }
  if (C.trevor && trevorHere() && far(END_AT.green.x, END_AT.green.z) < 9.5) { hint('Trevor opens one eye. You tiptoe away, very fast.', 4); sfx('growl'); put({ x: -233, z: 300, yaw: 2.6 }); }
}
function newDay() {
  if (G.day > STORM.meet && !did('meeting')) { mark(s(), 'meeting', G.day); if (!s().town) { s().town = NAMES.towns[0]; jot('town'); toast('🪧 The meeting picked a name for the town. It is <b>' + s().town + '</b> now.', 'tip', 10000); } }
  if (G.day > STORM.blow && !stage() && !did('flooded')) { mark(s(), 'flooded', G.day); mark(s(), 'mickin', G.day); if (st().tied && G.boat) setBoat(G.boat.kind, MOORING); toast('🌀 You slept right through Cyclone ' + NAMES.cyclone + '. Nobody knows how. Everybody is safe.', 'tip', 12000); }   // (it can only happen when the days are skipped)
}
const doorAt = { x: H.x + D2 + 2, z: H.z };
function goal() {
  if (day(STORM.meet) && !did('meeting') && G.hour > 6) return ['meeting', G.hour < 11 ? doorAt : PLACES.coop];
  if (C.bell) return ['bell', AT.bell]; if (settled()) return ['settle', null]; if (day(STORM.ready) && G.hour > STORM.call && !stage()) return ['tohall', doorAt];
  if (working() && left().length) return ['ready', jobAt(left()[0])]; if (messy() && G.day <= STORM.clean) return ['clean', (([x, z]) => ({ x, z }))(JUNK_AT[junkLeft()[0]])]; return null;
}
/** what {left} says in the line at the top */
const leftNow = R.leftNow = () => { const n = messy() ? junkLeft().length : R.noStory || !s().storm ? 0 : left().length; return n; };
const marks = () => R.noStory ? [] : [...(working() ? left().map(k => [k === 'boat' ? '⚓' : '🧰', jobAt(k).x, jobAt(k).z]) : []), ...(day(STORM.meet) || day(STORM.ready) ? [['🏠', H.x, H.z]] : [])];

/* ---------- building it ---------- */
const trevorHere = () => stage() === 4 || day(STORM.flood) && did('flooded') && G.hour < 17.5;
function doors() { const shut = stage() >= 1 && stage() <= 3 && !C.bell; if (!C.door) return; C.doorBox.off = !shut; C.shutIn = shut; }
/** the bags, the drums and the shutters, as far as they are done */
function show() {
  const t = s().storm, on = !!t && !R.noStory && G.day >= STORM.meet && G.day <= STORM.clean, has = k => on && !!t.jobs[k];
  C.bags.forEach((m, i) => { m.visible = has('sand' + i); }); C.drums.forEach((q, i) => { const here = on && did('meeting'); q[0].visible = here && !has('water' + i); q[1].visible = has('water' + i); q[2].off = !here; });
  C.shut.visible = has('shut0'); C.hall.userData.shut[0].visible = has('shut1'); C.hall.userData.shut[1].visible = has('shut2');
}
function build(scn) {
  let y = -9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = Math.max(y, heightAt(H.x + a * D2, H.z + b * W2)); C.y = y + 0.1; const g = C.hall = hall(); g.position.set(H.x, C.y, H.z); g.rotation.y = YAW; scn.add(g); C.door = g.userData.door;
  DECKS.push({ x0: H.x - D2, x1: H.x + D2 + 0.2, z0: H.z - W2, z1: H.z + W2, y: C.y }); for (const [x, z] of HALL_LAMPS) R.lamps.push(inHall(x, z, 2.35));
  const wall = (x, z, w, d) => { const a = inHall(x, z); return addCollider({ x: a.x, z: a.z, hw: d / 2, hd: w / 2 }); }, side = (W2 - HALL.door / 2) / 2, mid = HALL.door / 2 + side;   // (turned a quarter: what is wide in the model goes along z)
  wall(0, -D2, HALL.w, 0.2); for (const k of [-1, 1]) { wall(k * W2, 0, 0.2, HALL.d); wall(k * mid, D2, side * 2, 0.2); } C.doorBox = wall(0, D2, HALL.door, 0.2); C.doorBox.off = true;
  wall(-1.1, -0.9, 3.6, 1.0); wall(3.9, 2.6, 0.9, 0.9); wall(-5.6, 2.2, 0.8, 1.7); wall(-4.6, -4.4, 1.1, 0.8); wall(-2.4, -4.35, 1.3, 0.6); wall(2.0, -4.3, 0.6, 0.45);
  const put3 = (m, x, y3, z, yaw = 0) => { m.position.set(x, y3, z); m.rotation.y = yaw; scn.add(m); return m; }, K = END_AT.tank; put3(rainTank(), K.x, heightAt(K.x, K.z) - 0.03, K.z, YAW); addCollider({ x: K.x, z: K.z, r: 1.0 });
  C.bags = JOBS.sand.at.map(a => put3(sandbags(2.6), a.x, heightAt(a.x, a.z), a.z, a.yaw)); C.drums = JOBS.water.at.map(a => { const h = heightAt(a.x, a.z), c = addCollider({ x: a.x, z: a.z, r: 0.33 }); c.off = true; return [put3(waterDrum(false), a.x, h, a.z), put3(waterDrum(true), a.x, h, a.z), c]; });
  C.shut = put3(shutter(1.6), H.x, C.y + HALL.sill - 0.05, H.z + W2 + 0.09);
  { const a = END_AT.green, say = priceTag('BOWLING GREEN', 'No running. No dogs. No crocs', 1.5, 0.5, '#fff'); C.green = bowlingGreen(say); C.gy = heightAt(a.x, a.z) + 0.25; put3(C.green, a.x, C.gy, a.z, Math.PI); const f = C.green.userData; DECKS.push({ x0: a.x - f.half, x1: a.x + f.half, z0: a.z - f.half, z1: a.z + f.half, y: C.gy + f.top }); }
  C.junk = JUNK_AT.map(([x, z], i) => { const m = put3(junk(i), x, heightAt(x, z) + 0.01, z, i * 1.3); m.visible = false; return m; });
  const poi = o => POIS.push(o);
  for (const k in JOBS) JOBS[k].at.forEach((a, i) => poi({ id: k + i, x: a.x, y: heightAt(a.x, a.z) + (k === 'shut' ? 1.7 : 0.5), z: a.z, reach: 3.4, tall: 0.6, on: () => working() && !talking() && !st().jobs[k + i], label: JOBS[k].do, act: () => doJob(k + i) }));
  poi({ id: 'tie', x: END_AT.tie.x, y: 0.4, z: END_AT.tie.z, reach: 5, boat: 16, on: () => working() && !!G.boat && !st().tied && Math.hypot(G.boat.x - END_AT.tie.x, G.boat.z - END_AT.tie.z) < 16, label: 'Tie your boat to the mangroves', act: tieAct });
  { const a = inHall(5.6, -4.2); poi({ id: 'bluebed', x: a.x, y: C.y + 0.3, z: a.z, reach: 3, tall: 0.3, on: settled, label: () => G.day === STORM.ready ? 'Go to bed' : 'Sleep until it has gone past', act: bed }); }
  { const a = inHall(0, 5); poi({ id: 'halldoor', x: a.x, y: C.y + 1.1, z: a.z, reach: 2.6, tall: 0.5, on: settled, label: 'Open the door', act: () => scene('nodoor') }); }
  { const a = inHall(-4.1, 5); poi({ id: 'hallwindow', x: a.x, y: C.y + 1.4, z: a.z, reach: 3, tall: 0.4, on: settled, label: 'Look out of the window', act: lookOut }); }
  poi(C.vet = { id: 'hallvet', x: 0, y: -50, z: 0, reach: 3, tall: 0.8, on: settled, label: 'Talk to the vet', act: () => chat('h_vet') });
  JUNK_AT.forEach(([x, z], i) => poi({ id: 'junk' + i, x, y: heightAt(x, z) + 0.3, z, reach: 3.6, tall: 0.3, on: () => messy() && !st().junk[i], label: 'Pick this up', act: () => pickUp(i) }));
}

/* ---------- every frame ---------- */
const good = R.goodness; R.goodness = f => good(f) * (R.noStory ? 1 : brown(G.day, spotAt(f.x, f.z)));   // (the river after the flood)
function step(dt, live) {
  const n = stage(), t = s().storm, near = far(H.x, H.z) < 160; if (!R.noStory) { const w = stormSky(G.day, G.hour); if (w) { if (w === 'storm' && G.weather !== w && G.day === STORM.ready && !n) { toast('⛈️ The wind is getting stronger.', 'warn'); sfx('thunder'); } G.weather = w; G.weatherHrs = Math.max(G.weatherHrs, 0.5); } }
  R.gale = R.noStory ? 0 : gale(G.day, G.hour); R.waits = n > 0 || !!(R.partyWaits && R.partyWaits()); R.indoors = inside() && !R.ride && G.p.y > C.y - 0.5; if (R.indoors) R.sheltered = true;
  C.hall.visible = near; C.green.visible = far(END_AT.green.x, END_AT.green.z) < 170; if (n !== C.was || C.shown !== G.day || live && Math.random() < dt) { C.was = n; C.shown = G.day; show(); doors(); if (n < 4 && R.ride) dry(); } if (C.reefer) C.reefer.visible = n === 4 && !!C.ride; if (C.crate) C.crate.visible = n === 4 && !!C.ride;
  C.swing += ((C.shutIn ? 0 : -1.9) - C.swing) * Math.min(1, dt * 4); C.door.rotation.y = C.swing;
  const crowd = n >= 1 && n <= 3; if (crowd || gathered()) { const a = seatOf(crowd ? SEATS : STAND, 'kai'); N.kaiAt = a; C.kai = true; if (P.kai && P.kai.g.visible) P.kai.g.position.set(a.x, a.y, a.z); } else if (C.kai) { C.kai = false; N.kaiAt = null; }
  if (P.vet && crowd) { const a = seatOf(SEATS, 'vet'); P.vet.g.visible = near; P.vet.g.position.set(a.x, a.y, a.z); P.vet.g.rotation.y = a.yaw; Object.assign(C.vet, { x: a.x, y: a.y + 0.7, z: a.z }); if (near) P.vet.step(dt); }
  if (crowd && SCOUT.m) { SCOUT.loft = { ...inHall(-0.6, -0.95), yaw: YAW + 0.4 }; C.scout = true; } else if (C.scout) { C.scout = false; SCOUT.loft = null; moveScout({ x: -224, z: 236 }); }
  if (trevorHere()) { if (!C.trevor) { C.trevor = {}; loadWildlife(['Croc']).then(() => { const m = wildlife('Croc'); if (!m) return; m.g.position.set(END_AT.green.x + 0.4, C.gy + C.green.userData.top, END_AT.green.z - 0.8); m.g.rotation.y = 2.2; R.scene.add(m.g); C.trevor = m; }); } if (C.trevor.g) { C.trevor.g.visible = C.green.visible; if (C.trevor.g.visible) C.trevor.step(dt * 0.4, 0); } } else if (C.trevor && C.trevor.g) C.trevor.g.visible = false;
  if (C.reefer && C.reefer.visible) { C.reefer.position.set(-217.6, FLOOD + 0.05 + Math.sin(R.t * 0.9) * 0.02, 243); C.reefer.rotation.y = 0.04; }
  const mess = messy(); C.junk.forEach((m, i) => { m.visible = mess && near && !st().junk[i]; });
  if (C.bell) bellStep(dt, live); if (!live || R.noStory || !R.started) return;
  // the big moments wait until your hands are free, but not for ever
  if (n === 1 && !C.night && !C.busy && !talking()) night(); if (n === 4 && !C.ride && !talking() && !C.busy) { C.busy = true; scene('after', () => { C.busy = false; startRide(); }); }
  if (!n && !C.busy && !did('flooded') && (G.day === STORM.ready && G.hour >= STORM.inside || G.day === STORM.blow) && !R.panel && !R.cinematic && !R.sleeping && !(R.fish && G.day === STORM.ready && G.hour < STORM.inside + 0.8)) { if (s().trip) goHome(); else enter(true); }
}
MORE.unshift({ build, step, slow, day: newDay, first: talk, firstKai: kai, where, goal, marks });

export { C as CYCLONE_NOW, H as HALL_AT, inHall, inside as inTheHall, enter as enterHall, leftNow, stage as stormStage, WAY as FLOOD_WAY };
