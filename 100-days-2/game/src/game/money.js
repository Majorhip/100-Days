// Money: the co-op's prices, orders, the days of the week and the boat shed. Pure rules: plain values in, results out.
import { FISH } from '../data/fish.js';
import { WORTH, MOTORS, BUYERS, TICKET_DAY } from '../data/shop.js';
import { mayKeep } from './limits.js';
import { freshness } from './esky.js';

const SMOKED = 1.25;   // Jo pays a quarter more for a smoked one

/* day 1 is a Friday */
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dayName = day => WEEK[(day + 4) % 7];
/** the shops: 6 am to 6 pm. sun: when it shuts on a Sunday (the co-op: src/data/town.js); 0, like the bait shop and the boat shed: it never opens */
const OPEN = 6, SHUT = 18;
function shopOpen(day, hour, sun = 0) {
  const sunday = d => dayName(d) === 'Sunday', shuts = sunday(day) ? sun : SHUT; if (hour >= OPEN && hour < shuts) return { open: true };
  let d = hour < OPEN ? day : day + 1; if (sunday(d) && !sun) d++;
  return { open: false, next: d, why: sunday(day) && sun && hour >= sun ? 'Shut at ' + sun + ' on Sundays.' : sunday(day) && !sun ? 'Shut on Sundays.' : 'Shut.' };
}

/** the same number from 0 to 1 for the same day and word, every time: prices need no saving */
function chance(day, word) { let h = 2166136261 ^ day; for (const c of word + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

/* the same fish again and again pays less. glut: how many Jo still has, for each kind */
const GLUT = 0.05, GONE = 0.55;   // each one takes about 5% off; just over half are left the next day
const newDayGlut = glut => { const out = {}; for (const id in glut) { const n = glut[id] * GONE; if (n > 0.3) out[id] = n; } return out; };
/** what a usual one is worth today: up to a fifth more or less than normal, and less if there are plenty */
const boardPrice = (id, day, glut = {}) => WORTH[id] * (0.8 + 0.4 * chance(day, id)) / (1 + GLUT * (glut[id] || 0));
/** what this one is worth today, in whole dollars. A bigger fish is worth more */
function worth(q, day, glut) {
  const k = Math.min(3.5, Math.max(0.4, Math.pow(q.cm / FISH[q.id].cm[1], 1.6))), f = freshness(q.age || 0); return f ? Math.max(1, Math.round(boardPrice(q.id, day, glut) * k * f * (q.smoked ? SMOKED : 1))) : 0;
}
/**
 * Jo looks through the esky. Returns { lines: [{ q, pay }], total, bad: wrong-size fish, off: too old, glut: after the sale }.
 * She buys one after another, so each of a kind pays a little less than the last. She won't touch a wrong-size one
 */
function sale(esky, day, glut) {
  const out = { lines: [], total: 0, bad: [], off: [], glut: { ...glut } };
  for (const q of [...esky].sort((a, b) => b.cm - a.cm)) {
    if (mayKeep(q.id, q.cm, []).why) { out.bad.push(q); continue; }
    const pay = worth(q, day, out.glut); if (!pay) { out.off.push(q); continue; }
    out.lines.push({ q, pay }); out.total += pay; out.glut[q.id] = (out.glut[q.id] || 0) + 1;
  }
  return out;
}

/* orders: a new one every fourth day, for something you can reach. They pay half as much again */
const ORDER_EVERY = 4, ORDER_BONUS = 1.5;
/** the order put up on this day, or null. reach: the kinds of water you can get to (src/data/fish.js SPOTS) */
function orderOn(day, reach) {
  if (day % ORDER_EVERY !== 2) return null;
  const kinds = Object.keys(WORTH).filter(id => id !== 'jungleperch' && Object.keys(FISH[id].spots).some(s => FISH[id].spots[s] >= 2 && reach.includes(s)));
  const id = kinds[Math.floor(chance(day, 'order') * kinds.length)], n = id === 'whiting' ? 4 : id === 'gt' ? 1 : 2, b = BUYERS[Math.floor(chance(day, 'buyer') * BUYERS.length)];
  return { id, n, got: 0, by: dayName(day + 5) === 'Sunday' ? day + 4 : day + 5, who: b.who, why: b.why, pay: Math.round(WORTH[id] * n * ORDER_BONUS) };
}
/** hand over what you have for an order. Returns { order, used: fish taken, paid } (order null: finished) */
function fillOrder(order, esky) {
  const used = esky.filter(q => q.id === order.id && !mayKeep(q.id, q.cm, []).why && freshness(q.age || 0) > 0).sort((a, b) => a.cm - b.cm).slice(0, order.n - order.got), got = order.got + used.length;
  return got >= order.n ? { order: null, used, paid: order.pay } : { order: { ...order, got }, used, paid: 0 };
}

/** what a motor costs with the old one handed in: { cost, back, why: null, 'have', 'less' or 'ticket' } */
function motorDeal(hp, now, ticket) {
  const back = now ? Math.round(MOTORS[now].cost / 2) : 0; return { cost: MOTORS[hp].cost - back, back, why: hp === now ? 'have' : hp < now ? 'less' : MOTORS[hp].ticket && !ticket ? 'ticket' : null };
}
const ticketDue = day => day >= TICKET_DAY;

export { dayName, shopOpen, chance, newDayGlut, boardPrice, worth, sale, orderOn, fillOrder, ORDER_EVERY, motorDeal, ticketDue };
