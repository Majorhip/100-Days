// Scout's numbers and words (../ALIVE-PLAN.md, step 4). The rules are in src/game/scout.js; src/world/scout.js moves him.
// Standing rule: no three.js, no page.

/* metres. roam: how far he goes from his bed by himself; known: as far as he goes with you; greet: he comes to say hello when you are so near his bed;
   croc: he growls at one from here; shy: and stays so far from it, and from the edge of its water */
const SCOUT_FAR = { roam: 4.5, known: 40, greet: 13, croc: 14, shy: 8 };
/* metres a second: a stroll, a trot, and as fast as he can */
const SCOUT_GO = { walk: 0.66, trot: 1.75, run: 3.2 };
/* his day at home: [from this hour, what]. what: a list means one after the other.
   sleep: on his bed; stretch; round: sniffs round the camp; look: sits and looks; shade: a nap in the shade; fire: lies by the fire; bed: lies by his bed */
const SCOUT_DAY = [[0, ['sleep']], [5.6, ['stretch', 'round', 'look']], [8, ['look', 'round', 'bed']], [11, ['shade']], [15, ['round', 'look', 'bed']], [18, ['fire']], [21.5, ['sleep']]];
/* what is different in his days (src/data/alive.js), put in place of something above */
const SCOUT_SPELL = { digging: { look: 'hole', bed: 'hole' }, shadow: {}, guarding: { look: 'edge', bed: 'edge', round: 'edge' }, lazy: { round: 'bed', look: 'bed', edge: 'bed', stretch: 'bed' } };
/* how long he does one thing before the next, in seconds: [shortest, longest] */
const SCOUT_LONG = { stretch: [3, 4], round: [30, 55], look: [18, 40], hole: [14, 26], edge: [60, 120], shade: [200, 400], fire: [200, 400], bed: [40, 90], sleep: [300, 600] };
/* the stick: throw: how far, the first of these that is safe; keep: seconds he waits for you to throw it again */
const STICK = { throw: [10, 8, 6, 4.5], keep: 25 };
export { SCOUT_FAR, SCOUT_GO, SCOUT_DAY, SCOUT_SPELL, SCOUT_LONG, STICK };
