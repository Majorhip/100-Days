// Taking visitors fishing in your own boat. Some mornings they wait on the jetty; you drive, choose the place and the lure, and they fish.
// When they hook something huge they give you the rod. Back at the jetty they pay (and pay for the fuel, if anybody caught a fish).
// The rules are in src/game/charter.js; the pay, the people and the words in src/data/charter.js.
// In the save: G.charter, the trip that is on now: { day, who, wish, fish: how many each has, got: the wished one, t: seconds fished, fuel: litres,
// left: you have been away from the jetty }, and G.charterDay, the last day you took anybody.
import { G, R } from '../state.js';
import { VISITORS, WORDS as W, TRIP } from '../data/charter.js';
import { seatsIn, visitorsOn, whoComes, wishOf, pays, nearer, howLong, extraFor, takes } from '../game/charter.js';
import { FISH } from '../data/fish.js';
import { FUEL } from '../data/shop.js';
import { HOUR_SECONDS } from '../core/constants.js';
import { JETTY } from '../data/coast.js';
import { fuelIn } from '../game/fleet.js';
import { fishLength } from '../game/fishing.js';
import { fishSeason } from '../game/season.js';
import { tideSpeed, tidePart } from '../game/tide.js';
import { person } from '../models/people.js';
import { POIS } from '../player/targeting.js';
import { addXP } from '../player/inventory.js';
import { strike } from '../player/fishing.js';
import { earn } from '../player/purse.js';
import { showChoice, showDialog, showMessage } from '../ui/panels.js';
import { hint, toast } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { saveGame } from '../save.js';
import { MOORING } from './jetty.js';
import { spotAt, holdAt } from './spots.js';
import { MORE, far, compDay } from './story.js';
import { talking, tripNow } from './tale.js';

const C = { folk: {}, at2: {}, need: [], at: [], help: null, dull: 0, asked: false, poi: null }, BY = Object.fromEntries(VISITORS.map(v => [v.id, v]));
/* where each of them is in the boat, from its middle: metres to the right and back. under way, and [fishing], if that is somewhere else: then they walk
   there when you stop. In the tinny there is a seat behind them: they sit on it under way, so you can see where you are going */
const PLACE = { tinny: [[-0.25, -1.25]], console: [[0.78, 1.5, 0.78, -0.95], [-0.78, 1.5, -0.78, -0.95], [0, 2.1, 0.78, 2.1]], reefer: [[0.9, 1.5], [-0.9, 1.5], [0.9, 0.5], [-0.9, 0.5], [-0.9, 3.4]] };
const SEAT = { back: 0.24, down: 0.17 };   // (how far back, and how much lower than a chair, the tinny's seat is)
const on = () => G.charter || null, kind = () => G.boat ? G.boat.kind : 'kayak', home = () => !!G.boat && Math.hypot(G.boat.x - MOORING.x, G.boat.z - MOORING.z) < 24;
const a = id => (/^[aeiou]/i.test(FISH[id].n) ? 'an ' : 'a ') + FISH[id].n, says = (id, t) => BY[id].n + ': ' + t, nice = id => BY[id].n[0] + BY[id].n.slice(1).toLowerCase();
/** nobody comes on a comp day, in a storm, when the cyclone is near, or on the last day */
const waiting = () => !on() && G.charterDay !== G.day && visitorsOn(G.day) && G.hour >= TRIP.there[0] && G.hour < TRIP.there[1] && G.weather !== 'storm' && !compDay() && !(G.day >= 89 && G.day <= 94) && G.day < 100 && !tripNow();
const crew = () => on() ? on().who : waiting() ? whoComes(G.day, seatsIn(kind()) || 1) : [];
const season = () => R.season || fishSeason(G.day);

/* ---------- on the jetty ---------- */
function meet() {
  const who = crew(), n = seatsIn(kind()); if (!who.length) return;
  const hello = says(who[0], BY[who[0]].hi), no = !G.boat || !home() ? W.noboat : !n ? W.kayak : !G.ticket ? W.ticket : null;
  if (no) { showDialog([hello, says(who[0], no)]); return; }
  const now = season(), wish = who.map((q, i) => wishOf(G.day, i, kind(), id => !now[id] || now[id].bite > 0.4)), lines = [hello]; if (who.length > 1) lines.push(says(who[0], W.friends.replace('{n}', who.length - 1))); who.forEach((id, i) => { if (wish[i]) lines.push(says(id, W.wish.replace('{fish}', a(wish[i])).replace('{extra}', extraFor(wish[i])))); }); if (!wish.some(Boolean)) lines.push(says(who[0], W.any));
  showDialog(lines, () => showChoice(W.ask, [['🚤 ' + W.yes, who.length > 1 ? who.length + ' visitors. They pay when you get back' : 'They pay when you get back', () => go(who, wish)], [W.no, '', () => { }]]));
}
function go(who, wish) {
  G.charter = { day: G.day, who, wish, fish: who.map(() => 0), got: who.map(() => 0), t: 0, fuel: 0, left: 0 }; G.charterDay = G.day; C.need = []; C.at = []; C.help = null; C.dull = 0; C.was = null; sfx('quest'); hint(W.go, 7); saveGame();
}

/* ---------- on the water ---------- */
/** what the water is like here, for them: as for you, with the lure you have on */
const here = () => { const x = G.boat.x, z = G.boat.z; return { spot: spotAt(x, z), hour: G.hour, tide: tideSpeed(G.day, G.hour), part: tidePart(G.day, G.hour), lure: G.tackle.lure, line: 'medium', season: season(), hold: (holdAt(x, z) || [1])[0] }; };
function theyFish(dt) {
  const c = on(); if (c.t >= TRIP.hours * HOUR_SECONDS) return; const s = here(); if (!s.spot) return; c.t += dt; const k = nearer(s, dt);
  c.who.forEach((id, i) => {
    if (C.need[i] === undefined) { C.need[i] = howLong(Math.random); C.at[i] = 0; } if ((C.at[i] += k) < C.need[i] || C.help || R.fish || R.panel) return;
    C.need[i] = howLong(Math.random); C.at[i] = 0; const fish = takes(s, c.got[i] ? null : c.wish[i], Math.random); if (!fish || !FISH[fish].cm) return; const cm = fishLength(fish, Math.random, s.season[fish]);
    if (fish === c.wish[i] && !c.got[i] || Math.random() < 0.12) { C.help = { i, id: fish, cm, lure: s.lure, t: 2 }; toast('😮 <b>' + BY[id].n + ':</b> ' + W.help, 'tip', 4000); sfx('bite'); return; }
    caught(i, fish);
  });
  if (k / dt * TRIP.wait < 0.35) { if ((C.dull += dt) > 25) { C.dull = -60; hint(W.slow, 6); } } else if (C.dull > 0) C.dull = 0;
  if (c.t >= TRIP.hours * HOUR_SECONDS) { sfx('quest'); toast('🌅 ' + W.done, 'tip', 9000); }
}
function caught(i, id) { const c = on(); c.fish[i]++; if (id === c.wish[i]) c.got[i] = 1; sfx('splash'); toast((id === c.wish[i] ? '⭐ ' : '🐟 ') + W.caught.replace('{name}', nice(c.who[i])).replace('{fish}', a(id)), 'ok', 3500); }
/** you have their rod: it never breaks, and it is their line and lure (f.guest, in src/player/fishing.js) */
function helpStep(dt) {
  const h = C.help; if (!h || h.f || R.panel || R.fish || (h.t -= dt) > 0) return; const b = R.boat.b; strike(b.x + Math.sin(b.yaw) * 14, b.z + Math.cos(b.yaw) * 14, h.lure, h.id, h.cm, 8); if (R.fish) { R.fish.guest = {}; h.f = R.fish; } else C.help = null;
}
/** the fishing tells us: true, if it was their fish */
function fish(what, f) {
  if (!f || !f.guest) return false; const c = on(), h = C.help; if (!c || !h) return true;
  if (what === 'caught') { caught(h.i, h.id); h.done = 1; }
  if (what === 'lost') toast('😮 <b>' + BY[c.who[h.i]].n + ':</b> ' + W.lost, 'tip', 4500);
  if (what !== 'caught' && what !== 'cast') C.help = null; return true;
}

/* ---------- home again ---------- */
function bill(c, withFuel) { const each = c.who.map((id, i) => pays(c.fish[i], c.got[i] ? c.wish[i] : null)), any = c.fish.some(n => n > 0), fuel = any && withFuel ? Math.round(c.fuel * FUEL) : 0; return { each, any, fuel, total: each.reduce((n, q) => n + q, 0) + fuel }; }
function finish() {
  const c = on(), b = bill(c, true), top = c.fish.indexOf(Math.max(...c.fish)), v = BY[c.who[top]]; G.charter = null; C.help = null; G.stats.trips = (G.stats.trips || 0) + 1; earn(b.total); addXP(20 + 5 * Math.min(12, c.fish.reduce((n, q) => n + q, 0))); saveGame();
  showDialog([says(v.id, b.any ? v.some : v.none)], () => showMessage(b.any ? '💰 You earned $' + b.total : 'No fish, no pay', c.who.map((id, i) => '<p><b>' + nice(id) + '</b>: ' + (c.fish[i] ? c.fish[i] + ' fish, $' + b.each[i] : 'no fish, $0') + (c.got[i] ? ' ⭐ ' + FISH[c.wish[i]].n : '') + '</p>').join('') + (b.fuel ? '<p>⛽ For your fuel: $' + b.fuel + '</p>' : '') + (b.any ? '' : '<p>Next time, try another place or another lure.</p>')));
}
/** you didn't bring them back: they pay for their fish, but not for the fuel */
function late() { const b = bill(on(), false); G.charter = null; C.help = null; earn(b.total); toast('🌙 ' + W.late + (b.total ? ' They paid you <b>$' + b.total + '</b>.' : ''), 'tip', 9000); saveGame(); }
function back() {
  const c = on(); if (c.t >= TRIP.hours * HOUR_SECONDS) { finish(); return; } if (C.asked) return; C.asked = true;
  showChoice('Finish the trip?', [['Yes, everybody out', 'They pay you now', finish], ['No, keep fishing', '', () => { }]]);
}

/* ---------- every frame ---------- */
/** on the jetty there is only ever ONE of them, so the town doesn't get crowded: the friends are there when you go */
function show(dt) {
  const c = on(), who = c ? c.who : crew().slice(0, 1), near = far(MOORING.x, MOORING.z) < 90 || !!c; for (const id in C.folk) if (!near || !who.includes(id)) C.folk[id].g.visible = false; if (!near) return;
  const b = c && R.boat && R.boat.b, spots = PLACE[kind()] || PLACE.tinny;
  who.forEach((id, i) => {
    let q = C.folk[id]; if (!q) { q = person(BY[id].who); if (!q) return; C.folk[id] = q; R.scene.add(q.g); } const g = q.g; g.visible = true;
    if (b) {
      const s = spots[i % spots.length], fishes = !home() && Math.abs(b.u) < 1 && c.t < TRIP.hours * HOUR_SECONDS, [x, z] = fishes && s.length > 2 ? s.slice(2) : s, a = C.at2[id] = C.at2[id] || { x, z, yaw: 0, sat: 0, back: 0 }, dx = x - a.x, dz = z - a.z, far = Math.hypot(dx, dz), go = Math.min(far, dt * 1.1);
      if (far > 0.01) { a.x += dx / far * go; a.z += dz / far * go; } const walks = far > 0.05, side = a.x < 0 ? -1 : 1, front = a.z < -0.3, sits = kind() === 'tinny' && !fishes, to = walks ? Math.atan2(dx, dz) : sits ? Math.PI : side * (front ? 2 : 1.2); a.yaw += Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw)) * Math.min(1, dt * 5);
      if (sits !== !!a.sat) { a.sat = sits ? 1 : 0; q.play(sits ? 'SitDown' : 'SitUp', { once: true }); } a.back += (a.sat - a.back) * Math.min(1, dt * 3); q.still(sits ? 'Sit' : fishes ? 'Rod' : 'Idle'); q.walks(fishes ? 'RodWalk' : null); if (fishes && !walks && !q.doing() && Math.random() < dt * 0.05) q.play('Cast', { once: true });
      const k = a.back, bx = a.x, bz = a.z + SEAT.back * k, cs = Math.cos(b.yaw), sn = Math.sin(b.yaw); g.position.set(b.x + cs * bx + sn * bz, R.boatModel.position.y + (R.boatModel.userData.deck || 0.12) - SEAT.down * k, b.z - sn * bx + cs * bz); g.rotation.y = b.yaw + a.yaw; q.step(dt, walks ? 1.1 : 0); return;
    }
    else { delete C.at2[id]; q.still('Idle'); q.walks(null); g.position.set(JETTY.x + (i % 2 ? -0.45 : 0.4), JETTY.deck, MOORING.z + 2 + i * 0.95); g.rotation.y = i % 2 ? 0.5 : 0.1; }
    if (far(g.position.x, g.position.z) < 45) q.step(dt, 0);
  });
}
function step(dt, live) {
  const c = on(); show(dt); if (!c) return; if (!G.boat || !seatsIn(kind()) || G.day !== c.day || G.hour > TRIP.late + 1.5) { if (!R.panel && !R.fish) late(); return; }
  const now = fuelIn(G.own, kind()); if (C.was > now) c.fuel += C.was - now; C.was = now; if (!live || !R.aboard || !R.boat) return;
  const slow = Math.abs(R.boat.b.u) < 1; if (!home()) { c.left = 1; C.asked = false; if (slow || C.help) { helpStep(dt); theyFish(dt); } } else if (c.left && slow && !R.fish && !talking()) back();
}
function slow() { if (waiting() && G.charterSaid !== G.day && !talking()) { G.charterSaid = G.day; sfx('radio'); toast('📻 <b>JO:</b> ' + 'A visitor is on the jetty. They want to go fishing, and they\'ll pay you!', 'tip', 9000); } }
const goal = () => { const c = on(); return !c ? null : c.t >= TRIP.hours * HOUR_SECONDS ? ['Take your visitors back to the jetty', MOORING] : ['Help your visitors catch fish. So far: ' + c.fish.reduce((n, q) => n + q, 0)]; };
const marks = () => [waiting() && ['🧳', MOORING.x, MOORING.z]];
function build() { POIS.push(C.poi = { id: 'visitors', x: JETTY.x, y: JETTY.deck + 1.2, z: MOORING.z + 2, reach: 3.4, tall: 1.2, on: waiting, label: W.label, act: meet }); }
MORE.push({ build, step, slow, goal, marks, fish });

export { C as CHARTER_NOW, meet as meetVisitors, waiting as visitorsWaiting, theyFish as charterFish, bill as charterBill };
