// The welcome gift, for somebody who has played the first game: three good lures and a note from Ray.
// Pure rules: plain values in, results out (no three.js, page or R). Game 1's save is only ever read (src/world/gift.js).

/* what is in the parcel: one of each. In Mick's shop they cost $16, $14 and $10 (src/data/shop.js) */
const GIFT = ['minnow', 'popper', 'slug'];
/** is this text a saved game from the first one? Anything odd is simply "no" */
function playedBefore(raw) { try { const g = JSON.parse(raw); return !!g && typeof g === 'object' && g.day >= 1 && !!g.p; } catch (e) { return false; } }
/** when the parcel comes: the second morning, so the first day stays quiet */
const giftDue = (flags, day, hour) => flags.gift === 1 && day >= 2 && hour > 7 && hour < 20;
/** puts them in the tackle box. Once only */
function openGift(g) { if (g.flags.gift !== 1) return false; g.flags.gift = 2; for (const id of GIFT) g.box.lures[id] = (g.box.lures[id] || 0) + 1; return true; }

export { GIFT, playedBefore, giftDue, openGift };
