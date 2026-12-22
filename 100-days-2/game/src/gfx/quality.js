// Graphics quality tiers: Low / Medium / High / Ultra.

import '../world/sky.js';   // load order: runs after this

/* =========================================================================
   02b_gfx: the graphics engine — textures, terrain, water, sky, grass,
   flames, particles, wildlife flourishes, post-processing, quality tiers.
   Everything here is visual only; the game rules never read from it.
   ========================================================================= */

/* ---------- quality tiers ---------- */
/* trees: at most this many of a kind are detailed at once (those in view or throwing a shadow).
   treeNear, treeFar: trees nearer than the first are detailed, and past the second they aren't drawn.
 * ground: how far out the ground stays finely drawn (1: see STEPS in terrain.js) */
const GFXQ = {
  1: { n: 'Low', pr: 1, post: false, msaa: 0, shadow: 0, shExt: 60, grass: 0, gR: 0, tufts: true, lights: 3, rays: false, ao: 0, part: 0.45, fireShadow: false, fog: 0.9, treeNear: 24, trees: 10, treeFar: 240, ground: 0.7 },
  2: { n: 'Medium', pr: 1, post: true, msaa: 2, shadow: 2048, shExt: 70, grass: 35000, gR: 31, tufts: false, lights: 4, rays: false, ao: 1, part: 0.7, fireShadow: false, fog: 1.0, treeNear: 30, trees: 14, treeFar: 330, ground: 0.9 },
  3: { n: 'High', pr: 1.5, post: true, msaa: 4, shadow: 4096, shExt: 85, grass: 76000, gR: 44, tufts: false, lights: 6, rays: true, ao: 1, part: 1, fireShadow: false, fog: 1.1, treeNear: 38, trees: 22, treeFar: 430, ground: 1.0 },
  4: { n: 'Ultra', pr: 2, post: true, msaa: 8, shadow: 4096, shExt: 105, grass: 160000, gR: 60, tufts: false, lights: 8, rays: true, ao: 1, part: 1.35, fireShadow: true, fog: 1.25, treeNear: 75, trees: 80, treeFar: 620, ground: 1.5 }
};

export { GFXQ };
