// The hermit crabs and the gobies in the rockpools (../ALIVE-PLAN.md, step 7). What you find when you look in a pool, its words and its bait are
// in src/data/rockpools.js, and nothing of that changes here. The rules: src/game/poolfolk.js; they move in src/world/poolfolk.js.
// Standing rule: no three.js, no page.

/* metres: they are there from this near a pool. A crab pops in when you are nearer than `near`, or come quickly nearer than `quick`, or your shadow slides over it.
   A goby darts away when you lean in */
const POOL_SEE = 8, POOL_FAR = { near: 0.9, quick: 2.6, shade: 0.35, goby: 2.0, dart: 3.4 };
/* seconds a crab stays in its shell: each has its own, always the same. For looking about, feeling, a stretch of walking */
const HERMIT = { hid: [4, 15], stay: [2, 6], feel: [2.4, 7], burst: [0.7, 2.2], walk: 0.0985, swap: 0.12, most: 4, usual: 2, bigTide: 2.2 };
/* seconds: a goby sits; it stays under its ledge. hop: [metres, seconds, how high] of one jump */
const GOBY = { all: 3, sit: [5, 16], hid: [4, 9], dart: 0.7, reach: 0.95, hop: [1.05, 0.45, 0.32], trips: 45 };
export { POOL_SEE, POOL_FAR, HERMIT, GOBY };
