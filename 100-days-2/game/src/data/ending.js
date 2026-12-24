// The last ten days: the days of the cyclone, the jobs, and where everything is. The rules are in src/game/ending.js, the
// words in story-words-end.js, and what happens in src/world/cyclone.js and finale.js.
// Standing rule: no three.js, no page. Metres, as in src/data/coast.js.

/* what happens on which day. inside: the hour when everybody has to be in the hall */
const STORM = { swirl: 90, meet: 91, ready: 92, inside: 19, call: 16.5, blow: 93, flood: 94, clean: 95, tess: 98 };
const LAST = 100, FLOOD = 73;   // FLOOD: the day of the first big storm of the wet, from 13 o'clock (src/world/friends.js)
/* the river is brown for this long after the flood: how well the fish bite then, by water. They leave the creeks, which run
   like chocolate milk, and wait where the river meets the sea (BUILD-NOTES.md, step 13) */
const BROWN = { from: 94, to: 97, bites: { creek: 0.25, falls: 0.25, river: 0.8, mangrove: 1, beach: 1.6, headland: 1.6 } };

/* the hall behind the museum, its door to the street; the bowling green south of the town */
const END_AT = {
  hall: { x: -265, z: 252 }, green: { x: -240, z: 318 }, tank: { x: -258.4, z: 245.4 },
  tie: { x: -365, z: -60 },        // up the mangrove creek, where the boats go
  bench: { x: -229.1, z: 249.6 },  // the bench in the street, and where Ray sits on it
  fire: { x: -222.6, z: 238.4 },   // the barbecue
  hatch: { x: 125, z: -238 },
  hat: { x: 306, z: -412 }         // where the little shark lives now
};
/* the jobs before the storm: places to do each one. y: metres above the floor of the place */
const JOBS = {
  sand: { n: 'Sandbags', do: 'Put sandbags here', at: [{ x: -229.7, z: 227, to: 'coop', yaw: 1.571 }, { x: -214.6, z: 226, to: 'bait', yaw: 1.571 }, { x: -230.2, z: 256.5, to: 'museum', yaw: 1.571 }] },
  water: { n: 'Water', do: 'Fill this drum', at: [{ x: -258.5, z: 247.2 }, { x: -258.5, z: 248.1 }, { x: -258.5, z: 249.0 }] },
  shut: { n: 'Shutters', do: 'Put the shutters up', at: [{ x: -265, z: 258.8, to: 'hall' }, { x: -259.7, z: 256.1, to: 'hall' }, { x: -259.7, z: 247.9, to: 'hall' }] }
};
/* what the wind leaves in the street */
const JUNK_AT = [[-224.5, 229], [-219.5, 235.5], [-226, 241.5], [-218.8, 247.5], [-224.8, 255], [-220.6, 262]];

export { STORM, LAST, FLOOD, BROWN, END_AT, JOBS, JUNK_AT };
