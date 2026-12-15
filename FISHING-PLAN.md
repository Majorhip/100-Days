# Stranded: 100 Days — Fishing Plan

**Status:** approved and built 15 December 2026 (steps 1 to 4). Bait (step 5) is left for later. Next: Caspar tries it, and the fight gets tuned.
The "now" parts below describe the game before.

**Goal:** fishing becomes a small game of its own: choose a spot, cast, hook the fish, then fight it
to the bank. It should take some skill, be fun to come back to, and never feel like a chore.

**Small spoiler:** this file lists the rare fish. Caspar might like to find those himself.

## Fishing now

The code is 60 lines (`src/player/fishing.js`).

1. Aim at water and click. The float lands at once.
2. Wait 2.2–6 seconds.
3. Click within 1.3 seconds of the bite.
4. 85% of the time you get 1 raw fish (2 at the ice hole). It's luck, not skill.

There's one kind of fish, the spot doesn't matter, and the fish you can see in the lakes are only
scenery.

**It's also very generous.** Each try takes about 5 seconds, and a normal day needs 1.8 cooked fish.
So 10–15 seconds of fishing feeds you for a day.

## The new fishing game

### 1. Cast
- **Hold** the mouse button: a power bar fills. **Let go** to throw. A longer hold throws further,
  from 4 to 18 m.
- The float flies through the air on a line and lands with a splash.
- **Where it lands matters.** Near the fish you can see swimming, bites come sooner. If it lands
  right on top of them, they scatter for a few seconds.

### 2. Wait and hook
- First come one to three **nibbles**: the float twitches. Click now and you scare the fish.
- Then the **bite**: the float is pulled right under, with a sound. Click to set the hook. You have
  1.3 seconds, the same as now.

### 3. The fight
- **Hold** to reel in. **Let go** to give line.
- A **tension bar** shows how tight the line is:
  - **green:** the fish comes closer
  - **red for too long:** the line snaps
  - **slack for too long:** the fish spits out the hook
- The fish has its own ideas. It **runs** (tension jumps, so let go), **rests** (reel hard), and the
  big ones **leap**.
- The rod bends, the line moves with the fish, and the reel clicks faster as you wind.
- A small fish takes about 4 seconds, a big one 10–15, the rarest about 25.

### 4. The catch
- The fish comes out of the water, and a card shows its name, its length and whether it's **your
  biggest yet**.
- You get raw fish for your pack, more from a bigger one.

## The fish

| Fish | Where | When | Size | Raw fish | Fight |
|---|---|---|---|---|---|
| Minnow | any lake | any time | 8–14 cm | 1 | gentle |
| Perch | Mirror Lake, pond | day | 18–35 cm | 1 | easy |
| Trout | Mirror Lake | dawn and dusk | 30–60 cm | 2 | quick runs |
| Catfish | pond | night, or rain | 50–100 cm | 3 | slow and heavy |
| Golden carp | oasis | day | 35–70 cm | 2 | steady |
| Mackerel | sea | any time | 25–45 cm | 1 | fast |
| Sea bass | sea | dusk and night | 40–80 cm | 2 | strong |
| Arctic char | ice hole | any time | 35–70 cm | 2 | strong |
| Old boot | anywhere | rarely | — | 0 | none. Gives 1 rope |
| **Old Whiskers** | Mirror Lake | dusk, rare | 140 cm | 5 | the big one |
| **The Ice Ghost** | ice hole | night, rare | 120 cm | 5 | the big one |

Old Whiskers fits what Uncle Ray already says about fishing at Mirror Lake with his dad. He can get
one new line if you show him the catch.

## A reason to come back

- **A Fish page in the journal,** like the Animals page. Each fish is "???" until you catch it, then
  shows your biggest and how many you've caught.
- **Two new badges:** one for catching every kind, one for landing a legend. The "Angler" badge
  stays at 5 fish.
- **Bait (optional):** with berries or raw meat in your pack, you can put one on the hook for faster
  bites or bigger fish.

## Numbers that change

| What | Now | Planned | Why |
|---|---|---|---|
| Time for one catch | about 5 s | 12–20 s for most fish | There's now a game in between |
| Chance to land it | 85%, luck | decided by how you play | Skill, not a dice roll |
| Raw fish per catch | 1 (ice hole 2) | 1–3, legends 5 | Better fish are worth the effort |
| Food per minute of fishing | about 10 raw fish | about 5 | Still the best food on the island, but no longer almost free |
| XP per catch | 6 | 6 for small, up to 12; legends 40 | Matches the effort |

**What doesn't change:** how much a raw or cooked fish feeds you, the rod's recipe, and hunger.

**Difficulty levels:** on Easy the green part of the bar is wider and the line is harder to snap. On
Hard it's the other way round.

## How it would be built

| Step | What | Where |
|---|---|---|
| 1 | The rules of the fight and which fish bites: plain numbers in and out, with their own tests | `src/game/fishing.js`, `src/data/fish.js`, `tests/fishing.test.js` |
| 2 | Cast, float, line, rod bend, tension bar and catch card | `src/player/fishing.js`, the HUD |
| 3 | The fish you see matter: bites near a school, scattering, the hooked fish visible in the water | `src/creatures/sea.js` |
| 4 | Journal page, badges, records, Ray's line | `src/ui/`, `src/story/` |
| 5 | Bait, if Caspar wants it | same places |

Caspar should try it after step 2, when the casting and the fight work. How it feels matters more
than anything else here, and the numbers will need tuning.

- **Touch:** the same hold and let go on the action button. It's one button throughout.
- **Saves:** caught fish and records go in one new field, saved only once you've caught something.
  Old saves load as they are, and the save key stays the same.
- **Danger stays on:** animals can still turn up, and moving away or taking damage ends the fight.
- **Checks:** new rules tests, a full catch in the smoke test, and the touch check.
- **Downloads:** none. The fish model is already in the game, recoloured and resized for each kind.
- **The rod** gets its realistic look in step 4 of `REALISM-PLAN.md`. It makes sense to do it at the
  same time, because you'll be looking at it a lot.

## As built

- **The fight's numbers** are in `src/data/fish.js`: the green part of the bar, how long the line lasts,
  and how hard each fish pulls. Change those to tune it.

| | Easy | Normal | Hard |
|---|---|---|---|
| Green part of the bar | 64% | 55% | 44% |
| Too tight, until the line snaps | 1.8 s | 1.3 s | 1.0 s |
| Too slack, until the hook comes out | 2.8 s | 2.1 s | 1.7 s |

- **Simulated players** (`tests/fishing.test.js`): someone who takes half a second to react lands every
  ordinary fish, in about 3 to 16 seconds. A legend takes about 25 seconds and quicker hands.
- **Food per minute** comes out at about 4 to 6 raw fish, against about 10 before.
- **A legend** is about 1 bite in 15, only in its own water at its own time.
- **"Fish caught"** in the stats, and the Angler badge, now count fish. They used to count raw fish, so
  one good catch could count twice.
- **Each kind has its own model** (`src/models/fish.js`): its shape, fins, scales and markings are made from
  a few numbers. The one on your line is as long as the size on its card says.
- **You hold your catch up** until you click (or 20 seconds), with its card beside it. It's already in
  your pack by then, so nothing is lost if something attacks.

## Decisions (answered 15 December 2026: go ahead)

1. **Is the idea right?** Cast, hook, then the tension fight.
2. **Is half the food per minute all right?** Otherwise, bigger fish can give more and keep it as
   generous as it is now.
3. **Bait:** later, if Caspar wants it.
