// The agile wallabies: two mobs of three (../ALIVE-PLAN.md, step 6). The rules are in src/game/wallabies.js; src/world/wallabies.js moves them.
// Standing rule: no three.js, no page.

/* the mobs. home, away: the middle of the grass they eat, in ordinary weeks and in the weeks of the new grass; cover: the bush they bolt for */
const MOBS = {
  mob1: { home: [-256, 356], away: [-306, 398], cover: [-281, 334] },    // the grass behind the camp
  mob2: { home: [-388, 258], away: [-404, 286], cover: [-352, 214] }     // the bush edge, across from the bend in the river
};
/* metres. see: they look up; tap: one of them taps a foot; bolt: thump, and all of them are gone. still: you have stood still for so many seconds, and
   then only this much of the distance counts. jumpy: in a nervous week, this much more. back: quiet for so many seconds, and they come out again */
const WALLABY_FAR = { see: 25, tap: 15, bolt: 9, still: 5, calm: 0.3, jumpy: 1.35, back: 14, roam: 9 };
/* metres a second. (Real ones reach 14 or so; you run at 8.4) */
const WALLABY_GO = { graze: 0.26, hop: 2.2, bolt: 6.2 };
/* they graze from late afternoon to early morning, and rest in the shade in between. [from, to] of the rest; on hot days it is longer */
const WALLABY_DAY = { rest: [8.5, 15.5], hot: [7.5, 16.5], graze: ['graze', 'graze', 'move', 'graze', 'look', 'graze', 'move', 'lick'] };
const WALLABY_LONG = { graze: [12, 26], move: [3, 9], look: [3, 6], lick: [5, 9], lie: [60, 120], sit: [15, 30] };
export { MOBS, WALLABY_FAR, WALLABY_GO, WALLABY_DAY, WALLABY_LONG };
