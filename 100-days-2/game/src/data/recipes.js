// Crafting recipes: what each item costs and where it can be made.
// Standing rule: no three.js, no page.

import './items.js';   // load order: runs after this


/* station: none = craft anywhere, 'fire' = at a lit campfire; n: how many you get.
   lure, rig or bait: it goes in the tackle box, not the pack (src/data/lures.js); bait: how many prawns' worth */
const RECIPES = [
  { id: 'axe', cost: { stick: 2, stone: 2, fibre: 1 }, xp: 10 },
  { id: 'pick', cost: { stick: 2, stone: 3, fibre: 1 }, xp: 10 },
  { id: 'torch', cost: { stick: 2, fibre: 2 }, xp: 8 },
  { id: 'rope', cost: { fibre: 3 }, xp: 3 },
  { id: 'bandage', cost: { fibre: 2, herb: 1 }, xp: 4 },
  { id: 'rod', cost: { stick: 3, rope: 1, flint: 1 }, xp: 10 },
  { id: 'canteen', cost: { coconut: 2, rope: 1 }, xp: 10 },
  { id: 'hook', cost: { wire: 1 }, n: 2, xp: 2 },
  { id: 'popper', lure: 1, cost: { wood: 1, feather: 2, hook: 1 }, xp: 8 },
  { id: 'minnow', lure: 1, cost: { wood: 1, shell: 2, hook: 1 }, xp: 8 },
  { id: 'spinner', lure: 1, cost: { shell: 1, feather: 1, hook: 1 }, xp: 6 },
  { id: 'slug', lure: 1, cost: { spoon: 1, hook: 1 }, xp: 6 },
  { id: 'diver', lure: 1, cost: { wood: 1, spoon: 1, hook: 1 }, xp: 8 },
  { id: 'pot', cost: { wire: 3, net: 2, rope: 2 }, xp: 10 },
  { id: 'castnet', cost: { net: 5, rope: 3, stone: 4 }, xp: 14 },
  { id: 'strips', bait: 3, cost: { frame: 1 }, xp: 2 },
  { id: 'bottom', rig: 1, cost: { stone: 1, hook: 1 }, xp: 8 },
  { id: 'snag', rig: 1, cost: { wire: 1, hook: 1 }, xp: 8 },
  { id: 'berley', cost: { frame: 2, shell: 1 }, xp: 3 },
  { id: 'fish', cost: { rawfish: 1 }, station: 'fire', xp: 3 },
  { id: 'friedegg', cost: { egg: 1 }, station: 'fire', xp: 3 },
  { id: 'limefish', cost: { rawfish: 2, lime: 1 }, station: 'fire', xp: 6 },
  { id: 'chillicrab', cost: { crab: 1, lime: 1 }, station: 'fire', xp: 10 },
  { id: 'curry', cost: { rawfish: 2, coconut: 1 }, station: 'fire', xp: 6 }
];

export { RECIPES };
