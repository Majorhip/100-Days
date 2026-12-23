// What the sharks do. Pure rules: plain values in, results out (no three.js, page or R). None of them ever bites.
import { SHARK_DAY as D, SHARK_FAR as F } from '../data/sharks.js';

/** the whitetip: 'sleep' or 'cruise' */
const whitetipDay = hour => hour >= D.bed && hour < D.up ? 'sleep' : 'cruise';
/** is the blacktip along the edge now? part: of the tide ('up' is rising) */
const blacktipHere = (hour, part) => part === 'up' && hour > D.dawn && hour < D.dark;
/** does it mind you? d: metres */
const whitetipMinds = d => d < F.wake, blacktipMinds = d => d < F.shy;
export { whitetipDay, blacktipHere, whitetipMinds, blacktipMinds };
