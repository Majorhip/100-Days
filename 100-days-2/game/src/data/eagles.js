// The white-bellied sea eagles (../ALIVE-PLAN.md, step 7): a pair, with a nest in the old tree on the headland, and a dead tree by the river to hunt
// from. The rules are in src/game/eagles.js; src/world/eagles.js moves them. Standing rule: no three.js, no page.

/* the two trees: x, z; perches: [how far out, how high, which way (radians, 0 is +z)], best first. nest: how high */
const TREES = {
  home: { x: -131, z: 897, high: 15, nest: 12.2, perches: [[2.1, 13.7, 1.3], [2.3, 10.6, -0.4], [1.9, 9.3, 2.6]] },
  river: { x: -262, z: 212, high: 10.5, perches: [[1.9, 9.8, -2.6], [1.8, 8.2, 0.9], [1.6, 6.9, 2.7]] }
};
/* where they take fish from the top of the water: middle, and how far round it */
const GROUNDS = { river: [[-250, 164, 26], [-206, 170, 20]], bay: [[-62, 806, 24], [-20, 838, 20], [6, 905, 24]] };
/* metres and seconds. shy: they leave the perch when you are this near; back: and come back when you are this far away, after `wait` */
const EAGLE_FAR = { shy: 40, back: 55, wait: 20, seen: 260 };
/* metres a second: beating along, with a fish, in a shallow glide to the water */
const EAGLE_GO = { fly: 10.5, carry: 7.5, stoop: 12 };
/* how many tries out of 100 get a fish: in one study 45 in 100 worked. The young one is learning */
const EAGLE_WINS = { old: 0.45, young: 0.15 };
/* the year: sticks to the nest until day 20; then one sits on the eggs; a chick from 36; and it flies from 61 (as brown as its parents are white) */
const EAGLE_YEAR = { eggs: 21, chick: 36, young: 61 };
/* seconds between two hunts, and it eats for this long */
const EAGLE_LONG = { rest: [25, 70], eat: 42, soar: [25, 50] };
export { TREES, GROUNDS, EAGLE_FAR, EAGLE_GO, EAGLE_WINS, EAGLE_YEAR, EAGLE_LONG };
