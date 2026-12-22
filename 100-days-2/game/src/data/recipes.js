// Crafting recipes: what each item costs and where it can be made.
// Standing rule: no three.js, no page.

import './items.js';   // load order: runs after this


/* station: none = craft anywhere, 'fire' = at a lit campfire */
const RECIPES = [
  { id: 'axe', cost: { stick: 2, stone: 2, fibre: 1 }, xp: 10 },
  { id: 'pick', cost: { stick: 2, stone: 3, fibre: 1 }, xp: 10 },
  { id: 'torch', cost: { stick: 2, fibre: 2 }, xp: 8 },
  { id: 'rope', cost: { fibre: 3 }, xp: 3 },
  { id: 'bandage', cost: { fibre: 2, herb: 1 }, xp: 4 },
  { id: 'rod', cost: { stick: 3, rope: 1, flint: 1 }, xp: 10 },
  { id: 'canteen', cost: { coconut: 2, rope: 1 }, xp: 10 },
  { id: 'fish', cost: { rawfish: 1 }, station: 'fire', xp: 3 }
];

export { RECIPES };
