// Jo's co-op and the boat shed: what a fish is worth and what things cost, in dollars (PLAN.md, sections 6 and 7).
// The rules are in src/game/money.js; tests/unit/money.test.js plays 100 days with these numbers.
// Standing rule: no three.js, no page.

/* what Jo pays for one fish of the usual size (`cm[1]` in src/data/fish.js), fresh, on an ordinary day */
const WORTH = { whiting: 12, flathead: 28, jungleperch: 20, sooty: 22, eel: 26, tarpon: 9, mackerel: 40, barra: 55, jack: 46, gt: 48, queenfish: 42, coraltrout: 85, golden: 46, threadfin: 48, grunter: 34, cod: 36, bream: 14, mudcrab: 32, spangled: 58, redthroat: 42, tuskfish: 48, nannygai: 62, cobia: 80, spanish: 85, redemperor: 165, mahi: 105, wahoo: 165, yellowfin: 200 };   // (sailfish and marlin always go home)

/* things on the shelf. give: what goes in your pack (src/data/items.js); mend: what Mick asks to fix a snapped one; lure, line: into the tackle box; ice: hours */
const GOODS = {
  bait: { n: 'Bag of prawns', e: '🦐', cost: 4, lure: 'bait', many: 12, d: '12 baits. Jo would like it known they are not for eating.' },
  ice: { n: 'Bag of ice', e: '🧊', cost: 5, ice: 24, d: 'Keeps your catch fresh for a day.' },
  pie: { n: 'Hot pie', e: '🥧', cost: 6, give: 'pie', d: 'Fills you up. Mind the middle.' },
  juice: { n: 'Mango juice', e: '🥭', cost: 4, give: 'juice', d: 'Cold, sweet and gone in four gulps.' },
  plastic: { n: 'Soft plastic prawn', e: '🦞', cost: 8, lure: 'plastic', many: 2, d: 'Two in a packet. Flathead can\'t resist.' },
  spinner: { n: 'Little spinner', e: '✨', cost: 8, lure: 'spinner', many: 1, d: 'For small, clever fish in clear water.' },
  slug: { n: 'Metal slug', e: '🔩', cost: 10, lure: 'slug', many: 1, d: 'Flies a long way. Wind it flat out.' },
  popper: { n: 'Popper', e: '🔴', cost: 14, lure: 'popper', many: 1, d: 'Makes a noise like a bath emptying.' },
  minnow: { n: 'Minnow', e: '🐟', cost: 16, lure: 'minnow', many: 1, d: 'The one barra dream about.' },
  diver: { n: 'Deep diver', e: '🐠', cost: 20, lure: 'diver', many: 1, d: 'A big lip makes it swim down. Good for deep holes.' },
  skirt: { n: 'Skirted lure', e: '🎏', cost: 18, lure: 'skirt', many: 1, d: 'Looks like a squid in a party dress. Tow it behind the boat.' },
  pot: { n: 'Crab pot', e: '🧺', cost: 45, give: 'pot', many: 1, d: 'Put a fish frame in it and leave it for a tide. Four at most.' },
  castnet: { n: 'Cast net', e: '🥅', cost: 60, give: 'castnet', one: 1, d: 'Prawns and live bait, for ever.' },
  mask: { n: 'Mask and snorkel', e: '🤿', cost: 40, give: 'mask', one: 1, d: 'See under the water. Press C to dive.' },
  speargun: { n: 'Speargun', e: '🔱', cost: 160, give: 'speargun', one: 1, d: 'For dinner, one at a time. You need a mask to use it.' },
  suit: { n: 'Stinger suit', e: '🩱', cost: 75, give: 'suit', one: 1, d: 'Jellyfish cannot sting through it. Bright blue. Nobody looks good in it.' },
  vinegar: { n: 'Bottle of vinegar', e: '🍶', cost: 4, give: 'vinegar', many: 1, d: 'For stings. And for chips.' },
  light: { n: 'Light line', e: '🧵', cost: 12, line: 'light', d: 'A whole spool. Shy fish can\'t see it.' },
  heavy: { n: 'Heavy line', e: '🧵', cost: 25, line: 'heavy', d: 'A whole spool. For things with teeth and bad manners.' },
  game: { n: 'Game line', e: '🧵', cost: 60, line: 'game', d: 'Thick as string. For the biggest fish in the sea.' },
  lightrod: { n: 'Light Rod', e: '🎣', cost: 90, give: 'lightrod', one: 1, mend: 30, d: 'For small fish. Throws 25% further. A big fish will snap it!' },
  reefrod: { n: 'Reef Rod', e: '🎣', cost: 260, give: 'reefrod', one: 1, mend: 85, d: 'For big fish. A giant will snap it!' },
  gamerod: { n: 'Game Rod', e: '🎣', cost: 750, give: 'gamerod', one: 1, d: 'For giants. Nothing snaps it. Bad for small fish, and it throws less far.' },
  limes: { n: 'Bag of limes', e: '🍋', cost: 3, give: 'lime', many: 3, d: 'Three in a bag. Good on fish. Less good by themselves.' },
  hooks: { n: 'Packet of hooks', e: '🪝', cost: 5, give: 'hook', many: 5, d: 'Five hooks, for making lures.' },
  swag: { n: 'Swag', e: '🛌', cost: 35, give: 'swag', one: 1, d: 'A bed that rolls up, with a fly screen. Sleep anywhere.' },
  bigesky: { n: 'Big esky', e: '🧊', cost: 120, esky: 'big', d: 'Holds three times as much.' }
};
/* how much an esky holds, in kg */
const ESKIES = { small: { n: 'Old esky', kg: 12 }, big: { n: 'Big esky', kg: 36 }, console: { n: 'The boat\'s ice boxes', kg: 80 }, reefer: { n: 'The ice room', kg: 200 } };

/* the boat shed. A motor is bought by itself and goes on the tinny; your old one sells back at half price.
   ticket: you need the skipper's ticket first */
const HULLS = { kayak: { cost: 450, d: 'You are the motor. Floats in ankle-deep water, never needs fuel.' }, tinny: { cost: 700, d: 'The hull only: bring a motor. Goes anywhere calm.' },
  console: { cost: 2800, ticket: 1, d: 'The hull only. Shade, a screen, rod holders and two big ice boxes. Goes out to the reef edge in good weather.' }, reefer: { cost: 5000, ticket: 1, d: 'The hull only. Nine metres, a bunk, and an ice room. Goes anywhere, in anything.' } };
const MOTORS = { 4: { cost: 400, d: 'Sounds like a cross sewing machine.' }, 8: { cost: 800, ticket: 1, d: 'Gets you home before the rain, mostly.' }, 15: { cost: 2400, ticket: 1, d: 'Now you\'re moving.' }, 20: { cost: 3400, ticket: 1, d: 'The biggest a tinny can take. Hold your hat.' },
  40: { cost: 3800, ticket: 1, d: 'For a proper boat.' }, 60: { cost: 5000, ticket: 1, d: 'Hold on to your lunch.' }, 90: { cost: 6500, ticket: 1, d: 'The islands are now next door.' }, 115: { cost: 8000, ticket: 1, d: 'For the reef boat. It hums.' }, 150: { cost: 10500, ticket: 1, d: 'Nev goes quiet when he looks at it.' } };
/* bolted on to the tinny */
const FITTINGS = {
  shade: { n: 'Shade', e: '⛱️', cost: 60, d: 'The sun can\'t get you out there.' },
  light: { n: 'Spotlight', e: '🔦', cost: 45, d: 'Comes on by itself in the dark.' },
  bigtank: { n: 'Big fuel tank', e: '⛽', cost: 90, d: '40 litres, not 25.' },
  sounder: { n: 'Sounder', e: '📟', cost: 150, d: 'Shows how deep it is, and good places to fish.' },
  rods: { n: 'Rod holders', e: '🎣', cost: 80, d: 'Two rods behind the boat. Tow your lures with Z.' },
  electric: { n: 'Electric motor', e: '🔋', cost: 350, d: 'Quiet: more bites from the boat. And it gets you home with no fuel.' }
};
const BIG_TANK = 40;      // litres
const FUEL = 2.5;         // dollars a litre
const TOW = 40;           // Jo comes and gets you
const TICKET_DAY = 25;    // the first day Jo has time for the skipper's ticket

/* who wants what, now and then: Jo reads it out. pay: how much more than the board price */
const BUYERS = [
  { who: 'the pub', why: 'The pub has run out of everything except pickles.' },
  { who: 'the school', why: 'It\'s fish-and-chip day at the school.' },
  { who: 'a wedding', why: 'There\'s a wedding on, and the cake fell in the river.' },
  { who: 'the footy club', why: 'The footy club lost again. They need cheering up.' },
  { who: 'the ferry crew', why: 'The ferry crew say if they see one more sausage, they\'re leaving.' }
];
/* under the prices on the board, one a day. Jo has never been seen to smile */
const BOARD = ['Smiling: not stocked.', 'Free advice: worth it.', 'Yes, it is fresh. No, I am not.', 'Lost: one thong, left. Found: one crab, angry.', 'Whoever is feeding the pelican, stop.', 'Fish stories: 50c. Long ones: $5.', 'Today\'s special is the same as yesterday\'s.', 'If you can read this, wipe your feet.', 'No, the big one did not get away. You let go.', 'Raffle won by nobody. Again.', 'Ask me how I am. Go on. (Don\'t.)', 'Knots untied: $2. Knots you tied: $10.'];

/* who sells what, and how they say hello: one a day */
const SHELVES = { coop: ['ice', 'pie', 'juice', 'limes', 'vinegar', 'swag', 'bigesky'], bait: ['bait', 'hooks', 'plastic', 'spinner', 'slug', 'popper', 'minnow', 'diver', 'skirt', 'light', 'heavy', 'game', 'lightrod', 'reefrod', 'gamerod', 'pot', 'castnet', 'mask', 'speargun', 'suit'] };
const HELLO = {
  coop: ['You\'re dripping on my floor. Good sign.', 'If it swims and it\'s legal, put it on the scales.', 'I\'m listening. I\'m also counting. Be quick.', 'That is my happy face.', 'Scales don\'t lie. People do. Fish, constantly.'],
  bait: ['Take your time. I have.', 'There\'s a right lure for every fish. And a wrong one. I sell both.', 'Prawns are fresh. Fresher than me, any rate.', 'Fish on the run-out. Or the run-in. One of those.', 'Lost another one? They do that.'],
  shed: ['Mind the wet paint. And the dry paint.', 'She\'s a good boat. Better than you deserve. You\'ll do.', 'Don\'t lean on that. Or that.', 'Boats are simple. Keep the water outside.', 'If it rattles, hit it. If it still rattles, bring it here.']
};

export { SHELVES, HELLO, WORTH, GOODS, ESKIES, HULLS, MOTORS, FITTINGS, BIG_TANK, FUEL, TOW, TICKET_DAY, BUYERS, BOARD };
