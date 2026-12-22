// Step 11: which motor is on which boat, the barge, the swell, and towing lures.
import { describe, it, expect } from 'vitest';
import { BOATS, SWELL, fuelUsed } from '../../src/data/boats.js';
import { MOTORS, HULLS, ESKIES, BIG_TANK } from '../../src/data/shop.js';
import { FISH } from '../../src/data/fish.js';
import { LURES } from '../../src/data/lures.js';
import { TROLL, TOWED } from '../../src/data/troll.js';
import { OUTER, ISLANDS } from '../../src/data/coast.js';
import { MOTORED, motorOn, fuelIn, putMotor, putFuel, tankOf, hasFit, soldFor, movable, moveMotor, bargeDay, onBarge, seaLimit, swellAt } from '../../src/game/fleet.js';
import { trollPace, strikeRate, towed } from '../../src/game/troll.js';
import { activity, biting } from '../../src/game/fishing.js';
import { fishSeason } from '../../src/game/season.js';
import { dayName } from '../../src/game/money.js';
import { mayKeep, ifWrong } from '../../src/game/limits.js';

describe('motors and boats', () => {
  it('each boat has its own motor and its own tank', () => {
    const own = { kayak: 1, tinny: 1, hp: 20, fuel: 9 }; expect(MOTORED).toEqual(['tinny', 'console', 'reefer']); own.console = 1; putMotor(own, 'console', 40); putFuel(own, 'console', 55);
    expect([motorOn(own, 'tinny'), motorOn(own, 'console'), motorOn(own, 'reefer'), fuelIn(own, 'tinny'), fuelIn(own, 'console')]).toEqual([20, 40, 0, 9, 55]); expect([tankOf(own, 'tinny'), tankOf({ fit: { bigtank: 1 } }, 'tinny'), tankOf(own, 'reefer')]).toEqual([25, BIG_TANK, 220]);
  });
  it('a smaller motor goes on a bigger boat, slowly; what was there goes back if it fits', () => {
    const own = { tinny: 1, console: 1, hp: 20 }; expect(movable(own, 'console')).toEqual(['tinny']); expect(moveMotor(own, 'tinny', 'console')).toBe(true); expect([own.hp, own.m.console]).toEqual([0, 20]); expect(BOATS.console.motors[20].v).toBeLessThan(BOATS.tinny.motors[20].v);
    own.reefer = 1; own.m.console = 90; expect(moveMotor(own, 'console', 'reefer')).toBe(true); expect([motorOn(own, 'console'), motorOn(own, 'reefer')]).toEqual([0, 90]); expect(movable(own, 'tinny')).toEqual([]); expect(moveMotor(own, 'reefer', 'tinny')).toBe(false);
  });
  it('every motor sold goes on something, bigger is faster and thirstier, and there is always a way out to the reef and back', () => {
    expect([soldFor('tinny'), soldFor('console'), soldFor('reefer')]).toEqual([[4, 8, 15, 20], [40, 60, 90], [60, 90, 115, 150]]); expect(Object.keys(MOTORS).map(Number).every(hp => MOTORED.some(k => soldFor(k).includes(hp)))).toBe(true);
    for (const k of MOTORED) { const m = BOATS[k].motors, hps = Object.keys(m).map(Number); hps.slice(1).forEach((hp, i) => { expect(m[hp].v).toBeGreaterThan(m[hps[i]].v); expect(m[hp].burn).toBeGreaterThan(m[hps[i]].burn); }); }
    for (const k of ['console', 'reefer']) for (const hp of soldFor(k)) expect(BOATS[k].tank / fuelUsed(hp, 1, 1, k) * 50 * BOATS[k].motors[hp].v, k + hp).toBeGreaterThan(2500 * 1.1);   // metres on one tank
    for (const k in HULLS) expect(BOATS[k]).toBeTruthy(); expect(ESKIES.reefer.kg).toBeGreaterThan(ESKIES.console.kg);
  });
  it('the barge comes on the next Thursday, never the same day', () => { for (let d = 1; d <= 100; d++) { const b = bargeDay(d); expect(dayName(b)).toBe('Thursday'); expect(b - d).toBeGreaterThan(0); expect(b - d).toBeLessThan(8); } expect([20, 40, 150].map(onBarge)).toEqual([false, true, true]); });
  it('the bigger boats come with shade, a light, a sounder and rod holders', () => { expect(hasFit({}, 'console', 'sounder')).toBe(true); expect(hasFit({}, 'tinny', 'rods')).toBe(false); expect(hasFit({ fit: { rods: 1 } }, 'tinny', 'rods')).toBe(true); expect(hasFit({ fit: { electric: 1 } }, 'reefer', 'electric')).toBe(true); expect(hasFit({ fit: { shade: 1, electric: 1 } }, 'kayak', 'electric')).toBe(false); });
});
describe('the swell', () => {
  it('a tinny can reach every island and not the outer reef; the bigger ones can', () => {
    const far = Math.max(...ISLANDS.filter(q => q.x < 700).map(q => q.x + q.r + q.reef)), reef = OUTER.x + OUTER.wide; expect(seaLimit('tinny', 'clear')).toBeGreaterThan(far); expect(seaLimit('tinny', 'cloud')).toBe(seaLimit('tinny', 'clear')); expect(seaLimit('kayak', 'clear')).toBeLessThan(OUTER.x - 200);
    expect(swellAt(reef, 'console', 'clear').east).toBe(Infinity); expect(swellAt(reef, 'console', 'storm').back).toBeGreaterThan(0); expect(swellAt(reef, 'reefer', 'storm')).toEqual({ near: false, east: Infinity, back: 0 }); for (const k in BOATS) if (k !== 'reefer') expect(SWELL[k].clear).toBeGreaterThanOrEqual(SWELL[k].storm);
  });
  it('it warns you first, slows you, then carries you home gently', () => {
    const at = d => swellAt(SWELL.tinny.clear + d, 'tinny', 'clear'); expect(at(-80).near).toBe(false); expect(at(-20)).toEqual({ near: true, east: Infinity, back: 0 }); expect(at(10).east).toBeLessThan(at(1).east); expect(at(40).east).toBe(0); for (const d of [5, 50, 900]) expect(at(d).back).toBeLessThanOrEqual(1);
  });
});
describe('towing lures', () => {
  it('too slow, good and too fast: 5 to 10 knots is good, and every boat that can tow can do it', () => {
    expect([0, 1.5, 3, 5, 6, 14].map(trollPace)).toEqual(['still', 'slow', 'good', 'good', 'fast', 'fast']); expect(TROLL.good[0] * 1.944).toBeGreaterThan(4.9); expect(TROLL.good[1] * 1.944).toBeLessThan(10.2); for (const k of MOTORED) for (const hp in BOATS[k].motors) expect(BOATS[k].motors[hp].v).toBeGreaterThan(TROLL.good[0]);
  });
  it('a strike about every half minute in good water, none at the wrong speed', () => {
    const s = { spot: 'outer', hour: 7, tide: 0.4, part: 'up', lure: 'skirt', line: 'heavy', season: fishSeason(60), pace: 4 }, r = strikeRate('good', activity(s), 2, 9); expect(1 / r).toBeGreaterThan(10); expect(1 / r).toBeLessThan(45); expect(strikeRate('slow', 1, 2, 9) + strikeRate('fast', 1, 2, 9) + strikeRate('good', 1, 2, 1)).toBe(0); expect(strikeRate('good', 1, 2, 9)).toBeGreaterThan(strikeRate('good', 1, 1, 9));
  });
  it('the lure follows on its line and never catches up', () => { let x = 0, z = 4, bx = 0, bz = 0; for (let i = 0; i < 400; i++) { bz -= 0.13; bx += 0.03; [x, z] = towed(x, z, bx, bz, 17); expect(Math.hypot(x - bx, z - bz)).toBeLessThan(17.01); } expect(Math.hypot(x - bx, z - bz)).toBeCloseTo(17, 3); });
  it('each big one likes its own speed, and what is towed is real', () => {
    const w = pace => Object.fromEntries(biting({ spot: 'outer', hour: 12, tide: 0.4, lure: 'skirt', line: 'heavy', pace })); expect(w(5.1).wahoo / w(5.1).mahi).toBeGreaterThan(w(2.7).wahoo / w(2.7).mahi * 3); for (const l of TOWED) expect(LURES[l]).toBeTruthy(); expect(Object.keys(FISH).filter(k => FISH[k].troll).length).toBe(5);
  });
  it('marlin come with the warm water, and only off the outer reef', () => { const m = day => (biting({ spot: 'outer', hour: 12, tide: 0.4, lure: 'skirt', line: 'heavy', season: fishSeason(day) }).find(q => q[0] === 'marlin') || [0, 0])[1]; expect(m(60)).toBeGreaterThan(m(5) * 5); expect(Object.keys(FISH.marlin.spots)).toEqual(['outer']); });
  it('sailfish and marlin always go home, at every level', () => { for (const id of ['sailfish', 'marlin']) { expect(mayKeep(id, 200, [])).toMatchObject({ ok: false, why: 'free' }); for (const l of ['easy', 'normal', 'hard']) expect(ifWrong('free', l)).toBe('no'); } });
});
