# 100 Days 2: making everybody alive

**The plan, and it has been built: steps 0 to 9, each on its own branch.** What waits for Simon is at the end of `BUILD-NOTES.md`. Written 23 Dec 2026 from reading the code, the model files and the existing test
pictures. The game was not run, so anything that needs a run is in section 14.

**Spoilers:** lines marked 🔒 give away story. Don't show this file to Caspar.

## 1. The short version

**What is wrong now**
- **The croc has nothing to do after it attacks.** The code gives it no next move, so it can lie on the bank for good.
- **You can stand in any animal.** None of them is solid. Most people aren't either.
- **People never walk.** Their file holds two movements: stand and clap. At closing time they vanish.
- **The Mayor sits on a post** until a story moves him.
- **Six animals were made and hardly used.** The goanna, cassowary, sea eagle, whale and good pelican are never in the
  game. The wallaby and hen are in one story scene.
- **They move roughly.** Feet slide, nothing starts, stops or leans, and idles repeat like clockwork (section 9).
- **Visitors pop in and out.** The turtle, ray and dolphin do one thing, then disappear.

**What will change**
- Every animal and person gets a life of its own: where it goes, what it does, what it notices, how it reacts.
- **Not one day on repeat.** What it is busy with changes every few days to a week or more, and with the weather and the season (section 6).
- **Every movement is made again or proved good,** from how the real animal moves, and Simon sees old and new side by side (section 9).
- Nothing ever gets stuck: every action leads to another one.
- Everything near you is solid, and gives way or makes you give way.
- Everything has at least one safe thing you can do with it.

**The order**

| Step | What | Why here |
|---|---|---|
| 0 | Get the cloud machine ready (section 13) | So this PC stays free |
| 1 | The croc, solid bodies, and the shared "what am I doing?" rules, weeks and weather included | The fault Simon saw |
| 2 | The Mayor | Simon asked, and everyone sees him |
| 3 | The townspeople walk and work | Biggest change to how the town feels |
| 4 | Scout | Always with you |
| 5 | A camera and a wildlife book | One safe thing to do with every animal |
| 6 | Bush: wallaby, goanna, cassowary, hens | Models are ready, land is empty |
| 7 | Shore and sky: mud crab, stingray, sea eagle, and three new small ones: gull, hermit crab, goby | |
| 8 | Sea: turtle, dolphins, whale, sharks, box jellyfish, reef fish | |
| 9 | A whole 100 days with everything on; speed; touch | Final proof |

Each animal's movements are reworked in the same step as its behaviour. Each step can be played by itself. Most of the building is done on a cloud machine, to keep this PC free (section 13). Simon's
answers are in section 15.

## 2. The croc: what goes wrong

All in `game/src/world/crocs.js`. Found by reading, not yet seen in a run.

**Why it lies on the shore**
1. `strike()` puts the croc 3.9 m from you, wherever that is. You are at the edge, so that is often dry bank.
2. It plays `Lunge` once. Nothing says what comes next: `C.mode` stays `'water'`.
3. In `'water'` it only moves if the next spot is deeper than 0.45 m (`move()`). On the bank no spot is, so it can turn but
   never leave. It lies there in its floating pose.
4. If it came up beside you (`surface()`), it is marked `lurk`, and then it has no home to go back to.
5. **The worst case.** "Back to last save" (`back()`) clears which croc it is but not `lurk`. If the save is within 25 m,
   no croc is ever chosen again. The croc is frozen in view, and **no croc anywhere warns or attacks** until you are
   moved more than 25 m in one go.
6. A falling tide can strand a floating croc in the same way.

**Why you can stand on its head.** It has no body. `collide()` knows only things that never move, and `groundAt()` knows
only ground, decks and floors. You walk through it, so its head is at your feet.

**Who else has the same faults**

| Fault | Who |
|---|---|
| No body at all | Scout, the Mayor, turtle, stingray, dolphin, box jellyfish, shark, mud crab, wallaby, hen, Kai, the vet, Tess, and anyone a story has moved |
| Body only at the work spot | Ray, Nev |
| Safe behind a counter | Jo, Mick, Mags |
| Nothing to do after its one action | The Mayor, turtle, stingray, dolphin, mud crab, and every person |

## 3. Who is in the game today

### Animals

| Animal | Where, and what it does today | Movements it has | Never used in the open world |
|---|---|---|---|
| **Crocs** (Beryl, Kevin, Doris, Gary, Trevor, Princess) | One model, moved to the nearest of six spots. Lies on its bank, slides in at 13 m, floats, warns three times, strikes. Eyes shine red at night. Only the sign can be used | Idle, Gape, Walk, Slide, Float, Swim, Lunge, Asleep | Walk, Asleep |
| **The Mayor** (pelican) | On the post at the jetty's end, or the judge's table. Turns his head within 6 m. Four lines. Flies only in scenes. A simple model moved by code | none (posed by code) | The detailed Pelican model is not in the game |
| **Scout** (Ray's dog) | Wanders within 4.5 m of home, comes to you within 13 m of home, can be patted, digs, growls at crocs | Idle, Walk, Gallop, Eating, Attack, two "hit" ones, Death | Eating (no sit or lie exists) |
| **Mud crab** | One appears on mangrove mud near you, lifts its claws at 3.2 m, runs. Pots show crabs as a list only | Idle, Walk, Gallop, Threat, Attack, Swim | Gallop, Attack, Swim |
| **Green turtle** | Swims past for 50 s on the reef. **Never comes up to breathe.** 🔒 Simple model in the jetty story; nest night | Idle, Swim, Dive, Crawl, Rest | Dive, Rest |
| **Stingray** | Lies on sand, warns at 4.2 m, flees at 1.7 m, stings if you run onto it, vanishes | Idle, Swim, Flee, Threat | – |
| **Dolphin** | Beside your boat for 26 s, jumps, vanishes | Idle, Swim, Leap | Leap (the jump is done by code) |
| **Box jellyfish** | From day 60. Drifts at you. Told at 5 m | Idle, Swim | – |
| **Shark** | 🔒 The net story, and after day 100 | Idle, Gallop, Attack | – |
| **Black marlin** | Only on your line | Idle, Swim, Run, Leap, TailWalk | – |
| **Reef fish** (coral trout, spangled emperor, redthroat, tuskfish, cod, trevally, parrotfish, surgeonfish, Maori wrasse, barramundi cod) | 9 to 15 near you while you swim. Each wanders by itself and flees. The wrasse is nosy | one tail beat per kind | – |
| **Clownfish, giant clam** | You meet them by coming near. Don't react | – | – |
| **The Landlady** 🔒 | A very big groper at the wreck. Moves over if you wait | – | – |
| **Baby turtles** 🔒 | 60 of them, once | – | – |
| **Small birds** | 24 flat birds in three rings in the sky. Never land | – | – |
| **Rockpool animals** (sea star, hermit crab, anemone, goby, sea cucumber, blue-ringed octopus, cone shell, sea slug) | Words and a picture only | – | – |
| **Crab on the old boat** 🔒 | A still model | – | – |
| **Wallaby, hen** 🔒 | Only in the loft scene, standing | Idle, Walk, Gallop, Eating; the hen also has Threat | everything but Idle |
| **Goanna** | **Not in the game** | Idle, Walk, Gallop, Eating, Threat | all |
| **Cassowary** | **Not in the game** | Idle, Walk, Gallop, Eating, Threat, Kick | all |
| **Sea eagle** | **Not in the game** | Idle, Fly, Glide, Snatch, Call | all |
| **Pelican** (detailed) | **Not in the game** | Idle, Walk, Fly, Glide, Land, Gulp, Swim | all |
| **Humpback whale** | **Not in the game**, though Ray says "Whale season. If one waves at you, wave back" | Idle, Swim, Breach, Wave, Dive | all |

`PLAN.md` also lists a boar, snake, spider, frog and bat "from game 1". None is in game 2 (section 15, answer 4).

### People

All share one skeleton and **two** movements: Idle and Clap. Within 6 m they turn a little towards you.

| Person | Today |
|---|---|
| **Skipper Jo** | Behind the co-op counter, 6 to 18 |
| **Old Mick** | Behind the bait shop counter, 6 to 18 |
| **Nev** | In front of the boat shed, 6 to 18 |
| **Ray** | In front of the ranger station, 6 to 20, Sundays too |
| **Mags** | Behind the museum counter, 9 to 16, Sundays too |
| **Kai** | From day 14, stands near the jetty 8:00 to 17:42, with no rod |
| **The vet** | 🔒 Only the turtle evening and the hall |
| **Tess** | 🔒 Only from day 98 |
| **Bo, Pam, Lil** | **Made, but never put in the game** |

**Good news.** The file the people were made from is already on this PC and in Git (`assets/animals/raw/Man.glb`, Quaternius,
CC0). It has the same skeleton and also holds **Walk, Run, Sitting, Standing and Jump**. The dog files beside it have a
**head-low sniffing pose** and a **jump**. So walking, sitting and sniffing need **no download**. We only read those files.

## 4. How the real ones behave

**Checked** = a source says it. **Guess** = general knowledge; check again before building that step.

| Animal | Checked | Guess |
|---|---|---|
| **Saltwater croc** | Waits in ambush at the water's edge, usually under water, and can attack in very shallow water [1][2]. Hard to see at night, dusk and dawn [2]. Stay at least 5 m back; dogs on a lead and away from the edge [2]. Basks on the bank to warm up, travels with the tide and hauls out when it runs the wrong way [3]. Basks more in cool months (already in BUILD-NOTES). Can stay under for hours [4]. Nests December to April, within 10 m of water [1]; the female is often alert and guards it [5]. Walks at 2 to 4 km/h; belly-slides into water [6] | After a miss it goes back to the water (no source says this directly). It gapes to cool its head. Big males keep a stretch of river: one study of non-tidal waterholes found they are **not** strongly territorial [7] |
| **Cassowary** | Stay calm, face it, never turn your back, back away slowly, put a tree or bag between you [8]. Never feed one: it is illegal and gets them killed [8]. Never come between a dad and his chicks [8]. Eats mostly fallen fruit [9]. Makes low rumbles and hisses, and may stand tall with feathers up [10] | Busiest early and late in the day |
| **Agile wallaby** | Foot-thumps when alarmed, taps its feet when unsure [11]. In the dry, feeds in the open all night and rests in forest patches by day; feeds by day under cloud [12]. Usually flees under 50 m into thick cover, over 100 m in open woodland [13]. (Northern Territory studies.) | Notices you at 15 to 25 m |
| **Lace monitor** (goanna) | Runs to the nearest tree and climbs when startled; walks 3 km or more a day; eats insects, eggs and dead things; quiet in cool weather [14] | Circles to the far side of the trunk. In the warm north it is active nearly all year |
| **Pelican** | Dips its bill like a net, drains it, swallows. Feeds alone or in groups that herd fish. Soars on warm air. Takes food from people [15]. Rests on sandbanks and rocks, or floating. Gets hurt by fishing line and hooks [16] | Early feed, midday soar, long rests. Claps its bill |
| **White-bellied sea eagle** | Hunts from a high perch or in the air, in a shallow glide, and takes fish near the top. Eats big ones at a perch. Pairs stay all year [17]. In one study 45% of 20 attacks worked [18] | Pairs call loudly, often at dawn |
| **Mud crab** | Hill (1976): buried by day, out at sunset, feeds on and off all night [19]. A 2023 NSW study found them still 79% of the time and feeding most on a low, rising tide, with **no** clear day and night pattern [20]. So use both: mostly still, best on a rising tide, more at night | Claws up as a warning; sideways run |
| **Stingray** | Not aggressive; swims off first. Buries itself in sand. Shuffle your feet [21]. Digs pits to feed [22]. In a test rays struck about 85% of the time when pinned, about 5% when brushed at the edge [21] | Comes up the flats with the rising tide |
| **Green turtle** | Feeding dives in shallow water average about 1.5 minutes [23], or 2 to 4 minutes [24]. Rests under ledges; feeds most early and late (Japan) [25] | One or two breaths, then down |
| **Dolphins** | Inshore humpback, snubfin and bottlenose all live here [26]. Boats stay 50 m off, 150 m in front and behind, and go slowly within 150 m; if they choose to ride your bow, hold steady [27] | Ours looks most like a bottlenose |
| **Humpback whale** | In the reef park from May to September [28]. Boats stay 100 m off, 300 m in front and behind, 6 knots within 300 m [27] | A blow every few breaths, then a deeper dive with the tail up |
| **Box jellyfish** | Swims away from dark objects [29], hunts by day and rests on the bottom at night [30]. **So it should not chase you** | – |
| **Whitetip reef shark** | Rests in caves and on the bottom by day, often in groups; hunts at night [31] | Blacktips patrol the shallows and shy away from people: **no source found** |
| **Reef fish** | Parrotfish sleep in a slime cocoon, and visit cleaner fish by day [32]. In Vanuatu, parrotfish let people about 1.4 m closer where nobody fishes [33] | Trout wait under ledges; surgeonfish graze in gangs |
| **Gulls** | Scavenge, bother people for scraps, rob terns, feed at low tide [34]. Shake or shuffle a foot in wet sand to stir up food. Breed about August to November or December, often two broods [76] | They stand facing the wind |
| **Hermit crab** | Pulls into its shell when frightened. How long it stays in differs from crab to crab, and each one is steady: some are bold, some shy [77] | Walks in short bursts with the shell bumping behind; tries on shells |
| **Rockpool goby** | Belly fins make a sucker for holding on to rock. In New South Wales, fish in high pools were more than twice as likely to be found again in the same pool as those in low ones [78] | Sits still, darts, sits. Jumps between pools, as the game already says |
| **Hens** | About 61% of active time spent scratching and pecking; dust baths; roost at dusk [35] | – |
| **Dogs** | Play bow before play; loose body when happy; may circle before lying down [36] | Most of the day resting |
| **All wildlife** | Feeding crocs and other dangerous animals is illegal. Bread and mince are bad for birds [37] | – |

**Sources**

1. [Qld Gov: estuarine crocodile](https://www.qld.gov.au/environment/plants-animals/animals/living-with/crocodiles/estuarine-crocodile)
2. [Qld Gov: be crocwise](https://www.qld.gov.au/environment/plants-animals/animals/living-with/crocodiles/becrocwise/be-crocwise-top-tips)
3. [Scientific American: crocs travel on currents (Kennedy River)](https://www.scientificamerican.com/article/crocodiles-travel-currents/)
4. [Queensland Museum: ten croc facts](https://blog.qm.qld.gov.au/2026/04/15/10-fascinating-crocodile-facts-that-you-never-knew/)
5. [Qld Gov: croc glossary](https://www.qld.gov.au/environment/plants-animals/animals/living-with/crocodiles/crocodile-sightings/report-a-crocodile/glossary)
6. [IUCN croc group: locomotion](https://iucncsg.org/pages/Locomotion.html), [Australian Museum journal (freshwater crocs)](https://journals.australian.museum/media/Uploads/Journals/17585/244_complete.pdf)
7. [CSIRO: large males, Lakefield](https://www.publish.csiro.au/WR/WR06116)
8. [Qld Gov: cassowary safety](https://www.qld.gov.au/environment/plants-animals/animals/living-with/cassowary-safety-tips)
9. [Qld Gov: southern cassowary](https://www.qld.gov.au/environment/plants-animals/animals/living-with/cassowaries)
10. [San Diego Zoo: cassowary behaviour](https://ielc.libguides.com/sdzg/factsheets/cassowary/behavior)
11. [CSIRO: agile wallaby social behaviour](https://publish.csiro.au/AM/AM97064)
12. [CSIRO: agile wallaby activity](https://www.publish.csiro.au/zo/ZO04005)
13. [Dressen 1993, Kapalga](https://archive.org/download/biostor-183498/biostor-183498.pdf)
14. [Wikipedia: lace monitor](https://en.wikipedia.org/wiki/Lace_monitor), [Australian Reptile Park](https://www.reptilepark.com.au/about/meet-our-animals/lace-monitor)
15. [Australian Museum: pelican](https://australian.museum/learn/animals/birds/australian-pelican/)
16. [BirdLife: pelican](https://birdlife.org.au/bird-profiles/australian-pelican/)
17. [NZ Birds Online](https://nzbirdsonline.org.nz/species/white-bellied-sea-eagle), [Animal Diversity Web](https://animaldiversity.org/accounts/Haliaeetus_leucogaster)
18. [Australian Field Ornithology: two pairs](https://afo.birdlife.org.au/afo/index.php/afo/article/viewFile/412/396)
19. [Hill 1976, Marine Biology](https://link.springer.com/doi/10.1007/BF00390752)
20. [Movement Ecology 2023](https://link.springer.com/10.1186/s40462-023-00384-3)
21. [Smithsonian: when stingrays strike](https://www.smithsonianmag.com/science-nature/when-do-stingrays-strike-180984553/), [SA Gov: safe near stingrays](https://www.environment.sa.gov.au/goodliving/posts/2017/11/safe-near-stingrays)
22. [Australian Museum: sand craters](https://australian.museum/blog-archive/science/mysterious-sand-craters/)
23. [ICM-CSIC: turtles in shallow water](https://icm.csic.es/en/news/new-study-reveals-how-green-turtles-dive-shallow-waters-and-points-possible-risks-related)
24. Found in search results on turtle dive times; the exact paper has to be pinned down before step 8
25. [Green turtles at Iriomote, PLoS ONE](https://pmc.ncbi.nlm.nih.gov/articles/PMC3686772)
26. [Marine Sciences conference 2025: northern reef survey](https://amsa-2025.p.asnevents.com.au/days/2025-07-16/abstract/120859)
27. [Qld Gov: rules for watching marine mammals](https://www.qld.gov.au/environment/plants-animals/animals/discovering-wildlife/watching-wildlife/watching-marine-mammals/rules-for-watching-marine-mammals)
28. [Reef Authority: whale season](https://www.gbrmpa.gov.au/news/have-whale-good-time-season) (from a search summary; the page blocks automatic reading)
29. [CSIRO: Chironex swimming and vision](https://publish.csiro.au/MF/MF9950985)
30. [Animal Diversity Web: Chironex](https://animaldiversity.org/accounts/Chironex_fleckeri), [MJA: do box jellyfish sleep?](https://www.mja.com.au/journal/2004/181/11/do-box-jellyfish-sleep-night)
31. [Save Our Seas: whitetip](https://saveourseas.com/worldofsharks/species/whitetip-reef-shark), [Florida Museum](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/whitetip-reef-shark/)
32. [National Geographic: parrotfish cocoons](https://www.nationalgeographic.com/science/article/parrotfish-sleep-in-a-mosquito-net-made-of-mucus)
33. [Marine Ecology Progress Series 469](https://int-res.com/abstracts/meps/v469/p113-119)
34. [Australian Museum: silver gull](https://australianmuseum.net.au/Silver-Gull)
35. [RSPCA knowledge base](https://kb.rspca.org.au/?p=15547), [Alabama Extension](https://www.aces.edu/blog/topics/farming/common-backyard-chicken-behaviors/)
36. [ASPCA Pro: dog body language](https://www.aspcapro.org/resource/canine-body-language-tips)
37. [Qld Gov: feeding wildlife](https://www.qld.gov.au/environment/plants-animals/animals/living-with/feeding-wildlife)

38. [IUCN croc group: foods and feeding](https://www.iucncsg.org/pages/Foods-and-Feeding.html)
39. [Campbell 2013, PLoS ONE: Wenlock River crocs in the breeding season](https://pmc.ncbi.nlm.nih.gov/articles/PMC3641080/)
40. [Udyawer 2013: sharks and tropical storms](https://researchonline.jcu.edu.au/27461)
41. [Qld Gov: crocs in floodwater](https://www.des.qld.gov.au/our-department/news-media/mediareleases/stay-clear-floodwaters-and-what-may-lurk-beneath), [Douglas Shire](https://douglas.qld.gov.au/croc-wise/)
42. [Pacific Conservation Biology 2015: pelican banding](https://publish.csiro.au/PC/PC14925)
43. [Stirrat 2003: agile wallaby home ranges](https://publish.csiro.au/WR/WR02066), [Stirrat 2002: what they eat](https://publish.csiro.au/WR/WR01028)
44. [CSIRO 2019: male lace monitors through the year](https://publish.csiro.au/ZO/ZO19040)
45. [Australian Geographic: cassowaries after the cyclone](https://www.australiangeographic.com.au/?p=56813), [Wet Tropics: a cassowary in a garden](https://www.wettropics.gov.au/fromtheheart/16-the-first-cassowary-in-atherton.html)
46. [Hens and daylight](https://ourwayoflife.co.nz/how-daylight-and-lack-of-it-impacts-a-hens-health-and-egg-production/), [University of Arizona: hens in heat](https://extension.arizona.edu/news/managing-chickens-extreme-heat)
47. [Marine Biology: mud crab catches, heat and moulting](https://link.springer.com/article/10.1007/BF00394628), [NSW stock summary: rain and females](https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0009/1547982/Stock-Status-Summary-Giant-Mud-Crab.pdf)
48. [Stingrays, heat and tides](https://www.repository.cam.ac.uk/handle/1810/333366?show=full)
49. [Animal Diversity Web: sea eagle](https://www.animaldiversity.org/accounts/Haliaeetus_leucogaster/), [Australian Museum: sea eagle](https://australian.museum/learn/animals/birds/white-bellied-sea-eagle/)
50. [Queensland turtles keep their feeding grounds](https://int-res.com/abstracts/meps/v562/p163-179)
51. [Qld Gov: turtle nesting months](https://environment.qld.gov.au/management/planning-guidelines/sea-turtle-nesting-areas-mapping)
52. [Humpback dolphins in Moreton Bay](https://int-res.com/abstracts/meps/v603/p227-242), [snubfin and humpback dolphins](https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2016.00004/full)
53. [Humpbacks on the reef: mothers and calves mostly August and September](https://www.nature.com/articles/s41598-023-41856-1)
54. [Science News: wind and irukandji](https://www.sciencenews.org/?p=38553), [JCU: wind has no effect](https://www.jcu.edu.au/AITHM/news-and-media/stories/aithm-research-stories/world-first-research-into-the-ebb-and-flow-of-the-deadly-irukandji-jellyfish) (both about irukandji, not the box jellyfish)
55. [Coral trout, heat and home range](https://researchonline.jcu.edu.au/59811/), [coral trout gatherings](https://link.springer.com/doi/10.1007/s003380050069)
56. [Austin and Ramp 2019: kangaroos and harmless people](https://opus.lib.uts.edu.au/handle/10453/137175)

57. [Hutchinson 2019: how crocodiles walk, trot and gallop](https://pmc.ncbi.nlm.nih.gov/articles/PMC6917812)
58. [Seebacher 2003: how *Crocodylus porosus* swims](https://publish.csiro.au/zo/ZO02036)
59. [Cieri 2020: body bending in savannah monitors](https://pmc.ncbi.nlm.nih.gov/articles/PMC7217971/)
60. [O'Connor 2014: the kangaroo's tail is a leg](https://pmc.ncbi.nlm.nih.gov/articles/PMC4126630)
61. [Dawson 2015: tail use in 16 kinds of kangaroo and wallaby](https://bioone.org/journals/Australian-Journal-of-Zoology/volume-63/issue-3/ZO15007/Walking-on-five-legs--investigating-tail-use-during-slow/10.1071/ZO15007.full)
62. [Nyakatura 2014: head-bobbing in quail](https://pmc.ncbi.nlm.nih.gov/articles/PMC3987125)
63. [Emu walking forces](https://pmc.ncbi.nlm.nih.gov/articles/PMC2291359), [Bijlert 2024: why emus run as they do](https://repository.naturalis.nl/pub/800794/Bijlert-2024-Muscle-controlled-physics-simulations-A.pdf)
64. [Brown pelicans flapping and gliding](https://cob.silverchair.com/jeb/article/135/1/431/5448/Induced-Drag-Savings-From-Ground-Effect-and) (another kind of pelican)
65. [Museums Victoria: sea eagle](https://collections.museumsvictoria.com.au/species/8147), [Wikipedia: white-bellied sea eagle](https://en.wikipedia.org/wiki/White-bellied_sea_eagle)
66. [Van der Geest 2022: wild green turtles swimming on the Barrier Reef](https://pmc.ncbi.nlm.nih.gov/articles/PMC9622894)
67. [Fish 1993: bottlenose dolphins swimming](https://cob.silverchair.com/jeb/article-split/185/1/179/6738/POWER-OUTPUT-AND-PROPULSIVE-EFFICIENCY-OF-SWIMMING)
68. A 2023 study of dolphins beating and gliding, seen in search results; the exact paper has to be pinned down before step 8
69. [How whales breach, eLife](https://elifesciences.org/articles/51760)
70. [Rosenberger and Westneat 1999: how blue-spotted rays swim](https://cob.silverchair.com/jeb/article/202/24/3523/8283/Functional-morphology-of-undulatory-pectoral-fin), [Blevins and Lauder 2012](https://sites.harvard.edu/glauder/files/2022/03/Blevins.Lauder.2012.pdf)
71. [Porter 2020: wild blacktip sharks from a drone](https://par.nsf.gov/biblio/10216518) (*Carcharhinus limbatus*, not the reef kind)
72. [Shorten 2005: how *Chironex* swims](https://researchonline.jcu.edu.au/6755/)
73. [Fiddler crabs walking, 1975](https://link.springer.com/article/10.1007/BF00612697)
74. [Six dogs walking, trotting and galloping](https://pmc.ncbi.nlm.nih.gov/articles/PMC4517757), [Wikipedia: canine gait](https://en.wikipedia.org/wiki/Canine_gait)
75. [Wikipedia: the walking cycle](https://en.wikipedia.org/wiki/Bipedal_gait_cycle), [Cal State: introduction to human gait](https://pressbooks.calstate.edu/humanneuromechanics/?p=48)
76. [Wikipedia: silver gull](https://en.wikipedia.org/wiki/Silver_gull), [Australian Museum: silver gull](https://australianmuseum.net.au/Silver-Gull)
77. [Hermit crabs, fright and coming out again](https://pmc.ncbi.nlm.nih.gov/articles/PMC3971704), [the same, PMC3097842](https://pmc.ncbi.nlm.nih.gov/articles/PMC3097842)
78. [PeerJ 2016: rockpool gobies that stay in their pool](https://peerj.com/articles/2263), [Wikipedia: gobies](https://en.wikipedia.org/wiki/Goby)

Most were read as search summaries. Numbers 57, 59, 60, 62 and 66 were read as pages, and 71 and 72 as abstracts. So were numbers 1, 2, 4, 8, 9, 15, 16, 27, 37 and 39 (pages), and 40 and 56 (abstracts). Several of the
others refuse automatic reading, so check them by hand before building on a number.

## 5. The shared system

**One small set of rules, used by every animal and person.** Pure code, so it can be tested without a browser.

| File (new) | What it holds |
|---|---|
| `src/data/alive.js` | A table per kind: its spells (section 6), what it does, when, for how long, and its distances |
| `src/data/routines.js` | The people's days and the spots they walk between |
| `src/game/alive.js` | The rules: what it does now, why it changes, where it may go. No three.js, page or `R` |
| `src/world/alive.js` | The bridge: what each one can see, moving it, playing its movement |
| `src/world/bodies.js` | Solid bodies for things that move |
| `src/models/motion.js` | How a body carries out a movement: steps by distance, feet, turning, looking, breathing (section 9) |

**How one thinks**
- It always has one **activity** (rest, feed, walk, look, warn, flee, go home).
- Every activity has a **longest time** and a **next one**. That is the rule that fixes the croc.
- Which it picks depends on its spell (section 6), the hour, tide, weather and place.
- It **notices** things in rings: *sees you* (looks up), *unsure* (stops, warns), *too close* (leaves).
- Moving slowly makes the rings smaller; running makes them bigger. Reef fish already work this way: × 0.6 and × 1.35.
- **It calms down.** Stay still and it goes back to what it was doing.
- **It may never leave its own ground.** If it finds itself in the wrong place (croc on land, turtle on a drying reef), it
  drops everything and goes back.

**Two clocks.** A game hour is 50 real seconds. So *daily routines* use game hours, but *movement* uses real seconds. A 40 m
walk takes 30 real seconds, which is 37 game minutes: a person fits four to six walks in a day, not twenty.

**Same luck after loading.** Choices come from the day, hour and the animal's name, not from `Math.random`. Positions aren't saved.
The spell each animal is in **is** saved, with the last seven days' weather, because rolled weather can't be worked out again later.

**Story comes first.** Order: scene, then a story's own place for someone (`where(id)` in `MORE`), then the routine. During
`R.cinematic` routines stop. Afterwards people walk back; they don't jump, unless nobody can see.

**Solid bodies**
- Each has one to four circles along its back. The croc has four: head, chest, hips, tail.
- They only push **you**, and only within 6 m. There is no height limit, so you can't land on top.
- The push is gentle: at most 2 m a second, and never through a wall. If you are boxed in, the animal moves instead.
- Small and friendly ones (Scout, hens, crab) step aside, so nobody can block a doorway.
- Boats are not pushed. Animals dodge boats.

**Switches for tests:** `R.noAlive` holds everyone at today's fixed places. `R.noCrocs` and `R.crocsOff` keep working.

## 6. Days, weeks and seasons

Simon's decision (23 Dec): one repeating day is too short. Each animal's pattern should run over **a few days to a week or more,
depending on the animal, and bend with the weather and the season.** The day plans in sections 7 and 8 are what an *ordinary* day
looks like. This section decides which kind of day it is.

### Four layers

| Layer | Lasts | Decides | Example: Kevin the croc |
|---|---|---|---|
| **Season** | weeks | Which spells are likely, where its ground is, chicks and nests | In the mild months he warms up a lot |
| **Spell** | mostly 2 to 7 days | What it is busy with, and which of its places it uses | "Full": five days on the far bank, hardly moving |
| **Day** | hours | The day plans in section 7 | Out at low water, in at dusk |
| **Moment** | seconds | What it notices (section 5) | You: head up |

**Weather** can bend any layer: a shower changes the next hour, three wet days end a spell early, a flood moves everybody.

### How a spell works

- Each kind has three to five spells. A spell has a shortest and longest length, a place, a changed day plan, and what may follow.
- At midnight each animal checks: is my spell over, or has the weather ended it? If so it picks the next one. The season sets
  the chances. It never picks the same one twice running, unless the season demands it (a dad with chicks).
- **Nobody is in step.** Three wallabies are one mob, but Kevin and Doris have their own weeks.
- The change happens overnight or out of sight. If you are watching, it walks there.
- **Nothing is missed for good.** An ordinary spell comes round again within about 14 days. Seasonal ones are named in the book
  ("Look when it's wet").
- Story scenes beat spells. A spell pauses for the scene and carries on afterwards.

### What the weather does

The game's weather comes in short pieces: rain lasts 2.5 to 5 hours, a storm 2 to 3.5. So animals look at **the last seven
days**, not only at now.

| Word used below | Means |
|---|---|
| **Wet run** | Rain or storm on at least 2 of the last 3 days |
| **Dry run** | No rain for 5 days |
| **Hot day** | 30° or more at midday |
| **After a storm** | The two days after one, the same two days the barra already use |
| **Big tides, small tides** | The 14.8-day tide round the game already has |
| **Big weather coming** | 🔒 The day before the first flood (day 73), and days 91 and 92 before the cyclone (day 93) |

Ordinary weather is rolled as it comes, so the animals can't know tomorrow's. They can only feel the big storms, which have fixed
days. That suits the science: in one study, four of five shark kinds changed how they moved around tropical storms, and only
the blacktip reef shark didn't [40].

### The game's year

The game has no dates, on purpose. Going by its warmth, 100 days stand for about nine real months, June to February. So the season moves
nearly three times faster than in life, and long things (chicks growing, nesting) are shortened to match. **Spell lengths are play
numbers.** Where a study gives a real length, it is named.

| Days | Season | Who changes most |
|---|---|---|
| 1 to 30 | Dry and mild | Whales pass. Crocs lie in the sun. Goanna is slow. Wallabies range widely. Cassowaries pair up |
| 31 to 60 | Getting hot | Male crocs start to roam. Cassowary dad sits on eggs. Sea eagles feed a chick. Coral trout gather |
| 61 to 90 | Hot and wet | Box jellyfish. Cassowary chicks. Turtles nest. Croc on a nest. Grass is thick, so wallabies stay close |
| 91 to 100 | The big wet | Everyone hides, then turns up in odd places, then settles |

### Each animal's weeks

Lengths are in game days. **S** = a source backs the pattern. **G** = my guess, to check before that step.

| Animal | Its spells | Season | Weather |
|---|---|---|---|
| **Crocs** | *Warming up* 3 to 6: same bank daily. *Hungry* 2 to 4: in the water, follows the tide. *Full* 3 to 7: hardly moves (G). *Roaming* 1 to 3: away up the river. *On the nest* (Doris) 14 or more | Feed most in the wet (S [38]). Bigger ranges late in the dry and in the wet, males most of all (S [7]). In the breeding season 5 of 8 tagged males kept to an area and 3 roamed far (S [39]): so Trevor and Gary roam, the others stay. Nest from day 61 (S [1]) | Flood: moves to calm side water and turns up in new places (S [41]). Cool cloudy day: stays in the water (G) |
| **The Mayor** | *On duty* 3 to 5: the jetty all day. *Sandbar holiday* 1 to 3: out with the other pelicans. *Following a boat* 1 to 2: waits for one boat's return. *Sulking* 1: after rain, or no pie | In the wet there are more pelicans on the bar for a week or so, then fewer (G). One study doubts the famous mass flights inland [42] | Rain: hunched. Storm: under the co-op roof. Hot: soars |
| **Scout** | *Digging* 2 to 3: one hole, deeper every day. *Shadow* 2 to 4: follows you. *Guarding* 1 to 3: lies at the camp's edge. *Lazy* 1 to 2 | More shade and naps as it gets hot (G) | Wet: smelly, shakes, stays in. Storm coming: restless, close to you |
| **Wallabies** | *Home patch* 3 to 6. *New grass* 2 to 4: another clearing. *Jumpy* 1 to 2: after a fright or a croc | **Dry:** bigger range (about 25 against 17 hectares for males), more time feeding, forest food too. **Wet:** close to home, on open grass, mostly at night (S [12][43]) | Cloud: out by day (S [12]). After rain: on new green grass (G) |
| **Goanna** | *Big walk* 2 to 4: a new round daily. *One good spot* 2 to 3: a log, the picnic tables. *Full and hidden* 2 to 4: in a hollow, only a tail showing (G) | Mild months: short trips between favourite spots (S, from the cooler south [44]). Hot: long rounds | Cool or wet: stays in. Sun after rain: out at once (G) |
| **Cassowary** | *This tree* 3 to 5: one fruiting tree until the fruit is gone. *Walking* 1 to 2: to the next. *Creek* 1 to 3: drinks and bathes in the heat | Breeds May to November; eggs June to October; dad sits about 50 days, then guards chicks 8 months or more (S [9]). Here: pair about days 5 to 20, dad hard to find to day 60, **chicks from 61 and bigger every ten days** | 🔒 After the cyclone the fruit is down, and it comes near gardens, as real ones did (S [45]). Ray's sign: don't feed it, give it room |
| **Hens** | *Laying* 4 to 6: an egg a day. *Broody* 3 to 5: one sits and won't move. *Moulting* 5 to 7: scruffy, no eggs | Moult as the days get shorter (S [46]): from about day 80 | Hot: pant, wings out, in shade (S [46]). Rain: a cross row under the step |
| **Mud crabs** | *Feeding* 3 to 5. *Moulting* 2 to 3: hidden in the burrow, an old shell by the door. *Moving* 1 to 2 | More about in the warm; warmth and moulting explained most of the monthly change in one Queensland catch study (S [47]) | Heavy rain: females head for the sea (S [47]) |
| **Stingray** | *This flat* 3 to 5: fresh pits in one place. *Next flat* 2 to 4. *Deep* 1 to 2 | Shallows in mild months, deeper when it is very hot or cold (S, on a reef flat [48]) | Flood: gone from the river mouth until the water clears (G) |
| **Sea eagles** | *Hunting the river* 2 to 4. *Hunting the bay* 2 to 4. *Mending the nest* 2 to 3 | Eggs in the mild months, sitting about 40 days, chick flies at 65 to 85 days (S, from the south [49]). Here: sticks to day 20, feeding trips to day 60, **a brown young one learning to fish from about 61** | Wind: soars. Rain: hunched on the perch. Muddy river: hunts the bay (G) |
| **Gulls** | *Town* 2 to 4: jetty and fish table. *Beach* 2 to 4: along the tide line. *Sandbar* 1 to 3: with the pelicans | Many leave to nest in the mild and warming months (S [76], months from the south), so **few until about day 45**, then a crowd with brown young ones begging | Storm coming: sit tight behind the dunes. After: along the tide line, picking |
| **Small birds** | Flock size and place change every 1 to 4 days | – | Storm coming: gone inland |
| **Hermit crab** | *This shell* 5 to 9, then *shopping* 1 to 2: tries others. The new shell is a different shape, so you can tell | – | Big tides: more of them out. After a storm: fewer |
| **Goby** | Keeps to the same pool for a week or more, then the next one | Hot midday: under its ledge (G) | After big waves: may be in another pool (G) |
| **Green turtle** | *This seagrass* 4 to 7. *Next patch* 3 to 5. Same ledge each night | Loyal to one feeding ground for years, shifting a little by season (S [50]). Nests October to April in the far north, most in December and January (S [51]): days 60 to 90 | Storm: goes deep. 🔒 After the flood the grass is muddy, so she moves out (G) |
| **Dolphins** | *In the bay* 2 to 4. *Along the coast* 2 to 5: not here. *River mouth* 1 to 3 | Local dolphins keep using the same places (S [52]) | Big flood: gone for a week (G) |
| **Whale** | *Passing* 1 to 2, then none for 2 to 4 days | Days 1 to 30. North first, then south; **mother and calf only in the last ten** (S for the order [53]) | Wind: more breaching (G) |
| **Box jellyfish** | *Few* 2 to 5. *Many* 1 to 3 | From day 60, as now | Studies **disagree** about wind and rain [54], so the weather must not promise safety. The suit rule never changes |
| **Sharks** | *This ledge* 4 to 8. *Next ledge* 2 to 4 | – | Blacktip: stays through a storm (S [40]). Whitetip: deeper (G) |
| **Reef fish** | Trout keep one ledge for weeks. Trevally come 1 to 3 days, then go | Trout stay closer to home when the water is over 27° and gather at new moon in spring (S [55]): days 31 to 60, around a small gathering you can watch | After a storm: fewer about, close to the coral (G) |
| **Landlady, marlin, baby turtles** 🔒 | No spells: stories own them | – | – |

### People's weeks

People already have a week: the barge on Thursday, the co-op shut on Sunday, some comps on Saturday.

| Person | Through the week | Season and weather |
|---|---|---|
| **Jo** | Thursday unloads. Friday counts stock. Sunday off: feet up, and she *does* fish | Hot: ice, more ice. Storm coming: tapes the windows |
| **Mick** | Two or three days on one rig, then tries it. Bad back for a day after | More time at the river as barra wake up. Rain: checks the sky and nods |
| **Nev** | One job for 3 to 6 days, and you can see it grow: frame, planks, paint | Rain: works inside. Dry run: paints |
| **Ray** | A different round each day: signs, beach, creek, mangroves. One day a week of paper, which he hates | Hot and wet: more croc checks. After big weather: clears the road |
| **Mags** | One dusty box for 3 to 5 days, then a new thing in the window. Beach walk after big tides | Wet: buckets under the leaks |
| **Kai** | One mad idea for 2 to 4 days: a giant lure, a new cast, a hat | School days quieter. Practises harder before a comp |
| **Bo, Pam, Lil** | Bo busiest Thursday. Pam's pots grow over the 100 days. Lil has a craze a week: chalk, skipping, a crab race | Lil in puddles after rain |

No shop hour changes. If somebody is away on a round, E at the counter still works, as section 8 says.

### Getting used to you

- Behave calmly near the **same** wallaby, goanna or turtle on different days and its rings shrink, by a tenth a day, to six tenths at the least.
  Kangaroos got used to harmless people quickly (S [56]). The amounts are play numbers.
- Chase it and it takes three calm days to forgive you.
- Stay away for a week and it slowly forgets.
- **Never for crocs, the cassowary, jellyfish or stingrays.** A croc is never your friend. That is the point of Ray's signs.
- Not for reef fish you can spear: their flee distances set how hard spearfishing is.

### How Caspar sees it

A pattern nobody notices is wasted work, so each spell shows itself without reading:
- **Marks:** a croc slide on the other bank, fresh ray pits, an old crab shell, a deeper hole, scruffy hens, feathers.
- **Bodies:** a fat, sleepy croc looks different from a hungry one. Chicks and Pam's pots grow.
- **One short line a day at most,** from Ray or whoever it concerns: "Kevin moved. No note." Never a job, never in danger.
- **The wildlife book** has a tick for each spell you have seen, and one line: "This week: the sandbar." That is a reason to go
  back to an animal you already know.

### What must not change by accident

- **Croc danger.** Today each croc is "away" on 1 day in 5, by chance, and its danger is measured from its sign. Spells turn those
  loose days into runs. Its banks stay within 20 m of its sign, and the share of away days, over 100 days and all six crocs, stays 20%, give or take 3.
  The warnings and speeds don't change. Away *in a run* could make a bank feel safe, so nothing ever says one is.
- **Crab pots, bites, stings and spearing** keep their own numbers. A "moulting" crab or a trout gathering is something to see;
  it doesn't change what you catch. If Simon wants it to, that is a balance change with its own numbers.
- **Stories** that need an animal on a day always find it there.

## 7. The animals, one by one

"A day" below means an ordinary day. The weeks are in section 6. Distances are starting points for play, not measured facts. Sounds are made in code, as now: no sound files.

### Crocs (step 1)
**A day**
- **Bask** low on the bank in the hours `crocAt()` uses now, sometimes gaping, sometimes asleep.
- **Slip in** when the tide covers the bank or it gets hot. It turns and walks down first; it doesn't always rush.
- **Drift** with only eyes and nostrils showing; **sink** with a few bubbles; come up somewhere else in its own pool.
- **Dusk to dawn** it patrols the edge of its pool.

**After an attack** (new)
1. It lunges **from the water**, never from dry land, and comes at most 3 m up the bank.
2. Jaws shut on nothing. It holds for about a second.
3. It turns, walks down and slides in, tail last.
4. It sinks. About 20 to 40 seconds later its eyes come up in its own pool.
5. Later it basks again, if the hour is right.

**Near you**
- Bank: head up at 20 m, slides in at 13 m (as now).
- Water: the three warnings stay **exactly as they are**. No danger number changes in this step.
- If you somehow reach one on land, it hisses, swings its head and the push moves you back. It can't be climbed.

**Other animals:** wallabies and birds leave the edge when one comes up. Scout growls and stays behind you, always safe.

**What you can do:** watch from 13 m or more; photograph it; tell Ray where it was, as real people report sightings. Never feed
it: fish frames near the edge still make it bolder, as now.

**You see and hear:** bubbles, a slow V in the water, wet slide marks, a hiss, a deep growl, a splash.

**Each one is a bit different,** to match Ray's signs and their sizes in `estuary.js`: Beryl is shy and slides in first. Kevin likes
his space: he lies furthest from the path. Doris is young-looking and patrols early. Gary, the smallest, gapes and roams. Trevor
is big, slow and roams. Princess is the biggest and hardly ever moves. (Style only: the danger is the same for all.)

🔒 Trap day and the bowling green use their own croc scenes. They keep them, and get the solid body.

### The Mayor (step 2)
**A day** (all optional, all overruled by stories and comps)

| When | What |
|---|---|
| Dawn | Floats by the jetty, dips for fish, gulps, shakes his tail |
| Morning | Walks the jetty like an inspection. Stands behind whoever is fishing |
| Late morning | Visits the co-op, then the bait shop. Gets shooed, unhurried |
| Midday | Circles high up, or sleeps on his post with his bill on his back |
| Afternoon | Meets the barge or a boat coming in. Stares at eskies |
| Dusk | Back on his post, asleep. Rain: hunched. Storm: under the co-op roof |

- **Near you:** looks at you with one eye, then the other. Walks aside at 1 m, offended. Never flees far.
- **What you can do:** talk (his four lines, plus a few); walk with him; give him room to land; photograph him. A fish frame
  is the right snack. **He still steals pies.** Ray can say it once: "Pies are bad for pelicans. You tell him."
- **You see and hear:** wing beats, feet slapping, bill claps, a splash landing.
- Other pelicans, in the same model, rest on the sandbar at low tide.
- He takes over the detailed model (Simon has said yes, section 15). His lunch, table, statue and scene flights must still work: `mayorPost`,
  `R.mayorAt`, `R.mayorSays`, `flyTo`, `snatch`.

### Scout (step 4)
- **A day:** sleeps by the bed; morning stretch; sniffs a round of camp; naps in shade at midday; digs a bit; lies by the
  fire at night, head up at noises.
- **Near you:** trots over, sits, leans. Walks with you within about 40 m of home, and stops at the edge of what he knows.
- **Other animals:** play-bows at hens and never catches one. Barks once at the goanna, then hides behind you.
  Growls at crocs and won't go within 8 m of croc water. Sits politely for the cassowary, behind you.
- **What you can do:** pat (as now), throw a stick, say "stay" and "come".
- **You see and hear:** panting, ear flicks, a tail that wags faster as you come, sniffing, a sigh when he lies down.
- **Never hurt, never lost, never needs feeding.** Story hooks stay: `sit`, `loft`, `dig`, `moveScout`, `R.scoutLabel`,
  `R.scoutAct`.

### Agile wallabies (step 6)
- **Where:** the grass behind the camp and the bush edge, in threes.
- **A day:** graze from late afternoon to early morning, and on cloudy days; lie in shade when it is hot.
- **Near you:** heads up at 25 m, foot tapping at 15 m, thump and all bound for cover at 9 m. Sit still and they come back.
- **What you can do:** crouch or stand still and be ignored; photograph them. No feeding.
- **Hear:** thump, thump, grass.

### Goanna (step 6)
- **Where:** the camp, the picnic side of town, the forest edge.
- **A day:** suns itself mid-morning, then walks for hours, tongue flicking, nose in every hole. Hidden at night, and on cool
  mornings in the dry.
- **Near you:** ignores you at 8 m; puffs up at 4 m; at 3 m runs to the nearest tree and climbs to the far side.
- **Other animals:** hens shout at it. Scout barks once.
- **What you can do:** give way; photograph it; shut your esky. An open one gets **sniffed**, not robbed, so no fish is lost.

### Cassowary (step 6)
- **Where:** the rainforest creeks, one bird, briefly two in the mild months. In the wet, a dad with two striped chicks (a small copy with new colours) that grow.
- **A day:** slow walks between fruit trees, more in the early morning and late afternoon; drinks at the creek; stands in shade.
- **Near you:** looks at 18 m. At 10 m stands tall, feathers up, and rumbles. A big sign: **"Face it. Back away."**
- **If you face it and walk back,** it goes back to its fruit, and Ray is proud of you.
- **If you run or come closer,** it runs at you and stops. Only then does it kick. As `PLAN.md` says: hurt, never dead.
  Proposed cost: 12 health out of 100 on Normal and Hard, 0 on Easy (a shove). A stingray costs 9. There was no
  cassowary before, so this is new.
- **What you can do:** back away well (a badge in the book); photograph it from afar. Never feed it.
- 🔒 It must stay off paths a story needs that day.

### Hens (step 6)
- **Where:** three behind the museum, belonging to Mags. 🔒 The "very cross chicken" is one of them, so the loft scene has to
  fit: one hen is missing from town while the scene needs her.
- **A day:** scratch and peck, dust bath at midday, on the perch at dusk.
- **Near you:** walk off, complaining; the cross one puffs up and stands her ground.
- **What you can do:** scatter grain (real hens, so feeding is fine); find one egg a day. An egg is food, so its value gets
  explained and added to the money tests before it goes in.

### Mud crabs (step 7)
- **A day:** mostly still at the mouth of a burrow. Out most on a low, rising tide, and more after dark.
- **Near you:** eyes up at 5 m, claws up at 3.2 m (as now), then sideways into its **burrow** or the water. It no longer
  vanishes in the open.
- **When you lift a pot,** one real crab is in it, claws waving, before the list opens.
- **What you can do:** watch; photograph; catch with a pot as now.

### Stingray (step 7)
- **Which:** ours is a blue-spotted one.
- **A day:** comes onto the flats with the rising tide, digs a pit, buries itself with only eyes showing, leaves as it drops.
- **Near you:** eyes follow you at 5 m; tail up at 4.2 m (as now); goes at 1.7 m (as now), settles 15 m away and buries
  itself again. The sting stays as it is.
- **What you can do:** walk slowly ("shuffle") and it slides away calmly; photograph it.

### Sea eagle and other birds (step 7)
- **Sea eagle:** a pair with a high tree on the headland. Perches, circles, glides low, takes a fish from the water, eats it on
  the perch. Calls at dawn. Leaves its perch if you come within 40 m. **You can** watch, and follow it: it hunts where small
  fish are at the top. `PLAN.md` also has it stealing small fish off your line; leave that out for now.
- **Gulls (new):** six to ten in one flock. They stand on the beach and jetty facing the wind, some on one leg. They shuffle a foot in
  wet sand, look, peck.
  - *Near you:* walk aside at 4 m, fly at 2 m, land again further on. They gather when you clean fish, and shout. Scout scatters them
    and never catches one.
  - *What you can do:* photograph one mid-shout. **No feeding**: no chips, no scraps. They never take a fish from you or your esky.
  - *You see and hear:* squabbles over nothing, a head thrown back to call, one gull with a chip that all the others want.
- **The 24 sky birds** stay, but settle in trees at dusk instead of vanishing.
- The gull is a new model, made by our own tools. Within 25 m it has a proper skeleton; further off, one light shape for the whole
  flock, drawn in one go.

### Green turtle (step 8)
- **A day:** grazes early and late, rests under a ledge at midday and at night.
- **Always:** about every 75 real seconds it swims up, puts its head out, breathes with a puff, and goes down. (Real: 1.5 to 4
  minutes. Shorter here, so you see it in one visit.)
- **Near you:** carries on if you are slow; turns away at 2 m; speeds off if chased. Never touched or ridden.
- **What you can do:** swim beside it at its speed; photograph it. 🔒 If the story turtle was freed, she is the one you meet,
  by the name you gave her.

### Dolphins (step 8)
- Three, not one. They come from far off, travel, feed in a ring, rest slowly, and leave by swimming away.
- They breathe every 15 seconds or so, with a puff. The `Leap` movement replaces the coded jump.
- **Near your boat:** hold steady at a calm speed and they may ride your bow. Swerve or speed and they leave. A small sign the
  first time: **"Hold it steady."** That is the real rule, turned into play.
- **From shore:** fins go past at a distance.

### Humpback whale (step 8)
- **When:** days 1 to 30, as the stories promise; 🔒 perhaps once more in the free play after day 100.
- Goes past the headland: blow, back, blow, tail, gone for a minute. Now and then a breach, or a long flipper **wave**. Ray
  waves back.
- **By boat:** at 300 m a sign, **"Slow. Give it room."** Any closer than 100 m and it dives and is gone for the day. No fine.
- **What you can do:** wave back from the headland; photograph it.
- If Caspar's game is already past day 30, there is no whale until after day 100, or in a new game.

### Box jellyfish (step 8)
- Still from day 60, and the danger, suit and vinegar rules **stay as they are**.
- **It stops following you.** It swims its own slow line along the beach by day and rests on the bottom at night. You meet it
  because you are in its way.
- This could make it a little easier to avoid, so count stings per swim before and after, and tell Simon both numbers.
- **What you can do:** look from the beach or in a suit; photograph.

### Sharks (step 8)
- **Whitetip:** asleep under a ledge by day, gills moving. Cruises at dusk. Moves off at 3 m.
- **Small shark in the shallows** (today's model): follows the edge on a rising tide and turns away from you.
- No attacks on swimmers. 🔒 The net story keeps its own shark.
- **What you can do:** photograph the sleeping one without waking it.

### Reef fish (step 8)
- **Trout and cod:** wait under a ledge, dash, go back. **Parrotfish:** crunch coral, drop sand, sleep in a cocoon at night.
- **Surgeonfish:** a real gang that turns together. **Trevally:** sweep through at dawn and dusk and everyone hides.
- **Maori wrasse:** follows you as now. **Barramundi cod:** head down as now. **Emperors, tuskfish:** dig and turn things over.
- **Clownfish:** dart in and out of the anemone, and bump your mask if you stay. **Clam:** shuts when your shadow crosses it.
- **A cleaning station:** a rock where fish queue up and hold still.
- Each fish gets its own tail beat. Flee distances stay as they are, because spearfishing depends on them.
- **From a boat or the jetty:** dark fish shapes below in clear, shallow water. A picture only; it says nothing about bites.
- 🔒 **The Landlady** breathes, watches you with one eye and turns slowly. How you get past her doesn't change.
- 🔒 **Baby turtles** stay as they are.

### Black marlin (step 8, movements only)
Only ever met on a line. No new behaviour. Its movements get the same check as everybody's (section 9), without touching the fight.

### Rockpool animals (step 7, small)
Words, bait and what you find stay exactly as they are. Two new tiny models make the pools move:
- **Hermit crab:** walks in short bursts, feeling ahead. Your shadow: *pop*, into the shell. It comes out after 4 to 15 seconds, **each one
  with its own time**, so you learn who is bold. Now and then it swaps shells, very fast, bottom first.
- **Goby:** sits on the sand like a stone, eyes moving. Darts under a ledge when you lean in, and looks out again. Sometimes it jumps to
  the next pool, as its words already say.
- When the pool's words are about one of them, that one is in view, doing it.
- **What you can do:** keep still and wait. Photograph them. No picking up.
- Pools show at low tide only, as now. The other six animals stay words and pictures. "Hands behind your back" for the
  octopus and cone shell stays.

## 8. The people, one by one

**The rules for everybody**
- **Pressing E at a counter always works** in opening hours, even if the shopkeeper is outside. They answer from where they are
  and walk back. Hours don't change.
- They walk on set paths between named spots. No clever path-finding: about 25 spots, joined by hand and tested for walls.
- When you come close they stop, turn their **head** first, then their body. They go on when you leave.
- They step aside for you and each other.
- **Night, and heavy weather:** they walk to their own door and go in; the window lights up. Everyone lives behind their
  shop, so no new houses. Nobody vanishes in front of you.
- They greet each other: a nod or a wave. No text to read.

| Person | Their day | Little habits | What is new to do with them |
|---|---|---|---|
| **Skipper Jo** | Opens up, chalks the board, serves, carries ice to the jetty, drinks tea on the step, shuts | Wipes the counter. Never smiles | Help carry one box to the jetty: a dry joke and a little XP |
| **Old Mick** | Late to open the shutter, ties rigs, walks to the jetty to look at the tide, naps in a chair at midday, stares at the river at dusk | Rubs his back. Writes in his notebook and shuts it if you look | Sit with him at dusk and he says what the tide is doing. 🔒 On river nights the story decides where he is |
| **Nev** | Hammers and sands the boat, walks round it, measures, checks the slip, sits on a drum for lunch | Loses the pencil behind the ear | Hold the plank: a small thank-you |
| **Ray** | Raises the flag, walks the street and jetty, checks croc signs, back to the bench, stew at dusk | Waves at whales. Tips the hat | Tell him what wildlife you saw; he adds to your book (step 5) |
| **Mags** | Sweeps the step, feeds the hens, opens at 9, dusts, reads, shuts at 16, walks along the beach looking for old things | Pushes glasses up. Reads while walking | Show her photos (step 5) |
| **Kai** (from day 14) | Fishes off the jetty, **with a rod**; moves along; kicks a ball; watches your catches; sits on the edge with feet over; goes home at 17:42 as now | Casts like he is on TV | Who casts further? A quick dare, just for fun |
| **The vet** | 🔒 Only after the turtle story: visits once a week, looks at the Mayor, who hates it | Checks a list | Ask how the turtle is |
| **Tess** 🔒 | From day 98: beside Mick, or walking the river alone | Holds the rod just like him | As the finale has it |
| **Bo, Pam, Lil** (new to town) | Bo carries things to and from the barge. Pam waters pots and sits on the bench. Lil skips, draws in the sand, follows the Mayor | – | One or two short lines each. They aren't in any story, so there is nothing to follow |

Bo, Pam and Lil come last in step 3, and only if the town stays within its speed mark.

## 9. How they move

Simon (23 Dec): how the animals move needs updating too. So **every movement an animal already has is made again or proved good.**
None is kept just because it exists. Each animal's movements are done in the same step as its behaviour, so it comes back finished.

### What is wrong with nearly all of them

Measured from the finished model files with a small script, and read in `tools/wildlife/`. Nobody had watched them when this was written.

**Checked in step 0** with `tools/wildlife/feet.mjs` and the film strips. Most of the numbers were right. The ones that were not are put right below
and marked *(step 0)*. The new faults the strips showed are listed after the table.

1. **Feet slide.** A foot on the ground should stay put. The wallaby's feet reach 0.28 m, but only about 0.15 m of that is while they are down,
   and its body covers 0.6 m in that time *(step 0)*. So they slide 45 cm a hop, and 70 cm in the fast hop. The game is set to move it at 1.7 m/s and
   the movement was made for far less. The croc's and goanna's legs swing round like oars, so a foot
   speeds up and slows down while it is "standing".
2. **One movement stretched over every speed.** Between half and three times normal it is only played slower or faster. Real
   animals change step length and then change gait.
3. **Nothing starts, stops or turns.** No push-off, no last step, no lean. A turning animal spins like a toy.
4. **Clockwork idles.** Each repeats every 4 to 7 seconds, exactly.
5. **No blinking, and breathing you can hardly see.**
6. **Two movements mixed badly.** Going from walk to run, the legs may be at opposite points of a step, so they cross or float.

### Each animal

**Src** = a source backs it. **G** = my guess, to check first. Measured numbers are in **bold**.

| Animal | Today | The real one | What we make |
|---|---|---|---|
| **Croc** (step 1) | Walk: opposite legs land at the **very same moment (0.98 and 0.98 of a step)**, at 0.42 m/s. One body height. Swim: tail beats well. Lunge: slides out 0.75 m and slides back | Lifts its body for a *high walk*; the low belly walk is mostly for getting up and lying down. Walks at 2 to 4 km/h (0.55 to 1.1 m/s) [6]. Trots, and also steps one foot after another [57]; big ones don't gallop. Swims with the tail, legs folded, faster beats for more speed but the same width [58] | *Belly crawl* (low, wide, chest drags), *high walk* (body up, back foot just before the opposite front one (G), tail tip dragging in an S), *belly slide* (legs trail, front feet push), *turn* in small steps with the tail swinging out, *haul out*, *get up and lie down*. New lunge: coil, burst, snap, fall, roll of water, back in. Check the swimming tail: its joint sweeps **1.76 m, 38% of its length** *(step 0)*, which may be too much |
| **Goanna** (6) | The croc's walk with more bend. The bend peaks a **quarter of a step** away from where it should | Whole body swings side to side. In a close relative the body is bent most *as the front foot lands* on the outside of the bend [59] | Bend moved to the right moment; head stays level and steady while the body snakes (G); tail follows late; *run*, *climb* (one leg at a time, belly to the bark), *dig*, *stand up tall to look* |
| **Wallaby** (6) | **No slow walk.** It does tiny hops, even to shift one step. Both feet land together, good. Feet slide most of all | Slowly: hands down, then tail down, and both back legs swing through. The tail pushes as hard as the other legs together (red kangaroos, 0.6 to 0.9 m/s) [60]. Some small kinds don't do this [61]: **the agile wallaby has to be checked** | *Five-legged shuffle*, *hop* and *bound* with real flight (up fast, hang, land on the toes, tail swinging down as the legs go back), *first hop* from sitting, *stop* in two shorter hops, *turn* in the air. Sitting up, lying, scratching, chewing |
| **Cassowary** (6) | Best walker: feet placed by `step()` and `reach()`. Steps of **0.45 m are short** for a 1.7 m bird, 0.8 m/s. (0.56 m, written here before, is how far each foot reaches, not the step) *(step 0)*. Run has both feet in the air for **23% of the time** | Emus walk at 1.1 to 1.3 m/s [63]. Big birds have a middle gait, a run with one foot always down [63] | Longer, slower, heavier steps; toes that spread and curl; *middle run*; body level, neck soaking up the bumps. Kick: weight on one leg first |
| **Hen** (6) | Head nods smoothly. It nearly holds still for part of each step, but there is no thrust *(step 0)* | The head **holds still** while the body walks on, then shoots forward. The faster it goes, the less it holds; running, it doesn't [62] | Proper hold and thrust; sudden stops with one foot up; scratch, scratch, step back, look (G); run with wings out |
| **Pelican, the Mayor** (2) | Waddle is fair. One wing beat, up and down the same, **0.95 s**. Wings appear and vanish instead of opening. No take-off. Landing is 0.6 s on repeat | Flaps some, glides some [64]. Beats per second: only an old number for another kind, so unsure | *Take-off* (run, slap, heavy first beats), *flap* with a fast strong downstroke and a folding upstroke, *flap-flap-glide*, *bank*, *land* in one go (feet forward, brake, ski, settle, fold), wings that really open, a rolling waddle, shuffle round on the post |
| **Sea eagle** (7) | Glides with wings raised about 15°. Beat is a smooth up and down | Wings in a stiff V; strong deep beats, then short glides [65] | Beats in sets of 3 to 5 then glide, uneven; *bank* and *circle*; *snatch* with a real swoop and a heavier climb after; perch, shuffle, eat; ruffle and shake |
| **Gull** (7, new) | – | Quick small steps; shakes or shuffles a foot in wet sand [76]. No source found for its wing beat | *Walk*, *run*, *stand* (facing the wind, on one leg), *foot shuffle*, *peck*, *shout* (head down, then thrown back), *take-off* in one jump, light quick *flap*, *hang* on the wind, *land*, *preen*. Wings that really open, as the pelican's |
| **Hermit crab** (7, new) | – | Pulls in fast, comes out slowly [77]. No source found for its walk | *Walk* (front legs pull, shell drags and tips), *feel* with claws and feelers, *pop in*, *peep out* (feelers, eyes, legs), *swap shells* |
| **Goby** (7, new) | – | Holds on with its sucker [78] | *Sit* (gills, eyes), *dart* (one flick, then glide), *turn on the spot*, *hop to the next pool*. A fish body, so the third style of the reef fish does |
| **Mud crab** (7) | Legs in two teams, right idea. The **back paddles walk too**, waving in the air. In the fast walk its feet do 0.08 m/s and the game moves it at 0.20 *(step 0)* | Fiddler crabs step in alternating fours; the leading and trailing sides go in a different order [73]. The mud crab's last pair are swimming paddles | Three pairs walk, paddles tucked or resting; leading legs pull, trailing legs push; stop-start dashes; sinks and digs itself in; paddles scull when it swims (G) |
| **Stingray** (7) | **Flaps two stiff wings, like a bird.** It has only two joints a side, so it can't do otherwise | A wave runs along the edge from front to back: about 1.4 waves at once in this very kind [70] | **New joints** (about five along each edge) and a travelling wave: small ripples slow, big ones fast; glide and settle; flick sand over itself |
| **Green turtle** (8) | A beat every **2.0 s**; flippers go up and down, and in and out only **6 cm**. Back flippers wag | On the Barrier Reef a beat takes **4.2 s** in five parts: down 20%, sweep in 19%, recover 19%, up 28%, recover 14%. Tips nearly clap under the belly. Back flippers tucked [66] | That stroke, half as fast; long coasts; bank with one flipper; breathe; crawl with a heave and a rest (nest night) |
| **Dolphin** (8) | Tail joint sweeps **0.55 m, 21% of its length** | 20% of its length at any speed; faster means quicker beats [67]. Beats a few times, then glides [68] | **Keep the beat.** Add beat-and-glide, roll to look at you, breathe, bow-ride with tiny corrections, a leap with a clean entry |
| **Whale** (8) | A beat every 4.5 s; breach leaves at about 66° | Breaches leave at 14 to 82° and 1 to 9 m/s [69]. No source found for its normal beat | Slower and heavier: long glides, a rolling back, tail lifted last. Breach: more water, a slower fall. Flippers steer |
| **Sharks** (8) | Quaternius' file: 20 joints, "Idle" and "Gallop" are two speeds of swimming with the **same width of tail, 17%**. The game only ever plays "Idle" *(step 0)* | Tail beats faster and wider with speed [71]. Whitetip rests, gills working [31] | **Replace both** with our own wave on the same skeleton: head swings a little against the tail, glide, tight turn, rest |
| **Box jellyfish** (8) | One squeeze each 1.2 s; the whole bell shrinks | Squeezes and coasts; bigger ones squeeze less often [72] | Edge squeezes before the top; quick squeeze, slow open; strings trail behind the turn |
| **Black marlin** (8) | Never seen for longer than a fight. Same width of wave always | No source looked up yet | Check the strip first. Keep the fight's timing exactly, because the rod game depends on it |
| **Reef fish** (8) | One wave for every kind | Parrotfish and wrasse row with their side fins; trout and trevally use the tail (G) | Three styles: tail, side fins, whole body. Same shader, still cheap |

**Scout** (step 4). His movements come from Quaternius (CC0), made by hand for a bigger dog.
- **Measured:** walk is back foot, then front foot on the same side, a real dog's walk [74]. The gallop order is right too. **Keep both,** and
  fix their speed and weight. The game walks him at 0.53 m/s but his feet do 0.40, so they slip up to 12 cm *(step 0)*.
- **There is no trot,** and a small dog trots most of the time (G). He goes from walk straight to gallop. A trot moves opposite
  legs together [74], so we make one.
- Made by us on his skeleton: trot, sit, lie, sleep, scratch, shake, play bow, turn, start and stop. His ears (four joints each) and tail (three)
  get their own follow-through in code.
- Sniff and jump come from the raw file. If ours look wrong beside his, we redo his too, so they match.

**People** (step 3). Also Quaternius, made for one adult.
- Idle and Clap are what we have. Idle repeats every 4 seconds for everybody. The raw file's Walk goes about 1.55 m/s: brisk for
  a town where nobody hurries.
- **Measured:** `Man_Sitting` goes down to a hip height of 0.41 m, which is **a chair**, and stays there. `Man_Standing` gets up again. Both are useful.
- Walk is remade per person, not per file: about 60% of a step on the ground, 40% in the air, hips dipping, arms opposite to legs [75].
  Jo strides, Mick rolls with a sore back, Mags reads as she goes, Nev is heavy, Kai bounces, Lil skips.
- The run is only for Kai and Lil.

### What the strips showed (step 0)

Pictures and pages: `tools/wildlife/strips/before/`. Nothing here has been fixed: each belongs to its animal's own step.

| | Who |
|---|---|
| **Looks worst** | Wallaby, both hops. Eating: cassowary, hen and wallaby. Stingray. Croc and goanna walks. Mud crab's walk. Turtle's stroke. Sharks |
| **Good already** | Dolphin swim and leap. Marlin swim and run. Whale swim and breach. Cassowary walk and run. Scout's gallop order |

New faults, not in the plan before:

- **Hen, Idle:** her head flips over (110°) for an instant at the end of every 4 seconds. `tools/wildlife/birds.mjs:118` reads one past the end of its list. The game
  uses this hen. Step 6.
- **Eating:** the cassowary, hen and wallaby tip onto their toes with their feet swinging back, and the head never gets to the ground. It stops about 0.64 m up for the
  cassowary, 0.41 m for the wallaby and 0.14 m for the hen. Step 6.
- **Scout, Walk:** his toes point down and dip about 2 cm into the ground as the paw swings. Step 4.
- **Raw Man, Walk:** it limps a little. The left foot lifts 9 cm and the right 4 cm. Step 3 remakes the walk, so don't copy that.
- **Croc, Slide:** the legs go 31 to 35 cm under a flat floor. That may be right for a steep bank. Look at it on one in step 1.

Not filmed: **reef fish.** They have no recorded movements. Code in `src/models/fish.js` bends them with the game's own shader, one wave for every kind, so a strip needs the
game's own drawing. Step 8 has to do that first.

### New movements

| Who | To make |
|---|---|
| People | Wave, Talk (two), Work (hammer), Sweep, Carry, Drink, Hold rod and Cast, Turn, three small idles each shared by all |
| Scout | As above |
| Croc | Hiss, plus the above |
| Pelican | Preen, Sleep, Look with one eye, Shake |
| Wallaby | Thump, Lie, Scratch, Groom |
| Goanna | Climb, Dig, Stand tall |
| Cassowary | Drink, Stand tall, Sit on eggs. Chicks: a small copy with quicker steps |
| Hen | Dust bath, Roost, Sit broody |
| Sea eagle | Eat, Feed a chick |
| Mud crab | Go into burrow |
| Stingray | Bury |
| Turtle, dolphins, whale | Breathe |
| Sharks, box jellyfish | Rest |

### What code does instead of a recording

A recording can't know the slope, the speed or where you are. So the movement file gives the basic step, and **one small new
layer** (`src/models/motion.js`, used by animals, Scout and people) does the rest, near you only:

- **Speed:** how far through a step an animal is comes from the **distance it has really gone**, not from the clock. Stopped by a
  wall, its legs stop too.
- **Changing gait:** walk and run are lined up at the same point of the step before they mix, over 0.2 to 0.4 s.
- **Feet:** a foot that is down stays where it landed until its next step, at the right height for the ground. Within 12 m only.
  The leg sums already exist: `reach()` in `kit.mjs`.
- **Slopes:** four-legged and long animals tilt with the ground; two-legged ones stay upright. Nobody walks on ground steeper than about 25°.
- **Turning:** each kind has a tightest turn. The head goes first, then chest, hips and tail. Fast ones lean in; standing ones step round.
- **Starting and stopping:** speed builds and fades over each animal's own time. A crab is instant; a cassowary needs two steps; a
  whale, many seconds. The body rocks back on starting and forward on stopping.
- **Looking:** head and neck turn to what it notices, up to about 60°.
- **Breathing:** its own slow layer on top of everything, faster after a run.
- **Blinking:** needs eyelids, which no model has. Two tiny lids for the croc, goanna, wallaby and birds. Fish and jellyfish don't
  need them. For Scout and the people, look at how their eyes are made first.
- **Uneven idles:** a calm base plus small extras (a scratch, a shift of weight, a look) at irregular moments, never the same twice
  running. Chosen from the day and hour like everything else, so tests can repeat them.
- **Loose parts:** tails, ears, the pelican's pouch and jellyfish strings swing a little late.
- **Out of step:** two of a kind never move together, and each is a slightly different size.

### How they are made

- Same scripts, `tools/wildlife/`: no outside tools and no downloads. The birds already place feet with `step()` and `reach()`. The
  **croc, goanna, wallaby and crab get the same way of working,** in place of legs swung by angles.
- Each animal gets a small **gait table**: order of the feet, share of the step on the ground, step length and lift, for each speed. The
  tests read the same table.
- Game 1's raw Man and Shiba files are read, never changed.
- **No new shader.** More joints, lids and the three new small animals use the same material.

### How Simon judges them

Made in the cloud, one page of pictures for each animal:
1. **A film strip:** eight moments evenly through each movement, from the side and from above, over a ruler on the ground. Today's in
   the top row, the new one under it. `look.mjs` makes only three moments from one side, so it gets a `--strip`.
2. **A foot chart:** a bar for each foot, showing when it is on the ground, beside the order the source gives.
3. **A small page that plays old and new side by side,** at any speed, with a button to go frame by frame. Pictures can't show
   rhythm. It is one file, opens in any browser and shows one animal, so it is light on this PC.
4. Two or three lines on what changed and which source it follows.

**Strips of every movement as it is today are made first** (step 0). If a strip shows that one is already good, it stays and we say so.

**A machine checks what it can,** in plain Node with no browser (`tests/motion.test.js`): a standing foot slips less than 3% of the
animal's length; feet land in the table's order; nothing goes under the ground; every loop joins up; the hen's head holds still; the turtle's beat is
about 4 seconds. The measuring script is the start of this test: `tools/wildlife/feet.mjs` reads the model files and works out where each foot goes, in about a second.

## 10. Saves

- `days100two_v1` stays, and Caspar's saves must load. `stranded100_v3` is never touched.
- One new part, `G.alive = { v: 1, met: {}, photos: {}, helped: {}, who: {}, sky: [] }`. `mergeSave()` adds missing top-level parts to
  old saves. `who`: each animal's spell, the day it began, how long, its place, and how used to you it is. `sky`: rain, storm and heat
  for the last seven days. About 25 animals, so well under 3 KB.
- **An old save has neither.** On loading, the rules pretend the last ten days, with the season's usual weather, so a game on day 45
  wakes up in the middle of everyone's week and not at the start of it.
- Sleeping, a blackout or a story that skips days: the rules step through each midnight, one at a time.
- It does **not** fill in missing parts *inside* `G.alive`, so the code must always cope if one is missing.
- Where everyone stands right now is worked out from the spell, day and hour. It is not saved.
- Croc sightings stay in `G.wild.crocs`. `R.crocNear()` still stops saving while a croc is after you, and must turn off again
  after it goes back to the water.
- Test: load a real save from before this work, on days 1, 30, 73 🔒 and 95 🔒, and play on.

## 11. Speed

Marks: 17 ms Low, 25 Medium, 33 High. **The creek, forest and mangroves are already over** (up to about 38 ms on High). Start-up
is about 14 s.

| Rule | Why |
|---|---|
| Thinking: under 0.3 ms a frame for everything together | It is only sums |
| **Moving well (section 9): under 0.4 ms more.** Feet placed for at most three bodies at once, within 12 m; looking, breathing and loose tails within 25 m; beyond that the plain recording | New. With thinking that makes 0.7 ms in all. A first guess, to be measured in step 1 |
| More joints only where the shape needs them (the stingray, eyelids) | Joints cost a little for each animal in view |
| Spells: worked out once, at midnight, for everybody | Costs nothing while you play |
| Within 25 m: think 10 times a second. 25 to 60 m: twice. Beyond: not at all, only "where should I be?" when you return | |
| Bones: every frame near you, every third frame past 25 m, none past 60 m or behind you | |
| At most two big wild animals drawn at once on land, plus one flock | |
| Gulls: at most three with skeletons at once; the rest one light shape | Ten birds would cost more than one croc (a guess) |
| Hermit crab and goby: only within 8 m of a pool that shows | Tiny, and nobody sees them from further off |
| **Creek, forest, mangroves: no slower than today.** Save there first, then add | They are over already |
| Town: at most 1.5 ms more on Medium | It is just over now (25.9) |
| **A lighter body for people past 15 m** (about 6,000 faces, not 29,000) | One person has more faces than the croc |
| Shadows only within 16 m, as people do now | |
| **No new shaders.** Colours stay on the corners, as now | Each costs about 0.15 s at start-up |
| Models load when you get near their place, as the reef does now | Start-up may grow by 0.5 s at most |

File size isn't a limit; with the reworked movements, expect about 1 MB more at most (a guess).

## 12. The steps

Every step ends the same way. **In the cloud:** `npm run check` as we go, `npm test` before the last commit, and notes in
`BUILD-NOTES.md`. **On this PC:** the speed check on Low, Medium and High, and one play by a person. Section 13 says which is
which. **None starts until Simon says so.** Step 0 has a yes (23 Dec).

**Movements, in every step with an animal in it:** check the guesses in section 9 against a source; make the gait table; make the movements;
send Simon the strips and the side-by-side page; change them if Simon isn't happy; **only then** finish the behaviour on top. A step is done
only when its movement tests pass and Simon has said yes to how it moves.

### Step 1: the croc
**Cloud part made (23 Dec), branch `alive/1-croc`.** Waiting for Simon's yes on the movements, a speed check and a play. See "Alive step 1" in `BUILD-NOTES.md`.

- **1a, how it moves:** the shared movement layer (`motion.js`), the new way of placing feet, and all the croc's movements in section 9.
- **1b, how it behaves.** **Build:** the shared rules, spells and weather memory; solid bodies; the croc on top, with its weeks; clear `lurk` in `back()`; strike from the water; after-attack
  steps; sinking, drifting, patrolling.
- **Done when:** after any attack, on Easy or Normal, it is back in the water within 15 seconds and later basks again; and it
  can't be stood on or in.
- **Movement tests:** those in section 9, plus: the strike takes as long to reach you as today, so the danger is unchanged.
- **Unit tests:** every activity ends and has a next one; **100 pretend days, 200 times over with different weather,** with
  no time stuck, no spell outside its lengths, each ordinary spell back within about 14 days, and crocs away 20% of days (17 to 23);
  a wet, a dry and a stormy week give different weeks; an old save on day 45 starts mid-week; on land it always heads for water; the three warnings and at least 6 seconds are unchanged; same day and hour give the same place.
- **Browser tests:** strike, then follow it back; strike, "Back to last save" **within 25 m**, then check a croc still warns;
  tide drops under it; walk and jump at it from eight sides; `river.test.js` unchanged and passing.

### Step 2: the Mayor
**Cloud part made (23 Dec), branch `alive/2-mayor`.** Waiting for Simon's yes on his looks, and a speed check. See "Alive step 2" in `BUILD-NOTES.md`.

- **Build:** detailed pelican, his day and his weeks, reworked waddle, wing beat, take-off and landing, wings that open, floating, flying between perches, landing; pelicans on the sandbar.
- **Tests:** never in two places; every scene he is in still works (sandwich, comps, 🔒 finale and statue); stories overrule him
  at any hour; picture before and after.

### Step 3: the townspeople
**3a: cloud part made (23 Dec), branch `alive/3a-town-walks`.** Waiting for Simon's yes on the walks, and a speed check. See "Alive step 3a" in `BUILD-NOTES.md`.
**3b: cloud part made (23 Dec), branch `alive/3b-town-works`.** Waiting for Simon's yes on the work movements. See "Alive step 3b".
**3c: cloud part made (23 Dec), branch `alive/3c-neighbours`.** Waiting for a speed check of the main street. See "Alive step 3c".
- **Build in three parts, each playable:** (a) walk, look, doors at night: Jo, Mick, Nev, Ray, Mags, each with their own walk; (b) work movements, Kai's
  rod; (c) light bodies, Bo, Pam, Lil.
- **Tests:** nobody walks through a wall for three pretend weeks, one dry, one wet, one with a barge, a comp and a Sunday; every shop opens with E at every open hour, wherever its keeper is;
  every story place still wins; someone in a scene never wanders; the vet, Tess and boat passengers right; the star at the top
  points at the moving person. Tests that expect fixed places (`play`, `twenty`, `story`, `legend2`, `cyclone`, `finale`,
  `friends`, `hundred`) pass with routines off **and** on.

### Step 4: Scout
**Cloud part made (23 Dec), branch `alive/4-scout`.** Waiting for Simon's yes on how he moves. See "Alive step 4" in `BUILD-NOTES.md`.
- **Build:** trot, sit, lie, sleep, sniff, starts, stops and turns, ears and tail, round of camp, walking with you, stick, stay and come.
- **Tests:** never in water, never in croc range, never blocks a door, home by dark; 🔒 digging, the loft and thunder still work.

### Step 5: the camera and the wildlife book
**Cloud part made (23 Dec), branch `alive/5-camera`.** Waiting for Simon: is the text big enough for Caspar? See "Alive step 5" in `BUILD-NOTES.md`.
- **Build:** a camera Mags lends you; one key to lift it, one to click; a page for each animal with a picture, name, three
  short facts and ticks (seen, photographed, something special, and one for each spell you have seen: section 6), and "This week: ...". Works from far away, so it is safe.
- **No money** for photos, so the balance doesn't move. A little XP only, stated before it goes in.
- The wreck story already has its own camera moment 🔒: use the same look, and don't break it.
- **Tests:** each animal can be framed; touch works; text fits; the book saves and loads.

### Step 6: the bush
**Cloud part made (23 Dec), branches `alive/6a-lighter-forest` to `alive/6e-cassowary`.** Waiting for Simon: the movement pages, the kick (12 health), and the frame time on his PC. See "Alive step 6" in `BUILD-NOTES.md`.
- **Build:** wallabies, goanna, cassowary (and chicks in the wet), hens, **with four reworked sets of movements**. One animal at a time, each on its own branch. Speed saving in forest and creek **first**.
- **Tests:** each stays on its own ground for 100 pretend days; chicks appear, grow and keep with their dad; the cassowary always warns first, never kills, and always lets
  you go if you back away; wallabies settle again; the forest is no slower than before.

### Step 7: shore and sky
**Cloud part made (23 Dec), branch `alive/7-shore-and-sky`.** Waiting for Simon: a yes to the three new small models, the movement pages, and the frame time on his PC. See "Alive step 7" in `BUILD-NOTES.md`.
- **Build:** mud crab and burrows, stingray (with new joints), sea eagle, all reworked. **Three new small models:** gull, hermit crab, goby, each
  with a picture for Simon before it goes in the game.
- **Tests:** crab always reaches its burrow; ray re-buries; the eagle always lands; sting numbers unchanged; gulls never take
  anything and never stand in a doorway; a hermit crab always comes out again; the goby is never on dry rock except in a jump; pool finds and bait unchanged.

### Step 8: the sea
**Cloud part made (23 Dec), branches `alive/8a-turtle-dolphins-whale` and `alive/8b-reef-and-sharks`.** Waiting for Simon: the movement pages, a ride with the dolphins, fewer stings than before, and the frame time on his PC. See "Alive step 8a" and "Alive step 8b" in `BUILD-NOTES.md`.
- **Build in two parts:** (a) turtle, dolphins, whale; (b) sharks, box jellyfish, reef fish, marlin check, shapes seen from above. All reworked.
- **Tests:** the turtle breathes on time for an hour; nothing swims on land at the lowest tide; whale only in its days, mother and calf last; stings
  per swim before and after; fish flee distances unchanged; `reef`, `wreck` and `outer` tests pass.

### Step 9: everything together
**Cloud part and the PC's checks made (23 Dec), branch `alive/9-everything`.** Waiting for Simon: ten minutes in each place, his yes on the movements, and the release. See "Alive step 9" in `BUILD-NOTES.md`.
- The whole-game robot (`hundred.test.js`) from day 1 to 100 with everything on; a diary of who did what each day, read by a person to see that no two weeks are alike; old saves; speed everywhere; touch; ten minutes
  by a person in each place. Then `npm run ship`.

## 13. Cloud and this PC

Simon wants most of the work done in the cloud, so the ThinkPad stays free. Only two things really need this PC: **frame times**,
because a cloud machine doesn't have its graphics chip, and **a person playing**.

### Who does what

**Every step, in the cloud:** all the code, the model scripts, the movement strips and side-by-side pages, the unit tests, the build, the browser checks, before-and-after
pictures, and the notes. **Every step, on this PC:** build the branch once, one speed check against `main`, one look at the movement page, and one play.

| Step | Extra work in the cloud | Extra on this PC |
|---|---|---|
| 0. Get the cloud ready | Everything in "First job" below, and strips of every movement **as it is today** | Look through the strips: which look worst? |
| 1. The croc | The movement layer and tests; all the croc's movements; make the fault happen first, then prove it gone; the 100-day runs of the weekly rules | Yes or no to how it moves. Speed in the **mangroves and creek**, movement layer on and off. Play: does the attack still feel fair? |
| 2. The Mayor | Pelican movements; pictures of the old and new Mayor for Simon | Speed at the jetty. Say yes or no to his looks |
| 3. The townspeople | Walk and sit put into `people.glb`; lighter bodies; a pretend week in town; all story tests twice | Speed in the **town** after each of the three parts. One walk through a town day |
| 4. Scout | Dog movements | Speed at camp and in town. Play fetch |
| 5. Camera and book | Book, pages, touch checks | Is the text big enough for Caspar? |
| 6. The bush | Movements; counting what is drawn, before and after | Speed in the **forest and creek: the one that matters most.** Expect two tries |
| 7. Shore and sky | Movements, the stingray's new joints, the three new models | Speed on the beach and in the mangroves |
| 8. The sea | Movements; stings per swim, before and after | Speed on the reef, under water and in a boat |
| 9. Everything | The 100-day robot, old saves, touch | Full speed check, ten minutes in each place, `npm run ship` |

**Fewer speed checks here.** The cloud can count what a frame has to draw (`tools/perf.mjs` already prints draw calls and
triangles). Those counts don't depend on the graphics chip. If a step adds more than its share, it is fixed before this PC is
asked to do anything.

**Never trust a cloud frame time.** It says nothing about this PC. Don't write one in `BUILD-NOTES.md`.

### What a cloud machine needs

| Thing | Detail |
|---|---|
| The code | All of the repository, not only `100-days-2/`: the packages, the people's skeleton (`assets/animals/raw/Man.glb`) and a test save (`tests/fixtures/save-v3.json`) sit in game 1's part. All of them are in Git |
| Node | 22.12 or newer. This PC has 24 |
| Packages | `npm ci` **in the repository's root**. `package-lock.json` is there; game 2 has none and borrows game 1's `node_modules`. The lock file already lists the Linux versions |
| Chrome | Any recent Chrome or Chromium. The tests look in `CHROME_PATH` first, then in the Windows folders, then for `/usr/bin/google-chrome` and `/usr/bin/chromium` |
| Chrome's system libraries and a colour emoji font | A bare Linux machine often lacks both. Without the font the signs show empty boxes in pictures |
| Internet | For `npm ci`, and once for Chrome |
| **Leave to push** | The Claude GitHub App has to be on this repository with leave to write. Reading works without it, so this shows only at the first push. **Try it first** |

**The commands that worked (step 0, 23 Dec, Node 22.24, 4 processors, 15 GB).** Chrome 159, its libraries and the emoji font were there already. Nothing but the npm packages was fetched.

```bash
npm ci
```

```bash
cd 100-days-2/game && npx vite build && node tests/build-check.mjs && npx vitest run tests/unit
```

```bash
npx vitest run tests/browser --maxWorkers=3
```

```bash
node tools/wildlife/feet.mjs Croc
```

```bash
node tools/wildlife/look.mjs tools/wildlife/strips/before --strip
```

The first is run in the repository's root, the rest in `100-days-2/game`. If Chrome is somewhere else, put `CHROME_PATH=/where/it/is` in front.
To show new beside old, add `--old=<folder with the older .glb files>` to the last one: pictures get the old row on top, and the page plays both.

**Not in Git, and what that means**

| Missing there | Does it matter? |
|---|---|
| `downloads/` (Blender for Windows, original textures) | **No.** Only the trees and the player's arm need it (`tools/nature/`, `tools/arms/`), and this plan touches neither. The animal and people scripts need only Node |
| `tests/shots/` (pictures from past runs) | A little. The cloud makes its own "before" pictures from `main` |
| `release/` and `dist/` (the built game) | **Yes.** A finished game file can't come back through Git, so this PC does one `npm run build` for each branch |
| Claude's memory notes from this PC | **Yes.** The rules a cloud session needs are listed below |
| Caspar's real save | It must stay here. Old-save tests in the cloud use made-up saves for each day |

### First job in the cloud (step 0)

1. **Let the browser tests start on Linux.** `tests/browser/browser.js` always starts Chrome with `--use-angle=d3d11`, which is
   Windows only. Make it depend on the machine: the same as now on Windows, software drawing elsewhere. This is a change to a
   test helper, not to the game.
2. **Find out if software drawing is fast enough.** This is the biggest unknown. Many checks wait in real seconds
   (`wait(900)`), and a slow picture could make them fail when nothing is wrong. If so: Low graphics and a smaller window
   for checks that don't take pictures, one browser at a time, and waiting for a thing to happen instead of for seconds.
   `browser.js` has these fixed at Medium, so they need a setting.
3. **Run every test on `main` as it is now** and write down which pass. A test that fails there before we start is not our fault,
   and must not hide a real one.
4. **Teach `look.mjs` to make film strips** (`--strip`) and the side-by-side page (section 9), then make today's strips for every animal, Scout, the
   sharks and the people. Making pictures of still moments doesn't depend on speed, so this should work even if item 2 goes badly.
5. **If some browser tests can't be trusted there,** list them. They run on this PC, once a step, when nobody is playing.

**Done, 23 Dec. What was learnt** (the full table is in `BUILD-NOTES.md`, "Alive step 0"):

1. **The tests start on Linux.** On Windows Chrome gets exactly what it got before.
2. **Software drawing is far too slow to draw every frame,** at any level or window size. The game's clock moves at most 0.1 s a frame, so the game crawls while the
   tests wait in real seconds, and good checks fail. So away from Windows the helper lets the whole game run but **leaves the drawing out,** apart from the title, every
   picture a test takes, and anything a test draws itself. No test file was changed. `TEST_DRAW=all` puts all the drawing back.
3. **Every test on `main` passes there,** three browsers at once, in about 30 minutes. The hundred-day player alone takes 20, and the rest can run beside it.
4. **The strips and pages are made:** `tools/wildlife/strips/before/`, 89 pictures and 18 pages, 16.4 MB. The whole set takes under a minute to make again.
5. **Not to be trusted in the cloud:** the check in `reef.test.js` that the reef draws fast enough (it passes only because nothing is drawn), anything from
   `tools/perf.mjs` in milliseconds, and faults that show only while the picture moves. Those stay on this PC. The rest can be counted on.

### How a step comes back

1. The plan has to be **on GitHub** first, because a cloud session sees only what is there. Simon said yes to that on 23 Dec.
2. Each step gets its **own branch**, cut from the newest `main`: `alive/0-cloud`, `alive/1-croc`, `alive/2-mayor`,
   `alive/3a-town-walks` and so on. (Step 0 is on `alive-step-0`.) **The cloud never pushes to `main`.** `CLAUDE.md` says to push to `main`, so each brief must
   say that this rule is different here.
3. **One step at a time.** They share the same files (`alive.js`), and the next one starts from what Simon accepted.
4. It comes back as a pull request: what changed in plain words, pictures, test results, any number that changed (was, is, why),
   and what could not be checked.
5. **On this PC,** the branch goes in its own folder beside this one (a Git worktree), so the folder in use stays on `main` and
   Caspar's file isn't touched. That folder needs its own `npm ci` once.
6. The speed check compares the two built files, one straight after the other: `node tools/perf.mjs <page>` takes any built file.
7. **Simon tries it, but not in Caspar's Chrome window.** Two copies of the game opened from this PC in the same Chrome profile
   may share saves, so a trial could write over Caspar's game. Use a Guest window or another Chrome profile.
   To try it from where Caspar is up to: Export save in the pause menu there, Import save in the trial window.
8. Simon says yes: it goes into `main`. No: the notes go back to the same branch.
9. `npm run ship` replaces Caspar's file only at the moments Simon agreed (section 15), and never while Caspar is playing.

### What every cloud brief has to say

- Read `CLAUDE.md`, this file, and the parts of `BUILD-NOTES.md` it needs. Never change game 1 (`src/`, `original/`, `assets/`).
- Never change the keys `stranded100_v3` and `days100two_v1`.
- Caspar is 11 and reads slowly: short, big, high-contrast words. Nothing to read while in danger.
- Rules stay pure in `src/game/` and `src/data/`. LF line endings. Explain every changed number.
- Look up how the real animal behaves **and moves**, with a source, before building it. Check the guesses in sections 4, 6 and 9.
- 🔒 No story spoilers in pull request titles or in anything Caspar might see.
- Ask before adding a package or downloading an asset.

## 14. Things to check by running the game

**Cloud** can do 1, 2, 4, 5, 7 and 9. **This PC** is needed for 6 and 8. Simon can answer 3.

1. **The kayak stuck between the jetty and the barge on day 7.** `story.js:367` already keeps the barge from being solid while
   you or your boat are close as it docks. But the gap left between its box and the jetty posts is only about 0.6 m, and the
   kayak needs about 1.7 m. A kayak that noses in **after** the barge is solid could still be pushed from both sides. Try it on
   day 7 from both ends, and at low and high tide. Likely fix: make the barge's box reach the jetty, so there is no gap.
2. Make the croc fault happen both ways: beside deep water, and with a save within 25 m.
3. Which difficulty Caspar plays on. On Easy the croc misses and you wake up next morning, so what you see is different.
4. What `Man_Sitting` and `Man_Standing` look like on our people. Measured: hips go down to 0.41 m, the height of a chair, and
   stay there. Smaller people need lower seats. **Partly answered in step 0:** both look fine on the raw Man (`strips/before/Man.html`). They have not been tried on our people.
5. Whether the counters leave room for Jo, Mick and Mags to walk out, or whether they need a side door.
6. The true speed today in town, creek, forest and mangroves, with other programs closed, before step 1.
7. Whether an older copy of the game can still open a save made by a newer one.
8. Whether spells can be *noticed*. Play five days in a row and write down what changed without looking at the code. If the answer is
   "nothing", make the marks and bodies clearer before adding more spells.
9. **Done in step 0.** The foot measurements in section 9 came from the ankle joints in the files, not from watching. The strips agree with them, apart from the ones marked
   *(step 0)* in section 9.

## 15. What Simon decided (23 Dec 2026)

Simon answered "yes to all the questions". Read as yes to each recommendation:

1. **A camera and a wildlife book: yes.** `PLAN.md` promised photographing animals, but it was never built.
2. **Caspar gets the changes after steps 1, 3, 6 and 9,** when Caspar isn't playing. The old file is kept beside it.
3. **The Mayor's looks may change,** after Simon has seen a before-and-after picture.
4. **No more kinds of animal for now** (snake, frog, bat, spider, boar; see 8). The recommendation was "no for now", so "yes" is read as
   agreeing with that. Easy to change: they would come after step 9, frogs at night first.
5. **Patterns run over days to weeks, not one day,** and bend with weather and season. This is section 6.
6. **The plan may go on GitHub** (the first version did, 23 Dec).
7. **How the animals move is updated too** (section 9), in the same step as each animal's behaviour.
8. **No more animals until these are done, except three.** Simon: "These animals are ok to add as well", about the **gull, hermit crab
   and goby**. They are in step 7. **Still no other new kinds.** The goanna, cassowary, sea eagle, whale and detailed pelican are already
   made and go in too. Cassowary chicks, the other two dolphins and the second eagle are copies.
9. **Step 0 may start** (Simon, 23 Dec: "commit and push the updated plan go with step 0"). Step 1 and later wait for their own yes.

**Settled without asking, unless Simon objects**
- The croc's danger numbers stay the same in step 1, and spells never change what you catch or how much something hurts.
- Nobody can ever kill, ride or hurt a wild animal, apart from fishing as now.
- No feeding wild animals. Hens may be fed.
- Shops open whenever they open now.
- Nothing needs downloading to this PC. A cloud machine fetches its own packages and Chrome.
- Most of the work is done in the cloud, one branch a step (Simon asked for this).
- Nothing in game 1 changes.
