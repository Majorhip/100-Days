# 100 Days 2 (working title)

The follow-up to "Stranded: 100 Days", as its own separate game. The plan is `../PLAN.md`. **`../STORIES.md` is
full of spoilers: not for Caspar.**

**Where it stands:** all fourteen steps of the plan are built, from the first morning to day 100 and after. There is a coast with a rainforest creek, a
river with crocs, mangroves, beaches, islands, a reef to dive on and an outer reef with marlin; four boats and one you rebuild; tides; about thirty kinds of fish that each
fight their own way; a season that turns from dry to wet; a town, five stories, five comps and a cyclone. Every story can be ignored. **No person has played it from start
to finish yet.** How it was built: `../BUILD-NOTES.md`.

| Command (run in this folder) | What it does |
|---|---|
| `npm run dev` | Play it while working on it |
| `npm run check` | Build, the code rules and the rules tests: a few seconds |
| `npm test` | All of that, and every browser test in a throwaway Chrome: about 25 minutes |
| `npm run ship` | Build, copy to `../release/100-Days-2.html` (the file to play), and check that copy starts, saves and loads |

The finished game is one file: `../release/100-Days-2.html`. It is not in Git: `npm run ship` makes it. The packages come from game 1's `node_modules`, two folders up.

- **Own save.** The key is `days100two_v1`. It must never start with `stranded100_`, because Chrome may keep both
  games' saves in one place. The tests play this game beside a set of game 1 saves and check they never change.
- **Start-up order.** Each module's first import is the one that must run before it. Don't reorder those lines.
- **Trees and plants:** this game's own are made by `sh tools/nature/build.sh` (about a minute, needs game 1's Blender in
  `downloads/`). Where each kind grows is `placeNodes()` in `src/world/nodes.js`.
- **Stories:** `src/data/stories.js` (which and when), `src/data/story-words.js` (every line), `src/world/story.js` (what happens).
  "Step 7" in the build notes says how to add a chapter.
- **Rules stay pure.** `src/game/` and `src/data/` never touch three.js, the page or `R`.
- **Brought over from game 1 (commit 1f47e93):** the engine, the natural look, sky and weather, swimming, building,
  fire and cooking, the fishing game, saves and backups, the map, touch controls. **Left out:** its island, story,
  animals, weapons and iron. Each animal the plan reuses is copied back when its step comes.
- **Costs that differ from game 1**, because there are no hides here: Coconut Canteen 2 coconuts + 1 rope (was 2 hide +
  1 rope), bed 4 wood + 3 fibre + 2 rope (was 2 hide instead of the rope), rain collector 4 wood + 1 rope (was 1 hide),
  flag 2 sticks + 2 fibre (was 1 hide).
