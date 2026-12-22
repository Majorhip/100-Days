// Which motor is on which boat, its fuel, what fits where, the barge, and how far out the sea lets each boat go.
// Pure rules: plain values in, results out. The numbers are in src/data/boats.js and shop.js.
//
// own is G.own: { kayak: 1, tinny: 1, console: 1, reefer: 1, hp, fuel (the tinny's), m: { console: hp }, f: { console: litres },
// fit: what is bolted on, barge: { kind, hp, day } }
import { BOATS, SWELL } from '../data/boats.js';
import { MOTORS, BIG_TANK } from '../data/shop.js';

const MOTORED = Object.keys(BOATS).filter(k => !BOATS[k].paddle);
const motorOn = (own, kind) => kind === 'tinny' ? own.hp || 0 : (own.m || {})[kind] || 0;
const fuelIn = (own, kind) => kind === 'tinny' ? own.fuel || 0 : (own.f || {})[kind] || 0;
function putMotor(own, kind, hp) { if (kind === 'tinny') own.hp = hp; else own.m = { ...own.m, [kind]: hp }; }
function putFuel(own, kind, l) { if (kind === 'tinny') own.fuel = l; else own.f = { ...own.f, [kind]: l }; }
/** litres its tank holds */
const tankOf = (own, kind) => kind === 'tinny' && (own.fit || {}).bigtank ? BIG_TANK : (BOATS[kind] || {}).tank || 0;
/** is this bolted on? The bigger boats come with some of it */
const hasFit = (own, kind, id) => !!((BOATS[kind] || {}).has || []).includes(id) || !!(own.fit || {})[id] && !BOATS[kind].paddle && (kind === 'tinny' || id === 'electric');
/** the motors sold for this boat, smallest first */
const soldFor = kind => Object.keys(BOATS[kind].motors).map(Number).filter(hp => MOTORS[hp] && !(BOATS[kind].odd || []).includes(hp));
/** boats whose motor would also go on this one */
const movable = (own, to) => MOTORED.filter(k => k !== to && own[k] && motorOn(own, k) && BOATS[to].motors[motorOn(own, k)]);
/** take the motor off one boat and put it on another; what was there goes back the other way if it fits */
function moveMotor(own, from, to) { const a = motorOn(own, from), b = motorOn(own, to); if (!a || !BOATS[to].motors[a]) return false; putMotor(own, to, a); putMotor(own, from, b && BOATS[from].motors[b] ? b : 0); return true; }
/** motors from 40 hp come on the barge: the next Thursday after today */
const bargeDay = day => day + (7 - day % 7);
const onBarge = hp => hp >= 40;

/** how far east this boat can go in this weather */
const seaLimit = (kind, weather) => { const s = SWELL[kind] || SWELL.tinny; return s[weather] === undefined ? s.clear : s[weather]; };
/** what the swell does to it at x. near: it is nearly too far out; east: the fastest it can still go that way; back: metres a
 *  second it carries you home */
function swellAt(x, kind, weather) {
  const over = x - seaLimit(kind, weather); if (over <= 0) return { near: over > -SWELL.warn, east: Infinity, back: 0 };
  return { near: true, east: Math.max(0, 12 - over * SWELL.slow), back: Math.min(SWELL.back, over * 0.02) };
}

export { MOTORED, motorOn, fuelIn, putMotor, putFuel, tankOf, hasFit, soldFor, movable, moveMotor, bargeDay, onBarge, seaLimit, swellAt };
