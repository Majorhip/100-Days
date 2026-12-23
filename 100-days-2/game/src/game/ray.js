// What a stingray means to do. Pure rules: plain values in, results out (no three.js, page or R).
import { RAY_FAR as F, RAY_DEEP, RAY_STING as S } from '../data/ray.js';

/** water this deep suits it now. deep: its days in the deep; hot or cold water sends it down as well */
const rayLikes = (depth, part, spell, water = 26) => { const [a, b] = RAY_DEEP[part] || RAY_DEEP.high, down = spell === 'deep' ? 1.4 : water > 30 || water < 21 ? 0.5 : 0; return depth >= a + down && depth <= b + down * 1.5; };
/** how it takes you: '' not at all, 'eyes', 'tail', 'slide' (you came softly), 'go' (you didn't). speed: yours */
const rayMinds = (far, speed) => far < F.go ? 'go' : far < F.soft && speed < F.slow ? 'slide' : far < F.tail ? 'tail' : far < F.eyes ? 'eyes' : '';
/** did you stand on it? As before: only at a run, right on top of it, with your feet on the bottom */
const raySting = (far, speed, floating) => !floating && far < S.near && speed > S.fast ? S.hurt : 0;
export { rayLikes, rayMinds, raySting };
