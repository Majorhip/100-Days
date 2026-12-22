// Where the sea stands now. Anything that asks "is this under water?" asks here, never compares with 0.
import { G, R } from '../state.js';
import { tideAt } from '../game/tide.js';
import { heightAt, pondAt } from './terrain.js';

const SEA_FLOOR = -22;   // the flat floor under the deep sea, where the ground isn't drawn
/** the height of the water, without the ripples */
const seaLevel = () => Math.max(tideAt(G.day, G.hour), R.flood || -9);   // (R.flood: the river is over the road, src/world/cyclone.js)
/** the height of the water here: the sea, or the creek where it stands above the sea */
const waterLevel = (x, z) => Math.max(seaLevel(), pondAt(x, z));
/** how deep the water is here (below zero: dry, and how high above it) */
const depthAt = (x, z) => waterLevel(x, z) - heightAt(x, z);
/** the same for boats, which only go where the sea does */
const seaDepth = (x, z) => seaLevel() - heightAt(x, z);

export { SEA_FLOOR, seaLevel, waterLevel, depthAt, seaDepth };
