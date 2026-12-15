# Stranded: 100 Days — Realism Plan

**Status:** approved 15 December 2026. Steps 0 to 4 are done. Caspar tried step 2 and likes it.
Next: step 2, the meadow trial.

**Goal:** the island should look like a real, natural place, not a copy of Minecraft. Trees have
branches and needles, the ground looks like ground, and tools look like wood and metal.

**What stays the same:** the island's layout, the survival rules, the story and Caspar's save.

## What makes it look blocky now

Taken from the 29 November screenshots (`tests/golden/shots-latest/`) and the model code.

| # | Cause | Where |
|---|---|---|
| 1 | **Trees and bushes are plain solids.** A pine is three 6-sided cones on a 5-sided trunk, about 75 triangles. A bush is three 20-sided lumps. | `src/world/nodes.js`, `nodeGeos()` |
| 2 | **There are no surface textures.** Wood, stone, bark and leaves are flat colours. The shared model builder (`merge()`) doesn't keep texture coordinates. | `src/core/geometry.js` |
| 3 | **The axe and hand are boxes,** and they're on screen all the time. | `src/models/tools.js` |
| 4 | **The colours are too bright.** The grass is neon green and the sand is orange. | `terrainColor()`, `src/gfx/grass.js` |
| 5 | **Grass blades are wide and few,** so they look like paper cut-outs. | `src/gfx/grass.js` |
| 6 | **Buildings are boxes** with sharp edges. | `src/models/structures.js` |

The sky, water, fire, shadows and glow already hold up well. They stay.

## The limit: this PC's graphics chip

The screenshots were made on an **Intel UHD Graphics 620**, a basic laptop chip. On High at
1600×900 it ran at **24–28 frames a second**. Play in a normal window may differ a little.

- **Auto graphics steps down below 30 fps.** On this PC it would leave High, and it can go as far
  as Low, which has no grass, no shadows and no colour grading. Low is the blockiest look of all.
- **So speed comes first.** Better models on top of today's frame rate would push the game down to
  Low and make it look worse.
- **Photo-realism isn't possible on this chip,** in this game or in a game engine. The target is a
  natural, textured look with believable shapes.

This plan assumes Caspar plays on this PC or a similar one. A PC with a proper graphics card could
go further on High and Ultra.

## Steps

One step at a time. Each ends with before and after screenshots, frame rates, and the usual tests.

### Step 0 — Commit the story work

**Done 15 Dec 2026:** all tests passed, committed as `bbef3e3`.

### Step 1 — Make room

**Done 15 Dec 2026.** The picture is the same; the game just draws less.

- **Only trees, rocks and plants in view are drawn,** and only the ones close enough to matter are
  drawn again for shadows (`src/gfx/cull.js`).
- **Only grass in view is drawn** (`updateGrassTiles` in `src/gfx/grass.js`). The blades are the same.
- **The ground and sky are painted last,** so the parts hidden behind other things cost nothing.

| Medium, 1600×900 on this PC | Before | After |
|---|---|---|
| Triangles in a frame | 850,000–880,000 | 240,000–380,000 |
| Time to draw a frame (average) | 31 ms | 26 ms |
| Frames a second in play (average) | 33 | 40 |

The times are from two runs of each build, taken in turn, because this laptop slows down as it
heats up. Single readings vary by a few milliseconds. 30 fps allows 33 ms, so there are about 7 ms
to spend on step 2.

**Moved to step 2,** because both only make sense with the new models:
- **Simpler trees far away.** Today's trees are already simpler than a far-away model would be.
- **Thinner grass in tufts.** That changes the look, so it belongs in the trial.

**A correction:** this plan first said the grass cost far more than the trees. On Medium it was the
other way round (250,000 triangles against 510,000), because each tree is drawn twice, once for
its shadow.

### Step 2 — The trial: one meadow (built 15 Dec 2026; Caspar likes it)

Only what shows in the meadow screenshot:
- the pine, the oak and the berry bush
- ground texture: grass, soil and forest floor
- thinner, more natural grass
- calmer, more natural colours
- the axe and the hand
- simpler versions of the new trees for far away

**Then stop.** Compare before and after, and let Caspar play it. If it isn't clearly better, or
Medium drops below 30 fps, the plan changes before any more work is done.

**How it was built**
- The models come from Blender (`tools/nature/models.py`), the textures from seven ambientCG sets
  (`tools/nature/textures.mjs`). `sh tools/nature/build.sh` makes both again. The originals are in
  `downloads/`, which Git ignores.
- `src/gfx/nature.js` loads them behind the loading bar and swaps them in. If they can't load, the
  game uses the original shapes.
- Nothing about play changed: same trees in the same places, same reach, same collision sizes.

**Numbers that changed** (looks only)

| What | Was | Now | Why |
|---|---|---|---|
| Grass on Medium | 50,000 wide blades, 32 m | 35,000 tufts of 5 thin blades, 31 m | Thin blades need more of them |
| Grass on High | 120,000 wide blades | 76,000 tufts | Same |
| Grass on Ultra | 230,000 wide blades | 160,000 tufts | Same |
| Edge smoothing on Medium | 4 samples | 2 samples | Speed: about 4 ms a frame |
| Blade width | 8.5 cm | 1.5 cm | The wide blades looked like cut paper |
| Detailed trees | everywhere | to 24 / 30 / 38 / 75 m (Low to Ultra), then flat pictures | Speed |

### Step 3 — Other plants, rocks and ground (built 15 Dec 2026)

- Snowy pines, palms, cacti, dead trees and reeds
- Boulders, iron rock, stones and flint: one rock texture that turns sandy in the desert, mossy in
  the forest and snow-capped in the north
- Sticks, mushrooms and herbs
- Rippled sand, wind-packed snow, lake ice and layered cliffs, with a ragged snow line

**How it was built**
- Models: `tools/nature/models2.py`. Pictures: `tools/nature/textures2.mjs`, drawn by the script or
  made from step 2's leaves. Nothing new was downloaded. `sh tools/nature/build.sh` makes it all again.
- Trees, rocks and finds keep the original's size and place, so reach and collisions are the same.
- **Near trees are drawn in two passes:** first only their shape, then their colours where nothing
  hides them, after everything else that's solid. Among snowy pines on Low that saves 12 ms a frame.

**Speed, against step 2 on this PC** (ms a frame, one run each, so treat a few ms as noise)

| View | Low, before | Low, now | Medium, before | Medium, now |
|---|---|---|---|---|
| Frostpeak | 20 | 28 | 42 | 45 |
| Dust Flats | 25 | 26 | 42 | 48 |
| Meadow | 36 | 30 | 56 | 51 |

Frostpeak on Low is the one view that got slower. It still runs at about 35 fps.

### Step 4 — The other tools (built 15 Dec 2026)

Pickaxes, sword, spears, bow, torch, Crystal Lantern and fishing rod, made by
`tools/nature/models3.py` into `nature3.glb`. Reach, damage and speed are unchanged.

- The rod bends with the pull of the line (`ROD_BEND` in `src/gfx/nature.js`).
- The spears are held a little higher, so you can see the point. The pickaxes and the sword are turned
  in the hand, as the axe is, so you see their side.
- **Faster start:** all the trees and plants now share one wind shader. Step 3 had added about 4
  seconds to a first start on this PC; half of that is back. (Chrome normally keeps the finished
  shaders, so later starts are quicker.)

### Step 5 — Buildings and campfire (built 15 Dec 2026)

All fifteen: real boards with grain and nails, thatch made of straw, a stone furnace with a fire in
it, a barrel, a fur blanket. Nothing new was downloaded.

- Models: `tools/nature/models4.py` into `nature4.glb`. One picture, `build.webp`, covers boards,
  thatch and cloth (`tools/nature/textures3.mjs`). Corners and cracks are darkened in the models.
- **Sizes, snapping points, collisions and costs are the same,** so bases in saved games line up.
- **The campfire shows its state:** only ash when it's empty, logs when it's loaded, flames and glowing
  embers when it's lit. Before, the logs were always there.
- **The shelter's open side now faces you** when you put it down. The old one had its roof sloping
  the other way. Shelters in saved games turn round too; their place is the same.
- Uncle Ray's campfire and workbench have the new look too. Their originals stay, hidden, for the
  island check (`dressEarly` in `src/gfx/nature.js`).

**Speed on this PC** (ms a frame, at a test base with 24 rooms and two of everything, 2 runs each)

| Level | Before | Now |
|---|---|---|
| Low | 22–27 | 32 |
| Medium | 36–42 | 40 |
| High | 39–51 | 46–51 |

### The hand (built 15 Dec 2026)

Caspar's dad said the hand looked weird, and it did: no nails or knuckles, and an arm that came straight
out of the bottom of the tool's handle. The new one has a proper grip, skin, nails and a sleeve, and a
relaxed, open hand when nothing is held.

- Made by `tools/nature/hand.py` into `hand.glb`, `hand.webp` and `handN.webp`. Nothing was downloaded.
- **The arm points to your elbow** (`aimSleeve` in `src/player/viewmodel.js`). A swing lifts the elbow.
- **Looks only:** a swing used to turn the tool by 1.35 and now turns it by 1.05, and reaches 0.1 m further
  forward. No wrist could follow the old one. When a swing hits, how hard and how far are unchanged.

### Step 6 — Landmarks and story props (built 15 Dec 2026)

**What changes:** only how things look. Every landmark, chest and prop keeps its place, size, reach,
collision and story, and the island check still reads the originals.

| Where | Things |
|---|---|
| Shipwreck Cove | The wreck, what washed ashore, the supply crate |
| Uncle Ray's camp | Tent, desk with his journal, the orange balloon and its mooring, the four arrow posts |
| Radio tower | The steel mast, the radio cabinet, the dish |
| Forest | Grizzle's den and its bones, the second cave, the grotto, the wolf den, the hollow stump |
| Stone Circle | The eight stones, the altar, the golden idols |
| Dust Flats | Outpost, mine, the bottle, the giant skeleton |
| Frostpeak | Log cabin, ice hut and hole, crystal cavern and its cave-in, the fallen mast |
| Everywhere | Ten treasure chests, three rowboats, your dropped backpack, the props in Scout's story |

**How:** each original stays in place but isn't drawn (`look()` in `src/story/props.js`), and its natural
model is drawn instead. A chest's lid or the cave-in still moves and hides as before. The models reuse the
buildings' picture and the boulders' rock, so there is nothing to download and no new shader.

**As built**
- Models: `tools/nature/models5.py` into `nature5.glb`. The carpentry both model files share is in `joinery.py`.
- The skeleton's backbone now runs along the top, with the ribs hanging from it. You could never bump into
  the old one on the ground, so walking through it is the same.
- **Speed:** no difference that stands out from the noise, at six landmarks on Low and Medium.
- **Start-up:** about 1.5 s longer. **The file** is now 21.5 MB, mostly models.

### Step 7 — Animals and Uncle Ray (built 16 Dec 2026)

**What changes:** only how they look. Sizes, speeds, health, bites, loot and behaviour are the same. The sting, bite
and boss moves land at the same moment as before.

**Coats** (`tools/animals/coat.mjs`, `src/models/coats.js`)
- Each animal is joined into one smooth skin and painted the way the real one is marked: a pale belly, dark legs, a
  fox's white tail tip.
- Furry animals near you grow real fur: 8 see-through layers, every second one on Low. It's drawn within 9 m on Low,
  16 m on Medium, 26 m on High and 34 m on Ultra. Further off, the painted coat does the job.
- Frogs, crabs, sharks, fish, snakes and scorpions have skin or scales.

**New bodies** (`tools/animals/bodies.mjs`), because the old ones were boxes or cartoons: rabbit and hare, mountain
goat, wild boar (it was a pink pig recoloured), crab, scorpion and Dune King. Each has its own skeleton and movements.

**Uncle Ray** has a new body too: grey beard, checked shirt, boots and a bush hat. He still stands and claps as before.

**As built**
- Nothing was downloaded.
- **Speed on this PC:** six furry animals close by add about 3 to 5 ms a frame. Single readings vary by about as much.
- **Start-up:** about 1 s longer. **The file** is now 26.6 MB.

## How the models get made

- **Blender** (free) for trees, tools and buildings. It runs from `downloads/blender` (nothing is installed). Claude can
  write scripts that build the models and export `.glb` files, the format the animals already use.
- **Textures** from [ambientCG](https://docs.ambientcg.com/license) and
  [Poly Haven](https://polyhaven.com/). Both are CC0: free to use, with no credit required.
- **Ready-made models** where they fit. Poly Haven lists a pine, a fir, a boulder and shrubs.
  Scanned trees are often far too detailed for a browser game, so each one needs checking and
  probably simplifying.
- **Before any download,** you get the file, the source and the size to approve.
- **File size** will grow, mostly from textures. The game is 4.6 MB now. The trial will show by how
  much.

## Keeping Caspar's game safe

- **Positions don't change.** Every tree and rock keeps its place, size, number and collision
  radius. Saves record changes by those numbers.
- **`NODE_MESH` keeps its layout.** Gathering, rare finds and the smoke test hide things through
  it. The trees that are drawn are filled from it (`src/gfx/cull.js`).
- **Falling trees** use the same model with a plain material (`src/world/gathering.js`). They need
  the new material too.
- **No random draws while loading.** Textures load behind the loading bar, like the animals.
- **Finds stay easy to spot.** Berries, sticks, stones and flint must still stand out in the new
  grass.

## Two checks would need to change

Both compare the game with the original's look, which this plan changes on purpose.

1. **The island fingerprint** (`npm test`) has a part called `models`, covering every model's shape
   and colour. That part would get a new reference at each step. The parts for terrain, trees and
   rocks, tints, lakes, sites and start point stay locked to the original.
2. **The reference screenshots** (`npm run parity`) would get a new reference at each step, after
   you've approved the new look. The originals are kept.

The survival, time and save tests don't change.

## Not in this plan

- **A game engine.** It would mean a rewrite, and the graphics chip would still be the limit.
- **A newer three.js.** The current version can do everything here.
