// How each animal places its feet, for each speed. The models are made from this table (tools/wildlife/), the game plays them by it
// (src/models/wildlife.js) and the tests check them against it (tests/unit/motion.test.js).
// secs: one full round of steps. down: the share of it that a foot is on the ground. go: metres a foot goes back under the body while it is down.
// lift: how high it swings, in metres. order: when each foot lands, 0 to 1 through the round. So the speed is go / (down * secs).
// Sources are numbered in ../ALIVE-PLAN.md. G: a guess, chosen by eye.
// Standing rule: no three.js, no page.

/* four feet: [front left, front right, back left, back right]. two feet: [left, right] */
const GAITS = {
  /* A crocodile's high walk is a trot: feet in opposite corners land nearly together [57]. The back one just first (G). 2 to 4 km an hour [6] */
  Croc: {
    Walk: { secs: 1.12, down: 0.62, go: 0.46, lift: 0.10, order: [0.05, 0.55, 0.5, 0] },
    Crawl: { secs: 1.7, down: 0.72, go: 0.36, lift: 0.06, order: [0.05, 0.55, 0.5, 0] },   // on its belly (G)
    Haul: { secs: 1.5, down: 0.70, go: 0.36, lift: 0.07, order: [0.05, 0.55, 0.5, 0] },    // out of the water (G)
    Turn: { secs: 1.4, down: 0.70, turn: 0.62, lift: 0.08, order: [0, 0.5, 0.75, 0.25] }   // on the spot: turn is how far round a foot goes, in radians (G)
  },
  /* A pelican waddles: short slow steps, the body rolling over the foot that is down (G) */
  Pelican: {
    Walk: { secs: 0.80, down: 0.62, go: 0.20, lift: 0.045, order: [0, 0.5] },
    Turn: { secs: 0.9, down: 0.65, turn: 0.75, lift: 0.04, order: [0, 0.5] }
  },
  /* People: a foot is down for about 60% of a step [75], longer when slow or old. Nobody hurries here, so all of them are slower than the 1.55 m/s of
     the model's own walk (G). Somebody smaller goes slower in the same way (their size: TALL in src/models/people.js). Each has a walk of their own */
  People: {
    Walk: { secs: 1.10, down: 0.62, go: 0.66, lift: 0.050, order: [0, 0.5] },
    JoWalk: { secs: 1.00, down: 0.60, go: 0.72, lift: 0.055, order: [0, 0.5] },      // strides
    MickWalk: { secs: 1.36, down: 0.67, go: 0.46, lift: 0.032, order: [0, 0.5] },    // rolls, with a sore back
    NevWalk: { secs: 1.18, down: 0.64, go: 0.62, lift: 0.045, order: [0, 0.5] },     // heavy
    RayWalk: { secs: 1.20, down: 0.63, go: 0.66, lift: 0.045, order: [0, 0.5] },     // in no hurry
    MagsWalk: { secs: 1.14, down: 0.64, go: 0.54, lift: 0.040, order: [0, 0.5] },    // reading as she goes
    KaiWalk: { secs: 0.92, down: 0.58, go: 0.68, lift: 0.075, order: [0, 0.5] },     // bounces
    RodWalk: { secs: 0.94, down: 0.59, go: 0.66, lift: 0.070, order: [0, 0.5] },     // Kai with his rod
    CarryWalk: { secs: 1.14, down: 0.64, go: 0.58, lift: 0.045, order: [0, 0.5] },   // anybody with a box
    BoWalk: { secs: 1.22, down: 0.63, go: 0.68, lift: 0.045, order: [0, 0.5] },     // big and easy
    LilWalk: { secs: 0.80, down: 0.52, go: 0.60, lift: 0.080, order: [0, 0.5] },    // never just walks
    Turn: { secs: 1.0, down: 0.62, turn: 0.9, lift: 0.04, order: [0, 0.5] }
  },
  /* Scout. A dog's walk: back foot, then the front foot on the same side. A trot: feet in opposite corners together [74]. Small dogs trot most of the
     time, with quick short steps (G). A gallop: both back feet, both front feet, then all four in the air */
  Scout: {
    Walk: { secs: 0.65, down: 0.64, go: 0.27, lift: 0.035, order: [0.22, 0.72, 0, 0.5] },
    Trot: { secs: 0.40, down: 0.47, go: 0.27, lift: 0.050, order: [0, 0.5, 0.5, 0] },
    Gallop: { secs: 0.36, down: 0.29, go: 0.29, lift: 0.075, order: [0.56, 0.45, 0, 0.10] },   // back, back, front, front, and off the ground
    Turn: { secs: 0.70, down: 0.66, turn: 0.80, lift: 0.030, order: [0, 0.5, 0.75, 0.25] }
  },
  /* A hen walks with a foot always down; its head waits, then darts forward, twice a round [62]. Running, it doesn't (the sizes: G) */
  Hen: {
    Walk: { secs: 0.62, down: 0.62, go: 0.13, lift: 0.032, order: [0, 0.5] },
    Gallop: { secs: 0.30, down: 0.44, go: 0.17, lift: 0.050, order: [0, 0.5] },
    Turn: { secs: 0.66, down: 0.64, turn: 0.80, lift: 0.025, order: [0, 0.5] }
  },
  /* A gull walks with quick small steps, and runs when it is in a hurry. (No study found for a gull: the numbers are a guess from the length of its legs) */
  Gull: {
    Walk: { secs: 0.42, down: 0.61, go: 0.085, lift: 0.018, order: [0, 0.5] },
    Gallop: { secs: 0.25, down: 0.46, go: 0.115, lift: 0.028, order: [0, 0.5] },
    Turn: { secs: 0.50, down: 0.62, turn: 0.80, lift: 0.016, order: [0, 0.5] }
  },
  /* A wallaby has two ways to go. Slowly, it leans on its hands (and a little on its tail) while both back feet swing forward together. Fast, it hops: both
     feet together, and the faster it goes the shorter they are down (after red kangaroos: time down = 0.34 x speed^-0.48). The rest: G. order: [left, right] */
  Wallaby: {
    Walk: { secs: 1.30, down: 0.60, go: 0.20, lift: 0.050, order: [0, 0] },
    Hop: { secs: 0.45, down: 0.42, go: 0.40, lift: 0.075, order: [0, 0] },
    Bound: { secs: 0.42, down: 0.27, go: 0.66, lift: 0.120, order: [0, 0] },
    Turn: { secs: 0.60, down: 0.50, turn: 0.80, lift: 0.060, order: [0, 0] }
  },
  /* A cassowary has three ways to go, as big birds do: a long slow walk, a run with one foot always down, and one with both in the air for a quarter of it.
     Its chick is the same bird, a quarter of the size, with quick little steps */
  Cassowary: {
    Walk: { secs: 1.00, down: 0.62, go: 0.66, lift: 0.130, order: [0, 0.5] },
    Trot: { secs: 0.62, down: 0.52, go: 0.66, lift: 0.170, order: [0, 0.5] },
    Gallop: { secs: 0.40, down: 0.38, go: 0.66, lift: 0.230, order: [0, 0.5] },
    Turn: { secs: 0.90, down: 0.66, turn: 0.70, lift: 0.110, order: [0, 0.5] }
  },
  Chick: {
    Walk: { secs: 0.44, down: 0.60, go: 0.13, lift: 0.028, order: [0, 0.5] },
    Gallop: { secs: 0.26, down: 0.42, go: 0.165, lift: 0.042, order: [0, 0.5] },
    Turn: { secs: 0.50, down: 0.64, turn: 0.80, lift: 0.024, order: [0, 0.5] }
  },
  /* A mud crab goes sideways, three legs and three legs; it is still, or it runs. The same going to its right (R). order: left and right leg of the first
     pair, the second, the third. Fiddler crabs step like this [73]; how fast is G */
  MudCrab: (() => {
    const order = [0, 0.5, 0.5, 0, 0.05, 0.55], Walk = { secs: 0.56, down: 0.60, go: 0.060, lift: 0.018, order }, Gallop = { secs: 0.17, down: 0.50, go: 0.092, lift: 0.022, order };
    return { Walk, WalkR: Walk, Gallop, GallopR: Gallop, Turn: { secs: 0.50, down: 0.60, turn: 0.42, lift: 0.016, order } };
  })(),
  /* A goanna walks as a crocodile does, feet in opposite corners together, but sprawling, its back bending from side to side. Up a tree it moves one
     leg at a time, so three always hold on. (All G) */
  Goanna: {
    Walk: { secs: 0.80, down: 0.64, go: 0.17, lift: 0.028, order: [0.05, 0.55, 0.5, 0] },
    Gallop: { secs: 0.26, down: 0.36, go: 0.26, lift: 0.035, order: [0.05, 0.55, 0.5, 0] },
    Climb: { secs: 0.60, down: 0.75, go: 0.15, lift: 0.022, order: [0.25, 0.75, 0, 0.5] },
    Turn: { secs: 0.80, down: 0.70, turn: 0.70, lift: 0.024, order: [0, 0.5, 0.75, 0.25] }
  }
};
GAITS.YoungGull = GAITS.Gull;
/* A hermit crab: two pairs of legs walk, corner with corner, in short quick steps (G). Order: front left, front right, second left, second right */
GAITS.Hermit = GAITS.HermitTall = {
  Walk: { secs: 0.44, down: 0.60, go: 0.026, lift: 0.007, order: [0, 0.5, 0.5, 0] },
  Turn: { secs: 0.5, down: 0.60, turn: 0.45, lift: 0.006, order: [0, 0.5, 0.5, 0] }
};
/** metres a second at which a gait's feet stay still on the ground (for a turn on the spot: radians a second) */
const gaitSpeed = g => (g.go || g.turn) / (g.down * g.secs);
/** where a foot is, u through the round (0: it lands): [up, forward, how far through its time on the ground (0 to 1) or -1 in the air].
 *  It goes back at an even speed while it is down, and reaches a little past its place and comes back before it lands, as real feet do */
function footAt(g, u) {
  u = (u % 1 + 1) % 1; if (u < g.down) return [0, g.go * (0.5 - u / g.down), u / g.down];
  const t = (u - g.down) / (1 - g.down), m = -(1 - g.down) / g.down, a = t * t, b = a * t;
  return [g.lift * Math.sin(Math.PI * t) ** 1.3, g.go * ((2 * b - 3 * a + 1) * -0.5 + (b - 2 * a + t) * m + (3 * a - 2 * b) * 0.5 + (b - a) * m), -1];
}
export { GAITS, gaitSpeed, footAt };
