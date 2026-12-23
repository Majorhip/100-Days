// The two reef sharks (../ALIVE-PLAN.md, step 8). Nobody is ever bitten. The rules are in src/game/sharks.js; src/world/sharks.js moves them.
// Standing rule: no three.js, no page.

/* the whitetip's two flat stones on the reef. bed: where it lies, from the stone; yaw: which way it looks */
const LEDGES = { this: { x: 252, z: 240 }, next: { x: 306, z: 408 } }, BED = { x: -0.45, z: 0.35, yaw: -1.9, k: 1.25 };
/* the blacktip's beaches: from z to z. It follows the edge of the water while the tide comes in. deep: in how much water, in metres */
const EDGES = { town: { z: [285, 395] }, long: { z: [430, 575] } }, EDGE = { deep: 0.62, least: 0.40 };
/* hours: the whitetip sleeps by day [31], and swims about from dusk; the blacktip is only there by day (nobody would see it at night) */
const SHARK_DAY = { bed: 7, up: 17.2, dawn: 5.8, dark: 19 };
/* metres. wake: nearer, and the whitetip swims off; back: it comes home when you are this far from its stone; shy: the blacktip turns away; see: made and moved from here */
const SHARK_FAR = { wake: 3, back: 7, shy: 6, round: [9, 14], see: 75 };
/* metres a second; dart: the blacktip after small fish. long: how long each is, in metres */
const SHARK_GO = { cruise: 0.8, off: 1.6, edge: 0.75, shy: 1.9, dart: 2.4 }, SHARK_LONG = { whitetip: 1.45, blacktip: 0.95 };
export { LEDGES, BED, EDGES, EDGE, SHARK_DAY, SHARK_FAR, SHARK_GO, SHARK_LONG };
