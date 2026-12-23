// The stories: which chapters there are, and the first day each can happen (PLAN.md, section 11). The rules are in
// src/game/story.js, the words in src/data/story-words.js, and what happens in src/world/story.js.
// Standing rule: no three.js, no page. Chapters that are not made yet give nothing away here: they have a day only.
import { HOLLOW } from './coast.js';
import { SPOTS } from './fish.js';
import { MID_NOTES } from './story-words-mid.js';
import { END_NOTES } from './story-words-end.js';

/* made: it is in the game. on: it happens on that day and no other (the comps). end: the story finishes with it.
   No story can finish before the day of its last chapter; tests/unit/story.test.js plays a perfect player to prove it */
const STORIES = {
  ranger: [{ id: 'net', day: 3, made: 1 }, { id: 'turtle', day: 20, made: 1 }, { id: 'r3', day: 34, made: 1 }, { id: 'r4', day: 63, made: 1 }, { id: 'r5', day: 83, made: 1 }, { id: 'r6', day: 89, made: 1, end: 1 }],
  legend: [{ id: 'log', day: 5, made: 1 }, { id: 'l2', day: 22, made: 1 }, { id: 'l3', day: 41, made: 1 }, { id: 'l4', day: 62, made: 1 }, { id: 'l5', day: 86, made: 1, end: 1 }],
  wreck: [{ id: 'bottle', day: 8, made: 1 }, { id: 'w2', day: 25, made: 1 }, { id: 'w3', day: 44, made: 1 }, { id: 'w4', day: 70, made: 1 }, { id: 'w5', day: 80, made: 1 }, { id: 'w6', day: 83, made: 1, end: 1 }],
  boat: [{ id: 'hull', day: 10, made: 1 }, { id: 'b2', day: 24, made: 1 }, { id: 'b3', day: 40, made: 1 }, { id: 'b4', day: 54, made: 1 }, { id: 'b5', day: 66, made: 1 }, { id: 'b6', day: 70, made: 1, end: 1 }],
  comps: [{ id: 'creekcup', day: 16, on: 1, made: 1 }, { id: 'c2', day: 37, on: 1, made: 1 }, { id: 'c3', day: 58, on: 1, made: 1 }, { id: 'c4', day: 79, on: 1, made: 1 }, { id: 'c5', day: 100, on: 1, made: 1, end: 1 }]
};

/* ---------- where things are (metres, as in src/data/coast.js) ---------- */
const AT = {
  net: { x: -322, z: 169, low: -0.25 },     // the lost net, on the mud up the river bank. low: the sea has to be below this to walk to it
  log: { x: -399, z: 131 },     // the big fallen tree in the river
  logwater: { x: -399, z: 127, r: 15 },     // the water round it. logbank: where Mick stands with his lantern
  logbank: { x: -392, z: 148, yaw: -2.6 },
  pool: { x: -1046, z: 24, r: 24 },         // the deep hole up the river, the bank beside it, and the branch with an old lure on it
  poolbank: { x: -1046, z: 46, yaw: 0 },
  tlure: { x: -1034, z: 45 },
  mouth: { x: -290, z: 162, r: 36 },        // the deep water at the river mouth
  mouthbank: { x: -300, z: 197, yaw: 3.0 },
  jean: { x: -215.6, z: 229.4, yaw: -2.2 }, // Ray, outside the bait shop, with a fish to tag
  hull: { x: -423, z: -87.3 },     // Nev's old boat, in the mangrove creek
  turtle: { x: -226.3, z: 198.5 },          // beside the jetty
  bin: { x: -224.5, z: 219.8 },             // for old line, at the shore end of the jetty
  cup: { x: -227.0, z: 219.4 },             // the weigh-in table, by the co-op
  kai: { x: -218.6, z: 217.6, yaw: 2.6 },   // where Kai fishes and talks
  barge: { x: -230.6, z: 187.6 },
  slip: { x: -196.6, z: 243 },              // the slipway behind the boat shed. holes, name: where you look at her
  north: { x: -44, z: 879 },                // the arrow cut in the rock, and the rockpool it points to
  spoon: { x: -42, z: 858 },
  wreck: { x: HOLLOW.x, z: HOLLOW.z, yaw: 0.5 },   // where the Wren lies, near the sand cay: a hollow in the sand (src/world/terrain.js)
  wreckboat: { x: 846, z: -150 },           // where Ray anchors when he takes you there
  captain: { x: -216.4, z: 257.4 },         // the captain's statue, and the cook's beside it
  cook: { x: -216.4, z: 260.4 },
  bell: { x: -220.0, z: 219.0 },            // the bell, at the shore end of the jetty
  trap: { x: -875, z: -20, to: 1.2 },       // the croc trap, and the place 12 m away, up on the bank behind it, where you and Ray stand
  trapview: { x: -876.3, z: -8.6 },
  count: { x: 313, z: -405, to: 1.17, gap: 7.5 },   // the middle of the five floats, which way the line goes, and how far apart they are
  countboat: { x: 317, z: -389 },
  nest: { x: 125, z: -238 }, nestboat: { x: 112, z: -210 },
  coral: { x: 842, z: -146 },               // where Ray anchors for the night, by the outer reef
  kaidrift: { x: -352, z: 118 },            // where Kai's motor stops
  kaibeach: { x: 446, z: 112 },             // the island beach where his boat takes you if yours can't
  jofish: { east: 800 }                     // how far out Jo wants to go
};
/* Big Jean. from, to: the hours she comes to the river mouth; good: a fish this long makes Mick ask you along */
const BIG = { cm: 134, from: 16.8, to: 21, good: { barra: 80, jack: 45, gt: 80, threadfin: 90, golden: 60, queenfish: 85 } };
/* old fishing line round the jetty: some of it is there from the start of the turtle's chapter, and a little more washes up most days */
const TANGLES = [[-224.6, 214.2], [-219.4, 215.4], [-227.4, 212.6], [-216.6, 217.6], [-226.2, 216.0], [-230.2, 213.2], [-212.8, 219.8], [-219.8, 220.4]];
const LINE_PAY = 3;           // dollars for each bundle handed in

/* ---------- the Creek Cup ---------- */
/* a fish scores a point for every `per` cm; the best `best` fish count; each kind and each one let go adds some.
   kai: what Kai scores, by difficulty (tests/unit/story.test.js: somebody who fishes all day and
   lets them go wins about half the time on Normal; a beginner about a third of the time on Easy; a very good one most times on Hard) */
const CUP = { from: 6, to: 16, till: 18, best: 6, per: 5, kind: 10, free: 3, kai: { easy: 26, normal: 58, hard: 78 }, prize: [80, 40, 20], spots: ['creek', 'falls', 'river', 'mangrove'] };
/* all of them, by chapter. ids: only these fish (none: any fish); rival: who Kai's number belongs to; mate: what your partner
   catches, on the day when you fish in pairs; bite: how much harder those fish bite that day (Jo picks the day by the tide and
   the weather, as real comps do. Without it one player in two caught nothing that counted). The Creek Cup's numbers are above; the others were set the same way */
const COMPS = {
  creekcup: { ...CUP, n: 'Creek Cup', day: 16, rival: 'Kai', sub: 'River and creek fish' },
  c2: { ...CUP, n: 'Mangrove Classic', day: 37, rival: 'Kai', sub: 'Jacks, javelin fish, cod, snapper', ids: ['jack', 'grunter', 'cod', 'golden'], spots: ['river', 'mangrove', 'creek'], bite: 3, kai: { easy: 20, normal: 41, hard: 58 }, prize: [120, 60, 30] },
  c3: { ...CUP, n: 'Barra Cup', day: 58, rival: 'Kai', sub: 'Barramundi only', ids: ['barra'], best: 4, bite: 3, spots: ['river', 'mangrove', 'creek', 'beach', 'headland'], kai: { easy: 38, normal: 55, hard: 72 }, short: 14, prize: [200, 100, 50] },
  c4: { ...CUP, n: 'Reef Day', day: 79, rival: 'Ray and Mags', sub: 'Reef fish, in pairs', spots: ['reef', 'outer', 'deep'], best: 8, mate: 34, kai: { easy: 56, normal: 104, hard: 126 }, prize: [300, 150, 75] },
  c5: { ...CUP, n: 'Grand Final', day: 100, rival: 'Kai', sub: 'Any fish, any water', spots: Object.keys(SPOTS), best: 8, tie: 2, kai: { easy: 26, normal: 72, hard: 117 }, prize: [500, 250, 100] }
};

/* ---------- the first week: one new thing a day, and only an offer ---------- */
const WEEK_LAST = 7;

/* ---------- "Things I've seen": the notes in the journal ---------- */
const NOTES = {
  mayor: ['🥪', 'A pelican stole my sandwich! He is called the Mayor.'],
  rod: ['🎣', 'Ray gave me his dad\'s old rod. It squeaks.'],
  netheard: ['📻', 'There is an old net on the river bank, in the mangroves. I can only walk to it at low tide.'],
  net: ['🦈', 'We cut a little shark called Susan out of the net. She swam away with Ray\'s hat on!'],
  dontlog: ['🪵', 'Old Mick says: do NOT fish by the big log, up the river.'],
  log: ['🌊', 'A giant fish lives under the big log, up the river. It broke my line, and got me very wet.'],
  jim: ['😠', 'The giant fish is called Big Jim. Mick has been trying to catch him for thirty years.'],
  follow: ['👀', 'The giant fish followed my lure to the bank. It looked at me. Then it burped.'],
  book: ['📓', 'Big Jim lives in a deep pool, a long way up the river. He stays on the bottom, so I need a lure that dives.'],
  pool: ['🌿', 'I hooked Big Jim in the deep pool! But he swam round a log, and it cut my line.'],
  tlure: ['🪝', 'I found an old lure with googly eyes. Somebody painted a T on it. Who is T?'],
  nightask: ['🥪', 'Mick wants to go fishing with me at night, by the big log. He is bringing sandwiches.'],
  grab: ['💥', 'I nearly caught Big Jim! Then Mick grabbed my rod, and the line snapped.'],
  hand: ['🖼️', 'In Mick\'s old photo, there is a child\'s hand on the rod. Whose hand is it?'],
  shehad: ['🎣', 'Mick\'s daughter Tess hooked Big Jim when she was a kid. Mick grabbed her rod, too.'],
  jean: ['🐟', 'Big Jim is a GIRL! Her name is Big Jean now.'],
  letter: ['✉️', 'Mick wrote a letter to Tess, to say sorry. It took him nine tries.'],
  lastpage: ['📓', 'Tess wrote: Big Jean comes to the river mouth when the sun goes down and a big tide is coming in.'],
  mouth: ['🌅', 'Meet Mick at the river mouth when the sun goes down. Use a lure that dives, or a live mullet.'],
  jeanwon: ['🏆', 'We caught Big Jean! She is 134 cm long. Then we let her go.'],
  scout: ['🐕', 'Scout lives with me now. It was his idea.'],
  bottle: ['🍾', 'Scout dug up a bottle. There is an old pudding recipe in it, and half a map on the back.'],
  mags: ['⚓', 'A ship\'s cook called Finch wrote the recipe. His ship, the Wren, sank. Nobody knows where.'],
  hull: ['🦀', 'There is an old boat stuck in the mud, in the mangrove creek. A crab lives on the steering wheel.'],
  holes: ['🕳️', 'The old boat has small, neat, round holes in the bottom. Did somebody drill them?'],
  cupsoon: ['🏆', 'The Creek Cup is a fishing contest, on Day 16. Fish in the river or the creeks until 4 pm.'],
  cup: ['🏆', ''],
  turtlesick: ['🐢', 'There is a turtle by the jetty, with fishing line round her flipper. The vet comes when it gets dark.'],
  turtle: ['🐢', ''],
  line: ['🧵', 'I picked up all the old line round the jetty. Now there is a bin for it.'],
  ...MID_NOTES,
  ...END_NOTES
};

export { STORIES, AT, BIG, TANGLES, LINE_PAY, CUP, COMPS, WEEK_LAST, NOTES };
