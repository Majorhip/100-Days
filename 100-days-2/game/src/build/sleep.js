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

/* ---------- sleep ---------- */
/** E on a bed or a lean-to. In the evening you may sleep until morning, or only until you are rested */
function trySleep(s) {
  const kind = s.k === 'bed' ? 'bed' : 'shelter', q = sleepPlan(G.hour, G.p.rest, kind), at = h => hourStr((G.hour + h) % 24);
  if (!q.ok) { hint('You\'re not sleepy yet. Come back in about <b>' + Math.max(1, Math.round(q.wait)) + (q.wait < 1.5 ? ' hour' : ' hours') + '</b>.'); sfx('deny'); return; }
  if (q.morning === null || q.full >= q.morning - 0.5) { sleepFor(q.morning === null ? q.full : q.morning, kind); return; }
  showChoice('😴 How long?', [['🌅 Until morning', 'Wake up at 6 am', () => sleepFor(q.morning, kind)], ['⏰ Just until you\'re rested', 'Wake up at about ' + at(q.full) + ', for night fishing', () => sleepFor(q.full, kind)]]);
}
/** too tired to stand: you lie down right here (src/player/climate.js) */
function fallAsleep() { if (R.sleeping || R.cinematic) return; if (R.panel) return; hint('😴 You can\'t keep your eyes open...', 3); sleepFor(7, 'ground'); }
R.fallAsleep = fallAsleep;
function sleepFor(hours, kind) {
  R.sleeping = true; R.report = { kind, day: G.day }; if (R.fish) stopFishing(); if (R.build) R.build = null;
  uiFade(true, 1000, () => {
    const was = R.sheltered; let left = hours; if (kind !== 'ground') R.sheltered = true;
    while (left > 0.001) {
      const gh = Math.min(0.25, left); left -= gh; ambientTemp(); advanceTime(gh, true); structuresStep(gh);
      const nf = nearestFlame(G.p.x, G.p.z, 10, true); R.nearFire = nf ? nf.s : null; R.nearFireDist = nf ? nf.d : 99;
      survivalStep(gh, { sleeping: BEDS[kind].fill, heal: BEDS[kind].heal });
    }
    R.sheltered = was; if (kind === 'ground') G.stats.dozed = (G.stats.dozed || 0) + 1; updateSeason(); saveGame(); showMorningReport(() => { R.sleeping = false; uiFade(false, 900); });
  });
}

export { trySleep, fallAsleep, sleepFor };
