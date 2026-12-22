// Towing lures (PLAN.md, section 5). Standing rule: no three.js, no page. The rules are in src/game/troll.js.
/* metres a second. good: about 5 to 10 knots, as real boats do it; still: the lures sink.
   settle: seconds before a lure swims properly; rate: strikes a second in good water; two: with two lines out;
   line: metres of line behind the boat, one for each rod; deep: water it needs */
const TROLL = { still: 0.9, good: [2.6, 5.2], settle: 4, rate: 0.03, two: 1.5, line: [17, 23], deep: 1.2, time: 2.4 };
/* which lures can be towed */
const TOWED = ['skirt', 'diver', 'minnow', 'mullet', 'slug'];
export { TROLL, TOWED };
