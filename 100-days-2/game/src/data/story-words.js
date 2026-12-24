// What people say in the stories. "WHO: words" is somebody talking; a line without a name is what you see.
// The rules for words (tests/unit/story.test.js checks what a test can). Caspar reads slowly, and must never have to work out what a line means:
//   1. Say the plain thing first, then the joke. A joke never hides what happened or what to do.
//   2. A name comes before "he", "she" or "it": never start a scene with one of those.
//   3. If there is something to do, say what, where and when.
//   4. Every line makes sense by itself, even to somebody who missed the scene before.
//   5. A joke is something you can picture. No hints, no riddles, nothing that means the opposite of what it says.
//   6. One box is one or two short sentences, and a scene is a few boxes. {name} is the player, who is never "he" or "she".
// ask: two answers, a sensible one and a cheeky one. Both are fine; each has its own reply.
// STORIES.md is full of spoilers: nothing from the chapters that aren't made yet belongs in here.
// Standing rule: no three.js, no page.

import { MID, KAI_MORE, CREW, CARDS, BOATS_CALLED } from './story-words-mid.js';
import { END, END_GOALS } from './story-words-end.js';

const SCENES = {
  ...MID,
  ...END,
  /* ---------- day 1 ---------- */
  boat: { say: ['JO: Here we are! This is your stop. Got your bag? Got your sandwich?'] },
  thief: { say: ['JO: Oh no! That pelican just ate your sandwich!', 'JO: He\'s called the Mayor. He thinks he\'s the boss of this town.'], ask: [['A pelican is the Mayor?', ['JO: We had a vote. Nobody else wanted the job.']], ['Can I vote for somebody else?', ['JO: You can try. He eats the voting papers.']]] },
  bye: { say: ['JO: Your Uncle Ray is at the other end of the jetty. He\'s waving at the wrong boat. Go and say hello!'] },
  ray: {
    say: ['RAY: Kiddo! You\'re here! You\'ve grown so much! Or maybe I\'ve shrunk.', 'RAY: I made you a welcome lunch. Then my dog Scout ate it. Sorry!', 'RAY: This was my dad\'s fishing rod. Now it\'s yours. It squeaks, but it catches fish.'],
    ask: [['Thanks, Ray!', ['RAY: You\'re welcome, kiddo. Look after it, and it will catch your dinner.']], ['Why does it squeak?', ['RAY: Maybe it\'s excited. Maybe it\'s rusty. It\'s probably rusty.']]]
  },
  stew: { say: ['RAY: I\'m making my stew for dinner tonight. Nobody likes my stew. Even I don\'t like it.', 'RAY: So if you catch a fish, bring it to me, and we\'ll eat that!', 'Scout looks at you. His eyes say: PLEASE catch a fish.'] },
  dinner: { say: ['RAY: You caught a fish! Hooray! Nobody has to eat my stew!', 'You cook the fish on Ray\'s barbecue. It tastes great.', 'RAY: It isn\'t even burnt! How did you DO that?'] },
  couch: { say: ['RAY: You can sleep on my couch tonight. Scout is on it already, so you get the half without the dog.'] },
  beat: { say: ['JO: Hello again! Yes, I got here before you. I have a fast boat.', 'JO: This is my shop. Bring me your fish, and I\'ll buy them.'] },
  market: 'You caught this with Ray\'s squeaky old rod? Good job! Come back when you have more.',
  forecast: { say: ['RAY: (weather voice) GOOD MORNING, COAST! Today it will rain. Tonight it will also rain!', 'RAY: That\'s my weather voice. I wanted to be the weather man on TV. They said I was too loud.'] },
  week: { say: ['JO: Look, the barge brought a kayak! It costs $450.', 'JO: Nev will keep it in the boat shed. You can buy it there when you have the money.'], ask: [['I\'ll save up.', ['JO: Good plan. Sell me lots of fish, and you\'ll have it soon.']], ['Can I have it for free?', ['JO: Ha! That\'s the best joke I\'ve heard all week. No.']]] },
  weekown: { say: ['JO: Look, another kayak! It\'s the same as yours. Yours just has more mud on it.'] },

  /* ---------- the ghost net (day 3 on) ---------- */
  net: { say: ['RAY: Look! A little shark is stuck in this old net. I\'ve called her Susan.', 'RAY: I\'ll hold the net, and you cut it. When she kicks, STOP. Wait until she is still.'] },
  free: { say: ['RAY: Susan is free! Off you go, Susan!', 'Susan swims away. She is wearing Ray\'s hat.'], ask: [['Shall I get your hat back?', ['RAY: No, let her keep it. She\'s had a bad day.']], ['It looks better on her.', ['RAY: It does! I look like a mushroom in that hat.']]] },
  netend: { say: ['RAY: Lucky I always carry a spare hat.', 'RAY: Old nets fall off boats, and then they keep on catching animals. For years!', 'RAY: But not this one. You saved a shark today, kiddo!'] },
  netwait: { say: ['RAY: There\'s an old net on the river bank. Let\'s cut it up, before it hurts an animal.', 'RAY: You can only walk to it at low tide. That\'s at {low} today. If you miss it, try tomorrow.'] },

  /* ---------- the river legend (day 5 on) ---------- */
  mick: { say: ['MICK: I\'m Mick. You must be the kid who\'s staying with Ray. I can smell his stew on you.', 'MICK: You can fish anywhere you like. But do NOT fish by the big log, up the river.', 'MICK: It\'s easy to find. Just walk along the river bank. And then DON\'T FISH THERE.'] },
  strike: { say: ['SPLASH! A giant fish takes your lure, snaps your line, and gets you very wet.', 'It swims back under the log. Then it burps.'] },
  jim: {
    say: ['MICK: Why are you all wet?', 'MICK: You went fishing by the big log! I told you not to!'],
    ask: [['The fish was ENORMOUS!', ['MICK: I know! Isn\'t he wonderful?']], ['What log?', ['MICK: The one you\'ve got a bit of in your hair.']]],
    end: ['MICK: That fish is called Big Jim. I\'ve been trying to catch him for thirty years.', 'MICK: He has broken four of my rods! And now he has YOUR lure, too.', 'MICK: Here, have one of mine. And buy a stronger line. You\'ll need it for Big Jim.']
  },
  jimbait: { say: ['MICK: Are you after Big Jim? Don\'t use prawns. He won\'t eat them. Throw a LURE by the big log.', 'MICK: I tried prawns for eleven years. I\'m a slow learner.'] },

  follow: { say: ['A huge shadow follows your lure, right up to the bank. It\'s the giant fish! It is nearly as long as you.', 'It looks at your lure. Then it looks at you.', 'It burps a big bubble at you, and swims away.'] },
  book: {
    say: ['MICK: The giant fish followed your lure? That\'s Big Jim! And he BURPED at you?', 'MICK: That means he likes you. He never burps at me.', 'Mick opens his old notebook. It has thirty years of notes about Big Jim.', 'There is a very good drawing in it, of a deep pool up the river. A child drew it.'],
    ask: [['Who drew this?', ['Mick shuts the book. He looks sad.', 'MICK: Somebody who was very good at fishing.']], ['That\'s a great drawing.', ['MICK: Yes. It is.', 'Mick shuts the book. He looks sad.']]],
    end: ['MICK: That deep pool is where Big Jim lives. He stays on the bottom, so use a lure that dives.']
  },
  punt: { say: ['Mick rows you up the river. He sits backwards, so he can\'t see where he is going.', 'YOU: Go left!', 'MICK: Your left, or my left?', 'CRUNCH! The boat hits a tree.', 'MICK: Ah. You meant my left.'] },
  pool: { say: ['You hooked Big Jim! But he swam round a sunken log, and the log cut your line.', 'You nearly had him. So close!'] },
  poolmick: { say: ['MICK: Big Jim swam round a log, did he? He did that to me, too. Twice!', 'MICK: Next time, turn him EARLY, before he gets to the log.', 'MICK: Practise on some other big fish. When you catch a really big one, come and tell me.'] },
  tlure: { say: ['You found an old wooden lure! Somebody painted it by hand, and gave it googly eyes.', 'There is a letter T on the bottom. Who is T? Mick might know.'] },
  nightask: { say: ['MICK: I heard about the big fish you caught. Well done! Now you\'re ready for Big Jim.', 'MICK: Meet me at the big log tonight, when it\'s dark. I\'ll bring a lantern.', 'MICK: I\'ll bring sandwiches, too. You can\'t catch a giant fish when you\'re hungry.'] },
  lantern: { say: ['MICK: You came! I was nervous, so I made sandwiches. I made seventeen.', 'MICK: These are egg, and these are cheese. And that one was a mistake.'], ask: [['Cheese, please.', ['MICK: Good choice. The egg ones smell like Scout.']], ['What\'s the mistake?', ['MICK: It\'s jam and prawn. Please don\'t eat it.']]], end: ['MICK: Now throw your lure out by the log. Any lure you like. Big Jim is here tonight!'] },
  grab: { say: ['You were winning! Big Jim was getting tired.', 'Then Mick grabbed your rod, and pulled as hard as he could.', 'SNAP! The line broke, and Big Jim got away.', 'Mick looks at his hands. He is very upset.', 'MICK: I spoiled it. I need to go home.'] },
  tin: { say: ['The sign says GONE FISHING. But Mick isn\'t fishing. He is at home, feeling bad.', 'There is a tin on the counter. The note says: "Take what you need. Put the money in the tin."'] },
  jotess: { say: ['JO: That\'s a nice barra! Mick would love to see it. But he\'s still upset.', 'JO: He has a daughter called Tess. She loved fishing, just like you. She left a long time ago.', 'JO: Go and talk to him. Ask him about Tess. He needs a friend right now.'] },
  shehad: {
    say: ['MICK: So you found out about Tess. She\'s my daughter.', 'MICK: When she was your age, she hooked Big Jim. She was winning, all by herself!', 'MICK: Then I grabbed the rod off her. The line snapped, and we lost him.'],
    ask: [['Did you say sorry?', ['MICK: No. I said the line was old. I should have said sorry.']], ['Where is she now?', ['MICK: She lives far away. We only talk on the phone. We only talk about the weather.']]],
    end: ['MICK: And now I\'ve done the same thing to you.', 'MICK: I\'m sorry. There! I said it! It wasn\'t even hard.']
  },
  jean: {
    say: ['RAY: Morning, kiddo! Look at this big barra. I\'m putting a tag on her.', 'MICK: HER? How do you know it\'s a girl?', 'RAY: All the really big ones are girls. Barra start out as boys, and turn into girls when they grow.', 'Mick is so surprised that he sits down in a bucket of bait.', 'MICK: So Big Jim is a GIRL? I\'ve been calling her Jim for thirty years!'],
    ask: [['Call her Big Jean, then.', ['MICK: Big Jean! Oh, that\'s MUCH better.']], ['I don\'t think she minds.', ['RAY: She\'s a fish, Mick. She doesn\'t know.', 'MICK: Well, I do! From now on, her name is Big Jean.']]]
  },
  letter: {
    say: ['MICK: I\'m writing a letter to Tess, to say sorry. It\'s four pages long!', 'You read the letter. All four pages are about the weather.'],
    ask: [['Where\'s the sorry bit?', ['MICK: Ah. I forgot the sorry bit.']], ['That\'s a lot of weather.', ['MICK: It is. And I forgot to say sorry!']]],
    end: ['Mick tries nine times. The last letter says: "Dear Tess. I\'m sorry. Please come home. Love, Dad."', 'MICK: That\'s the one. It can go on the barge on Thursday.']
  },
  lastpage: { say: ['MICK: Look at the last page of my notebook. Tess wrote it when she was eleven.', '"Go to the river mouth when the sun goes down. When a big tide comes in, so does the giant fish! From T."', 'MICK: Tess worked out how to catch Big Jean! And I never even read it.', 'MICK: Meet me at the river mouth when the sun goes down. Let\'s catch that fish!'] },
  mouth: { say: ['MICK: You came! You catch the fish, and I\'ll hold the net.', 'MICK: Throw into the deep water, out from the bank. Use a lure that dives, or a live mullet.', 'MICK: I won\'t touch your rod this time. Look! My hands are in my pockets.'] },
  bigstrike: { say: ['Something pulls your rod down, HARD.', 'MICK: It\'s Big Jean! It\'s HER!', 'Mick reaches for your rod. Then he stops, and puts his hands back in his pockets.', 'MICK: No. It\'s your rod. I\'ll get the net!', 'Mick falls over the net.'] },
  jeanoff: { say: ['Oh no! Big Jean got off the hook.', 'MICK: Never mind! Did you SEE her? She\'s HUGE!', 'MICK: Let\'s try again tomorrow, at the same time. I\'ll try not to fall over the net.'] },
  jeanyou: { say: ['You did it! Big Jean is in the water, right in front of you. She is nearly as long as you!', 'MICK: You caught her, all by yourself! And I didn\'t touch the rod once!', 'MICK: Hold still for a photo. We\'ll keep her in the water, so she can breathe.'] },
  jeanmick: { say: ['You did it! Big Jean is in the water, right in front of you. She is nearly as long as you!', 'MICK: We caught her together! You told me when to pull, and I LISTENED!', 'MICK: Hold still for a photo. We\'ll keep her in the water, so she can breathe.'] },
  jeango: { say: ['You and Mick hold her gently until she is ready. Then she kicks her tail, and swims away.', 'MICK: Goodbye, Big Jean! Sorry I called you Jim!'] },
  jeanrod: { say: ['MICK: This is my best fishing rod. I want you to have it.', 'MICK: Now I\'m going to ring Tess, and tell her everything. No weather this time!'] },
  jeanafter: { say: ['MICK: I rang Tess. We talked about fish for two hours!', 'MICK: Then we talked about the weather. Just for fun.'] },

  /* ---------- Scout, and the bottle ---------- */
  scout: { say: ['Scout walks into your camp, turns round three times, and lies down.', 'He has brought his food bowl. Scout lives with you now!'] },
  scoutray: { say: ['RAY: Has Scout moved in with you? He did that to me, too.', 'RAY: One day he just walked in, ate my dinner and went to sleep on my bed.'] },
  bottle: { say: ['Scout has dug a big hole, and he has found something!', 'It\'s an old bottle. There is a piece of paper inside it.'] },
  mags: {
    say: ['MAGS: An old bottle! With a recipe in it! And this is FINCH\'S writing!', 'Mags is so excited that she has forgotten to breathe.'],
    ask: [['Breathe, Mags!', ['MAGS: Yes! Air! Good idea! I love air!']], ['Who is Finch?', ['MAGS: A ship\'s cook! He was the worst cook on the whole coast!']]],
    end: ['MAGS: Finch was the cook on a ship called the Wren! It sank a hundred years ago, and nobody knows where!', 'MAGS: I think this recipe is really a MAP! Every line is a clue, and the clues lead to the ship!', 'MAGS: Keep it, and follow the clues! But don\'t cook it! It sounds disgusting!']
  },
  pearls: { say: ['MAGS: The Wren was a pearling boat. Divers went down to find pearls. It was hard, and very dangerous.', 'MAGS: At first, most divers were Aboriginal and Torres Strait Islander people. Later, most came from Japan.', 'MAGS: Most old books only tell you about the captains. I want my museum to tell you about everybody!'] },

  /* ---------- the old boat (day 10 on) ---------- */
  hull: { say: ['You found an old boat! It is half full of mud, and fish are hiding under it.', 'A crab lives on the steering wheel. It waves its claws at you.'], ask: [['Sorry, Captain Crab.', ['The crab puts its claws down. You may stay.']], ['Does this boat still go?', ['The crab looks at all the mud. No. This boat does not go.']]] },
  holes: { say: ['There are holes in the bottom of the boat. They are small, round and very neat.', 'That\'s strange. Rocks don\'t make neat round holes. Did somebody DRILL them?'] },
  nev: { say: ['NEV: You found an old boat in the mangroves? I don\'t know anything about that.', 'NEV: I have never seen that boat in my life.', 'NEV: It was a very good boat. ...Oops.'] },

  /* ---------- the Creek Cup (day 16) ---------- */
  kai: { say: ['KAI: Hi! I\'m Kai. I\'m the best fisher in town. You\'ve probably heard of me.'], ask: [['Hi, Kai. I\'m {name}.', ['KAI: I know! It\'s a tiny town. We all knew your name before you got here.']], ['No, sorry.', ['KAI: Really? Wow. I\'ll have to talk louder.']]], end: ['KAI: The Creek Cup is on Day 16. It\'s a fishing contest, and I always win.', 'KAI: You should enter! Then I can beat you, too.'] },
  cupin: { say: ['JO: (megaphone) Welcome to the Creek Cup! Catch fish in the river or the creeks.', 'JO: (megaphone) You get points for big fish, and for different kinds of fish. You get points for letting fish go, too.', 'JO: (megaphone) Be back here by 4 o\'clock. The judge is the Mayor. Yes, the pelican.'] },
  cupnone: { say: ['JO: (megaphone) Third place: {name}, who didn\'t catch a fish.', 'JO: (megaphone) Second place: the Mayor. He ate somebody else\'s fish.', 'JO: (megaphone) First place: Kai!', 'KAI: You lost to a pelican! Don\'t worry. That happened to me once, too.'] },
  cupsecond: { say: ['JO: (megaphone) Third place: the Mayor. He ate the fish that came third.', 'JO: (megaphone) Second place: {name}, with {points} points!', 'JO: (megaphone) First place: Kai, with {kai} points!'], ask: [['Well done, Kai.', ['KAI: Thanks! You were pretty good, too. Don\'t tell anybody I said that.']], ['I\'ll beat you next time!', ['KAI: Ha! You can try! I\'ll save second place for you.']]] },
  cupfirst: { say: ['JO: (megaphone) Third place: the Mayor. He ate the fish that came third.', 'JO: (megaphone) Second place: Kai, with {kai} points!', 'JO: (megaphone) First place: {name}, with {points} points!'], ask: [['Good fishing, Kai.', ['KAI: Thanks. I only lost because my new hat fell over my eyes.']], ['What happened, Kai?', ['KAI: My new hat fell over my eyes! That\'s excuse number 1. I have a whole list.']]] },
  cupmissed: { say: ['KAI: You missed the Creek Cup! Don\'t worry. I\'ll tell you ALL about it.', 'KAI: First I caught a flathead. Then I caught another flathead. Then I had a drink of water.', 'KAI: Then I caught another flathead...', 'Kai talks for a very long time.'] },

  /* ---------- the turtle (day 20 on) ---------- */
  turtle: { say: ['It\'s a turtle, and she needs help! There is fishing line round her flipper. It is very tight.', 'You call Uncle Ray on the radio.', 'RAY: (radio) Don\'t pull it, kiddo! The vet is coming. Meet us here by the jetty when it gets dark.'] },
  vet: { say: ['VET: Hello, turtle. That line looks sore. Don\'t worry, I\'ll be quick.', 'VET: I need both hands to cut it. Can you hold the torch? Shine it right on her flipper.'] },
  cut: { say: ['VET: Got it! That was the last bit of line.', 'VET: She can stay with me until she is better. What shall we call her?'] },
  named: { say: ['RAY: {turtle}! That\'s a great name for a turtle.', 'VET: {turtle} is going to be fine. You held that torch very well, {name}.'] },
  lineall: { say: ['RAY: You picked up all the old fishing line! Now it can\'t hurt any more turtles.', 'RAY: Nobody drops it on purpose, kiddo. They just forget. I think half of it was mine.', 'RAY: So here\'s a bin, just for old line. Jo will pay you for every bit you put in it.'] }
};

/* what Old Mick says when he has noticed your fishing (src/game/story.js, mickSees) */
const MICK_SEES = {
  barra: ['MICK: You caught a barra! It\'s only a small one. But it\'s a real barra. Well done!'],
  jack: ['MICK: You caught a mangrove jack? Those fish fight like angry bulldogs!', 'MICK: You\'re getting good at this. I\'ll have to watch you.'],
  eighty: ['MICK: You caught a barra over 80 centimetres? That\'s going in my notebook!', 'He writes your name in it. He spells it wrong.'],
  metre: ['MICK: You caught a barra over ONE METRE? I need to sit down.', 'Mick writes your name in his notebook. He even spells it right.'],
  dry: ['MICK: Three days, and no fish? Don\'t worry. It happens to everybody.', 'MICK: I once caught nothing for a whole month. Well, I caught a cold.']
};
/* things go missing all over town, a little at a time: [first day, words]. They say it instead of the usual hello */
const GONE = { bait: [6, 'Somebody took my pencil! I only put it down for a minute.'], shed: [12, 'Have you seen my hammer? It\'s gone. And hammers can\'t walk.'] };
const KAI_SAYS = ['KAI: I nearly caught a HUGE fish today! You just missed it. Nobody else saw it, either.', 'KAI: My lucky fishing spot is a secret. It\'s over there. Oh no, now you know!', 'KAI: I could throw my line right across the river. I just don\'t want to show off.', 'KAI: You can watch me fish, if you like. You might learn something.', 'KAI: Have you seen my lucky hat? It was on my head this morning.'];
const RAY_SAYS = ['RAY: It\'s whale season! Go to the headland, and look out to sea. If a whale waves at you, wave back!'];

/* the week's one line at the top of the screen, and Finch's recipe */
const GOALS = {
  ...END_GOALS,
  scoutgone: '🐾 Follow the paw prints by Nev\'s shed',
  ray: 'Say hello to Uncle Ray', fish: 'Catch a fish, so nobody has to eat Ray\'s stew', give: 'Take your fish to Ray', couch: 'When it gets dark, sleep on Ray\'s couch',
  catch: 'Market day! Catch a fish to sell', sell: 'Market day! Sell a fish to Jo', net: 'Find the old net up the river. Low tide: {low}', rain: 'It\'s raining. Do anything you like today',
  mick: 'Say hello to Old Mick at the bait shop', log: 'Throw a LURE by the big log. Mick said not to', camp: 'Build a camp of your own. Press B', barge: 'The barge is here! Go and see what it brought'
};
const RECIPE = { t: 'Finch\'s Plain Pudding', lines: ['Take one headland.', 'Add a pinch of NORTH.', 'Wait until the tide has gone OUT.', 'Stir with my good spoon.', 'Serve on the outer edge of the plate.'], end: 'DO NOT EAT THE PUDDING. I mean it.' };
const TURTLES = ['Shelly', 'Turbo', 'Sandwich'];
const TORCH = ['VET: That\'s it. Hold the torch there.', 'VET: Nearly done...'];

/** put the names in */
const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k]);

export { KAI_MORE, CREW, CARDS, BOATS_CALLED, SCENES, MICK_SEES, GONE, KAI_SAYS, RAY_SAYS, GOALS, RECIPE, TURTLES, TORCH, fill };
