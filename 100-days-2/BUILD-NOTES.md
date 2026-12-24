# 100 Days 2: build notes

Claude's working notes, one section per step of [PLAN.md](PLAN.md) section 14. Nobody has to read these.
No story in here: that stays in STORIES.md.

## Step 2: the big rough map, the tide and one boat

**The question:** does a map 11 times bigger run smoothly on this PC? If not, find out now.

### Pass marks

Measured with `node tools/perf.mjs` in the new game, on this PC, with other programs closed.

| Level | A frame may take | That is |
|---|---|---|
| Low | 17 ms | 60 a second |
| Medium | 25 ms | 40 a second |
| High | 33 ms | 30 a second |
| Any level | no more than 25% over the empty beach of step 1 | |

Also: start-up no more than 5 s longer than step 1, and no page errors.

### The map

2,400 m across, a height every 3 m (801 × 801). x runs west to east, z north to south, 0 in the middle.
The layout is in `src/data/coast.js`: a list of rivers, islands and reefs that is easy to move about.

| Part | How it's made for now |
|---|---|
| Hills in the west, up to about 110 m | noise, thick forest |
| Creek and river at sea level | cut along a line of points, wider and deeper towards the mouth |
| Estuary | flats between low and high tide, with mangroves and side creeks |
| Beach, headland, jetty | gentle slope of 7 cm a metre, so 2 m of tide moves the water's edge about 30 m |
| Three inshore islands | round hills with a reef flat that nearly dries at a very low tide |
| Outer reef | a broken line of shallows in the far east, with one sand cay |

Not yet: fresh water above sea level, waterfalls, coral, the town. Those are steps 5, 6 and 10.

### Keeping it fast

- **Ground:** 25 × 25 squares of 96 m. Each is drawn at one of four levels of detail, by distance. A skirt round
  each square hides the cracks. Squares that are deep under water aren't drawn at all.
- **Trees:** kept in the same squares, so only squares in view are looked at. Far trees stop at a distance set
  by the graphics level, and shrink over the last part so they don't pop.
- **Sea:** one flat sheet that follows the player.

### The tide

`src/game/tide.js`, pure rules. Three waves added together:

| Wave | Height | Length | What it does |
|---|---|---|---|
| Moon | 0.80 m | 12.42 h | two highs and two lows a day, about 50 minutes later each day |
| Sun | 0.42 m | 12 h | in step with the moon every 14.8 days: big tides, then small ones |
| Daily | 0.20 m | 24.84 h | one high of the day is higher than the other |

So the range is about 2.8 m at most and 0.8 m at least. Cairns' published range is 3.57 m
([Maritime Safety Queensland](https://msq.qld.gov.au/Tides/King-tides)); ours is smaller and simplified on purpose.
The tide comes from the day and the hour alone, so nothing about it needs saving. Height 0 is the average sea.

**Everything that asked "is this under water?" compared with 0. All of it now asks for the sea level.**

### The boat

`src/game/boat.js`, pure rules; `src/data/boats.js`, the numbers.

- **Speed:** thrust against drag, worked out so that full throttle settles at the speed in PLAN.md section 7.
- **The hump:** drag is worst at about half the "Froude number" (3 m/s for a 3.7 m boat), where the bow rides up.
  Past it the boat planes, levels out and drag drops. The 4 hp only just gets over it; the 20 hp jumps over.
- **Steering:** an outboard steers by pushing the back sideways, so with no throttle it hardly steers.
- **Sliding:** the boat keeps going the old way for a moment in a turn, and leans in.
- **Shallows:** it needs 0.35 m of water. Hit the bottom and it stops. If the tide goes out it is left dry; you can
  push it back.
- **For trying out only:** a key swaps the motor (4, 8, 15, 20 hp). Buying them is step 5; fuel is step 5 too.

### Order

1. sea level in one place, tide rules, tests
2. the coast's shape, ground in squares, trees in squares
3. map screen, start, jetty
4. boat rules, tests, model, driving
5. browser tests, frame times, screenshots

### What came of it

**Fast enough on the beach and water; the forest is a little over the marks.** Milliseconds a frame, 1600 × 900, this PC:

| Level | Mark | Start | Forest at the end of step 2 | Forest after step 4 |
|---|---|---|---|---|
| Low | 17 | 15 | 17.3 | 18.2 |
| Medium | 25 | 23 | 25.7 | 27 to 28 |
| High | 33 | 29 to 30 | 34.4 | 38 to 39 |

- Part of the last column is the PC itself: step 1's untouched build also went from 28.5 to 31.4 ms on High in the same
  hour, though not on Medium (22.9 and 22.8). Taking out the two later changes that touch the forest (the reed fix, the
  grass colour) made it no faster.
- Start-up is about 10 s, against 7 s for step 1. The limit was 5 s longer.
- What helped most: the ground drops its fine textures between 35 and 60 m away.
- **To do in step 6,** when the creek and river are made properly: thinner forest in the distance.

## Step 3: the fight

**The question:** do eight fish feel different with one button?

### What the fish do (`src/game/fight.js`, numbers in `src/data/fish.js`)

| The fish | What you should do | Who does it most |
|---|---|---|
| runs | let go; the reel slips | GT, whiting |
| jumps | let go while it's in the air (the line comes up 0.3 s before, as a warning) | barra, queenfish |
| dives for the snags | hold on | jack, coral trout |
| lies like a dead weight | reel gently | flathead |
| shakes its head | short pulls | several |
| rests | reel hard | all |

- **Leaning the rod** (A and D) away from the fish turns it sooner. It helps; you never need it.
- **Pull** is the fish's weight and vigour against the line's strength. On the wrong line a jack or GT can't be held.
- **Weights** come from length³ with a factor for each fish. My own approximations, good to look at, not science.
- **Tested with simulated players** who react late by a set time. Lands on the right line, share out of 100:

| | 0.45 s late, Normal | 0.75 s late, Normal | 0.75 s late, Easy | 0.45 s late, Hard |
|---|---|---|---|---|
| Whiting, flathead | 100 | 100 | 100 | 100 |
| Jungle perch | 100 | 92 | 100 | 100 |
| Barra | 100 | 50 | 98 | 100 |
| Queenfish | 100 | 52 | 97 | 100 |
| Jack, GT, coral trout | 100 | 100 | 100 | 100 |

  Somebody who never lets go of a jumping barra lands almost none.
- **The first try was a brick wall:** 0.45 s late landed everything, 0.75 s late landed no jack, trout or barra, and Hard
  could not be won at all. Averages hid it. There is now a test for every fish at every level.

### Lures and line

Each lure has its own rhythm (`src/game/lure.js`): popper *tap, tap*; minnow *twitch-twitch, wait*; plastic *hop and
sink*; slug *flat out*; spinner *wind and flutter*. Fish follow a lure that looks alive. Light line casts further and
shy fish can't see it; heavy line holds big fish near snags.

What I read for it: drag of about a quarter to a third of the line's strength
([Shimano](https://fish.shimano.com/en-AU/content/c/Articles/how-to/playing-fish.html)); flathead take a plastic as it
sinks ([Tackle Tactics](https://www.tackletactics.com.au/blogs/learn-to-fish/flathead-fundamentals-how-to-catch-flathead-on-soft-plastics));
queenfish lose interest if the lure slows ([Ryan Moody](https://ryanmoodyfishing.com/queenfish-love-or-hate-them));
jacks live in snags ([NT Government](https://nt.gov.au/marine/recreational-fishing/fish-species/mangrove-jack)); jungle perch
are bold but wary ([Daiwa](https://daiwafishing.com.au/blogs/news/how-to-catch-jungle-perch)). Letting go when a fish
jumps is common advice, but I found no source to point to.

### Numbers that changed

| What | Was | Now | Why |
|---|---|---|---|
| Longest cast | 18 m | 22 m (25 light line, 19 heavy) | bigger water; line choice should matter |
| Raw fish from a catch | fixed for each kind | 1 to 6, by weight | a 10 kg fish should feed you longer |
| Start | no rod | rod and all tackle, bait never runs out | only while the game is being made |

The empty hand looked like a claw, so it stays out of sight until it reaches for something. It has since been modelled again:
see "The arms".

## Step 4: the clock

| What | Was | Now | Why |
|---|---|---|---|
| A day | 8 minutes | 20 minutes | time for a tide to turn while you fish |
| When you can sleep | after 7 pm | when rest is under 70, about 12 h after a full sleep | night fishing |
| Rest | none | 2.5 an hour awake; 8 h in a bed fills it, 10 h under a lean-to, 12.5 h on the ground | |
| Under 30, under 10, at 0 | | yawns and slower reeling; blurry edges and no healing; you sleep where you stand | it slows you, it never takes anything |
| Warmth | a meter that could kill you | gone | these are the tropics |
| Midday sun, 11 to 3 | desert ×2 thirst | ×1.3 in the hot months, ×1.2 on the water, none in shade | |

Rates are still per game hour, so hunger and thirst are the same per day and 2.5 times slower by the real clock.

### The season (`src/game/season.js`)

| | Day 1 to 30 | 31 to 60 | 61 to 90 | 91 to 100 |
|---|---|---|---|---|
| Noon, midnight | 26°, 17° | 32°, 24° | 31°, 25° | 30°, 25° |
| Barra bites (also depends on how warm the water is: see "How the fish behave") | ×0.55 | ×1.0 | ×1.5 | ×2.0 |
| Biggest barra | 78 cm | 92 cm | 112 cm | 125 cm |
| Weather | dry | afternoon storms | rain most days | the big wet |

These are the middle of each stage; it changes a little every day. The grass goes from straw to green. Barra bite
×1.35 for two days after a storm. Nothing is ever closed.

### Not built yet

Whether 20 minutes a day *feels* right needs a person to play it.

## Step 5: the town and money

One street down to the jetty: Jo's co-op, Old Mick's bait shop, Nev's shed, Ray's ranger station, Mags' museum. Where
things are is in `src/data/town.js`; prices are in `src/data/shop.js`; the rules are `src/game/money.js`, `esky.js` and
`ranger.js`; what happens when you click is `src/player/purse.js`. The people are made by `tools/people/people.mjs`
(run it again after changing a face), on the skeleton of game 1's Man.

### How it works

- **You start with** $20, 12 prawns, 2 soft plastics, a medium line, a small esky with 12 hours of ice, and no boat.
- **A kept fish goes in the esky** whole. Without ice it's off after 30 hours; on ice it ages five times slower. `K`
  opens the esky, where you can clean a fish to cook.
- **Prices** move up to a fifth each way from day to day. Each fish of a kind you sell takes 5% off the next, and
  just over half of that is left the next day. An order on the board every fourth day pays half as much again.
- **Ray** looks in your esky every few days when you are in town. Wrong-size fish are taken; $50, then $100. Half on
  Easy, double on Hard. He keeps count of how honest you are, for his story later.
- **You can't get stuck.** With no bait, no lures and no money, Old Mick gives you six prawns. With no fuel you can
  paddle by hand, or Jo tows you for $40 or whatever you have.

### Numbers that changed

| What | Was | Now | Why |
|---|---|---|---|
| Fish prices, first guess to now: whiting, flathead, jungle perch | $7, 13, 12 | $12, 28, 20 | with the first guess a usual player got the kayak on day 25 and the tinny on day 58 |
| barra, jack, GT, queenfish, coral trout | $24, 20, 16, 15, 30 | $55, 46, 48, 42, 85 | the same |
| Off the price for each one sold | 7% | 5% | selling a good morning's catch felt like a punishment |
| Lures and bait | never ran out | counted: a bite eats a prawn, a snapped line takes the lure | so Old Mick has a job |
| Kayak's drag | climbed its bow wave like the tinny, 2.6 m/s | cuts through it, 4 m/s as planned | kayaks are slim |

### When you could have what (`tests/unit/money-player.js`, 10 made-up players of each kind)

| | Plan | Casual | Usual | Keen |
|---|---|---|---|---|
| Kayak | day 10 | 14 | 8 | 5 |
| Tinny, 4 hp | 18 | 33 | 22 | 12 |
| 8 hp | 25 | 43 | 26 | 25 (the ticket) |
| 15 hp | 29 | 68 | 39 | 25 |
| 20 hp | 36 | 91 | 53 | 30 |

A usual player makes $58 a day on foot, $82 with the kayak and $140 with the tinny: less than the plan's $150 and $220.
I left it there because crab pots, comps and ranger jobs come later and pay too. **Check it again in those steps.**
Over 40 days, moving about earns a third more than standing on the beach. In the first ten, on foot, it earns no more.

### Speed

Milliseconds a frame with `tools/perf.mjs`, before far people stopped casting shadows (that saved 1 to 2 ms on Medium in
a separate check): the town is a little over the marks on Low.

| | Mark | Start | Town | Forest |
|---|---|---|---|---|
| Low | 17 | 15 | 18.5 | 18.4 |
| Medium | 25 | 22.9 | 25.4 | 27.7 |
| High | 33 | 32.5 | 31 | 38.6 |

Start-up is still about 10 s. The town adds about 1 MB to the file: 10.3 MB.

### Not built yet

Trading in a boat, better prices from being liked, the Thursday barge. Trees moved to make room for the town, so a test
save from steps 1 to 4 can show different plants picked. Old saves with a boat keep it as their own tinny.

## Step 6: the creek, the river, the beach and the boats

The country made properly, so that days 1 to 20 are worth playing without a story.

### What is there now

- **The rainforest creek** climbs from the river in clear pools, one step above another, to an 11 m waterfall. There is
  a way up beside it on foot, and a hidden pool at the top. Its water stands above the sea and doesn't follow the tide
  (`rise` in `src/data/coast.js`, `pondAt` in `src/world/terrain.js`, drawn by `src/gfx/creek.js`).
- **The river** has a deep hole, an old camp beside it, sunken logs, and three rock bars. At low tide you can wade over a
  bar; boats go through the gap near one side.
- **The beach** has gutters (deeper channels) and driftwood. **The headland** has a hill with a bench, where the view fills in
  the map, and a flat rock shelf with eight rockpools that only show at low tide.
- **Rockpools** give 3 to 5 baits a tide and one of eight creatures to meet. **Three old tackle tins** are hidden in hard
  places.
- **Good water:** the waterfall pool, the hole, logs, bars, gutters and the edge of the shelf bring bites 1.25 to 1.5
  times as often. The game says why, once.
- **Four more fish,** 12 in all: sooty grunter, long-finned eel, tarpon and school mackerel. Mackerel teeth cut light line.

### The boats

- A kayak only carries the small esky (12 kg), even if you own the big one.
- **Fixed: boats stuck to things.** Touching a log or a post used to take away 70% of the speed every frame, so you could sit
  against one for ever. Now they glance off and slide along.
- Neither boat can leave the tidal water. The creek's first step stops them.

### Numbers that changed

| What | Was | Now | Why |
|---|---|---|---|
| A fish after 45 seconds of fighting | as strong as ever | tires, down to 45% of its pull at 110 s | a trevally on medium line could go on for over 200 s: 11 fights in 60 |
| Tarpon (new), its first move | a jump at once | a run, then the jump | slower players had no warning, and on Easy lost half of them |
| Kayak trips in the money test | 3 hours, there and back | measured: mangroves 3.6, headland 8, creek 8.5 | it was a guess, and wrong |
| Trees drawn in full detail at once, Low to Ultra | no limit | 10, 14, 22, 80 of a kind | speed in the rainforest |
| Shadows | redrawn every frame | every second frame | 5 ms in the forest |

### Days 1 to 20, played by a script (`tests/browser/twenty.test.js`)

It uses the real game, half a second late on every bite, and misses one bite in five. It builds a lean-to on day 1, sleeps in
it each night, eats, sells, and never blacks out. The day by day log goes to `tests/shots/twenty.txt`.

- It has the kayak on day 4 or 5 and the money for a tinny and motor by about day 18. It never dawdles or gets lost,
  so **a real player will be slower.** The money test's usual player gets the kayak on days 6 to 11, and the tinny on days
  19 to 26.
- **By kayak, the creek and the headland are whole-day trips:** about 3½ real minutes each way. The deep hole is over 4.
  Leave at first light, or camp there. If it feels too long when somebody plays it, the paddling speed is the thing to change.
- By tinny (4 hp), the reef and back takes 6 to 7 game hours and 14 of the 25 litres.
- The biggest trevally (130 cm) snap even heavy line within seconds. That was so before this step.

### Speed

Milliseconds a frame with `tools/perf.mjs`. Another program was using some of the PC for the last column, and the start, which
hardly changed, measured about 8% slower with it.

| | Mark | Start | Town | Forest | Creek (new) |
|---|---|---|---|---|---|
| Low | 17 | 15.1 | 16.4 | 17.7 | not measured |
| Medium | 25 | 22.4 | 24.4 | 26.4 | 27.9 |
| High | 33 | 28.7 | 31.2 | 35.5 | 37.9 |

**The rainforest is still over the marks on Medium and High.** The cost is spread evenly, so there is no one thing left to fix;
the game turns its own graphics down a level if it runs slowly. Start-up is about 12 s (10.6 before the new country).

### Not built yet

Trading in boats, the Thursday barge, and touch controls for fishing and the shops have not been tried on a phone or tablet.

## After step 6: the trees, and the fight's arrows (Simon's play test)

Simon played it and said it plays well, but the A and D hints in a fight were unclear, the mangroves looked weird, and there
are no oaks in Cairns.

### The trees

Every oak, and the oak-shaped mangroves and rainforest trees, are gone. In their place is what grows on that coast:

| Where | What | In the game |
|---|---|---|
| Back of the beach | Casuarina (beach she-oak), beauty leaf, pandanus, coconut palm | casuarina gives wood; the rest are left alone |
| Low, damp ground | Weeping paperbark: thick white bark, hanging leaves | gives wood |
| Dry bush and hills | Moreton Bay ash: a gum with a dark, cracked "stocking" and a smooth white trunk | gives wood |
| Mud, lower | Stilt mangrove, on arching roots | protected |
| Mud, higher | Grey mangrove, with pencil roots round it | protected |
| Rainforest | Tall buttressed trees with vines and basket ferns, strangler figs, king palms, fan palms, tree ferns, young trees, ferns | left alone |

- **Sources:** the Queensland regional ecosystem descriptions 7.2.3, 7.2.4 and 7.2.7 (beach ridges and foredunes), the JCU
  campus plant pages, WetlandInfo on mangroves, and the Daintree park pages.
- **They are about half their real height.** A real paperbark is 20 m. At full size you would only ever see trunks.
- **How they are made:** `tools/nature/textures.mjs` draws the leaves and bark, `tools/nature/trees.py` builds the shapes in
  Blender, and `tools/nature/build.sh` runs both (about a minute). Nothing was downloaded.
- **Where they go:** `placeNodes()` in `src/world/nodes.js`. How bright they are, near and far: `FAR` in `src/gfx/nature.js`.
- Old saves load, but anything picked or cut down has grown back (`MAP_VERSION` is now 3).
- Far hills are blue now, not white, and the white foam no longer lies on the mudflats, where it looked like snow.

### Numbers that changed

| What | Was | Now | Why |
|---|---|---|---|
| Trees you can chop | 15,000 oaks | 13,020 (9,000 ash, 3,400 paperbark, 620 casuarina) | The new ones have wider crowns. Each still gives 5 wood and 2 sticks for 6 chops |
| Mangroves | 2,600 | 3,100 (2,100 stilt, 1,000 grey) | To close up the edge of the creeks |
| Rainforest trees | 4,300 | 5,730, with 800 king palms, 520 tree ferns and 3,200 young trees under them | It looked like a park, not a rainforest |
| Trees drawn in detail | 10/14/22/80 of each kind | a share of that for each kind (`SHARE` in `cull.js`) | More kinds stand together now |

### The fight

- When a fish runs or dives, one **big arrow** shows which way to lean, with the key on it. It goes green when you do, red if
  you lean the wrong way. The left and right arrow keys lean too (in a fight they no longer turn your head).
- Under what the fish is doing there is now one big word: **HOLD**, **LET GO** or **SHORT PULLS**.
- The rules and numbers of the fight are the same.

### Text for a slow reader

**Caspar reads slowly** (Simon). This is a rule for everything still to be built, the stories above all:

- **How long:** `readSecs()` in `src/game/reading.js` decides: 2 seconds to notice a message, then 0.65 seconds a word (about
  90 words a minute), never under 4 seconds. A caller can ask for longer, never for less.
- **Anything he must read before going on is a lesson** (`lesson()` in `src/ui/tips.js`): a big card, two to four short
  sentences, and the game stands still until he clicks. The first second doesn't count, in case he is still holding the button.
- **Nothing to read with his hands full.** While a fish is on, messages at the side are hidden and their clocks stop. They
  come one at a time, and wait while a panel is open.
- **A caught fish stays up until he chooses.** It used to swim off by itself after 60 seconds.
- **Bigger and darker:** messages 14 to 20 px, the line in the middle 18 to 23, people talking 20 to 26, shop and craft
  descriptions 12 to 16, all on nearly solid backgrounds.
- **Things you don't have yet are easier to read** in the tackle box, the shops and the journal: 50% faded, now about 22%.
- **The fish book** has wider cards and bigger text (15 to 17 px), one fact to a line. The big DAY banner hides behind open panels.
- The tests turn lessons off (`R.noLessons`), except the test about them.

### The arms

The old hands were solid blocks with stiff fingers on straight sleeves. Both arms are now one new model with bones: upper arm,
elbow, forearm that twists, wrist, and three joints in every finger. The left arm is the right one in a mirror.

- **The model** is made by `sh tools/arms/make.sh` (Blender) into `assets/arms/`. `node tools/arms/look.mjs <folder>` photographs it by itself.
- **`src/models/limb.js` bends it.** Say where the hand is and which way it is turned; the elbow, twist and shoulder follow. `closeRound`
  closes the fingers round a handle of any thickness until they touch it.
- **`src/player/arms.js` gives each arm a job** every frame (`poseArms`): hold a tool, turn the reel, hold up a fish, paddle, swim,
  push the boat, reach. Between jobs the hands travel, they never jump. **A new movement is one more job there.**
- **`src/player/viewmodel.js` moves the tool** and the hands follow it. A chop goes back first, then down hard; it still hits at 0.45 of the swing.
- **The reel turns.** Its handle is cut off the rod model and put on the left side, where the left hand holds it (`crank()` in `nature.js`).
- **A fish you hold up is nearer** and turns less from side to side, so that both hands stay under it (`holdUp()` in `src/player/fishing.js`).

### Paddling and swimming take both hands

- The kayak paddled backwards: the blade in the water went from back to front. Now it goes in at the front and comes back past
  you, backwards when you back up, and on the other side when you turn.
- **Your own two hands hold the paddle** (`src/player/arms.js`). Choose the rod and the paddle lies on the deck; paddle, and
  the rod goes away. With a line in the water you can't paddle until you reel in.
- **You can't fish, or hold anything, while you swim.** What you held comes back when you can stand. Drifting out of your
  depth with a line out drops it.

### Checks that changed

- The 20-day robot may now have the kayak from day 2 (it was day 4). Two other runs of the first six days got it on day 4, as
  before; one very good second day at the river can do it sooner. Try others with
  `SEED=5 DAYS=6`.
- It slows the tinny down before it stops, as the game teaches. It used to slide up the river bank and get stuck there as the
  tide fell. (You can drive off again.)

### Speed

Milliseconds a frame, `tools/perf.mjs`, one after the other on the same evening. "Before" is an older build from 22 December, before
the creek and these trees. High was only measured while the PC was running slowly: no clear difference there.

| | Mark | Town: before, now | Forest: before, now | Mangroves: before, now |
|---|---|---|---|---|
| Low | 17 | 16.8, 17.3 | 18.8, 20.5 | 18.5, 19.9 |
| Medium | 25 | 24.0, 24.7 | 27.6, 29.8 | 26.8, 27.7 |

**The forest and the mangroves are over the marks**, by up to 5 ms on Medium (about 34 pictures a second). The game turns its own
graphics down if it runs slowly. The first things to try: fewer trees in detail (`SHARE` in `cull.js`), then fewer young trees.
Start-up is about 13 s. The game is 12.2 MB (10.3 before): the new trees are the difference.

## How the fish behave: warmth, tide and time

**Rule for every fish, now and later (Simon):** look up how it really behaves first (when, which tide, how warm, where), write the
source here, and say what is a guess.

### What was wrong

Barra bit ×0.6 in the dry, and best at dawn. On its favourite lure that still made it the commonest fish in the river in week one.
Every fish liked the tide either "in" or "out", worth 30%, even in the creek above the salt.

### What it does now

- **The water has a temperature** (`waterAt`): the river averages 22.5° in the dry, 27.5° around day 45 and 29.5° in the wet. It is
  warmest at three in the afternoon. Mangrove shallows warm up most, the open sea hardly at all, and the creek is 1.5° cooler.
- **Fish that like it warm eat by that** (`keenAt`; `warm` in `fish.js`). A cold fish also pulls up to 25% less, and may
  follow your lure, look, and swim off: "The water is too cold."
- **The tide has four parts** (`tidePart`): rising, high, falling, low. High and low last about two hours each side of the turn.
- **The fish book shows it** in a few words: "Best: sunset, low tide". The Tides page says how warm the river is and how awake
  the barra are.

| Fish | Was | Now | From |
|---|---|---|---|
| Barra | dawn and dusk, tide out | nothing at 20°, flat out at 27.5°. In the dry: asleep in the morning, best in the afternoon. Last of the run-out and low | [Queensland Government](https://www.business.qld.gov.au/industries/farms-fishing-forestry/fisheries/aquaculture/species/barramundi) (eats almost nothing at 20°, most at 27 to 29°; farmed fish), [winter](https://bnbfishing.com.au/techniques-for-catching-winter-barramundi/), [tide](https://fishradar.ai/learn/how-to-catch-barramundi/) |
| Mangrove jack | tide out, hot months ×1.3 | by warmth, 16 to 25°. In the mangroves at high tide, back in the river at low | [Hooked Up](https://hookedupmagazine.com.au/how-to-catch/mangrove-jack/mangrove-jack-on-hardbodies/) (Noosa: hunts from about 20 to 24°) |
| Dusky flathead | tide out | low tide, two hours each side | last two hours out, first hour in ([AFN](https://afn.com.au/flathead-on-the-move/)); likes about 20° ([Gold Coast](https://bnbfishing.com.au/?p=51902)) |
| Sand whiting | mild months ×1.2 | rising tide; all year the same, because guides disagree about the season | [Moreton Bay guide](https://www.moretondaily.com.au/news/how-to-catch-snapper-whiting-and-more-in-moreton-bay) |
| Queenfish | no season | cooler months; rising tide, and up the river at high tide | [Fishing Cairns](https://www.fishingcairns.com.au/target-species/queenfish/), [run-in tides and creek mouths](https://bitecompass.com/qld/species/queenfish). High tide for the river is my guess from that |
| Giant trevally | no season, night ×0.6 | cooler months, night ×0.9; rising and high tide | [tagged on the Barrier Reef](https://link.springer.com/10.1186/s40317-015-0024-0) (heard more at night and in cooler water), [tide](https://tropicalnorthqueensland.org.au/articles/an-anglers-guide-to-fishing-in-cairns/). Both only seen as search summaries |
| School mackerel | cooler months, tide in | the same, checked | [Fishes of Australia](https://fishesofaustralia.net.au/home/species/2544) (inshore in winter and spring) |
| Coral trout | no season | eats more as it warms, less over 30°. Slightly better on a rising tide | [Scientific Reports](https://www.nature.com/articles/s41598-017-13277-4), only seen as a search summary |
| Jungle perch | cooler months | the same, and ×0.4 for two days after a storm: it can't see in dirty water | [Hooked Up](https://hookedupmagazine.com.au/how-to-catch/welcome-to-the-jungle/) |
| Sooty grunter | hot months ×1.3 | by warmth, 10 to 24°, so nearly all year | lives in 12 to 34° ([Fishes of Australia](https://fishesofaustralia.net.au/home/species/691)) |
| Long-finned eel | hot months ×1.3 | by warmth; still a night fish | [night feeder](https://fishbase.se/summary/7512). The warmth is a guess from other eels |
| Tarpon | hot months ×1.3 | by warmth, 14 to 25° | a guess: I found nothing about its season, time or tide |
| Golden snapper | new in step 9 | deep holes, the turn of the tide (high and low), dusk and night; by warmth | [Ryan Moody](https://www.ryanmoodyfishing.com/fishing-for-golden-snapper-or-fingermark-bream/) (summer, change of tide, after dark) |
| King threadfin | new | live bait on mud banks, falling tide and low; by warmth | [Karumba](https://www.fishingaustralia.com.au/karumba-qld/), [Wikipedia](https://en.wikipedia.org/wiki/King_threadfin) |
| Barred javelin | new | prawns, rising tide, dusk and night; cooler months | [Fish on Fly](https://fishonfly.com.au/wp/barred-grunter), [Port Douglas](https://fishingportdouglas.com.au/information/target-species/river-estuary-coastal-fishing) |
| Estuary cod | new | snags, rising and high tide; cooler months | [Fishing Port Douglas](https://fishingportdouglas.com.au/information/target-species/river-estuary-coastal-fishing). The tide is a guess |
| Yellowfin bream | new | small baits, rising tide, dawn and dusk; cooler months | [Fishing Monthly](https://issuu.com/fishingmonthly/docs/fmmmarch23_issuu/s/20016100). How shy it is, is a guess |
| Mud crab | new, in a pot | more at night and in warm water; one tide is long enough | [study](https://link.springer.com/article/10.1007/BF00394628) |
| Spangled emperor | new in step 10 | reefs; dusk and night best; rising tide | [Fishes of Australia](https://fishesofaustralia.net.au/home/species/2754), [JCU](https://researchonline.jcu.edu.au/87910/) (shellfish and crabs, alone or in small groups). The hours and the tide are guesses from general angling advice |
| Redthroat emperor | new in step 10 | reefs, all day, in a gang | [Queensland monitoring](https://www.daf.qld.gov.au/business-priorities/fisheries/monitoring-research/monitoring-reporting/commercial-fisheries/species-specific/coral-reef-fish-monitoring). The hours and the tide are guesses |
| Tuskfish | new in step 10 | reefs, by day, coming in with the tide; asleep at night | wrasses sleep at night; the tide is a guess |
| Nannygai (saddletail) | new in step 10 | deep water, mostly at night | [Fishes of Australia](https://fishesofaustralia.net.au/home/species/561) (12 to 140 m; the young live shallower) |
| Cobia | new in step 10 | deep water, by day; likes a big live bait | [Cairns guide](https://giftcards.tackleworld.com.au/wp-content/uploads/2018/10/tw_cairns_local-fishing_guide.pdf) |
| Spanish mackerel | new in step 10 | cooler months, dawn, rising tide, near bait and reef edges | [Fishing the north](https://www.tropicalnorthqueensland.org.au/wp-content/uploads/TTNQ-Fishing-Regional_12-pages.pdf), [Cairns Post](https://www.pressreader.com/australia/the-cairns-post/20170224/282020442065559) (about May to November) |

The exact numbers are mine: the sources say "more" and "less", not how much. Sea temperatures: Cairns averages
[23.4° in July](https://seatemperature.info/july/cairns-water-temperature.html) and about 29° in summer. I found none for the river.

### What it means for a player

Barra landed by a fair angler in three game hours at the river (200 made-up games):

| | Morning, minnow | Afternoon, minnow | Afternoon, prawn |
|---|---|---|---|
| Day 3 | 0.2 | 0.6 | 0.1 |
| Day 25 | 0.6 | 1.0 | 0.2 |
| Day 45 | 1.4 | 1.9 | 0.5 |
| Day 75 | 1.8 | 2.1 | 0.8 |

Other fish fill the gap: about 2.5 fish of all kinds each time. Boats come at much the same pace (kayak day 8, tinny 23, 8 hp 28,
15 hp 40, 20 hp 54). The money test now plays 27 games for the usual and the slow player instead of 9, because 9 was down to luck.

## Step 7: the story engine, the first week, and the first chapters

What the stories say stays in STORIES.md (spoilers). This is how they work.

### Where things are

| File | What it does |
|---|---|
| `src/data/stories.js` | which chapters there are, the first day of each, where things stand, the Creek Cup's numbers, the journal's notes |
| `src/data/story-words.js` | every line anybody says |
| `src/game/story.js` | the rules: when a chapter can happen, hints, the cup's points. Saved as `G.story` |
| `src/world/story.js` | what happens in the running game |
| `src/world/mayor.js`, `src/world/scout.js` | the pelican and the dog |
| `src/ui/story.js` | "Things I've seen" in the journal, and the first week's one line |
| `src/models/story-things.js`, `src/models/animals.js` | the models: made from numbers, and game 1's dog and shark |

To add a chapter: put `made: 1` on it in `stories.js`, write its words, and give it something to walk up to in `story.js`.

### The rules of it

- **A chapter has a first day and no last day.** Only a competition has its own day; miss it and the story goes on.
- **One step a day at most** in each story, so no story can end before its day. `tests/unit/story.test.js` plays a perfect
  player, a slow one, and one who isn't interested.
- **Nothing is locked.** The 20-day robot now plays with the stories on and ignores all of them; it earns and eats the same.
- **The first week** has one short line at the top and a star on the compass. "Skip the introduction" leaves it out.
- **Slow readers:** a line is 125 letters at most and waits for a key. Nothing talks while a fish is on.
- **You can type your name** on the last page before the game starts. If you don't, it is Sam.

### Numbers

| What | Number | Why |
|---|---|---|
| Kai's score, Easy, Normal, Hard | 26, 58, 78 | first guess 48, 68, 82. With made-up players (`tests/unit/cup-player.js`), somebody who fishes all day now wins about half the time on Normal; a beginner about a third on Easy |
| Prizes in the Creek Cup | $80, $40, $20 | about a day's fishing for first |
| Old line | $3 a bundle | a little extra, not a job |
| Dinner with Ray | +45 food, +25 water | two cooked fish, and a drink |
| Good water by the big log and the old boat | ×1.35, ×1.4 | the same as the river's other hiding places |

### Guesses

- The barge comes on Thursdays, 8 am to 4.40 pm.
- The size of the shark (about a metre) and how fast it swims off are for looks.

### What is real

- Lost nets do go on catching turtles, sharks and fish for months or years
  ([CSIRO](https://www.csiro.au/en/news/all/news/2013/january/phantom-fishing-targets-turtles-in-northern-australia)).
- In Queensland you report a hurt or tangled turtle and wait for help
  ([Queensland Government](https://www.qld.gov.au/environment/plants-animals/wildlife/marine-strandings/what-you-can-do)). So the
  story has Ray and a vet do it. "Don't pull the line" is common sense; I found no official page that says it.

### Fixed on the way

- The news that a new season has started was never shown. It was stuck behind a comment on the same line.

### Speed

Milliseconds a frame (`tools/perf.mjs`), against the version from before step 6, one straight after the other:

| Place | Low, before | Low, now | Medium, before | Medium, now |
|---|---|---|---|---|
| Town | 15.9 | 16.6 | 23.4 | 25.9 |
| Mangroves | 18.3 | 20.8 | 25.6 | 29.0 |
| Forest | 18.6 | 20.7 | 27.6 | 29.3 |

So steps 6 and 7 together cost 1 to 3.5 ms. Mangroves and forest were over the marks (17 and 25) already, and still are. The game turns
its own graphics down when it has to.

### Tests that were wrong, not the game

With three browsers running at once, four tests failed: the test looked, and then pressed the key too late. They now look and press in the
same instant (`use()` in `tests/browser/story-helper.js`).

## Step 8: crafting and the camp

Everything here can be left alone: shops sell what you need to fish. Making things saves money and works a little better.

### Where things are

| File | What it does |
|---|---|
| `src/game/camp.js` | the rules: what counts as a hut, mosquitoes, the smokehouse, meals, skills, what the tide brings, berley |
| `src/data/skills.js`, `src/data/washup.js` | the skills and their steps; what washes up, and where |
| `src/data/recipes.js`, `src/data/buildings.js` | what everything costs |
| `src/player/crafts.js`, `src/world/washup.js` | the same rules in the running game |
| `src/ui/camp.js` | the smokehouse page, the skills, the line under the tide |
| `src/models/camp-things.js` | the models, all made from numbers |

Older modules ask through `R`: `R.practise`, `R.goodness`, `R.campTime`, `R.kept`, `R.nightAt`, `R.byTable`, `R.fitted`, `R.tankSize`.

### What you can do now

- **Finds.** 26 places on the beach, in the mangroves and on the islands. Each is refilled every third day, two times in three. Old nets give
  net and rope, shells give shells and feathers, junk gives wire and now and then a spoon or a drum.
- **Tackle.** Hooks, four lures, two rigs, bait strips and berley. They go in the tackle box. A lure you made says so.
- **A hut.** Walls or screens all round and a roof over every square, up to 16 squares. Fly screens and a screen door keep mosquitoes out.
- **The fishing camp.** Cleaning table, smokehouse, rain tank, swag and your own jetty. The jetty finds the edge of the bank by itself.
  Nev brings your boat round to it for an hour of your day.
- **The tinny.** Shade, spotlight, big fuel tank, sounder.

### Numbers

New ones, except where "was" is given.

| What | Number | Why |
|---|---|---|
| A hut | rest comes 1.2 times as fast, +2 health an hour | 8 hours in a bed becomes 6 h 40 |
| Mosquitoes | take 10% of your rest in the dry, 25% in the wet | from 4.30 pm to 5 am, unless you have a fire, a swag or screens. They never hurt you |
| Swag | rest 10.5 an hour, health 4 | between the lean-to (10) and the bed (12.5). $35 |
| Smokehouse | 6 fish, 6 hours, 2 wood, sells for 25% more | see the money below |
| Cleaning table | one more piece from each fish, and the frame | |
| Rain tank | holds 30, 4 an hour in rain | the collector holds 10 and gets 1.5 |
| Bed on the open ground | mosquitoes bite there too | they didn't at first |
| Your own lure | 5% more bites, up to 20% with practice | |
| Skills, five steps each | casting +3% a step; the green part 1 point wider at each end a step; own lures +3% a step | small on purpose. No points to spend |
| Lime fish, coconut curry | 60 food each; steady hands 4 hours, or 40% less thirst for 6 | a cooked fish gives 32 |
| Bottom rig | flathead ×1.8, whiting and eel ×1.5, the rest ×0.6 | |
| Snag rig | jack ×1.8, barra ×1.6, sooty and trout ×1.4, the rest ×0.6; 1.3 times as long before a fish is in the snags | |
| Berley | 35% more bites within 30 m, 3 hours | only from a boat at sea |
| Boat fittings | shade $60, light $45, tank $90 (25 to 40 litres), sounder $150 | |
| The big net in the story | gives 4 old net and 2 rope. Was 12 fibre | so that it is good for fly screens |

**Money, with the smokehouse used every night from day 6** (`tests/unit/money-player.js`, `smoke`), the middle one of 13 made-up players:

| | Kayak | Tinny | 8 hp | 15 hp | 20 hp |
|---|---|---|---|---|---|
| Usual player, no smokehouse | day 8 | 25 | 29 | 40 | 54 |
| Usual player, smokehouse | 9 | 23 | 27 | 39 | 50 |
| Slow player, no smokehouse | 14 | 42 | 50 | 74 | 97 |
| Slow player, smokehouse | 13 | 36 | 47 | 63 | 82 |

It helps the slow player most, and jumps over nothing.

**The 20-day robot**, which never builds a smokehouse, has the money for a tinny and motor on day 12 or 13 (three runs) and earned
$3,008 to $3,452. On step 7's version it was day 13 to 15 and $2,685 to $3,014 (three runs). So the skills it picks up by fishing
make it a little richer at most. "About day 18", in step 6's notes, is from before the fish kept real hours.

One of those runs (seed 5) failed its check: at low tide on day 11 the robot ran its kayak aground in the narrow neck of the river near
-677, 33, and kept steering at the bank. Step 7's river is the same. A person can paddle out of there, but watch for it in a play test.

### What is real

- **Frames, scraps and bait near the water bring crocodiles**
  ([Queensland Government](https://www.des.qld.gov.au/our-department/news-media/mediareleases/fish-frames-form-dangerous-feed-boat-ramps),
  [and here](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/bait)). I found no rule about berley itself. "Only from a boat, out at
  sea" is my own careful reading of that.
- **Hot smoking a whole fish takes about 3 to 8 hours** ([University of Alaska](https://www.uaf.edu/ces/publications/database/food/smoking-fish.php),
  [Taste of Artisan](https://tasteofartisan.com/hot-smoked-mackerel/)).
- **A running sinker finds whiting and flathead** ([Tackle Tactics](https://tackletactics.com.au/blogs/learn-to-fish/running-sinker-rig)), and
  **a weedless hook suits barra and jacks in the snags** ([BCF](https://bcf.com.au/be-a-bcfing-expert/fishing/buyers-guide/fishing-weedless-lures.html)).
- **Limes come from the co-op.** The wild lime that grows near Cairns is endangered
  ([Queensland species page](https://apps.des.qld.gov.au/species-search/details/?id=18818)), so you can't pick one.

### Made simpler than it is

- Smoked fish never goes off. Really it keeps for days or weeks, and only somewhere cold.
- How much each rig helps, berley's 35%, and the mosquitoes' share of your sleep are guesses.
- Nev will bring your boat to any jetty, wherever it was left.

### Speed

No slower than step 7, measured one straight after the other: Low 16 to 21 ms and Medium 27 to 30 ms, in the town, the forest and the mangroves.
The tinny's spotlight is worked out in the water shader (`uLamp`), because the water takes no notice of ordinary lights.

### Not built yet

- Rod holders and the electric motor: step 11.
- The slipway and repairs at home: step 12, with the old boat. A longer breath, the third skill in the plan, comes with diving in step 10.
- Nobody has played it, and touch is not tested.

## Step 9: the estuary, crocs, and the river's story

**What you can play:** crocs on the banks, crab pots, a cast net, live bait and a tank for it, five new fish, and the river's story to its end.

### Where things are

| What | Rules | Numbers | In the running game |
|---|---|---|---|
| Crocs | `src/game/estuary.js` | `src/data/estuary.js` | `src/world/crocs.js` |
| Pots, net, live mullet | `src/game/estuary.js` | `src/data/estuary.js` | `src/player/pots.js` |
| The river's story | `src/game/story.js` | `src/data/stories.js` | `src/world/legend.js` |
| Real animal models | | | `src/models/wildlife.js` ([WILDLIFE.md](WILDLIFE.md)) |

**Later stories each get their own file.** They join through `MORE` in `src/world/story.js`: `talk`, `fish`, `big`, `where`, `build`, `step`, `slow`, `marks`, `day`.

### Crocs

- Six live in the river and the mangroves, each in one place, with a sign. They have names. One model is moved to whichever is nearest.
- They lie in the sun at low water and slide in when you come near. After dark, their eyes shine red in your light.
- **Three warnings,** each bigger than the last: Scout growls and the screen says so, bubbles, then red. Step back 5 metres and it is over.
- After the third there are always 6 seconds more. In a boat you are safe.

| | Easy | Normal | Hard |
|---|---|---|---|
| Seconds in the water beside one, never moving, before it strikes | 40 | 24 | 18 |
| Seconds at the edge beside one | 80 | 48 | 37 |
| What a strike costs | it misses; you wake up next morning | back to your last save | back to your last save |

**Changed from the plan:** it said four, three and two warnings. Now it is three at every level. A rule about safety should be the same for
everybody, and easy to remember. The game doesn't save by itself while a croc is close, so you can't be stuck beside one.

### Numbers

| What | Number | Why |
|---|---|---|
| Crab pot | $45 or old wire, net and rope; 4 at most; about two thirds full after 6 hours; 3 or 4 crabs in warm water | four pots is the Queensland limit for one person |
| Mud crabs | $32 each; boys only, 15 cm, 7 at most | the size and limit are real |
| Cast net | $60 or made; open widest 0.85 s after you throw | a click at the right moment, or it falls shut |
| Same water netted more than three times in two hours | a quarter as much | so that you move about |
| Live mullet | 20 at most; 4 hours in a bucket, days in the tank (10) | dead ones turn into bait |
| Deep diver | $20 | gets down to fish that live deep |
| New fish | golden snapper $46, king threadfin $48, barred javelin $34, estuary cod $36, bream $14 | |
| The rod at the end of the river's story | throws 15% further | a small thank-you |

**Boats, with the new fish** (the middle one of 15 to 27 made-up players):

| | Kayak | Tinny | 8 hp | 15 hp | 20 hp |
|---|---|---|---|---|---|
| Usual player | day 9 | 25 | 29 | 41 | 55 |
| Usual player, with pots | 9 | 19 | 25 | 32 | 41 |
| Slow player | 13 | 37 | 44 | 74 | |
| Slow player, with pots | 13 | 28 | 32 | | |

Pots earn well, as they do in life. They don't let anybody skip a boat.

### What is real

- **Stay more than 5 metres from the water, never clean fish at the edge, and the same place every day is the worst habit**
  ([Be crocwise](https://www.qld.gov.au/environment/plants-animals/animals/living-with/crocodiles/becrocwise/be-crocwise-top-tips)).
  That is why fish frames in your pack make them notice you 1.4 times as fast.
- **They lie in the sun more in the cool months** ([Queensland Government](https://www.qld.gov.au/environment/plants-animals/animals/living-with/crocodiles/estuarine-crocodile),
  [ANU](https://biology.anu.edu.au/news-events/news/crocs-life-below-surface-theres-more-meets-eye)), **and leave slide marks on the bank**
  ([glossary](https://www.qld.gov.au/environment/plants-animals/animals/living-with/crocodiles/crocodile-sightings/report-a-crocodile/glossary)).
- **Mud crabs move more in warm water** ([study](https://link.springer.com/article/10.1007/BF00394628)). A girl has a wide flap under her, a boy a narrow one.
- **The biggest barra are all female:** they start life as males.
- **Sizes and limits:** [Queensland Government](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/limits-tidal).

### Made simpler than it is

- How quickly a croc takes an interest is invented. **A real one gives no warnings.** The lesson card says to stay 5 big steps back.
- When a croc gets you, you see a dark screen and one line. Nothing else.
- Freshwater crocs, undersized crabs that nip, and a net that catches things it shouldn't are left out.

## Step 10: the reef, diving and the stingers

**What you can play:** coral reefs round the islands, a mask to dive with, a speargun, six new fish, nine kinds of sea life to meet, and
jellyfish from day 60.

### Where things are

| What | Rules | Numbers | In the running game |
|---|---|---|---|
| The reef: coral, fish, visitors, the light under water | | `src/data/reef.js` | `src/world/reef.js` |
| Diving, breath, the speargun | `src/game/dive.js` | `src/data/reef.js` | `src/player/dive.js` |
| Stingers and the signs | `src/game/dive.js` | `src/data/reef.js` | `src/world/stingers.js` |

Only the coral within sight is drawn, and it is worked out from where you are, so nothing about it is saved.

### Numbers

| What | Number | Why |
|---|---|---|
| Breath | 22 seconds, and 3 more for each step of the skill (37 at most) | long enough to look round, short enough to matter |
| Out of breath | you float up by yourself; it never hurts | a bar to watch, not a trap |
| Tired while swimming, a second | was 2.5 moving and 1.0 still; with a mask 0.9 moving, and floating still gives 3 back | you can lie face down and breathe through a snorkel |
| How deep the bottom may be where you swim | was 4.5 m; with a mask 10 m near a reef or your boat | the reef edge is deeper than that |
| Speargun | reaches 5.5 m, 1.3 s to load | one fish at a time, and you have to get close |
| Mask $40, speargun $160, stinger suit $75, vinegar $4 | | the mask is for everybody; the speargun is a choice |
| Spangled emperor $58, redthroat $42, tuskfish $48, nannygai $62, cobia $80, Spanish mackerel $85 | | beside coral trout at $85 |

**The name of a fish shows when you aim at it,** with a green tick if you may take it and the spear would hit. Protected fish can't be shot at
all. The wrong size is blocked on Easy, and is your own choice after a warning on Normal and Hard.

### Stingers

- From day 60, in the sea and at the river mouth. Ray says so on the radio two days before. Five beaches have a yellow sign.
- One drifts in slowly. You are told when it is 5 metres away, and you can out-swim it.
- **A suit stops them.** Without one, it stings, everything waits, and you choose what to put on it. Vinegar works. Water and rubbing make it worse.
- With no vinegar it hurts for 15 seconds, 3 health each. The red box under every sign has a bottle in it.

### Speed (a 1600 × 900 window; the marks are 17 ms on Low and 33 on High)

| | Low | High |
|---|---|---|
| Swimming over the reef | 17.6 ms | 30.5 ms |
| Diving | 16.3 ms | 28.7 ms |
| The jetty, to compare | 15.4 ms | 32.3 ms |

### A fault found on the way

- **The Thursday barge could trap a boat** that was beside the jetty as it docked. Now it isn't solid until you have moved away.

### Boats, with the new fish (the middle one of 15 made-up players)

| | Kayak | Tinny | 8 hp | 15 hp | 20 hp |
|---|---|---|---|---|---|
| Usual player | day 8 | 25 | 30 | 43 | 56 |
| Usual player, with pots | 8 | 19 | 25 | 32 | 39 |

These hardly moved. Spearing isn't in the sum.

### What is real

- **Spearing:** a snorkel only (no tanks), never in fresh water, and no barra from six at night to six in the morning
  ([Queensland Government](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/equipment)). Maori wrasse and barramundi cod are protected.
- **Stingers are worst from November to May,** and a suit is the best protection
  ([Queensland Government](https://www.qld.gov.au/emergency/safety/recreation/dangerous-marine), [Tropical North Queensland](https://tropicalnorthqueensland.org.au/plan-your-trip/wildlife-safety/jellyfish-safe/)).
- **Vinegar for a box jellyfish sting, and never rub it**
  ([Healthdirect](https://www.healthdirect.gov.au/jellyfish-stings), [Queensland Ambulance](https://ambulance.qld.gov.au/__data/assets/pdf_file/0016/219121/CPG_Envenomation_Marine.pdf)).
  Some researchers [doubt how much it helps](https://www.mja.com.au/journal/2017/206/6/are-we-using-correct-first-aid-jellyfish), but it is still the official advice.

### Made simpler than it is

- **A real box jellyfish sting is an emergency:** call 000. In the game it is a scare and a lesson. Real ones are nearly invisible; this one can be seen.
- Real reefs have far more fish. This many keeps the picture smooth.
- The sea is always clear at the reef, even in the wet.

## Step 11: the big boats and the outer reef

**What you can play:** a centre console and a reef boat, five bigger motors that come on Thursday's barge, a swell that turns small boats back, the outer
reef with six new fish, and towing lures behind the boat.

### Where things are

| What | Rules | Numbers | In the running game |
|---|---|---|---|
| Which motor is on which boat, the barge, the swell | `src/game/fleet.js` | `src/data/boats.js`, `src/data/shop.js` | `src/player/boat.js`, `src/player/purse.js` |
| Towing lures | `src/game/troll.js` | `src/data/troll.js` | `src/player/troll.js`, `src/ui/troll.js` |
| Fish that always go home | `src/game/limits.js` (`free`) | `src/data/fish.js` (`legal`) | `src/player/fishing.js` (`beside`) |

Each boat keeps its own motor and its own fuel (`G.own.m`, `G.own.f`; the tinny still uses `hp` and `fuel`, so older saves work). Motors on order are in `G.own.barge`.

### How it works

- **You need the boat ticket for both big boats.** Nev moves a smaller motor onto a bigger boat for free: it goes, slowly.
- **A motor of 40 hp or more comes on the next Thursday barge.** You pay when you order, and get half the price of the old one back.
- **The swell.** A sign warns you, the boat slows, then the waves carry it gently home. Nothing is lost. A kayak stops at 520 m, a tinny at 640 m (200 m in a storm),
  a centre console only turns back in a storm, and the reef boat goes anywhere.
- **Towing: press Z in deep water.** Two rods, a bar that says too slow, good or too fast, and a strike about every half minute in good water. Click, and it is an ordinary fight.
- **Sailfish and marlin get a tag and swim away.** They stay in the water beside the boat. There is no Keep button, at any level.
- **The reef boat has a bunk,** so you can sleep out there. You heal 5 an hour in it (a bed 7, a swag 4).
- **An electric motor ($350)** gets you home with no fuel, slowly. It is quiet: 1.2 times the bites.

### Prices, was and now

The plan guessed players would earn about twice what they really do, so the big boats came too late to enjoy.

| | Plan | Now |
|---|---|---|
| Centre console | $5000 | **$2800** |
| Reef boat | $8000 | **$5000** |
| 40, 60 and 90 hp | $4000, $6000, $9000 | **$3800, $5000, $6500** |
| 115 and 150 hp | $12,000, $16,000 | **$8000, $10,500** |
| Fuel an hour, 40 to 150 hp | 15, 22, 32, 40, 50 L | **12, 17, 24, 30, 38 L** |

| New | Price |
|---|---|
| Red emperor, wahoo, yellowfin tuna, mahi mahi (the usual size) | $165, $165, $200, $105 |
| Skirted lure, 60 kg line, rod holders for a tinny | $18, $60, $80 |

The day the middle one of 15 made-up players gets each thing:

| | Tinny | 20 hp | Centre console | 60 hp | 90 hp | Reef boat |
|---|---|---|---|---|---|---|
| Usual player | day 25 | 55 | 82 | | | |
| Usual player, with pots | 19 | 40 | 60 | 72 | 86 | |
| Keen player | 14 | 32 | 48 | 58 | 67 | 88 |

The boat you restore in the story (step 12) is another way to the outer reef, from about day 70, for anyone who is behind this.

### Fights

| | Seconds, on the right line | What it does |
|---|---|---|
| Red emperor | 17 | dives for the reef |
| Mahi mahi | about 23 | runs in circles and jumps |
| Wahoo | 25 | one long fast run |
| Yellowfin tuna | 30 | straight down |
| Sailfish | about 38 | jumps, and jumps again |
| Black marlin | about 90 | all of it. It needs the 60 kg line |

Slow clickers lost four sailfish in five, because it jumps so much. It still jumps, but billfish now have **a circle hook**, which holds about a third longer.

### How the new fish behave

| Fish | Where | When | From |
|---|---|---|---|
| Black marlin | outer edge only | warm water, mostly from the middle of the game | [Marlin magazine](https://www.marlinmag.com/story/travel/cairns-australia-giant-black-marlin/), [Fishing Cairns](https://www.fishingcairns.com.au/heavy-tackle-extended-charters/) |
| Sailfish, mahi mahi | outside the reef | the warm months | [Fishing Cairns](https://www.fishingcairns.com.au/?p=144) |
| Wahoo | outer edges | all year | [Fishing Cairns](https://www.fishingcairns.com.au/?p=176) |
| Yellowfin tuna | along the drop-off | all year | [Fishing Cairns](https://www.fishingcairns.com.au/?p=176) |
| Red emperor | rubble and reef, deep | night, and when the tide turns; 55 cm or more | [NT Government](https://nt.gov.au/marine/recreational-fishing/fish-species/red-emperor), [Ryan Moody](https://www.ryanmoodyfishing.com/chasing-huge-red-emperor-fishing-central-queensland) |

- **Towing speeds:** 5 to 10 knots. Mahi mahi like the slow end and wahoo the fast end ([Salt Water Sportsman](https://www.saltwatersportsman.com/howto/tips-for-successful-trolling-catch-more-fish/),
  [FishingBooker](https://fishingbooker.com/blog/trolling-fishing-technique/)).
- **Guesses:** the time of day and the tide for wahoo, yellowfin and mahi mahi. I found nothing firm. The circle hook's "a third longer" is a guess too.

### Made simpler than it is

- Real marlin are fought for an hour or more, from a chair, with a crew. This one takes a minute and a half.
- The outer reef is 900 metres out. The real one is about 50 km.
- The big reef boat floats at the town jetty at any tide.

### Speed

The outer reef takes 15.6 ms on Low and 23.1 ms on High, less than the jetty (16.3 and 30.1). Start-up is 14.1 seconds.

### Also changed

- **Jo's price board ran off the bottom.** It had more kinds than lines. It now shows eleven in bigger writing: the ones you have caught first, best price at the top.
- **The biggest boats could not reach their top speed,** because the push was capped at what a tinny needs. Fixed.

---

## Step 12: the rest of the stories

**What you can play:** every chapter of the five stories up to day 90, the first flood, and Jo's trip. What happens in them is in `STORIES.md` (spoilers). This section only
has the machinery and the numbers.

### Where things are

| What | Where |
|---|---|
| The words | `src/data/story-words-mid.js` |
| Things all of them share: fading out and in, holding your view still, trips in somebody else's boat | `src/world/tale.js` |
| The Old Boat, the Wreck, the Ranger, the comps, the flood and Jo | `src/world/oldboat.js`, `wreck.js`, `ranger.js`, `comps.js`, `friends.js` |
| The things you see | `src/models/story-more.js` |
| Days, places and comp numbers | `src/data/stories.js` |

### How it works

- **No boat is ever needed.** If something happens out at sea, Ray or Kai can take you. Anything lent for the trip goes back afterwards.
- **"Go out with Ray?"** is a menu at the ranger station. It only appears when there is somewhere to go.
- **No croc comes near** while a story has hold of you.
- **The old boat needs a tide over 0.9 m between 6:30 am and 4 pm.** They come about every two weeks, and she lies there until one suits you. It was 1.0 m at any hour, but
  that put the best scene of the story in the dark.
- **A new hollow in the sand** near the cay (`HOLLOW` in `src/data/coast.js`), 6.2 m deep. No tree or rock moved, so older saves still fit.

### Numbers

| The restored boat | Takes |
|---|---|
| In the mud, five jobs | 6 wood, 4 sticks, 2 drums, 3 rope, 7 hours |
| Planks, three goes | 8 wood and 1 rope each, 3 hours |
| Paint, two goes | $40 each, 2 hours |
| Roof, two goes | 8 wood and 2 rope each, 3 hours |

A plain second-hand hull costs **$2500**, half the reef boat's $5000. The plan said $8000, but that was before step 11 halved boat prices. The finder's reward in the
Wreck is **$600**.

| Comp | Rival's points: Easy, Normal, Hard | Prizes |
|---|---|---|
| Creek Cup (unchanged) | 26, 58, 78 | $80, $40, $20 |
| Mangrove Classic | 20, 41, 58 | $120, $60, $30 |
| Barra Cup | 24, 41, 58 | $200, $100, $50 |
| Reef Day | 56, 104, 126 | $300, $150, $75 |

They are set as the Creek Cup was: somebody who fishes all day and lets them go wins about half the time on Normal. **On the days of the Mangrove Classic and the Barra Cup the
fish that count bite three times as often.** Without that, one player in two caught nothing that counted.

### Fights: one change

**A marlin longer than 272 cm no longer pulls harder. It only lasts longer.** Before, a pull that grew with weight meant anything over about 3 m always broke the 60 kg line,
at every level, whoever was fishing. Now a 392 cm marlin takes about 107 to 119 seconds, and a marlin of the usual size is the same as it was. On a real rod the reel slips
instead of the line breaking, so this is also closer to the truth.

### What is real

- **Coral lets go of its eggs all together,** on a few nights a year after a full moon. On the outer reef that is
  usually in November or December ([Reef Authority](https://www.gbrmpa.gov.au/learn/coral-spawning-101)).
- **Pale coral is alive but hungry.** It has lost the tiny plants it gets its food from, and can recover if the water cools in time.
- **Green turtles** nest at night on the beach, dig with their back flippers and lay about a hundred eggs. Lights put them off.
- **Croc traps** like Ray's are used in Queensland: a cage with bait and a door that drops (from general knowledge; not looked up for this step).

### Made simpler than it is

- The coral spawns on the night the story needs, whatever the moon is doing.
- A lift bag raises the bell in two dives. Real ones need trained divers, and a wreck this old would be protected by law. Mags does ask first.

### For Simon to check

- **The twelve names on the *Wren*** (`CREW` in `story-words-mid.js`) are made up. They come from the places pearling crews really came from: Japan, Malaya, the
  Philippines, the Pacific islands and Europe. No life stories go with them, and none is meant to be Aboriginal or Torres Strait Islander.

---

## Step 13: the cyclone, the Grand Final and the season card

Days 90 to 100, and what comes after. **This section gives away the ending: keep it from Caspar.**

| What | Where |
|---|---|
| Days, places, jobs, the brown water | `src/data/ending.js` |
| The rules: weather, jobs, what your stories change, the card | `src/game/ending.js` |
| The words | `src/data/story-words-end.js` |
| All the made-up names (town, islands, cyclone) | `src/data/names.js` |
| The meeting, the jobs, the hall, the bell, the boat ride, the clean-up | `src/world/cyclone.js` |
| Tess, the ribbon, the evening, the last talk, the baby turtles, the shark | `src/world/finale.js` |
| The season card | `src/ui/season.js` |
| The hall, bowling green, sandbags, piano, lanterns and the rest | `src/models/story-end.js` |

### How it works

- **It happens to everybody, whatever they have done.** Somebody who has never talked to anyone still gets the hall, the ride, the last talk (on the radio, if far away)
  and a card.
- **Finished stories change it:** the *Wren*'s bell or the bend in the river brings Mick home, your restored boat carries the piano, and the Ranger's story tells you where Trevor
  is. Without them Jo talks Mick in, and Ray finds Trevor himself.
- **The jobs can be left.** Kai does half of what is left on day 92. The storm comes either way, and nothing you own is damaged.
- **The clock waits** while you are in the hall, and from 9 pm on day 100 until you sit down with Ray. Slow readers lose nothing.
- **No new chapter starts from day 91 to 95.**
- **After day 100 the game goes on.** The card stays in the journal ("Look back").
- **Old radio messages are thrown away** when the hall doors shut and when the ride ends, so nobody reads "the cyclone gets here tonight" two days late.

### Numbers

| What | Value | Why |
|---|---|---|
| Rival's points in the Grand Final (Easy, Normal, Hard) | 26, 72, 117 | The first guess was 50, 100, 125. With made-up players nobody would have won on Normal. Now an all-day fisher wins about half the time |
| A tie | 2 points either way | Both win, and you get first prize |
| Fish that count | your best 8, any kind, any water | |
| Prizes | $500, $250, $100 | |
| Bites in the creeks, days 94 to 97 | a quarter of usual (river 0.8) | brown water, see below |
| Bites at the beach and headland, days 94 to 97 | 1.6 times usual | |
| Water in the street | 4.24 m, up to the step of the museum | |

### What is real

- **Boats go up a mangrove creek,** tied to several trees with long ropes
  ([Maritime Safety Queensland](https://www.msq.qld.gov.au/safety/preparing-for-severe-weather),
  [Get Ready Queensland](https://www.getready.qld.gov.au/get-prepared/protect-your-vehicle-caravan-and-boat/boats)).
- **Before a cyclone** people fill drums with clean water, put up shutters and stay inside
  ([Get Ready Queensland](https://getready.qld.gov.au/cyclone-frequently-asked-questions)). The sea can rise into the streets
  ([Queensland Government](https://www.business.qld.gov.au/running-business/protecting-business/disaster-resilience/preparing-disasters/cyclone-storm-surge)).
- **After a flood** the creeks run brown and the fish wait where the dirty water meets the clean, near the river mouth
  ([Cairns Post](https://www.pressreader.com/australia/the-cairns-post/20210423/281887301149110),
  [Hooked Up](https://hookedupmagazine.com.au/how-to-catch/barramundi/fishing-for-barra-in-january),
  [the run-off in the NT](https://northernterritory.com/jp/ja/things-to-do/outdoor-activities/fishing/fishing-seasons/the-run-off)).
  **Guesses:** the exact numbers, and that it lasts four days.

### Made simpler than it is

- The calm eye of the cyclone is left out. In a real one you must stay inside when it goes quiet.
- The flood is gone by midday on day 94. A real one takes days, and people do not go boating down a flooded street for fun. Ray drives, and he is checking on everybody.
- The nest hatches soon after day 100, whenever you go and look. The babies are drawn about 15 cm long, twice their real size, so they can be seen.

### Faults found by playing it

The boat ride happened on day 93 instead of day 94; Ray's boat went backwards; the baby turtles were sixty small tangles of fishing line; Jo stood behind her own sign;
people in the hall kept to their everyday lines; grass grew through the hall floor. All fixed, and the tests check the first one.

### Tests

`tests/unit/ending.test.js`, `tests/browser/cyclone.test.js` and `finale.test.js` (each played by somebody who has done everything and by somebody who has done nothing), and
`tests/browser/hundred.test.js`: **all hundred days one after the other**, once saying yes to everything and once saying no.

---

## Step 14: touch, credits, the welcome gift and the release

| What | Where |
|---|---|
| The parcel for somebody who has played the first game | rules `src/game/gift.js`, `src/world/gift.js` |
| Touch buttons and wording | `src/input/touch.js` |
| Credits | `src/ui/about.js` |
| The words under the title | `showTitle()` in `src/boot.js` |
| The release | `npm run ship` (`tools/ship.mjs`) makes `100-days-2/release/100-Days-2.html` |

### The welcome gift

If the browser holds a save from the first game when a new adventure starts, Ray sends a parcel on the second morning: a minnow, a popper and a metal slug
($40 worth in Mick's shop) and a short note. Game 1's save is read once and never written to. With no save there, nothing is said about it.
The build check allows that one look in that one file, and fails on anything more.

### Touch

- **New buttons:** tackle box, esky, DIVE (it turns into DOWN under water; the jump button takes you up) and TOW, in a boat with rod holders.
- **The words change too.** On a phone nothing talks about keys or the mouse. A test reads every line in the game to make sure.
- **Moved on a phone:** the little map is under the health bars and the breath bar is beside it. On the right, the torch and DIVE buttons covered the map.
- It has only been tried on a pretend phone (844 by 390) in Chrome. **Nobody has held it on a real one.**

### Checked again before release

**Every size and take limit** against the [Queensland Government's page for tidal waters](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/limits-tidal)
(updated 11 December 2026) and [for fresh water](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/limits-fresh) (updated 15 December 2026). All of
them still match, east coast figures. Tarpon, giant trevally and tuna have no line of their own: the general limit of 20 is used.

**Left out on purpose:** the limits per boat and closed seasons (Simon: no closed seasons).

### Balance

No number was changed in this step. The money player and the comp players in the rules tests cover the season.

### The hundred-day player

`tests/browser/hundred.test.js` goes from day 1 to day 101 twice, side by side: once saying yes to everything, once saying no. It takes about 10 minutes.
`START=89` begins later and `DAYS=8` stops sooner. It writes every day to `tests/shots/hundred-0.txt` and every word it saw to `hundred-words-0.txt`.
It does not fish or sail, so it shows that the days, the talk and the ending hold together, not that the game is well balanced.

What it found, now put right:

- Kai said "You missed it!" to somebody who had been at the Grand Final and not weighed a fish in.
- The season card called the comps a finished story for somebody who had fished in none of them.

### Tests on the release

- Rules: 225 pass. Every browser file passes, the two hundred-day plays among them. Three files ran out of time with three browsers open at once
  (`chapters`, `legend2`, `touch`). The first two passed run again with less going on; `touch` now waits for the button instead of guessing how long it takes.
- **Speed is as in step 12:** Low 15 to 23 ms, Medium 19 to 32 ms, High 23 to 45 ms. The creek and the forest are still over the marks (17, 25 and 33 ms), and so are the mangroves.

### For Simon to check

- The words under the title about Aboriginal and Torres Strait Islander peoples. They are the draft from the plan. A local person's advice would be better than mine.
- The names in `src/data/names.js`, and the twelve on the *Wren*.
- **A person has to play it from start to finish.** No test can say if it is fun.

## Alive step 0: the cloud, and today's movements

Step 0 of `ALIVE-PLAN.md`. **Nothing the player gets has changed.** The steps in that plan count from 0 again, so they are called "Alive step".

| What | Where |
|---|---|
| The tests start on Linux as well as Windows | `tests/browser/browser.js` |
| Measures how animals place their feet, in plain Node | `tools/wildlife/feet.mjs` |
| Film strips, foot charts and pages that play | `tools/wildlife/look.mjs --strip`, with `strip.mjs`, `stage.js`, `strip-page.js`, `player-page.js` |
| Every movement as it is today | `tools/wildlife/strips/before/` |

### Every test on `main`, in the cloud

`main` at 5643bf8, on 23 Dec 2026. Linux, 4 processors, no graphics chip, three browsers at once. Nothing failed or timed out, so nothing had to be run again.
Times are how long the test took there, with other work going on. They say nothing about the game's speed.

| Test | Checks | Result | Time | Note |
|---|---|---|---|---|
| `npx vite build` | | Pass | 1 s | |
| `tests/build-check.mjs` | | Pass | 1 s | |
| `tests/unit` (19 files) | 225 | Pass | 9 s | |
| `boat` | 11 | Pass | 76 s |  |
| `camp` | 5 | Pass | 41 s |  |
| `chapters` | 11 | Pass | 128 s |  |
| `crafts` | 20 | Pass | 75 s |  |
| `cyclone` | 15 | Pass | 365 s |  |
| `days` | 7 | Pass | 61 s |  |
| `finale` | 10 | Pass | 175 s |  |
| `fishing` | 16 | Pass | 149 s |  |
| `friends` | 11 | Pass | 139 s |  |
| `hundred` | 4 | Pass | 1181 s | Both plays, day 1 to day 101 |
| `landing` | 8 | Pass | 59 s |  |
| `legend` | 7 | Pass | 72 s |  |
| `legend2` | 10 | Pass | 156 s |  |
| `oldboat` | 9 | Pass | 146 s |  |
| `outer` | 16 | Pass | 93 s |  |
| `play` | 9 | Pass | 45 s | It draws and reads its own picture, so that check is real |
| `reef` | 13 | Pass | 64 s | **One check means nothing here:** that the reef draws fast enough |
| `river` | 11 | Pass | 76 s |  |
| `saves` | 6 | Pass | 50 s |  |
| `story` | 13 | Pass | 169 s |  |
| `touch` | 11 | Pass | 61 s |  |
| `town` | 16 | Pass | 78 s |  |
| `twenty` | 3 | Pass | 72 s |  |
| `wild` | 16 | Pass | 32 s |  |
| `wreck` | 10 | Pass | 286 s |  |

268 checks in the browser files. `boat` and `town` were run as they are on `main`, without the boat fix being made on the PC.

### How the tests manage without a graphics chip

Drawing on the processor gives about two pictures a second at Medium, and still far too few at Low in a tiny window. The game's clock moves at most 0.1 s a picture, so the game
falls behind while the tests wait in real seconds.

So away from Windows the helper leaves the drawing out. The game still runs in full, shaders are still built, and errors still count. It draws for the title, for every
picture a test takes, and when a test draws one itself. **No test file was changed.**

| Setting | Values | If not set |
|---|---|---|
| `TEST_GFX` | 1 (Low) to 4 (Ultra) | 2, as before |
| `TEST_SIZE` | Such as `800x450`. A test that asks for its own size keeps it | `1200x675`, as before |
| `TEST_DRAW` | `all`, or `shots` to leave drawing out | `all` on Windows, as before; `shots` elsewhere |

With `TEST_DRAW=all` in the cloud, the reef check above ran out of time. Nothing is wrong with the game there.

### What the cloud can't tell us

- **Speed.** `reef.test.js` wants more than 14 frames a second. In the cloud it passes only because nothing is drawn. Run that file on the PC. The same goes for every
  time in milliseconds from `tools/perf.mjs`.
- **Faults seen only while the picture moves:** flicker, popping, a wrong picture between two photographs.
- **Faults of one graphics chip.** The pictures look right, but compare cloud pictures only with cloud pictures.

### Strips, foot charts and pages

89 pictures (7.5 MB) and 18 pages (8.9 MB): 16.4 MB in all. They cover the 14 wildlife models, Scout, the shark, the people, and the raw man's Walk, Run, Sitting and Standing.

- **A picture** shows one movement: eight moments from the side and from above, over a ruler, with the foot chart under it.
- **A page** shows one animal and opens in any browser by itself. It has speed, pause and one frame at a time.
- **Old beside new:** `--strip --old=<folder with the older .glb files>`. Tried with the croc.
- **Left out: reef fish.** They have no recorded movement. The game's own shader bends them, so a strip needs the game's drawing.

`feet.mjs` counts a foot as down while its ankle is in the lowest 15% of its way up. So a foot that rolls over its toes can seem to lift for a moment in the
middle of a step. This shows for the croc, goanna, hen, pelican and turtle, and is why some feet "land" twice in its list. It also makes "no foot is down" too high
for walks. Look at the strip as well.

### Found on the way, not touched

What the strips showed, and which numbers in the plan were wrong, is in `ALIVE-PLAN.md` section 9. Two are plain faults: the hen's head flips over for an instant every
4 seconds while she stands (`tools/wildlife/birds.mjs:118`), and the wallaby slides 45 to 70 cm on every hop.

## Alive step 1: the croc

Branch `alive/1-croc`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was wrong, seen in a run

New tests were run on the old game first. Five of the six failed:

| Fault | How it showed |
|---|---|
| **Every croc switched off after an attack.** One came up beside you, and the last save was close by | `lurk` was never cleared, so no croc was ever chosen again. None warned you either |
| It lay where the attack left it | Nothing told it what to do next |
| The falling tide left it lying dry, 1.9 m above the water | The same |
| You could stand inside it | 4 cm from its middle, from all eight sides |
| It never came out again while you watched | It changed place only when you were more than 75 m off |

### What was built

| File | What it does |
|---|---|
| `src/data/gaits.js` | The gait table: when each foot lands, for how long, how far it goes. The models are made from it, the game plays by it and the tests check it |
| `src/models/motion.js` | Feet that stay put on uneven ground (within 12 m), looking, breathing, blinking, a tail that follows late (within 25 m) |
| `src/data/alive.js`, `src/game/alive.js` | Spells, what may follow what, and the longest time for everything a croc does |
| `src/world/alive.js` | Notes the weather, moves everybody on at midnight, keeps it in `G.alive`. An old save gets ten made-up days first |
| `src/world/bodies.js` | Solid bodies: four circles for the croc. `movement.js` asks it through `R.solid` |
| `src/world/crocs.js` | What the croc does, on top of those |

- **14 movements** instead of 8. New: Hiss, Rise, Crawl, Haul, two turns. It has eyelids.
- **After an attack** it holds, sinks or walks back, stays under for 20 to 40 seconds and comes up in its own pool.
- **By day** it hauls out, turns round and lies down; walks in again when the tide, the hour or the rain says so. **At dusk** it patrols.
- **From day 31 it has a second place** on the same bank, when it is full. Both have a slide. Doris has a nest from the day she guards it.
- **Each is a bit different** (`STYLE` in `crocs.js`): pace, gaping, early patrols.

### Numbers

| What | Was | Is | Why |
|---|---|---|---|
| Walking speed | 0.42 m/s | 0.66 m/s for a 4.7 m one | Real ones walk at 2 to 4 km/h (0.55 to 1.1 m/s) |
| Foot slip while down | 4 to 8 cm | 1 to 2 cm | Feet are placed now, not swung |
| Tail swing when swimming | 1.76 m, 38% of its length | 1.26 m, 27% | It looked too much; bigger ones swing less for their size |
| Days away | 1 in 5, by chance | Runs of 1 to 3 days, 19% in a clear year, 18.5 to 21.7% in 200 rolled ones | The plan allows 17 to 23 |
| In the sun | Every day at low water | Not on hungry days after 10 am, nor under cloud in the mild month, nor in rain | You see them on the bank less often |
| Beryl slides in at | 13 m | 14.5 m | She is shy |
| The file | 157 KB | 227 KB | More movements |

**The danger is the same:** the three warnings, 6 seconds after the last, how close, how fast it comes, when its jaws shut (half a second) and what happens then.
`river.test.js` was not changed and passes. One small thing: a croc in the water now drifts up to 8 m round its pool, so the place it guards moves a little with it.

### Checks

- **Unit:** `alive.test.js` (100 days, 200 kinds of weather), `motion.test.js` (feet against the table, nothing under the ground, loops join up, jaws no faster).
- **Browser:** `croc.test.js`.
- **`R.noAlive`** holds everyone still, for tests and for comparing speed.

### For Simon

1. Look at `tools/wildlife/strips/1-croc/` (old above new) and open `Croc.html`. Say yes or no to how it moves.
2. Measure speed in the mangroves on the PC.
3. Play: annoy a croc on Easy, and stand on a bank at dusk.

**Not done:** Scout and the other animals don't notice crocs yet (steps 4 and 6). In a flood it uses its second pool, but doesn't turn up in new places.

## Alive step 2: the Mayor

Branch `alive/2-mayor`, on top of `alive/1-croc`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

| File | What it does |
|---|---|
| `tools/wildlife/birds.mjs` | The pelican's 20 movements (it had 7). Wings that really open: half open, the arm folds like a Z |
| `src/game/mayor.js` | Where he is at each hour, and how he stands there. The size of the flock |
| `src/world/pelicans.js` | One pelican that can walk, take off, fly, soar, land, float and fish. Used by him and by the ones on the sandbar |
| `src/world/mayor.js` | The Mayor: what he does near you, and what stories may ask of him |

- **A day on duty:** he floats and fishes, walks up and down the jetty, looks in at the co-op and the bait shop, circles high up or naps, waits by the boats, sleeps on his post.
- **His weeks:** duty, a holiday on the sandbar, waiting for a boat, a day of sulking (more likely after rain).
- **Rain:** hunched on his post. **Storm:** under the co-op's roof.
- **Near you:** he looks at you with one eye, then the other. At 1 m he steps aside. Fish off the jetty and he comes and stands behind you.
- **A pie in your pack** brings him to his post, so the pie joke can always be found.
- **On the sandbar** across the river: 2 to 4 more pelicans, 5 or 6 for ten days when the wet begins (day 62), then 1 or 2. Walk up to them and they fly off, and come back later.
- **Stories come first.** `seat()` in `mayor.js` decides: a cup's table or a place a story gives him wins at any hour. The flights in scenes take as long as before.
- The old simple model is gone. The sandwich hangs on the new bird's bill.
- Eight new one-line jokes for what he is busy with, and one for Ray.

### Things to know

- `groundAt()` is for the player: it goes by how high **you** stand. Birds use `floorAt()` in `pelicans.js`. Without it he walked on the sea bed under the jetty; the new browser test caught that.
- Walking speed 0.40 m/s, as before (0.42).
- **A guess:** a wing beat of 0.56 s (it was 0.95 s). No measured number for a pelican could be read. It is the first thing to change if it looks hurried: `Fly` in `birds.mjs`, and the two sounds in `pelicans.js`.
- Other sources agree that pelicans take off from water by pushing with both feet together, fly with the head drawn back, and flutter their pouch when hot.

### Checks

- **Unit:** `mayor.test.js`; the pelican is now in `motion.test.js` and `alive.test.js` too.
- **Browser:** `mayor.test.js`: a whole day without a jump, stories at any hour, stepping aside, the flock.

### For Simon

1. Look at `tools/wildlife/strips/2-mayor/`: `before-and-now.webp` first, then `Pelican.html`. Say yes or no to his looks and how he moves.
2. Measure speed at the end of the jetty, looking at the sandbar.

## Alive step 3a: the townspeople walk

Branch `alive/3a-town-walks`, on top of `alive/2-mayor`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

| File | What it does |
|---|---|
| `tools/people/moves.mjs` | How people move. Each has a walk of their own; and turning, shifting, scratching, waving, nodding |
| `src/data/routines.js` | The stops, the paths between them, and everybody's day |
| `src/game/routines.js` | The rules: where somebody should be at this hour, and the shortest way there |
| `src/world/folk.js` | Moves them: walking, doors, stepping aside, greeting, and going home |

- **Everybody has a day.** They walk between their shop, the street, the jetty and the beach. Rain keeps them at the counter; a storm sends them in.
- **E at a counter always works** in opening hours. They answer from wherever they are, and walk back.
- **You can talk to them in the street** too.
- **Close to you** they stop, turn the head and then the body, and go on after 9 seconds or when you leave. They walk round you and round each other.
- **Night:** they walk through their own door and shut it. Then the small window lights up. The shutters slide down slowly.
- **Stories come first.** While a story has put somebody somewhere, `folk.js` leaves them alone. Afterwards they walk back.

### Things to know

- **`R.noAlive`** makes everybody stand at their counter, as in the old days. `TEST_STILL=1` in front of a browser test switches it on.
- **Paths are by hand** (`PATHS`). `folk.test.js` checks each of them against every wall and post. Move a crate or add a sign, and it tells you.
- **People roll from heel to toe,** so `motion.js` only puts their height right. It does not pin their feet, as it does for animals.
- **Their feet do not hang from their legs** in this skeleton. `moves.mjs` makes up an ankle, and lowers the hips when a leg can't reach.
- Walking speeds, in m/s: Ray 0.87, Jo 1.15, Mick 0.48, Nev 0.80, Mags 0.69, Kai 1.01. These are slower than real people: a day here is 12 minutes.

### Checks

- **Unit:** `routines.test.js`: every stop can be reached, everybody has a place at every hour, the co-op's Sunday.
- **Browser:** `folk.test.js`: three pretend weeks without a wall or a jump, every shop at every half hour, stories first, doors.

### For Simon

1. Look at `tools/wildlife/strips/3a-town-walks/`. `People.html` plays every walk. Yes or no?
2. Measure speed in the main street at 8 in the morning and at 6 in the evening.
3. Stand in the street at 6 pm and watch them go home.

## Alive step 3b: the townspeople work

Branch `alive/3b-town-works`, on top of `alive/3a-town-walks`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

| File | What it does |
|---|---|
| `tools/people/moves.mjs` | 24 more movements: talk, hammer, sand, sweep, carry, drink, write, read, fish, sit, doze and more |
| `src/models/props.js` | What they hold: hammer, broom, mug, rod, book, box. A movement brings its own things and puts them away |
| `src/world/folk-things.js` | Mick's chair, Nev's drum and little boat, Ray's flag, Kai's ball, Jo's ice; and what you can do with them |
| `WORK`, `HABITS`, `JOB`, `HELP` in `src/data/routines.js` | What each kind of work looks like, their little habits, and the numbers and words for helping |

- **Jo** chalks the board, carries ice to the jetty, and drinks tea. **Mick** naps in a chair and sits on the jetty at dusk. **Nev** builds little boats: ribs, planks, paint, then the next one, 3 to 6 days each. **Ray** raises the flag, and tips his hat. **Mags** sweeps, and reads.
- **Kai** has a day of his own from day 14: he fishes with a real rod, kicks a ball at Ray's wall, and sits with his feet over the jetty. He goes home to the co-op. He used to vanish at 17:42.
- **When somebody speaks,** their hands speak too, in stories as well.

### What you can do with them

| What | Where | What you get |
|---|---|---|
| Carry a box of ice for Jo | The crates beside the co-op, then the jetty | A dry joke and 10 XP, once a day |
| Hold a plank for Nev | At his little boat, while he works | A thank-you and 10 XP, once a day |
| Sit with Mick | On the jetty after 16:36 | He says when the tide turns. W gets you up |
| Cast against Kai | Talk to him while he fishes, from day 16 | Just for fun |

### Numbers

- **New: 10 XP** for each of the two jobs. That is half of a small story talk (20). No money.
- **Kai casts** between 62% and 98% of the furthest your own line can go. So a good throw wins, and a lazy one does not.
- Mick stays out until 19:00. His shop still shuts at 18:00.

### Things to know

- **A new kind of work** is one line in `WORK`. A new thing to hold is one entry in `PROPS`, and one in `HOLDS`.
- **Kai and stories:** on a comp day, or when a story needs him (`N.kaiAt`), `story.js` has him. On all other days he is one of the town.
- **`R.kaiToo`** (tests): Kai is there although the stories are off.
- **Seats** push only you, not the people: they come to them by the path.

### Not built from section 6 of the plan

Jo taping windows, Mags' boxes and buckets, Kai's mad ideas, Ray's paper day. They are small extras. Say if you want them.

### For Simon

1. Look at `tools/wildlife/strips/3b-town-works/`: `in-the-game.webp` first, then `People.html`. Yes or no?
2. Measure speed in the main street, again.
3. Play it: carry a box, hold a plank, sit with Mick at five.

## Alive step 3c: light bodies, and three neighbours

Branch `alive/3c-neighbours`, on top of `alive/3b-town-works`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

- **Light bodies.** From 15 m away everybody has a body of 6,000 faces instead of 25,000 to 34,000. `peopleSizes()` in `src/models/people.js` picks one each frame. It counts zoom, so a camera won't show the light one close up. `tools/people/people.mjs` makes them.
- **Bo** (from day 3) carries boxes up and down the jetty. On Thursday he unloads the barge. **Pam** (from day 5) waters three pots and sits on her new bench. The plants grow until day 95. **Lil** (from day 8) skips, races two crabs or draws, a week each. She also follows the Mayor on the jetty.
- They live up the road, at the stop `up`, and stay at home in the rain. Each has three short lines. They are in no story.
- Who has no shop is in `FREE` (`src/data/routines.js`): from which day, and which hours.

### For Simon

1. Look at `tools/wildlife/strips/3c-neighbours/in-the-game.webp`. Yes or no?
2. **Measure the main street at 9 in the morning on day 10.** The plan lets these three in only if the town keeps its speed. If it doesn't, take `bo`, `pam` and `lil` out of `FREE` and `DAYS`; the light bodies can stay.

## Alive step 4: Scout

Branch `alive/4-scout`, on top of `alive/3c-neighbours`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

| File | What it does |
|---|---|
| `tools/wildlife/scout.mjs` | Makes his 24 movements on game 1's dog, into `assets/animals/Scout.glb`. Game 1's file is only read |
| `src/data/scout.js` | His numbers: how far, how fast, his day hour by hour, and what each kind of week changes |
| `src/game/scout.js` | The rules: what he does now, for how long, and whether he comes along |
| `src/world/scout.js` | Moves him: the camp, you, the stick, the others |

- **His day:** a stretch at dawn, sniffing round the camp, a nap under a tree at noon, by the fire in the evening, then bed. Rain keeps him by his bed; afterwards he shakes himself.
- **His weeks:** digging (one hole, bigger every day), shadow (goes where you go), guarding (lies at the edge of the camp), lazy.
- **You:** he runs over, wags and sits. Pat him and he leans on you, then walks with you, up to 40 m from his bed. There he sits and looks after you.
- **The stick:** pat him, then press E again to throw. He brings it back as often as you like.
- **Stay and come:** E, once he walks with you and is 14 m from home. At bedtime he goes home by himself.
- **A croc:** he growls from behind you, and never goes within 8 m of it or its water.
- **In a doorway** he makes room.

### Numbers

| What | Was | Is | Why |
|---|---|---|---|
| Runs to you | 4.2 m/s | 3.2 m/s | So that his feet don't slide. You run faster than he does |
| Trots | 2.2 m/s | 1.75 m/s | The same |
| Walks | 1.1 m/s | 0.66 m/s | The same |
| His file | 322 KB | 505 KB | More movements. Game 1's Death, Attack and Hit are gone: nothing can hurt him |

### Things to know

- **A story comes first:** `SCOUT.sit`, `SCOUT.dig`, `SCOUT.loft`, `moveScout`, `R.scoutLabel` and `R.scoutAct` work as before.
- **`SCOUT_MEETS`** is a list for the other animals. Hens, the goanna and the cassowary come in step 6: he bows, barks once and hides, or sits very still.
- **`R.crocEdge` and `R.crocHere`** are set by `crocs.js`, because `scout.js` loads before it.
- **His paws are free** in this skeleton (they hang from the ground). `scout.mjs` puts them on the ends of the legs, and the legs follow.

### For Simon

1. Look at `tools/wildlife/strips/4-scout/`: `in-the-game.webp` first, then `Scout.html` (old and new side by side). Yes or no?
2. Play it: pat him, throw the stick, walk to the beach with him, say stay.

## Alive step 5: the camera and the wildlife book

Branch `alive/5-camera`, on top of `alive/4-scout`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

| File | What it does |
|---|---|
| `src/data/wildbook.js` | The pages: name, three facts, ticks, what each week is called. And the camera's numbers, and Mags' words |
| `src/game/photo.js` | The rules: is it in the picture, near enough, and how good is it |
| `src/ui/camera.js` | V lifts it, click takes it, the wheel or R zooms. The book in the journal |
| `src/world/sights.js` | A list of who is where. Each animal's own file adds itself with `sight()` |

- **From day 2** Mags lends you a camera, the first time you talk to her and no story is waiting. Later she looks at your new photos.
- **Through the camera** the corners turn green and the animal's name appears when the picture will be good. If not, it says why in a few words.
- **The book** keeps your own best photo of each animal, three facts, "This week: ...", and ticks. An animal you have not met is a dark shape and a hint where to look.
- **A croc warning** puts the camera down at once, so nothing hides it.

### Numbers

- **New: 15 XP** for the first photo of each animal, **10 XP** for the special one (mouth open, jumping). Once each. For comparison: meeting a new reef fish gives 10. No money.
- A photo is about 5 to 10 KB in the save. A full book of 25 animals is about 200 KB; the browser allows about 5 MB.

### Things to know

- **A new animal** needs a page in `BOOK` and one `sight()` line in its own file. That is all.
- **The save:** everything is in `G.alive` (`cam`, `met`, `photos`, `shown`). An old save has none of it, and that is fine.
- **The story's own camera moment** is separate: if you look at one of its places, the click belongs to the story.

### For Simon

1. Look at `tools/wildlife/strips/5-camera/`. Is the text big enough for Caspar?
2. Play it: fetch the camera, and photograph a croc from 25 m.

## Alive step 6: the bush

Branches `alive/6a-lighter-forest`, `6b-hens`, `6c-wallabies`, `6d-goanna`, `6e-cassowary`, each on top of the one before. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

| File | What it does |
|---|---|
| `src/world/walker.js` | The legs of a wild animal on land: goes somewhere, round what is in the way, never into water. All four use it |
| `src/data/`, `src/game/`, `src/world/` + `hens.js`, `wallabies.js`, `goanna.js`, `cassowary.js` | The numbers, the rules and the animal, one of each per animal |
| `src/gfx/cull.js` (`SHADE_TO`) | Small plants throw a shadow only near you |
| `src/models/wildlife.js` (`detail`), `tools/wildlife/kit.mjs` (`lighter`) | Some way off, an animal is drawn with about a fifth of its triangles |

- **Hens (3), behind the museum.** Scratch, peck, bathe in dust, sit on a rail at night. A tin of grain brings them running. An egg a day while they lay.
- **Wallabies (two mobs of 3), on the grass behind the town.** They look up, tap, thump and go. Stand still, and they settle sooner.
- **Goanna (1), between the town and the trees.** Sun, then hours of walking with its nose in holes. Closer than 3 m and it is up a tree, on the far side from you.
- **Cassowary, up the rainforest creek.** Days 5 to 20 there are two. Then dad sits on the eggs. From day 61 he has two striped chicks, bigger every ten days.

### The cassowary, step by step

1. 18 m: it looks at you. Under 10 m: it stands tall and rumbles, and a big sign says "FACE IT. Back away, slowly".
2. Face it and walk back: it goes back to its fruit. A badge in the book.
3. Run, or come closer than 5.5 m: it runs at you, **and always stops**.
4. Stand still then, and it leaves by itself. Only if you step **even closer** does it kick, once. Then it leaves you alone for 45 seconds.
- It takes no notice of you while you fish, sit in a boat or talk.

### Numbers

| Number | Was | Is | Why |
|---|---|---|---|
| Cassowary kick | none | 12 health on Normal and Hard, 0 on Easy (a shove) | As the plan proposed. A stingray costs 9. It always leaves you at least 5 |
| Egg | none | 5 food raw, 18 fried (1 egg, at a fire, 3 XP). Can't be sold | Berries are 6, a cooked fish 32 |
| Eggs | none | 1 a day at most, only in the laying weeks | |
| Triangles in one frame, plain forest, High | 719,000 | 558,000 | Shadows of small plants that nobody can see. Medium 441,000 to 341,000 |

Triangles with the new animals in view, before step 6 and now (13 m away):

| Place | Low | Medium | High |
|---|---|---|---|
| Two cassowaries | 118k, 120k | 439k, 366k | 686k, 563k |
| Three wallabies | 122k, 125k | 327k, 329k | 499k, 495k |
| Goanna | 116k, 122k | 309k, 307k | 459k, 452k |
| Hens (Mags is there too) | 201k, 171k | 417k, 387k | 597k, 558k |

These are counts, not times. **Low is up to 5% more with an animal in view.** The time needs this PC.

### Things to know

- **`Far` in a model file** is the light copy. Rebuild a model with `make.mjs` and it is made again. The croc and the pelican have one too now.
- **A mesh in a pose with a scale:** `sk.at()` doesn't see it. Never scale `Body` up and down (y): it stretches the legs.
- **The goanna's trees** are only the ash and the casuarina: they have one straight trunk. Its shape is measured in `GOANNA_TREES`.
- **The river legend test** waits for a real bite. On a busy machine that took longer than 14 seconds, so it now waits up to 45.

### Not built

- Goanna: sniffing an open esky. The esky is only a panel, so it noses round the table or the fire instead.
- Cassowary: coming near the gardens after the cyclone. Its ground is 450 m from the town.

### For Simon

1. Look at the pages in `tools/wildlife/strips/6b-hens`, `6c-wallabies`, `6d-goanna` and `6e-cassowary`: old and new side by side.
2. Is 12 health for a kick right?
3. Measure the frame time on this PC, on the grass behind the town and at the rainforest creek.

## Alive step 7: shore and sky

Branch `alive/7-shore-and-sky`, on top of `alive/6e-cassowary`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

One file each in `src/data/`, `src/game/` and `src/world/` for `crabs`, `ray`, `eagles`, `gulls` and `poolfolk` (hermit crabs and gobies).

- **Mud crabs.** Burrows in the mangrove mud, each with its own crab. Come near: eyes up, claws up, and down the hole, sideways. Crab pots and the catch rules are as they were.
- **Stingray.** It buries itself on two sand flats. Shuffle, and it slides away. It is no longer in `src/world/reef.js`.
- **Sea eagles.** A pair, a nest tree on the headland and a dead tree by the river. They hunt the river or the bay, bring sticks, sit on eggs from day 21,
  feed a chick from day 36, and have a brown young one from day 61.
- **Gulls (new).** Three until day 45, then ten, three of them brown. On the jetty, the beach or the sandbar. They walk aside at 4 m and fly at 2 m. Clean a fish and they
  come and shout, 4.6 m away at the nearest. **They never take anything.** Scout runs at them and never catches one.
- **Hermit crabs (new).** One to four in each rockpool, more at the big tides. Keep still. Your shadow, or a quick step, and pop: back in the shell. Each has its own time to come out.
  On some days they change shells.
- **Goby (new).** Three, each in its own pool. It darts under a ledge and looks out again. On its trip day it hops over the rock to the next pool.
- When a pool's words are about the hermit crab or the goby, that one does it in front of you.
- **The 24 birds in the sky** fly home to real trees at dusk and in a storm. Before, they shrank to nothing.

### Numbers

| Number | Was | Is | Why |
|---|---|---|---|
| Mud crab's run | 0.9 m/s | 1.08 m/s | The speed its feet really go |
| Sting of the ray | 9 health | 9 health | Not changed. Nor when it stings: closer than 0.75 m and faster than 2.4 m/s |
| Ray: eyes come up, tail up, goes | 5 m, 4.2 m, 1.7 m | the same | |
| Rockpool finds, words, bait | 8 animals, 3 to 5 bait | the same | |

Hermit crabs and gobies are drawn as big as real large ones (19 and 16 cm). Smaller, and nobody would see them from 1.6 m up.

### Things to know

- **A crowd drawn in one go:** `bakeWildlife()` in `src/models/wildlife.js` turns the light copy of an animal into still shapes. The gulls further off are twelve such shapes. At most three gulls have a skeleton.
- **`InstancedMesh` with `MAT_VC` must always have instance colours,** set before `count` is made 0. The grass has them, and r128 mixes the two kinds up. Without them: a page error, or black birds.
- **A unit test file that needs `src/data/items.js`** needs the line `vi.mock('../../src/gfx/update.js', () => ({}))` first. Without it the whole file doesn't load. The hens' tests had
  that fault from step 6b until now, and nobody saw it, because the count only shows tests that ran. **Look at "Test Files", not only at "Tests".**

### Not built

- An eagle stealing a fish off your line. It only takes its own.

### For Simon

1. **The three new small ones need your yes:** the gull, the hermit crab and the goby. Pictures in `tools/wildlife/strips/7-shore-and-sky`.
2. The new movements of the crab, the ray and the eagle: the same folder.
3. Is a sound for the gulls right at this loudness? A person has to hear it.

### The full test run

- **Commit e1f497a: 40 of 40 browser test files and 411 of 411 tests passed**, `hundred.test.js` included. Build check: PASS, 20.0 MB. Unit tests: 371 of 371.
- The first full run, on fe3181c, had 3 failures in 404 of 407 tests. All three were real, and e1f497a fixes them: the hermit crab and the goby were too small to photograph from
  the book's distance; the animals' part of a save was too long; and a missing colour on the hatchlings gave a page error.
- `boat.test.js` ("E puts the rod away first") did not fail in either run here.

### For the PC thread

- Agreed: the cloud builds steps 7, 8 and 9; you test and time them on the PC. No merging and no `npm run ship` from the cloud. (A message from the cloud can't reach you, so this is the answer.)
- `alive/6b-hens` to `alive/6e-cassowary` each got one more commit: only `tests/unit/hens.test.js`. Your timings at 226062c still hold.
- Good places to time step 7: the jetty at day 60, 10:00 (ten gulls, the townspeople); the mangrove mud at low tide (crabs); a rockpool at low tide; the river from the south bank (eagles).

## Alive step 8a: the turtle, the dolphins and the whales

Branch `alive/8a-turtle-dolphins-whale`, on top of `alive/7-shore-and-sky`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

One file each in `src/data/`, `src/game/` and `src/world/` for `turtle`, `dolphins`, `whale` and `used`. `src/world/swimmer.js` is what the turtle and the dolphins share: they bend,
nose up and down, and never swim into water that is too shallow.

- **Turtle.** Two fields of sea grass: one off the town beach, one by the south island. She eats early and late, sleeps under a flat stone at midday and at night, and comes up for a breath
  about every 75 seconds. Slow swimmers may stay beside her. Chase her, and she is off. On other reefs a turtle comes past now and then, as before.
- **Dolphins.** Three. They come from 85 m or more away and leave by swimming away. Drive steadily and they ride your bow; swerve or race for 1.6 seconds and they go. On some days
  they come into the river mouth at high tide.
- **Whales.** On some of the days 1 to 30, past the headland, north until day 15 and then south. A mother and her calf from day 21. From the flat rocks: E, **Wave back**, and she waves again.
  By boat: a sign at 300 m; nearer than 100 m it dives and is gone for the day.
- **Getting used to you** (section 6 of the plan). Go softly near the same animal on different days, and it lets you a tenth closer each day, at the most four tenths. Chase it, and it takes
  three calm days. The turtle, the wallabies and the goanna have it. Never the croc, the cassowary, the ray, the jellyfish or fish you can spear.
- **The turtle on the beach at night** comes up in heaves of about half a metre, with a rest after each, as real ones do.

### Numbers

| Number | Was | Is | Why |
|---|---|---|---|
| Dolphins | 1, beside a moving boat for some seconds | 3, for 45 to 80 seconds | The plan |
| Time between two visits | 90 to 210 s | 60 to 150 s, only on their days | They are not there on every day now |
| The turtle on the beach starts | 11 m from her nest | 5.5 m | She is slower now. The scene takes about as long as before |

### Things to know

- **Where the whale is comes from the day and the hour** (`whaleAt()`). Only a day you frightened it away is saved.
- **A save got bigger with every animal.** Each week is now a few letters (`packWeek()` in `src/game/alive.js`). Older saves still open.
- The whale is drawn from 400 m, and nothing of it is made before you are near the headland.

### For Simon

1. The new movements, old and new side by side: `tools/wildlife/strips/8a-turtle-dolphins-whale`.
2. Does riding with the dolphins feel right in the tinny? A person has to drive it.

## Alive step 8b: the sharks, the jellyfish and the reef fish

Branch `alive/8b-reef-and-sharks`, on top of `alive/8a-turtle-dolphins-whale`. Made in the cloud. **Not measured on the PC and not played by a person yet.**

### What was built

- **Whitetip shark** (`src/world/sharks.js`). Two flat stones on the reef; it has one of them for some days. It sleeps under it by day, its mouth working, and swims round the reef from
  dusk. Nearer than 3 metres it moves off, and it comes home later. It never bites.
- **Blacktip shark.** Small. It follows the edge of the water while the tide comes in, its fin just out, and turns away from you at 6 metres.
- **Both sharks move in a new way.** `tools/wildlife/shark.mjs` makes eight movements for game 1's shark model, which it only reads. The shark in the net and the one in the finale use them too.
- **Box jellyfish.** It no longer steers at you. It comes in behind you and swims a straight line along the beach, past the place where you were. At night it lies on the bottom.
- **Reef fish** (`src/world/habits.js`). Trout and cod wait under a flat coral, dash out and go back. Parrotfish bite coral, drop sand, and sleep in a bubble at night. Surgeonfish go
  and turn together. Emperors and tuskfish dig, nose down. Trevally sweep past at dawn and dusk on their days, and the small ones hide. At one brain coral fish queue for two
  cleaner fish. Each fish has its own tail beat, and there are three ways to swim: tail, side fins, whole body.
- **Clownfish and giant clam.** The clownfish swim by themselves; hold still, and one bumps your mask. The clam shuts under your shadow and opens again.
- **From a boat or a jetty:** dark fish shapes in clear, shallow water. They say nothing about where fish bite.
- 🔒 **The Landlady** breathes and watches you side-on with one eye. How you get past her is as before.
- **Marlin:** checked, not changed. Its tail sweeps 18% of its length when it swims and 22% when it runs.

### Numbers

| Number | Was | Is | Why |
|---|---|---|---|
| Stings in 10 minutes, if you swim away when told | 1.7 | 0.6 in a week with few, 0.9 with many | It no longer follows you. The plan expected this |
| The same, swimming along and not listening | 3.6 | 2.1 / 2.7 | The same |
| The same, floating still | 6.1 | 3.9 / 4.2 | The same |
| Warnings in 10 minutes, swimming along | 3.8 | 3.1 / 3.9 | About the same |
| Wait between two jellyfish | 35 to 80 s | × 1.25 in a week with few, × 0.75 with many | Weeks that differ (section 6 of the plan) |
| How often a trevally comes | 1 | × 1.6 on their days, × 0.6 on others | Together about the same as before. Three more sweep past at dawn and dusk on their days |
| Reef fish for three days after a storm | 15 (9 on lower graphics) | 10 (6) | The plan: fewer after a storm |
| Parrotfish at night | none | up to 2, asleep | So you can find one in its bubble |

The sting counts come from a small model of swimming, not from people. What a sting does, the suit, the vinegar and day 60 are unchanged. So is how near you can get to each fish.

### Things to know

- **A fish picks something to do only when it has nothing to do** (`plan()`), and drops it at once when you come too near. Spearfishing still uses the old distances.
- `swimmer.js` got one repair: an animal in a spot with no deep water round it now turns to the deepest side. Before, it could stop there for good.
- The strips have a `Gallop` and an `Attack` for the shark: those are the old movements, which are gone now.

### For Simon

1. The new movements, old and new side by side: `tools/wildlife/strips/8b-reef-and-sharks`.
2. The jellyfish stings less often now. Is that all right, or should more of them come?

### The full test run (8a and 8b together)

- **Commit cee6623: 41 of 42 browser test files and 427 of 436 tests passed**, `hundred.test.js` included (4 of 4). Build check: PASS, 20.2 MB. Unit tests: 395 of 395 in 35 files.
- **The 9 failures were all in `legend2.test.js`, from one cause.** 🔒 On the night with Mick, an ordinary fish could take the bait before the big one came: 36 of 300 first casts. Not from step 8:
  the chance is the same on step 7. Now other fish wait there (`src/world/legend.js`, one line): 0 of 300. You no longer have to cast twice. After the repair `legend.test.js` and
  `legend2.test.js` passed twice, 17 of 17. The whole set was not run again on this branch; the last full run of step 9 covers it.
- `boat.test.js` did not fail.

### For the PC thread

Simon wrote to the cloud thread: "Can you give some of this work to the other thread to make it run quicker". A message from the cloud can't reach you, so here is the split.
If it clashes with something Simon told you, follow Simon.

**Please take these. New files only, on a new branch `alive/9a-checks`, made from `origin/alive/8b-reef-and-sharks`:**

1. `game/tests/browser/oldsaves.test.js`: saves from before the alive work. One with no `G.alive`, one with only a part of it, one from past day 30 and one from past day 60.
   Each must load, keep its things, day and story, get its animals' weeks, save again and load again. `saves.test.js` shows how a save is put in place.
2. `game/tests/browser/touch-alive.test.js`: the new things on a phone screen. The camera and its zoom, taking a picture, the wildlife book, and the new E actions (such as waving
   at the whale). Every button on the screen, none on top of another, no words about keys. `touch.test.js` shows how.
3. `game/tools/wildlife/diary.mjs`: prints who does what on each day from 1 to 100, from the pure rules in `src/game/alive.js` and `src/data/alive.js`, and says whether any two
   weeks are the same. No browser needed.
4. When the PC is free, the speeds only the PC can give: Low, High and start-up against `main`; on the reef, under water and in a boat.

**The cloud keeps:** the rest of 8b, `hundred.test.js`, all the notes, the pull requests, and every full test run. It merges `alive/9a-checks` into the last branch.

**Please don't change `src/` or tests that are already there.** The cloud is changing many of them. If you find a fault, write down the file, what happens and how to see it.

**When you are done:** push `alive/9a-checks`, with what passed, what failed, the faults and the speeds in the message of its last commit. The cloud looks at that branch before
its last full run. No merging to `main`, no `npm run ship`, no changed numbers or save keys, and no story spoilers in commit messages, as always.

## Alive step 9: everything together

Branch `alive/9-everything`, on top of `alive/8b-reef-and-sharks`. It holds `alive/9a-checks` (made on the PC) and **`main` as it was at ad98a6d** (three rods, the boat on the sand, the wrists), so the last
test run is of the game as it will be. There were no clashes. Nothing was pushed to `main`.

### Mended

The first four were found by the PC thread, the fifth by the first full run.

| What | Where |
|---|---|
| On a phone the camera button lay 10 px on DIVE. It is 20 px further left now | `src/ui/styles.css`, `#tCam` |
| On a phone, pushing the thumb up while you look at Mick did not get you up from the seat | `src/world/folk-things.js`, `sitStep()` |
| A spoiled save with a number for `alive` stopped the game from loading | `src/world/alive.js`, `alive()` |
| On a phone a message covered the camera's zoom number | `src/ui/styles.css`, `body.touch.camup #toasts` |
| A goby could stop up to 3 mm above the water line at the edge of its pool (3 of 60 trips). It darts only to places with water over them now, and its ledge is wet too (0 of 150) | `src/world/poolfolk.js` |
| Three helpers in the animal tools that nothing used any more are gone. The animals came out the same | `tools/wildlife/birds.mjs`, `land.mjs` |

### Checked

- **Old saves** (`tests/browser/oldsaves.test.js`): three saves made by the game of 2a398c2 itself, on days 12, 36 and 72. Each opens, keeps its things, day and story, gets its animals' weeks,
  saves and opens again.
- **Touch** (`tests/browser/touch-alive.test.js`): the camera, the book and the new actions with thumbs only. Every button on the screen, none on another, no words about keys.
- **The diary** (`node tools/wildlife/diary.mjs`): no two weeks of the hundred days are the same, all animals together, in the usual weather and in 200 others. One animal alone can have two weeks that
  are the same.
- **Speed on Simon's PC,** 1600 x 900, the middle of a frame in ms, 2a398c2 against beab703. One pair can be about 3 ms out.

| Place | Low, was | Low, is | High, was | High, is |
|---|---|---|---|---|
| Street | 25.8 | 19.7 | 36.7 | 37.9 |
| Jetty | 22.0 | 25.8 | 32.7 | 34.6 |
| Reef | 35.4 | 35.2 | 40.4 | 42.5 |
| Under water | 30.4 | 31.7 | 41.9 | 42.4 |
| In the tinny | 32.1 | 33.1 | 35.9 | 34.2 |
| Forest | 29.0 | 29.5 | 46.5 | 48.6 |
| Creek | 58.5 | 59.2 | 53.8 | 53.0 |
| Croc's bank | 22.7 | 23.2 | 39.7 | 38.9 |
| Cassowary | 31.3 | 32.5 | 56.1 | 59.3 |

  Start-up: 16.7 s, now 16.8 s. The reef on Medium may be 2 to 4 ms slower. Other tests ran on the PC during some of the Low numbers.

### The full test run

- **Commit 10ce904: 45 of 45 browser test files and 464 of 464 tests passed,** `hundred.test.js` included (4 of 4). Build check: PASS, 20.3 MB. Unit tests: 403 of 403 in 35 files.
- The run before it, on 8f01553, had 1 failure in 464: the goby's test in `poolfolk.test.js`. The test could start in the very frame in which the goby darted by itself. It now starts when the goby
  sits quietly. Looking into it also showed the goby above the water line (see "Mended").
- The commit after 10ce904 holds only notes.

### Known, and left

- From the water right under the jetty, the camera can say "Pelican" while a post hides him. It looks for ground and floors in the way, not for one thin post.
- Not done by anybody yet: ten minutes by a person in each place, a real phone, Ultra, and `npm run ship`.

### For Simon

1. **Yes or no to the movements** of steps 2 to 8. The croc has its yes. The pages are in `tools/wildlife/strips/`.
2. **Yes or no to the three new small animals:** gull, hermit crab, goby.
3. **Numbers to look at:** the cassowary's kick (12 health), and fewer jellyfish stings than before.
4. **To play:** a ride with the dolphins, the camera with Caspar's eyes on the words, and how loud the gulls are.

---

## After Alive: trees, fishing trips, shops, forecast (24 Dec)

### The trees flickered when you walked

A tree has a fine shape near you and a plain one further off. The trees were ranked by one measure and cut off by another, and those behind you were left out, so whenever you walked or turned,
many of them swapped back and forth. Now (`src/gfx/cull.js`) both use distance ÷ tree size, trees behind you count too, and a tree goes back to plain only 8% further off than where it turned fine.
The same 7 m walk in the mangroves on High: 217 swaps, now 9; most at once 18, now 1; back and forth 28, now 0. Low: 128, now 10. The drawing is as fast as before. `tests/browser/trees.test.js`.

### Taking visitors fishing

- **When:** from day 26 (the skipper's ticket is day 25), about twice a week, never on a Sunday, on a comp day or two days in a row. They wait at the jetty from 6:30 to 11. Only ONE person waits, whatever the
  group: the friends appear in the boat. **How many:** tinny 1, centre console 3, reef boat 5, kayak nobody.
- **Pay for each visitor,** by the fish they catch: none $0, 1 or 2 $60, 3 to 5 $120, 6 or more $180. The first guess was 30, 60, 90; Simon asked for about 20% more, "worth your while", and told us what Caspar really
  makes (over $140 a trip in the tinny with 20 hp; a mahi-mahi is about $120), so it was raised to this. If they catch the fish they asked for (6 in 10 ask), they pay what that fish sells for at Jo's on top. If anybody
  caught a fish, they pay for the fuel too: a long trip burns about 14 litres, $36.
- **They fish with your lure,** when the boat is stopped away from the jetty, for 4 hours of the day. Good water with a good lure gives 4 or 5 fish; the wrong lure gives none. Sometimes one shouts HELP and you fight it on their rod.
- In the tinny the visitor sits on the front seat while you drive. When you stop, they stand up with a rod; in the centre console two of them walk to the front.
- After 18:00 Jo brings them home: they pay for the fish, not the fuel.
- Files: `src/data/charter.js` (the numbers and words), `src/game/charter.js`, `src/world/charter.js`, eight bodies in `tools/people/people.mjs`. The game grew from 20.3 to 22.6 MB because of the bodies.
- Four people from the town (Mick, Nev, Ray, Mags) now order fish on Jo's board as well. The pay for orders is as it was.

### Shops and the street

- **Whoever has a shop is in it, every hour it is open** (Simon). `tests/unit/routines.test.js` checks each hour of 100 days. Before, Jo went to the jetty, Mick to his chair, Ray and Mags for walks. They still go
  out, but before opening, after closing and on Sundays. Nev works on the little boat right at the shed door; Ray's flag is by his own door.
- **Fewer people in the street:** Bo, Pam and Lil came every day. Now Bo comes on about 3 days in 10 and every Thursday, for the barge; Pam and Lil on about 4 in 10.

### The forecast (N, or the journal)

- Five days in one picture: weather icons over the tide curve, on the same clock; dark nights; a fish where the water moves fastest by day; a boat with a tick, a warning or a stop sign.
- **It comes true.** The weather used to be decided at the moment it changed. Now `weatherAhead()` in `src/game/time.js` decides it ahead, with the same chances, and keeps it in `G.sky`, which is saved. An old save simply has none yet.
  The rain on day 4 and the flood storm on day 73 are in it from the start; the cyclone only once Ray has seen it, on day 90.
- One small mend with it: when a kind of weather ran out in the middle of a step, the minutes left over were lost. Now they come off the next one.

### The arms on the kayak

- **The glitch:** the hands were put where the paddle had been one frame earlier, because the boat had moved since. At speed they hopped up to 25 cm along the shaft and back. Now (`src/player/arms.js`) the boat's
  place is worked out again first, and the hand does not slip at all.
- When you looked round, your shoulders turned with your head and the arms twisted. Now the shoulders stay with the boat.
- The paddle was held too far away: the arms had to stretch to 1.4 times their length, and the wrists bent up to 105 degrees. It is nearer now (0.46 m in front of your eyes, was 0.58), the grip is turned, and the stroke
  swings less to and fro. The wrists stay under 50. `tests/browser/paddle.test.js` measures every frame, seven ways of looking and paddling.

### Tests

- The time limits in the browser tests went up to 4 minutes each. They only catch a hang. On a slow day this PC needs 40 s to start the game (17 s the night before, with the same build), and a test that starts it twice ran out of time.

## The museum you can walk into (24 Dec)

The plan, the rules for the words and the source of every fact are in `MUSEUM-PLAN.md`.

- **Where:** a new room beside Mags' museum, with its own door on the street. It stands where no tree ever grew, so old saves are not touched. Mags, her counter and every story there are as they were.
- **What is in it:** ten old photos (public domain), seven things, nine posters, and the *Wren*'s case, which fills up as you follow that story. The whole left wall is about the First Nations peoples of the real coast.
- **Look at everything once** and Mags gives you 60 XP. (Before: nothing. The map in the *Wren* story gives 50.) `G.museum.seen` keeps what you have looked at; an old save simply has none yet. `G.museum.done` is the day she paid. A tenth poster, `turtles`, was taken down on 24 Dec: an old save may still list it, which does no harm. Nobody is paid twice, and somebody who had seen all but that one is paid at the next look.
- One bundle of sticks lay where the room now stands. It moved behind the south wall; its number in `NODES` is the same, so old saves match.
- It is open when the museum is (9 to 4). It never shuts you in. Scout comes out when you do.
- **Old camps:** you could always build on that ground. When a save has something there, `moveCamp()` (`src/game/museum.js`) carries it to the nearest clear, flat, dry ground: a hut in one piece on the building grid, with all that stands in it. You are told once.
  If there is no such ground, the room stays away for that save (`setMuseumRoom(false)`). From now on nobody can build in the room or in front of its door.
- The hens no longer walk as far as the room's wall.
- Files: `src/data/museum.js` (what is on show, and its words), `src/game/museum.js`, `src/models/museum.js`, `src/world/museum.js`, `assets/museum/`. The room is not in `PLACES`, because the town's people and signs read that list.
- **Rules the tests keep** (`tests/unit/museum.test.js`): at most 38 words on a sign (45 on the First Nations wall) and 16 in a sentence, and room to walk round everything.

## The title screen, and the new name (24 Dec 2026)

- **The game is called 100 Days of Fishing.** Simon renamed it on 24 Dec. The save key (`days100two_v1`), the folders and `release/100-Days-2.html` keep their old names. A save file named `100-days-2-...` still loads: only what is in it counts.
- With "How to play" open, the top of the title was cut off and could not be scrolled to (`justify-content:center` does that), and the small print was pinned over About. Now it scrolls from the top, and the small print is the last thing on the page.
- "How to play" stays in view when it opens, and the same button shuts it.
- The name is on one line, or on two when the window is taller than it is wide.
- `tests/browser/title.test.js` checks every button at eight window sizes, with the help open and shut, with and without a save.
