// Connects the pure survival rules (src/game/survival.js) to the running game.
//   ambientTemp()            sets R.temp and R.thirst (how much thirstier the sun makes you)
//   survivalStep(gh, ctx)    advances the meters; blacks the player out, or sends them to sleep, if it has to
//   updateSeason()           works out the season again: a new day, a storm, a loaded save
import { G, R } from '../state.js';
import { seaLevel } from '../world/sea.js';
import { nightAmount } from '../world/sky.js';
import { GU } from '../gfx/core.js';
import { blackout } from './health.js';
import { ambientTempRule, survivalStepRule } from '../game/survival.js';
import { seasonAt, fishSeason } from '../game/season.js';
import { compBites } from '../game/story.js';
import { diffOf } from '../data/difficulty.js';
import { PERKS } from '../game/camp.js';

/** the conditions where the player stands, as the temperature rule needs them */
function climateHere() {
  const p = G.p;
  return { season: R.climate || updateSeason(), night: nightAmount(), hour: G.hour, weather: G.weather, sheltered: !!R.sheltered || R.fitted('shade'), fireDist: R.nearFire ? R.nearFireDist : null, onWater: !!R.aboard, inWater: !R.aboard && p.y - seaLevel() < -0.5 };
}
function ambientTemp() { const { T, thirst } = ambientTempRule(climateHere()); R.thirst = thirst * (G.p.perk && PERKS[G.p.perk.id].thirst || 1); R.temp = T; return T; }
/** hunger and thirst run at the game's difficulty */
function survivalStep(gh, ctx) {
  const why = survivalStepRule(gh, { ...ctx, thirst: R.thirst, rate: diffOf(G).hunger });
  if (why === 'sleep') { if (R.swim) blackout('tired'); else if (R.fallAsleep) R.fallAsleep(); }   // src/build/sleep.js
  else if (why) blackout(why);
}
/** R.climate: today's season; R.season: what it does to the fish; and how green the grass is */
function updateSeason() {
  R.season = compBites(fishSeason(G.day, G.storm ? G.day + G.hour / 24 - G.storm : 99), G.day); R.climate = seasonAt(G.day); GU.uDry.value = R.climate.dry; return R.climate;
}

export { climateHere, ambientTemp, survivalStep, updateSeason };
