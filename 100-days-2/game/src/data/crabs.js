// The mud crabs and their burrows (../ALIVE-PLAN.md, step 7). The rules are in src/game/crabs.js; src/world/crabs.js moves them.
// (The crab pots and what you catch in them are in src/data/estuary.js, and have nothing to do with this.)
// Standing rule: no three.js, no page.

/* burrows: one or none in every square of the mangrove mud this big (metres); share: how many squares have one; low, high: how high the mud is, so
   the tide covers and uncovers them; croc: never this near to where a croc comes out */
const BURROW = { grid: 13, share: 0.7, low: 0.0, high: 1.05, croc: 42 };
/* metres. eyes: its eyes come up; claws: its claws go up; run: and nearer than this it doesn't wait; again: it comes out again when you are this far away */
const CRAB_FAR = { eyes: 5, claws: 3.2, run: 1.5, again: 5.5 };
/* how many are out of the burrow, of all of them: by the tide, by day and by night, and by what they are busy with. Mostly still, best on a low and
   rising tide, more after dark */
const CRAB_OUT = { tide: { up: 0.85, low: 0.80, down: 0.50, high: 0.35 }, dark: 1.35, spell: { feeding: 1.1, moulting: 0.8, moving: 1.2 } };
/* metres a second (its model, src/data/gaits.js, is made for these); seconds: claws up, and hidden after a fright, the boldest and the shyest */
const CRAB_GO = { walk: 0.18, run: 1.08, warn: 1.8, hide: [14, 45] };
/* seconds it does something, and how far from its door it goes to eat */
const CRAB_LONG = { door: [14, 34], eat: [6, 13] }, CRAB_WAY = { feeding: 2.2, moulting: 1.6, moving: 7 };
export { BURROW, CRAB_FAR, CRAB_OUT, CRAB_GO, CRAB_LONG, CRAB_WAY };
