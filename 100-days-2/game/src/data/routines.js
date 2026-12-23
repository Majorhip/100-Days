// The people's days: where they go, what they do there, and the paths between (../ALIVE-PLAN.md, step 3).
// The rules are in src/game/routines.js; src/world/folk.js moves them.
// Standing rule: no three.js, no page.

/* Somewhere to stand. [x, z, which way they look (degrees from the way the building faces, or for the others 0 is away from the water, 90 east), what is there]. at: a place inside or in front of a building,
   measured from its middle: [along its front, out from its middle] (src/data/town.js says where the building is). in: under its roof */
const STOPS = {
  // the co-op. Jo's counter, the staff door in the wall, and the step in front of it
  coop: { at: 'coop', to: [0, 2.58], in: true }, coopback: { at: 'coop', to: [-3.7, 2.0], in: true }, coopdoor: { at: 'coop', to: [-5.25, 2.0] }, coopside: { at: 'coop', to: [-5.0, 5.2] }, coopfront: { at: 'coop', to: [1.9, 4.35], look: 0 }, board: { at: 'coop', to: [-2.95, 4.35], look: 180 },
  bait: { at: 'bait', to: [0, 2.08], in: true }, baitback: { at: 'bait', to: [-2.4, 1.6], in: true }, baitdoor: { at: 'bait', to: [-3.95, 1.6] }, baitside: { at: 'bait', to: [-4.0, 3.9] }, baitchair: { at: 'bait', to: [-2.2, 3.3], look: 0 },
  museum: { at: 'museum', to: [0, 2.28], in: true }, museumback: { at: 'museum', to: [2.4, 1.8], in: true }, museumdoor: { at: 'museum', to: [3.95, 1.8] }, museumside: { at: 'museum', to: [4.1, 5.3] }, museumstep: { at: 'museum', to: [1.6, 3.9], look: 0 },
  shed: { at: 'shed', to: [2.3, 4.25] }, shedin: { at: 'shed', to: [3.9, 2.3], in: true }, shedbow: { at: 'shed', to: [0.6, 4.35], look: 180 }, sheddrum: { at: 'shed', to: [-3.6, 4.5], look: 0 },
  ranger: { at: 'ranger', to: [-1.5, 3.65] }, rangerdoor: { at: 'ranger', to: [0.6, 3.75] }, rangerin: { at: 'ranger', to: [0.6, 1.2], in: true }, flag: { at: 'ranger', to: [4.6, 5.6], look: 270 },
  // the street, from the water up
  s1: { p: [-222, 220.5] }, s2: { p: [-222, 227] }, s3: { p: [-222, 234] }, s4: { p: [-222, 242.5] }, s5: { p: [-222, 250] }, s6: { p: [-222, 257] }, s7: { p: [-222, 264], look: 0 },
  // the jetty, and round about
  j0: { p: [-222, 216.4] }, j1: { p: [-221.5, 209], look: 90 }, j2: { p: [-222.6, 202], look: 270 }, j3: { p: [-221.6, 194.5], look: 180 },
  beach: { p: [-226.5, 214.6], look: 180 }, beach2: { p: [-236, 212.6], look: 180 }, beach3: { p: [-246, 211.6], look: 200 }, slip: { p: [-214.5, 214.8], look: 180 }
};
/* the paths: who can walk straight to whom, without going through anything (tests/browser/folk.test.js walks every one) */
const PATHS = ['coop coopback', 'coopback coopdoor', 'coopdoor coopside', 'coopside board', 'coopside s3', 'board s2', 'board s3', 'board coopfront', 'coopfront s2',
  'bait baitback', 'baitback baitdoor', 'baitdoor baitside', 'baitside baitchair', 'baitside s1', 'baitside s2', 'baitchair s2', 'museum museumback', 'museumback museumdoor', 'museumdoor museumside', 'museumside museumstep', 'museumside s5', 'museumstep s6', 'museumstep s5',
  'shed s4', 'shed shedin', 'shed shedbow', 'shedbow s4', 'shedbow s3', 'sheddrum shedbow', 'sheddrum s5', 'ranger s4', 'ranger rangerdoor', 'rangerdoor rangerin', 'rangerdoor s4', 'flag s3', 'flag s4', 'flag ranger',
  's1 s2', 's2 s3', 's3 s4', 's4 s5', 's5 s6', 's6 s7', 's1 j0', 'j0 j1', 'j1 j2', 'j2 j3', 's1 beach', 'beach beach2', 'beach2 beach3', 's1 slip'];

/* DAYS: for each of them, from this hour: [hour, where, what they do]. A list of places means one after the other, with a rest at each.
   It is only when the shops are open: before that they are at home, behind the shop. rain: where they are when it rains; a storm sends them in.
   sunday: what Jo, Mick and Nev do on a Sunday, when their shops are shut (the co-op after 10) */
const DAYS = {
  coop: { home: 'coopback', rain: 'coop', day: [[6, 'board', 'chalk'], [6.6, 'coop', 'serve'], [8.4, ['j1', 'j3'], 'look'], [9.6, 'coop', 'serve'], [12.4, 'coopfront', 'tea'], [13.2, 'coop', 'serve'], [15.4, 'j2', 'look'], [16.4, 'coop', 'serve']],
    sunday: [[6, 'coop', 'serve'], [10, 'coopfront', 'tea'], [11, ['j1', 'j3'], 'look'], [13, 'coopfront', 'rest'], [14.5, ['beach', 'beach2'], 'look'], [16.5, 'coopfront', 'tea']] },
  bait: { home: 'baitback', rain: 'bait', day: [[6.7, 'bait', 'serve'], [7.6, ['s1', 'j3'], 'look'], [9.2, 'bait', 'serve'], [12, 'baitchair', 'rest'], [13.6, 'bait', 'serve'], [16.6, 'j2', 'look'], [17.5, 'bait', 'serve']],
    sunday: [[8.5, 'baitchair', 'rest'], [10, 'j2', 'look'], [12.5, 'baitchair', 'rest'], [16, ['s1', 'j3'], 'look']] },
  shed: { home: 'shedin', rain: 'shedin', day: [[6.1, 'shed', 'serve'], [7.4, 'shedbow', 'look'], [9, 'shed', 'serve'], [10.6, 'slip', 'look'], [11.4, 'shed', 'serve'], [12.3, 'sheddrum', 'rest'], [13.1, 'shedbow', 'look'], [15, 'shed', 'serve']],
    sunday: [[8, 'sheddrum', 'rest'], [10.5, ['s2', 'slip'], 'look'], [13, 'sheddrum', 'rest'], [15, ['s5', 's7'], 'look']] },
  ranger: { home: 'rangerin', rain: 'ranger', day: [[6, 'flag', 'look'], [6.5, 'ranger', 'serve'], [8, ['s2', 'j1', 'j3', 'j1'], 'look'], [10, 'ranger', 'serve'], [11.2, ['beach', 'beach2', 'beach3'], 'look'], [13, 'ranger', 'serve'], [15, ['s7', 's5', 's2'], 'look'], [16.4, 'ranger', 'serve'], [19.4, 'ranger', 'rest']] },
  museum: { home: 'museumback', rain: 'museum', day: [[6.6, 'museumstep', 'look'], [7.4, ['s7', 's5'], 'look'], [8.6, 'museum', 'serve'], [12.6, 'museumstep', 'rest'], [13.2, 'museum', 'serve'], [16, ['s3', 'beach', 'beach2', 'beach3'], 'look'], [17.5, 'museumstep', 'rest']] }
};
/* near: so close, in metres, they stop for you; wait: and for so many seconds; greet: they say hello to each other; hello: and to you */
const FOLK = { near: 3.2, wait: 9, greet: 4.2, hello: 11 };
export { STOPS, PATHS, DAYS, FOLK };
