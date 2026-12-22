// Survival rules (src/game/survival.js), tested in Node against the real code. The numbers for hunger, thirst
// and health are game 1's; warmth is gone, and rest, the longer day and the midday sun are new (PLAN.md, section 10).
import { describe, it, expect, beforeEach } from 'vitest';
import { vi } from 'vitest';

const h = vi.hoisted(() => ({ G: null }));
vi.mock('../../src/state.js', () => ({ get G() { return h.G; } }));
vi.mock('../../src/player/inventory.js', () => ({}));   // load-order imports: not needed in Node
vi.mock('../../src/gfx/update.js', () => ({}));

const { ambientTempRule, survivalStepRule, SURV, BEDS, sleepPlan } = await import('../../src/game/survival.js');
const { seasonAt } = await import('../../src/game/season.js');
const { ITEMS } = await import('../../src/data/items.js');
const { DIFFICULTY, levelOf } = await import('../../src/data/difficulty.js');
const { HOUR_SECONDS, TICK, DAY_LENGTH_SECONDS } = await import('../../src/core/constants.js');

/** a fresh player; ctx holds what the step is given (no extra thirst) */
let ctx;
function fresh(p = {}) {
  h.G = { weather: 'clear', p: { x: 0, z: 0, y: 2, hp: 100, maxHp: 100, food: 80, water: 80, rest: 100, stam: 100, ...p } };
  ctx = { thirst: 1 };
  return h.G.p;
}
/** one survival step with the current ctx plus extra flags; returns the blackout cause */
const survivalStep = (gh, extra) => survivalStepRule(gh, { ...ctx, ...extra });
beforeEach(() => fresh());
const close = (a, b) => expect(a).toBeCloseTo(b, 6);

describe('time', () => {
  it('a game day is 20 real minutes (game 1: 8); the simulation ticks 30 times a second', () => {
    expect(DAY_LENGTH_SECONDS).toBe(1200);
    expect(HOUR_SECONDS).toBe(50);
    expect(TICK).toBeCloseTo(1 / 30, 12);
  });
});

describe('survivalStep: hunger and thirst (per game hour)', () => {
  it('the rates', () => { expect(SURV).toEqual({ food: 3.0, water: 3.8, rest: 2.5, tired: 30, weary: 10 }); });
  it('awake: food -3.0/h, water -3.8/h', () => {
    const p = fresh(); survivalStep(1, {}); close(p.food, 77); close(p.water, 76.2);
  });
  it('sprinting: food x1.6, water x1.5', () => {
    const p = fresh(); survivalStep(1, { sprint: true }); close(p.food, 80 - 4.8); close(p.water, 80 - 5.7);
  });
  it('asleep: both at half rate, whatever the sun was doing', () => {
    const p = fresh(); survivalStep(1, { sleeping: 10, thirst: 2 }); close(p.food, 78.5); close(p.water, 78.1);
  });
  it('the sun makes you thirstier, not hungrier', () => {
    const p = fresh(); ctx.thirst = 1.3; survivalStep(1, {}); close(p.food, 77); close(p.water, 80 - 4.94);
  });
  it('meters never go below 0', () => {
    const p = fresh({ food: 1, water: 1 }); survivalStep(1, {}); expect(p.food).toBe(0); expect(p.water).toBe(0);
  });
  it('the simulation is linear: 30 ticks a second for a whole day equals one 24 h step', () => {
    const a = fresh({ food: 100, water: 100 }); for (let i = 0; i < 24 * 50 * 30; i++) survivalStep(TICK / HOUR_SECONDS, {});
    const af = a.food, aw = a.water;
    const b = fresh({ food: 100, water: 100 }); survivalStep(24, {});
    expect(af).toBeCloseTo(b.food, 6); expect(aw).toBeCloseTo(b.water, 6);
  });
});

describe('difficulty', () => {
  it('Normal is the game as it was; Easy and Hard scale hunger and thirst', () => {
    expect(DIFFICULTY.normal.hunger).toBe(1);
    let p = fresh(); survivalStep(1, { rate: DIFFICULTY.easy.hunger }); close(p.food, 80 - 2.4); close(p.water, 80 - 3.04);
    p = fresh(); survivalStep(1, { rate: DIFFICULTY.hard.hunger }); close(p.food, 80 - 3.6); close(p.water, 80 - 4.56);
  });
  it('damage from animals, for when there are some', () => { expect([DIFFICULTY.easy.hurt, DIFFICULTY.normal.hurt, DIFFICULTY.hard.hurt]).toEqual([0.7, 1, 1.3]); });
  it('a save without a level (older saves, Normal games) is Normal', () => {
    expect(levelOf({})).toBe('normal'); expect(levelOf({ diff: 'hard' })).toBe('hard'); expect(levelOf({ diff: 'silly' })).toBe('normal');
  });
});

describe('rest', () => {
  it('2.5 an hour while awake: tired after 28 hours, very tired after 36, asleep on your feet after 40', () => {
    const p = fresh({ food: 100, water: 100 }); survivalStep(28, {}); close(p.rest, SURV.tired); survivalStep(8, {}); close(p.rest, SURV.weary);
    fresh({ rest: 2 }); expect(survivalStep(1, {})).toBe('sleep'); expect(h.G.p.rest).toBe(0);
  });
  it('8 hours in a bed fills it, 10 under a lean-to, longer on the ground', () => { for (const [k, n] of [['bed', 8], ['shelter', 10], ['ground', 12.5]]) { const p = fresh({ rest: 0 }); survivalStep(n, { sleeping: BEDS[k].fill, heal: BEDS[k].heal }); close(p.rest, 100); } });
  it('you can sleep once you are under 70, which is 12 hours after waking up rested', () => {
    expect(sleepPlan(18, 70, 'bed').ok).toBe(false); expect(sleepPlan(18, 69.9, 'bed').ok).toBe(true); expect(sleepPlan(9, 92.5, 'bed').wait).toBeCloseTo(9, 9);
  });
  it('in the evening there is a choice: until 6 am, or until rested', () => {
    expect(sleepPlan(21, 60, 'bed')).toMatchObject({ ok: true, morning: 9, full: 3.2 }); expect(sleepPlan(2, 20, 'bed')).toMatchObject({ morning: 4, full: 6.4 }); expect(sleepPlan(13, 60, 'shelter')).toMatchObject({ morning: null, full: 4 });
  });
  it('a night awake is fine: sleeping every second night never lets you drop', () => {
    const p = fresh(); let hour = 6, low = 100; for (let n = 0; n < 20; n++) { survivalStep(38, {}); hour = (hour + 38) % 24; low = Math.min(low, p.rest); expect(p.rest).toBeGreaterThan(0); const q = sleepPlan(hour, p.rest, 'bed'); expect(q.ok).toBe(true); survivalStep(10, { sleeping: 12.5, heal: 7 }); hour = (hour + 10) % 24; } expect(low).toBeLessThan(SURV.weary);
  });
});

describe('survivalStep: health', () => {
  it('well fed and watered (both > 25), and not worn out: +2.5/h awake', () => {
    const p = fresh({ hp: 50 }); survivalStep(1, {}); close(p.hp, 52.5); const q = fresh({ hp: 50, rest: 8 }); survivalStep(1, {}); close(q.hp, 50);
  });
  it('asleep: +4/h in a shelter, +7/h in a bed, +2/h on the ground', () => {
    let p = fresh({ hp: 50 }); survivalStep(1, { sleeping: 10, heal: 4 }); close(p.hp, 54);
    p = fresh({ hp: 50 }); survivalStep(1, { sleeping: 12.5, heal: 7 }); close(p.hp, 57); expect(Object.values(BEDS).map(b => b.heal)).toEqual([7, 4, 4, 5, 2]);
  });
  it('starving -5/h, dehydrated -7/h, and they add up', () => {
    let p = fresh({ food: 0, hp: 50 }); survivalStep(1, {}); close(p.hp, 45);
    p = fresh({ water: 0, hp: 50 }); survivalStep(1, {}); close(p.hp, 43);
    p = fresh({ food: 0, water: 0, hp: 50 }); survivalStep(1, {}); close(p.hp, 38);
  });
  it('no healing while any meter is 25 or below (but no damage either if none is empty)', () => {
    const p = fresh({ hp: 50, food: 20 }); survivalStep(1, {}); close(p.hp, 50);
  });
  it('health reaching 0 while awake blacks you out; the cause is thirst, then hunger', () => {
    fresh({ hp: 1, food: 0, water: 0 }); expect(survivalStep(1, {})).toBe('thirst');
    fresh({ hp: 1, food: 0 }); expect(survivalStep(1, {})).toBe('hunger');
    fresh(); expect(survivalStep(1, {})).toBe(null);
  });
  it('asleep, health never drops below 5 and you do not black out', () => {
    const p = fresh({ hp: 6, food: 0, water: 0 });
    expect(survivalStep(1, { sleeping: 10 })).toBe(null); expect(p.hp).toBe(5);
  });
});

describe('the temperature', () => {
  let c; beforeEach(() => { c = { season: seasonAt(1), night: 0, hour: 12, weather: 'clear', sheltered: false, fireDist: null, onWater: false, inWater: false }; });
  const T = () => ambientTempRule(c).T, thirst = () => ambientTempRule(c).thirst;
  it('goes with the season: 26° at noon and 17° at midnight on day 1, 32° and 24° on day 45', () => { expect(T()).toBe(26); c.night = 1; expect(T()).toBe(17); c.season = seasonAt(45); expect(T()).toBe(24); c.night = 0; expect(T()).toBe(32); });
  it('rain -4, storm -5, in the water -4, by the fire +10', () => { c.weather = 'rain'; expect(T()).toBe(22); c.weather = 'storm'; expect(T()).toBe(21); c.weather = 'clear'; c.inWater = true; expect(T()).toBe(22); c.inWater = false; c.fireDist = 2; expect(T()).toBe(36); c.fireDist = 5; expect(T()).toBe(31); c.fireDist = 8; expect(T()).toBe(26); });
  it('the midday sun in the hot months: 1.3 times as thirsty, 1.2 on the water, not in the shade', () => {
    expect(thirst()).toBe(1); c.season = seasonAt(45); expect(thirst()).toBe(1.3); c.onWater = true; expect(thirst()).toBeCloseTo(1.56, 9); c.hour = 9; expect(thirst()).toBe(1.2); c.onWater = false; expect(thirst()).toBe(1);
    c.hour = 12; c.sheltered = true; expect(thirst()).toBe(1); c.sheltered = false; c.weather = 'cloudy'; expect(thirst()).toBe(1); c.weather = 'clear'; c.inWater = true; expect(thirst()).toBe(1);
  });
});

describe('balance: energy (the food meter) over a day', () => {
  // A standard day: awake 06:00-21:00 (15 h), asleep 21:00-06:00 (9 h). Beds let you sleep
  // from 19:00, so an early sleeper uses a little less.
  const day = () => { const p = fresh({ food: 100, water: 100 }); survivalStep(15, {}); survivalStep(9, { sleeping: 10 }); return 100 - p.food; };
  const DRAIN = 15 * 3.0 + 9 * 1.5;
  it(`a standard day costs ${DRAIN} energy (15 h awake at 3.0, 9 h asleep at 1.5)`, () => { close(day(), DRAIN); });

  const food = id => ITEMS[id].food.food;
  it('cooking a fish makes it worth four times as much; raw fish also costs health', () => {
    expect([food('rawfish'), food('fish')]).toEqual([8, 32]); expect(ITEMS.rawfish.food.hp).toBe(-5);
  });
  it('to break even on a standard day you eat 9.8 berries, or 5.8 coconuts, or 1.8 cooked fish', () => {
    const need = id => +(DRAIN / food(id)).toFixed(1);
    expect({ berries: need('berries'), coconut: need('coconut'), fish: need('fish') }).toEqual({ berries: 9.8, coconut: 5.8, fish: 1.8 });
  });
});
