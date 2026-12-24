// Time and weather rules: advancing the clock, the weather chain, a new day.
// Pure rules:
// they change only G, and tell the caller what happened through the `on` handlers.
// src/world/days.js connects them to the game (new-day jobs, banners, toasts, sound, saving).
// Standing rule: no three.js, no page, no R (tests/golden/compare-build.mjs).

import '../save.js';   // load order: runs after this
import { rnd } from '../core/math.js';
import { G } from '../state.js';
import { seasonAt } from './season.js';

/* ---------- time and weather (game hours) ---------- */
/**
 * Advance the clock by gh game hours.
 * on: { newDay(quiet), weather(now, was, quiet) }, called at the moment each happens.
 */
function advanceClock(gh, quiet, on) {
  G.hour += gh;
  if (G.hour >= 24) { G.hour -= 24; G.day++; on.newDay(quiet); }
  G.weatherHrs -= gh;
  while (G.weatherHrs <= 0) rollWeather(quiet, on);
}
/** what comes after this weather, w, at this time: [weather, hours].
 *  How likely clouds, rain and storms are goes with the season. Storms build up in the heat of the afternoon */
function weatherAfter(w, day, hour) {
  const r = Math.random(), s = seasonAt(day), early = day < 3, storm = early ? 0 : s.storm * (hour >= 12 && hour < 21 ? 1 : 0.3), rain = early ? 0 : s.rain;
  let n, h;
  if (w === 'clear') { if (r < s.cloud) { n = 'cloudy'; h = rnd(3, 6); } else { n = 'clear'; h = rnd(5, 10); } }
  else if (w === 'cloudy') {
    if (r < rain) { n = 'rain'; h = rnd(2.5, 5); }
    else if (r < rain + storm) { n = 'storm'; h = rnd(2, 3.5); }
    else { n = 'clear'; h = rnd(6, 12); }
  } else { n = 'cloudy'; h = rnd(2, 4); }
  return [n, h];
}
/** the next weather begins; tells on.weather when it changes. If the forecast has looked ahead (G.sky), it is what the forecast said */
function rollWeather(quiet, on) {
  const [n, h] = G.sky && G.sky.length ? G.sky.shift() : weatherAfter(G.weather, G.day, G.hour), was = G.weather; G.weather = n; G.weatherHrs = h + Math.min(0, G.weatherHrs);   // (what the last weather ran over comes off the next, so the forecast keeps time)
  if (n === 'storm') G.storm = G.day + G.hour / 24;   // barra remember a storm for two days
  if (!quiet && n !== was) on.weather(n, was);
}
/** the weather for the next `hours` hours: [[weather, from, to], ...], in hours from now. What hasn't been decided yet is decided now, by the same
 *  chances as ever, and kept in G.sky ([[weather, hours], ...]), so the forecast comes true */
function weatherAhead(hours) {
  const out = [[G.weather, 0, G.weatherHrs]]; G.sky = G.sky || []; let t = G.weatherHrs, w = G.weather;
  for (let i = 0; t < hours; i++) { if (i >= G.sky.length) { const at = G.hour + t; G.sky.push(weatherAfter(w, G.day + Math.floor(at / 24), at % 24)); } const [n, h] = G.sky[i]; out.push([n, t, t + h]); t += h; w = n; }
  return out;
}

export { advanceClock, rollWeather, weatherAhead };
