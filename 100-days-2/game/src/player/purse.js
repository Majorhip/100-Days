// Money, the esky and the tackle you own, in the running game. The rules are in src/game/money.js, esky.js and
// ranger.js; the counters are in src/ui/shop.js. Older modules don't import this one; they ask R: R.newDay,
// R.timePassed, R.canCast, R.lostLure, R.stow.
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { GOODS, ESKIES, HULLS, MOTORS, FITTINGS, BIG_TANK, FUEL, TOW, WORTH } from '../data/shop.js';
import { LURES, LINES } from '../data/lures.js';
import { FISH } from '../data/fish.js';
import { BOATS } from '../data/boats.js';
import { TOWN } from '../data/town.js';
import { newDayGlut, orderOn, sale, fillOrder, motorDeal, dayName } from '../game/money.js';
import { fits, ageEsky, eskyKg, pieces, freshness } from '../game/esky.js';
import { checkDue, look, trustAfter } from '../game/ranger.js';
import { weightOf } from '../game/fishing.js';
import { levelOf } from '../data/difficulty.js';
import { give } from './inventory.js';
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
  if (next) { G.tackle.lure = next; hint('That one\'s all gone. You tie on a <b>' + LURES[next].n + '</b>.', 3); return true; }
  hint('Nothing left to tie on! <b>Old Mick</b> has prawns for $' + GOODS.bait.cost + '. If you\'re broke, ask him anyway.', 4.5); sfx('deny'); return false;
}
/** a bait eaten, or a lure gone with the line */
function lostLure() {
  const id = G.tackle.lure, n = lureCount(id); if (!n) return; G.box.lures[id] = n - 1; if (G.box.mine[id]) G.box.mine[id]--;
  if (id === 'bait') { if (n === 4) hint('Three prawns left.', 2.5); } else if (LURES[id].live) { if (n === 1) hint('That was your last mullet.', 2.5); } else toast('💸 There goes your ' + LURES[id].e + ' <b>' + LURES[id].n + '</b>. ' + (n - 1 ? n - 1 + ' left.' : 'That was the last one.'), 'warn', 4500);
}

/* ---------- the esky ---------- */
/** a kayak only has room for the small esky; the big one waits on the jetty */
const eskyNow = () => R.aboard && G.boat.kind === 'kayak' ? 'small' : G.eskySize;
/** put a fish in. False: no room */
function stow(id, cm) {
  if (!fits(G.esky, eskyNow(), weightOf(id, cm))) return false; G.esky.push({ id, cm, age: 0 });
  tipOnce('esky', '🧊 It\'s in the <b>esky</b> (press <b>K</b>). Sell it to Jo at the co-op while it\'s fresh, or clean it to eat.'); return true;
}
/** at your cleaning table nothing is wasted: one more piece, and the frame */
const atTable = () => R.byTable(), piecesNow = q => pieces(q) + (pieces(q) && atTable() ? 1 : 0);
/** clean fish number i: raw fish to cook; one that has gone off makes bait */
function clean(i) {
  const q = G.esky[i]; if (!q) return; const n = piecesNow(q); G.esky.splice(i, 1); if (atTable()) give('frame', 1);
  if (n) { give(FISH[q.id].pot ? 'crab' : q.smoked ? 'smokedfish' : 'rawfish', n); sfx('pickup'); } else { G.box.lures.bait = lureCount('bait') + 4; toast('🤢 Too far gone to eat, but you get <b>4 baits</b> out of it. Crabs aren\'t fussy.', 'ok', 4000); sfx('pickup'); }
}
function throwBack(i) { const q = G.esky[i]; if (!q) return; G.esky.splice(i, 1); sfx('splash'); }
function timePassed(gh) { R.campTime(gh); const was = G.esky.some(q => !freshness(q.age || 0)); G.ice = ageEsky(G.esky, G.ice, gh); if (!was && G.esky.some(q => !freshness(q.age || 0))) hint('🤢 Something in the esky smells.', 4); }

/* ---------- a new day ---------- */
/** the water you can get to, for orders */
const reach = () => ['beach', 'river', ...(G.own.kayak || G.own.tinny ? ['mangrove', 'headland'] : []), ...(G.own.tinny ? ['reef', 'deep'] : [])];
function newDay(quiet) {
  G.glut = newDayGlut(G.glut); if (G.order && G.day > G.order.by) { if (!quiet) toast('📋 Too late for the ' + FISH[G.order.id].n + ' order. ' + G.order.who.charAt(0).toUpperCase() + G.order.who.slice(1) + ' had sausages.', 'warn', 6000); G.order = null; }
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
function buy(id) {
  const g = GOODS[id]; if (g.esky && G.eskySize === g.esky || g.one && hasOne(g) || !spend(g.cost)) return false;
  if (g.give) give(g.give, g.many || 1); if (g.lure) G.box.lures[g.lure] = lureCount(g.lure) + g.many; if (g.line) G.box.lines[g.line] = 1; if (g.ice) G.ice = Math.min(72, G.ice + g.ice); if (g.esky) G.eskySize = g.esky; return true;
}
/** no money and nothing to fish with: Mick helps out */
const broke = () => !spareLure() && G.money < GOODS.bait.cost;
function freeBait() { if (!broke()) return; G.box.lures.bait = 6; sfx('pickup'); }

/* ---------- boats ---------- */
function buyHull(kind) { if (G.own[kind] || !spend(HULLS[kind].cost)) return false; G.own[kind] = 1; if (kind === 'kayak') setBoat('kayak'); else if (G.own.hp) setBoat('tinny'); return true; }
function buyMotor(hp) {
  const d = motorDeal(hp, G.own.hp || 0, G.ticket); if (d.why || !spend(d.cost)) return false; stowBoat(); G.own.hp = hp; if (G.boat && G.boat.kind === 'tinny') G.boat.hp = hp; if (!d.back) G.own.fuel = BOATS.tinny.tank;   // the first one comes with a full tank
  if (G.own.tinny) setBoat('tinny'); return true;
}
/** something for the tinny */
function buyFitting(id) { const own = G.own.fit || {}; if (!G.own.tinny || own[id] || !spend(FITTINGS[id].cost)) return false; G.own.fit = { ...own, [id]: 1 }; if (R.fitBoat) R.fitBoat(); return true; }
const tankSize = () => (G.own.fit || {}).bigtank ? BIG_TANK : BOATS.tinny.tank; R.tankSize = tankSize;
/** litres that fit in the tank now (0: full, or no motor), and is the boat close enough to fill */
const tankRoom = () => G.own.tinny && G.own.hp ? Math.max(0, Math.ceil(tankSize() - (G.boat && G.boat.kind === 'tinny' ? G.boat.fuel : G.own.fuel || 0))) : 0;
const atJetty = () => !G.boat || G.boat.kind !== 'tinny' || Math.hypot(G.boat.x - MOORING.x, G.boat.z - MOORING.z) < 45;
function buyFuel() {
  const l = Math.min(tankRoom(), Math.floor(G.money / FUEL)); if (!l || !atJetty() || !spend(Math.ceil(l * FUEL))) { sfx('deny'); return 0; }
  if (G.boat && G.boat.kind === 'tinny') G.boat.fuel += l; else G.own.fuel = (G.own.fuel || 0) + l; return l;
}
/** Jo comes and gets you: two hours, and $40 if you have it */
function tow() {
  if (!R.aboard || R.towing) return; R.towing = true; const cost = Math.min(G.money, TOW); G.money -= cost; R.cinematic = true;
  uiFade(true, 700, () => { advanceTime(2, true); R.leaveBoat(); G.boat.x = MOORING.x; G.boat.z = MOORING.z; G.boat.yaw = MOORING.yaw; setBoat(G.boat.kind); G.p.x = MOORING.x - 2.2; G.p.z = MOORING.z; G.p.y = 3; G.p.vy = 0; R.cinematic = false; R.towing = false; uiFade(false, 700); R.say(['JO: ' + (cost < TOW ? 'You can owe me the rest. I never forget. Ask anybody.' : 'Forty dollars. The lecture is free.')]); });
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
  if (!r.bad.length) { R.say(['RAY: Mind if I look in the esky, kiddo? It\'s my job. Also I\'m nosy.', 'RAY: All good. Every one the right size. ' + ['I\'ll tell the fish you\'re one of the good ones.', 'That\'s how there\'s fish next year.', 'Proud of you. Don\'t tell Jo I said that, she\'ll want to be proud too.'][G.day % 3]]); return; }
  const paid = Math.min(G.money, r.fine), q = r.bad[0], L = FISH[q.id].legal, small = L.min && q.cm < L.min; G.esky = G.esky.filter(f => !r.bad.includes(f)); G.money -= paid; g.fines++;
  R.say(['RAY: Mind if I look in the esky, kiddo?', 'RAY: Ah. This ' + FISH[q.id].n + ' is ' + q.cm + ' centimetres. ' + (small ? 'It has to be ' + L.min + '. It never got to have babies.' : 'Over ' + L.max + ' they go back. The big ones have the most babies.'), 'RAY: ' + (r.bad.length > 1 ? 'I have to take these ' + r.bad.length : 'I have to take it') + ', and the fine is $' + r.fine + '. ' + (paid < r.fine ? 'You\'ve got $' + paid + '. That\'ll do. ' : '') + 'I don\'t like it any more than you do.'], () => { toast('🎫 Fined <b>$' + paid + '</b>. The wrong-size fish are gone.', 'warn', 6000); sfx('deny'); });
}
/** saves from before there was money: their fish were already in the pack, and their tinny was theirs */
function oldSave() { G.esky = G.esky.filter(q => q.raw === undefined); if (G.boat && !G.boat.kind) { Object.assign(G.boat, { kind: 'tinny', fuel: BOATS.tinny.tank }); Object.assign(G.own, { tinny: 1, hp: G.boat.hp }); } }

Object.assign(R, { eskyNow, newDay, timePassed, canCast, lostLure, stow });

export { has, earn, spend, lureCount, spareLure, canCast, lostLure, stow, clean, throwBack, timePassed, reach, newDay, sell, handOver, buy, broke, freeBait, buyHull, buyMotor, buyFitting, hasOne, piecesNow, tankSize, tankRoom, atJetty, buyFuel, tow, rangerTick, rangerCheck, oldSave };
