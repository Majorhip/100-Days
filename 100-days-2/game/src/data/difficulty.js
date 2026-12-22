// Difficulty levels. A game keeps the level it was started with (G.diff, saved only when it isn't Normal).
//   hunger   how fast food and water drop
//   hurt     damage from animals (none yet)
// Step 4 of PLAN.md adds the rest (section 12). Standing rule: no three.js, no page.
const DIFFICULTY = {
  easy: { n: 'Easy', d: 'Slower hunger, softer knocks.', hunger: 0.8, hurt: 0.7 },
  normal: { n: 'Normal', d: 'The game as it is meant to be.', hunger: 1, hurt: 1 },
  hard: { n: 'Hard', d: 'Faster hunger, harder knocks.', hunger: 1.2, hurt: 1.3 }
};
/** a game's level: G.diff, or Normal (older saves, and Normal games, have none) */
const levelOf = g => DIFFICULTY[g && g.diff] ? g.diff : 'normal';
const diffOf = g => DIFFICULTY[levelOf(g)];

export { DIFFICULTY, levelOf, diffOf };
