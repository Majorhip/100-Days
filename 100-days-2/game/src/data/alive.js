// What the animals are busy with, for days at a time ("spells"), and what they do from moment to moment ("activities").
// The rules are in src/game/alive.js; the sources and the guesses in ../ALIVE-PLAN.md, section 6.
// Standing rule: no three.js, no page.

/* SPELLS: for each kind, its spells. days: [shortest, longest]. w: how often it picks this one, against the others.
     seen: it picks this one for sure if it hasn't done it for this many days, so nothing is missed for good
     from, to: only on these days. only: only these animals. once: one time in the 100 days. ends: weather that ends it early (never
     before its shortest length). after: weather that makes it `more` times as likely
   WHO: numbers of its own for one animal, over the ones above */
const SPELLS = {
  croc: {
    warm: { days: [3, 6], w: 1, seen: 8, ends: 'wetrun' },              // on the same bank every day
    hungry: { days: [2, 4], w: 1, seen: 8, after: 'wetrun', more: 2 },   // in the water, with the tide. They feed most in the wet
    full: { days: [3, 7], w: 1, seen: 8 },                             // fat and sleepy, and hardly moves
    roam: { days: [1, 3], w: 0.8, seen: 7 },                           // away up the river
    nest: { days: [14, 18], from: 61, to: 70, once: true, only: ['doris'] }   // she guards it
  },
  mayor: {
    duty: { days: [3, 5], w: 1, seen: 8 },                             // the jetty, the shops, a nap
    holiday: { days: [1, 3], w: 0.9, seen: 9 },                        // on the sandbar with the other pelicans
    boat: { days: [1, 2], w: 0.8, seen: 10 },                          // on the pile by your boat, watching for one to come home
    sulk: { days: [1, 1], w: 0.4, seen: 14, after: 'wetrun', more: 3 }   // on his post, with his back to everybody
  },
  scout: {
    digging: { days: [2, 3], w: 1, seen: 8 },                          // one hole, deeper every day
    shadow: { days: [2, 4], w: 1.2, seen: 7 },                         // goes where you go
    guarding: { days: [1, 3], w: 0.8, seen: 9 },                       // lies at the edge of the camp, looking out
    lazy: { days: [1, 2], w: 0.8, seen: 9 }                            // no
  },
  hens: {
    laying: { days: [4, 6], w: 1.6, seen: 7 },                         // an egg a day
    broody: { days: [3, 5], w: 0.8, seen: 14 },                        // one of them sits, and won't move
    moult: { days: [5, 7], w: 3, from: 80, to: 90, once: true }        // no eggs, and feathers everywhere, when the days get shorter
  },
  cassowary: {
    tree: { days: [3, 5], w: 1.4, seen: 7 },                           // one tree, until the fruit is gone
    walking: { days: [1, 2], w: 1, seen: 9 },                          // from tree to tree
    creek: { days: [1, 3], w: 0.8, seen: 9 }                           // by the water, in the heat
  },
  goanna: {
    walk: { days: [2, 4], w: 1.4, seen: 7 },                           // for hours and hours
    spot: { days: [2, 4], w: 1, seen: 8 },                             // one good warm place, every day the same
    full: { days: [2, 3], w: 0.8, seen: 9, after: 'wetrun', more: 1.5 }   // it has eaten something big. It is up its tree
  },
  crab: {
    feeding: { days: [3, 5], w: 1.5, seen: 7 },                        // about on the mud
    moulting: { days: [2, 3], w: 0.8, seen: 10 },                      // down its hole, with a soft new shell. The old one lies at the door
    moving: { days: [1, 2], w: 0.7, seen: 10, after: 'wetrun', more: 3 }   // a long way from home. After heavy rain they head for the sea
  },
  gull: {
    town: { days: [2, 4], w: 1.2, seen: 6 },                           // the jetty, and the sand beside it
    beach: { days: [2, 4], w: 1.1, seen: 7, after: 'storm', more: 3 },   // along the edge of the sea. After a storm there is a lot to pick at
    bar: { days: [1, 3], w: 0.7, seen: 9 }                              // on the sandbar with the pelicans
  },
  hermit: {
    shell: { days: [5, 9], w: 1, seen: 10 },                           // happy in this shell
    shop: { days: [1, 2], w: 1, seen: 10 }                             // trying on others. The next one has another shape
  },
  goby: {
    home: { days: [7, 10], w: 1, seen: 11 },                           // always in the same pool
    trip: { days: [1, 1], w: 1, seen: 11 }                             // off to another one, hop, hop, hop
  },
  eagle: {
    river: { days: [2, 4], w: 1.2, seen: 7 },                          // they hunt the river from the dead tree on its south bank
    bay: { days: [2, 4], w: 1.1, seen: 8, after: 'wetrun', more: 2 },    // and the bay from their nest tree: the river is brown
    nest: { days: [2, 3], w: 0.8, seen: 9 }                             // more sticks on the nest
  },
  ray: {
    flat: { days: [3, 5], w: 1.4, seen: 7 },                           // the sand north of the town beach: fresh pits, all in one place
    next: { days: [2, 4], w: 1.2, seen: 8 },                           // the sand in the south
    deep: { days: [1, 2], w: 0.6, seen: 10, after: 'wetrun', more: 2 }   // out in deeper water
  },
  turtle: {
    grass: { days: [4, 7], w: 1.4, seen: 8 },                          // the sea grass off the town beach
    next: { days: [3, 5], w: 1, seen: 9 },                             // the sea grass by the south island
    deep: { days: [1, 2], w: 0.35, seen: 13, after: 'storm', more: 5 }   // out in deep water, away from the waves
  },
  dolphins: {
    bay: { days: [2, 4], w: 1.3, seen: 6 },                            // out at sea, where the boats are
    coast: { days: [2, 5], w: 0.7, seen: 14, after: 'wetrun', more: 3 },   // somewhere else along the coast
    river: { days: [1, 3], w: 1, seen: 8 }                             // in over the bar, at high tide
  },
  jelly: {
    few: { days: [2, 5], w: 1, seen: 6 },                              // a few in the sea
    many: { days: [1, 3], w: 0.8, seen: 9, after: 'storm' }            // a bad week for them
  },
  trevally: {
    here: { days: [1, 3], w: 1, seen: 6 },                             // they sweep over the reef at dawn and dusk
    away: { days: [2, 4], w: 1, seen: 6 }
  },
  whitetip: {
    this: { days: [4, 8], w: 1.2, seen: 9 },                           // its flat stone
    next: { days: [2, 4], w: 1, seen: 12 }                             // the one on the next reef
  },
  blacktip: {
    town: { days: [3, 6], w: 1, seen: 8 },                             // along the town beach
    long: { days: [2, 5], w: 1, seen: 8 }                              // along the long beach
  },
  whale: {
    pass: { days: [1, 2], w: 1, seen: 4, to: 30 },                     // past the headland
    none: { days: [2, 4], w: 1, seen: 3, to: 30 },
    south: { days: [6, 9], w: 1, seen: 9, from: 31 },                  // and after that they are all far away
    ice: { days: [6, 9], w: 1, seen: 9, from: 31 }
  },
  wallaby: {
    home: { days: [3, 5], w: 1.5, seen: 8 },                           // the same grass every evening
    newgrass: { days: [3, 5], w: 1, seen: 9, after: 'wetrun', more: 2 },   // it has rained: there is better grass a bit further on
    jumpy: { days: [1, 2], w: 0.7, seen: 10, after: 'storm', more: 3 }  // everything is frightening
  }
};
const WHO = { trevor: { roam: { days: [2, 3], w: 2, seen: 4 } }, gary: { roam: { days: [2, 3], w: 2, seen: 4 } }, princess: { full: { w: 2 } } };

/* ACTS: for each kind, what it can be doing. most: the longest it may last, in seconds. next: what comes after that. Every
   one has both, and following `next` always leads back to an everyday one: nothing can be stuck.
   land: true if it is out of the water. (Where the Mayor goes, and when: src/game/mayor.js) */
const ACTS = {
  croc: {
    bank: { most: 1500, next: 'walkin', land: true },     // in the sun
    walkin: { most: 25, next: 'slide', land: true },      // up, round, and down to the water
    slide: { most: 2.4, next: 'water' },                  // frightened, or the last bit: into the water on its belly
    water: { most: 75, next: 'sink' },                    // eyes and nostrils
    sink: { most: 26, next: 'water' },                    // under, and up again somewhere else in its pool
    haul: { most: 45, next: 'bank', land: true },         // out of the water, up to its place
    strike: { most: 1.1, next: 'hold', land: true },
    hold: { most: 1, next: 'leave', land: true },         // jaws shut on nothing
    leave: { most: 11, next: 'slide', land: true },       // back to the water, wherever it is
    away: { most: 1e9, next: 'water' }                    // not here at all today
  },
  mayor: {
    stay: { most: 14, next: 'bit' },      // where he is, looking about
    bit: { most: 8, next: 'stay' },       // a preen, a shake, a clap of the bill, a dip for fish
    walk: { most: 30, next: 'stay' },     // on foot
    aside: { most: 5, next: 'stay' },     // you came too close
    fly: { most: 40, next: 'stay' }       // from one place to another
  },
  scout: {
    home: { most: 1e9, next: 'hello' },   // his own day (src/data/scout.js)
    hello: { most: 14, next: 'home' },    // here you are!
    lean: { most: 9, next: 'home' },      // after a pat
    along: { most: 1e9, next: 'watch' },  // walks with you
    watch: { most: 12, next: 'home' },    // as far as he knows: he sits and looks after you
    stay: { most: 100, next: 'home' },    // you said so
    play: { most: 40, next: 'home' },     // the stick
    shy: { most: 12, next: 'home' },      // a croc: behind you, or away
    meet: { most: 14, next: 'home' }      // another animal
  }
};
export { SPELLS, WHO, ACTS };
