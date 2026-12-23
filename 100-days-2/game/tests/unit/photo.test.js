// The camera's rules and the pages of the wildlife book (src/game/photo.js, src/data/wildbook.js).
import { describe, it, expect } from 'vitest';
import { BOOK, CAM, MAGS } from '../../src/data/wildbook.js';
import { SPELLS } from '../../src/data/alive.js';
import { judge, page, pages, thisWeek } from '../../src/game/photo.js';

const fov = z => 2 * Math.atan(Math.tan(36 * Math.PI / 180) / z) * 180 / Math.PI;
describe('a photograph', () => {
  it('near enough, in the middle, nothing in front: good. Otherwise it says why', () => {
    const q = { long: 2, d: 10, x: 0, y: 0, fov: fov(2) }; expect(judge(q).ok).toBe(true); expect(judge({ ...q, d: 200 }).why).toBe('far'); expect(judge({ ...q, x: 0.95 }).why).toBe('edge'); expect(judge({ ...q, hid: true }).why).toBe('hidden');
    expect(judge(q).score).toBeGreaterThan(judge({ ...q, x: 0.6 }).score); expect(judge({ ...q, fov: fov(4) }).score).toBeGreaterThan(judge(q).score);
  });
  it('every animal can be taken from a safe place with the biggest zoom', () => { for (const id in BOOK) expect(judge({ long: BOOK[id].long, d: BOOK[id].far * 0.8, x: 0, y: 0, fov: fov(CAM.zoom[2]) }).ok, id).toBe(true); expect(judge({ long: 2.9, d: 25, x: 0, y: 0, fov: fov(CAM.zoom[1]) }).ok).toBe(true); });
});
describe('the book', () => {
  it('has three short facts for everybody, and words for every week there is', () => {
    for (const id in BOOK) { const b = BOOK[id]; expect(b.facts.length, id).toBe(3); for (const f of [...b.facts, b.where]) expect(f.length, f).toBeLessThan(62); expect(b.n.length).toBeLessThan(24); if (b.special) expect(b.special[1].length).toBeLessThan(24); }
    for (const [kind, id] of [['croc', 'croc'], ['mayor', 'pelican'], ['scout', 'scout']]) expect(Object.keys(BOOK[id].weeks).sort()).toEqual(Object.keys(SPELLS[kind]).sort()); for (const l of [...MAGS.lend, ...MAGS.show, MAGS.all]) expect(l).toMatch(/^MAGS: .{5,95}$/);
  });
  it('counts what you have seen and photographed, and copes with nothing', () => {
    expect(page('croc', undefined).done).toBe(0); const a = { met: { croc: 3, 'croc.warm': 3 }, photos: { croc: { d: 4 }, 'croc.gape': { d: 5 } } }, p = page('croc', a); expect(p.seen).toBe(true); expect(p.done).toBe(4); expect(p.of).toBe(8); expect(pages(a).length).toBe(Object.keys(BOOK).filter(k => !BOOK[k].hide).length);
  });
  it('says what they are doing this week, with their names', () => {
    expect(thisWeek('pelican', [{ s: 'holiday' }], 4)).toBe('the Mayor is on the sandbar.'); expect(thisWeek('croc', [{ name: 'Beryl', s: 'warm' }, { name: 'Gary', s: 'roam' }, { name: 'Kevin', s: 'what' }], 4)).toBe('Beryl is lying in the sun. Gary has gone up the river.'); expect(thisWeek('turtle', [], 4)).toBe('');
  });
});
