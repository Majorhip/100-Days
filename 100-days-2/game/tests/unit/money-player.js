// A made-up player who fishes, sells and saves up for boats through the 100 days, on the game's own rules.
// Used by money.test.js. The guesses: how long each thing takes (seconds of real play, 50 to a game hour).
import { FISH } from '../../src/data/fish.js';
import { LURES } from '../../src/data/lures.js';
import { GOODS, HULLS, MOTORS, FUEL } from '../../src/data/shop.js';
import { BOATS } from '../../src/data/boats.js';
import { keenNow, onlyLooks, activity, pickFish, fishLength, weightOf, biting } from '../../src/game/fishing.js';
import { mayKeep } from '../../src/game/limits.js';
import { fits, ageEsky } from '../../src/game/esky.js';
import { sale, worth, newDayGlut, shopOpen, orderOn, fillOrder, motorDeal, ticketDue } from '../../src/game/money.js';
import { fishSeason } from '../../src/game/season.js';
import { potCatch, crabRule } from '../../src/game/estuary.js';
import { seasonAt } from '../../src/game/season.js';
import { tideSpeed, tidePart } from '../../src/game/tide.js';

export const dice = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const FIGHT = { whiting: 5, flathead: 8, jungleperch: 6, barra: 23, jack: 9, gt: 40, queenfish: 18, coraltrout: 11, sooty: 8, eel: 11, tarpon: 12, mackerel: 15, golden: 12, threadfin: 19, grunter: 9, cod: 14, bream: 6, spangled: 12, redthroat: 7, tuskfish: 14, nannygai: 14, cobia: 21, spanish: 33, boot: 4 };   // seconds, from fishing.test.js
/* what you can get to: on foot, by kayak, by tinny. go: game hours lost to getting there and back; far: where that is
   longer (measured by tests/browser/twenty.test.js, which paddles there) */
export const REACH = { feet: { spots: ['beach', 'river'], go: 1.5 }, kayak: { spots: ['beach', 'river', 'mangrove', 'creek', 'falls', 'headland'], go: 1.5, far: { mangrove: 3.6, creek: 8.5, falls: 9.5, headland: 8 } }, tinny: { spots: ['river', 'mangrove', 'headland', 'reef', 'deep'], go: 0 } };
/** who bites there and then: the same for every simulated player, so it is worked out once */
const LOOKED = new Map(), look = (day, s) => { const k = day + s.spot + s.hour + s.lure + s.line; let r = LOOKED.get(k); if (!r) { const p = biting(s); LOOKED.set(k, r = [p, p.reduce((n, q) => n + q[1], 0), activity(s)]); } return r; };
const WANTS = ['kayak', 'tinny', 8, 15, 20];

/** pots: with a boat, buys crab pots as soon as they are cheap for it, and lifts them once a day (half an hour of the day for each two);
    smoke: from this day on, the six best fish of the day hang in the smokehouse overnight and are sold the next day;
    busy: the share of the waking day spent with a line in the water; skill: the share of fish landed; honest: keeps to the sizes */
export function play({ busy = 0.5, skill = 0.75, seed = 1, days = 100, same = null, smoke = 0, pots = false } = {}) {
  const rand = dice(seed * 7919), got = {}, log = [];
  let money = 20, glut = {}, esky = [], ice = 0, size = 'small', boat = 'feet', hp = 0, order = null, out = 0; const lines = new Set(['medium']), lures = new Set(['bait', 'plastic']);
  for (let day = 1; day <= days; day++) {
    glut = newDayGlut(glut); let hour = 6.5, made = 0, spent = 0; const pay = n => { money -= n; spent += n; };
    if (order && day > order.by) order = null; order = order || orderOn(day, REACH[boat].spots);
    if (shopOpen(day, hour).open) {
      if (money >= 9) { pay(GOODS.bait.cost); pay(GOODS.ice.cost); ice += 24; }
      if (money >= 25 && day % 2) pay(GOODS.pie.cost);
      for (const id of ['minnow', 'light', 'slug', 'popper', 'heavy', 'spinner']) { const have = GOODS[id].lure ? lures : lines; if (!have.has(id) && money > GOODS[id].cost * 2) { pay(GOODS[id].cost); have.add(id); } }
      if (size === 'small' && money > 250) { pay(GOODS.bigesky.cost); size = 'big'; }
    }
    if (pots && boat !== 'feet' && out < 4 && money > GOODS.pot.cost * 4) { pay(GOODS.pot.cost); out++; }
    // where to go today: the water where a cast is worth most, for a player who knows a bit
    const season = fishSeason(day), here = REACH[boat], seen = {}, rate = (spot, at) => { const h = Math.round(at * 2) / 2, k = spot + h; if (seen[k]) return seen[k]; let best = [0];   /* once for each half hour of the day */ const part = tidePart(day, h); for (const lure of lures) for (const line of lines) { const s = { spot, hour: h, tide: tideSpeed(day, h), part, lure, line, season }, [p, all, act] = look(day, s); if (!all) continue; const v = p.reduce((n, q) => n + (FISH[q[0]].cm ? q[1] / all * worth({ id: q[0], cm: FISH[q[0]].cm[1], age: 0 }, day, glut) : 0), 0) * Math.min(1.2, act); if (v > best[0]) best = [v, s]; } return seen[k] = best; };
    const hours = s => 10.7 - (here.far && here.far[s] || here.go), good = s => rate(s, 10)[0] * hours(s), top = [...here.spots].sort((a, b) => good(b) - good(a)), today = same ? [same] : top.slice(0, 2); if (!same && rand() < 0.3) today[0] = here.spots[Math.floor(rand() * here.spots.length)];
    let trip = Math.max(...today.map(s => here.far && here.far[s] || here.go)); if (boat === 'tinny') { const h = 1.6 * 700 / BOATS.tinny.motors[hp].v / 50; trip = h; pay(Math.min(money, h * BOATS.tinny.motors[hp].burn * FUEL)); }
    hour += trip / 2; if (out) { hour += out * 0.25; pay(Math.min(money, out * 2)); for (let i = 0; i < out; i++) for (const c of potCatch({ hours: 22, from: 9, spot: 'mangrove' }, seasonAt(day).water, rand)) if (crabRule(c, esky).ok && fits(esky, boat === 'kayak' ? 'small' : size, weightOf('mudcrab', c.cm))) esky.push({ id: 'mudcrab', cm: c.cm, age: 0 }); }
    let left = (17.2 - trip / 2 - hour) * busy, done = 0; const all = left;
    while (left > 0) {
      const at = hour + done / all * (17.2 - trip / 2 - hour), r = rate(today[done > all / 2 ? today.length - 1 : 0], at), s = r[1]; if (!s) break;
      const id = pickFish(s, rand), bait = s.lure === 'bait', secs = 16 + (bait ? 9 : 14) / Math.max(0.3, activity(s)) + FIGHT[id] + 5; left -= secs / 50; done += secs / 50; ice = ageEsky(esky, ice, secs / 50 / busy);
      if (s.lure !== 'bait' && rand() < onlyLooks(keenNow(id, s))) continue;   // too cold: it only had a look
      if (rand() > skill) { if (rand() < 0.35 && !bait) pay(Math.min(money, GOODS[s.lure].cost / (GOODS[s.lure].many || 1))); continue; }
      if (id === 'boot') continue; const cm = fishLength(id, rand, season[id]); if (mayKeep(id, cm, esky).why || !fits(esky, boat === 'kayak' ? 'small' : size, weightOf(id, cm))) continue;
      esky.push({ id, cm, age: 0 });
    }
    if (shopOpen(day, 17.5).open) {
      if (order) { const f = fillOrder(order, esky); esky = esky.filter(q => !f.used.includes(q)); money += f.paid; made += f.paid; order = f.order; }
      const hung = smoke && day >= smoke ? [...esky].filter(q => !q.smoked).sort((a, b) => worth(b, day, glut) - worth(a, day, glut)).slice(0, 6) : [];
      const s = sale(esky.filter(q => !hung.includes(q)), day, glut); money += s.total; made += s.total; glut = s.glut; esky = hung.map(q => ({ ...q, smoked: 1 }));
      for (const w of WANTS) {
        if (got[w]) continue; const cost = w === 'kayak' ? HULLS.kayak.cost : w === 'tinny' ? HULLS.tinny.cost + MOTORS[4].cost : motorDeal(w, hp, true).cost;
        if (w > 4 && !ticketDue(day)) break; if (money < cost + 15) break;
        money -= cost; got[w] = day; if (w === 'kayak') boat = 'kayak'; else { boat = 'tinny'; hp = w === 'tinny' ? 4 : w; }
      }
    }
    log.push({ day, boat, hp, made, spent, money });
  }
  const mean = (b, h) => { const l = log.filter(q => q.boat === b && (h === undefined || q.hp === h)); return l.length ? Math.round(l.reduce((n, q) => n + q.made - q.spent, 0) / l.length) : 0; };
  return { got, money: Math.round(money), log, mean };
}
