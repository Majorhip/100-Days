// Game state. G is everything saved; R is runtime only (renderer, meshes, timers, UI state).

import './gfx/core.js';   // load order: runs after this
import { SAVE_VERSION, MAP_VERSION } from './core/constants.js';
import { newStory } from './game/story.js';


/* ---- game state (everything in G is saved) ---- */
function newGameState() {
  return {
    v: SAVE_VERSION, map: MAP_VERSION,
    day: 1, hour: 7.0,
    weather: 'clear', weatherHrs: 9,
    p: { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, hp: 100, maxHp: 100, food: 80, water: 80, rest: 100, stam: 100, xp: 0, level: 1, held: 'hands', armor: null, perk: null },
    inv: { rod: 1 },                         // an old rod
    tackle: { lure: 'bait', line: 'medium', rig: 'float' }, // what is tied on: src/data/lures.js
    esky: [],                                // the fish you have kept: { id, cm, age in hours }
    stats: { wood: 0, crafted: 0, built: 0, fish: 0, blackouts: 0, dist: 0, cooked: 0 },
    flags: {},
    structures: [], nodeState: {},           // nodeState: index -> day it respawns
    eskySize: 'small', ice: 12,              // hours of ice left in it
    box: { lures: { bait: 12, plastic: 2 }, lines: { medium: 1 }, rigs: { float: 1 }, mine: {} },   // the tackle you own: how many of each; mine: how many of the lures you made yourself
    skill: { cast: 0, line: 0, lure: 0 },    // how many casts, fish landed and lures made (src/game/camp.js)
    camp: { wash: {}, berley: null },        // what you picked up along the tide line, and the berley in the water: { x, z, left }
    money: 20, glut: {}, order: null,        // dollars; how many of each fish Jo still has; what somebody wants
    own: {}, ticket: 0,                      // boats: { kayak: 1, tinny: 1, hp, fuel }; the skipper's ticket
    ranger: { last: 0, fines: 0, trust: 0 }, // Ray's checks: the day of the last, how many fines, what he thinks of you
    boat: null,                              // the boat in the water: { kind, x, z, yaw, hp, fuel, in }; in: you are aboard
    pots: [], live: 0, netted: null,         // crab pots in the water: { x, z, day, hour }; hours your live mullet have left; where the net went in last
    reef: { met: {} },   // who you have met under the water (src/world/reef.js)
    wild: { met: {}, pool: {}, tins: {} },   // who you met in the rockpools, when you last looked in each, and the old tins you found (src/world/wild.js)
    story: newStory(),                       // your name, and how far the stories have got (src/game/story.js)
    spawn: null, pack: null,                 // dropped backpack after a blackout
    alive: { v: 1, met: {}, photos: {}, helped: {}, who: {}, sky: [] },   // what each animal is busy with these days, and the weather of the last seven (src/world/alive.js)
    fog: null, sid: 1
  };
}
let G = newGameState();
/* runtime-only state (never saved) */
const R = {
  started: false, paused: true, panel: null, t: 0, acc: 0, fps: 60, keys: {}, mouseDown: false,
  build: null, sleeping: false, cinematic: false, quality: 3, sens: 1, vol: 0.7, music: true,
  shake: 0, swing: 0, swingHit: false, target: null, fx: [],
  nearFire: null, sheltered: false, temp: 20,
  fish: null, tips: {}, lastSave: 0, locked: false, dragLook: false,
  report: {}, stepAcc: 0, bob: 0, ground: 0, eye: 1.62, invuln: 0, nums: [], lightPool: [], biome: 'beach', stepKind: 'grass'
};

function setG(v) { G = v; }

export { newGameState, G, R, setG };
