// The stingray (../ALIVE-PLAN.md, step 7): a blue-spotted one. The rules are in src/game/ray.js; src/world/ray.js moves it.
// Standing rule: no three.js, no page.

/* the two sandy flats it comes back to, one north and one south of the town beach: there it digs its pits, in the same place for days. (There are others,
   on any sand near a reef or a beach) */
const FLATS = { flat: [-172, 118], next: [-152, 440] };
/* metres. eyes: they follow you; tail: up, its warning; go: gone; soft: go slowly, and it slides away before you are that near. (tail and go are as they
   were before; so is the sting) */
const RAY_FAR = { eyes: 5, tail: 4.2, go: 1.7, soft: 2.3, slow: 1.35 };
/* metres a second, as its model is made; settle: how far away it lies down again after a fright, and after sliding off */
const RAY_GO = { swim: 0.9, flee: 3.0, settle: 15, slide: 5 };
/* how deep the water is where it lies, by the tide: it comes up the flats with the rising water, and leaves as it drops */
const RAY_DEEP = { up: [0.45, 1.5], high: [0.45, 1.8], down: [0.8, 2.6], low: [1.0, 3.2] };
const RAY_STING = { near: 0.75, fast: 2.4, hurt: 9 };   // (all as before)
export { FLATS, RAY_FAR, RAY_GO, RAY_DEEP, RAY_STING };
