// Taking visitors fishing in your own boat. What they pay, who they are and what they say. The rules are in src/game/charter.js.
// The words follow the rules at the top of story-words.js: the plain thing first, then the joke. Standing rule: no three.js, no page.

/* how many visitors each boat has room for. A kayak has none */
const SEATS = { tinny: 1, console: 3, reefer: 5 };
/* what ONE visitor pays, in dollars: [fish they caught, pay]. No fish, no pay. (First guess 30, 60, 90, then 20% more. Caspar's tinny with 20 hp
   brings home more than 140 a trip, and one mahi-mahi sells for about 120, so that wasn't worth the time: now it is 60, 120, 180.)
   Fuel costs a lot, so if anybody catches a fish they also pay for the fuel you used (src/world/charter.js) */
const PAY = [[1, 60], [3, 120], [6, 180]];
/* what they may ask for in each boat. If they catch it they pay extra: what that kind of fish sells for at Jo's (WORTH in shop.js), so a rare one
   from far out pays far more than one from the river */
const WISH = {
  tinny: ['barra', 'jack', 'flathead', 'queenfish', 'golden', 'threadfin', 'grunter', 'coraltrout', 'mahi', 'yellowfin'],
  console: ['coraltrout', 'mackerel', 'queenfish', 'cobia', 'nannygai', 'redemperor', 'gt'],
  reefer: ['coraltrout', 'redemperor', 'cobia', 'spanish', 'mahi', 'wahoo', 'yellowfin'] };
/* from: the first day they come (Jo has time for the skipper's ticket on day 25). often: how likely on a day. wishes: the share of them who ask
   for one kind of fish. there: the hours they wait at the jetty. hours: how long they fish; driving there doesn't count. late: they want to go
   home. wait: seconds to a fish where fish bite at a rate of 1 (a good place and lure is 1.5, the wrong lure 0.2): so 4 or 5 fish, or none.
   luck: how often it is the kind they asked for, where that kind bites */
const TRIP = { from: 26, often: 0.45, wishes: 0.6, there: [6.5, 11], hours: 4, late: 18, wait: 66, luck: 0.3 };

/* who: the body (tools/people/people.mjs). hi: hello. none: they caught nothing. some: they caught fish. No he or she for anybody */
const VISITORS = [
  { id: 'gus', n: 'GUS', who: 'Gus', hi: 'I\'ve never been fishing. I\'ve been to a fish SHOP.', none: 'No fish. But I saw a very big bird! I\'ll tell everybody about the bird.', some: 'I caught a fish! It looked at me! We\'re friends now!' },
  { id: 'dot', n: 'DOT', who: 'Dot', hi: 'I\'m eighty-one. I\'ve brought a cushion and nine sandwiches.', none: 'No fish. But I ate all nine sandwiches. What a lovely day!', some: 'I caught a fish AND I ate nine sandwiches. Best day ever!' },
  { id: 'priya', n: 'PRIYA', who: 'Priya', hi: 'I drive trains all day. Today YOU can drive.', none: 'No fish. But nobody asked me when the train is coming. Lovely!', some: 'That was much more fun than driving a train!' },
  { id: 'theo', n: 'THEO', who: 'Theo', hi: 'Can I take a shark home? Mum said no, so I\'m asking you.', none: 'No fish. No shark. I\'ll tell Mum we have to come back.', some: 'I caught a fish! I called it Steve. Bye, Steve!' },
  { id: 'hank', n: 'HANK', who: 'Hank', hi: 'I told everybody at work that I\'m great at fishing. I\'m not. Please help!', none: 'No fish. I\'ll tell them at work that the fish were on holiday.', some: 'Now I really AM good at fishing! I don\'t have to lie any more!' },
  { id: 'ivy', n: 'IVY', who: 'Ivy', hi: 'I don\'t eat fish. I just want to say hello to them.', none: 'No fish came to say hello. They must be shy. I\'m shy, too.', some: 'I said hello to a fish! Then it swam home. It was so polite!' },
  { id: 'otto', n: 'OTTO', who: 'Otto', hi: 'I bought a new hat, new boots and a new rod. Which one is the rod?', none: 'No fish. But my new hat is still very clean!', some: 'I caught a fish! It must be the hat.' },
  { id: 'marge', n: 'MARGE', who: 'Marge', hi: 'I sing when I\'m happy. I\'m sorry. It is VERY loud.', none: 'No fish. I think I sang too loudly.', some: 'I caught a fish, so I sang it a song! It swam away very fast.' }
];
/* {fish}: what they would love to catch, with a or an */
const WORDS = {
  wish: 'I\'d love to catch {fish}! I\'ll pay ${extra} extra if I do.', any: 'I don\'t mind what I catch. Any fish will do!',
  friends: 'My {n} friends are coming too. They\'re still buying pies!', label: 'Talk to the visitor', kayak: 'I\'d love to go fishing! But your kayak only has room for you.', ticket: 'You need a skipper\'s ticket to take me out. Jo can give you the test.',
  noboat: 'I\'d love to go fishing! Bring a boat with a spare seat, and I\'ll pay you.', ask: 'Take them fishing?', yes: 'Hop in!', no: 'Not today',
  go: 'Find a good place, then stop the boat. They fish with the <b>same lure as you</b>.', caught: '{name} caught {fish}! It goes back in the water.', help: 'HELP! It\'s HUGE! You take the rod!', lost: 'Wow! Did you SEE it? That was amazing!',
  slow: 'Nothing is biting here. Try another <b>place</b> or another <b>lure</b>.', done: 'Time to go home! Take your visitors back to the <b>jetty</b>.', late: 'It got late, so Jo took your visitors home in her boat.'
};
export { SEATS, PAY, WISH, TRIP, VISITORS, WORDS };
