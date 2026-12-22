# 100 Days 2: Game Plan

**Status:** agreed in outline, 22 December 2026. Nothing is built. The numbers are still first guesses.

**Goal:** a new game about fishing the tropical north Queensland coast for 100 days. You start with a
hand-me-down rod on a creek bank and end up in your own boat on the outer reef. It's a free world with
several stories running at once, and there's always a reason to come back tomorrow.

**Small spoiler:** this file lists the fish and the boats. The stories are in `STORIES.md`, which is a
big spoiler.

**How to read it:** each section keeps **Decided** (Simon has said so) apart from **Proposed** (Claude's
suggestion, free to change). Every number is a first guess unless it says otherwise.

## 1. The game in short

**Decided**
- It's a separate, new release. Game 1 and Caspar's save are never touched. It has its own project copy
  and its own save key.
- Fishing is the core. The map is completely new.
- Several stories run at once, and each can be finished fairly independently.
- **Every story is optional at all times.** Free play, doing whatever you like, is a proper way to play.
- Real Queensland size limits, take limits and protected species are enforced. No closed seasons.
- Uncle Ray, Scout and Skipper Jo return. You choose your own name.
- The stories are generally light, with funny parts, but with good depth.

**The lesson from game 1:** you could do too much in one day and finish the story in a few days. Longer
days don't fix that. In this game the day count limits the story, not your speed (section 11).

**Proposed: how long it takes to play**

| | Game 1 | Game 2 |
|---|---|---|
| One day | 8 minutes | 20 minutes (picked by Claude at Simon's request, easy to change) |
| One game hour | 20 seconds | 50 seconds |
| 100 days | about 13 hours | about 33 hours, or 28 with the sleeping skipped |

## 2. The 100 days

**Decided (22 December 2026):** no real dates and no closed seasons. They add complexity an 11-year-old
doesn't need. The game counts days, and every fish can be caught all game long.

**Also decided:** the season still changes through the game, from dry and mild to hot and wet. Barra get more
active and bigger as it gets warmer and wetter.

**Proposed:** four stages. The change is gradual, not a jump on day 31. The numbers are first guesses.

| Days | What it's like | Barra bites | Barra size |
|---|---|---|---|
| 1–30 | Dry and mild. Clean creeks, calm sea, whales going past | very few: the water is too cool, and they only wake up late in the afternoon | 40–75 cm, many too small to keep |
| 31–60 | Hot. Afternoon storms on the horizon | normal | 45–90 cm |
| 61–90 | Hot and wet. Stingers, storms, the first flood (about days 73–75) | 1.5 times | 50–110 cm |
| 91–100 | The cyclone, the flood, then clearing skies | 2 times | 55–120 cm and over |

- **Rain helps on the day, too.** Barra bite better for a day or two after a storm, at any stage.
- **You can see and hear it:** barra "boof" on top more often, the river colours up, frogs get loud, the hills
  turn greener.
- **Mick tells you in his own words,** so nobody has to read a table: "Bit cool for them yet. Wait till you're
  sweating at breakfast."

| Other fish | Best when |
|---|---|
| Flathead, jungle perch, queenfish, trevally, school and Spanish mackerel | dry and mild |
| Whiting | all year |
| Mangrove jack, golden snapper | hot |
| Prawns, mud crabs, threadfin, catfish, black marlin (when you have the boat for it) | hot and wet |

**Rule for every new fish (Simon):** look up its real behaviour first: season, time of day, tide, how warm it likes the water, where it
lives. Write the source in BUILD-NOTES.md, "How the fish behave", and say what is a guess.

Nothing is ever shut. "Best" only means more bites, so there's always something good to chase, and a reason to
go back to old spots.

- **A simple week:** the barge comes every Thursday (days 7, 14, 21 and on to 98), and comps are on Saturdays.
- **Very big tides** come every two weeks. The forecast board shows the next one.

## 3. The map

**Decided:** hilly rainforest creeks and rockpools, wider rivers, estuary and mangroves, islands with coral
reefs. An archipelago feel.

**Proposed:** about 2.4 km across, 11 times the area of game 1's island. Mostly water, so it isn't 11
times the work.

```
   W                                                                     E
   rainforest hills         mangroves                          outer reef
   creek, waterfall,   ~~~  estuary  ~~~   inshore islands       ( ( (
   rockpools       \        (crocs)            o   O  reef      ( ( (
                    === wide river === mouth      O    o         ( ( (
                               TOWN + jetty                       ( ( (
                               beach and headland  ~ ~ ~ open water ~ ~
```

| Area | Opens up with | What's special |
|---|---|---|
| Rainforest creeks | on foot | Clear pools, waterfall, cassowary, no crocs above the falls |
| Wide river | on foot, better by kayak | Snags, rock bars, barra |
| Estuary and mangroves | kayak or tinny | Mud crabs, tides, crocs |
| Beach and headland | on foot | Rockpools at low tide, whiting, queenfish |
| Inshore islands and reef | tinny in calm weather | Snorkelling, coral trout, camping |
| Outer reef | the reef boat you restore, or a fast centre console in good weather | Red emperor, wahoo, marlin, the wreck of the *Wren* |
| The town | the start | Jetty, co-op, bait shop, boat shed, ranger station, little museum |

- **Every place name is made up.** Caspar could name the town.
- **Weather closes the sea to small boats.** The game warns you, then a swell turns you back.
- **Each area** has one prize fish, one rare animal to photograph and one hidden spot.

## 4. The fish

**Decided:** each fish should feel different on the line by its kind and size. Size limits, take limits
and protected species are enforced.

**Proposed:** 36 things to catch and 4 to photograph only.
- **Legal size and take limit** are from the Queensland Government pages (updated December 2026). "None
  listed" means the page has no entry, so check before building.
- **The feel** is the first idea for tuning.

### Creeks (fresh water)

| Fish | Legal size | Take | How it feels |
|---|---|---|---|
| **Jungle perch** (prize) | up to 35 cm | 1 | A flash from under a log, quick and jumpy |
| Sooty grunter | from 28 cm | 10 | Short, stubborn, pulls for the rocks |
| Long-finned eel | from 30 cm | 10 | Twists and tangles. Night |
| Eel-tailed catfish | from 35 cm | 5 | Slow and heavy. Mind the spines |
| Cherabin (big river prawn) | none | 10 | Trap or torch at night. Great bait |
| Archerfish | none listed | none listed | Tiny. Spits at your float |

### River

| Fish | Legal size | Take | How it feels |
|---|---|---|---|
| **Barramundi** (prize) | 58–120 cm | 5 | A loud "boof", then huge leaps. Let go when it jumps |
| Tarpon | none listed | none listed | All jumping, throws the hook |

### Estuary and mangroves

| Fish | Legal size | Take | How it feels |
|---|---|---|---|
| **Mangrove jack** (prize) | from 35 cm | 5 | One savage run for the snags. Stop it in 2 seconds or lose it |
| Golden snapper (fingermark) | from 35 cm | 5 | Deep, thumping head shakes |
| King threadfin | from 65 cm | 5 | Very fast, long runs in shallow water |
| Blue threadfin | from 40 cm | 10 | A smaller, wilder cousin |
| Estuary cod | 38–120 cm | 5 | Like lifting a wet mattress, then it's in its hole |
| Barred javelin (grunter) | from 40 cm | 10 | Taps, then a steady pull. It grunts at you |
| Yellowfin bream | from 25 cm | 30 | Nibbles and steals bait |
| Mullet | from 30 cm (sea mullet) | 20 | Cast net. Bait |
| Prawns | none | 10 litres | Cast net on the run-out tide |
| Mud crab | from 15 cm, **males only** | 7 | Crab pots, at most 4 out |

### Beach and headland

| Fish | Legal size | Take | How it feels |
|---|---|---|---|
| **Giant trevally** (prize) | none | 20 trevally | A freight train. The strongest fish from the shore |
| Queenfish | from 50 cm | 5 | Skips across the top, leaps again and again |
| Dusky flathead | 40–75 cm | 5 | Lies still, then shakes its head at the net |
| Sand whiting | from 23 cm | 30 | Light and quick. A good first fish |
| School mackerel | from 50 cm | 10 | Fast and toothy, bites through thin line |

### Inshore islands and reef

| Fish | Legal size | Take | How it feels |
|---|---|---|---|
| **Coral trout** (prize) | from 38 cm | 7 trout | Straight back to the coral |
| Spangled emperor | from 45 cm | 5 | Strong and steady |
| Redthroat emperor | from 38 cm | 8 | Bites in a bunch |
| Tuskfish | from 30 cm | 6 | Digs for the bottom like a bulldozer |
| Nannygai | from 40 cm | 9 | Deep, a heavy lift |
| Cobia | from 75 cm | 2 | Swims up quietly, then goes mad beside the boat |
| Spanish mackerel | from 75 cm | 1 | A screaming first run |

### Outer reef

| Fish | Legal size | Take | How it feels |
|---|---|---|---|
| **Red emperor** (prize) | from 55 cm | 5 | Deep and heavy, never stops nodding |
| Mahi mahi | from 50 cm | 5 | Changes colour, jumps, runs in circles |
| Wahoo | from 75 cm | 2 | The fastest run in the game |
| Yellowfin tuna | none listed | none listed | Straight down, a long tug of war |
| Sailfish | none listed | let go in the game | Dances on its tail |
| **Black marlin** (the last fish) | none listed | let go in the game | The longest fight, with everything you've learned |

Reef fish also share one limit: 20 in total.

### Photograph only

| Fish | Where | Why |
|---|---|---|
| Queensland groper | under the wreck and the jetty | Protected. As big as your kayak |
| Humphead Maori wrasse | reef | Protected. Curious, follows divers |
| Barramundi cod | reef | Protected. Spotted, swims with its nose down |
| Little waterfall cod | one creek pool | Based on the Bloomfield River cod, which grows to about 10 cm and lives in only 8 km of one real river. So it's a rare photo, not a giant, and it gets a made-up name |

**Legends.** One extra-big, named fish for each of these: barramundi (over 120 cm, so it must go back),
mangrove jack, giant trevally and black marlin, plus the groper as a photo.

## 5. How you fish

**Decided:** several methods, building on game 1's cast, hook and tension fight.

**Proposed**

| Method | From | Needs | What you do |
|---|---|---|---|
| Cast and wait | day 1 | rod, bait | As in game 1 |
| Cast a lure | day 2 | rod, lure | Tap to twitch it. Each lure likes its own rhythm |
| Rockpools | low tide | hands, bucket | Look, collect bait, photograph |
| Crab pots | about day 12 | pots, bait | Set them, come back a tide later |
| Cast net | about day 15 | net | Aim and time the throw |
| Bottom fishing | tinny | sinkers, stronger line | Feel for the bite, lift fast |
| Jigging | tinny, sounder | jigs | Drop, wind and jerk in time |
| Trolling | tinny, better in bigger boats | lures, fuel | Drive at the right speed over the right ground |
| Spearfishing | islands | snorkel, speargun | Hold your breath, aim, choose the right fish |

- **Spearfishing keeps the real rules:** snorkel only, never in fresh water, never barra at night.
- **What makes fish feel different:** game 1 has pull, runs, rests and leaps. New moves are the dive for
  cover, the head shake, the change of direction, the long deep pull and the last dash at the boat.
- **Line and rod:** light line gets more bites, heavy line holds bigger fish. Choosing is part of the skill.
- **Lost line counts:** the game remembers each line you break, and some of it washes up. You can hand it in for a
  little money. The Ranger story uses this.
- **Thieves:** a shark may take a hooked fish if the fight drags on, a sea eagle takes small fish off the
  top, and a pelican steals from an open bucket. Each can be avoided once you learn how.

### The rules in play

| Moment | What happens (proposed) |
|---|---|
| You land a fish | The card shows the fish on a measuring mat, with the legal window marked |
| You choose | Keep, release, or photo and release |
| Protected | Photo and release only |
| Over the take limit | The esky won't take it |
| Wrong size (decided) | On Easy, "keep" is blocked. On Normal and Hard you can still press it, after a warning |
| Ray's rangers check, now and then | Wrong-size fish are taken, and you pay a fine and lose some trust |
| Selling | The co-op measures everything and refuses wrong-size fish |

A fine is a setback, never a game over. First guess: $50, then $100.

## 6. Money and reputation

**Decided:** money pays for boats, motors and gear, and running costs matter.

**Proposed**

| Coming in | Going out |
|---|---|
| Selling at Jo's co-op, with a daily price board | Bait, ice, fuel |
| Orders ("three grunter for the pub by Friday") | Lost lures and broken line |
| Crab pots | Repairs |
| Comps | Fines |
| Ranger jobs | Boats, motors and fittings |
| Photos for the museum and the tourist office | |
| Late in the game, taking visitors out on charter | |

- **Why you may sell your catch:** recreational fishers in Queensland can't. In the story the co-op has a
  licence, and Jo puts you on it. The game still uses the everyday size and take limits.
- **The same fish day after day pays less.** The price recovers over a few days.
- **Fresh matters:** no ice, lower price.
- **Reputation** is kept per story (river, ranger, museum, boat shed, comps). It opens better prices, gear
  and jobs, never the story of someone else.

## 7. Boats and motors

**Decided:** hull and motor are separate. A tinny starts with 4 hp and goes up to 20 hp, and bigger boats
work the same way. A bigger motor is faster and uses more fuel.

**Proposed**

| Boat | Hull | Motor | Price of motor | Speed | Fuel, flat out | Carries |
|---|---|---|---|---|---|---|
| Kayak | $450 | paddle | – | 4 m/s | – | 1 small esky |
| Tinny | $700 | 4 hp | $400 | 6 m/s | 2 L an hour | 1 esky, 2 pots |
| | | 8 hp | $800 | 9 m/s | 4 L | |
| | | 15 hp | $2,400 | 12 m/s | 7 L | 4 pots |
| | | 20 hp | $3,400 | 14 m/s | 9 L | |
| Centre console | $5,000 | 40 hp | $4,000 | 14 m/s | 15 L | 2 big eskies |
| | | 60 hp | $6,000 | 18 m/s | 22 L | |
| | | 90 hp | $9,000 | 22 m/s | 32 L | |
| Reef boat | restored from about day 70, or $8,000 | 115 hp | $12,000 | 16 m/s | 40 L | ice room, bunk |
| | | 150 hp | $16,000 | 20 m/s | 50 L | |

- For comparison, you walk at 5 m/s. Hours are game hours. From the town to the outer reef is about 1.8 km:
  6 game hours with 4 hp, and about an hour and a half with 90 hp.
- **You can restore the reef boat or buy a plain hull.** Because stories are optional, there has to be a way to one
  without Nev.
- **The boat you restore gets you to the outer reef (decided).** She can be ready from about day 70. With your old
  90 hp she does about 12 m/s, or 9 m/s with an old motor of Nev's, so the outer reef is 3 to 4 game hours away. The
  115 hp is a later upgrade, not something you need first.
- **Old motors** sell back at half price. Motors from 40 hp come on the Thursday barge.
- **You can bolt a smaller motor on a bigger boat.** It goes, slowly.
- **Out of fuel or broken down:** drift, use the paddle, or call Jo for a tow. It costs money and time.

**When you could have what** (a first sum, not a test)

| You have | Earn a day, after costs | Saving for | About day |
|---|---|---|---|
| Nothing but feet | $50 | kayak, $450 | 10 |
| Kayak | $150 | tinny and 4 hp, $1,100 | 18 |
| Tinny, 4 hp | $220 | 8 hp, after the ticket | 25 |
| 8 hp | $280 | 15 hp | 29 |
| 15 hp | $330 | 20 hp | 36 |
| 20 hp | $400 | centre console and 40 hp | 53 |
| Centre console, 40 hp | $650 | 60 hp | 60 |
| 60 hp | $750 | 90 hp | 68 |
| 90 hp | $850 | 115 hp for the reef boat | 82 |
| Reef boat, 115 hp | $1,100 | 150 hp | 91 |

The early prices were changed because motors are now separate: the kayak was $600, the tinny $3,500, the
centre console $15,000 and the reef boat $45,000. At this pace, those would come too late.

**The boat ticket.** The 4 hp needs nothing. For the 8 hp and up there's a "skipper's ticket": a short, fun
quiz with Jo from day 25, about buoys, giving way, life jackets and weather. **Decided:** ages don't come
into it.

## 8. Tackle, crafting and camp

**Decided:** crafting was liked in game 1. Make it fit fishing.

**Proposed**

| Make | From | What for |
|---|---|---|
| Lures | wood, shell, feathers, wire, old spoons | Each has a depth, a rhythm and a quality. Good ones get more bites |
| Rigs | hooks, sinkers, line | One each for bottom, surface and snags |
| Crab pots | net, wire, rope | Income while you fish elsewhere |
| Bait and berley | fish frames, prawns, mullet | Frames from cleaning fish bait the pots |
| Meals | fillets, crab, coconut, lime | Food, and a small help for a few hours: steadier hands, less thirst |
| Repairs | rope, timber, resin | Boat and gear |

**Old ghost nets** cut from the mangroves become craft material, so clearing them pays.

| At your riverbank camp | What it does |
|---|---|
| Swag, then a hut with fly screens | Better sleep, no mosquitoes |
| Rain tank | Drinking water |
| Fire, then smokehouse | Cooked and smoked fish that keeps |
| Cleaning table | Fillets and frames |
| Bait tank | Live bait stays alive |
| Slipway and jetty | Boat repairs at home, a bigger boat at your door |

**Boat fittings:** sounder, shade, spotlight, rod holders, electric motor, bigger tank.

**Skills (decided: yes, kept simple):** you get better at a method by using it. Small steps: a longer cast, a
steadier line, a longer breath. No points to spend.

## 9. Staying alive

**Decided:** health, hunger and thirst carry over. Sleep is needed about every second night. Real death is
possible but rare, from a croc or a stinger, and you go back to your last save.

**Proposed**

| Need | Rate per game hour | Notes |
|---|---|---|
| Hunger | 3.0, as in game 1 | |
| Thirst | 3.8, as in game 1 | Faster in the midday sun and on open water |
| Rest (new) | 2.5 while awake | Empty after 40 hours. 8 hours of sleep fill it |
| Warmth | dropped | It's the tropics |

- **Rest below 30:** yawns, a slower reel. **Below 10:** blurry edges. **At 0:** you fall asleep where you
  are and wake up with less money or a missed tide.
- **You can only sleep when rest is under 70,** which is after about 12 hours awake. Otherwise you could
  sleep the days away.

| Danger | Warning you get | If you ignore it |
|---|---|---|
| Croc | Slide marks, a sign, Scout growls, bubbles | Step back and you're fine. Stay at the edge after three warnings and it can be the end |
| Stinger (from about day 60) | Signs on the beach, Ray's radio call | Without a stinger suit, a bad sting. Vinegar at once saves you |
| Cassowary, stingray, snake | They warn first | Hurt, not dead |
| Heat | Shimmer, thirst | You black out and wake up in the shade |

- **Nothing gory.** The screen goes dark and Ray's voice says what went wrong.
- **Scout never gets hurt.** He always smells a croc first.
- **It saves each time you sleep,** with backups of the last few days, as in game 1.

## 10. Tides, weather and wildlife

**Decided:** tides, a forecast and wet-season floods are things you plan around. Low tide opens the
rockpools. Keep the animals that fit, and add a saltwater croc.

**Proposed**
- **Tide:** two highs and two lows a day, with a very big one every two weeks.
  The best fishing is when the water moves.
- **Forecast:** a board on the jetty with three days of wind, rain and tide. It's right most of the time.
- **Floods:** the first on about days 73–75, the big one after the cyclone. The creeks turn brown and closed,
  but the river mouth fishes very well.

| Stays from game 1 | New | Goes |
|---|---|---|
| Boar, snake, crab, spider, frog, bat, shark, small fish, Scout | Saltwater croc, cassowary, wallaby, goanna, pelican, sea eagle, turtle, dolphin, ray, humpback whale | Wolves, bears, snow animals, scorpions, deer, fox, horses, donkey, alpaca |

- **No hunting and no weapons,** apart from the speargun for fish. You photograph animals for the wildlife
  journal.
- **New models** have to be made or found. Any download is asked about first, with its source and size.

## 11. Pacing: no speed-running

**Decided**
- Story progress is capped per game day.
- Stories must feel like natural progress, not a list to tick off. Better gear, new places and skill open them.
- The giant barra always gets away until late in the game. Every other barra can be caught from the start.

**Proposed**

| Rule | How it works |
|---|---|
| One step a day | Each story moves on by at most one step a day |
| Earliest days | Each chapter has a first day it can start |
| Weekly events | Thursday barge, Saturday comps and market, shop shut on Sunday |
| Tide | Some steps need a very low or very high tide |
| Travel | Distances take real game hours |
| Prices | The same fish sold again and again pays less |
| Bigger boats | Not on sale before a set day |

**The speed-run test:** a simulated player who never makes a mistake and has endless money plays
through the days. The test passes only if no story ends before its line here:

| Story | Can't end before |
|---|---|
| The Old Boat | day 70 (it opens the outer reef for the last part) |
| The Wreck | day 83 |
| The River Legend | day 86 |
| The Ranger | day 89 |
| The Comps, and the whole season | day 100 |

**And the other way round:** a second test plays slowly, missing days, and must still be able to finish
everything by day 100. Anything left over carries on in free play.

**And a third way:** a player who never touches a story must still be able to reach every area, catch every kind of
fish, and get every boat and tool. A test checks that nothing is locked behind a story. The one
exception is Big Jean, the giant barra, who belongs to the River Legend (decided).

**The first days are guided, if you want it:** one new idea at a time, spread over days 1 to 7 (see `STORIES.md`).
You can walk away from it on day 1.

**Day 100** ends with a season report card, then free play.

## 12. Difficulty and controls

**Proposed**

| | Easy | Normal | Hard |
|---|---|---|---|
| Fight | wide green zone | as game 1 | narrow |
| Hunger and thirst | 0.8 | 1 | 1.2 |
| Wrong-size fish | can't be kept | warning, then your call | warning, then your call |
| Fines | half | $50, then $100 | double |
| Croc warnings | three; then it misses | three; then your last save | three, but it notices you sooner |

- Mouse and keyboard first, and the touch controls are kept.
- **Player text** uses the chosen name and never "he" or "she" for the player. The default name is Sam.

## 13. What comes from game 1, and what's new

| From game 1 | Where it is now | How much changes |
|---|---|---|
| Engine: three.js r128, Vite, one HTML file | `vite.config.js`, `src/gfx/` | Little |
| Natural trees, rocks, ground, hand, tools | `src/gfx/nature.js`, `assets/nature/` | New tropical plants |
| Drawing only what's in view | `src/gfx/cull.js` | Must cope with a much bigger map |
| Animals and their coats | `src/models/gltf-animals.js`, `coats.js` | Some go, new ones come |
| The fishing fight | `src/game/fishing.js`, `src/data/fish.js` | The base for every new fish |
| Fish shapes made from numbers | `src/models/fish.js` | 30-odd new sets of numbers |
| Swimming | `src/player/swim.js` | Surface only today. Diving is new |
| Saves and backups | `src/save.js`, `src/backups.js` | New key, new format |
| Survival rules | `src/game/survival.js` | Warmth out, rest in |
| Building | `src/build/`, `src/data/buildings.js` | New pieces |
| Uncle Ray and Scout | `src/story/ray.js`, `src/creatures/scout.js` | New clothes, new lines |
| Touch controls | `src/input/touch.js` | Boat controls added |

**New:** the map, water that rises and falls, boats, the rules check, money and shops, town
people who talk, the story engine, under water, crocs, the cyclone.

**The save key** will be something like `days100two_v1`. Both games opened as files in Chrome may share
one storage space, so the key must never start with `stranded100_`. A test proves that game 2 leaves
game 1's saves exactly as they were.

**Game 1's rule about an identical island** doesn't apply, because the map is new.

## 14. Order of work

Each step ends with something to test and something to play. Caspar plays before the next one starts.

| Step | What | Tested by | What you can play |
|---|---|---|---|
| 1 | Own project copy, own save key, game 1's story and island taken out | game 1's save unchanged, all checks of game 1 still pass | An empty beach |
| 2 | **The risky part first:** a rough big map, tide and one boat | frame time at each graphics level | Drive a tinny around and watch the tide |
| 3 | The fight: 8 fish that feel different, lures, line choice, measuring card | rules tests with simulated players, as in game 1 | A good hour of fishing |
| 4 | The clock: 20-minute days, rest, tides, the changing season, legal limits | time and rule tests | A week of days |
| 5 | Town, co-op, prices, esky, ranger checks | a money simulation for section 7 | Earn your first $450 |
| 6 | Creek, river and beach made properly. Kayak and tinny | smoke test, frame time | Days 1–20 without story |
| 7 | Story engine, the guided first week, first chapters | the speed-run test | Days 1–20 with story |
| 8 | Crafting and camp | recipe tests | Build a camp |
| 9 | Estuary: crocs, pots, cast net. The River Legend | warning rules, story tests | The river, from first cast to Big Jean |
| 10 | Islands and reef: diving, spearfishing, stingers | breath and sting rules | The reef |
| 11 | Centre console, reef boat, outer reef, trolling, marlin | frame time, money simulation again | The big fish |
| 12 | The rest of the stories, the flood | speed-run test for every story | Days 1–90 |
| 13 | Cyclone, Grand Final, report card, free play | full play-through by script | All of it |
| 14 | Balance, touch controls, credits, release | a person plays it start to finish | The release |

**Later, not urgent (Simon):** model and animate the arms properly: elbows that bend, fingers that close round the rod, reel, paddle and
fish, and smooth moves between them. For now they are two still hand models that are swung about (`src/player/arms.js`). It fits best
before step 10, because diving shows your hands the whole time.

**The stopping point to watch is step 2.** If the big map is too slow, the fix is fewer trees in the
distance or a smaller sea, and it's much better to know that before anything is built on it.

## 15. The last questions, answered (22 December 2026)

1. **Caspar's game 1 save:** yes, game 2 may read it for a small welcome gift. It never writes to it. If there's no
   save, or it can't be read, nothing is said and nothing goes wrong.
2. **Wrong-size fish:** "keep" is blocked on Easy. On Normal and Hard you get a warning, then it's your call.
3. **Skills:** yes, simple: a longer cast, a steadier line, a longer breath. No points to spend.
4. **Names:** Caspar picks the town, the islands and the cyclone.
5. **Big Jean:** only as part of Mick's story.

**Still needed before the end:** the names from Caspar, what the welcome gift is, and the list of names on the *Wren*.

## Where the facts come from

| Fact | Source | How sure |
|---|---|---|
| Size and take limits, salt water | [Queensland Government, tidal limits](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/limits-tidal), updated 11 December 2026 | Read directly |
| Size and take limits, fresh water | [Queensland Government, fresh water limits](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/limits-fresh), updated 15 December 2026 | Read directly |
| Pots, nets, spearfishing | [Queensland Government, equipment rules](https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/equipment), updated 11 December 2026 | Read directly |
| Bloomfield River cod | [Fishes of Australia](https://fishesofaustralia.net.au/home/species/3020) | From search results |
| Which fish live where, how they fight | Claude's general knowledge | Check when each fish is built |

- The older PDF Simon found (`qldsizes.pdf`) is out of date. For example, coral trout is now 38 cm, not 45, and
  Spanish mackerel is 1 fish, not 3.
- Limits change. Check them all again before release.
