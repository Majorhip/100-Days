// What the reef fish do all day (../ALIVE-PLAN.md, step 8). How close you get before they leave is not here: that is SWIMMERS in reef.js, and it hasn't changed,
// because spearfishing depends on it. The rules are in src/game/habits.js; src/world/habits.js moves them. Standing rule: no three.js, no page.

/* what each kind likes to do when nobody bothers it, and how often (weights). 'go' is swimming about, as they always did */
const HABITS = {
  coraltrout: { ledge: 8, go: 1 }, cod: { ledge: 9, go: 1 }, parrot: { bite: 7, clean: 2, go: 2 }, surgeon: { gang: 1 }, gt: { go: 1 },
  spangled: { go: 3, dig: 3 }, redthroat: { go: 3, dig: 3 }, tuskfish: { go: 2, dig: 5 }, wrasse: { go: 6, clean: 1 }, barracod: { go: 4, clean: 1 }
};
/* how each one swims: 'tail', 'side' (it rows with its side fins, and its tail only steers) or 'body' (all of it bends) */
const STYLE = { parrot: 'side', wrasse: 'side', tuskfish: 'side', surgeon: 'side', cod: 'body', barracod: 'body' };
/* seconds: at least and at most. ledge: waiting under its stone; dash: out and round; bite: with its nose at the coral, and `every` one bite; dig: nose down;
   clean: being cleaned; hide: when the trevally come; shut: the clam */
const LAST = { ledge: [9, 24], dash: [1, 1.6], bite: [3, 6], every: 0.85, dig: [2.2, 4], clean: [6, 11], hide: [7, 10], shut: [6, 10], gang: [5, 9], sweep: [45, 90] };
/* the trevally sweep through at these hours, three at a time, this fast, this far beside you; then the small ones hide */
const SWEEP = { hours: [[5, 7.4], [16.6, 18.7]], many: 3, pace: 2.3, beside: 4.2, hides: ['parrot', 'surgeon', 'spangled', 'redthroat', 'tuskfish', 'barracod'] };
/* in a week when the trevally are here you meet more of them, and otherwise fewer: together the same as before. storm: how many fish are left after one */
const TREVALLY = { here: 1.6, away: 0.6 }, STORM = 0.65;
/* coral trout come together round one stone on these days, at the biggest tides [55] */
const GATHER = { from: 31, to: 60, many: 4 };
/* parrotfish sleep, in a bubble of slime [32]; surgeonfish and tuskfish are out of sight at night, as they always were */
const NIGHT = { from: 18.5, to: 6, bed: ['parrot'], gone: ['tuskfish', 'surgeon'] };
/* the clownfish: this many in an anemone. bump: seconds you hold still, this near, before one bumps your mask. The clam: how near your shadow has to come */
const NEMO = { most: 28, near: 9, bump: 3.5, from: 1.6 }, CLAM = { shadow: 0.7, shut: 0.42 };
/* dark fish shapes from a boat or a jetty: in water this deep, as far as this from you */
const SHAPES = { deep: [1, 4.2], far: 17, gang: [4, 8], most: 40, where: ['reef', 'beach', 'headland', 'outer'] };
export { HABITS, STYLE, LAST, SWEEP, TREVALLY, STORM, GATHER, NIGHT, NEMO, CLAM, SHAPES };
