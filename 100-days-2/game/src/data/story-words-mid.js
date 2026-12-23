// What people say in the middle of the stories: the old boat, the Wreck, the Ranger, the comps, the flood and Jo's marlin.
// The rules for words are at the top of story-words.js, which puts these in with its own. All of this is spoilers.
// Standing rule: no three.js, no page.

const MID = {
  /* ---------- the Old Boat (day 24 on) ---------- */
  patch: {
    say: ['NEV: I\'m mending this little boat. Do you want to help? Hold this wood, and nail it on.', 'You mend a hole in the boat. It takes a while.', 'NEV: Hm. Who did this messy bit?'],
    ask: [['I did.', ['NEV: It\'s ugly. But it\'s strong. Good job.']], ['It was like that already.', ['NEV: No, it wasn\'t. But it\'s strong. Good job.']]]
  },
  drawing: { say: ['There is a drawing of a boat on Nev\'s wall. It\'s the old boat you found in the mangroves!', 'NEV: That is NOT the same boat.', 'It is definitely the same boat.', 'NEV: Fine. If you want to fix it, go at low tide. Take wood, sticks, rope and two old drums.'] },
  job_plugs: ['You block up the small round holes with sticks. Every stick fits perfectly. How strange!'],
  job_planks: ['You nail new planks over the rotten ones. The crab watches you. It does not help.'],
  job_mud: ['You dig out the mud. Under the mud, there is more mud.'],
  job_bail: ['You pump out the water. A fish comes out, too. It looks very surprised.'],
  job_drums: ['You tie the empty drums to the boat, to help her float. She looks like she is wearing arm floats.'],
  alldone: { say: ['All the jobs are done! Now you need a VERY big tide, to float her off the mud.', 'NEV: (radio) I can see you from my shed. I\'m not looking! But... good work.'] },
  lift: { say: ['The big tide comes in, and you push as hard as you can.', 'The boat goes up! But only a tiny bit.', 'Then she burps, and sinks back into the mud. She is too heavy for one person.'] },
  ropes: {
    say: ['Nev is standing behind you. She has been watching. She picks up her radio.', 'NEV: Jo? This boat is too heavy for us. I need some rope.', 'JO: (radio) How much rope?', 'NEV: Enough for twelve people to pull. I need everybody to help.'],
    ask: [['They\'ll come, Nev.', ['NEV: I hope so.']], ['Is it hard to ask for help?', ['NEV: Very hard. I haven\'t asked for help in thirty years.']]]
  },
  heave: { say: ['The whole town comes to help. Everybody grabs the rope.', 'RAY: Pull on three! One! Two! Why is the Mayor standing on the rope? THREE!', 'The boat comes up! She floats! Everybody cheers, and everybody is covered in mud.', 'NEV: Thank you. Thank you, all of you.', 'Nobody has ever heard Nev say thank you before. Now she has said it twice!'] },
  slipnow: { say: ['NEV: The boat is behind my shed now. She needs new planks, then paint, then a roof.', 'NEV: There\'s no hurry. Do a bit when you feel like it. Have some lunch first.'] },
  secret: {
    say: ['You look at the small round holes again. This time you look from inside the boat.', 'Somebody drilled these holes from the INSIDE. Somebody sank this boat on purpose!'],
    ask: [['Nev, who sank this boat?', ['NEV: I did. It was me.']], ['Did the crab do it?', ['NEV: No. Leave the crab alone. It was me.']]],
    end: ['NEV: A cyclone was coming. I sank her in the soft mud, so the wind couldn\'t smash her.', 'NEV: It worked! But I was too shy to ask for help to get her out. So she stayed there for thirty years.']
  },
  stage1: ['NEV: Did you put these planks on? They\'re nice and straight. Good job.'],
  stage2: ['NEV: Good painting! You only got a little bit on the crab.'],
  stage3: ['Nev walks all the way round the boat, twice. Then she says, very quietly: "She\'s beautiful."'],
  launch: { say: ['NEV: Your boat is ready for the water! You can have my old motor. It\'s big, and it\'s full of spiders.', 'NEV: Now she needs a name. You fixed her, so you choose.'] },
  carved: { say: ['Nev carves the name on the back of the boat: {boat}. Every letter is perfect.', 'NEV: I built her, but you saved her. She\'s your boat now.', 'The crab climbs back on board. It\'s the crab\'s boat, too.'] },
  plainback: ['NEV: You already have a reef boat. You don\'t need two, so I\'ll buy the plain one back.'],
  trial: { say: ['NEV: (radio) You\'re out past the big waves! How is the boat?'], ask: [['She\'s perfect!', ['NEV: (radio) I knew it! I\'m doing a little dance. Don\'t tell anybody.']], ['Something is pinching me.', ['NEV: (radio) That will be the crab. Say hello from me.']]], end: ['NEV: (radio) I built her, but I never got to take her out there. What colour is the water?', 'You tell Nev all about it. She is quiet for a while.', 'NEV: (radio) That sounds lovely. Thank you. Now, don\'t scratch the paint!'] },

  /* ---------- the Wreck (day 25 on) ---------- */
  northmark: { say: ['There is an arrow cut into this rock. It is very old, and it points north.', 'It\'s the clue from the recipe! "Add a pinch of NORTH." Look in the rockpool, north of here.'] },
  spoontin: { say: ['There is a rusty tin in the rockpool. You open it, and find a big old spoon.', 'It must be Finch\'s good spoon! It is bent nearly in half. Show it to Mags.'] },
  spoon: { say: ['MAGS: That\'s FINCH\'S SPOON! The recipe says "Stir with my good spoon", and you FOUND it!', 'MAGS: Do you know what bent it?'], ask: [['A fight with a shark?', ['MAGS: No! His PUDDING! It was that hard!']], ['His pudding?', ['MAGS: YES! His PUDDING! It was that hard!']]], end: ['MAGS: But your recipe is only HALF of the map! I\'ve looked everywhere for the other half!'] },
  biscuit: { say: ['MAGS: This is a ship\'s biscuit! It\'s a hundred years old, so please don\'t lick the... SCOUT! NO!', 'Scout grabs the biscuit, and runs out of the door with it.', 'There is some old paper on the shelf. It was behind the biscuit.', 'MAGS: That\'s the other HALF of the map! It was behind the biscuit the WHOLE TIME!'] },
  mapmade: { say: ['You put the two halves together. There is a big X on the map, far out at sea.', 'MAGS: The Wren is on the outer reef! You have to go and find it!', 'MAGS: If your boat can\'t go that far, Ray will take you! Ask him! But not now, he\'s eating!'] },
  line: { say: ['There is a long, straight line on the sand, deep under the water.', 'Nothing in the sea is that straight. It\'s a ship! You found the Wren!', 'MAGS: (radio) Dive down, and take three photos! The stove, the bell and the wheel! Don\'t touch them!', 'MAGS: (radio) I\'m not crying! It\'s just very windy in this museum!'] },
  landlady: ['A giant fish lives in here. She is as big as a couch! <b>Wait</b>, and she will move over.'],
  shots: { say: ['MAGS: (radio) That\'s Finch\'s STOVE! It really is the Wren! You FOUND it!', 'MAGS: (radio) Old shipwrecks are protected, so I need a permit before we can bring anything up!', 'MAGS: (radio) I filled in the form in 1994! Just in case!'] },
  permit: { say: ['MAGS: My permit came! It has a STAMP on it! Now we can bring two things up from the Wren!', 'MAGS: The ship\'s bell, and the tin inside the stove! I saw the tin in your photo!'] },
  bellup: ['You fill the lifting bag with air. The bell floats up to the top, all by itself.'],
  tinup: ['You take the tin out of the stove. It is shut tight, and it is very, very heavy.'],
  bothup: { say: ['MAGS: (radio) We have the bell! We have the tin! I need to sit down! I AM sitting down!', 'MAGS: (radio) Come to the museum in a few days, and we\'ll open the tin! I\'ll invite everybody!'] },
  pudding: { say: ['Half the town is in the museum. Mags opens the old tin.', 'There is a pudding in it! It is a hundred years old, and as hard as a brick.', 'Nev hits the pudding with a hammer. CRACK! There is a PEARL inside!', 'MAGS: Finch hid his pearl in the pudding, because he knew that nobody would EVER eat it!'] },
  names: { say: ['There is a list in the tin, too. Finch wrote down the names of all twelve people on the ship.', 'MAGS: The captain told everybody that HE saved them. That\'s why he has a statue!', 'MAGS: But Finch says the captain was the first one in the lifeboat!', 'MAGS: FINCH saved them! He rang the bell all night, so they could all find the beach in the dark.'] },
  every: { say: ['MAGS: Finch was bad at cooking, and bad at spelling. But he didn\'t forget anybody.', 'Mags goes quiet. That has never happened before.'] },
  carddone: { say: ['MAGS: That\'s perfect! It\'s going in the museum, with YOUR name on it, because you found the ship!', 'JO: Finch should have a statue, too. We\'ll put him next to the captain.', 'The ship\'s bell is by the jetty now. You can ring it whenever you like.'] },

  /* ---------- the Ranger (day 34 on) ---------- */
  trapask: { say: ['RAY: Today we\'re going to catch Trevor. Trevor is a very big croc.', 'RAY: We\'ll measure him, and put a tag on him. Then we\'ll always know where he is.', 'RAY: Do you want to come? You\'ll stand a long way back. So will I.'] },
  trap1: { say: ['RAY: There he is. That\'s Trevor. I gave him a silly name, so he\'d be less scary. It didn\'t work.', 'RAY: There\'s a chicken in the trap. He goes in to eat it, and the door shuts. Easy!'] },
  trap2: { say: ['Trevor grabs the chicken and backs out again. The door didn\'t shut!', 'RAY: Oh. OK. New chicken.'] },
  trap3: { say: ['Trevor takes that chicken, too. Then he takes the next one.', 'RAY: This is a trap, Trevor! It\'s not a cafe!'], ask: [['Is he laughing at us?', ['RAY: Crocs can\'t laugh, kiddo. He\'s smiling. That\'s worse.']], ['Give him your stew, Ray!', ['RAY: I want to MEASURE him, kiddo. I don\'t want to make him sick!']]] },
  trap4: { say: ['It is chicken number four. This time Trevor goes all the way in, and the door shuts!', 'He is so full of chicken that he lies down. He is asleep!', 'RAY: Quick! And quietly! Read the tape measure for me, kiddo. You can see it from there.'] },
  trap5: { say: ['YOU: Trevor is four point six metres long!', 'RAY: That\'s as long as a car! Now take two more steps back.', 'YOU: I\'m already back here, Ray.', 'RAY: I was talking to myself.'] },
  trapend: { say: ['Trevor wakes up with a tag on his tail. He walks out slowly, as if it was all his idea.', 'RAY: We did it! Now we\'ll always know where Trevor is. And he knows where the chicken is.'] },
  countask: { say: ['RAY: I\'m counting all the fish on the reef today. Do you want to help me?', 'RAY: We\'ll go in my boat. I\'ve got a spare mask and a spare suit. They only smell a little bit.'] },
  countgo: { say: ['RAY: See the five orange floats? Swim to each one, look down, and count the fish.', 'RAY: I\'ll count from the boat. One fish! Two fish! Oh. That\'s the same fish again.'] },
  pale: { say: ['It is very quiet here. The coral has gone white, and there are hardly any fish.'] },
  countend: { say: ['RAY: You only saw a few fish at float number four? That\'s where the coral has gone white.', 'Ray looks at the water. He looks sad.'], ask: [['Can you fix it?', ['RAY: Not by myself, kiddo. I wish I could.']], ['What happened to it?', ['RAY: The water got too warm, for too long, and the coral got sick. But it\'s still alive.']]], end: ['RAY: But we can keep counting, and tell people what we see. Then more people can help.', 'A little fish swims past the boat. It\'s the same one again.', 'RAY: Oh no. I\'ve lost count. Now I have to start again!'] },
  nestask: { say: ['RAY: The moon is big tonight. Turtles are coming to the island beach, to lay their eggs!', 'RAY: Do you want to come and watch? Bring a jumper. I\'ll bring stew. No? OK. Just a jumper.'] },
  nest1: { say: ['RAY: Shh! Torches off. Here comes a turtle!'] },
  nest2: { say: ['You know this turtle. It\'s {turtle}! She has come to lay her eggs.', 'She digs a big hole. She throws sand behind her. Ray is behind her.', 'RAY: (spits out sand) What an honour!'], ask: [['Do you want to move, Ray?', ['RAY: Never! (spits out more sand) This is the best seat on the beach!']], ['You missed a bit, {turtle}!', ['{turtle} throws some more sand at Ray. This time she doesn\'t miss a bit.']]] },
  nest3: { say: ['{turtle} lays a hundred eggs. Then she covers them up with sand, and goes back to the sea.', 'RAY: Now we have to wait for the babies. It takes a long time. I hope you\'ll still be here!'] },
  coralask: { say: ['RAY: Kiddo! Something amazing is going to happen on the reef tonight. It only happens once a year!', 'RAY: Come out on my boat. We\'ll sleep out there, and I\'ll wake you up when it starts.'] },
  coral1: { say: ['RAY: Wake up, kiddo! It\'s happening! The coral is laying its eggs!', 'RAY: Jump in, and look DOWN!'] },
  coral2: { say: ['Millions of tiny pink eggs float up from the coral. It looks like snow, falling UP.', 'RAY: Those will grow into new coral! Some of it might even grow on the white patch.', 'RAY: I didn\'t have to do anything! The reef did it all by itself! Isn\'t that brilliant?'] },
  badge: { say: ['RAY: You\'ve helped me so much, kiddo. I want you to have my old ranger badge.', 'Ray has crossed out his own name with a pen. Now it says: RANGER {name}.'] },

  /* ---------- the comps (days 37, 58 and 79) ---------- */
  c2in: { say: ['JO: (megaphone) It\'s the Mangrove Classic! Catch jacks, javelin fish, cod and golden snapper.', 'JO: (megaphone) Fish in the river or the mangroves. Be back here by 4 o\'clock.', 'KAI: I\'m going to my secret spot. I\'m not telling you that it\'s by the big log. Oh no!'] },
  drift: { say: ['Kai\'s motor has stopped. His boat is going round and round in circles.', 'KAI: I\'m fine! I\'m doing this on PURPOSE!'] },
  towed: { say: ['You tie a rope to Kai\'s boat, and pull him home. It takes an hour.', 'Kai doesn\'t talk for ten whole minutes. That is a new record.', 'KAI: Thanks for helping me. You\'re all right, you know.'] },
  jotow: { say: ['JO: (radio) I\'m on my way. Tell him to stop pretending he\'s fine.', 'KAI: I AM fine! ...Please hurry up.'] },
  c3in: { say: ['JO: (megaphone) It\'s the Barra Cup! Only barramundi count today. Fish anywhere you like.', 'JO: (megaphone) Your barra must be 58 centimetres or longer. I have a ruler.', 'KAI: Good luck! I really mean it. You\'re going to need it.'] },
  squeeze: { say: ['Kai puts his fish on the ruler. It is 57 centimetres. It needs to be 58!', 'Kai squeezes the tail to make the fish longer. Now it says 58. That\'s cheating!', 'Nobody saw him do it, except you. And Kai knows that you saw.'] },
  sq_tell: ['YOU: Jo? Can you measure that fish again, please?', 'Jo looks at Kai. Kai looks at his feet.', 'KAI: It\'s only 57. I squeezed it. I\'m sorry.'],
  sq_quiet: ['YOU: (quietly) Kai, I saw that. It\'s only 57.', 'KAI: (quietly) ...I know.', 'KAI: (loudly) Jo! My fish is only 57! I squeezed it! I\'m sorry!'],
  sq_none: ['You don\'t say anything. Kai looks at you, and his face goes red.', 'KAI: Jo? My fish is only 57. I squeezed it. I\'m sorry.'],
  squeezed: { say: ['Everybody goes quiet. Kai is as red as a crab.', 'JO: (megaphone) 57 centimetres! That\'s the first fish I\'ve ever seen shrink.', 'JO: (megaphone) But well done for telling the truth, Kai. That was brave.'] },
  kaisits: { say: ['Kai sits down next to you on the jetty.', 'KAI: I cheated at the Barra Cup. I thought you would all stop talking to me.', 'YOU: But YOU never stop talking! Nobody else gets a turn!', 'KAI: Ha! That\'s true. Hey, can you teach me how you fish? I\'ve never asked anybody that before.'] },
  pairask: { say: ['KAI: The next comp is Reef Day, on Day 79. You have to fish with a partner.', 'KAI: I don\'t have a partner yet. And my boat has two seats...'], ask: [['Want to be my partner?', ['KAI: YES! I mean, I\'ll think about it. OK, I thought about it. YES!']], ['Is that seat for your hat?', ['KAI: No, it\'s for YOU! Will you be my partner? Please?', 'You say yes. Kai does a little dance.']]] },
  c4in: { say: ['JO: (megaphone) It\'s Reef Day! Catch fish on the reef, or further out. Everybody fishes in pairs.', 'KAI: Here, partner. This is my best lure. Don\'t tell anybody that I\'m nice.'] },
  cucumber: ['KAI: Argh! What\'s THAT? It\'s a sausage! And it\'s ALIVE! ...Oh. It\'s a sea cucumber.'],
  pairdone: { say: ['KAI: That was the best comp ever! I didn\'t even care who won. OK, I cared a little bit.'] },
  won: { say: ['JO: (megaphone) Third place: the Mayor. He wasn\'t even fishing.', 'JO: (megaphone) Second place: {rival}, with {kai} points!', 'JO: (megaphone) First place: {name}, with {points} points!'] },
  second: { say: ['JO: (megaphone) Third place: the Mayor. He wasn\'t even fishing.', 'JO: (megaphone) Second place: {name}, with {points} points!', 'JO: (megaphone) First place: {rival}, with {kai} points!'] },
  nothing: { say: ['JO: (megaphone) {name} didn\'t catch a fish today. Don\'t worry! That happens to Ray all the time.', 'JO: (megaphone) Second place: the Mayor. First place: {rival}!'] },
  missed: { say: ['KAI: You missed the comp! Don\'t worry. I\'ll tell you ALL about it. I got up at six o\'clock...', 'Kai is still talking at lunch time.'] },

  /* ---------- the first flood, and Scout ---------- */
  bolt: { say: ['BOOM! Thunder! Scout gets a big fright, and runs away.', 'He left paw prints in the mud. Follow them, and find him!'] },
  prints: ['Scout\'s paw prints go this way. He dropped a very chewed lure.', 'More paw prints! And a smelly old sock.', 'WOOF! That was Scout! He is in the boat shed.'],
  stash: { say: ['You find Scout in the loft. He is warm and dry. A wallaby and a cross chicken are here, too.', 'And here are all the things that went missing! A pencil, a hammer, a hat, a biscuit and eleven socks.', 'SCOUT took them! He has put them all in neat rows.'], ask: [['Good dog, Scout.', ['Scout gives you a sock. It is his best one.']], ['Scout, you\'re a THIEF!', ['Scout wags his tail. He is very proud of himself.']]], end: ['NEV: He\'s using my hammer as a pillow! Oh well. He can keep it until the rain stops.'] },
  stashhome: { say: ['Scout came home in the night, all by himself. He is carrying a sock.', 'NEV: (radio) I found all the missing things in my loft. SCOUT took them! Come and get your stuff.'] },

  /* ---------- Jo's marlin (day 80 on) ---------- */
  joask: { say: ['JO: Your boat can go all the way to the outer reef. Will you take me out there?', 'Jo is carrying a fishing rod as big as a flagpole.', 'JO: I want to catch a marlin. That\'s a giant fish with a sword on its nose.'] },
  joout: {
    say: ['JO: I hooked a giant marlin out here, years ago. I fought it for three hours!', 'JO: Then I heard somebody on the radio. He was stuck in a storm. So I cut the line, and went to save him.', 'YOU: Who was it?', 'JO: A young ranger. He forgot to put fuel in his boat.'],
    ask: [['Was it RAY?', ['JO: Yes! But he doesn\'t know it was me. Don\'t you dare tell him!']], ['Were you sad about the fish?', ['JO: No. Ray is more important than a fish. Oops, I said Ray. Don\'t you dare tell him!']]]
  },
  jobite: { say: ['Jo\'s big rod bends right over! The reel goes ZZZZZZZ!', 'JO: It\'s a marlin! You fight it, and I\'ll drive the boat!'] },
  jooff: { say: ['Oh no. The marlin got away.', 'JO: Never mind. That\'s fishing! Let\'s try again tomorrow. I\'ll bring pies.'] },
  jogo: { say: ['You did it! The marlin is next to the boat. It is ENORMOUS.', 'Jo pats it gently. Then she lets it go.', 'JO: The one I lost was bigger.', 'It wasn\'t. But you don\'t tell her that.'] }
};
/* the notes in the journal (src/data/stories.js puts them with the others) */
const MID_NOTES = {
  drawing: ['📐', 'Nev has a drawing of the old boat on her wall. She says it is a different boat. It isn\'t!'],
  jobs: ['🔨', 'To fix the old boat: go there at low tide, with wood, sticks, rope and two old drums.'],
  ready: ['🌊', 'The old boat is ready to float. She needs a very big tide.'],
  lifted: ['🪢', 'The whole town pulled the old boat out of the mud. Nev said thank you!'],
  slip: ['🛠️', 'The old boat is behind Nev\'s shed now. She needs planks, then paint, then a roof.'],
  secret: ['🕳️', 'Nev sank her own boat, to save it from a cyclone. Then she was too shy to ask for help to get it out.'],
  named: ['⛵', ''],
  north: ['🧭', 'There is an old arrow on a rock at the headland. It points north, to a rockpool.'],
  tin: ['🥄', 'I found Finch\'s good spoon in the rockpool. It is very bent. I should show it to Mags.'],
  map: ['🗺️', 'We have both halves of the map! The Wren is on the outer reef. Ray can take me there.'],
  wren: ['⚓', 'I found the Wren! A giant fish lives in it. She is as big as a couch.'],
  permit: ['📜', 'Mags has a permit. Now we can bring up the bell, and the tin from the stove.'],
  pudding: ['🍮', 'Finch hid a pearl in his pudding. And he saved everybody on the ship, not the captain!'],
  trevor: ['🐊', 'I helped to measure Trevor the croc. He is 4.6 metres long. He ate four chickens and fell asleep.'],
  counted: ['📋', 'I counted the fish on the reef with Ray. In one place the coral is white, and there are not many fish.'],
  nest: ['🥚', ''],
  coral: ['🌸', 'I saw the coral lay its eggs! It looked like pink snow, falling up.'],
  c2: ['🏆', 'The Mangrove Classic is on Day 37. Jacks, javelin fish, cod and golden snapper.'],
  c3: ['🏆', 'The Barra Cup is on Day 58. Barramundi only.'],
  c4: ['🏆', 'Reef Day is on Day 79. We fish in pairs. Kai is my partner.'],
  r_c2: ['🏆', ''], r_c3: ['🏆', ''], r_c4: ['🏆', ''],   // (how it went: src/ui/story.js)
  squeeze: ['📏', 'Kai squeezed a fish to make it longer. Then he told everybody the truth.'],
  stash: ['🧦', 'Scout took all the missing things! He hid them in Nev\'s loft, in neat rows.'],
  jo: ['🎣', 'Years ago, Jo let a giant marlin go, so she could save Ray. He doesn\'t know it was her!'],
  jofish: ['🌊', 'Jo and I caught a giant marlin! She says the one she lost was bigger. It wasn\'t.']
};
/* what Kai says between the comps, once he knows you a bit, and once he is your friend */
const KAI_MORE = {
  c2: ['KAI: I have a list of excuses, for when I lose. Number 9: the fish were scared of me.', 'KAI: That knot you did was good. I\'m going to tell people I taught you.', 'KAI: I can throw my line further than you. Don\'t check. Just believe me.'],
  c3: ['KAI: Which lure do you like best? I\'m asking YOU. See? I can ask for help now!', 'KAI: Excuse number 14: the sun was too loud.', 'KAI: I ate a spoonful of Ray\'s stew for a dare. I can still taste it. That was a week ago.'],
  c4: ['KAI: Hi, partner! What shall we fish for today? You choose. No, I\'ll choose. No, you!', 'KAI: I told everybody about the sea cucumber. In my story it\'s as big as a bus.', 'KAI: Do you want to know my secret spot? It\'s right here. It was always right here.']
};
/* everyone on board the Wren, spelled the way the cook spelled them */
const CREW = ['Capt. Plunket', 'Finch (me)', 'Hansen', 'Tanaka', 'Hamada', 'Santos', 'Reyes', 'Osman', 'Fonoti', 'Doyl', 'Kolo', 'Ned, who is the boy'];
/* what the museum's card can say */
const CARDS = ['Finch rang the bell, and everybody lived.', 'These are the twelve people of the Wren.', 'The captain got a statue. The cook got a pudding.'];
const BOATS_CALLED = ['Second Wind', 'Low Tide', 'Boaty', 'The Crab\'s Boat'];

export { MID, MID_NOTES, KAI_MORE, CREW, CARDS, BOATS_CALLED };
