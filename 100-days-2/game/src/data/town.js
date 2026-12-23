// The town at the river mouth: one street, down to the jetty. Where each place is and who is in it.
// Standing rule: no three.js, no page. Metres, as in src/data/coast.js.

/* kept clear of trees (src/world/nodes.js), and the shell-grit street down the middle (src/world/terrain.js) */
const TOWN = { x0: -243, x1: -203, z0: 214, z1: 268, street: { x0: -226, x1: -218, z0: 214, z1: 268 }, start: 241 };   // start: where a new game begins, looking down the street
/* face: 1 looks east, -1 looks west. w along the street, d deep, h to the eaves. who: src/models/people.js.
   out: they stand in front, this far along; the others are behind the counter. hours: [opens, shuts], and sun: 1, open on Sundays; or sunTo, when it shuts on a Sunday.
   door: which side wall the staff door is in, seen from inside looking out (1: left), or 0: in the front */
const PLACES = {
  coop: { n: 'CO-OP', sub: 'fish bought · fuel · ice · no refunds', x: -233.5, z: 227, w: 9, d: 6, h: 3.1, face: 1, wall: 0x9dbdb8, roof: 0xa8a49a, trim: 0xf0ead8, gap: 3.4, door: -1, who: 'Jo', name: 'Skipper Jo', does: 'Sell your fish to Jo', hours: [6, 18], sunTo: 10 },
  bait: { n: 'BAIT & TACKLE', sub: 'ask Mick. take your time', x: -211.4, z: 226, w: 6.4, d: 5, h: 2.8, face: -1, wall: 0xd8b56a, roof: 0x7f8f8a, trim: 0x5a4632, gap: 2.8, door: -1, who: 'Mick', name: 'Old Mick', does: 'See what Old Mick has', hours: [6, 18] },
  shed: { n: 'BOAT SHED', sub: 'boats fixed. people not', x: -211, z: 242, w: 10, d: 7, h: 3.7, face: -1, wall: 0x8c9a9c, roof: 0x8a4a38, trim: 0x6a5840, gap: 7.2, open: 1, who: 'Nev', name: 'Nev', out: 2.3, does: 'Talk to Nev about boats', hours: [6, 18] },
  ranger: { n: 'RANGER STATION', sub: 'marine park', x: -233.5, z: 243, w: 7.5, d: 5.4, h: 2.9, face: 1, wall: 0xb9a987, roof: 0x4f6b4a, trim: 0xf0ead8, gap: 0, door: 0, who: 'Ray', name: 'Ray', out: -1.5, does: 'Talk to Ray', hours: [6, 20], sun: 1 },
  museum: { n: 'MUSEUM', sub: 'one room. please touch most of it', x: -233.5, z: 256.5, w: 6.4, d: 5.4, h: 2.8, face: 1, wall: 0xc98f80, roof: 0xa8a49a, trim: 0xf0ead8, gap: 2.2, door: 1, who: 'Mags', name: 'Mags', does: 'Talk to Mags', hours: [9, 16], sun: 1 }
};
/* what they say when there is nothing to buy or sell. The stories' words are in story-words.js */
const CHAT = {
  Jo: ['Sunday. I\'m not here.', 'Shop\'s shut. So is my mouth.', 'Fish don\'t have Sundays. I do.'],
  Mick: ['Tide\'s doing what it does.', 'My back says rain. My back says that every day.', 'Sit if you like. No talking.'],
  Nev: ['Measure twice. Cut once. Then find the pencil.', 'Lunch.', 'Looks straight from here. Move a bit.'],
  Ray: ['G\'day, kiddo. Measure everything. Fish are terrible liars about their size.', 'If it\'s too small, back it goes. If it\'s too big, back it goes. If it\'s just right, dinner.', 'I made soup. Don\'t look in the pot. Actually, don\'t look at the pot.', 'I check eskies now and then. Nothing personal. I check my own.', 'Barra over 120 go back. The biggest ones are the mums.', 'Pies are bad for pelicans. You tell him.'],
  Mags: ['Welcome to the museum! It\'s one room but it\'s a very good room, that\'s an anchor, that\'s another anchor, please don\'t lean on the third anchor!', 'Everything in here came off a beach or out of a shed or was left behind by a man called Trevor!', 'We\'re nearly open! We\'ve been nearly open for eleven years!', 'Mind the pelican on your way out, he bites, no he doesn\'t, yes he does!']
};
/* the pelican on the jetty post */
const PELICAN = ['The pelican looks at you. Then at your esky. Then at you.', 'The pelican has not moved. You feel you should have made an appointment.', 'The pelican yawns. You can see all the way down.', 'The pelican closes one eye. That seems to be a no.'];
/* the same bird, when he is busy with something: src/world/mayor.js */
const MAYOR_SAYS = { sleep: 'The Mayor is asleep. He is still in charge.', sulk: 'The Mayor turns his back on you. You know what you did.', boat: 'The Mayor is waiting for a boat. Not yours. A better one.', coop: 'The Mayor is counting the fish. He wants them all.', bait: 'The Mayor looks at the bait. The bait looks nervous.', jetty: 'The Mayor is checking the jetty. So far it is a jetty.', water: 'The Mayor is fishing. He does not need a rod.', rain: 'The Mayor does not like rain. He looks at you as if you did it.' };

export { TOWN, PLACES, CHAT, PELICAN, MAYOR_SAYS };
