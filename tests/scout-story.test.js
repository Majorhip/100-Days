// Scout's story (src/game/scout-story.js): when chapters are due, and which evenings Scout howls.
// The rules are pure, so they are tested straight, with no stand-ins.
import { describe, it, expect } from 'vitest';
import { CHAPTER_DAY, chapterDue, howlsTonight, moonKind, greatStormDue, SNOW_MOON_WOLVES, snowMoonWolves, moonWolves, moonPack, scoutFind, SCOUT_FINDS, taleReady, storyDay, LOCK_DIALS, LOCK_PICTURES, lockRight, isStormHour } from '../src/game/scout-story.js';

const base = { day: 25, stayed: true, scoutFriend: true, chapter: 0, chapterDay: 0, chapterDone: false, built: 6 };
const due = o => chapterDue({ ...base, ...o });

describe('chapterDue', () => {
  it('nothing before the player chooses to stay, or without Scout', () => {
    expect(due({ stayed: false })).toBe(0);
    expect(due({ scoutFriend: false })).toBe(0);
  });
  it('chapter 1 waits for the morning after the Day 20 Wolf Moon', () => {
    expect(CHAPTER_DAY[1]).toBe(21);
    expect(due({ day: 20 })).toBe(0);
    expect(due({ day: 21 })).toBe(1);
  });
  it('a player who stays late gets chapter 1 at once', () => {
    expect(due({ day: 46 })).toBe(1);
  });
  it('the next chapter needs the last one done, its own first day, and 3 days since the last began', () => {
    const after1 = { chapter: 1, chapterDay: 21, chapterDone: true };
    expect(due({ ...after1, day: 30 })).toBe(0);   // chapter 2 starts on Day 31
    expect(due({ ...after1, day: 31 })).toBe(2);
    expect(due({ ...after1, day: 31, chapterDone: false })).toBe(0);
  });
  it('a late player catches up about every 3 days', () => {
    const after1 = { chapter: 1, chapterDay: 60, chapterDone: true };
    expect(due({ ...after1, day: 62 })).toBe(0);
    expect(due({ ...after1, day: 63 })).toBe(2);
    expect(due({ chapter: 2, chapterDay: 63, chapterDone: true, day: 66 })).toBe(3);
  });
  it('only chapters that exist are given, and none after the last', () => {
    expect(due({ chapter: 1, chapterDay: 21, chapterDone: true, day: 40, built: 1 })).toBe(0);
    expect(due({ chapter: 7, chapterDay: 85, chapterDone: true, day: 99, built: 99 })).toBe(0);
  });
  it('the chapters land on the mornings after the Wolf Moons from Day 20 to Day 70', () => {
    expect(CHAPTER_DAY.slice(1, 7)).toEqual([21, 31, 41, 51, 61, 71]);
  });
  it('the Great Storm (chapter 7) comes from Day 85, the day after the stones are back', () => {
    const after6 = { chapter: 6, chapterDay: 71, chapterDone: true, built: 7 };
    expect(due({ ...after6, day: 84 })).toBe(0);
    expect(due({ ...after6, day: 85 })).toBe(7);
    expect(due({ chapter: 6, chapterDay: 90, chapterDone: true, day: 91, built: 7 })).toBe(7);   // a late player: the next day
    expect(due({ chapter: 6, chapterDay: 90, chapterDone: true, day: 90, built: 7 })).toBe(0);
  });
});

describe('howlsTonight', () => {
  it('every third evening before chapter 1', () => {
    expect([3, 4, 5, 6].map(d => howlsTonight(d, 0))).toEqual([true, false, false, true]);
  });
  it('every other evening once Ray has told the story', () => {
    expect([20, 21, 22].map(d => howlsTonight(d, 1))).toEqual([true, false, true]);
  });
});

describe('moonKind', () => {
  it('ordinary Wolf Moons until the story begins, and on days that are not Wolf Moons', () => {
    expect(moonKind(60, 0)).toBe('red');
    expect(moonKind(61, 3)).toBe('red');
    expect([20, 30, 40, 50].map(d => moonKind(d, 2))).toEqual(['red', 'red', 'red', 'red']);
  });
  it('from Day 60: snow, storm, snow, storm', () => {
    expect([60, 70, 80, 90].map(d => moonKind(d, 4))).toEqual(['snow', 'storm', 'snow', 'storm']);
  });
  it('a Snow Moon brings 8 snow wolves on Day 60 and 12 on Day 80', () => {
    expect(SNOW_MOON_WOLVES).toBe(8);
    expect([snowMoonWolves(60), snowMoonWolves(80)]).toEqual([8, 12]);
  });
  it('no pack at all on a Great Storm night: even the wolves hide', () => {
    expect(moonKind(90, 7, true)).toBe('none');
    expect(moonKind(91, 7, true)).toBe('red');   // not a Wolf Moon night anyway
    expect(moonKind(90, 7, false)).toBe('storm');
  });
});

describe('greatStormDue', () => {
  it('while chapter 7 is under way', () => {
    expect(greatStormDue(90, { ch: 7, day: 86, done: false })).toBe(true);
    expect(greatStormDue(90, { ch: 7, day: 86, done: true })).toBe(false);
  });
  it('from the dawn after the stones are back, and not before Day 85', () => {
    expect(greatStormDue(90, { ch: 6, day: 89, done: true })).toBe(true);
    expect(greatStormDue(89, { ch: 6, day: 89, done: true })).toBe(false);
    expect(greatStormDue(84, { ch: 6, day: 75, done: true })).toBe(false);
    expect(greatStormDue(90, { ch: 6, day: 80, done: false })).toBe(false);
    expect(greatStormDue(90, null)).toBe(false);
  });
});

describe('Wolf Moon sizes', () => {
  it('as the original up to Day 50 (6, 8 ... 14), then on to 22 on Day 90', () => {
    expect([10, 20, 30, 40, 50].map(moonWolves)).toEqual([6, 8, 10, 12, 14]);
    expect([60, 70, 80, 90].map(moonWolves)).toEqual([16, 18, 20, 22]);
  });
  it('4 wolves out at once, 5 from Day 80', () => {
    expect([10, 70, 80, 90].map(moonPack)).toEqual([4, 4, 5, 5]);
  });
});

describe("the story's day starts at dawn", () => {
  it('before 6:00 it is still the day before', () => {
    expect([storyDay(51, 0.1), storyDay(51, 5.9), storyDay(51, 6), storyDay(51, 23)]).toEqual([50, 50, 51, 51]);
  });
});

describe("the middle days' small surprises", () => {
  it("Scout brings a find every fourth morning, the same one for the same day", () => {
    const days = Array.from({ length: 40 }, (_, i) => 30 + i).filter(d => scoutFind(d));
    expect(days.every(d => d % 4 === 2)).toBe(true);
    expect(days).toHaveLength(10);
    expect(scoutFind(34)).toEqual(scoutFind(34));
    expect(SCOUT_FINDS.every(([id, n]) => typeof id === 'string' && n > 0)).toBe(true);
  });
  it("Ray's tales: a new one 3 days after the last, until there are none left", () => {
    expect(taleReady(30, 0, undefined, 6)).toBe(true);
    expect(taleReady(32, 1, 30, 6)).toBe(false);
    expect(taleReady(33, 1, 30, 6)).toBe(true);
    expect(taleReady(99, 6, 30, 6)).toBe(false);
  });
});

describe('isStormHour', () => {
  it('the Great Storm blows from 20:00 until dawn', () => {
    expect([19.9, 20, 23, 2, 5.4, 5.5, 12].map(isStormHour)).toEqual([false, true, true, true, true, false, false]);
  });
});

describe("Tomas's box (the guardians' lock)", () => {
  it('three dials, each turning through five pictures', () => {
    expect(LOCK_DIALS.map(d => d[0])).toEqual(['tree', 'dunes', 'snowflake']);
    expect(LOCK_PICTURES).toHaveLength(5);
  });
  it('opens with the guardians: bear, scorpion, white bear', () => {
    expect(lockRight(['bear', 'scorpion', 'whitebear'])).toBe(3);
  });
  it('says how many dials are right, not which', () => {
    expect(lockRight(['bear', 'wolf', 'whitebear'])).toBe(2);
    expect(lockRight(['whitebear', 'scorpion', 'bear'])).toBe(1);
    expect(lockRight(['rabbit', 'rabbit', 'rabbit'])).toBe(0);
  });
});
