// The three dolphins (../ALIVE-PLAN.md, step 8). The rules are in src/game/dolphins.js; src/world/dolphins.js moves them.
// Standing rule: no three.js, no page.

/* metres a second. The rule at sea is real [27]: hold steady, and they may choose to ride your bow. calm: the fastest your boat may go; turn: how hard it may
   turn (radians a second); lose: seconds of too much of that, and they leave */
const POD_GO = { travel: 2.8, ring: 2.2, rest: 0.7, most: 12, calm: 8.5, slow: 2, turn: 0.32, lose: 1.6 };
/* where each swims, from the middle of the group: [to the side, ahead]. bow: from the front of your boat */
const POD = { travel: [[0, 1.5], [-2.3, -1.2], [2.6, -2.6]], bow: [[-1.5, 1.6], [1.7, 0.9], [0.3, 4.2]], rest: [[0, 0.6], [-1.5, -0.4], [1.6, -0.8]] };
/* seconds. breath: about 15 between two; leap: at least this long between two jumps; ride: how long they stay on your bow; stay: round a boat that lies still, or
   feeding; wait: until they come again */
const POD_T = { breath: [12, 19], leap: [5, 12], ride: [45, 80], stay: [50, 85], wait: [60, 150], first: 6 };
/* metres: from: how far away they come from (and go to); shore: how far off they pass when you are on land; deep: the water they need */
const POD_FAR = { from: [85, 110], shore: 38, gone: 125, deep: 1.9 };
/* the river mouth: they come in over the bar when it is deep enough (metres), as far as the jetty's reach */
const MOUTH = { out: [75, 192], in: [-196, 176], bar: 1.75, near: 210 };
export { POD_GO, POD, POD_T, POD_FAR, MOUTH };
