// The humpback whales (../ALIVE-PLAN.md, step 8). The rules are in src/game/whale.js; src/world/whale.js draws them.
// Standing rule: no three.js, no page.

/* their way past the headland, from the south to the north: in deep water all along, and nearest to the flat rocks in the middle. On days 1 to 15 they go
   north; from day 16 they go back south, the same way */
const TRACK = [[660, 1185], [430, 1105], [265, 1005], [178, 930], [196, 880], [270, 893], [390, 912], [530, 835], [590, 640], [590, 410]];
/* last: the last day of whales; back: from this day they swim south; calf: from this day it is a mother with her calf. start: the hour they come by; speed:
   metres a second; round: seconds from one deep dive to the next; under: how deep it swims between two breaths; calf's size */
const WHALE = { last: 30, back: 16, calf: 21, start: 6, speed: 1.9, round: 118, under: 1.95, small: 0.42 };
/* metres. The real rules at sea [27]: slowly inside 300, and never nearer than 100. see: it is drawn from here; wave: so near the headland it waves */
const WHALE_FAR = { slow: 300, no: 100, see: 400, wave: 330 };
const LOOKOUT = [-20, 900];   // the flat rocks of the headland
export { TRACK, WHALE, WHALE_FAR, LOOKOUT };
