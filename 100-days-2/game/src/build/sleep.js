// Sleeping: in a bed, under a lean-to, or wherever you drop when you can't stay awake (rules: src/game/survival.js).

import './update.js';   // load order: runs after this
import { G, R } from '../state.js';
import { sfx } from '../audio/audio.js';
import { ambientTemp, survivalStep, updateSeason } from '../player/climate.js';
import { stopFishing } from '../player/fishing.js';
import { structuresStep, nearestFlame } from './update.js';
import { hint, uiFade, hourStr } from '../ui/hud.js';
import { showMorningReport, showChoice } from '../ui/panels.js';
import { saveGame } from '../save.js';
import { advanceTime } from '../world/days.js';
import { BEDS, sleepPlan } from '../game/survival.js';
import { nightRate } from '../game/camp.js';

/* ---------- sleep ---------- */
/** E on a bed or a lean-to. In the evening you may sleep until morning, or only until you are rested */
function trySleep(s) {
  if (R.noSleep && R.noSleep()) return;   // (the night of the cyclone: src/world/cyclone.js)
  const kind = s.k, n = R.nightAt(s, G.hour), rate = nightRate(n.hut, n.bites), q = sleepPlan(G.hour, G.p.rest, kind, rate), at = h => hourStr((G.hour + h) % 24);
  if (!q.ok) { hint('You\'re not sleepy yet. Come back in about <b>' + Math.max(1, Math.round(q.wait)) + (q.wait < 1.5 ? ' hour' : ' hours') + '</b>.'); sfx('deny'); return; }
  if (q.morning === null || q.full >= q.morning - 0.5) { sleepFor(q.morning === null ? q.full : q.morning, kind, n); return; }
  showChoice('😴 How long?', [['🌅 Until morning', 'Wake up at 6 am', () => sleepFor(q.morning, kind, n)], ['⏰ Just until you\'re rested', 'Wake up at about ' + at(q.full) + ', for night fishing', () => sleepFor(q.full, kind, n)]]);
}
/** too tired to stand: you lie down right here (src/player/climate.js) */
function fallAsleep() { if (R.sleeping || R.cinematic) return; if (R.panel) return; if (R.noSleep && R.noSleep(true)) return; hint('😴 You can\'t keep your eyes open...', 3); sleepFor(7, 'ground', R.nightAt({ x: G.p.x, z: G.p.z, k: 'ground' }, G.hour)); }
R.fallAsleep = fallAsleep; R.trySleep = trySleep;
/** n: the hut and the mosquitoes, from R.nightAt (src/player/crafts.js) */
function sleepFor(hours, kind, n = {}) {
  R.sleeping = true; R.report = { kind, day: G.day, hut: n.hut, bites: n.bites, gap: n.gap }; const rate = nightRate(n.hut, n.bites || 0); if (R.fish) stopFishing(); if (R.build) R.build = null;
  uiFade(true, 1000, () => {
    const was = R.sheltered; let left = hours; if (kind !== 'ground') R.sheltered = true;
    while (left > 0.001) {
      const gh = Math.min(0.25, left); left -= gh; ambientTemp(); advanceTime(gh, true); structuresStep(gh);
      const nf = nearestFlame(G.p.x, G.p.z, 10, true); R.nearFire = nf ? nf.s : null; R.nearFireDist = nf ? nf.d : 99;
      survivalStep(gh, { sleeping: BEDS[kind].fill * rate, heal: BEDS[kind].heal + (n.hut ? 2 : 0) });
    }
    R.sheltered = was; if (kind === 'ground') G.stats.dozed = (G.stats.dozed || 0) + 1; updateSeason(); saveGame(); showMorningReport(() => { R.sleeping = false; uiFade(false, 900); });
  });
}

export { trySleep, fallAsleep, sleepFor };
