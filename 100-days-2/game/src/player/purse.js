// Money, the esky and the tackle you own, in the running game. The rules are in src/game/money.js, esky.js and
// ranger.js; the counters are in src/ui/shop.js. Older modules don't import this one; they ask R: R.newDay,
// R.timePassed, R.canCast, R.lostLure, R.stow.
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { GOODS, ESKIES, HULLS, FITTINGS, FUEL, TOW, WORTH } from '../data/shop.js';
import { LURES, LINES } from '../data/lures.js';
import { FISH } from '../data/fish.js';
import { BOATS } from '../data/boats.js';
import { TOWN } from '../data/town.js';
import { MOTORED, bargeDay, fuelIn, motorOn, moveMotor, onBarge, putFuel, putMotor, tankOf } from '../game/fleet.js';
import { newDayGlut, orderOn, sale, fillOrder, motorDeal, dayName } from '../game/money.js';
import { fits, ageEsky, eskyKg, pieces, freshness } from '../game/esky.js';
import { checkDue, look, trustAfter } from '../game/ranger.js';
import { weightOf } from '../game/fishing.js';
import { levelOf } from '../data/difficulty.js';
import { give, pickTool, take, unpick } from './inventory.js';
import { ITEMS } from '../data/items.js';
import { setBoat, stowBoat } from './boat.js';
import { MOORING } from '../world/jetty.js';
import { advanceTime } from '../world/days.js';
import { hint, toast, uiFade } from '../ui/hud.js';
import { tipOnce } from '../ui/tips.js';

/* ---------- dollars ---------- */
const has = n => G.money >= n;
function earn(n) { if (n > 0) { G.money += n; G.stats.earned = (G.stats.earned || 0) + n; sfx('till'); } }
/** pay n dollars. False: not enough */
function spend(n) { if (!has(n)) { sfx('deny'); return false; } G.money -= n; sfx('till'); return true; }

/* ---------- the tackle box ---------- */
const lureCount = id => G.box.lures[id] || 0;
/** something else you own to tie on, or null */
const spareLure = () => Object.keys(LURES).find(id => lureCount(id) > 0) || null;
/** may you throw? (src/player/fishing.js, before a cast) */
function canCast() {
  if (lureCount(G.tackle.lure) > 0) return true; const next = spareLure();
  if (next) { G.tackle.lure = next; hint('You have none of those left. You tie on a <b>' + LURES[next].n + '</b>.', 3); return true; }
  hint('Nothing left to tie on! <b>Old Mick</b> has prawns for $' + GOODS.bait.cost + '. If you have no money, ask him anyway.', 4.5); sfx('deny'); return false;
}
/** a bait eaten, or a lure gone with the line */
function lostLure() {
  const id = G.tackle.lure, n = lureCount(id); if (!n) return; G.box.lures[id] = n - 1; if (G.box.mine[id]) G.box.mine[id]--;
  if (id === 'bait') { if (n === 4) hint('Three prawns left.', 2.5); } else if (LURES[id].live) { if (n === 1) hint('That was your last mullet.', 2.5); } else toast('💸 There goes your ' + LURES[id].e + ' <b>' + LURES[id].n + '</b>. ' + (n - 1 ? n - 1 + ' left.' : 'That was the last one.'), 'warn', 4500);
}

/* ---------- the esky ---------- */
/** a kayak only has room for the small esky; the big one waits on the jetty */
/** what the fish go in: the bigger boats have their own ice boxes, and you can use them while the boat is near */
const eskyNow = () => { const b = G.boat; return R.aboard && b.kind === 'kayak' ? 'small' : b && ESKIES[b.kind] && (R.aboard || Math.hypot(b.x - G.p.x, b.z - G.p.z) < 60) ? b.kind : G.eskySize; };
/** put a fish in. False: no room */
function stow(id, cm) {
  if (!fits(G.esky, eskyNow(), weightOf(id, cm))) return false; G.esky.push({ id, cm, age: 0 });
  tipOnce('esky', '🧊 It\'s in the <b>esky</b> (press <b>K</b>). Sell it to Jo at the co-op while it\'s fresh, or clean it to eat.'); return true;
}
/** at your cleaning table nothing is wasted: one more piece, and the frame */
const atTable = () => R.byTable(), piecesNow = q => pieces(q) + (pieces(q) && atTable() ? 1 : 0);
/** clean fish number i: raw fish to cook; one that has gone off makes bait */
function clean(i) {
  const q = G.esky[i]; if (!q) return; if (R.fishCleaned) R.fishCleaned(); const n = piecesNow(q); G.esky.splice(i, 1); if (atTable()) give('frame', 1);
  if (n) { give(FISH[q.id].pot ? 'crab' : q.smoked ? 'smokedfish' : 'rawfish', n); sfx('pickup'); } else { G.box.lures.bait = lureCount('bait') + 4; toast('🤢 This fish is too old and smelly to eat, so you cut it up for bait: <b>+4 baits</b>.', 'ok', 4000); sfx('pickup'); }
}
function throwBack(i) { const q = G.esky[i]; if (!q) return; G.esky.splice(i, 1); sfx('splash'); }
function timePassed(gh) { R.campTime(gh); const was = G.esky.some(q => !freshness(q.age || 0)); G.ice = ageEsky(G.esky, G.ice, gh); if (!was && G.esky.some(q => !freshness(q.age || 0))) hint('🤢 A fish in your esky has gone bad. Pooh!', 4); }

/* ---------- a new day ---------- */
/** the water you can get to, for orders */
const reach = () => ['beach', 'river', ...(Object.keys(BOATS).some(k => G.own[k]) ? ['mangrove', 'headland'] : []), ...(MOTORED.some(k => G.own[k]) ? ['reef', 'deep'] : []), ...(G.own.console || G.own.reefer ? ['outer'] : [])];
function newDay(quiet) {
  bargeIn(quiet); G.glut = newDayGlut(G.glut); if (G.order && G.day > G.order.by) { if (!quiet) toast('📋 Too late for the ' + FISH[G.order.id].n + ' order. ' + G.order.who.charAt(0).toUpperCase() + G.order.who.slice(1) + ' had sausages.', 'warn', 6000); G.order = null; }
  if (!G.order) { G.order = orderOn(G.day, reach()); if (G.order && !quiet) toast('📋 New on Jo\'s board: <b>' + G.order.n + ' × ' + FISH[G.order.id].n + '</b> for ' + G.order.who + ', $' + G.order.pay + '. By ' + dayName(G.order.by) + '.', 'tip', 8000); }
}

/* ---------- selling and buying ---------- */
/** sell everything Jo will take (or only fish number i). Returns the sale */
function sell(i) {
  const s = sale(i === undefined ? G.esky : [G.esky[i]], G.day, G.glut); if (!s.lines.length) { sfx('deny'); return s; }
  const gone = new Set(s.lines.map(l => l.q)); G.esky = G.esky.filter(q => !gone.has(q)); G.glut = s.glut; G.stats.sold = (G.stats.sold || 0) + s.lines.length; earn(s.total); return s;
}
function handOver() {
  if (!G.order) return null; const o = G.order, r = fillOrder(o, G.esky); if (!r.used.length) { sfx('deny'); return null; }
  G.esky = G.esky.filter(q => !r.used.includes(q)); G.order = r.order; if (r.paid) { earn(r.paid); G.stats.orders = (G.stats.orders || 0) + 1; toast('📋 <b>Order done!</b> ' + o.who.charAt(0).toUpperCase() + o.who.slice(1) + ' paid $' + r.paid + '.', 'ok', 5000); } else sfx('pickup'); return r;
}
/** you only need one of these, and you have it: in your pack or put up somewhere */
const hasOne = g => (G.inv[g.give] || 0) > 0 || G.structures.some(s => s.k === g.give);
/** what it costs now: a rod that snapped is only mended */
const snapped = id => !!(G.flags.snapped && G.flags.snapped[id]), costOf = id => snapped(id) ? GOODS[id].mend : GOODS[id].cost;
/** the fish was too big for it (src/player/fishing.js) */
R.rodSnapped = id => {
  if (!GOODS[id]) return; take(id, 1); unpick('rod'); (G.flags.snapped || (G.flags.snapped = {}))[id] = 1; sfx('crocsnap'); R.shake = Math.max(R.shake, 0.4);
  hint('💥 <b>SNAP!</b> That fish was too big for your ' + GOODS[id].n + '. Old Mick can mend it for <b>$' + GOODS[id].mend + '</b>.', 7);
};
function buy(id) {
  const g = GOODS[id]; if (g.esky && G.eskySize === g.esky || g.one && hasOne(g) || !spend(costOf(id))) return false; if (snapped(id)) delete G.flags.snapped[id];
  if (g.give) { give(g.give, g.many || 1); if ((ITEMS[g.give].tool || {}).slot === 'rod') pickTool(g.give); }   // (a new rod is the one you use)
  if (g.lure) G.box.lures[g.lure] = lureCount(g.lure) + g.many; if (g.line) G.box.lines[g.line] = 1; if (g.ice) G.ice = Math.min(72, G.ice + g.ice); if (g.esky) G.eskySize = g.esky; return true;
}
/** no money and nothing to fish with: Mick helps out */
const broke = () => !spareLure() && G.money < GOODS.bait.cost;
function freeBait() { if (!broke()) return; G.box.lures.bait = 6; sfx('pickup'); }

/* ---------- boats ---------- */
const inWater = kind => !!G.boat && G.boat.kind === kind, needsTicket = kind => !!HULLS[kind].ticket && !G.ticket;
function buyHull(kind) { if (G.own[kind] || needsTicket(kind) || !spend(HULLS[kind].cost)) return false; G.own[kind] = 1; if (BOATS[kind].paddle || motorOn(G.own, kind)) setBoat(kind); return true; }
/** the motor goes on, and the boat goes in the water. The first one comes with a full tank */
function fitMotor(kind, hp) { stowBoat(); const first = !motorOn(G.own, kind); putMotor(G.own, kind, hp); if (first) putFuel(G.own, kind, Math.max(fuelIn(G.own, kind), tankOf(G.own, kind))); if (inWater(kind)) { G.boat.hp = hp; G.boat.fuel = fuelIn(G.own, kind); } }
const coming = kind => (G.own.barge || []).find(q => q.kind === kind);
/** a motor for one of your boats. From 40 hp up it comes on the next barge */
function buyMotor(hp, kind = 'tinny') {
  if (kind !== 'tinny' && !G.own[kind] || !BOATS[kind].motors[hp] || coming(kind)) return false; stowBoat(); const d = motorDeal(hp, motorOn(G.own, kind), G.ticket); if (d.why || !spend(d.cost)) return false;
  if (onBarge(hp)) { G.own.barge = [...(G.own.barge || []), { kind, hp, day: bargeDay(G.day) }]; return true; }
  fitMotor(kind, hp); if (G.own[kind] && !R.aboard) setBoat(kind); return true;
}
/** Thursday: what you ordered is here, and Nev has bolted it on */
function bargeIn(quiet) {
  const here = (G.own.barge || []).filter(q => G.day >= q.day); if (!here.length) return; G.own.barge = G.own.barge.filter(q => G.day < q.day); if (!G.own.barge.length) delete G.own.barge;
  for (const q of here) { fitMotor(q.kind, q.hp); if (!R.aboard && !inWater(q.kind)) setBoat(q.kind); else if (inWater(q.kind)) R.boatModel.userData.power(q.hp); if (!quiet) toast('🚢 <b>The barge brought your ' + q.hp + ' hp motor!</b> Nev has put it on the ' + BOATS[q.kind].n.toLowerCase() + '.', 'ok', 8000); }
}
/** unbolt a motor from one of your boats and put it on another */
function shiftMotor(from, to) { stowBoat(); if (coming(from) || coming(to) || !moveMotor(G.own, from, to)) return false; if (!fuelIn(G.own, to)) { const l = Math.min(fuelIn(G.own, from), tankOf(G.own, to)); putFuel(G.own, to, l); putFuel(G.own, from, fuelIn(G.own, from) - l); }
  if (G.boat && !BOATS[G.boat.kind].paddle) { G.boat.hp = motorOn(G.own, G.boat.kind); G.boat.fuel = fuelIn(G.own, G.boat.kind); } setBoat(to); return true; }
/** something bolted on. Which boats it goes on: src/game/fleet.js */
function buyFitting(id) { const own = G.own.fit || {}; if (!(id === 'electric' ? MOTORED.some(k => G.own[k]) : G.own.tinny) || own[id] || !spend(FITTINGS[id].cost)) return false; G.own.fit = { ...own, [id]: 1 }; if (R.fitBoat) R.fitBoat(); return true; }
/** the boat that gets the fuel: the one in the water, or the first of yours with a motor */
const thirsty = () => G.boat && !BOATS[G.boat.kind].paddle ? G.boat.kind : [...MOTORED].reverse().find(k => G.own[k] && motorOn(G.own, k)) || null;
const tankSize = () => { const k = thirsty(); return k ? tankOf(G.own, k) : BOATS.tinny.tank; }; R.tankSize = tankSize;
/** litres that fit in the tank now (0: full, or no motor), and is the boat close enough to fill */
const tankRoom = () => { const k = thirsty(); return k && (inWater(k) ? G.boat.hp : motorOn(G.own, k)) ? Math.max(0, Math.ceil(tankSize() - (inWater(k) ? G.boat.fuel : fuelIn(G.own, k)))) : 0; };
const atJetty = () => { const k = thirsty(); return !k || !inWater(k) || Math.hypot(G.boat.x - MOORING.x, G.boat.z - MOORING.z) < 45; };
function buyFuel(most = Infinity) {
  const k = thirsty(), l = Math.min(most, tankRoom(), Math.floor(G.money / FUEL)); if (!l || !atJetty() || !spend(Math.ceil(l * FUEL))) { sfx('deny'); return 0; }
  if (inWater(k)) G.boat.fuel += l; else putFuel(G.own, k, fuelIn(G.own, k) + l); return l;
}
/** Jo comes and gets you: two hours, and $40 if you have it */
function tow() {
  if (!R.aboard || R.towing) return; R.towing = true; const cost = Math.min(G.money, TOW); G.money -= cost; R.cinematic = true;
  uiFade(true, 700, () => { advanceTime(2, true); R.leaveBoat(); G.boat.x = MOORING.x; G.boat.z = MOORING.z; G.boat.yaw = MOORING.yaw; setBoat(G.boat.kind); G.p.x = MOORING.x - 2.2; G.p.z = MOORING.z; G.p.y = 3; G.p.vy = 0; R.cinematic = false; R.towing = false; uiFade(false, 700); R.say(['JO: ' + (cost < TOW ? 'You don\'t have forty dollars? Never mind. Next time, take more fuel!' : 'That\'s forty dollars, please. And next time, take more fuel!')]); });
}

/* ---------- Ray looks in your esky ---------- */
const inTown = () => G.p.x > TOWN.x0 && G.p.x < TOWN.x1 && G.p.z > TOWN.z0 - 32 && G.p.z < TOWN.z1;
/** once a second (src/boot.js) */
function rangerTick() {
  if (!G.esky.length || R.aboard || R.fish || R.build || R.panel || R.cinematic || R.sleeping || !inTown() || G.hour < 6 || G.hour > 19 || !checkDue(G.day, G.ranger.last)) return;
  rangerCheck();
}
function rangerCheck() {
  const r = look(G.esky, G.ranger.fines, levelOf(G)), g = G.ranger; g.last = G.day; g.trust = trustAfter(g.trust, r.bad.length > 0); G.stats.checks = (G.stats.checks || 0) + 1;
  if (!r.bad.length) { R.say(['RAY: Can I look in your esky, kiddo? It\'s my job to check. Also, I\'m nosy.', 'RAY: Well done! All your fish are the right size. ' + ['I\'ll tell the other fish that you\'re nice.', 'Now there will be lots of fish next year, too.', 'I\'m so proud of you, I might cry. Or maybe it\'s the onions.'][G.day % 3]]); return; }
  const paid = Math.min(G.money, r.fine), q = r.bad[0], L = FISH[q.id].legal, small = L.min && q.cm < L.min; G.esky = G.esky.filter(f => !r.bad.includes(f)); G.money -= paid; g.fines++;
  R.say(['RAY: Can I look in your esky, kiddo?', 'RAY: Oh dear. This ' + FISH[q.id].n + ' is ' + q.cm + ' centimetres. ' + (small ? 'It has to be ' + L.min + '. This one is too young to have had babies.' : 'Over ' + L.max + ' you have to let them go. The big ones have the most babies.'), 'RAY: ' + (r.bad.length > 1 ? 'I have to take these ' + r.bad.length : 'I have to take it') + ', and the fine is $' + r.fine + '. ' + (paid < r.fine ? 'You\'ve got $' + paid + '. That\'ll do. ' : '') + 'Sorry, kiddo. Rules are rules.'], () => { toast('🎫 Fined <b>$' + paid + '</b>. The wrong-size fish are gone.', 'warn', 6000); sfx('deny'); });
}
/** saves from before there was money: their fish were already in the pack, and their tinny was theirs */
function oldSave() { G.esky = G.esky.filter(q => q.raw === undefined); if (G.boat && !G.boat.kind) { Object.assign(G.boat, { kind: 'tinny', fuel: BOATS.tinny.tank }); Object.assign(G.own, { tinny: 1, hp: G.boat.hp }); } }

Object.assign(R, { eskyNow, newDay, timePassed, canCast, lostLure, stow });

export { has, earn, spend, lureCount, spareLure, canCast, lostLure, stow, clean, throwBack, timePassed, reach, newDay, sell, handOver, buy, broke, freeBait, buyHull, buyMotor, buyFitting, needsTicket, coming, fitMotor, bargeIn, shiftMotor, thirsty, hasOne, piecesNow, snapped, costOf, tankSize, tankRoom, atJetty, buyFuel, tow, rangerTick, rangerCheck, oldSave };
