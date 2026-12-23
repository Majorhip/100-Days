// Mags' three hens, behind the museum (../ALIVE-PLAN.md, step 6). The rules are in src/game/hens.js; src/world/hens.js moves them.
// Standing rule: no three.js, no page.

/* places, in metres. yard: the middle of where they scratch, and how far they go from it; roost: on the rail (up: how high); nest: the box with straw; row: in the
   dry under the coop, when it rains; dust: the bare patch; tin: where the grain is kept; feed: where it lands */
const YARD = { x: -240.2, z: 256.4, r: 3.4 }, COOP = { x: -237.25, z: 256.2, w: 2.3, d: 1.15, up: 0.42 };
const HEN_AT = {
  roost: [[COOP.x + 0.1, 255.7], [COOP.x + 0.1, 256.1], [COOP.x + 0.1, 256.5]], nest: [COOP.x - 0.05, 257.1], row: [[COOP.x - 0.30, 255.5], [COOP.x - 0.30, 255.95], [COOP.x - 0.30, 256.4]],
  dust: [[-239.6, 253.6], [-240.2, 254.1], [-240.3, 253.4]], shade: [[COOP.x - 0.35, 255.5], [COOP.x - 0.35, 256.0], [COOP.x - 0.30, 256.5]], tin: [-237.0, 258.4], feed: [-239.2, 257.7]
};
/* metres a second; and metres. aside: they walk off when you are so near; cross: and so near, the cross one stops walking off */
const HEN_GO = { walk: 0.34, run: 1.3 }, HEN_FAR = { aside: 1.5, cross: 2.4 };
/* their day. up, bed: hours; lay: one of them sits in the box from and to; dust: at midday; hot: hours when they stand in the shade in the hot months.
   round: what they do the rest of the time, one after another. (Awake hens scratch and peck for about 61% of the time [35]) */
const HEN_DAY = { up: 5.8, bed: 18.4, lay: [7.4, 8.6], dust: [11.4, 13.2], hot: [10.5, 16], round: ['scratch', 'peck', 'scratch', 'look', 'peck', 'walk', 'scratch', 'peck', 'stand'] };
/* for how many seconds: [shortest, longest] */
const HEN_LONG = { scratch: [9, 17], peck: [6, 13], look: [2, 4], walk: [3, 6], stand: [5, 9] };
/* the grain: how long they eat, in seconds, and how long until they want more */
const GRAIN = { eat: 26, wait: 60 };
const HEN_SAYS = { tin: 'Scatter some grain', full: ['The hens have had enough grain. They still want more.', 'The hens are full. They look like three fat cushions.'], egg: 'Take the egg', broody: ['This hen is sitting on her eggs. She does not want to move.', 'This hen is sitting on her eggs. If you touch them, she will peck you.'], cross: ['This hen is very cross. Stand back a bit!', 'The cross hen puffs up her feathers. Now she looks like an angry pillow.', 'BUK-AWK! That is hen language for "go away".'], got: '🥚 One egg. Still warm.' };
export { YARD, COOP, HEN_AT, HEN_GO, HEN_FAR, HEN_DAY, HEN_LONG, GRAIN, HEN_SAYS };
