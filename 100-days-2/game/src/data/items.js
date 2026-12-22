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
  // food
  berries: { n: 'Berries', e: ['🫐', '🍇'], d: 'A small snack. Safe to eat raw.', food: { food: 6, water: 3 } },
  rawfish: { n: 'Raw Fish', e: ['🐟'], d: 'Cleaned, and ready to cook on a fire.', food: { food: 8, hp: -5 }, cook: 'fish' },
  fish: { n: 'Cooked Fish', e: ['🍤'], d: 'Flaky and tasty.', food: { food: 32, water: 4 } },
  coconut: { n: 'Coconut', e: ['🥥'], d: 'Full of coconut water.', food: { food: 10, water: 26 } },
  pie: { n: 'Hot Pie', e: ['🥧'], d: 'From the co-op. Fills you up. Mind the middle.', food: { food: 42 } },
  juice: { n: 'Mango Juice', e: ['🥭'], d: 'From the co-op. Gone in four gulps.', food: { water: 45, food: 4 } },
  herb: { n: 'Healing Herb', e: ['🌺'], d: 'Chew it for a little health, or make a bandage.', food: { hp: 8 } },
  bandage: { n: 'Bandage', e: ['🩹', '➕'], d: 'Restores a big chunk of health.', food: { hp: 40 } },
  // tools
  axe: { n: 'Stone Axe', e: ['🪓', '🔨'], d: 'Chops trees.', tool: { slot: 'axe', cls: 'axe', dmg: 12, reach: 2.9, power: 1, tier: 1 } },
  pick: { n: 'Stone Pickaxe', e: ['⛏️'], d: 'Breaks boulders.', tool: { slot: 'pick', cls: 'pick', dmg: 10, reach: 2.9, power: 1, tier: 1 } },
  torch: { n: 'Torch', e: ['🔥'], d: 'Lights the dark while you hold it.', tool: { slot: 'torch', cls: 'torch', dmg: 6, reach: 2.6, tier: 1 } },
  rod: { n: 'Fishing Rod', e: ['🎣'], d: 'Face the water. Hold the left mouse button, then let go to throw. Press Q to change the lure or the line.', tool: { slot: 'rod', cls: 'rod', dmg: 3, reach: 2.6, tier: 1 } },
  canteen: { n: 'Coconut Canteen', e: ['🧴', '🍶'], d: 'Carries 5 drinks. Fill it at any water. Press G to drink.' }
};
const HOTBAR = ['hands', 'axe', 'pick', 'torch', 'rod'];
const HANDS = { n: 'Hands', e: ['✋'], tool: { slot: 'hands', cls: 'hands', dmg: 4, reach: 2.5, power: 0, tier: 0 } };

export { ITEMS, HOTBAR, HANDS };
