// The season turns slowly through the 100 days, from dry and mild to hot and wet (PLAN.md, section 2).
// Nothing is ever closed: "best" only means more bites. Pure rules: a day in, numbers out.
import { FISH } from '../data/fish.js';

/* the middle of each stage; between them everything changes a little every day
   day, night: degrees at noon and at midnight     cloud, rain, storm: the chances when the weather changes
   dry: how yellow the grass is, 0 to 1            barra: how often they bite, how big the usual one is, the biggest
   cool: how often the fish of the mild months bite     water: how warm the river is, in degrees. The fish that like it
   warm go by that, hour by hour (keenAt, in src/game/fishing.js), so barra are half asleep until it heats up */
const STAGES = [
  { from: 1, at: 12, n: 'Dry and mild', day: 26, night: 17, cloud: 0.35, rain: 0.1, storm: 0, dry: 1, barra: [0.55, 0.9, 78], cool: 1.2, water: 22.5 },
  { from: 31, at: 45, n: 'Getting hot', day: 32, night: 24, cloud: 0.5, rain: 0.15, storm: 0.35, dry: 0.65, barra: [1, 1, 92], cool: 1, water: 27.5 },
  { from: 61, at: 75, n: 'Hot and wet', day: 31, night: 25, cloud: 0.65, rain: 0.45, storm: 0.3, dry: 0, barra: [1.5, 1.12, 112], cool: 0.8, water: 29.5 },
  { from: 91, at: 96, n: 'The big wet', day: 30, night: 25, cloud: 0.65, rain: 0.5, storm: 0.3, dry: 0, barra: [2, 1.3, 125], cool: 0.75, water: 29.5 }
];
const stageOf = day => { let i = 0; while (i < 3 && day >= STAGES[i + 1].from) i++; return i; };
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
/** everything about today */
function seasonAt(day) {
  let i = 0; while (i < 2 && day >= STAGES[i + 1].at) i++;
  const a = STAGES[i], b = STAGES[i + 1], t = Math.max(0, Math.min(1, (day - a.at) / (b.at - a.at))), out = { stage: stageOf(day), n: STAGES[stageOf(day)].n };
  for (const k of ['day', 'night', 'cloud', 'rain', 'storm', 'dry', 'barra', 'cool', 'water']) out[k] = mix(a[k], b[k], t);
  return out;
}
const AFTER_RAIN = 1.35, RAIN_DAYS = 2;
/** what it does to the fish, for pickFish() and fishLength(): { id: { bite, size, top, water } }.
 *  sinceStorm: days since the last storm. For two days after one, barra bite better, at any time of year, and fish that
 *  hunt in clear water (muddy, in src/data/fish.js) can't see */
function fishSeason(day, sinceStorm = 99) {
  const s = seasonAt(day), out = {}, [bite, size, top] = s.barra, wet = sinceStorm <= RAIN_DAYS;
  for (const id in FISH) if (FISH[id].cm) out[id] = { bite: (FISH[id].cool ? s.cool : 1) * (wet && FISH[id].muddy || 1), size: 1, water: s.water };
  out.barra = { bite: bite * (wet ? AFTER_RAIN : 1), size, top, water: s.water }; return out;
}
/** what people say on the first morning of a stage (the day it changes), or null */
const NEWS = { 31: '☀️ It\'s warmer this morning. The dry is ending, and the river is waking up.', 61: '🌦️ Sticky, and clouds over the hills already. The wet is coming, and barra love it.', 91: '🌧️ The air feels like a warm towel. The biggest barra of all are moving.' };
const seasonNews = day => NEWS[day] || null;

export { STAGES, stageOf, seasonAt, fishSeason, seasonNews };
