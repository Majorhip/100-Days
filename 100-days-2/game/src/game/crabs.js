// What a mud crab means to do. Pure rules: plain values in, results out (no three.js, page or R).
import { CRAB_FAR as F, CRAB_OUT as O, CRAB_GO, CRAB_LONG } from '../data/crabs.js';
import { chance } from './money.js';
import { crabKeen } from './estuary.js';

const dark = h => h < 6 || h >= 18.3;
/** how many of them are out now, 0 to 1. part: of the tide, up, high, down or low; water: degrees */
const crabShare = ({ part, hour, water, spell }) => Math.min(1, (O.tide[part] || 0.5) * (dark(hour) ? O.dark : 1) * (O.spell[spell] || 1) * (0.55 + 0.45 * crabKeen(water)));
/** is this one out? It stays out, or in, for about an hour. id: of its burrow */
const crabOut = (id, day, hour, now) => !moults(id, now.spell) && chance(day * 24 + Math.floor(hour + chance(1, 'crab' + id)), 'crab' + id) < crabShare({ ...now, hour });
/** half of them change their shell in those weeks: hidden, and the old one lies at the door */
const moults = (id, spell) => spell === 'moulting' && chance(3, 'shell' + id) < 0.5;
/** what it does next at home: mostly nothing at all. n: how many things it has done */
const crabDoes = (id, n) => n % 3 === 2 || chance(n, 'does' + id) < 0.12 ? 'eat' : 'door';
const crabLong = (id, what, n) => { const [a, b] = CRAB_LONG[what]; return a + (b - a) * chance(n, what + id); };
/** how it takes you: 0 not at all, 1 eyes up, 2 claws up, 3 gone */
const crabFear = far => far < F.run ? 3 : far < F.claws ? 2 : far < F.eyes ? 1 : 0;
/** seconds in its hole after a fright: each one its own, always about the same */
const crabHides = (id, n = 0) => { const [a, b] = CRAB_GO.hide; return a + (b - a) * (0.85 * chance(7, 'bold' + id) + 0.15 * chance(n, 'hide' + id)); };
export { crabShare, crabOut, moults, crabDoes, crabLong, crabFear, crabHides };
