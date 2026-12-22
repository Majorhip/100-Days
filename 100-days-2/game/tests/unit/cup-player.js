// A made-up player's comp, on the game's own fishing rules. Used by story.test.js to set what Kai scores.
import { FISH } from '../../src/data/fish.js';
import { keenNow, onlyLooks, activity, pickFish, fishLength, biting } from '../../src/game/fishing.js';
import { fishSeason } from '../../src/game/season.js';
import { tideSpeed, tidePart } from '../../src/game/tide.js';
import { COMPS } from '../../src/data/stories.js';
import { cupScore, counts, compBites } from '../../src/game/story.js';
import { dice } from './money-player.js';

/** cup: which comp; with: the lures to choose from; line; rig. spots: where, in turn; busy: how much of the day a line is in; free: lets them all go. Returns the points */
export function cupDay({ cup = 'creekcup', with: own, line = 'medium', rig = 'float', spots = ['river'], busy = 0.45, skill = 0.75, free = true, from = 7, seed = 1 } = {}) {
  const CUP = COMPS[cup], day = CUP.day, rand = dice(seed * 6151), fish = [], season = compBites(fishSeason(day), day); let hour = from;
  while (hour < CUP.to) {
    const spot = spots[Math.min(spots.length - 1, Math.floor((hour - from) / (CUP.to - from) * spots.length))], lures = own || (spot === 'mangrove' || spot === 'river' ? ['bait', 'plastic', 'minnow'] : ['bait', 'spinner']), lure = lures[Math.floor(rand() * lures.length)];
    const s = { spot, hour, tide: tideSpeed(day, hour), part: tidePart(day, hour), lure, line, rig, season }; hour += (16 + (lure === 'bait' ? 9 : 14) / Math.max(0.3, activity(s)) + 17) / 50 / busy; if (!biting(s).length) continue;
    const id = pickFish(s, rand); if (id === 'boot' || lure !== 'bait' && rand() < onlyLooks(keenNow(id, s)) || rand() > skill) continue;
    const cm = fishLength(id, rand, season[id]); if (hour < CUP.to && counts(id, cm, spot, hour, free, CUP)) fish.push({ id, cm, free: free ? 1 : 0 });
  }
  const p = cupScore(fish, CUP).points; return p && p + (CUP.mate || 0);
}
