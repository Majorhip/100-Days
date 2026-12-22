// Time, save and world constants. Every rate in the game is per game hour.

import './noise.js';   // load order: runs after this


/* ---- time constants: every rate in the game is per GAME HOUR ---- */
const DAY_LENGTH_SECONDS = 1200;                   // 20 real minutes = 24 game hours (game 1: 8 minutes)
const HOUR_SECONDS = DAY_LENGTH_SECONDS / 24;      // 50 s
const TICK = 1 / 30;                               // fixed simulation tick
// This game's own save. Chrome may keep both games' saves in one place, so the key must NEVER start with
// 'stranded100_' (game 1's). The version is text, never a plain number: game 1 only accepts the number 3,
// so neither game can load the other's save file.
const SAVE_KEY = 'days100two_v1';
const SAVE_VERSION = 'days2-2';   // 1: the empty beach; 2: the big map
const MAP_VERSION = 5;   // goes up when the trees and rocks are placed differently: 2: the creek, the headland and the rainforest; 3: the trees of Cairns; 4: the crocs' banks; 5: the tin on the big island

/* ---- world constants ---- */
const WORLD = 2400, HALF = 1200, GRID = 800, CELL = WORLD / GRID;
const BUILD_CELL = 3;

export { DAY_LENGTH_SECONDS, HOUR_SECONDS, TICK, SAVE_KEY, SAVE_VERSION, MAP_VERSION, WORLD, HALF, GRID, CELL, BUILD_CELL };
