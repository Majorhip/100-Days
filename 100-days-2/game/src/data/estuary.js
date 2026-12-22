// The river and the mangroves: where the crocs live, and the numbers for crab pots and the cast net.
// The rules are in src/game/estuary.js; the sources and the guesses in ../BUILD-NOTES.md, step 9.
// Standing rule: no three.js, no page.

/* where each croc comes out to lie in the sun. to: the way down to the water (radians, 0 is east, towards south);
   big: against a 4.7 m one. Uncle Ray named them. None is near the town, or where a story takes you */
const CROCS = [
  { id: 'beryl', n: 'Beryl', x: -374, z: 6, to: 0, big: 0.8 },
  { id: 'kevin', n: 'Kevin', x: -506, z: 156, to: 5.11, big: 0.95 },
  { id: 'doris', n: 'Doris', x: -338, z: -162, to: 0.79, big: 0.7 },
  { id: 'gary', n: 'Gary', x: -524, z: -132, to: 5.11, big: 0.62 },
  { id: 'trevor', n: 'Trevor', x: -788, z: 18, to: 2.36, big: 1 },
  { id: 'princess', n: 'Princess', x: -998, z: -24, to: 0.79, big: 1.08 }
];
/* near: this close to the water's edge a croc could reach you; safe: from here on it can't (Queensland's advice: stay more
   than 5 metres from the water); home: this far from its place it takes notice. The others: seconds until it strikes,
   if you never move: in the water beside one, at the edge beside one, swimming or wading anywhere in croc water.
   last: seconds you always have after the third warning */
const CROC = { near: 3, safe: 5, home: 28, water: 24, edge: 48, swim: 70, wade: 110, forget: 9, warn: [0.3, 0.55, 0.8], last: 6, smell: 1.4, level: { easy: 0.6, normal: 1, hard: 1.3 } };

/* crab pots. most: how many you may have out (the law); room: crabs in one; fill: hours until it is about two thirds full;
   where: how many mud crabs live there; many: crabs in a full pot in warm water */
const POTS = { most: 4, room: 4, fill: 6, many: 3.4, deep: 0.5, where: { mangrove: 1, river: 0.75, beach: 0.2 } };
/* the cast net. open: seconds from the throw until it is wide open; hit: how long it stays open */
const NET = { open: 0.85, hit: 0.22, least: 0.25, most: 9, patch: 9, rest: 2,
  prawns: { many: 9, where: { mangrove: 1, river: 0.9, beach: 0.25 }, part: { up: 0.6, high: 0.45, down: 1.3, low: 1.15 }, when: { dawn: 1, day: 0.65, dusk: 1.3, night: 1.35 } },
  mullet: { many: 2.6, where: { river: 1, beach: 1, mangrove: 0.75 }, part: { up: 1.1, high: 1, down: 0.9, low: 0.8 }, when: { dawn: 1.2, day: 1, dusk: 1.1, night: 0.6 } } };
/* live mullet. take: how many you may have; hours: how long they last in a bucket; tank: how many the bait tank holds */
const LIVE = { take: 20, hours: 4, tank: 10 };

export { CROCS, CROC, POTS, NET, LIVE };
