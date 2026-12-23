// What the dolphins do. Pure rules: plain values in, results out (no three.js, page or R).
import { POD_GO as GO, MOUTH } from '../data/dolphins.js';
import { chance } from './money.js';

/** is your boat easy to ride with? speed in metres a second, turn in radians a second */
const steady = (speed, turn) => speed <= GO.calm && Math.abs(turn) <= GO.turn;
/** what they do about it. fret: seconds of unsteady driving so far. Returns { act: 'bow' | 'stay' | 'leave', fret } */
function podBoat(speed, turn, fret, dt) { const ok = steady(speed, turn); fret = ok ? Math.max(0, fret - dt * 0.7) : fret + dt; return { act: fret > GO.lose ? 'leave' : speed > GO.slow ? 'bow' : 'stay', fret }; }
/** may they be here at all? In the river mouth only when the bar is deep enough */
const podHere = (spell, weather, inRiver, bar) => weather !== 'storm' && (spell === 'bay' ? !inRiver : spell === 'river' ? inRiver && bar > MOUTH.bar : false);
/** a number of seconds between two, always the same for this day and this one */
const between = ([a, b], day, id, n) => a + (b - a) * chance(day * 90 + n, id);
export { steady, podBoat, podHere, between };
