# The new animals

Thirteen animals for the later steps of the plan, made ahead of time (22 December 2026). **None of them is in the game yet.**
They are ready to be used: each has a body, a skeleton, its colours and its movements.

## Using one

```js
import { loadWildlife, wildlife } from '../models/wildlife.js';
await loadWildlife(['Croc', 'MudCrab']);      // once, behind the loading bar (src/ui/loading.js)
const croc = wildlife('Croc');                // null if it did not load
croc.g.position.set(x, heightAt(x, z), z); scene.add(croc.g);
croc.still('Gape');                           // what it does when it stands still. Normally 'Idle'
croc.step(dt, speed);                         // every frame. It walks or runs at the speed you move it, and the feet keep up
croc.play('Lunge', { once: true, then: () => { } });   // one movement, then back to standing or walking
```

- They look along +z, like the people. Sizes are real metres; use `g.scale` for a smaller or bigger one.
- For what walks, `g.position` is the ground under its feet. **For what swims, it is the middle of the body.**
- The game moves them. The movements only move the body, apart from Lunge, Leap, Breach and Dive (see below).
- `croc.bone('Head')` gives a bone, to hang something on (a tag, a sandwich).

## What there is

| Name | Size | Step | Movements |
|---|---|---|---|
| `Croc` | 4.7 m | 9 | Idle (on its belly), Gape (mouth open, in the sun), Asleep, Hiss, Rise, Walk (body held high), Crawl (on its belly), Haul (out of the water), TurnL, TurnR (on the spot), Slide (down the bank), Float, Swim, Lunge |
| `MudCrab` | 18 cm across the shell | 9 | Idle, Alert, Eating, Walk and Gallop (both **sideways**; WalkR and GallopR go the other way), TurnL, TurnR, Threat (claws up), Bury, Buried, Attack, Swim |
| `Turtle` | shell 1 m | 10, 12 | Idle, Swim (one slow stroke in five parts), Glide, TurnL, TurnR, Breathe (head out), Eating, Sleep, Dive, Crawl (in heaves, on sand), Rest (on sand) |
| `Stingray` | 95 cm across | 10 | Idle (on the bottom), Bury (flicks sand over itself), Buried, Swim, Flee, Glide, Threat (tail up: its warning). A wave runs along the edge |
| `BoxJelly` | bell 24 cm, strings to 1.75 m | 10 | Idle, Swim (the edge squeezes before the top), Rest (on the bottom, at night) |
| `Dolphin` | 2.6 m | any | Idle, Swim, Glide, Breathe, LookL, LookR (rolls over to see you), Leap (the movement itself lifts it: its middle must be at the surface) |
| `Marlin` | 3.2 m | any | Idle, Swim, Run, Leap, TailWalk |
| `Whale` | 13.8 m | any | Idle, Swim, Glide, Blow (a long back, and the puff), Breach, Wave (rolls over and waves a fin), Dive (the tail comes last) |
| `Cassowary` | 1.7 m tall | any | Idle, Eating (fruit, swallowed whole), Drink, Walk, Trot, Gallop, TurnL, TurnR, Sit (eggs, sleep), Tall, Threat (the rumble), Kick |
| `Chick` | 40 cm tall | any | The cassowary's: Idle, Eating, Drink, Walk, Gallop, TurnL, TurnR, Sit. Striped. Made bigger as it grows |
| `Wallaby` | 90 cm | any | Idle, Alert, Tap, Thump, Eating, Lick (its arms, when hot), Lie, Walk (on its hands), Hop, Bound, TurnL, TurnR |
| `Goanna` | 1.5 m | any | Idle (flicks its tongue), Bask, Walk, Gallop, TurnL, TurnR, Eating (nose down a hole), Dig, Threat, Tall (on its back legs), Climb, Cling (on a trunk) |
| `Pelican` | 1 m tall | any | Idle, Hunched, Pant (hot), Sleep (bill along its back), Preen, Shake, Clap, Gulp, Walk, TurnL, TurnR, Takeoff, Fly, Glide, Brake, Land, Swim, Dip (fishing), Patter (running off the water), Ski (onto the water) |
| `SeaEagle`, `YoungEagle` (brown) | 60 cm perched, 2.1 m wings | any | Idle, Ruffle, Eating, Feed, Call, Takeoff, Fly, Carry (a fish), Glide, Snatch, Brake, Land |
| `Gull`, `YoungGull` (brown) | 34 cm | alive 7 | Idle, OneLeg, Walk, Gallop (a run), TurnL, TurnR, Paddle (a foot trembles in wet sand), Eating, Shout, Threat, Preen, Takeoff, Fly, Glide, Brake, Land |
| `Hermit`, `HermitTall` (long shell) | 19 cm, shell and all | alive 7 | Idle, Feel, Walk, TurnL, TurnR, In (pop!), Hid, Peep, Swap (moves 12 cm to its left, into the next shell), Empty (only the shell) |
| `Goby` | 16 cm | alive 7 | Idle, Look, Dart, TurnL, TurnR, Hop. The game moves it |
| `Hen` | 38 cm | 12 | Idle, Look, Hot, Shake, Eating, Scratch, Walk, Gallop, TurnL, TurnR, Dust (a bath), Roost, Broody, Threat (puffed up and furious) |

- **These move the animal themselves,** so keep `g` still while they play: `Lunge` (0.75 m forward and back), `Leap` (from 1.2 m
  under to 1.9 m over), `Breach` and `Dive` (down to about 8 to 9 m under). Move `g` forward as well if it should travel.
- **Wings:** the birds that fly have folded and spread wings, and each movement shows one pair. Going from one movement to
  another opens or closes them.
- The pelican, turtle and crab in `src/models/story-things.js` are the simpler ones in use now. Swapping them is a choice for
  later: that pelican is smaller (about 75 cm), and the sandwich and the tangled line hang on it and the turtle.

## Making them again

| Command (in `game/`) | What it does |
|---|---|
| `node tools/wildlife/make.mjs [names]` | Makes the files in `assets/wildlife/`. About a minute for all; name one to make only that |
| `node tools/wildlife/look.mjs <folder> [names] [--close=Head]` | Pictures of each from four sides, and three moments of every movement. Prints sizes, whether anything goes into the ground, and the speed the feet move |
| `node tools/wildlife/ingame.mjs <folder>` | Puts them into the real game and photographs them there |
| `Scout` (in `assets/animals`) | 62 cm tall | home | Idle, Walk, Trot, Gallop, TurnL, TurnR, Wag, SitDown, SitUp, Sit, Lean, LieDown, LieUp, Lie, Sleep, Sniff, Stretch, Bow, Shake, Scratch, Bark, Growl, Dig, Pick, Tilt |

- `land.mjs`, `birds.mjs` and `sea.mjs` hold the shapes, colours and movements. `kit.mjs` is what they are built with; it uses
  `tools/people/solid.mjs`, the same as the people of the town.
- No downloads, no pictures and nobody else's work, so there is nothing to credit. The colours are on the corners.
- No new kind of shader: they use `litMat`, as the people do. The jellyfish has a see-through copy of it.
- If you change the speed or the steps of a walk, run `look.mjs` and put the new speed into `KINDS` in `src/models/wildlife.js`.

## What to know

- **Size:** all fourteen are about 1.2 MB, about 1.6 MB inside the page. The files go into the page as soon as anything imports
  `wildlife.js`, whether or not they are loaded.
- **Faces:** 4,000 to 18,000 each (croc 18,000, jellyfish 4,000). Draw only the ones near the player, and measure the
  frame time with `tools/perf.mjs` when they go in. That has not been done.
- **Guesses:** the sizes, colours and ways of moving come from general knowledge, not from a source. The speeds of the crab, the
  wallaby and everything that swims or flies are chosen by eye. The others are measured from the feet.
- **The marlin** is a black marlin, which has the lowest back fin of all the marlins, so only its front lobe is tall.
- **Not made:** other fish (`src/models/fish.js`), and the animals the plan takes from game 1 (boar, snake, spider, frog,
  bat, shark).
