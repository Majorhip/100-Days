// The welcome gift: if this browser holds a save from the first game, a parcel from Ray comes on the second morning.
// It looks at game 1's save once, when a new adventure starts, and never writes to it. The rules are in src/game/gift.js.
import './finale.js';   // load order: runs after this
import { G, R } from '../state.js';
import { playedBefore, giftDue, openGift } from '../game/gift.js';
import { toast } from '../ui/hud.js';
import { sfx } from '../audio/audio.js';
import { MORE, jot, did } from './story.js';

const GAME_1 = 'stranded100_v3';
/** a new adventure: is there a parcel coming? */
R.newGift = () => { let raw = null; try { raw = localStorage.getItem(GAME_1); } catch (e) { } if (playedBefore(raw)) G.flags.gift = 1; };
function slow() {
  if (!giftDue(G.flags, G.day, G.hour) || G.story.week && !did('rod') || R.panel || R.fish || R.toastBusy()) return;
  if (!openGift(G)) return; sfx('page');
  toast('🎁 A parcel from <b>Ray</b>: "I heard about you and that island. You will need these here."', 'tip', 9000);
  toast('🎁 Three good lures! They are in your <b>tackle box</b>.', 'tip', 7000); jot('gift');
}
MORE.push({ slow });
