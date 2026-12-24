// Jo's co-op and the boat shed: what a fish is worth and what things cost, in dollars (PLAN.md, sections 6 and 7).
// The rules are in src/game/money.js; tests/unit/money.test.js plays 100 days with these numbers.
// Standing rule: no three.js, no page.

/* what Jo pays for one fish of the usual size (`cm[1]` in src/data/fish.js), fresh, on an ordinary day */
const WORTH = { whiting: 12, flathead: 28, jungleperch: 20, sooty: 22, eel: 26, tarpon: 9, mackerel: 40, barra: 55, jack: 46, gt: 48, queenfish: 42, coraltrout: 85, golden: 46, threadfin: 48, grunter: 34, cod: 36, bream: 14, mudcrab: 32, spangled: 58, redthroat: 42, tuskfish: 48, nannygai: 62, cobia: 80, spanish: 85, redemperor: 165, mahi: 105, wahoo: 165, yellowfin: 200 };   // (sailfish and marlin always go home)

/* things on the shelf. give: what goes in your pack (src/data/items.js); mend: what Mick asks to fix a snapped one; lure, line: into the tackle box; ice: hours */
const GOODS = {
  bait: { n: 'Bag of prawns', e: '🦐', cost: 4, lure: 'bait', many: 12, d: '12 baits. They are for the fish. Please don\'t eat them.' },
  ice: { n: 'Bag of ice', e: '🧊', cost: 5, ice: 24, d: 'Keeps your catch fresh for a day.' },
  pie: { n: 'Hot pie', e: '🥧', cost: 6, give: 'pie', d: 'Fills you up. Careful: the middle is very hot!' },
  juice: { n: 'Mango juice', e: '🥭', cost: 4, give: 'juice', d: 'Cold, sweet and gone in four gulps.' },
  plastic: { n: 'Soft plastic prawn', e: '🦞', cost: 8, lure: 'plastic', many: 2, d: 'Two in a packet. Flathead can\'t resist.' },
  spinner: { n: 'Little spinner', e: '✨', cost: 8, lure: 'spinner', many: 1, d: 'For small, clever fish in clear water.' },
  slug: { n: 'Metal slug', e: '🔩', cost: 10, lure: 'slug', many: 1, d: 'You can throw it a long way. Wind it in as fast as you can.' },
  popper: { n: 'Popper', e: '🔴', cost: 14, lure: 'popper', many: 1, d: 'It goes BLOOP on top of the water, and big fish come to look.' },
  minnow: { n: 'Minnow', e: '🐟', cost: 16, lure: 'minnow', many: 1, d: 'Barra love this one.' },
  diver: { n: 'Deep diver', e: '🐠', cost: 20, lure: 'diver', many: 1, d: 'A big lip makes it swim down. Good for deep holes.' },
  skirt: { n: 'Skirted lure', e: '🎏', cost: 18, lure: 'skirt', many: 1, d: 'Looks like a squid in a party dress. Tow it behind your boat.' },
  pot: { n: 'Crab pot', e: '🧺', cost: 45, give: 'pot', many: 1, d: 'Catches mud crabs. Put a fish frame in it, and leave it for half a day. You can have four.' },
  castnet: { n: 'Cast net', e: '🥅', cost: 60, give: 'castnet', one: 1, d: 'Throw it in the water to catch prawns and live bait.' },
  mask: { n: 'Mask and snorkel', e: '🤿', cost: 40, give: 'mask', one: 1, d: 'See under the water. Press C to dive.' },
  speargun: { n: 'Speargun', e: '🔱', cost: 160, give: 'speargun', one: 1, d: 'Catches fish under the water. You need a mask to use it.' },
  suit: { n: 'Stinger suit', e: '🩱', cost: 75, give: 'suit', one: 1, d: 'Jellyfish can\'t sting you through it. It is very, VERY blue.' },
  vinegar: { n: 'Bottle of vinegar', e: '🍶', cost: 4, give: 'vinegar', many: 1, d: 'Stops jellyfish stings. Also nice on chips.' },
  light: { n: 'Light line', e: '🧵', cost: 12, line: 'light', d: 'A whole spool. Shy fish can\'t see it.' },
  heavy: { n: 'Heavy line', e: '🧵', cost: 25, line: 'heavy', d: 'A whole spool. For big, strong fish with teeth.' },
  game: { n: 'Game line', e: '🧵', cost: 60, line: 'game', d: 'Thick as string. For the biggest fish in the sea.' },
  lightrod: { n: 'Light Rod', e: '🎣', cost: 90, give: 'lightrod', one: 1, mend: 30, d: 'For small fish. Throws 25% further. A big fish will snap it!' },
  reefrod: { n: 'Reef Rod', e: '🎣', cost: 260, give: 'reefrod', one: 1, mend: 85, d: 'For big fish. A giant will snap it!' },
  gamerod: { n: 'Game Rod', e: '🎣', cost: 750, give: 'gamerod', one: 1, d: 'For giants. Nothing snaps it. Bad for small fish, and it throws less far.' },
  limes: { n: 'Bag of limes', e: '🍋', cost: 3, give: 'lime', many: 3, d: 'Three in a bag. Nice on fish. Very sour by themselves!' },
  hooks: { n: 'Packet of hooks', e: '🪝', cost: 5, give: 'hook', many: 5, d: 'Five hooks, for making lures.' },
  swag: { n: 'Swag', e: '🛌', cost: 35, give: 'swag', one: 1, d: 'A bed that rolls up, with a fly screen. Sleep anywhere.' },
  bigesky: { n: 'Big esky', e: '🧊', cost: 120, esky: 'big', d: 'Holds three times as much.' }
};
/* how much an esky holds, in kg */
const ESKIES = { small: { n: 'Old esky', kg: 12 }, big: { n: 'Big esky', kg: 36 }, console: { n: 'The boat\'s ice boxes', kg: 80 }, reefer: { n: 'The ice room', kg: 200 } };

/* the boat shed. A motor is bought by itself and goes on the tinny; your old one sells back at half price.
   ticket: you need the skipper's ticket first */
const HULLS = { kayak: { cost: 450, d: 'You paddle it yourself, so it never needs fuel. It can go in very shallow water.' }, tinny: { cost: 700, d: 'A small metal boat, good for calm water. You buy the motor as well.' },
  console: { cost: 2800, ticket: 1, d: 'A fast boat with a roof, a screen, rod holders and two big ice boxes. It can go to the outer reef in good weather. You buy the motor as well.' }, reefer: { cost: 5000, ticket: 1, d: 'A big boat with a bed and a whole room of ice. It can go anywhere, in any weather. You buy the motor as well.' } };
const MOTORS = { 4: { cost: 400, d: 'Small and slow. It sounds like a cross sewing machine.' }, 8: { cost: 800, ticket: 1, d: 'Faster. You might even get home before the rain.' }, 15: { cost: 2400, ticket: 1, d: 'Fast! Hold on to your hat.' }, 20: { cost: 3400, ticket: 1, d: 'The biggest motor a tinny can have. Hold on to everything!' },
  40: { cost: 3800, ticket: 1, d: 'A good, strong motor for a big boat.' }, 60: { cost: 5000, ticket: 1, d: 'Fast enough to spill your lunch.' }, 90: { cost: 6500, ticket: 1, d: 'Very fast! You will be at the islands in no time.' }, 115: { cost: 8000, ticket: 1, d: 'For the reef boat. Big, strong and fast.' }, 150: { cost: 10500, ticket: 1, d: 'For the reef boat. Nev says it is the best motor in the world.' } };
/* bolted on to the tinny */
const FITTINGS = {
  shade: { n: 'Shade', e: '⛱️', cost: 60, d: 'A little roof. It keeps the hot sun off you.' },
  light: { n: 'Spotlight', e: '🔦', cost: 45, d: 'Comes on by itself in the dark.' },
  bigtank: { n: 'Big fuel tank', e: '⛽', cost: 90, d: 'Holds 40 litres of fuel. The old one only holds 25.' },
  sounder: { n: 'Sounder', e: '📟', cost: 150, d: 'Shows how deep it is, and good places to fish.' },
  rods: { n: 'Rod holders', e: '🎣', cost: 80, d: 'Two rods behind the boat. Tow your lures with Z.' },
  electric: { n: 'Electric motor', e: '🔋', cost: 350, d: 'Quiet: more bites from the boat. And it gets you home with no fuel.' }
};
const BIG_TANK = 40;      // litres
const FUEL = 2.5;         // dollars a litre
const TOW = 40;           // Jo comes and gets you
const TICKET_DAY = 25;    // the first day Jo has time for the skipper's ticket

/* who wants what, now and then, people from the town too: Jo reads it out. pay: how much more than the board price */
const BUYERS = [
  { who: 'the pub', why: 'The pub has no food left. It only has pickles.' },
  { who: 'the school', why: 'It\'s fish-and-chip day at the school.' },
  { who: 'a wedding', why: 'There\'s a wedding today, and the cake fell in the river!' },
  { who: 'the footy club', why: 'The footy club lost again, so they need a nice dinner.' },
  { who: 'the ferry crew', why: 'The ferry crew have eaten sausages for nine days. They want fish!' },
  { who: 'Old Mick', why: 'Mick caught nothing all week. Please don\'t tell anybody.' },
  { who: 'Nev', why: 'It\'s Nev\'s birthday. She wants fish, not cake.' },
  { who: 'Ray', why: 'Ray is having a barbecue. He forgot to buy the food.' },
  { who: 'Mags', why: 'Mags wants to draw this fish. Then she wants to eat it.' }
];
/* under the prices on the board, one a day. Jo has never been seen to smile */
const BOARD = ['Bring me your fish. I will give you money.', 'Free advice: wear a hat.', 'Our fish is so fresh, it was swimming this morning.', 'Lost: one left shoe. Found: one angry crab.', 'Do not feed the pelican. He has had enough.', 'Fish stories: 50 cents. Long ones: $5.', 'Today\'s special: fish! (Same as yesterday.)', 'Please wipe your feet. Yes, YOU.', 'Best joke wins a pie. No fish jokes.', 'Raffle today! First prize: a fish. Second prize: two fish.', 'Please do not ask Ray for his stew recipe.', 'I untie knots: $2. Kai\'s knots: $10.'];

/* who sells what, and how they say hello: one a day */
const SHELVES = { coop: ['ice', 'pie', 'juice', 'limes', 'vinegar', 'swag', 'bigesky'], bait: ['bait', 'hooks', 'plastic', 'spinner', 'slug', 'popper', 'minnow', 'diver', 'skirt', 'light', 'heavy', 'game', 'lightrod', 'reefrod', 'gamerod', 'pot', 'castnet', 'mask', 'speargun', 'suit'] };
const HELLO = {
  coop: ['You\'re dripping on my floor! Did you catch something?', 'Put your fish on the scales. Let\'s see what you caught!', 'Hello! What have you got for me today?', 'This is my happy face. I know it looks the same as my other face.', 'Good fishing today? Or did they ALL get away?'],
  bait: ['Hello! Take your time. I\'m not in a hurry. I\'m never in a hurry.', 'Different fish like different lures. So it\'s good to have a few.', 'The prawns are nice and fresh today. They smell better than I do.', 'Fish bite best when the tide is moving. So go fishing! But buy something first.', 'Did you lose another lure? Don\'t worry. I\'ve lost thousands.'],
  shed: ['Be careful, that paint is wet! ...Never mind. Green looks good on you.', 'Look after your boat, and she\'ll look after you.', 'Don\'t lean on that! Or that! Just stand in the middle.', 'Boats are easy. You just have to keep the water on the outside.', 'If your boat makes a funny noise, bring her to me. I like funny noises.']
};

export { SHELVES, HELLO, WORTH, GOODS, ESKIES, HULLS, MOTORS, FITTINGS, BIG_TANK, FUEL, TOW, TICKET_DAY, BUYERS, BOARD };
