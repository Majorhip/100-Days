// Survival rules: hunger, thirst, rest and health per game hour, the temperature, and how long you sleep.
// Pure rules: everything they need comes in as arguments, and they report back by return value.
// src/player/climate.js connects them to the game. Standing rule: no three.js, no page, no R.

import '../player/inventory.js';   // load order: runs after this
import { clamp, lerp } from '../core/math.js';
import { G } from '../state.js';

/**
 * The temperature where the player stands, and how much thirstier the sun makes them (1: not at all).
 * It never gets cold enough to hurt: these are the tropics.
 * c: { season: from seasonAt(), night: 0 to 1, hour, weather, sheltered, fireDist: metres to a fire or null, onWater, inWater }
 */
function ambientTempRule(c) {
  let T = lerp(c.season.day, c.season.night, c.night), thirst = 1;
  if (c.weather === 'storm') T -= 5; else if (c.weather === 'rain') T -= 4;
  if (c.fireDist != null) T += c.fireDist < 3 ? 10 : 10 * Math.max(0, 1 - (c.fireDist - 3) / 4);
  if (c.inWater) T -= 4;
  if (!c.sheltered && !c.inWater && c.night < 0.3) {
    if (c.weather === 'clear' && c.hour >= 11 && c.hour < 15 && c.season.day >= 28) thirst *= 1.3;   // the midday sun
    if (c.onWater) thirst *= 1.2;                                                                       // no shade out there
  }
  return { T, thirst };
}
/* food, water, rest: points lost an hour while awake (sleep halves the first two). Tired below 30, very tired below 10 */
const SURV = { food: 3.0, water: 3.8, rest: 2.5, tired: 30, weary: 10 };
/**
 * Advance the survival meters by gh game-hours.
 * ctx: { sleeping: 0 or the points of rest an hour, heal: health an hour asleep, sprint, thirst, rate }
 *      (rate: the difficulty's hunger, 1 = Normal)
 * Returns what happened, or null: 'thirst' or 'hunger' (health ran out), or 'sleep' (too tired to stay awake)
 */
function survivalStepRule(gh, ctx) {
  const p = G.p, sl = (ctx.sleeping ? 0.5 : 1) * (ctx.rate || 1);
  p.food = Math.max(0, p.food - SURV.food * gh * sl * (ctx.sprint ? 1.6 : 1));
  p.water = Math.max(0, p.water - SURV.water * gh * sl * (ctx.sprint ? 1.5 : 1) * (ctx.sleeping ? 1 : ctx.thirst || 1));
  p.rest = clamp(p.rest + (ctx.sleeping || -SURV.rest) * gh, 0, 100);
  let dh = 0;
  if (p.food <= 0) dh -= 5; if (p.water <= 0) dh -= 7;
  if (dh === 0 && p.food > 25 && p.water > 25 && (ctx.sleeping || p.rest > SURV.weary)) dh = ctx.sleeping ? (ctx.heal || 4) : 2.5;
  p.hp = clamp(p.hp + dh * gh, 0, p.maxHp);
  let out = null;
  if (!ctx.sleeping) out = p.hp <= 0 ? (p.water <= 0 ? 'thirst' : 'hunger') : p.rest <= 0 ? 'sleep' : null;
  if (ctx.sleeping && p.hp < 5) p.hp = 5;
  return out;
}

/* how well you sleep: rest and health an hour */
const BEDS = { bed: { fill: 12.5, heal: 7 }, shelter: { fill: 10, heal: 4 }, swag: { fill: 10.5, heal: 4 }, bunk: { fill: 11, heal: 5 }, ground: { fill: 8, heal: 2 } };
const SLEEPY = 70, WAKE = 6;
/** rate: a hut makes it better, mosquitoes worse (nightRate, in camp.js). May you sleep now, and for how long? { ok, wait: hours until you are sleepy enough, full: hours until you are rested,
 *  morning: hours until 6 am, if it is evening or night (else null) } */
function sleepPlan(hour, rest, kind, rate = 1) {
  const ok = rest < SLEEPY, full = Math.max(1, (100 - rest) / (BEDS[kind].fill * rate)), night = hour >= 18 || hour < 4.5;
  return { ok, wait: ok ? 0 : (rest - SLEEPY) / SURV.rest, full, morning: night ? (WAKE - hour + 24) % 24 : null };
}

export { ambientTempRule, SURV, survivalStepRule, BEDS, sleepPlan };
