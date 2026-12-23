// Every item: resources, food and tools. Plus the hotbar slots and bare hands.
// Standing rule: no three.js, no page.

import '../gfx/update.js';   // load order: runs after this


/* =========================================================================
   03_data: items, recipes, buildings — content only
   ========================================================================= */
const ITEMS = {
  // resources
  wood: { n: 'Wood', e: ['🪵', '🌳'], d: 'Logs from chopped trees. For building and fuel.' },
  stick: { n: 'Stick', e: ['🥢'], d: 'Found on the ground and in chopped trees.' },
  stone: { n: 'Stone', e: ['🪨', '🌑'], d: 'Loose stones, or mine boulders with a pickaxe.' },
  flint: { n: 'Flint', e: ['🔺'], d: 'Sharp stone, for a fishing hook.' },
  fibre: { n: 'Fibre', e: ['🌾'], d: 'Tough plant fibre from reeds.' },
  rope: { n: 'Rope', e: ['🪢', '➰'], d: 'Twisted fibre. Holds everything together.' },
  hook: { n: 'Hooks', e: ['🪝'], d: 'For lures and rigs. Bend them from wire, or buy them from Old Mick.' },
  wire: { n: 'Wire', e: ['➿'], d: 'Washed up with the junk. Bends into hooks.' },
  net: { n: 'Old Net', e: ['🕸️'], d: 'Cut from a lost net. Makes fly screens.' },
  shell: { n: 'Shell', e: ['🐚'], d: 'Shiny on the inside. Fish like shiny things. Good for lures.' },
  feather: { n: 'Feather', e: ['🪶'], d: 'A bird dropped it. Good for lures.' },
  spoon: { n: 'Old Spoon', e: ['🥄'], d: 'Bent. It wobbles like a hurt fish.' },
  drum: { n: 'Old Drum', e: ['🛢️'], d: 'Washed up empty. It will hold a lot of rain.' },
  frame: { n: 'Fish Frame', e: ['🦴'], d: 'Head and bones. Good bait. Never leave it by the water: crocs can smell it.' },
  berley: { n: 'Berley', e: ['🪣'], d: 'Chopped-up fish. Click it in your boat, out at sea, and the fish come to you.' },
  pot: { n: 'Crab Pot', e: ['🧺'], d: 'Click it in your boat, or at the edge of deep water in the mangroves. Needs a fish frame for bait.' },
  castnet: { n: 'Cast Net', e: ['🥅'], d: 'Click it beside the water. Catches prawns, and mullet for live bait.' },
  swag: { n: 'Swag', e: ['🛌'], d: 'A bed you can roll up. Press B to put it down.' },
  lime: { n: 'Lime', e: ['🍋'], d: 'From the co-op. Very sour. Good on fish.', food: { food: 2, water: 4 } },
  // food
  berries: { n: 'Berries', e: ['🫐', '🍇'], d: 'A small snack. Safe to eat raw.', food: { food: 6, water: 3 } },
  egg: { n: 'Egg', e: ['🥚'], d: 'From Mags\' hens. Fry it on a fire.', food: { food: 5 }, cook: 'friedegg' },
  friedegg: { n: 'Fried Egg', e: ['🍳'], d: 'Hot, with crunchy edges.', food: { food: 18 } },
  rawfish: { n: 'Raw Fish', e: ['🐟'], d: 'Cleaned, and ready to cook on a fire.', food: { food: 8, hp: -5 }, cook: 'fish' },
  fish: { n: 'Cooked Fish', e: ['🍤'], d: 'Flaky and tasty.', food: { food: 32, water: 4 } },
  limefish: { n: 'Lime Fish', e: ['🍽️'], d: 'Hot, sour and salty. Steady hands for 4 hours.', food: { food: 60, water: 6, perk: 'steady', hours: 4 } },
  curry: { n: 'Coconut Curry', e: ['🍛'], d: 'Rich and creamy. You get thirsty more slowly for 6 hours.', food: { food: 60, water: 20, perk: 'cool', hours: 6 } },
  crab: { n: 'Mud Crab Meat', e: ['🦀'], d: 'Sweet and white. Cook it on a fire.', food: { food: 6, hp: -5 }, cook: 'chillicrab' },
  chillicrab: { n: 'Chilli Mud Crab', e: ['🦞'], d: 'The best thing you have ever eaten. Messy. Steady hands for 6 hours.', food: { food: 80, water: 6, perk: 'steady', hours: 6 } },
  smokedfish: { n: 'Smoked Fish', e: ['🥘'], d: 'Ready to eat, no fire needed.', food: { food: 32 } },
  coconut: { n: 'Coconut', e: ['🥥'], d: 'Full of coconut water.', food: { food: 10, water: 26 } },
  pie: { n: 'Hot Pie', e: ['🥧'], d: 'From the co-op. Fills you up. Careful: the middle is very hot!', food: { food: 42 } },
  juice: { n: 'Mango Juice', e: ['🥭'], d: 'From the co-op. Gone in four gulps.', food: { water: 45, food: 4 } },
  herb: { n: 'Healing Herb', e: ['🌺'], d: 'Chew it for a little health, or make a bandage.', food: { hp: 8 } },
  bandage: { n: 'Bandage', e: ['🩹', '➕'], d: 'Restores a big chunk of health.', food: { hp: 40 } },
  // tools
  axe: { n: 'Stone Axe', e: ['🪓', '🔨'], d: 'Chops trees.', tool: { slot: 'axe', cls: 'axe', dmg: 12, reach: 2.9, power: 1, tier: 1 } },
  pick: { n: 'Stone Pickaxe', e: ['⛏️'], d: 'Breaks boulders.', tool: { slot: 'pick', cls: 'pick', dmg: 10, reach: 2.9, power: 1, tier: 1 } },
  torch: { n: 'Torch', e: ['🔥'], d: 'Lights the dark while you hold it.', tool: { slot: 'torch', cls: 'torch', dmg: 6, reach: 2.6, tier: 1 } },
  mask: { n: 'Mask and Snorkel', e: ['🤿'], d: 'Swim out to some coral and press C to dive.' },
  suit: { n: 'Stinger Suit', e: ['🩱'], d: 'Jellyfish can\'t sting you through it. You are wearing it now. It is very blue.' },
  vinegar: { n: 'Vinegar', e: ['🍶'], d: 'Pour lots of it on a jellyfish sting, at once.' },
  speargun: { n: 'Speargun', e: ['🔱'], d: 'It is in your hand when you dive. Look at a fish and click.', tool: { slot: 'spear', cls: 'spear', dmg: 0, reach: 0, tier: 1 } },
  tlure: { n: 'Googly-eyed Lure', e: ['🪝'], d: 'An old wooden lure, painted by hand. There is a T on it. Show it to Old Mick.' },
  mickrod: { n: 'Mick\'s Rod', e: ['🎣'], d: 'Old Mick\'s best rod. It throws 15% further than Ray\'s old one.', tool: { slot: 'rod', cls: 'rod', dmg: 3, reach: 2.6, tier: 2, far: 1.15 } },
  // Old Mick's rods. far: how far it throws, against Ray's old one; pull: how hard a fish can pull on it; grip: how much longer it takes to
  // reach the snags; max: a fish over this many kg breaks it; min: under this many, it is too stiff, and the green part gets narrow; fine: up
  // to this many kg the green part is wider; tint: its colour. Ray's rod and Mick's own have no such trouble (src/game/fight.js, rodFor)
  lightrod: { n: 'Light Rod', e: ['🎣'], d: 'For small fish. Throws 25% further. A big fish will snap it!', tool: { slot: 'rod', cls: 'rod', dmg: 3, reach: 2.6, tier: 1.2, far: 1.25, fine: 2.5, max: 5, tint: 0x3fb8c4 } },
  reefrod: { n: 'Reef Rod', e: ['🎣'], d: 'For big fish. Tiny ones are harder on it, and a giant will snap it!', tool: { slot: 'rod', cls: 'rod', dmg: 3, reach: 2.6, tier: 1.4, pull: 0.85, grip: 1.25, min: 0.8, max: 35, tint: 0xd8452e } },
  gamerod: { n: 'Game Rod', e: ['🎣'], d: 'For giants. It never snaps. Small fish are much harder on it, and it throws less far.', tool: { slot: 'rod', cls: 'rod', dmg: 3, reach: 2.6, tier: 1.6, far: 0.8, pull: 0.7, grip: 1.25, min: 5, tint: 0x2c3f7a } },
  rod: { n: 'Fishing Rod', e: ['🎣'], d: 'Face the water. Hold the left mouse button, then let go to throw. Press Q to change the lure or the line.', tool: { slot: 'rod', cls: 'rod', dmg: 3, reach: 2.6, tier: 1 } },
  canteen: { n: 'Coconut Canteen', e: ['🧴', '🍶'], d: 'Carries 5 drinks. Fill it at any water. Press G to drink.' }
};
const HOTBAR = ['hands', 'axe', 'pick', 'torch', 'rod'];
const HANDS = { n: 'Hands', e: ['✋'], tool: { slot: 'hands', cls: 'hands', dmg: 4, reach: 2.5, power: 0, tier: 0 } };

export { ITEMS, HOTBAR, HANDS };
