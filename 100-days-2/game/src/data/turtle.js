// The green turtle (../ALIVE-PLAN.md, step 8). The rules are in src/game/turtle.js; src/world/turtle.js moves her.
// Standing rule: no three.js, no page.

/* her two fields of sea grass: off the town beach, and by the reef of the south island. ledge: the flat stone she sleeps under, from the middle of the grass */
const FIELDS = { grass: { x: -112, z: 318, r: 8, ledge: [9.5, 3] }, next: { x: -38, z: 582, r: 8, ledge: [10, -2] } };
/* seconds between two breaths. (A real one takes 1.5 to 4 minutes [23, 24]. Shorter here, so you see it in one visit) */
const BREATH = { every: 75, sway: 7, first: [8, 40] };
/* metres. turn: she swims a bend round you; chase: come faster than `fast` inside this, and she is off; kind: nearer than this, and slow, she gets used to you */
const TURTLE_FAR = { turn: 2, chase: 4.5, fast: 1.7, kind: 9 };
/* metres a second, and how much water she needs */
const TURTLE_GO = { swim: 0.8, coast: 0.6, flee: 2.3, rise: 0.45, deep: 1.1 };
/* hours: she sleeps at midday and at night, and eats early and late */
const TURTLE_DAY = { up: 5.8, noon: 11.2, again: 14, bed: 18.6 };
export { FIELDS, BREATH, TURTLE_FAR, TURTLE_GO, TURTLE_DAY };
