// The cassowary of the rainforest creek (../ALIVE-PLAN.md, step 6). The rules are in src/game/cassowary.js; src/world/cassowary.js moves it.
// Standing rule: no three.js, no page.

/* at: the middle of its ground, on the flat land east of the creek; most: metres it goes from there, even when it is cross. trees: where the fruit falls (the
   nearest big tree to each is the one); drink: on the bank of a pool; nest: where he sits on the eggs; bed: where it sleeps; sign: Ray's */
const CASS_AT = { at: [-682, -290], most: 52, trees: [[-676, -300], [-662, -330], [-690, -256]], drink: [-706, -300], nest: [-678, -293], bed: [-686, -279], sign: [-702, -284] };
/* metres. look: it sees you; warn: it stands up tall, and rumbles; cross: nearer than this, after the warning, and it comes at you; stop: that is where it
   stops; kick: only then, and only if you step closer still, to here; calm: and past this it is over */
const CASS_FAR = { look: 18, warn: 10, cross: 5.5, stop: 2.6, kick: 2.3, calm: 12.5 };
/* seconds. warn: it always warns you for at least this long; think: after it has stopped in front of you, before it can kick; stare: and if you do nothing, it goes away after this; run: it gives up a run after this;
   over: it wants nothing more to do with you for so long */
const CASS_WAIT = { warn: 2.2, think: 2.4, stare: 8, run: 5, over: 45 };
/* what a kick costs, out of 100, by difficulty. (New numbers. A stingray costs 9, and nothing here can knock you out: `left` always stays) */
const CASS_KICK = { easy: 0, normal: 12, hard: 12, left: 5, push: 3 };
/* metres a second. fast: you are running if you go faster than this. Your walk is 5, your run 8.4 */
const CASS_GO = { walk: 0.95, trot: 2.1, run: 5.6, fast: 6.5 };
/* its hundred days. pair: there are two of them; eggs: he sits; chicks: from here on, two of them, and this much bigger every ten days (1: 40 cm tall) */
const CASS_DAYS = { pair: [5, 20], eggs: [21, 60], chicks: 61, grow: 0.38, every: 10 };
const CASS_LONG = { eat: [9, 22], look: [3, 7], drink: [9, 14], sit: [25, 60], move: [1, 1] };
const CASS_SAYS = { sign: ['FACE IT', 'Back away, slowly'], good: '🏅 <b>Well done.</b> You faced it, and backed away. Ray would be proud.', bluff: 'It stopped! Now <b>back away</b>.', kick: 'Ouch! It kicked you. <b>Give it room.</b>', shove: 'It gave you a shove. <b>Give it room.</b>' };
export { CASS_AT, CASS_FAR, CASS_WAIT, CASS_KICK, CASS_GO, CASS_DAYS, CASS_LONG, CASS_SAYS };
