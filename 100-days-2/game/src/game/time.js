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
  if (G.weatherHrs <= 0) rollWeather(quiet, on);
}
/** pick the next weather and how long it lasts; tells on.weather when it changes.
 *  How likely clouds, rain and storms are goes with the season. Storms build up in the heat of the afternoon */
function rollWeather(quiet, on) {
  const w = G.weather, r = Math.random(), s = seasonAt(G.day), early = G.day < 3, storm = early ? 0 : s.storm * (G.hour >= 12 && G.hour < 21 ? 1 : 0.3), rain = early ? 0 : s.rain;
  let n, h;
  if (w === 'clear') { if (r < s.cloud) { n = 'cloudy'; h = rnd(3, 6); } else { n = 'clear'; h = rnd(5, 10); } }
  else if (w === 'cloudy') {
    if (r < rain) { n = 'rain'; h = rnd(2.5, 5); }
    else if (r < rain + storm) { n = 'storm'; h = rnd(2, 3.5); }
    else { n = 'clear'; h = rnd(6, 12); }
  } else { n = 'cloudy'; h = rnd(2, 4); }
  const was = G.weather; G.weather = n; G.weatherHrs = h;
  if (n === 'storm') G.storm = G.day + G.hour / 24;   // barra remember a storm for two days
  if (!quiet && n !== was) on.weather(n, was);
}

export { advanceClock, rollWeather };
