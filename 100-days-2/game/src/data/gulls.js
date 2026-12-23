// The silver gulls (../ALIVE-PLAN.md, step 7): one flock, with places of its own for days at a time. The rules are in src/game/gulls.js;
// src/world/gulls.js moves them. They never take anything from you, and there is no feeding them. Standing rule: no three.js, no page.

/* where the flock stands: middle, how far round it. town: along the edges of the jetty (x, z), and on the sand beside it; beach: along the edge of the sea, wherever
   the tide has put that; bar: with the pelicans, and there they sleep; dune: behind the dunes, out of a storm */
const GULL_AT = {
  town: { x: -236, z: 213, r: 8, deck: [[-223.05, 193.4], [-220.95, 199.4], [-223.05, 205.2], [-220.95, 211.0]] },
  beach: { x: -181, z: 266, r: 16, tide: 1 }, bar: { x: -194, z: 124, r: 7 }, dune: { x: -201, z: 280, r: 5 }
};
/* metres: they walk aside; they fly; and how far off they come down again. run: at somebody who runs they go earlier. dog, hunt: for Scout, and for Scout running; folk: for the people */
const GULL_FAR = { aside: 4, fly: 2, run: 6, again: [14, 24], dog: 2.2, hunt: 6.2, folk: 1.1 };
/* how many there are: few in the months they nest elsewhere, and from day 45 a crowd, with brown young ones who beg */
const GULLS = { few: 3, all: 10, young: 3, back: 45, near: 3, fine: 25 };
const GULL_GO = { fly: 8.5, walk: 0.33, run: 1.0 };
/* seconds: standing, trembling a foot, looking after its feathers; a chip: the others chase it; and they wait round the cleaning table, no nearer than `off` metres */
const GULL_LONG = { stand: [5, 16], chip: 9, clean: 26, off: 4.6 };
export { GULL_AT, GULL_FAR, GULLS, GULL_GO, GULL_LONG };
