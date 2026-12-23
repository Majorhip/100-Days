// The people's days: where they go, what they do there, and the paths between (../ALIVE-PLAN.md, step 3).
// The rules are in src/game/routines.js; src/world/folk.js moves them.
// Standing rule: no three.js, no page.

/* Somewhere to stand. [x, z, which way they look (degrees from the way the building faces, or for the others 0 is away from the water, 90 east), what is there]. at: a place inside or in front of a building,
   measured from its middle: [along its front, out from its middle] (src/data/town.js says where the building is). in: under its roof */
const STOPS = {
  // the co-op. Jo's counter, the staff door in the wall, and the step in front of it
  coop: { at: 'coop', to: [0, 2.58], in: true }, coopback: { at: 'coop', to: [-3.7, 2.0], in: true }, kaiback: { at: 'coop', to: [-3.0, 0.4], in: true }, coopdoor: { at: 'coop', to: [-5.25, 2.0] }, coopside: { at: 'coop', to: [-5.0, 5.2] }, coopfront: { at: 'coop', to: [1.9, 4.35], look: 0 }, board: { at: 'coop', to: [-2.95, 4.35], look: 180 },
  bait: { at: 'bait', to: [0, 2.08], in: true }, baitback: { at: 'bait', to: [-2.4, 1.6], in: true }, baitdoor: { at: 'bait', to: [-3.95, 1.6] }, baitside: { at: 'bait', to: [-4.0, 3.9] }, baitchair: { at: 'bait', to: [-2.2, 3.3], look: 0 },
  museum: { at: 'museum', to: [0, 2.28], in: true }, museumback: { at: 'museum', to: [2.4, 1.8], in: true }, museumdoor: { at: 'museum', to: [3.95, 1.8] }, museumside: { at: 'museum', to: [4.1, 5.3] }, museumstep: { at: 'museum', to: [1.6, 3.9], look: 0 }, museumback2: { at: 'museum', to: [3.95, -3.9] }, hens: { at: 'museum', to: [2.6, -5.0], look: 200 },
  shed: { at: 'shed', to: [2.3, 4.25] }, shedin: { at: 'shed', to: [3.9, 2.3], in: true }, shedbow: { at: 'shed', to: [0, 4.7], look: 180 }, sheddrum: { at: 'shed', to: [-3.6, 4.5], look: 0 },
  ranger: { at: 'ranger', to: [-1.5, 3.65] }, rangerdoor: { at: 'ranger', to: [0.6, 3.75] }, rangerin: { at: 'ranger', to: [0.6, 1.2], in: true }, flag: { at: 'ranger', to: [4.6, 5.6], look: 180 },
  // the street, from the water up
  s1: { p: [-222, 220.5] }, s2: { p: [-222, 227] }, s3: { p: [-222, 234] }, s4: { p: [-222, 242.5] }, s5: { p: [-222, 250] }, s6: { p: [-222, 257] }, s7: { p: [-222, 264], look: 0 },
  // the jetty, and round about
  j0: { p: [-222, 216.4] }, j1: { p: [-221.5, 209], look: 90 }, j2: { p: [-222.6, 202], look: 270 }, j3: { p: [-221.6, 194.5], look: 180 },
  beach: { p: [-226.5, 214.6], look: 180 }, beach2: { p: [-236, 212.6], look: 180 }, beach3: { p: [-246, 211.6], look: 200 }, slip: { p: [-214.5, 214.8], look: 180 },
  // Mick's place on the edge of the jetty, and Kai's: where he fishes, sits with his feet over the side, and kicks a ball at Ray's wall
  medge: { p: [-223.02, 201.8], look: 270 }, kai: { p: [-218.6, 217.6], look: 149 }, kj1: { p: [-221.0, 206], look: 90 }, kend: { p: [-222, 191.7], look: 180 }, kedge: { p: [-220.98, 197.6], look: 90 }, kball: { p: [-232, 235.6], look: 0 },
  // Pam's bench and pots at the top of the street, Lil's bit of sand, and the way to where the three of them live
  bench: { p: [-225.5, 264.4], look: 90 }, bench2: { p: [-225.5, 265.1], look: 90 }, pots: { p: [-225.2, 267.7], look: 270 }, sand: { p: [-231, 214], look: 180 }, lane: { p: [-230, 285] }, up: { p: [-228, 314] }
};
/* the paths: who can walk straight to whom, without going through anything (tests/browser/folk.test.js walks every one) */
const PATHS = ['coop coopback', 'coopback coopdoor', 'coopback kaiback', 'coopdoor coopside', 'coopside board', 'coopside s3', 'board s2', 'board s3', 'board coopfront', 'coopfront s2',
  'bait baitback', 'baitback baitdoor', 'baitdoor baitside', 'baitside baitchair', 'baitside s1', 'baitside s2', 'baitchair s2', 'museum museumback', 'museumback museumdoor', 'museumdoor museumside', 'museumdoor museumback2', 'museumback2 hens', 'museumside museumstep', 'museumside s5', 'museumstep s6', 'museumstep s5',
  'shed s4', 'shed shedin', 'shed shedbow', 'shedbow s4', 'shedbow s3', 'sheddrum shedbow', 'sheddrum s5', 'ranger s4', 'ranger rangerdoor', 'rangerdoor rangerin', 'rangerdoor s4', 'flag s3', 'flag s4', 'flag ranger',
  's1 s2', 's2 s3', 's3 s4', 's4 s5', 's5 s6', 's6 s7', 's1 j0', 'j0 j1', 'j1 j2', 'j2 j3', 's1 beach', 'beach beach2', 'beach2 beach3', 's1 slip', 'j2 medge', 's7 bench', 's7 bench2', 's7 pots', 's7 lane', 'lane up', 'beach sand', 'sand beach2', 's1 kai', 'j1 kj1', 'j3 kend', 'j3 kedge', 's3 kball'];

/* DAYS: for each of them, from this hour: [hour, where, what they do]. A list of places means one after the other, with a rest at each; { any: lists }: one of
   them, another day another one. It is only when the shops are open: before that they are at home, behind the shop. rain: where they are when it rains; a storm
   sends them in. sunday: what Jo, Mick and Nev do on a Sunday, when their shops are shut (the co-op after 10). till: they stay out so late, though they are shut */
const DAYS = {
  coop: { home: 'coopback', rain: 'coop', day: [[6, 'board', 'chalk'], [6.6, 'coop', 'serve'], [8.4, 'j1', 'carry'], [9.6, 'coop', 'serve'], [12.4, 'coopfront', 'tea'], [13.2, 'coop', 'serve'], [15.4, 'j2', 'look'], [16.4, 'coop', 'serve']],
    sunday: [[6, 'coop', 'serve'], [10, 'coopfront', 'tea'], [11, ['j1', 'j3'], 'look'], [13, 'coopfront', 'look'], [14.5, ['beach', 'beach2'], 'look'], [16.5, 'coopfront', 'tea']] },
  bait: { home: 'baitback', rain: 'bait', till: 19, day: [[6.7, 'bait', 'serve'], [7.6, ['s1', 'j3'], 'look'], [9.2, 'bait', 'serve'], [12, 'baitchair', 'doze'], [13.6, 'bait', 'serve'], [16.6, 'medge', 'edge']],
    sunday: [[8.5, 'baitchair', 'sit'], [10, 'j2', 'look'], [12.5, 'baitchair', 'doze'], [16, 'medge', 'edge']] },
  shed: { home: 'shedin', rain: 'shedin', day: [[6.1, 'shed', 'serve'], [7.2, 'shedbow', 'job'], [9.4, 'shed', 'serve'], [10.6, 'slip', 'look'], [11.4, 'shed', 'serve'], [12.3, 'sheddrum', 'sit'], [13.1, 'shedbow', 'job'], [15, 'shed', 'serve']],
    sunday: [[8, 'sheddrum', 'sit'], [10.5, ['s2', 'slip'], 'look'], [13, 'sheddrum', 'sit'], [15, ['s5', 's7'], 'look']] },
  ranger: { home: 'rangerin', rain: 'ranger', day: [[6, 'flag', 'flag'], [6.7, 'ranger', 'serve'], [8, { any: [['s2', 'j1', 'j3', 'j1'], ['s5', 's7', 's5', 's2']] }, 'look'], [10, 'ranger', 'serve'], [11.2, { any: [['beach', 'beach2', 'beach3'], ['slip', 'j1', 'j2'], ['beach2', 'beach3']] }, 'look'], [13, 'ranger', 'serve'], [15, { any: [['s7', 's5', 's2'], ['s2', 'j2', 'j3']] }, 'look'], [16.6, 'ranger', 'serve'], [18.6, 'flag', 'flag'], [19.2, 'ranger', 'tea']] },
  museum: { home: 'museumback', rain: 'museum', day: [[6.6, 'museumstep', 'sweep'], [7.1, 'hens', 'feed'], [7.6, ['s7', 's5'], 'look'], [8.6, 'museum', 'serve'], [12.6, 'museumstep', 'read'], [13.2, 'museum', 'serve'], [16, { any: [['s3', 'beach', 'beach2', 'beach3'], ['s3', 'beach2']] }, 'look'], [17.5, 'museumstep', 'read']] },
  // Kai is Jo's grandson. He isn't in a shop: he is out from 8 to 17.7, from day 14
  kai: { home: 'kaiback', rain: 'kai', day: [[8, 'kai', 'rod'], [9.8, { any: [['kj1', 'kend'], ['kend'], ['kj1']] }, 'rod'], [12, 'kaiback', 'home'], [12.6, 'kball', 'ball'], [13.6, 'kaiback', 'home'], [14.1, { any: [['kend', 'kj1'], ['kj1', 'kai'], ['kai']] }, 'rod'], [16.4, 'kedge', 'edge']] },
  // the three from up the road. In the rain they stay at home. thursday: the barge is in
  bo: { home: 'up', day: [[7, 'slip', 'look'], [8, 'coopside', 'look'], [8.8, 'j3', 'haul'], [11, ['s2', 's4'], 'look'], [12.4, 'bench2', 'sit'], [13.8, 'coopside', 'look'], [14.4, 'j2', 'haul'], [16, 's4', 'look']],
    thursday: [[7, 'j3', 'look'], [8.4, 'coopside', 'unload'], [10.4, 'j3', 'look'], [11.2, 'coopside', 'unload'], [13.2, 'bench2', 'sit'], [14.6, ['s4', 's2'], 'look']] },
  pam: { home: 'up', day: [[7.6, 'pots', 'water'], [8.6, 'bench', 'sit'], [10, ['s6', 's3'], 'look'], [11.4, 'bench', 'sit'], [13, 'pots', 'water'], [14, ['s2', 'beach'], 'look'], [15.6, 'bench', 'sit']] },
  lil: { home: 'up', day: [[8.6, 'sand', 'craze'], [10.6, ['j1', 'j2'], 'mayor'], [12.2, 's6', 'craze'], [13.6, ['beach2', 'beach'], 'look'], [14.8, 'sand', 'craze']] }
};
/* those without a shop. day: they come to town from this day on; hours: out and about; house: whose house they live in (none: up the road); say: what they tell you */
const FREE = {
  kai: { who: 'Kai', day: 14, hours: [8, 17.7], house: 'coop' },
  bo: { who: 'Bo', day: 3, hours: [7, 17.3], say: ['BO: I carry boxes up the jetty, and I carry boxes down the jetty. I love boxes!', 'BO: The barge comes on Thursday, with lots of boxes. So on Thursdays I eat two breakfasts.', 'BO: This box is heavy! Want to know my secret? I put it down a lot.'] },
  pam: { who: 'Pam', day: 5, hours: [7.6, 17], say: ['PAM: My plants were tiny when you came to town. Look how big they are now!', 'PAM: I talk to my plants every day. They\'re good listeners. Mick just goes to sleep.', 'PAM: Sit down on the bench, if you like. It has the best view in town.'] },
  lil: { who: 'Lil', day: 8, hours: [8.6, 17], say: ['LIL: Shh! I\'m a spy. I\'m following the Mayor. He keeps looking at me!', 'LIL: I can skip forty-one times! Then I fall over.', 'LIL: I\'m having a crab race! This crab is winning. That one is asleep.'] }
};
/* Lil has a craze a week, one after the other */
const CRAZE = ['Draw', 'Skip', 'Race'];
/* Pam's pots. grown: on this day they are as big as they get; pots: [how high in the end, the colour of the flowers] */
const POTS = { grown: 95, pots: [[0.95, 0xe2603c], [0.60, 0xf2c23c], [1.15, 0xc8508c]] };
/* what each kind of work looks like. still: the movement; now: something else now and then, after so many seconds (every); seat: they sit, on a 'chair' or on an 'edge'; walk: how they walk there */
const WORK = {
  chalk: { still: 'Chalk' }, sweep: { still: 'Sweep' }, tea: { still: 'Drink' }, read: { still: 'Read' }, sit: { still: 'Sit', seat: 'chair' }, doze: { still: 'Doze', seat: 'chair' }, edge: { still: 'Edge', seat: 'edge' },
  job: { still: 'Hammer', now: ['Scratch', 'Hips'], every: [7, 13] }, rod: { still: 'Rod', now: ['Cast'], every: [13, 28], walk: 'RodWalk' }, carry: { walk: 'CarryWalk' }, haul: { walk: 'CarryWalk' }, unload: { walk: 'CarryWalk' }, water: { still: 'Water' }, feed: { still: 'Water' }, craze: { still: 'Draw' }, ball: { still: 'Idle', now: ['Kick'], every: [3.2, 5] }, flag: {}
};
/* the little things each of them does when there is nothing else to do; and how they say hello */
const HABITS = { coop: ['Hips', 'Shift', 'Hips'], bait: ['Rub', 'Write', 'Shift', 'Rub'], shed: ['Scratch', 'Shift', 'Hips'], ranger: ['Write', 'Shift', 'Hips'], museum: ['Read', 'Shift', 'Scratch'], kai: ['Scratch', 'Shift', 'Hips'], bo: ['Hips', 'Shift', 'Scratch'], pam: ['Shift', 'Hips'], lil: ['Scratch', 'Shift', 'Wave'] }, HELLO = { ranger: 'TipHat', bait: 'Nod' };
/* Nev's work: a little boat, from bare ribs to paint. days: from and to, for one boat; paint: the colours they get */
const JOB = { days: [3, 6], paint: [0xd8553c, 0x3f86a8, 0xe8b13c, 0x5a9a68, 0xf0ead8] };
/* near: so close, in metres, they stop for you; wait: and for so many seconds; greet: they say hello to each other; hello: and to you */
const FOLK = { near: 3.2, wait: 9, greet: 4.2, hello: 11 };
/* helping them, once a day each. xp: for it (new); jo, nev: what they say then, another day another one; row: how far Kai casts, from and to, of the furthest anybody can */
const HELP = {
  xp: 10, jo: ['JO: Thank you! And you didn\'t drop it. Bo dropped three this morning.', 'JO: Good job. And nothing fell out! Yes, I checked.', 'JO: Oh! I wanted it at the other end. Never mind, it\'s fine there. Thanks for helping!', 'JO: Thank you! You\'re a good worker. I\'d give you a hug, but my hands are full of fish.'],
  nev: ['NEV: Thanks. You can let go now. ...You can let go NOW.', 'NEV: That\'s nice and straight. You\'re very good at holding things.', 'NEV: Thanks. That job needs four hands, and I only have two.', 'NEV: Perfect! Have you seen my pencil? ...Oh. It\'s behind my ear.'],
  mick: { down: 'MICK: The tide is going out. Low tide is at {at}.', up: 'MICK: The tide is coming in. High tide is at {at}.', no: 'Mick doesn\'t say anything else. It is nice just to sit here.' },
  row: [0.62, 0.98], bet: ['KAI: I bet I can throw my line further than you!', 'KAI: One throw each. The longest throw wins!'], won: ['KAI: What? You won? The wind helped you!', 'KAI: OK, you won. That was a REALLY long throw. How did you do that?', 'KAI: You won? That doesn\'t count! My nose was itchy!'], lost: ['KAI: I won! Did you see that? Did EVERYBODY see that?', 'KAI: Mine went further! I\'m the champion of the whole jetty!', 'KAI: I won! It\'s because of my lucky hat.']
};
export { STOPS, PATHS, DAYS, FREE, CRAZE, POTS, WORK, HABITS, HELLO, JOB, HELP, FOLK };
