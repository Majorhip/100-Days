// What people say in the middle of the stories: the old boat, the Wreck, the Ranger, the comps, the flood and Jo's marlin.
// The rules for words are at the top of story-words.js, which puts these in with its own. All of this is spoilers.
// Standing rule: no three.js, no page.

const MID = {
  /* ---------- the Old Boat (day 24 on) ---------- */
  patch: {
    say: ['NEV: Hold this plank. Now nail it. Not like that. Like THAT.', 'You patch a hole in an old dinghy. It takes a while.', 'NEV: Who did this patch?'],
    ask: [['Me.', ['NEV: It\'s ugly. It\'ll hold.']], ['It was like that already.', ['NEV: It\'s ugly. It\'ll hold. Like the last fellow\'s excuses.']]]
  },
  drawing: { say: ['There is a drawing on Nev\'s wall. It is that boat. The one in the mangroves.', 'NEV: That\'s a different boat.', 'It is not a different boat.', 'NEV: If a person WAS going to fix it, they\'d go at low tide. With wood, rope and two old drums.'] },
  job_plugs: ['You plug the little round holes with sticks. They fit very well. Too well.'],
  job_planks: ['You nail new planks over the rotten ones. The crab watches. The crab has notes.'],
  job_mud: ['You dig out the mud. There is more mud under the mud.'],
  job_bail: ['You pump the water out. A fish goes past. It looks annoyed.'],
  job_drums: ['You tie the drums along her sides. She looks like she is wearing arm floats.'],
  alldone: { say: ['That is everything. Now she needs a VERY big tide.', 'NEV: (radio) I can see you from my shed. I\'m not looking. But I can see you.'] },
  lift: { say: ['The water comes up round her. She creaks. You push.', 'She rises as high as your hand.', 'Then she burps, and sits down again.'] },
  ropes: {
    say: ['Nev is standing behind you. She looks at the boat for a long time. Then she picks up the radio.', 'NEV: I need some rope.', 'JO: (radio) How much?', 'NEV: ...About twelve people\'s worth.'],
    ask: [['They\'ll come, Nev.', ['NEV: We\'ll see.']], ['Is that hard to say?', ['NEV: Thirty years hard.']]]
  },
  heave: { say: ['Nobody says anything. They all just come.', 'RAY: On three! One! Two! Why is the Mayor standing on the rope?', 'She lifts. She floats. Everybody is covered in mud.', 'NEV: ...Thank you.', 'It is the first time anyone has heard her say it.'] },
  slipnow: { say: ['NEV: She\'s on my slipway now. She needs planks, then paint, then a roof.', 'NEV: Do one or do ten. She\'s waited thirty years. She can wait for lunch.'] },
  secret: {
    say: ['You look at the round holes again, from the inside.', 'The wood is pushed OUT. Somebody drilled these from in here.'],
    ask: [['Nev, who sank this boat?', ['NEV: Took you long enough.', 'NEV: I did.']], ['Did the crab do it?', ['NEV: The crab was a witness.', 'NEV: It was me.']]],
    end: ['NEV: A cyclone was coming. Mud keeps a boat better than any shed. Best idea I ever had.', 'NEV: Then I\'d have had to ask for help to get her out. So I didn\'t. For thirty years.']
  },
  stage1: ['NEV: Who did these planks? Hm. Plain. Plain is good.'],
  stage2: ['NEV: You stayed inside the lines. Hm.'],
  stage3: ['Nev walks all the way round her. Twice. Very quietly, she says: nice.'],
  launch: { say: ['NEV: She\'s ready. Take my old 60. It\'s been in the shed since 1996. So have the spiders.', 'NEV: She needs a name. Not mine. Yours.'] },
  carved: { say: ['Nev carves it on the back without a word. {boat}. Every letter is beautiful.', 'NEV: You don\'t own a thing because you made it. She belongs to whoever looks after her.', 'The crab walks back on board. It has picked a new spot.'] },
  plainback: ['NEV: You already have a plain one like this. I\'ll buy it back.'],
  trial: { say: ['NEV: (radio) You\'re past the big waves. How is she?'], ask: [['She\'s perfect!', ['NEV: (radio) She\'s not perfect. She\'s good. Good is harder.']], ['Something\'s pinching me.', ['NEV: (radio) That\'ll be the crab. Tell it I said hello.']]], end: ['NEV: (radio) I never got to see her out there. What colour is the water?', 'You tell her. She doesn\'t say anything for a while.', 'NEV: (radio) Right. Mind the paint.'] },

  /* ---------- the Wreck (day 25 on) ---------- */
  northmark: { say: ['There is a mark cut in the rock. An arrow, very old. It points to the north.', '"Take one headland. Add a pinch of NORTH." Oh!'] },
  spoontin: { say: ['A rusty tin, right down in the rockpool. Inside there is a spoon.', 'It is a very good spoon. It is also bent nearly in half.'] },
  spoon: { say: ['MAGS: That\'s, oh, that\'s Finch\'s SPOON! "Stir with my good spoon!" That one! THAT spoon!', 'MAGS: Do you know what bent it?'], ask: [['A fight with a shark?', ['MAGS: The PUDDING!']], ['The pudding?', ['MAGS: The PUDDING!']]], end: ['MAGS: There must be another half of the map! I\'ve looked everywhere in the whole world except here!'] },
  biscuit: { say: ['MAGS: And this is the ship\'s biscuit, it\'s a hundred years old, please don\'t lick the... SCOUT!', 'Scout has the biscuit. Scout has left the building.', 'Behind the biscuit there is some old paper, holding up the shelf.', 'MAGS: That\'s been there since my grandma\'s... that\'s the... that\'s the other HALF!'] },
  mapmade: { say: ['The two halves fit. There is an X, far out, on the edge of the plate.', 'MAGS: The outer reef! She\'s on the outer reef!', 'MAGS: Ray says he\'ll take you, if you don\'t have a boat for it! Ask him! Ask him now! Not now, he\'s eating!'] },
  line: { say: ['There is a line on the sand down there. It is dead straight.', 'Nothing in the sea is that straight. It\'s a boat.', 'MAGS: (radio) Don\'t touch ANYTHING! Take photos! Three photos! I\'m not crying, it\'s the wind!'] },
  landlady: ['A fish as big as a couch lives in here. She is not in a hurry. <b>Wait</b>, and she will move over.'],
  shots: { say: ['MAGS: (radio) That\'s her stove! That\'s FINCH\'S stove! That\'s the Wren!', 'MAGS: (radio) Old wrecks are protected, so I need a permit to lift anything! I\'ve filled it in already! In 1994!'] },
  permit: { say: ['MAGS: The permit came! It\'s got a stamp! We can lift two things!', 'MAGS: The bell, and whatever is in the stove, because why would anybody put a TIN in a STOVE?'] },
  bellup: ['You fill the lifting bag with air. The bell goes up, slowly, all by itself.'],
  tinup: ['There is a tin in the stove. It is sealed with wax. It is very, very heavy.'],
  bothup: { say: ['MAGS: (radio) We have the bell! We have the tin! I have to sit down! I AM sitting down!', 'MAGS: (radio) We\'ll open it at the museum! With everybody! And a chisel!'] },
  pudding: { say: ['Half the town is watching. Mags opens the tin.', 'It is a pudding. It is more than a hundred years old, and as hard as a brick.', 'NEV: That was my second-best chisel.', 'It cracks. Inside there is a pearl.', 'MAGS: The safest place on the ship was the PUDDING!'] },
  names: { say: ['There is a list in the tin, too. It is everyone who was on board. The cook wrote it.', 'MAGS: The captain\'s report says, "I saved all hands." It says, "and eleven others". That\'s all.', 'MAGS: Finch says the captain was first in the lifeboat. And Finch rang the bell all night, till they were ALL ashore.'] },
  every: { say: ['MAGS: He wrote them all down. Every one. He got the spelling wrong and he wrote them ALL down.', 'It is the first time Mags has finished a sentence.'] },
  carddone: { say: ['MAGS: That goes on the card. With your name under it, because you found her.', 'JO: The statue can stay. But I know somebody who should be standing next to it.', 'The bell is going on the jetty. Somebody should ring it, now and then.'] },

  /* ---------- the Ranger (day 34 on) ---------- */
  trapask: { say: ['RAY: The croc team is here. We\'re going to catch Trevor, measure him, and put a tag on him.', 'RAY: Want to come? You stand a long way back. So do I.'] },
  trap1: { say: ['RAY: There he is. That\'s Trevor. I called him Trevor so I don\'t panic.', 'RAY: He smells the chicken. He goes in, the door shuts, and that\'s that.'] },
  trap2: { say: ['Trevor takes the chicken. He does not go in.', 'RAY: Right. New chicken.'] },
  trap3: { say: ['Trevor takes that chicken too. And the next one.', 'RAY: He hasn\'t read the plan.'], ask: [['Is he laughing?', ['RAY: Crocs can\'t laugh, kiddo. He\'s smiling. It\'s worse.']], ['Try the stew, Ray.', ['RAY: I don\'t want to HURT him.']]] },
  trap4: { say: ['The fourth time, Trevor goes in. He looks round. He lies down.', 'He is asleep.', 'RAY: Quick! Quietly! Read me the tape, kiddo. From there. Not from here.'] },
  trap5: { say: ['RAY: Four point six metres. Write that down. Then take two more steps back.', 'YOU: I\'m already back.', 'RAY: I was talking to me.'] },
  trapend: { say: ['Trevor wakes up with a tag on his tail. He walks out as if it was his idea.', 'RAY: Now I\'ll know where he is. I won\'t like it. But I\'ll know.'] },
  countask: { say: ['RAY: I\'m counting fish on the reef today. All of them. You get a clipboard.', 'RAY: Come in my boat. I\'ve got a spare mask, and a spare suit. They\'re only a bit funny looking.'] },
  countgo: { say: ['RAY: See the five orange floats? Swim to each one, look down, and count.', 'RAY: I\'ll count from up here. This little fish keeps coming back. That\'s four of him so far.'] },
  pale: { say: ['It is quiet here. The coral is white, and there are hardly any fish.'] },
  countend: { say: ['RAY: Number four. That\'s the pale patch, isn\'t it?', 'Ray looks at the water for a while.'], ask: [['Can you fix it?', ['RAY: No. Not by myself.']], ['What happened to it?', ['RAY: The water got too warm, for too long. The coral is still there. Only just.']]], end: ['RAY: But I can count it. If you count a thing, you can\'t pretend you didn\'t see it.', 'The little fish comes back.', 'RAY: Oh, now I have to start again.'] },
  nestask: { say: ['RAY: Big moon tonight. The turtles are coming up the beach on the island. Coming?', 'RAY: Bring a jumper. I\'ll bring the stew. No? Just the jumper, then.'] },
  nest1: { say: ['RAY: Shh. No torch. Here she comes.'] },
  nest2: { say: ['She has a tag. You know that tag. It\'s {turtle}!', 'She is digging. She throws the sand behind her. Ray is behind her.', 'RAY: (spits) It\'s an honour.'], ask: [['Do you want to move?', ['RAY: Never. (spits) An HONOUR.']], ['You missed a bit, {turtle}.', ['{turtle} does not miss again.']]] },
  nest3: { say: ['A hundred eggs. She covers them up, and goes back to the sea.', 'RAY: They\'ll hatch in about two months. You\'ll have to stay and see.'] },
  coralask: { say: ['RAY: Kiddo. It\'s tonight. I can feel it. The coral.', 'RAY: Come out to the reef with me. We sleep on the boat. I wake you up. You\'ll see.'] },
  coral1: { say: ['RAY: Wake up. Wake up! Look at the water!', 'RAY: Hop in. It\'s all right. Look DOWN.'] },
  coral2: { say: ['The whole reef is letting go of tiny pink beads. They float up, like snow the wrong way round.', 'RAY: That\'s new coral, kiddo. All of it. Some of it will land on the pale patch.', 'RAY: I had nothing to do with this. Isn\'t that brilliant?'] },
  badge: { say: ['RAY: I got you something. It\'s my old badge. I crossed my name out.', 'It says: RANGER. Under that, in pen, it says: {name}.'] },

  /* ---------- the comps (days 37, 58 and 79) ---------- */
  c2in: { say: ['JO: (megaphone) The Mangrove Classic. Jacks, javelin fish, cod and golden snapper.', 'JO: (megaphone) River and mangroves only. Back by four.', 'KAI: I\'m going to the far end. It\'s a secret. It\'s by the far end.'] },
  drift: { say: ['Kai\'s motor has stopped. His boat is going round in a slow circle.', 'KAI: I\'m drifting on PURPOSE.'] },
  towed: { say: ['You tow him in. It takes an hour.', 'Kai says nothing for ten whole minutes. That has never happened before.', 'KAI: ...Your knot\'s all right.'] },
  jotow: { say: ['JO: (radio) On my way. Tell him to stop waving at me as if he\'s fine.', 'KAI: I AM fine!'] },
  c3in: { say: ['JO: (megaphone) The Barra Cup. Barramundi only. Anywhere you like.', 'JO: (megaphone) The size limit is 58. I have a very straight ruler.', 'KAI: Good luck. I mean it. You\'ll need it.'] },
  squeeze: { say: ['Kai\'s fish is on the mat. It is 57. The limit is 58.', 'He squeezes its tail together, just a little. Now it is 58.', 'Nobody saw. Except you. He sees that you saw.'] },
  sq_tell: ['YOU: Jo? Can you measure that one again?', 'Jo looks at Kai. Kai looks at his feet.', 'KAI: It\'s 57. I squeezed it.'],
  sq_quiet: ['YOU: (quietly) Kai. It\'s 57.', 'KAI: (quietly) ...I know.', 'KAI: (loudly) It\'s 57! I squeezed it!'],
  sq_none: ['You say nothing. Kai looks at you. It is a long look.', 'KAI: It\'s 57. I squeezed it.'],
  squeezed: { say: ['It is dead quiet. Kai is very red.', 'JO: (megaphone) Fifty-seven. That\'s the first fish this year to shrink at the weigh-in.', 'JO: (megaphone) Good on you for saying.'] },
  kaisits: { say: ['Kai sits down next to you on the jetty.', 'KAI: I thought you\'d all stop talking to me.', 'YOU: You never stop talking. We can\'t get a word in.', 'KAI: ...Which lure did you use? I\'m only asking. I\'ve never asked anybody before.'] },
  pairask: { say: ['KAI: So it\'s Reef Day. It\'s pairs. I\'m keeping my options open.', 'Nobody has asked him.', 'KAI: I don\'t need a partner. I\'m just saying the boat has two seats.'], ask: [['Want to be my partner?', ['KAI: YES. I mean, I\'ll have a look at my week. Yes.']], ['Is that seat for your hat?', ['KAI: My hat\'s missing. So it\'s free. So... do you want to?', 'You do.']]] },
  c4in: { say: ['JO: (megaphone) Reef Day. Fish from the reef or further out. You fish in pairs.', 'KAI: Here. This is my best lure. Don\'t tell anyone I SHARE.'] },
  cucumber: ['KAI: What is THAT? It\'s a sausage! It\'s ALIVE! Oh. It\'s a sea cucumber. I knew that.'],
  pairdone: { say: ['KAI: That was the best comp ever. And I didn\'t count anything. Well. I counted a bit.'] },
  won: { say: ['JO: (megaphone) Third: the Mayor. Don\'t ask what he did.', 'JO: (megaphone) Second: {rival}, with {kai} points.', 'JO: (megaphone) First: {name}, with {points}.'] },
  second: { say: ['JO: (megaphone) Third: the Mayor. Don\'t ask what he did.', 'JO: (megaphone) Second: {name}, with {points} points.', 'JO: (megaphone) First: {rival}, with {kai}.'] },
  nothing: { say: ['JO: (megaphone) {name} caught nothing today. It happens to the best of us. It happens to Ray a LOT.', 'JO: (megaphone) First: {rival}. Second: the Mayor.'] },
  missed: { say: ['KAI: You missed it! So I\'ll tell you all of it. It started at six o\'clock...', 'It goes on until lunch.'] },

  /* ---------- the first flood, and Scout ---------- */
  bolt: { say: ['BOOM! Thunder, right over your head.', 'Scout is gone. There are paw prints in the mud.'] },
  prints: ['Paw prints, going this way. And one very chewed lure.', 'More prints. And a sock. A left one.', 'A bark! It came from the boat shed.'],
  stash: { say: ['Scout is up in the loft. He is perfectly dry. So is a wallaby. So is a very cross chicken.', 'Mick\'s pencil. Nev\'s mallet. The ship\'s biscuit. Kai\'s hat. Eleven left socks. Your first lure.', 'It is all in neat rows. He has been looking after it.'], ask: [['Oh, Scout. Good dog.', ['Scout gives you a sock. It is the best one.']], ['You\'re a THIEF, Scout!', ['Scout looks very proud.']]], end: ['NEV: He used my mallet as a pillow. ...He can keep it till the rain stops.'] },
  stashhome: { say: ['Scout came home by himself in the night. He is carrying a sock.', 'NEV: (radio) I found his secret shop, in my loft. Everybody can come and get their things.'] },

  /* ---------- Jo's marlin (day 80 on) ---------- */
  joask: { say: ['JO: You have a boat that gets out to the edge. I need to check on something out there.', 'She is carrying a rod as big as a flagpole.', 'JO: It\'s nothing.'] },
  joout: {
    say: ['JO: I had a marlin on here, once. A giant. Three hours. Then the radio went. A mayday.', 'JO: So I cut the line.', 'YOU: Who was it?', 'JO: Some young ranger. Out of fuel. He\'d filled the tank with the wrong can.'],
    ask: [['...Was it Ray?', ['JO: I never told him. Don\'t you dare.']], ['Did you mind?', ['JO: No. A fish is a fish.', 'JO: It was Ray, by the way. Don\'t you dare.']]]
  },
  jobite: { say: ['The big rod goes over. The reel SCREAMS.', 'JO: You take it. I\'ll drive. I\'ve had my turn.'] },
  jooff: { say: ['It\'s gone. The line is slack.', 'JO: Well. That\'s fishing. Same time tomorrow. I\'ll bring pies.'] },
  jogo: { say: ['It lies beside the boat. It is longer than the boat is wide. It looks at Jo.', 'Jo puts her hand on it. Then she lets it go.', 'JO: It was smaller than the other one.', 'It wasn\'t.'] }
};
/* the notes in the journal (src/data/stories.js puts them with the others) */
const MID_NOTES = {
  drawing: ['📐', 'Nev has a drawing of the old boat on her wall. She says it is a different boat.'],
  jobs: ['🔨', 'To fix the old boat: go there at low tide, with wood, sticks, rope and two old drums.'],
  ready: ['🌊', 'The old boat is ready to lift. She needs a very big tide.'],
  lifted: ['🪢', 'The whole town pulled the old boat out of the mud. Nev said thank you.'],
  slip: ['🛠️', 'The old boat is on the slipway behind Nev\'s shed. Planks, then paint, then a roof.'],
  secret: ['🕳️', 'Nev sank the boat herself, to save her from a cyclone. Then she never asked for help.'],
  named: ['⛵', ''],
  north: ['🧭', 'There is an old arrow cut in the rock at the headland. It points north, to a rockpool.'],
  tin: ['🥄', 'Finch\'s good spoon was in a tin in the rockpool. It is very bent.'],
  map: ['🗺️', 'Both halves of the map! The Wren is on the outer reef. Ray can take me, if I need a lift.'],
  wren: ['⚓', 'I found the Wren. A huge fish lives in her. Mags calls her the Landlady.'],
  permit: ['📜', 'Mags has a permit. We can bring up the bell, and the tin in the stove.'],
  pudding: ['🍮', 'The cook hid a pearl in his pudding. He wrote down everybody\'s name.'],
  trevor: ['🐊', 'I helped to measure Trevor. 4.6 metres. He ate four chickens and had a nap.'],
  counted: ['📋', 'I counted fish on the reef with Ray. One patch is pale and quiet.'],
  nest: ['🥚', ''],
  coral: ['🌸', 'One night, the whole reef made new coral. It was like pink snow, going up.'],
  c2: ['🏆', 'The Mangrove Classic is on Day 37. Jacks, javelin fish, cod and golden snapper.'],
  c3: ['🏆', 'The Barra Cup is on Day 58. Barramundi only.'],
  c4: ['🏆', 'Reef Day is on Day 79. We fish in pairs. I am in a pair with Kai.'],
  r_c2: ['🏆', ''], r_c3: ['🏆', ''], r_c4: ['🏆', ''],   // (how it went: src/ui/story.js)
  squeeze: ['📏', 'Kai squeezed a fish to make it longer. Then he said so, in front of everybody.'],
  stash: ['🧦', 'Scout had everybody\'s lost things in Nev\'s loft. In neat rows.'],
  jo: ['🎣', 'Jo cut the line on a giant marlin, to go and save Ray. He doesn\'t know.'],
  jofish: ['🌊', 'Jo and I caught her marlin. She says it was smaller than the other one. It wasn\'t.']
};
/* what Kai says between the comps, once he knows you a bit, and once he is your friend */
const KAI_MORE = {
  c2: ['KAI: Number 9: the tide was looking at me.', 'KAI: I taught myself that knot. The one you did. I invented it.', 'KAI: Bet I can cast further than you. Bet I can. Don\'t check.'],
  c3: ['KAI: Which way is the wind? I\'m asking YOU. That\'s how you ask, right?', 'KAI: Number 14: the sun was too loud.', 'KAI: I ate a spoon of Ray\'s stew for a dare. I can still taste the dare.'],
  c4: ['KAI: Partner! What are we fishing for? You pick. No, I\'ll pick. No, you.', 'KAI: I told everybody about the sea cucumber. I might have made it bigger.', 'KAI: Want to know my secret spot? It\'s right here. It was always here.']
};
/* everyone on board the Wren, spelled the way the cook spelled them */
const CREW = ['Capt. Plunket', 'Finch (me)', 'Hansen', 'Tanaka', 'Hamada', 'Santos', 'Reyes', 'Osman', 'Fonoti', 'Doyl', 'Kolo', 'Ned, who is the boy'];
/* what the museum's card can say */
const CARDS = ['Finch rang the bell. Everybody lived.', 'The twelve people of the Wren.', 'The captain got the statue. The cook got the pudding.'];
const BOATS_CALLED = ['Second Wind', 'Low Tide', 'Boaty', 'The Crab\'s Boat'];

export { MID, MID_NOTES, KAI_MORE, CREW, CARDS, BOATS_CALLED };
