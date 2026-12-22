// The stories: which chapters there are, and the first day each can happen (PLAN.md, section 11). The rules are in
// src/game/story.js, the words in src/data/story-words.js, and what happens in src/world/story.js.
// Standing rule: no three.js, no page. Chapters that are not made yet give nothing away here: they have a day only.

/* made: it is in the game. on: it happens on that day and no other (the comps). end: the story finishes with it.
   No story can finish before the day of its last chapter; tests/unit/story.test.js plays a perfect player to prove it */
const STORIES = {
  ranger: [{ id: 'net', day: 3, made: 1 }, { id: 'turtle', day: 20, made: 1 }, { id: 'r3', day: 34 }, { id: 'r4', day: 63 }, { id: 'r5', day: 83 }, { id: 'r6', day: 89, end: 1 }],
  legend: [{ id: 'log', day: 5, made: 1 }, { id: 'l2', day: 22 }, { id: 'l3', day: 41 }, { id: 'l4', day: 62 }, { id: 'l5', day: 86, end: 1 }],
  wreck: [{ id: 'bottle', day: 8, made: 1 }, { id: 'w2', day: 25 }, { id: 'w3', day: 44 }, { id: 'w4', day: 70 }, { id: 'w5', day: 80 }, { id: 'w6', day: 83, end: 1 }],
  boat: [{ id: 'hull', day: 10, made: 1 }, { id: 'b2', day: 24 }, { id: 'b3', day: 40 }, { id: 'b4', day: 54 }, { id: 'b5', day: 66 }, { id: 'b6', day: 70, end: 1 }],
  comps: [{ id: 'creekcup', day: 16, on: 1, made: 1 }, { id: 'c2', day: 37, on: 1 }, { id: 'c3', day: 58, on: 1 }, { id: 'c4', day: 79, on: 1 }, { id: 'c5', day: 100, on: 1, end: 1 }]
};

/* ---------- where things are (metres, as in src/data/coast.js) ---------- */
const AT = {
  net: { x: -322, z: 169, low: -0.25 },     // the lost net, on the mud up the river bank. low: the sea has to be below this to walk to it
  log: { x: -399, z: 131 },     // the big fallen tree in the river
  hull: { x: -423, z: -87.3 },     // Nev's old boat, in the mangrove creek
  turtle: { x: -226.3, z: 198.5 },          // beside the jetty
  bin: { x: -224.5, z: 219.8 },             // for old line, at the shore end of the jetty
  cup: { x: -227.0, z: 219.4 },             // the weigh-in table, by the co-op
  kai: { x: -218.6, z: 217.6, yaw: 2.6 },   // where Kai fishes and talks
  barge: { x: -230.6, z: 187.6 }
};
/* old fishing line round the jetty: some of it is there from the start of the turtle's chapter, and a little more washes up most days */
const TANGLES = [[-224.6, 214.2], [-219.4, 215.4], [-227.4, 212.6], [-216.6, 217.6], [-226.2, 216.0], [-230.2, 213.2], [-212.8, 219.8], [-219.8, 220.4]];
const LINE_PAY = 3;           // dollars for each bundle handed in

/* ---------- the Creek Cup ---------- */
/* a fish scores a point for every `per` cm; the best `best` fish count; each kind and each one let go adds some.
   kai: what Kai scores, by difficulty (tests/unit/story.test.js: somebody who fishes all day and
   lets them go wins about half the time on Normal; a beginner about a third of the time on Easy; a very good one most times on Hard) */
const CUP = { from: 6, to: 16, till: 18, best: 6, per: 5, kind: 10, free: 3, kai: { easy: 26, normal: 58, hard: 78 }, prize: [80, 40, 20], spots: ['creek', 'falls', 'river', 'mangrove'] };

/* ---------- the first week: one new thing a day, and only an offer ---------- */
const WEEK_LAST = 7;

/* ---------- "Things I've seen": the notes in the journal ---------- */
const NOTES = {
  mayor: ['🥪', 'A pelican stole my sandwich. He is the Mayor.'],
  rod: ['🎣', 'Ray gave me his dad\'s old rod. It squeaks.'],
  netheard: ['📻', 'There is an old net in the mangroves, up the river bank. You can only walk there at low tide.'],
  net: ['🦈', 'We cut a small shark out of the net. She took Ray\'s hat home with her.'],
  dontlog: ['🪵', 'Mick says: do NOT fish by the big log up the river.'],
  log: ['🌊', 'Something big lives under that log. It broke my line and got me wet.'],
  jim: ['😠', 'Mick calls the big fish Big Jim. He has been after it for thirty years.'],
  scout: ['🐕', 'Scout lives with me now. Nobody asked me.'],
  bottle: ['🍾', 'Half a map in a bottle. On the back is half a recipe.'],
  mags: ['⚓', 'Mags says a cook called Finch wrote it. Finch\'s boat, the Wren, was never found.'],
  hull: ['🦀', 'An old boat, half sunk in the mangrove creek. Fish live under it. A crab lives in the wheel.'],
  holes: ['🕳️', 'The old boat has small round holes along the bottom. They are very neat.'],
  cupsoon: ['🏆', 'The Creek Cup is on Day 16. Fish the river or the creeks. Weigh in by the co-op at 4 pm.'],
  cup: ['🏆', ''],
  turtlesick: ['🐢', 'There is a turtle by the jetty with fishing line round her flipper. The vet comes when it gets dark.'],
  turtle: ['🐢', ''],
  line: ['🧵', 'We cleaned up the old line round the jetty. Now there is a bin for it.']
};

export { STORIES, AT, TANGLES, LINE_PAY, CUP, WEEK_LAST, NOTES };
