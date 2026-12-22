// Seeded random numbers. wr() is the world-generation RNG: the island is built from it in a fixed order, so call order matters.

import '../ui/dom.js';   // load order: runs after this


function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const WORLD_SEED = 20260821;
const wr = mulberry32(WORLD_SEED);           // world-generation RNG (stable island)
const wrr = (a, b) => a + wr() * (b - a);

export { mulberry32, WORLD_SEED, wr, wrr };
