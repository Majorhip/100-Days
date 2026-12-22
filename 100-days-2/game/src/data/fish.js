// The fish: where each one lives, what it likes, how big it grows, the law, and how it fights.
// The rules that use it are in src/game/fishing.js, fight.js, lure.js and limits.js. Twelve kinds from
// steps 3 and 6 of PLAN.md, six from step 9; the rest come with the places they live. Standing rule: no three.js, no page.
//
//   spots   where, and how often against the others there (SPOTS below)
//   when    how keen it is at dawn, by day, at dusk and at night (1 is normal)
//   tide    how keen it is as the tide comes up, at high, as it goes down, and at low (1 is normal; src/game/tide.js).
//           tideIn: the same for one place, where it does something else there. Nothing in the fresh creek feels the tide
//   warm    [the water is too cold to eat, as warm as it likes], in degrees; hot: above this it slows down again.
//           cool: it is a fish of the mild, dry months instead (src/game/season.js). Where each comes from: BUILD-NOTES.md
//   lures   how much it likes each lure (src/data/lures.js); what isn't listed it ignores
//   shy     how much thick line puts it off, 0 to 1
//   cm      smallest, usual and biggest; a: weight in kg is a x length x length x length / 100,000
//   legal   Queensland's rules: min and max length in cm, and how many you may have (PLAN.md, section 4)
//   vig     how hard it pulls for its weight; work: seconds of good reeling to bring a usual one in
//   first   what it does as soon as it is hooked; moves: what it does after that, and how often
//   run, dive   how long those last, in seconds; chain: how often one leap follows another
//   last    what it tries when it sees you; flip: it keeps changing sides; teeth: it bites through light line
const FISH = {
  whiting: { n: 'Sand Whiting', e: '🐟', spots: { beach: 10, river: 2 }, when: { dawn: 1.3, day: 1, dusk: 1.2, night: 0.7 }, tide: { up: 1.4, high: 1.1, down: 0.8, low: 0.6 }, lures: { bait: 3, spinner: 0.6 }, shy: 0.9, cm: [15, 26, 42], a: 0.95, legal: { min: 23, take: 30 }, xp: 8,
    vig: 0.95, work: 3.6, moves: { run: 4, shake: 1 }, run: 0.45, d: 'Light and quick, and good to eat. It hunts worms where the waves wash the sand.', tip: 'Light line and bait, as the tide comes in. It follows the water up the sand.' },
  flathead: { n: 'Dusky Flathead', e: '🐟', spots: { beach: 4, river: 4, mangrove: 4 }, when: { dawn: 1.2, day: 1, dusk: 1.1, night: 0.5 }, tide: { up: 0.9, high: 0.6, down: 1.2, low: 1.5 }, cool: 1, lures: { plastic: 3, bait: 1.4, minnow: 0.6, mullet: 1.8, diver: 0.8 }, shy: 0.3, cm: [28, 52, 95], a: 0.75, legal: { min: 40, max: 75, take: 5 }, xp: 10,
    vig: 0.75, work: 6, moves: { still: 6, shake: 1 }, last: 'shake', d: 'Lies flat on the bottom and waits. The very big ones are all mothers, so they go back.', tip: 'Hop a soft plastic along the bottom near low tide.' },
  jungleperch: { n: 'Jungle Perch', e: '🐟', spots: { creek: 10, falls: 13 }, when: { dawn: 1.2, day: 1, dusk: 1.2, night: 0.3 }, cool: 1, muddy: 0.4, lures: { spinner: 3, popper: 0.8, minnow: 1.2, bait: 0.5 }, shy: 0.8, cm: [12, 26, 45], a: 1.6, legal: { max: 35, take: 1 }, xp: 14,
    vig: 1.7, work: 4.2, moves: { run: 5, leap: 2 }, run: 0.5, flip: 1, d: 'The treasure of the clear rainforest creeks. It darts from under logs to grab beetles.', tip: 'A small spinner and light line. It can see you coming.' },
  barra: { n: 'Barramundi', e: '🐟', spots: { river: 6, mangrove: 5, creek: 1 }, when: { dawn: 1.4, day: 0.8, dusk: 1.5, night: 1.2 }, tide: { up: 0.9, high: 0.6, down: 1.2, low: 1.4 }, warm: [20, 27.5], lures: { minnow: 3, plastic: 1.6, popper: 1.2, bait: 0.6, mullet: 3, diver: 2.4 }, shy: 0.2, cm: [40, 62, 118], a: 1.1, legal: { min: 58, max: 120, take: 5 }, xp: 18,
    vig: 1.5, work: 9, first: ['run', 'leap'], moves: { run: 3, leap: 5, shake: 1, dive: 1 }, run: 1.1, dive: 1.2, chain: 0.45, last: 'leap', d: 'The one everybody comes for. A loud BOOF, then huge leaps. Every barra starts life as a boy and later turns into a girl.', tip: 'It loves warm water. In the dry it is sleepy: try the afternoon. When it jumps, let go.' },
  jack: { n: 'Mangrove Jack', e: '🐠', spots: { mangrove: 6, river: 2, reef: 0.4 }, when: { dawn: 1.3, day: 0.7, dusk: 1.4, night: 1.3 }, tide: { up: 0.9, high: 0.8, down: 1.1, low: 1.3 }, tideIn: { mangrove: { up: 1.2, high: 1.4, down: 0.9, low: 0.5 } }, warm: [16, 25], lures: { minnow: 2, plastic: 2, bait: 1.6, mullet: 2, diver: 2.4 }, shy: 0.3, cm: [20, 38, 62], a: 1.75, legal: { min: 35, take: 5 }, xp: 16,
    vig: 3, work: 5, first: ['dive'], moves: { run: 3, shake: 2, dive: 1.5 }, run: 0.7, dive: 1.8, d: 'Red, grumpy, and it lives in the worst tangle in the creek. It wants to go home, with your lure.', tip: 'Heavy line. High tide: in the mangroves. Low tide: in the river. Hold on hard.' },
  gt: { n: 'Giant Trevally', e: '🐟', spots: { headland: 4, reef: 4, deep: 3, beach: 0.6 }, when: { dawn: 1.5, day: 0.9, dusk: 1.5, night: 0.9 }, tide: { up: 1.3, high: 1.3, down: 0.9, low: 0.6 }, cool: 1, lures: { popper: 3, slug: 1.8, minnow: 0.8, mullet: 2.4, diver: 0.8 }, shy: 0.1, cm: [38, 72, 130], a: 1.9, legal: { take: 20 }, xp: 22,
    vig: 2.05, work: 13, first: ['run'], moves: { run: 6, dive: 1.2, shake: 0.6 }, run: 2.6, dive: 1.4, last: 'run', d: 'A freight train with fins. The strongest fish you can catch from the shore.', tip: 'Heavy line and a popper. Let it run, then win your line back.' },
  queenfish: { n: 'Queenfish', e: '🐟', spots: { beach: 3, headland: 5, deep: 5, river: 1 }, when: { dawn: 1.5, day: 1, dusk: 1.3, night: 0.3 }, tide: { up: 1.4, high: 1.1, down: 0.8, low: 0.6 }, tideIn: { river: { up: 1.4, high: 1.6, down: 0.6, low: 0.2 } }, cool: 1, lures: { slug: 3, popper: 1.8, spinner: 0.4, mullet: 1.4 }, shy: 0.3, cm: [35, 66, 115], a: 0.85, legal: { min: 50, take: 5 }, xp: 15,
    vig: 1.7, work: 7.5, first: ['run'], moves: { leap: 6, run: 3 }, run: 1.3, chain: 0.6, last: 'run', d: 'Long, silver and fast. It spends half the fight in the air.', tip: 'Wind a metal slug as fast as you can. It comes up the river on a high tide.' },
  coraltrout: { n: 'Coral Trout', e: '🐠', spots: { reef: 9, headland: 0.6 }, when: { dawn: 1.3, day: 1, dusk: 1.3, night: 0.2 }, tide: { up: 1.2, high: 1.1, down: 1, low: 0.8 }, warm: [5, 27], hot: 30, lures: { plastic: 2.4, bait: 2, minnow: 1.6, popper: 0.8, mullet: 1.6, diver: 1.8 }, shy: 0.2, cm: [25, 46, 80], a: 1.4, legal: { min: 38, take: 7, group: 'reef' }, xp: 16,
    vig: 2.3, work: 6, first: ['dive', 'rest', 'dive'], moves: { dive: 5, shake: 1.5 }, run: 0.7, dive: 1.35, d: 'Bright red with blue spots. It has a hole in the coral, and it knows the way back.', tip: 'Medium or heavy line. Each time it dives, hold on.' },
  sooty: { n: 'Sooty Grunter', e: '🐟', spots: { creek: 6, falls: 5 }, when: { dawn: 1.3, day: 0.9, dusk: 1.4, night: 0.8 }, warm: [10, 24], lures: { popper: 2, minnow: 2, spinner: 1.2, plastic: 1.4, bait: 1.5, diver: 1.4 }, shy: 0.4, cm: [16, 31, 50], a: 1.9, legal: { min: 28, take: 10 }, xp: 13,
    vig: 2.1, work: 4.8, first: ['dive'], moves: { dive: 3, run: 3, shake: 1 }, run: 0.6, dive: 1.1, d: 'Dark, stubborn and always hungry. It eats figs that fall in the water, and it will eat your lure.', tip: 'Medium line. When it goes for the rocks, hold on.' },
  eel: { n: 'Long-finned Eel', e: '🐍', spots: { creek: 4, river: 3 }, when: { dawn: 0.7, day: 0.15, dusk: 1.4, night: 2.2 }, warm: [10, 25], lures: { bait: 3, plastic: 0.3, mullet: 1.2 }, shy: 0.1, cm: [24, 72, 130], a: 0.2, legal: { min: 30, take: 10 }, xp: 14,
    vig: 1.7, work: 6, moves: { shake: 7, still: 1.5 }, last: 'shake', d: 'It swims all the way to the Coral Sea to lay its eggs, and nobody has ever seen it do it. It ties itself in knots, and your line too.', tip: 'Bait, after dark. Short, steady pulls while it twists.' },
  tarpon: { n: 'Tarpon', e: '🐟', spots: { river: 5, mangrove: 2.5, creek: 0.5 }, when: { dawn: 1.5, day: 0.7, dusk: 1.6, night: 1.3 }, warm: [14, 25], lures: { spinner: 2.6, popper: 1.4, minnow: 1.2, slug: 0.8, plastic: 0.8 }, shy: 0.5, cm: [18, 36, 60], a: 1.15, legal: { take: 20 }, xp: 11,
    vig: 1.3, work: 3.8, first: ['run', 'leap'], moves: { leap: 7, run: 2 }, run: 0.6, chain: 0.25, d: 'All silver scales and jumping. It can gulp air at the top when the water is stale. Mostly bones, so mostly fun.', tip: 'Light line and a spinner. Let go every time it jumps.' },
  mackerel: { n: 'School Mackerel', e: '🐟', spots: { headland: 4, deep: 6, beach: 0.8 }, when: { dawn: 1.5, day: 1, dusk: 1.2, night: 0.2 }, tide: { up: 1.4, high: 1.1, down: 0.8, low: 0.7 }, cool: 1, lures: { slug: 2.6, minnow: 1.2, spinner: 0.8, bait: 0.6, mullet: 1.6, diver: 1 }, shy: 0.4, cm: [35, 60, 95], a: 0.75, legal: { min: 50, take: 10 }, xp: 14,
    vig: 1.9, work: 6.5, first: ['run'], moves: { run: 8, shake: 1.2 }, run: 1.5, teeth: 1, d: 'Fast, and full of teeth like little scissors. They hunt in a gang.', tip: 'Medium line or thicker: it bites through light line. Wind a slug fast.' },
  golden: { n: 'Golden Snapper', e: '🐠', spots: { river: 2, mangrove: 1.8, headland: 1.4, reef: 0.8 }, when: { dawn: 1.2, day: 0.7, dusk: 1.4, night: 1.5 }, tide: { up: 0.8, high: 1.3, down: 0.8, low: 1.2 }, warm: [16, 26], lures: { diver: 2.6, mullet: 2, plastic: 2, bait: 1.6, minnow: 1 }, shy: 0.3, cm: [20, 42, 75], a: 1.6, legal: { min: 35, take: 5 }, xp: 16,
    vig: 2.1, work: 6.5, first: ['dive'], moves: { shake: 4, dive: 1.6, run: 1.5 }, run: 0.7, dive: 1.2, d: 'Gold all over, with big eyes for the dark. Its head thumps on the line like somebody knocking.', tip: 'Deep holes, when the tide stops. A lure that dives gets down to it.' },
  threadfin: { n: 'King Threadfin', e: '🐟', spots: { river: 2.2, mangrove: 1.8, beach: 0.5 }, when: { dawn: 1.3, day: 1, dusk: 1.3, night: 0.9 }, tide: { up: 0.9, high: 0.4, down: 1.4, low: 1.3 }, warm: [18, 27], lures: { mullet: 2.6, bait: 1.8, plastic: 1.8, minnow: 0.9, diver: 0.7 }, shy: 0.4, cm: [40, 78, 125], a: 0.8, legal: { min: 65, take: 5 }, xp: 18,
    vig: 1.6, work: 9.5, first: ['run'], moves: { run: 7, leap: 1.2, shake: 0.6 }, run: 2, last: 'run', d: 'It feels for prawns in muddy water with long threads, like fingers.', tip: 'Live bait on the mud banks as the tide runs out. Let it run.' },
  grunter: { n: 'Barred Javelin', e: '🐟', spots: { river: 2, beach: 1.6, mangrove: 1.4 }, when: { dawn: 1.2, day: 0.6, dusk: 1.5, night: 1.6 }, tide: { up: 1.5, high: 1.2, down: 0.8, low: 0.5 }, cool: 1, lures: { bait: 3, plastic: 0.8, mullet: 0.4 }, shy: 0.5, cm: [20, 42, 70], a: 1.35, legal: { min: 40, take: 10 }, xp: 13,
    vig: 1.3, work: 5.5, moves: { run: 3, shake: 3, still: 1 }, run: 0.8, d: 'Most people call it a grunter. Pick it up and it complains, loudly.', tip: 'Prawns after dark, as the tide comes in.' },
  cod: { n: 'Estuary Cod', e: '🐟', spots: { mangrove: 1.8, headland: 1.8, reef: 1.4, river: 1 }, when: { dawn: 1.2, day: 0.9, dusk: 1.3, night: 1.1 }, tide: { up: 1.1, high: 1.2, down: 0.9, low: 0.8 }, cool: 1, lures: { mullet: 2.6, diver: 2, plastic: 1.6, bait: 1.4, minnow: 0.8 }, shy: 0.1, cm: [25, 56, 122], a: 1.5, legal: { min: 38, max: 120, take: 5 }, xp: 14,
    vig: 1.7, work: 8, first: ['dive'], moves: { still: 4, dive: 2.5, shake: 1 }, run: 0.6, dive: 1.3, d: 'All mouth and spots. Like lifting a wet mattress that wants to go home.', tip: 'Heavy line. Lift it away from its hole before it has thought about it.' },
  bream: { n: 'Yellowfin Bream', e: '🐟', spots: { river: 2.4, mangrove: 2, headland: 1.6, beach: 1.2 }, when: { dawn: 1.4, day: 0.9, dusk: 1.4, night: 1.2 }, tide: { up: 1.4, high: 1.2, down: 0.8, low: 0.6 }, cool: 1, lures: { bait: 3, plastic: 0.8 }, shy: 0.8, cm: [12, 24, 40], a: 1.95, legal: { min: 25, take: 30 }, xp: 9,
    vig: 1.5, work: 3.8, moves: { run: 4, shake: 2 }, run: 0.45, d: 'A clever little thief. It can take the prawn and leave you the hook.', tip: 'Light line and small baits, beside rocks and posts.' },
  mudcrab: { n: 'Mud Crab', e: '🦀', pot: 1, spots: {}, when: { dawn: 1, day: 0.7, dusk: 1.3, night: 1.4 }, tide: { up: 1.3, high: 1.1, down: 0.9, low: 0.8 }, lures: {}, shy: 0, cm: [11, 16, 20], a: 24, legal: { min: 15, take: 7 }, xp: 12,
    vig: 0, work: 1, moves: { still: 1 }, d: 'Two big claws and no sense of humour. Boys only: the girls go back to have more crabs.', tip: 'A crab pot in the mangroves, with a fish frame in it. Leave it for a tide.' },
  boot: { n: 'Old Boot', e: '🥾', spots: { river: 0.35, mangrove: 0.5, beach: 0.3, creek: 0.3 }, lures: { bait: 1 }, shy: 0, cm: null, xp: 2, junk: { rope: 1 }, vig: 0, work: 2.6, moves: { still: 1 }, d: 'Somebody is walking around with one wet foot. The lace makes good rope.' }
};
/* the kinds of water. cover: how close the snags or the coral are, 0 to 1; fresh: the tide doesn't reach it;
   water: how much warmer or colder than the river, and how much the sun warms it by the middle of the afternoon */
const SPOTS = {
  creek: { n: 'The clear creek', cover: 0.7, fresh: 1, water: [-1.5, 0.7] }, falls: { n: 'Above the waterfall', cover: 0.7, fresh: 1, water: [-1.5, 0.7] }, river: { n: 'The river', cover: 0.55, water: [0, 1.3] }, mangrove: { n: 'The mangroves', cover: 1, water: [0, 1.8] }, beach: { n: 'The beach', cover: 0, water: [0.5, 1] },
  headland: { n: 'The headland', cover: 0.7, water: [0.5, 0.5] }, reef: { n: 'The reef', cover: 1, water: [0.7, 0.3] }, deep: { n: 'Open water', cover: 0, water: [0.7, 0.2] }
};
/* all the reef fish you have, of any kind, share one more limit */
const GROUPS = { reef: { n: 'reef fish', take: 20 } };
/** how forgiving the fight is at each difficulty: the green part of the tension bar (lo to hi), and how many
 *  seconds you can be: too tight before the line snaps; too slack before the hook drops out; pulling on a fish in
 *  the air before it throws the hook (air); not holding a fish that is heading for cover before it gets there (snag) */
const FIGHT = {
  easy: { lo: 0.2, hi: 0.84, snap: 1.8, spit: 2.8, air: 0.9, snag: 2.1 },
  normal: { lo: 0.25, hi: 0.8, snap: 1.3, spit: 2.1, air: 0.7, snag: 1.5 },
  hard: { lo: 0.3, hi: 0.74, snap: 1.0, spit: 1.7, air: 0.52, snag: 1.2 }
};

export { FISH, SPOTS, GROUPS, FIGHT };
