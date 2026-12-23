// The goanna, a lace monitor (../ALIVE-PLAN.md, step 6). The rules are in src/game/goanna.js; src/world/goanna.js moves it.
// Standing rule: no three.js, no page.

/* sun: its warm places, one a day; round: where its long walk goes: the forest edge, round the back of the town, and home; bed: the tree it sleeps in is the
   nearest good one to here. (If you have a camp near here, it goes by there as well) */
const GOANNA_AT = { sun: [[-279, 300], [-289, 306], [-275, 291]], round: [[-280, 284], [-270, 280], [-256, 282], [-249, 270], [-262, 268], [-276, 274], [-289, 281], [-297, 303], [-286, 312]], bed: [-285, 288], camp: 75 };
/* the trees it goes up: the ones with one straight trunk. How far the bark is from the middle, in metres for a tree of size 1: a row for every 0.6 m from
   0.4 up, and in it the eight directions, from +z round by +x. (Measured from the shapes in assets/nature/game) */
const GOANNA_TREES = {
  ash: [[0.30, 0.31, 0.31, 0.31, 0.31, 0.30, 0.29, 0.29], [0.28, 0.30, 0.32, 0.32, 0.30, 0.25, 0.24, 0.25], [0.21, 0.30, 0.33, 0.33, 0.31, 0.24, 0.20, 0.19], [0.18, 0.30, 0.34, 0.35, 0.27, 0.20, 0.16, 0.16], [0.13, 0.29, 0.33, 0.33, 0.29, 0.19, 0.14, 0.13], [0.17, 0.28, 0.32, 0.31, 0.27, 0.13, 0.12, 0.13]],
  casuarina: [[0.28, 0.29, 0.30, 0.29, 0.29, 0.27, 0.27, 0.27], [0.25, 0.29, 0.31, 0.30, 0.28, 0.24, 0.21, 0.22], [0.23, 0.29, 0.32, 0.31, 0.27, 0.21, 0.16, 0.17], [0.20, 0.25, 0.29, 0.29, 0.26, 0.21, 0.17, 0.16], [0.16, 0.21, 0.29, 0.27, 0.26, 0.22, 0.17, 0.15]]
};
/* metres. care: farther than this it takes no notice; puff: nearer than this it puffs up; run: and nearer than this it is up the nearest tree; down: it comes
   down again when you have been this far away for `calm` seconds */
const GOANNA_FAR = { care: 8, puff: 4, run: 3, down: 11, calm: 9 };
/* metres a second; and how high up the trunk it goes: to hide from you, and to sleep */
const GOANNA_GO = { walk: 0.36, run: 3.0, climb: 0.75, high: 2.3, bed: 3.3 };
/* its day, by week: out of its tree from, in the sun until, on the move until, in its tree again. It is late on cool mornings in the dry */
const GOANNA_DAY = { walk: [7.5, 9.8, 17.4, 18.2], spot: [8, 13.5, 16.6, 17.6], full: [9.5, 14, 14.5, 15.2], cool: 1.2 };
const GOANNA_LONG = { nose: [7, 14], dig: [5, 9], tall: [4, 7], look: [3, 6] };
export { GOANNA_AT, GOANNA_TREES, GOANNA_FAR, GOANNA_GO, GOANNA_DAY, GOANNA_LONG };
