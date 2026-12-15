// The fish (FISHING-PLAN.md), added after the migration: what lives where, when it bites, how big
// it grows, what it gives and how it fights. The rules that use it are in src/game/fishing.js.
// Standing rule: no three.js, no page.
//
//   water   where: 'mirror', 'pond', 'oasis' (the lakes), 'sea', 'ice' (the hole in the Frozen Lake)
//   when    'any', or the parts of the day it bites in; rain: it also bites in the rain
//   w       how often, against the others that bite there and then
//   cm      smallest and biggest; raw: how many raw fish it gives; xp
//   pull    how hard it tugs (0-1), work: seconds of good reeling to bring it in,
//   run     how long its runs last; leaps: it jumps out of the water when it runs
//   c       its colours: back and belly; size: how big it looks, against the lake fish
const FISH = {
  minnow: { n: 'Minnow', e: '🐟', water: ['mirror', 'pond', 'oasis'], when: 'any', w: 30, cm: [8, 14], raw: 1, xp: 6, pull: 0.15, work: 2.4, run: 0.4, c: [0x8a9a8c, 0xdfe6dc], size: 0.6, d: 'Small, silver and everywhere.' },
  perch: { n: 'Perch', e: '🐟', water: ['mirror', 'pond'], when: ['dawn', 'day'], w: 45, cm: [18, 35], raw: 1, xp: 7, pull: 0.35, work: 3.4, run: 0.5, c: [0x6f7d36, 0xd9c27a], size: 1, d: 'Green, with a spiky fin.' },
  trout: { n: 'Trout', e: '🐟', water: ['mirror'], when: ['dawn', 'dusk'], w: 55, cm: [30, 60], raw: 2, xp: 9, pull: 0.7, work: 5, run: 0.55, leaps: true, c: [0x7c6a45, 0xe0b79a], size: 1.5, d: 'Quick runs and big leaps. Feeds at dawn and dusk.' },
  catfish: { n: 'Catfish', e: '🐡', water: ['pond'], when: ['night'], rain: true, w: 60, cm: [50, 100], raw: 3, xp: 12, pull: 0.55, work: 6.5, run: 1.3, c: [0x4a4640, 0xa89f8c], size: 2.3, d: 'Slow and heavy. Comes out at night, or in the rain.' },
  carp: { n: 'Golden Carp', e: '🐠', water: ['oasis'], when: ['dawn', 'day'], w: 55, cm: [35, 70], raw: 2, xp: 10, pull: 0.5, work: 6, run: 0.8, c: [0xd98a1e, 0xf6cf6a], size: 1.7, d: 'The treasure of the desert. Likes the sun.' },
  mackerel: { n: 'Mackerel', e: '🐟', water: ['sea'], when: 'any', w: 55, cm: [25, 45], raw: 1, xp: 8, pull: 0.65, work: 3.8, run: 0.5, c: [0x2f6478, 0xdfe9ee], size: 1.2, d: 'Striped, shiny and very fast.' },
  bass: { n: 'Sea Bass', e: '🐟', water: ['sea'], when: ['dusk', 'night'], w: 45, cm: [40, 80], raw: 2, xp: 11, pull: 0.75, work: 6, run: 0.8, c: [0x5f6b70, 0xe6ebec], size: 1.9, d: 'Strong. Hunts close to the beach after sunset.' },
  char: { n: 'Arctic Char', e: '🐟', water: ['ice'], when: 'any', w: 80, cm: [35, 70], raw: 2, xp: 11, pull: 0.7, work: 6, run: 0.7, c: [0x4f5f5a, 0xe2703a], size: 1.7, d: 'Lives in the coldest water there is.' },
  boot: { n: 'Old Boot', e: '🥾', water: ['mirror', 'pond', 'oasis', 'sea', 'ice'], when: 'any', w: 4, cm: null, raw: 0, xp: 2, junk: { rope: 1 }, pull: 0, work: 2.6, run: 0, c: [0x4a3220, 0x2e2018], size: 1, d: 'Somebody is walking around with one wet foot. The lace makes good rope.' },
  whiskers: { n: 'Old Whiskers', e: '👑', water: ['mirror'], when: ['dusk'], w: 6, cm: [138, 146], raw: 5, xp: 40, legend: true, pull: 0.95, work: 12, run: 1.2, leaps: true, c: [0x2f3a2c, 0xb9a878], size: 3.6, d: 'The giant of Mirror Lake. Older than Uncle Ray.' },
  ghost: { n: 'The Ice Ghost', e: '👻', water: ['ice'], when: ['night'], w: 6, cm: [118, 126], raw: 5, xp: 40, legend: true, pull: 1, work: 12, run: 1.0, leaps: true, c: [0xbfe4f2, 0xffffff], size: 3.2, d: 'White as snow. It only rises in the dark.' }
};
/** how forgiving the fight is at each difficulty: the green part of the tension bar (lo to hi), and
 *  how many seconds too tight snaps the line, or too slack loses the hook */
const FIGHT = {
  easy: { lo: 0.2, hi: 0.84, snap: 1.8, spit: 2.8 },
  normal: { lo: 0.25, hi: 0.8, snap: 1.3, spit: 2.1 },
  hard: { lo: 0.3, hi: 0.74, snap: 1.0, spit: 1.7 }
};

export { FISH, FIGHT };
