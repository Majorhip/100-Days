// What the green turtle does. Pure rules: plain values in, results out (no three.js, page or R).
import { BREATH, TURTLE_FAR as F, TURTLE_DAY as D } from '../data/turtle.js';
import { chance } from './money.js';

/** what she is busy with at this hour: 'eat' or 'sleep' */
const turtleDay = hour => hour >= D.up && hour < D.noon || hour >= D.again && hour < D.bed ? 'eat' : 'sleep';
/** seconds until her next breath: about 75, never quite the same */
const nextBreath = (day, n) => BREATH.every + (chance(day * 50 + n, 'breath') * 2 - 1) * BREATH.sway;
/** how she takes you: '' not at all, 'turn' (a bend round you) or 'flee'. speed: yours; ring: how used to you she is (src/game/used.js), 1 or less */
const turtleMinds = (far, speed, ring = 1) => far < F.chase * ring && speed > F.fast ? 'flee' : far < F.turn * ring ? 'turn' : '';
export { turtleDay, nextBreath, turtleMinds };
