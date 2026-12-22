// Towing lures behind the boat: how fast is right, and how soon something takes one. Pure rules: plain values in, results
// out. The numbers are in src/data/troll.js.
import { TROLL } from '../data/troll.js';

/** 'still', 'slow', 'good' or 'fast' */
const trollPace = v => v < TROLL.still ? 'still' : v < TROLL.good[0] ? 'slow' : v <= TROLL.good[1] ? 'good' : 'fast';
/** the chance of a strike in one second. act: activity() for the water you are over; lines: how many are out; long: seconds
 *  they have been swimming properly */
const strikeRate = (pace, act, lines, long) => pace !== 'good' || long < TROLL.settle ? 0 : TROLL.rate * act * (lines > 1 ? TROLL.two : 1);
/** where a towed lure goes: it follows the boat at the end of its line. Returns [x, z] */
function towed(x, z, bx, bz, line) { const dx = x - bx, dz = z - bz, d = Math.hypot(dx, dz); return d <= line ? [x, z] : [bx + dx / d * line, bz + dz / d * line]; }

export { trollPace, strikeRate, towed };
