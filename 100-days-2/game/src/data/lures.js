// The tackle box: what to tie on, and what line to use. Standing rule: no three.js, no page.
// You start with prawns and soft plastics; Old Mick sells the rest (src/data/shop.js). G.box is what you have.
//
//   way    the rhythm it likes (src/game/lure.js): 'tap': one tap every gap[0] to gap[1] seconds; 'pair': two quick
//          taps, then that gap; 'wind': hold for hold[0] to hold[1] seconds, then a pause of gap[0] to gap[1];
//          'fast': hold and never stop; 'wait': bait, just leave it there
//   wind   metres a second when you hold; top: it works on the surface; c: its colours
const LURES = {
  bait: { n: 'Prawn on a hook', e: '🦐', way: 'wait', how: 'Throw it out and wait for the float to go right under.', for: 'A bit of everything. Whiting love it.', c: [0xe2334c, 0xffffff] },
  mullet: { n: 'Live mullet', e: '🐟', way: 'wait', live: 1, how: 'Throw it out. When the float goes right under, click!', for: 'Everything big. Catch them with a cast net.', c: [0x4f86b8, 0xf2f4f2] },
  popper: { n: 'Popper', e: '🔴', way: 'tap', gap: [0.55, 1.6], wind: 1.4, top: 1, how: 'Tap... tap... tap. Each one goes BLOOP on the surface.', for: 'Big fish that feed at the top of the water.', c: [0xd8342a, 0xf6f0e0] },
  minnow: { n: 'Minnow', e: '🐟', way: 'pair', gap: [0.7, 2.2], wind: 1.4, how: 'Twitch-twitch, then wait. They grab it when it stops.', for: 'Fish that hide in the snags.', c: [0x2f8f86, 0xe9e2b0] },
  plastic: { n: 'Soft plastic prawn', e: '🦞', way: 'tap', gap: [1.2, 3.0], wind: 1.2, how: 'One tap to hop it up, then let it sink back to the bottom.', for: 'Fish that lie on the bottom.', c: [0xc9824a, 0xf0b27a] },
  slug: { n: 'Metal slug', e: '🔩', way: 'fast', wind: 3.4, how: 'Hold and wind flat out. Never slow down!', for: 'Fast silver fish in open water.', c: [0xc9d2da, 0x8fa3b5] },
  diver: { n: 'Deep diver', e: '🐠', way: 'wind', hold: [0.9, 3.2], gap: [0.3, 1.4], wind: 1.7, deep: 1, how: 'Wind it down deep, stop, then wind again.', for: 'Fish that live in deep holes.', c: [0x8a4fb0, 0xf0c24a] },
  skirt: { n: 'Skirted lure', e: '🎏', way: 'tow', wind: 3, how: 'Too big to throw. Tow it behind the boat: press <b>Z</b>.', for: 'The fast giants of the outer reef.', c: [0xd83a8a, 0x3ad0c8] },
  spinner: { n: 'Little spinner', e: '✨', way: 'wind', hold: [0.5, 2.4], gap: [0.25, 1.3], wind: 1.5, how: 'Wind a little, let it flutter down, wind a little more.', for: 'Small, clever fish in clear water.', c: [0xe8c23a, 0xd8d8d8] }
};
/* how to tie on bait. You start with the float; make the others once and you know how. for: how much more often each
   fish takes it, others: everybody else; grip: how much longer you have when a fish heads for the snags */
const RIGS = {
  float: { n: 'Float', e: '🔴', d: 'The bait hangs in the water. Good for most things.', for: {}, others: 1 },
  bottom: { n: 'Bottom rig', e: '🪨', d: 'A stone takes it down to the sand. Whiting, flathead and eels look there.', for: { whiting: 1.5, flathead: 1.8, eel: 1.5, grunter: 1.6, threadfin: 1.2 }, others: 0.6 },
  snag: { n: 'Snag rig', e: '🌿', d: 'Wire above the hook, for the roots. Jacks and barra live there.', for: { jack: 1.8, barra: 1.6, sooty: 1.4, coraltrout: 1.4, cod: 1.6, golden: 1.4 }, others: 0.6, grip: 1.3 }
};
/* kg: what it can hold; thick: how easily a fish sees it, 0 to 1; cast: how far it throws, against medium */
const LINES = {
  light: { n: 'Light line', kg: 4, thick: 0, cast: 1.15, d: 'Throws furthest, and shy fish can\'t see it. Big fish snap it.' },
  medium: { n: 'Medium line', kg: 10, thick: 0.4, cast: 1, d: 'Good for most things.' },
  heavy: { n: 'Heavy line', kg: 24, thick: 1, cast: 0.85, d: 'For big fish and bad snags. Shy fish see it and swim away.' },
  game: { n: 'Game line', kg: 60, thick: 1.15, cast: 0.6, d: 'For marlin. It is so thick that other fish see it, and you can\'t throw it far.' }
};

/** bait of any kind: you leave it there and wait for a bite */
const isBait = id => (LURES[id || 'bait'] || LURES.bait).way === 'wait';

export { LURES, LINES, RIGS, isBait };
