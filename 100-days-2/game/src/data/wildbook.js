// The wildlife book: one page for each animal (../ALIVE-PLAN.md, step 5). Short words: Caspar reads slowly. The facts are from the sources
// in the plan, sections 4 and 14. Standing rule: no three.js, no page.
/* n: name. e: a picture until you have your own. long: metres from nose to tail, for the camera. far: it counts as seen from so many metres.
   where: a hint until you have seen it. facts: three. special: [what it must be doing (src/world/sights.js), the words for the tick].
   weeks: { spell: [the words for the tick, "This week: ..."] }; the spells are in src/data/alive.js. {name}: which one of them.
   hide: no page until you have seen it */
const BOOK = {
  croc: { n: 'Saltwater crocodile', e: '🐊', long: 4.6, far: 75, where: 'On the muddy bank, up the river. Look from far away!',
    facts: ['It is the biggest reptile in the world.', 'It can hold its breath for more than an hour.', 'It lies with its mouth open to cool down.'], special: ['gape', 'With its mouth open'],
    weeks: { warm: ['Warming up', '{name} is lying in the sun.'], hungry: ['Hungry', '{name} is hungry, and in the water.'], full: ['Full', '{name} is full, and hardly moves.'], roam: ['Away', '{name} has gone up the river.'], nest: ['On her nest', '{name} is on her nest. Stay away!'] } },
  pelican: { n: 'Pelican', e: '🐦', long: 1.5, far: 60, where: 'At the end of the jetty. He thinks he is the Mayor.',
    facts: ['It has the longest bill of any bird.', 'It scoops up water and fish, then lets the water out.', 'Fishing line hurts pelicans. Put yours in a bin.'], special: ['fly', 'In the air'],
    weeks: { duty: ['On duty', 'the Mayor is on the jetty.'], holiday: ['On holiday', 'the Mayor is on the sandbar.'], boat: ['Waiting for a boat', 'the Mayor is waiting for a boat.'], sulk: ['Sulking', 'the Mayor is sulking.'] } },
  scout: { n: 'Scout', e: '🐕', long: 0.85, far: 40, where: 'With Uncle Ray. Later, at your camp.',
    facts: ['He is a very good dog.', 'A dog can smell things that happened yesterday.', 'He wags to the right when he is happy to see you.'], special: ['stick', 'With his stick'],
    weeks: { digging: ['Digging', 'Scout is digging a hole.'], shadow: ['Your shadow', 'Scout goes where you go.'], guarding: ['On guard', 'Scout is guarding the camp.'], lazy: ['Lazy', 'Scout is having a rest.'] } },
  hen: { n: 'Hen', e: '🐔', long: 0.4, far: 25, where: 'Behind the museum. Mags looks after three of them.',
    facts: ['It scratches the ground, then looks for bugs to eat.', 'It bathes in dust. That keeps the bugs away.', 'It holds its head still when it walks, to see better.'], special: ['cross', 'Very cross'],
    weeks: { laying: ['Laying', 'Mags\' hens lay an egg a day.'], broody: ['Sitting on eggs', 'one hen sits on her eggs.'], moult: ['New feathers', 'the hens lose their feathers. No eggs.'] } },
  wallaby: { n: 'Agile wallaby', e: '🦘', long: 1.1, far: 45, where: 'On the grass behind the town, late in the day. Walk softly.',
    facts: ['It thumps its foot to say: danger!', 'It licks its arms when it is hot.', 'To go slowly, it uses its hands, too. To go fast, it hops.'], special: ['hop', 'In the middle of a hop'],
    weeks: { home: ['At home', 'the wallabies are on the grass behind the town.'], newgrass: ['New grass', 'the wallabies have found new grass, further from town.'], jumpy: ['Jumpy', 'the wallabies are nervous. Stand very still.'] } },
  cassowary: { n: 'Cassowary', e: '🦤', long: 1.7, far: 55, where: 'In the rainforest, up the clear creek. Look from far away!',
    facts: ['It is as tall as a grown-up, and it can\'t fly.', 'It eats fruit. New trees grow where it has been.', 'Dad sits on the eggs, and looks after the chicks.'], special: ['chicks', 'Dad with his chicks'], badge: ['cassowary', 'You backed away well'],
    weeks: { tree: ['Under one tree', 'the cassowary has found a tree with fruit.'], walking: ['Walking', 'the cassowary walks from tree to tree.'], creek: ['By the creek', 'the cassowary is by the water.'], eggs: ['On the eggs', 'the cassowary dad sits on his eggs. Stay away!'] } },
  goanna: { n: 'Goanna', e: '🦎', long: 1.5, far: 35, where: 'Between the town and the trees, when the sun is out.',
    facts: ['It smells with its tongue. In and out, in and out.', 'It can stand up on its back legs to look around.', 'It hides on the far side of a tree. Walk round, and see.'], special: ['tall', 'Standing up tall'],
    weeks: { walk: ['On a long walk', 'the goanna is on a very long walk.'], spot: ['One good spot', 'the goanna has found a warm spot.'], full: ['Full', 'the goanna is full, and up its tree.'] } },
  eagle: { n: 'Sea eagle', e: '🦅', long: 0.85, far: 55, where: 'High in a dead tree: by the river, or on the headland.',
    facts: ['Its wings are wider than a tall man.', 'It grabs fish out of the water with its feet.', 'It stays with the same partner, and the same nest.'], special: ['fish', 'With a fish'],
    weeks: { river: ['Hunting the river', 'the sea eagles hunt in the river.'], bay: ['Hunting the bay', 'the sea eagles hunt in the bay by the headland.'], nest: ['Mending the nest', 'the sea eagles bring sticks to their nest.'] } },
  gull: { n: 'Silver gull', e: '🕊️', long: 0.42, far: 25, where: 'On the jetty, the beach or the sandbar.',
    facts: ['It stands on one leg to keep the other one warm.', 'It shakes its foot in wet sand. Worms come up!', 'Chips make gulls sick. Don\'t feed them.'], special: ['shout', 'With its beak wide open'],
    weeks: { town: ['In town', 'the gulls are on the jetty.'], beach: ['On the beach', 'the gulls are along the edge of the sea.'], bar: ['On the sandbar', 'the gulls are on the sandbar with the pelicans.'] } },
  crab: { n: 'Mud crab', e: '🦀', long: 0.32, far: 14, where: 'On the mud in the mangroves.',
    facts: ['Its big claw can crack a shell.', 'It walks sideways, and it can swim.', 'If you catch a girl crab, let her go. That is the rule.'], special: ['claws', 'With its claws up'],
    weeks: { feeding: ['Hungry', 'the crabs are out on the mud. Best when the tide is low.'], moulting: ['New shells', 'the crabs are getting new shells. Look for the old ones on the mud.'], moving: ['Moving', 'the crabs go for long walks.'] } },
  hermit: { n: 'Hermit crab', e: '🐚', long: 0.19, far: 9, where: 'In the rockpools, when the tide is low. Keep still!',
    facts: ['It lives in a shell that a snail left behind.', 'When it grows, it must find a bigger shell.', 'Some are brave and some are shy. See who comes out first.'], special: ['swap', 'Changing its shell'],
    weeks: { shell: ['A good shell', 'the hermit crabs are happy in their shells.'], shop: ['Shell shopping', 'the hermit crabs are trying on new shells!'] } },
  goby: { n: 'Rockpool goby', e: '🐟', long: 0.16, far: 8, where: 'In the rockpools. It looks like a little stone.',
    facts: ['Its belly fins hold on to the rock like a sucker.', 'It hides under a ledge. Wait, and it looks out.', 'It can jump from one pool to the next.'], special: ['hop', 'In the middle of a jump'],
    weeks: { home: ['At home', 'the gobies stay in their own pools.'], trip: ['On a trip', 'the gobies jump to another pool today!'] } },
  turtle: { n: 'Green turtle', e: '🐢', long: 1.1, far: 25, where: 'Over the reef, or off the beach. You need a mask.',
    facts: ['It eats sea grass, like a cow.', 'It breathes air, so it must come up.', 'A mother comes back to her own beach to lay eggs.'], special: ['breath', 'Coming up for air'],
    weeks: { grass: ['Off the beach', '{name} is eating sea grass off the town beach.'], next: ['By the south island', '{name} is eating sea grass by the south island.'], deep: ['In deep water', '{name} is out in deep water.'] } },
  ray: { n: 'Stingray', e: '🟤', long: 1.3, far: 14, where: 'On the sand, in shallow water. Shuffle your feet!',
    facts: ['It hides under the sand. Only its eyes stick out.', 'It stings only if you step on it.', 'It is a cousin of the shark.'], special: ['tail', 'With its tail up'],
    weeks: { flat: ['Digging in the north', 'the stingray digs in the sand north of the beach.'], next: ['Digging in the south', 'the stingray digs in the sand south of the beach.'], deep: ['In deep water', 'the stingray is out in deeper water.'] } },
  dolphin: { n: 'Dolphin', e: '🐬', long: 2.6, far: 60, where: 'Beside your boat, out at sea. Drive slowly.',
    facts: ['It is not a fish. It breathes air.', 'It sleeps with half of its brain at a time.', 'It rides on the wave in front of a boat.'], special: ['jump', 'Jumping'],
    weeks: { bay: ['At sea', 'the dolphins are out at sea. Drive slowly, and hold steady.'], coast: ['Far away', 'the dolphins are somewhere else along the coast.'], river: ['In the river', 'the dolphins come into the river when the tide is high.'] } },
  whale: { n: 'Humpback whale', e: '🐋', long: 13.8, far: 330, where: 'From the headland, on some of the first 30 days.',
    facts: ['It is as long as a bus, and as heavy as six elephants.', 'It sings. Other whales hear it from far away.', 'It swims a long way to have its baby in warm water.'], special: ['wave', 'Waving'], badge: ['whale', 'You waved back'],
    weeks: { pass: ['Passing by', 'a whale swims past the headland today.'], none: ['Out at sea', 'no whale close by today.'], south: ['Far away', 'the whales are far away in the south.'], ice: ['At the ice', 'the whales are eating, down by the ice.'] } },
  whitetip: { n: 'Whitetip shark', e: '🦈', long: 1.45, far: 30, where: 'On the reef, under a flat stone. You need a mask.',
    facts: ['It sleeps all day, on its belly.', 'It can breathe lying still. Most sharks can\'t.', 'It is shy, and it leaves you alone.'], special: ['sleep', 'Asleep'],
    weeks: { this: ['Its own stone', 'the shark sleeps under its flat stone on the reef.'], next: ['The next reef', 'the shark sleeps under a stone on the next reef.'] } },
  blacktip: { n: 'Blacktip shark', e: '🦈', long: 0.95, far: 30, where: 'Along the beach, when the tide comes in.',
    facts: ['It swims where the water is knee deep.', 'Its fin has a black end. That is its name!', 'It is afraid of you, and it swims away.'],
    weeks: { town: ['Town beach', 'the little shark swims along the town beach.'], long: ['The long beach', 'the little shark swims along the long beach.'] } },
  jelly: { n: 'Box jellyfish', e: '🪼', long: 0.9, far: 12, where: 'In the sea when it is hot, after day 60. Wear a suit!',
    facts: ['It has 24 eyes.', 'It can swim faster than you can walk in water.', 'Vinegar stops the sting from getting worse.'], special: ['rest', 'Resting at night'],
    weeks: { few: ['A few', 'only a few jellyfish in the sea.'], many: ['Lots of them', 'lots of jellyfish! Wear your suit.'] } }
};
/* zoom: how near the camera makes things; big: how much of the picture's height it must fill; best: and how much is perfect; xp: for the first
   photo, and for the special one (new numbers); size: of the picture in the book, in pixels; q: how good a jpeg */
const CAM = { zoom: [2, 4, 7], big: 0.09, best: 0.6, seen: 0.022, xp: 15, more: 10, size: [208, 138], q: 0.6, from: 2 };
const MAGS = {
  lend: ['MAGS: Do you like animals? I LOVE animals! So I want you to have this camera!', 'MAGS: Take a photo of every animal you can find! But stay FAR AWAY from the crocs!', 'MAGS: Your photos go in a book, in your journal! It\'s empty now, so go and fill it up!'],
  show: ['MAGS: You took a photo! Show me! Show me! Oh, that\'s LOVELY!', 'MAGS: What a great photo! I\'m going to look at it all day!', 'MAGS: Did you take that photo by yourself? The animal is nearly in the middle!', 'MAGS: Oh no, that photo is all blurry! No, wait! My glasses are dirty!'],
  all: 'MAGS: You found ALL the animals! The book is FULL! I need to sit down on an anchor!'
};
export { BOOK, CAM, MAGS };
