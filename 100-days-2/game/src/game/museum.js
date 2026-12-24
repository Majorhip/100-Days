// The museum's rules: what you have looked at, and what is in the Wren's case. Plain values in, results out (no three.js, page or R).
import { ROOM, SHOW, CASE } from '../data/museum.js';

const SHOWN = Object.keys(SHOW);
/** how many different things you have looked at. seen: { id: the day } */
const seenCount = seen => SHOWN.filter(id => seen && seen[id]).length;
/** looks at one thing. Gives { first: never seen before, all: that was the last one } and writes it down in seen */
function lookAt(seen, id, day) { const first = !seen[id]; if (first) seen[id] = Math.max(1, day); return { first, all: first && seenCount(seen) === SHOWN.length }; }
/** what is in the case: 'none', 'spoon' or 'all'. is: G.story.is */
const caseOf = is => is && is.pudding ? 'all' : is && is.spoon ? 'spoon' : 'none';
/** the case's words. card: which card you chose, as words */
const caseWords = (is, card) => CASE[caseOf(is)].map(l => l.replace('{card}', card));
/** from the room's own directions to the world, and is this spot inside? m: this far from the walls */
const inRoom = (x, z) => ({ x: ROOM.x + z, z: ROOM.z - x });
const isIn = (x, z, m = 0) => Math.abs(x - ROOM.x) < ROOM.d / 2 - m && Math.abs(z - ROOM.z) < ROOM.w / 2 - m;

export { SHOWN, seenCount, lookAt, caseOf, caseWords, inRoom, isIn };
