// What people say from day 90 to the end: the cyclone, the flood, day 100, and a little after it.
// The rules for words are at the top of story-words.js, and the same test checks them.
// {storm}: the cyclone; {town}: the town's new name (src/data/names.js).
// Standing rule: no three.js, no page.

const END = {
  /* ---------- day 90: a swirl on the map ---------- */
  swirl: { say: ['Ray is looking at the weather map. There is a swirl on it.', 'RAY: That\'s Cyclone {storm}, kiddo. Out at sea. Might come here. Might not.', 'Ray does not do the weather voice.'],
    ask: [['Are you worried?', ['RAY: I\'m getting ready. It feels better than worrying.']], ['Do the voice.', ['RAY: (weather voice, a small one) ...Windy.']]] },

  /* ---------- day 91: the town meeting ---------- */
  meeting: { say: ['JO: (megaphone) Meeting. Cyclone {storm} gets here tomorrow night.', 'JO: Today and tomorrow we get ready. Sandbags. Water. Shutters.', 'NEV: Boats go up the creek. Tie them in the mangroves.', 'NEV: Last time I did that on my own. This time I\'d like some help.', 'Everybody puts a hand up. The Mayor puts a foot up.'] },
  naming: { say: ['JO: One more thing. The sign. It has said "name to be decided" for eleven years.', 'MAGS: If the wind takes it, nobody will know where we ARE!', 'JO: {name}, you\'re new. You pick.'] },
  named_t: { say: ['JO: {town}. Anybody against?', 'The Mayor yawns.', 'JO: Good. That\'s us, then.'] },
  jobs: { say: ['JO: Do what you can. Whatever is left, we do together.'] },
  kaijobs: { say: ['KAI: Morning, partner. I brought a rope.', 'KAI: I did some of your jobs already. Only the hard ones.', 'By lunch he has told everybody that he did all of them.'] },
  tied: { say: ['You tie your boat to four big mangrove trees. The rope goes low, so it can go up with the water.', 'NEV: Good knots. I\'d leave them alone, and I never leave knots alone.', 'She gives you a lift back to town.'] },

  /* ---------- day 92: the hall ---------- */
  fetched: { say: ['Ray finds you. He is wearing three raincoats.', 'RAY: In you come, kiddo. Everybody is at the hall.'] },
  hall: { say: ['The door shuts. It is loud outside, and warm inside.', 'JO: Ray. Nev. Mags. Kai. The vet. The Mayor...', 'JO: Where\'s Mick?', 'Nobody knows. His boat went up the river at lunch time.'] },
  bend: { say: ['MICK: (radio) Jo. I\'m in the bend, behind the big log. The water goes round it, not over.', 'MICK: (radio) {name} and me worked that out. Weeks ago.', 'JO: Stay there till it drops a bit. Then come home SLOWLY.'] },
  bellask: { say: ['RAY: He\'ll never see the jetty in this. No lights. No moon.', 'YOU: He could HEAR it.', 'Mags stops talking. Then she says it quietly.', 'MAGS: Finch rang the bell.', 'RAY: Raincoat, kiddo. It isn\'t here yet. We\'ve got ten minutes.'] },
  bellseen: { say: ['A small light. Then a boat under it. Then a very wet man.', 'MICK: Who\'s ringing that?', 'RAY: {name} is!', 'MICK: Well, keep going. It\'s lovely.'] },
  jotalks: { say: ['JO: (radio) Mick, this is Jo. Can you see the red post? Good. Keep it on your left.', 'JO: (radio) Now count to sixty. Slowly. That\'s it. Now turn right.', 'Her voice is very calm. Only you can see her hands.'] },
  mickin_book: { say: ['The door bangs open. It is Mick. There is water coming out of his hat.', 'JO: What was so important?', 'MICK: I went back for the notebook.', 'He has it inside his shirt. It is dry.', 'JO: Sit down. Drink this. Don\'t ever do that again.'] },
  mickin_tess: { say: ['The door bangs open. It is Mick. There is water coming out of his hat.', 'JO: What was so important?', 'He opens his shirt. It is Tess\'s pages. They are dry.', 'MICK: She\'ll want these.', 'JO: Sit down, you silly old man. Drink this.'] },
  settle: { say: ['RAY: That\'s everybody. Now we wait. Your bed is the blue one, by the wall.'] },

  /* ---------- day 93: the wind ---------- */
  blow: { say: ['Cyclone {storm} is here. The whole hall hums.', 'RAY: Nobody goes out. It goes past, and we stay in. That\'s the whole plan.'] },
  nodoor: ['Nobody goes out tonight.'],
  h_ray: { say: ['RAY: Sixty people, one pot. I made my stew.', 'Everybody eats it. Then everybody has seconds.', 'JO: That\'s how bad the storm is.'] },
  h_jo: { say: ['JO: This hall has stood up to four of these. I counted.', 'JO: I\'ve got the radio. I\'ve got tea. Go and beat Kai at cards.'] },
  h_nev: { say: ['NEV: I built this roof. 212 nails.', 'NEV: Listen. That\'s wind. That\'s rain. And that\'s NOT a nail.', 'You both listen for a while. It is nice.'] },
  h_mags: { say: ['MAGS: I brought the whole museum! It fits in one box! Is that sad or is that good?', 'MAGS: I\'m sitting on the biscuit! Nobody is getting the biscuit!'] },
  h_mick: { say: ['MICK: You know where the fish are, in this?', 'MICK: On the bottom. Behind something. Waiting.', 'MICK: Smart animals, fish.'] },
  h_kai: { say: ['KAI: Cards! I\'ll go easy on you.', 'Kai wins with five aces.'], ask: [['How many aces are there?', ['KAI: ...Four. I cheated. I\'m telling you straight away, so it doesn\'t count.']], ['Wow. FIVE aces.', ['KAI: I know! ...All right, I cheated. It felt bad for the whole time.']]] },
  h_vet: { say: ['VET: Scout is fine. He is under the table with eleven socks.'] },
  mayorhat: ['The Mayor is asleep on the captain\'s hat. Nobody dares to move him.'],
  window: ['The trees are bending right over. Something goes past. It was a chair.'],
  windowkai: ['Something flies past outside. It is Kai\'s lucky hat. It looks happy.'],

  /* ---------- day 94: the river is over the road ---------- */
  after: { say: ['It is quiet. Somebody opens the door. The street is a river.', 'RAY: It\'s gone past, kiddo. Hop in. Let\'s go and see who needs a hand.'] },
  ridejo: { say: ['JO: (standing on a crate) We\'re open. Bring your own boat.'] },
  ridemags: { say: ['MAGS: The museum is DRY! The water stopped at the step! It said NO THANK YOU and it stopped!'] },
  ridenev: { say: ['NEV: Shed\'s fine. It\'s had worse. So have I.'] },
  ridepiano: { say: ['Your boat is in the street. She is full of tins, blankets, and one piano.', 'NEV: She\'s carried half the town this morning. Didn\'t even creak.', 'RAY: Whose piano is it?', 'NEV: Nobody knows. She just picked it up.'] },
  flags: ['RAY: Duck!'],
  ridetrevor: { say: ['RAY: And that\'s the bowling green. Oh.', 'Trevor is asleep on it. Right in the middle.', 'RAY: Nobody expected THAT.', 'RAY: Good morning, Trevor. We\'ll come back for the green another day.'] },
  ridetrevor2: { say: ['YOU: Check the bowling green. It\'s high, and flat, and warm.', 'Trevor is asleep on it. Right in the middle.', 'RAY: How did you KNOW that?', 'YOU: You taught me.', 'Ray has something in his eye. He says it is a leaf.'] },
  rideend: { say: ['RAY: That\'s everybody. Every single one. All safe.', 'RAY: The creeks will be brown for days. But the river mouth? Every fish in the river is there now.'] },

  /* ---------- day 95: clean-up ---------- */
  clean: { say: ['JO: Right. Things are broken. Nobody is hurt. I like it that way round.', 'JO: Pick something up. Anything. There\'s plenty.'] },
  cleandone: { say: ['JO: That\'s the street. Thank you.', 'JO: The bowling green needs a new sign. "NO SWIMMING. NO CROCS."', 'KAI: I did most of it.', 'JO: You found one hat. It was yours.'] },

  /* ---------- day 98: the first barge ---------- */
  tess: { say: ['Somebody gets off the barge. She has a fishing rod. It is bigger than Mick\'s.', 'TESS: You\'re {name}. He writes about you. He\'s got TERRIBLE writing.', 'Mick comes out of his shop. He has combed his beard.', 'MICK: You\'re late.', 'TESS: Thirty years. The tide was wrong.'] },
  tess2: { say: ['MICK: There\'s a spot off the jetty. I\'ll show you how to hold the rod.', 'TESS: I know how to hold the rod, Dad.', 'They go to look at the water. Neither of them says anything. It is a good sort of nothing.'] },
  tesstalk: ['TESS: He\'s told me how to hold it four times.', 'MICK: Three.', 'TESS: He put his hands in his pockets, though. I saw that.'],

  /* ---------- day 100: the Grand Final ---------- */
  c5open: { say: ['The whole town is on the jetty. There is a ribbon.', 'JO: (megaphone) Welcome to {town}, and the Grand Final. The Mayor will cut the ribbon.', 'The Mayor cuts the ribbon. Then he eats it.', 'JO: (megaphone) Close enough.'] },
  c5in: { say: ['Kai has filled in the board already. It says your name first. Then it says: AND KAI.', 'JO: Everything counts. Any fish, any water. Back here at four.', 'KAI: Good luck. I mean it. That\'s so annoying.'] },
  c5won: { say: ['JO: (megaphone) Second: Kai, with {kai} points.', 'JO: (megaphone) First: {name}, with {points}!', 'Everybody looks at Kai. They wait for the excuse.', 'KAI: I haven\'t got one. You were better.', 'KAI: TODAY.'] },
  c5second: { say: ['JO: (megaphone) Second: {name}, with {points} points.', 'JO: (megaphone) First: Kai, with {kai}!', 'Kai looks at the cup. Then he looks at you.', 'KAI: You can hold it on Tuesdays. And weekends. Actually, let\'s just share it.'] },
  c5tie: { say: ['JO: (megaphone) First: {name} and Kai. It\'s a tie.', 'KAI: We both WON?', 'JO: (megaphone) Nobody has ever tied before. There is one cup. Work it out.', 'KAI: You take the handle. I\'ll take the other handle.'] },
  c5nothing: { say: ['JO: (megaphone) {name} caught nothing. On the last day. That takes skill.', 'JO: (megaphone) First: Kai. Second: the Mayor.', 'KAI: Come on. You can help me carry the cup.'] },

  /* ---------- the evening ---------- */
  party: { say: ['The lanterns are on. Something smells good. That means it isn\'t Ray\'s.', 'JO: Go and say hello to everybody. Then come and sit down.'] },
  e_kai: { say: ['KAI: A hundred days. Do you know how many excuses I\'ve got left?', 'KAI: None. I used them all up on you.', 'KAI: Same time tomorrow? I\'ll bring the good lure.'] },
  e_nev: { say: ['NEV: I\'m drawing a new boat. On a napkin.', 'NEV: What do you think? I\'ve asked three people now. I don\'t know what\'s got into me.'], ask: [['I love it.', ['NEV: Hm. It\'s only a napkin. ...Do you really?']], ['Is that the front?', ['NEV: That\'s the back. No. You\'re right. That\'s the front.']]] },
  e_mags: { say: ['MAGS: There\'s a QUEUE! Outside the MUSEUM! They\'re not even lost!', 'MAGS: We\'re not nearly open any more. We\'re open.'] },
  e_mick: { say: ['MICK: Good season.', 'He thinks about it for a long time.', 'MICK: Best one.'] },
  boots: { say: ['Tess and Mick are sharing one rod, badly. It bends!', 'It is an old boot. A right one.', 'RAY: My BOOTS! I wondered where they went!', 'JO: One down, one still in the river. Leave it there. The fish like it.'] },
  boots0: { say: ['Mick\'s rod bends. Everybody runs over to look.', 'It is an old boot. A right one.', 'RAY: My BOOTS! I wondered where they went!'] },
  thatwasme: { say: ['RAY: You know, a boat came and got me once, years ago. I\'d run out of fuel. In a storm.', 'RAY: Never found out who it was. They cut off a big fish to come and get me, too.', 'You look at Jo. Jo looks at the sky.', 'RAY: ...That was ME?', 'JO: Who wants a sausage?'] },
  e_jo: { say: ['Jo\'s price board has no prices on it. It just says THANKS.', 'JO: Don\'t read anything into it. I ran out of chalk.'] },
  last: { say: ['Ray sits down next to you. Scout sits down on both of you.', 'RAY: A hundred days, kiddo. You know what I like about this place?', 'RAY: It wasn\'t finished when you came. It isn\'t finished now.'], ask: [['Can I stay?', ['RAY: Stay? You LIVE here. Your bed\'s got a dog in it and everything.']], ['What\'s for dinner?', ['RAY: Stew.', 'JO: Sausages. I took the pot away.']]] },
  lastradio: { say: ['RAY: (radio) A hundred days, kiddo! We\'re all on the jetty. We saved you a sausage. Scout ate it.', 'RAY: (radio) You know what I like about this place? It wasn\'t finished when you came. It isn\'t finished now.'] },

  /* ---------- afterwards ---------- */
  hatchask: { say: ['RAY: Kiddo! The nest! It\'s wobbling!'] },
  hatch: { say: ['The sand moves. A very small nose comes out. Then another one. Then a hundred.', 'RAY: Don\'t help them. They have to do it on their own.', 'RAY: ...Go on, little one. Go ON.'] },
  hatchend: { say: ['They all go down to the sea. Every one of them goes the right way.', 'RAY: In thirty years, some of them will come back here. To this beach.', 'RAY: I hope somebody saves them a spot.'] },
  sharkhat: ['A small shark lives in an old brown hat. It is Ray\'s hat. She looks very happy with it.']
};

const END_NOTES = {
  gift: ['🎁', 'Ray sent three good lures: a minnow, a popper and a metal slug. "I heard about you and that island."'],
  swirl: ['🌀', 'There is a cyclone out at sea. Ray did not do the voice.'],
  jobs: ['🧰', 'We are getting ready. Sandbags, water, shutters, boats.'],
  town: ['🪧', ''],
  hall: ['🏠', ''],
  flood: ['🛶', 'The river came over the road. We went down the main street by boat. Trevor was asleep on the bowling green.'],
  clean: ['🧹', 'Things were broken. Nobody was hurt. We fixed the street together.'],
  tess: ['🎣', 'Tess came back on the barge. Her rod is bigger than Mick\'s.'],
  c5: ['🏆', 'The Grand Final is on Day 100. Everything counts. Weigh in by the co-op at 4 pm.'],
  r_c5: ['🏆', ''],
  boots: ['🥾', 'The boots were Ray\'s.'],
  season: ['🌅', 'A hundred days. It wasn\'t finished when I came. It isn\'t finished now.'],
  hatch: ['🐢', 'The nest hatched. A hundred tiny turtles, all going the right way.'],
  sharkhat: ['🦈', 'The little shark lives in Ray\'s hat now.']
};

const END_GOALS = {
  meeting: 'Meeting at the hall, behind the museum', ready: 'Get ready for the cyclone. Jobs to do: {left}', tohall: 'Everybody to the hall. Now, please',
  bell: 'Ring the bell! Keep ringing', settle: 'Talk to people. Or go to bed: the blue one', clean: 'Pick up what the wind dropped. {left} to go',
  final: 'The Grand Final! Everybody is at the jetty', party: 'The lanterns are on. Go down the main street', sit: 'Say hello. Then sit with Ray on the bench'
};

/* the last page of the season card: one line from each of them */
const LAST_WORDS = {
  Ray: 'Best kiddo I\'ve got. Only one I\'ve got. Still.', Jo: 'You can stay. That\'s not a kind thing. It\'s a fact.', Mick: 'Knows when to let go.', Nev: 'I\'ve seen worse.',
  Mags: 'YOU ARE GOING ON THE WALL! IN A FRAME! NEXT TO THE BISCUIT!', Kai: 'Second best angler in town. Some days.', Mayor: '(He is asleep.)', Scout: 'Woof. (Ray says it means "yes".)'
};

export { END, END_NOTES, END_GOALS, LAST_WORDS };
