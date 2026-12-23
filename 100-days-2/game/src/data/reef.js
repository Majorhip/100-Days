// The reef and the stingers: holding your breath, the speargun, who lives down there, and when the water is not safe
// (PLAN.md, sections 5 and 9). The rules are in src/game/dive.js. Standing rule: no three.js, no page.

/* seconds of breath, how many more for each step of the skill, below which part of it the bar turns red, and how many
   seconds at the top fill it up again. count: a dive this long is practice */
const BREATH = { secs: 22, more: 3, low: 0.35, back: 3.5, count: 8 };
/* metres a second under water, and how deep the bottom may be where you swim with a mask on */
const DIVE = { speed: 2.5, deep: 10 };
/* tiredness for each second afloat with a mask and snorkel: you can lie still and breathe, so resting gets it back.
   (Without them: 2.5 swimming and 1.0 still, src/player/swim.js) */
const SNORKEL = { move: 0.9, still: -3 };
/* how far the spear flies, how far off you may aim, and how long the rubber takes to load */
const SPEAR = { reach: 5.5, miss: 0.2, load: 1.3 };

/* fish that swim on the reef. w: how many against the others; ask: how close you get before it leaves, in metres;
   fast: metres a second when it does; gang: how many together; low: it stays near the bottom.
   look: only to look at. Those are in LIFE as well */
const SWIMMERS = {
  coraltrout: { w: 5, ask: 1.9, fast: 3.4, gang: 1, low: 1 }, spangled: { w: 4, ask: 2.4, fast: 3.2, gang: 2 }, redthroat: { w: 4, ask: 2.2, fast: 3, gang: 4 }, tuskfish: { w: 3, ask: 2.2, fast: 2.8, gang: 1, low: 1 },
  cod: { w: 1.4, ask: 1.3, fast: 2.2, gang: 1, low: 1 }, gt: { w: 0.8, ask: 2.8, fast: 5, gang: 2 },
  parrot: { w: 4, ask: 1.6, fast: 2.6, gang: 3, look: 1 }, surgeon: { w: 5, ask: 1.5, fast: 2.8, gang: 5, look: 1 }, wrasse: { w: 0.7, ask: 0.9, fast: 2, gang: 1, look: 1 }, barracod: { w: 0.8, ask: 1.2, fast: 1.8, gang: 1, look: 1, low: 1 }
};
/* how long the ones you only look at are, in cm (the others: src/data/fish.js) */
const LOOK_CM = { parrot: [28, 48], surgeon: [16, 26], wrasse: [90, 160], barracod: [35, 60] };
/* who you can meet. n, e, d: for the note; none of these may be speared. warn: it says so if you aim at one */
const LIFE = {
  parrot: { n: 'Parrotfish', e: '🐠', d: 'It bites the coral with its beak, and then it poos out white sand. Some beaches are made of fish poo!' },
  surgeon: { n: 'Surgeonfish', e: '🐟', d: 'It has a sharp little blade by its tail, so the other fish are very polite to it.' },
  wrasse: { n: 'Maori Wrasse', e: '🐳', d: 'This fish is as long as you are, and very nosy. It is protected, so nobody may catch it.', safe: 1 },
  barracod: { n: 'Barramundi Cod', e: '🐟', d: 'White with black spots. It swims with its nose down, as if it has lost a coin. It is protected, too.', safe: 1 },
  clam: { n: 'Giant Clam', e: '🐚', d: 'This clam might be older than your nan! It shuts slowly when your shadow goes past.' },
  nemo: { n: 'Clownfish', e: '🐠', d: 'Their home stings all the other fish, but it never stings them. Nobody ever comes to visit.' },
  turtle: { n: 'Green Turtle', e: '🐢', d: 'She comes up for one big breath, then goes back to her lunch of sea grass.', safe: 1 },
  stingray: { n: 'Stingray', e: '🟤', d: 'It lies under the sand with only its eyes out. Shuffle your feet, and it will swim away.', safe: 1 },
  dolphin: { n: 'Dolphin', e: '🐬', d: 'They sleep with half their brain at a time. The other half is laughing at your swimming.', safe: 1 }
};
/* the corals, from src/models/reef.js: how common, and how big: [smallest, biggest] */
const CORALS = { brain: [3, 0.7, 1.9], staghorn: [5, 0.8, 1.7], plate: [3, 0.9, 1.8], table: [2.4, 1, 2], seaFan: [1.4, 0.8, 1.4], soft: [3, 0.6, 1.2], clam: [0.5, 0.7, 1.1], anemone: [0.9, 0.7, 1.1] };

/* the stingers come with the hot, wet weather and stay. day: the first; warn: when Ray says so on the radio.
   every: seconds in the water between one and the next, at least and at most; drift: metres a second; touch: how close
   hurts; from: how far off it comes in, and past: how far beside you its line may go; week: the wait, in a week with few or many;
   night: it lies on the bottom then; pain: health lost each second, for secs; vinegar: what it costs you if you have vinegar on you */
const STING = { day: 60, warn: 58, every: [35, 80], drift: 0.45, touch: 1.05, see: 5, from: 7.5, past: 1.4, week: { few: 1.25, many: 0.75 }, night: [19.5, 5.5], pain: 3, secs: 15, vinegar: 6,
  where: { beach: 1, headland: 0.7, river: 0.5, mangrove: 0.4, reef: 0.3, deep: 0.2, outer: 0.1, creek: 0, falls: 0 }, calm: { easy: 1.8, normal: 1, hard: 0.75 } };
/* the red boxes with a sign and a bottle of vinegar. Each is put where the sand meets the grass: from x, z towards the sea */
const SIGNS = [{ id: 'town', x: -205, z: 330, to: 0 }, { id: 'long', x: -205, z: 560, to: 0 }, { id: 'north', x: 170, z: -330, to: 2.4 }, { id: 'small', x: 370, z: 120, to: 3.1 }, { id: 'big', x: 250, z: 620, to: 3.4 }];

export { BREATH, DIVE, SNORKEL, SPEAR, SWIMMERS, LOOK_CM, LIFE, CORALS, STING, SIGNS };
