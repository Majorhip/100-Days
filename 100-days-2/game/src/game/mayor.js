// Where the Mayor is, and what he does there. Pure rules: plain values in, results out (no three.js, page or R). The bird himself is in
// src/world/mayor.js. A story or a comp always comes first: that is decided there.
import { chance } from './money.js';

/* the places: post (the end of the jetty), jetty (walking up and down it), coop, bait (in front of the shops), roof (under the
   co-op's roof), pile (by the boats), water (beside the jetty), bar (the sandbar), sky (circling) */
/** which place, at this hour. spell: src/data/alive.js; weather: clear, cloud, rain, storm; hot: 30 degrees or more today */
function mayorPlace(day, hour, spell, weather = 'clear', hot = false) {
  const wet = weather === 'rain', night = hour < 5.2 || hour >= 18.2; if (weather === 'storm') return 'roof';
  if (spell === 'holiday') return !wet && hot && hour >= 11.5 && hour < 13.5 ? 'sky' : 'bar';
  if (night || wet || spell === 'sulk') return 'post';
  if (spell === 'boat') return hour < 6.5 ? 'water' : hour < 17.2 ? 'pile' : 'post';
  const late = chance(day, 'mayorlate') * 0.7; return hour < 6.6 + late * 0.5 ? 'water' : hour < 9.2 + late ? 'jetty' : hour < 10.2 + late ? 'coop' : hour < 11 + late ? 'bait' : hour < 13.4 ? (hot || chance(day, 'mayorsoar') < 0.5 ? 'sky' : 'post') : hour < 16.4 ? 'pile' : 'post';
}
/** how he stands there: Idle, Sleep, Hunched, Pant, Swim (names of movements) */
function mayorPose(hour, place, weather, hot) {
  if (place === 'water') return 'Swim'; if (weather === 'rain' || weather === 'storm') return 'Hunched'; if (hour < 5.2 || hour >= 18.8) return 'Sleep';
  return hour >= 11 && hour < 15 && (place === 'post' || place === 'bar' || place === 'pile') ? hot ? 'Pant' : place === 'pile' ? 'Idle' : 'Sleep' : 'Idle';
}
const BITS = ['Preen', 'Shake', 'Clap'];
/** the n-th small thing he does today, never the same twice running */
function bitAt(day, who, n) { let was = -1, k = 0; for (let i = 0; i <= n; i++) { k = Math.floor(chance(day * 100 + i, who) * BITS.length); if (k === was) k = (k + 1) % BITS.length; was = k; } return BITS[k]; }
/** how many other pelicans are on the sandbar: a few, a crowd for ten days when the wet begins, then hardly any */
function flockAt(day) { const k = chance(Math.floor(day / 3), 'flock'); return day >= 62 && day < 72 ? 5 + Math.round(k) : day >= 72 ? 1 + Math.round(k) : 2 + Math.floor(k * 3); }

export { mayorPlace, mayorPose, bitAt, BITS, flockAt };
