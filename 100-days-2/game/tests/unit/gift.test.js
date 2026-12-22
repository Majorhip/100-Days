// The welcome gift for somebody who has played the first game (src/game/gift.js).
import { describe, it, expect } from 'vitest';
import { GIFT, playedBefore, giftDue, openGift } from '../../src/game/gift.js';
import { LURES } from '../../src/data/lures.js';

describe('the welcome gift', () => {
  it('knows a save from the first game, and nothing else', () => { expect(playedBefore('{"day":31,"p":{"hp":90}}')).toBe(true); for (const t of [null, undefined, '', 'nonsense', 'null', '7', '[]', '{}', '{"day":0,"p":{}}', '{"day":4']) expect(playedBefore(t), String(t)).toBe(false); });
  it('comes on the second morning, once', () => {
    const g = { flags: { gift: 1 }, box: { lures: { bait: 3, minnow: 2 } } }; expect([[1, 12], [2, 5], [2, 8], [9, 12], [9, 22]].map(q => giftDue(g.flags, ...q))).toEqual([false, false, true, true, false]);
    expect(openGift(g)).toBe(true); expect(g.box.lures).toEqual({ bait: 3, minnow: 3, popper: 1, slug: 1 }); expect(openGift(g)).toBe(false); expect(giftDue(g.flags, 9, 12)).toBe(false); expect(giftDue({}, 9, 12)).toBe(false); expect(openGift({ flags: {}, box: { lures: {} } })).toBe(false); for (const id of GIFT) expect(LURES[id].way).not.toBe('tow');
  });
});
