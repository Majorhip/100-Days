// What people say from day 90 to the end: the cyclone, the flood, day 100, and a little after it.
// The rules for words are at the top of story-words.js, and the same test checks them.
// In the hall (h_) and on the last evening (e_) people say one of their lines again if you come back: each has to make sense alone.
// {storm}: the cyclone; {town}: the town's new name (src/data/names.js).
// Standing rule: no three.js, no page.

const END = {
  /* ---------- day 90: a swirl on the map ---------- */
  swirl: { say: ['Ray is looking at his weather map. There is a big storm on it, out at sea.', 'RAY: That\'s a cyclone, kiddo. It\'s a giant storm, with very strong wind. It\'s called {storm}.', 'RAY: It might come here, and it might not. We\'ll get ready, just in case.'],
    ask: [['Are you worried?', ['RAY: A little bit. But I feel better when I\'m getting ready.']], ['Do the weather voice!', ['RAY: (weather voice, but very quiet) Good morning, coast. It might be... a bit windy.']]] },

  /* ---------- day 91: the town meeting ---------- */
  meeting: { say: ['JO: (megaphone) Listen, everybody! Cyclone {storm} gets here tomorrow night.', 'JO: Today and tomorrow, we get ready. We need sandbags, water and shutters.', 'NEV: Boats go up the creek. Tie them to the mangrove trees, so they don\'t blow away.', 'NEV: I can\'t do it all by myself. Who will help?', 'Everybody puts a hand up. The Mayor puts a foot up.'] },
  naming: { say: ['JO: One more thing. This town has no name! The sign says "name to be decided".', 'MAGS: It has said that for ELEVEN YEARS! We never decided!', 'JO: {name}, you\'re the newest person here. You choose the name.'] },
  named_t: { say: ['JO: {town}! Does everybody like it?', 'The Mayor yawns.', 'JO: That\'s a yes. Our town is called {town}!'] },
  jobs: { say: ['JO: Now, let\'s get ready for the storm. Do as many jobs as you can. We\'ll all help with the rest.'] },
  kaijobs: { say: ['KAI: Morning, partner! I came to help you get ready for the storm.', 'KAI: I did some of your jobs already. I did the hard ones.', 'By lunch time, Kai is telling everybody that he did ALL the jobs.'] },
  tied: { say: ['You tie your boat to four big mangrove trees. Now it can\'t blow away.', 'NEV: Those are good knots! I was going to fix them, but I don\'t need to.', 'Nev gives you a lift back to town.'] },

  /* ---------- day 92: the hall ---------- */
  fetched: { say: ['Ray runs up to you. He is wearing three raincoats.', 'RAY: The storm is nearly here! Come with me, kiddo. Everybody is in the hall.'] },
  hall: { say: ['The door shuts. It is noisy outside, but it is warm in here.', 'JO: Is everybody here? Ray, Nev, Mags, Kai, the vet, the Mayor... Wait. Where\'s Mick?', 'NEV: He took his boat up the river at lunch time. He hasn\'t come back!'] },
  bend: { say: ['MICK: (radio) Jo? It\'s Mick. I\'m safe. I\'m behind the big log, where the water is calm.', 'MICK: (radio) {name} and I found this spot when we were fishing for Big Jean!', 'JO: Good! Stay there until the wind drops a bit. Then come home SLOWLY.'] },
  bellask: { say: ['RAY: It\'s too dark out there. Mick can\'t see the jetty. How will he find us?', 'YOU: He can\'t SEE us. But he could HEAR us!', 'MAGS: The BELL! Finch rang the bell, and everybody found the beach in the dark!', 'RAY: Get your raincoat, kiddo! We have ten minutes before the big wind gets here.'] },
  bellseen: { say: ['You see a small light. Then you see a boat. Then you see a very wet man.', 'MICK: Who is ringing that bell?', 'RAY: {name} is!', 'MICK: Then thank you, {name}! I followed the sound all the way home.'] },
  jotalks: { say: ['JO: (radio) Mick, it\'s Jo. Can you see the red post? Good. Keep it on your left.', 'JO: (radio) Now count to sixty, slowly. Good. Now turn right. You\'re nearly home.', 'Jo sounds very calm. But you can see that her hands are shaking.'] },
  mickin_book: { say: ['The door bangs open. It\'s Mick! Water is pouring out of his hat.', 'JO: Mick! Why did you go out in a STORM?', 'MICK: I went back for my fishing notebook.', 'He pulls it out from under his shirt. It is perfectly dry. Mick is not.', 'JO: Sit down, and drink this tea. And don\'t EVER do that again!'] },
  mickin_tess: { say: ['The door bangs open. It\'s Mick! Water is pouring out of his hat.', 'JO: Mick! Why did you go out in a STORM?', 'MICK: I went back for the notebook pages that Tess wrote. I couldn\'t lose them.', 'He pulls them out from under his shirt. They are perfectly dry. Mick is not.', 'JO: You silly old man. Sit down, and drink this tea.'] },
  settle: { say: ['RAY: Now everybody is here, and everybody is safe.', 'RAY: You can talk to people. When you\'re tired, go to bed. Your bed is the blue one, by the wall.'] },

  /* ---------- day 93: the wind ---------- */
  blow: { say: ['Cyclone {storm} is here! The wind is so loud that the whole hall is humming.', 'RAY: It\'s too dangerous to go outside. We\'ll stay in here, safe and warm, until it goes past.'] },
  nodoor: ['It is too dangerous outside. Stay in the hall tonight.'],
  h_ray: { say: ['RAY: There are sixty people here, and they\'re all hungry. So I made a giant pot of stew!', 'Everybody is eating Ray\'s stew. Some people even want more. They must be VERY hungry.'] },
  h_jo: { say: ['JO: Don\'t worry. This hall has been through four cyclones, and it\'s still standing.', 'JO: I\'ve got a radio, and I\'ve got tea. We\'ll be fine. Go and play cards with Kai.'] },
  h_nev: { say: ['NEV: I built this roof myself. It has 212 nails in it. It isn\'t going anywhere.', 'NEV: Hear that banging noise? That\'s only the rain. My roof is fine.'] },
  h_mags: { say: ['MAGS: I brought the whole museum with me! It all fits in one box!', 'MAGS: I\'m sitting on the hundred-year-old biscuit! Now Scout can\'t eat it!'] },
  h_mick: { say: ['MICK: In a cyclone, the fish hide on the bottom, behind the rocks. They wait until it\'s over.', 'MICK: We\'re hiding in a hall, and the fish are hiding behind a rock. We\'re all the same, really.'] },
  h_kai: { say: ['KAI: Let\'s play cards! I\'ll go easy on you.', 'Kai wins the card game. He has five aces.'], ask: [['There are only FOUR aces!', ['KAI: OK, I cheated. But I told you the truth really fast! That\'s better, right?']], ['Wow! FIVE aces!', ['KAI: I know! I\'m so good! ...OK, I cheated. Sorry.']]] },
  h_vet: { say: ['VET: Scout is fine. He\'s asleep under the table, on a pile of eleven socks.'] },
  mayorhat: ['The Mayor is asleep on somebody\'s hat. Nobody dares to move him.'],
  window: ['The wind is bending the trees right over. A chair flies past the window!'],
  windowkai: ['Look, something is flying past outside! It\'s Kai\'s lucky hat! It looks like it\'s having fun.'],

  /* ---------- day 94: the river is over the road ---------- */
  after: { say: ['It\'s quiet. The cyclone has gone! You open the door. The street is a river!', 'RAY: Hop in my boat, kiddo. Let\'s go and see if everybody is OK.'] },
  ridejo: { say: ['JO: (standing on a crate) The shop is open! But you\'ll need a boat to get in.'] },
  ridemags: { say: ['MAGS: The museum is DRY! The water stopped right at the front step! Good water! Clever water!'] },
  ridenev: { say: ['NEV: My shed is fine. My socks are wet. But my shed is fine.'] },
  ridepiano: { say: ['Look, it\'s your boat! She is full of food, blankets, and one piano.', 'NEV: She has been helping people all morning. What a good, strong boat!', 'RAY: Whose piano is that?', 'NEV: Nobody knows. It just floated up and got on.'] },
  flags: ['RAY: Duck! Low flags!'],
  ridetrevor: { say: ['RAY: Look, there\'s the bowling green. Oh!', 'Trevor the croc is asleep on it, right in the middle.', 'RAY: Good morning, Trevor! You stay there. We\'ll go... somewhere else.'] },
  ridetrevor2: { say: ['YOU: Look at the bowling green, Ray. It\'s high and warm. A croc would love it.', 'Trevor the croc is asleep on it, right in the middle!', 'RAY: You were right! How did you KNOW that?', 'YOU: You taught me.', 'Ray wipes his eyes. He says he got a leaf in them.'] },
  rideend: { say: ['RAY: That\'s everybody, kiddo. They\'re all safe!', 'RAY: The creeks will be brown and muddy for days. But the river mouth will be FULL of fish!'] },

  /* ---------- day 95: clean-up ---------- */
  clean: { say: ['JO: Some things are broken. But nobody is hurt, and that\'s what matters.', 'JO: Can you help us clean up the street? Just pick up anything the wind dropped.'] },
  cleandone: { say: ['JO: The street is clean again. Thank you, everybody!', 'JO: And I\'ve made a new sign for the bowling green. It says: NO CROCS.', 'KAI: I did most of the cleaning.', 'JO: Kai, you picked up one hat. It was YOUR hat.'] },

  /* ---------- day 98: the first barge ---------- */
  tess: { say: ['A woman gets off the barge. She has a fishing rod, and it is bigger than Mick\'s.', 'TESS: Hi! You must be {name}. I\'m Tess, Mick\'s daughter. Dad told me all about you!', 'Mick runs out of his shop. He has even combed his beard.', 'MICK: Tess! You came! You\'re late!', 'TESS: Only thirty years late, Dad.'] },
  tess2: { say: ['MICK: Come and fish with me! I\'ll show you how to hold the rod.', 'TESS: I KNOW how to hold the rod, Dad!', 'They walk down the jetty together. They are both smiling.'] },
  tesstalk: ['TESS: Dad has shown me how to hold my rod four times today.', 'MICK: Three times!', 'TESS: But he never grabbed it! He kept his hands in his pockets. I\'m so proud of him.'],

  /* ---------- day 100: the Grand Final ---------- */
  c5open: { say: ['The whole town is at the jetty. There is a ribbon across it.', 'JO: (megaphone) Welcome to {town}, and to the Grand Final! The Mayor will cut the ribbon.', 'The Mayor bites the ribbon in half. Then he eats it.', 'JO: (megaphone) Close enough! The Grand Final is open!'] },
  c5in: { say: ['Kai has already put you both on the list. He wrote YOUR name first!', 'JO: Every fish counts today. Fish anywhere you like, and be back here by 4 o\'clock.', 'KAI: Good luck! I really mean it. I\'m not even joking.'] },
  c5won: { say: ['JO: (megaphone) Second place: Kai, with {kai} points!', 'JO: (megaphone) First place: {name}, with {points} points!', 'Everybody looks at Kai. They are waiting for his excuse.', 'KAI: No excuses. You were better than me.', 'KAI: Today, I mean. Just today.'] },
  c5second: { say: ['JO: (megaphone) Second place: {name}, with {points} points!', 'JO: (megaphone) First place: Kai, with {kai} points!', 'Kai looks at the cup. Then he looks at you.', 'KAI: Let\'s share it. I\'ll have it on weekdays, and you can have it on weekends.'] },
  c5tie: { say: ['JO: (megaphone) First place: {name} AND Kai! It\'s a tie!', 'KAI: We BOTH won?', 'JO: (megaphone) There\'s only one cup, so you\'ll have to share it.', 'KAI: It has two handles! One each!'] },
  c5nothing: { say: ['JO: (megaphone) {name} didn\'t catch a fish today. Never mind!', 'JO: (megaphone) Second place: the Mayor. First place: Kai!', 'KAI: Come on, you can help me carry the cup. We\'re a team!'] },

  /* ---------- the evening ---------- */
  party: { say: ['The lanterns are on, and dinner smells great. So Ray can\'t be cooking!', 'JO: Go and say hello to everybody. Then come and sit on the bench with Ray.'] },
  e_kai: { say: ['KAI: I had a hundred excuses for losing when you came here. You made me use ALL of them!', 'KAI: Fishing is more fun with a friend. I\'m glad you came here.', 'KAI: Let\'s go fishing again tomorrow! You can use my best lure.'] },
  e_nev: { say: ['NEV: I\'m drawing a new boat. Look! It\'s on this napkin.', 'NEV: I\'m asking everybody what they think of my new boat. I never used to ask anybody!'], ask: [['I love it!', ['NEV: Really? ...Thank you. I love it, too.']], ['Is that the front?', ['NEV: No, that\'s the back. Wait. You\'re right. That IS the front!']]] },
  e_mags: { say: ['MAGS: There was a QUEUE outside the museum today! Real people! And they weren\'t even lost!', 'MAGS: We were nearly open for eleven years! And now we\'re OPEN!'] },
  e_mick: { say: ['MICK: This was a good summer.', 'MICK: No, wait. It was the BEST one. That\'s better.'] },
  boots: { say: ['Tess and Mick are sharing one rod. It bends! They\'ve caught something!', 'It\'s... an old boot.', 'RAY: My BOOT! I lost that years ago!', 'JO: The other one is still in the river. Leave it there. A fish lives in it.'] },
  boots0: { say: ['Mick\'s rod bends! Everybody runs over to see what he caught.', 'It\'s... an old boot.', 'RAY: My BOOT! I lost that years ago!'] },
  thatwasme: { say: ['RAY: Years ago, my boat ran out of fuel in a storm. Somebody came and saved me.', 'RAY: They had to let a giant fish go to do it! And I never found out who it was.', 'You look at Jo. Jo looks at the sky.', 'RAY: Wait. JO? That was YOU?', 'JO: Who wants a sausage?'] },
  e_jo: { say: ['There are no prices on Jo\'s board tonight. It just says THANKS.', 'JO: I wrote THANKS on my board because I ran out of chalk. That\'s the only reason. (It isn\'t.)'] },
  last: { say: ['Ray sits down next to you. Scout sits down on top of both of you.', 'RAY: You\'ve been here for a hundred days, kiddo! I\'m so proud of you.', 'RAY: And do you know the best thing? There are still plenty of fish out there.'], ask: [['Can I stay?', ['RAY: Of course you can! You live here! Scout has already stolen half your bed.']], ['What\'s for dinner?', ['RAY: Stew!', 'JO: Sausages. I hid the stew.']]] },
  lastradio: { say: ['RAY: (radio) A hundred days, kiddo! We\'re all at the jetty. We saved you a sausage. Then Scout ate it.', 'RAY: (radio) I\'m so proud of you. And there are still plenty of fish out there!'] },

  /* ---------- afterwards ---------- */
  hatchask: { say: ['RAY: Kiddo, come quickly! The baby turtles are coming out of their eggs!'] },
  hatch: { say: ['The sand moves. A tiny nose pops out. Then another one. Then a hundred!', 'RAY: Don\'t pick them up. They have to walk to the sea by themselves.', 'RAY: Go on, little ones! You can do it!'] },
  hatchend: { say: ['All the baby turtles made it to the sea. Every single one!', 'RAY: In thirty years, some of them will come back to this beach. Then they\'ll lay their own eggs!', 'RAY: I\'ll be very old by then. You\'ll have to count them for me.'] },
  sharkhat: ['It\'s Susan, the little shark you saved! She lives in Ray\'s old hat now. She looks very happy.']
};

const END_NOTES = {
  gift: ['🎁', 'Ray sent me three good lures: a minnow, a popper and a metal slug. He knows I like fishing.'],
  swirl: ['🌀', 'There is a cyclone out at sea. That is a giant storm. It might come here.'],
  jobs: ['🧰', 'We are getting ready for the cyclone. Sandbags, water, shutters, boats.'],
  town: ['🪧', ''],
  hall: ['🏠', ''],
  flood: ['🛶', 'The street was full of water! We went down it by boat. Trevor the croc was asleep on the bowling green.'],
  clean: ['🧹', 'We cleaned up the street together. Nobody was hurt.'],
  tess: ['🎣', 'Tess came home on the barge! Her fishing rod is bigger than Mick\'s.'],
  c5: ['🏆', 'The Grand Final is on Day 100. Every fish counts. Weigh in by the co-op at 4 pm.'],
  r_c5: ['🏆', ''],
  boots: ['🥾', 'Mick caught an old boot. It was Ray\'s!'],
  season: ['🌅', 'I did a hundred days! And there are still plenty of fish out there.'],
  hatch: ['🐢', 'The baby turtles came out! A hundred of them walked down to the sea.'],
  sharkhat: ['🦈', 'Susan the little shark lives in Ray\'s old hat now.']
};

const END_GOALS = {
  meeting: 'Meeting at the hall, behind the museum', ready: 'Get ready for the cyclone. Jobs to do: {left}', tohall: 'The storm is coming! Go to the hall NOW',
  bell: 'Ring the bell! Keep ringing', settle: 'Talk to people, or go to bed: the blue one', clean: 'Pick up what the wind dropped. {left} to go',
  final: 'The Grand Final! Everybody is at the jetty', party: 'The lanterns are on. Go down the main street', sit: 'Say hello to people. Then sit with Ray'
};

/* the last page of the season card: one line from each of them */
const LAST_WORDS = {
  Ray: 'The best kiddo in the whole world. I checked.', Jo: 'You can stay as long as you like. I mean it.', Mick: 'Knows when to pull, and when to let go.', Nev: 'A very good helper. I don\'t say that to many people.',
  Mags: 'YOU ARE GOING ON THE MUSEUM WALL! IN A FRAME! NEXT TO THE BISCUIT!', Kai: 'Second best fisher in town. Some days, first best.', Mayor: '(He is asleep.)', Scout: 'Woof! (That means "best friend".)'
};

export { END, END_NOTES, END_GOALS, LAST_WORDS };
