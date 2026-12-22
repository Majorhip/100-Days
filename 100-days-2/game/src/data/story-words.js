// What people say in the stories. "WHO: words" is somebody talking; a line without a name is what you see.
// The rules for words (STORIES.md, and tests/unit/story.test.js checks them): Caspar reads slowly, so one box is one
// or two short sentences, and a scene is a few boxes. {name} is the player, who is never "he" or "she".
// ask: two answers, a sensible one and a cheeky one. Both are fine; each has its own reply.
// STORIES.md is full of spoilers: nothing from the chapters that aren't made yet belongs in here.
// Standing rule: no three.js, no page.

const SCENES = {
  /* ---------- day 1 ---------- */
  boat: { say: ['JO: End of the line. Got your bag? Got your sandwich?'] },
  thief: { say: ['JO: Had your sandwich.', 'JO: That\'s the Mayor.'], ask: [['He\'s the WHAT?', ['JO: The Mayor. Nobody else wanted the job.']], ['Can I vote?', ['JO: You can try. He eats the ballot papers.']]] },
  bye: { say: ['JO: That\'s your Uncle Ray, at the other end. He\'s waving at the wrong boat.'] },
  ray: {
    say: ['RAY: Kiddo! You\'re here! You\'ve grown! Or I\'ve shrunk.', 'RAY: I packed you a lunch. Then Scout packed it somewhere else.', 'RAY: This was my dad\'s fishing rod. It\'s yours now. It squeaks when it\'s happy.'],
    ask: [['Thanks, Ray.', ['RAY: Look after it. It looked after us.']], ['What if it\'s sad?', ['RAY: It squeaks then, too.']]]
  },
  stew: { say: ['RAY: I\'m cooking stew tonight.', 'RAY: Unless somebody catches a fish...', 'Scout looks at you. Scout has had the stew before.'] },
  dinner: { say: ['RAY: A fish! I\'ll put the stew away. It can be soup tomorrow.', 'You cook it on Ray\'s barbecue. It is very good.', 'RAY: It\'s not even black! How did you DO that?'] },
  couch: { say: ['RAY: You can have the couch. Scout\'s on it. You can have some of the couch.'] },
  beat: { say: ['JO: Yes, I got here first. No, I won\'t tell you how.'] },
  market: 'You caught this? With that rod? Hm. Hm is good.',
  forecast: { say: ['RAY: (weather voice) Good morning, coast! Today: wet.', 'RAY: (weather voice) Tonight: also wet. Tomorrow: ask me tomorrow.', 'RAY: I nearly went on the telly, you know. They said no.'] },
  week: { say: ['JO: One kayak. Four hundred and fifty dollars.', 'JO: I could do you a discount. I won\'t. But I could.'], ask: [['I\'ll save up.', ['JO: Good. Nev has it in the shed till then.']], ['Is it magic?', ['JO: It floats. For a boat, that\'s magic enough.']]] },
  weekown: { say: ['JO: Look at that. Same as yours.', 'JO: Yours has seen things.'] },

  /* ---------- the ghost net (day 3 on) ---------- */
  net: { say: ['RAY: There she is. Small shark. Big feelings.', 'RAY: I hold the net. You cut it. When she kicks, WAIT.'] },
  free: { say: ['RAY: Easy, Susan. Off you go.', 'Susan goes. She takes Ray\'s hat with her.'], ask: [['Shall I get it back?', ['RAY: Let her keep it. She\'s had a bad day.']], ['It suits her.', ['RAY: It does, too. Better than it suited me.']]] },
  netend: { say: ['RAY: Good thing I always carry a spare hat.', 'RAY: A net like that falls off a boat, and it goes on fishing. For years. All by itself.', 'RAY: Not this one, though. Good work, kiddo.'] },
  netwait: { say: ['RAY: That net is up the river bank. You can only walk there at low tide.', 'RAY: Low tide today is at {low}. No hurry. The tide does it again tomorrow.'] },

  /* ---------- the river legend (day 5 on) ---------- */
  mick: { say: ['MICK: You\'re the one staying with Ray. I can smell the stew.', 'MICK: Fish where you like. But not by the big log, up the river.', 'MICK: Just follow the bank. You can\'t miss it. So miss it.'] },
  strike: { say: ['You are very wet. Your lure is gone.', 'Under the log, something burps.'] },
  jim: {
    say: ['MICK: You\'re wet.', 'MICK: You went to the log.'],
    ask: [['It was ENORMOUS!', ['MICK: He is, isn\'t he? Oh, that\'s wonderful!']], ['What log?', ['MICK: There\'s a bit of it in your hair.']]],
    end: ['MICK: Thirty years. Four rods. One marriage, nearly. And he takes YOUR lure!', 'MICK: Big Jim, I call him. He\'s laughing at the both of us now.', 'MICK: Here. Have one of mine. You\'ll need a better line, too.']
  },
  jimbait: { say: ['MICK: He won\'t eat prawns. Tried it. Eleven years of prawns.', 'MICK: Not that I\'d know. Because we don\'t fish there.'] },

  /* ---------- Scout, and the bottle ---------- */
  scout: { say: ['Scout walks in, turns round three times, and lies down.', 'He has brought his bowl. He is staying.'] },
  scoutray: { say: ['RAY: Scout moved in with you? He does that.', 'RAY: He moved in with me, once. I had a cat at the time.'] },
  bottle: { say: ['Scout has dug up your bait. He is still digging.', 'It\'s a bottle! There is paper inside it.'] },
  mags: {
    say: ['MAGS: Oh! Oh, that\'s, is that, where did you, that\'s FINCH\'S writing!', 'Mags has forgotten to breathe.'],
    ask: [['Breathe, Mags.', ['MAGS: Yes! Air! Thank you! Lovely stuff!']], ['Who\'s Finch?', ['MAGS: The cook! The worst cook on the whole coast!']]],
    end: ['MAGS: Finch cooked on the Wren! She was a pearling boat, and she sank out there, and nobody knows where!', 'MAGS: So it\'s a map AND a recipe! And both of them are TERRIBLE!', 'MAGS: Keep it! Read it! Don\'t cook it!']
  },
  pearls: { say: ['MAGS: Pearling was hard, and it was dangerous.', 'MAGS: The divers came from all over. A lot of them were Aboriginal and Torres Strait Islander people.', 'MAGS: The books mostly write down who owned the boats. I think that\'s the wrong way round.'] },

  /* ---------- the old boat (day 10 on) ---------- */
  hull: { say: ['An old boat, half sunk. The fish love it here.', 'There is a crab in the steering wheel. It does not want visitors.'], ask: [['Sorry, Captain.', ['The crab thinks about it. The crab lets you stay.']], ['Does this thing go?', ['The crab holds up a claw. That is a no.']]] },
  holes: { say: ['There are holes along the bottom. Small, round, neat ones.', 'That\'s funny. Rocks don\'t make neat holes.'] },
  nev: { say: ['NEV: What boat?', 'NEV: Never seen it.', 'NEV: It was a good boat.'] },

  /* ---------- the Creek Cup (day 16) ---------- */
  kai: { say: ['KAI: I\'m Kai. You\'ve probably heard of me.'], ask: [['Hi, Kai. I\'m {name}.', ['KAI: I know. Everybody knows. It\'s a very small town.']], ['No. Should I have?', ['KAI: Wow. OK. You must be really new.']]], end: ['KAI: It\'s the Creek Cup on Saturday. Day 16. I win it. That\'s sort of my thing.', 'KAI: I\'d give you a head start, but then I\'d have to wait for you at the end.'] },
  cupin: { say: ['JO: (megaphone) The Creek Cup is on. River fish and creek fish only.', 'JO: (megaphone) Big ones score more. New kinds score more. Letting them go scores more.', 'JO: (megaphone) Be back by four. The Mayor is the judge. Don\'t ask.'] },
  cupnone: { say: ['JO: (megaphone) Third: the one who caught nothing.', 'JO: (megaphone) Second: the Mayor. He ate somebody else\'s fish.', 'JO: (megaphone) First: Kai.', 'KAI: You were robbed by a pelican. That\'s number 6 on my list.'] },
  cupsecond: { say: ['JO: (megaphone) Third: the Mayor. He ate the fish that came third.', 'JO: (megaphone) Second: {name}, with {points} points.', 'JO: (megaphone) First: Kai, with {kai}.'], ask: [['Well done, Kai.', ['KAI: Thanks! I mean, I know.']], ['I\'ll get you next time.', ['KAI: You can have second again. I\'ll save it for you.']]] },
  cupfirst: { say: ['JO: (megaphone) Third: the Mayor. He ate the fish that came third.', 'JO: (megaphone) Second: Kai, with {kai} points.', 'JO: (megaphone) First: {name}, with {points}.'], ask: [['Good fishing, Kai.', ['KAI: Number 1: I had a new hat.']], ['What happened?', ['KAI: Number 1: I had a new hat. It took over.']]] },
  cupmissed: { say: ['KAI: You missed the Creek Cup! So I\'ll tell you all of it.', 'KAI: First I caught a flathead. Then I caught another flathead. Then I nearly caught a flathead.', 'KAI: Then it was lunch. So anyway, that\'s ten past seven...', 'It goes on for quite a long time.'] },

  /* ---------- the turtle (day 20 on) ---------- */
  turtle: { say: ['A turtle! She is floating on her side.', 'There is fishing line round her flipper. It\'s very tight.', 'RAY: (radio) Don\'t pull it, kiddo. The vet is coming on the ferry. Meet us there when it gets dark.'] },
  vet: { say: ['VET: Hello, you. Oh, that\'s nasty. I\'ll be quick.', 'VET: I need two hands. Can you hold the torch? Right on her flipper.'] },
  cut: { say: ['VET: Got it! That\'s the last bit.', 'VET: She\'ll stay with me till she\'s better. She needs a name for the form.'] },
  named: { say: ['RAY: {turtle}! That\'s a good name. She looks like a {turtle}.', 'VET: {turtle} it is. You held that torch very well, {name}.'] },
  lineall: { say: ['RAY: That\'s the lot. Nobody did it on purpose, kiddo. That\'s the trouble with it.', 'RAY: Half of this is mine, anyway. I tie a terrible knot.', 'RAY: I\'ll put a bin here for old line. Jo pays for it. She says it\'s for the string.'] }
};

/* what Old Mick says when he has noticed your fishing (src/game/story.js, mickSees) */
const MICK_SEES = {
  barra: ['MICK: That\'s a barra, that was. A small one. But it\'s a barra.'],
  jack: ['MICK: You stopped a jack? Hm. Then maybe.', 'MICK: Maybe nothing. I didn\'t say anything.'],
  eighty: ['MICK: Over eighty? I\'ll put that in my notebook.', 'He writes your name in it. He spells it wrong.'],
  metre: ['Mick doesn\'t say anything. He puts the kettle on.', 'Your name is in the notebook. It is spelled right.'],
  dry: ['MICK: Three days and not one fish? Good.', 'MICK: Now you\'re fishing.']
};
/* things go missing all over town, a little at a time: [first day, words]. They say it instead of the usual hello */
const GONE = { bait: [6, 'Somebody\'s had my pencil. I only put it down for a year.'], shed: [12, 'My mallet\'s gone. It didn\'t walk. Mallets don\'t.'] };
const KAI_SAYS = ['KAI: I let that last one go. On purpose. Before I caught it.', 'KAI: This isn\'t my lucky spot. My lucky spot is a secret. It\'s over there.', 'KAI: I could cast right across the river. I just don\'t want to show off.', 'KAI: You can watch, if you like. Lots of people would.', 'KAI: Have you seen my lucky hat? It was on my head.'];
const RAY_SAYS = ['RAY: Whale season. If one waves at you, wave back. It\'s only polite.'];

/* the week's one line at the top of the screen, and Finch's recipe */
const GOALS = {
  ray: 'Say hello to Uncle Ray', fish: 'Catch a fish, so nobody has to eat Ray\'s stew', give: 'Take your fish to Ray', couch: 'When it gets dark, sleep on Ray\'s couch',
  catch: 'Market day! Catch a fish to sell', sell: 'Market day! Sell a fish to Jo', net: 'Low tide is at {low}. Find the net upriver', rain: 'A rainy day. There is nothing you have to do',
  mick: 'Say hello to Old Mick at the bait shop', log: 'Throw a LURE by the big log. Mick said not to', camp: 'Build a camp of your own. Press B', barge: 'The barge is in. Go and see what it has brought'
};
const RECIPE = { t: 'Finch\'s Plain Pudding', lines: ['Take one headland, well salted.', 'Add a pinch of north.', 'Leave to stand until the tide has gone out.', 'Stir with my good spoon.', 'Serve far out, on the edge of the plate.'], end: 'DO NOT EAT THE PUDDING. I mean it.' };
const TURTLES = ['Shelly', 'Turbo', 'Sandwich'];
const TORCH = ['VET: That\'s it. Hold it there.', 'VET: Nearly...'];

/** put the names in */
const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k]);

export { SCENES, MICK_SEES, GONE, KAI_SAYS, RAY_SAYS, GOALS, RECIPE, TURTLES, TORCH, fill };
