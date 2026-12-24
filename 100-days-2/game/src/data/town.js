// The town at the river mouth: one street, down to the jetty. Where each place is and who is in it.
// Standing rule: no three.js, no page. Metres, as in src/data/coast.js.

/* kept clear of trees (src/world/nodes.js), and the shell-grit street down the middle (src/world/terrain.js) */
const TOWN = { x0: -243, x1: -203, z0: 214, z1: 268, street: { x0: -226, x1: -218, z0: 214, z1: 268 }, start: 241 };   // start: where a new game begins, looking down the street
/* face: 1 looks east, -1 looks west. w along the street, d deep, h to the eaves. who: src/models/people.js.
   out: they stand in front, this far along; the others are behind the counter. hours: [opens, shuts], and sun: 1, open on Sundays; or sunTo, when it shuts on a Sunday.
   door: which side wall the staff door is in, seen from inside looking out (1: left), or 0: in the front */
const PLACES = {
  coop: { n: 'CO-OP', sub: 'fish bought · fuel · ice · no refunds', x: -233.5, z: 227, w: 9, d: 6, h: 3.1, face: 1, wall: 0x9dbdb8, roof: 0xa8a49a, trim: 0xf0ead8, gap: 3.4, door: -1, who: 'Jo', name: 'Skipper Jo', does: 'Sell your fish to Jo', hours: [6, 18], sunTo: 10 },
  bait: { n: 'BAIT & TACKLE', sub: 'ask Mick. he knows fish', x: -211.4, z: 226, w: 6.4, d: 5, h: 2.8, face: -1, wall: 0xd8b56a, roof: 0x7f8f8a, trim: 0x5a4632, gap: 2.8, door: -1, who: 'Mick', name: 'Old Mick', does: 'See what Old Mick has', hours: [6, 18] },
  shed: { n: 'BOAT SHED', sub: 'boats fixed. no bikes, please', x: -211, z: 242, w: 10, d: 7, h: 3.7, face: -1, wall: 0x8c9a9c, roof: 0x8a4a38, trim: 0x6a5840, gap: 7.2, open: 1, who: 'Nev', name: 'Nev', out: 2.3, does: 'Talk to Nev about boats', hours: [6, 18] },
  ranger: { n: 'RANGER STATION', sub: 'marine park', x: -233.5, z: 243, w: 7.5, d: 5.4, h: 2.9, face: 1, wall: 0xb9a987, roof: 0x4f6b4a, trim: 0xf0ead8, gap: 0, door: 0, who: 'Ray', name: 'Ray', out: -1.5, does: 'Talk to Ray', hours: [6, 20], sun: 1 },
  museum: { n: 'MUSEUM', sub: 'please do not lick anything', x: -233.5, z: 256.5, w: 6.4, d: 5.4, h: 2.8, face: 1, wall: 0xc98f80, roof: 0xa8a49a, trim: 0xf0ead8, gap: 2.2, door: 1, who: 'Mags', name: 'Mags', does: 'Talk to Mags', hours: [9, 16], sun: 1 }
};
/* what they say when there is nothing to buy or sell. The stories' words are in story-words.js */
const CHAT = {
  Jo: ['The shop is shut now, so I\'m having a rest.', 'We\'re shut. Come back in the morning, and bring me some fish!', 'No more work for me today. I\'m going home to eat a whole cake.'],
  Mick: ['The tide goes up, and the tide goes down. I\'ve watched it for sixty years. I still like it.', 'My back hurts, so I think it will rain. I think that every day.', 'Sit down, if you like. But no talking. I\'m listening to the water.'],
  Nev: ['Measure two times, then cut one time. That\'s the secret. Now, where\'s my pencil?', 'I\'m having a cup of tea. I had a biscuit, too. Then Scout walked past.', 'Does this look straight to you? No? Then tip your head a bit.'],
  Ray: ['G\'day, kiddo! Always measure your fish. If it\'s too small, put it back.', 'Is your fish too small? Put it back. Too big? Put it back. Just right? Dinner!', 'I made soup! It\'s green. I don\'t know why it\'s green.', 'Sometimes I check your esky, to see if your fish are the right size. I check everybody. I even check me.', 'If you catch a barra over 120 centimetres, let her go. The biggest ones are the mums.', 'Pies are bad for pelicans. I\'ve told the Mayor that. He bit my hat.'],
  Mags: ['Welcome to the museum! We have a BIG new room, next door! It has THREE anchors! Please don\'t lean on the third one!', 'Everything in here is very old! Except me! And that sandwich! No, wait, that\'s old, too!', 'We\'re nearly open! We\'ve been nearly open for eleven years!', 'Watch out for the pelican when you leave! He doesn\'t bite people! He only bites lunch!']
};
/* the pelican on the jetty post */
const PELICAN = ['The pelican looks at you. Then he looks at your esky. He wants a fish.', 'The pelican sits very still. He is pretending to be a statue.', 'The pelican yawns. His mouth is so big that you could keep a football in it.', 'The pelican closes one eye. Did he just wink at you?'];
/* the same bird, when he is busy with something: src/world/mayor.js */
const MAYOR_SAYS = { sleep: 'Shh! The Mayor is asleep. Being the Mayor is hard work.', sulk: 'The Mayor is in a bad mood. He turns his back on you.', boat: 'The Mayor is waiting for a fishing boat. He is going to steal a fish.', coop: 'The Mayor is looking at Jo\'s fish. He wants to eat all of them.', bait: 'The Mayor is looking at the bait shop. He would like some free prawns.', jetty: 'The Mayor is walking up and down the jetty. He thinks it is his.', water: 'The Mayor is fishing. He doesn\'t need a rod. He just uses his face.', rain: 'The Mayor hates the rain. He looks at you as if it is your fault.' };

export { TOWN, PLACES, CHAT, PELICAN, MAYOR_SAYS };
