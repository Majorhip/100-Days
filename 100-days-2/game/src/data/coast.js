// The lie of the land: where the rivers, islands and reefs are (BUILD-NOTES.md, steps 2 and 6).
// Metres. x runs west to east, z north to south, 0 in the middle. Plain numbers: no three.js, no page.
// Move a point here and the ground, the trees, the water's colour and the map all follow.

/* each river is a line of points: [x, z, half its width, how deep at average tide].
   rise: where its water climbs above the sea: [metres up from its mouth, how much higher, over how many metres].
   bars: ridges of rock across it, with a deeper gap for boats near one side: [metres down from its start, how deep
   over them at average tide, half as long]. At low tide you can wade across */
const RIVERS = [
  { muddy: 1, bank: 0.2, bars: [[122, 0.7, 6], [345, 0.7, 7], [655, 0.55, 5]], pts: [[-1240, -60, 12, 2.2], [-1050, 20, 17, 5.6], [-900, -60, 15, 2.6], [-760, 60, 17, 3], [-620, 20, 20, 3.2], [-500, 130, 24, 3.5], [-380, 110, 30, 4], [-270, 160, 36, 4], [-180, 175, 40, 3], [-90, 185, 46, 1.9], [30, 190, 50, 3.5]] },   // the wide river; the shallow second-last point is the sand bar at its mouth
  // the rainforest creek: clear pools, one above the other, a waterfall, and one more pool above that
  { muddy: 0, bank: 0.45, rise: [[205, 3.2, 6], [310, 1.1, 4], [405, 1.4, 4], [480, 1.3, 4], [600, 11, 3]], pts: [[-760, 60, 8, 2], [-800, -120, 7, 1.8], [-752, -215, 8, 1.6], [-715, -300, 6, 1.5], [-790, -380, 8, 1.8], [-816, -455, 13, 3.4], [-821, -480, 4.5, 1.1], [-800, -545, 5, 1.2], [-775, -625, 11, 2.6]] },
  { muddy: 1, bank: 0.16, pts: [[-335, 118, 11, 2.2], [-365, -60, 10, 2], [-295, -200, 11, 2], [-200, -290, 14, 2]] },   // through the mangroves and out to sea
  { muddy: 1, bank: 0.16, pts: [[-360, -50, 7, 1.7], [-520, -140, 6, 1.4], [-640, -270, 5, 1.1]] }   // a dead-end mangrove creek
];
/* mangrove flats, covered by the higher tides: [x, z, half-width, half-height] */
const ESTUARY = [-330, -110, 220, 215];
/* islands: r is how big, h how high, reef how far the shallows go out from the beach */
const ISLANDS = [
  { x: 170, z: -330, r: 105, h: 36, reef: 75 },
  { x: 370, z: 120, r: 72, h: 20, reef: 95 },
  { x: 250, z: 620, r: 140, h: 50, reef: 85 },
  { x: 880, z: -60, r: 52, h: 0, reef: 120 }     // a bare sand cay, out on the outer reef
];
/* the headland in the south: a hill, and a shelf of flat rock at its foot that the tide covers and uncovers.
   pools: the rockpools on it (they sit on the ground's grid, so multiples of 3) */
const HEAD = { z: 900, x: -112, r: 62, h: 17, shelf: [838, 968, -46, 7], pools: [[-42, 858], [-24, 873], [-33, 888], [-12, 894], [-27, 906], [-9, 915], [-36, 924], [-24, 942]] };
/* an old tackle tin is hidden in each kind of country (src/world/wild.js): what's in it, and who left it */
const TINS = [
  { id: 'falls', x: -765, z: -634, box: { spinner: 2 }, say: 'Two shiny spinners, and a note: “Well done for climbing up here! These are for you.”' },
  { id: 'river', x: -1046, z: 50, box: { diver: 1 }, say: 'A lure that dives deep. It has tooth marks in it. A very big fish lives in this pool!' },
  { id: 'head', x: -120, z: 903, box: { popper: 1, slug: 1 }, say: 'A popper, a slug, and half a biscuit. You leave the biscuit.' },
  { id: 'isle', x: 250, z: 620, box: { plastic: 5, slug: 2 }, say: 'Five soft plastics, two slugs, and a drawing of a very large fish. It is not a good drawing.' }
];
/* a hollow in the sand near the cay, with something long and straight in it. r: level this far out; rim: where the reef begins again */
const HOLLOW = { x: 858, z: -166, r: 15, rim: 30, deep: 6.2 };
/* the outer reef: a broken line down the east side */
const OUTER = { x: 930, wide: 58, z0: -1000, z1: 1000 };
/* the jetty at the river mouth, and which way is out over the water */
const JETTY = { x: -222, w: 1.3, deck: 2.15 };

export { RIVERS, ESTUARY, ISLANDS, HEAD, TINS, HOLLOW, OUTER, JETTY };
