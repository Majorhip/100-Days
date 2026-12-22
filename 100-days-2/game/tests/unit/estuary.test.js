// Crocs, crab pots and the cast net (src/game/estuary.js).
import { describe, it, expect } from 'vitest';
import { CROCS, CROC, POTS, NET, LIVE } from '../../src/data/estuary.js';
import { AT } from '../../src/data/stories.js';
import { TOWN } from '../../src/data/town.js';
import { crocAt, crocNotice, crocStep, crabKeen, darkShare, potCatch, crabRule, netOpen, netCatch, mulletRoom } from '../../src/game/estuary.js';
import { tideAt } from '../../src/game/tide.js';
import { seasonAt } from '../../src/game/season.js';

const dice = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
/** stay in one place until something happens: { warned: [seconds], strike: seconds or null } */
function stay(s, secs = 300) { const w = { m: 0, said: 0, t: 0 }, out = { warned: [], strike: null }; for (let t = 0; t < secs; t += 1 / 30) { const r = crocStep(w, s, 1 / 30); if (r === 'strike') { out.strike = t; break; } if (r) out.warned.push(t); } return out; }
const EDGE = { edge: 1, deep: 0, croc: 10, wild: true, boat: false, smell: false, level: 'normal' };

describe('crocs', () => {
  it('never without three warnings first, and always six seconds after the last one, at every level', () => {
    for (const level of ['easy', 'normal', 'hard']) for (const smell of [false, true]) for (const s of [EDGE, { ...EDGE, edge: 0, deep: 1.5 }, { ...EDGE, edge: 0, deep: 1.5, croc: 999 }, { ...EDGE, edge: 0, deep: 0.6, croc: 999 }]) {
      const r = stay({ ...s, level, smell }); expect(r.warned).toHaveLength(3); expect(r.strike - r.warned[2]).toBeGreaterThanOrEqual(CROC.last - 0.05); expect(r.warned[0]).toBeGreaterThan(3); expect(r.warned[1] - r.warned[0]).toBeGreaterThan(2);
    }
  });
  it('five steps back is always safe, and so are boats, the beach and the clear creek', () => {
    for (const s of [{ ...EDGE, edge: 5.1 }, { ...EDGE, edge: 4 }, { ...EDGE, edge: 0, deep: 2, boat: true }, { ...EDGE, edge: 0, deep: 2, wild: false }, { ...EDGE, edge: 1, croc: 60 }]) expect(stay(s)).toEqual({ warned: [], strike: null });
  });
  it('stepping back after the third warning always works', () => {
    const w = { m: 0, said: 0, t: 0 }; while (w.said < 3) crocStep(w, { ...EDGE, edge: 0, deep: 1.5 }, 1 / 30); for (let t = 0; t < 4; t += 1 / 30) expect(crocStep(w, { ...EDGE, edge: 0, deep: 1.5 }, 1 / 30)).toBe(null);
    for (let t = 0; t < 60; t += 1 / 30) expect(crocStep(w, { ...EDGE, edge: 6 }, 1 / 30)).toBe(null); expect(w).toMatchObject({ m: 0, said: 0 });
  });
  it('you can wade across a bar of rock (about 30 seconds) with one warning at most; fish frames make it quicker', () => { expect(stay({ ...EDGE, edge: 0, deep: 0.7, croc: 999 }, 30).warned.length).toBeLessThanOrEqual(1); expect(stay({ ...EDGE, smell: true }).strike).toBeLessThan(stay(EDGE).strike); expect(crocNotice({ ...EDGE, level: 'easy' })).toBeLessThan(crocNotice(EDGE)); });
  it('they lie on the bank at low water in the mild months, and hardly at all at noon when it is hot; never at night', () => {
    let mild = 0, hot = 0, n = 0; for (const c of CROCS) for (let d = 0; d < 28; d++) { n++; for (const [day, dry] of [[1 + d, 1], [61 + d, 0.1]]) if (crocAt(c, day, 12, tideAt(day, 12), dry) === 'bank') { if (dry === 1) mild++; else hot++; } expect(crocAt(c, 1 + d, 22, -1, 1)).not.toBe('bank'); }
    expect(mild / n).toBeGreaterThan(0.3); expect(hot).toBe(0); expect(crocAt(CROCS[0], 1, 12, 1, 1)).not.toBe('bank');
  });
  it('none lives by the town, or where the stories take you', () => { for (const c of CROCS) { expect(c.x).toBeLessThan(TOWN.x0 - 60); for (const k of ['net', 'log', 'hull', 'turtle', 'cup', 'kai', 'barge']) expect(Math.hypot(c.x - AT[k].x, c.z - AT[k].z), c.id + ' ' + k).toBeGreaterThan(CROC.home + 12); } });
});

describe('crab pots', () => {
  const mean = (pot, water, f = c => c.length) => { let n = 0; for (let s = 1; s <= 400; s++) n += f(potCatch(pot, water, dice(s * 77))) / 400; return n; }, night = { hours: 12, from: 18, spot: 'mangrove' };
  it('a tide in the water is worth waiting for; warm water and mangroves are best; never more than fit', () => {
    expect(mean({ ...night, hours: 1 }, 28)).toBeLessThan(0.8); expect(mean(night, 28)).toBeGreaterThan(2.2); expect(mean(night, 22.5)).toBeLessThan(mean(night, 28)); expect(mean({ ...night, spot: 'river' }, 28)).toBeLessThan(mean(night, 28)); expect(mean({ ...night, spot: 'reef' }, 28)).toBe(0);
    for (let s = 1; s < 200; s++) expect(potCatch({ ...night, hours: 400 }, 30, dice(s)).length).toBeLessThanOrEqual(POTS.room); expect(crabKeen(10)).toBe(0.25); expect(crabKeen(30)).toBe(1); expect(darkShare(18, 12)).toBeGreaterThan(0.8); expect(darkShare(9, 6)).toBe(0);
  });
  it('about a third of them are ones you may keep: boys of 15 cm and more, and seven at most', () => {
    const all = mean(night, 28), ok = mean(night, 28, c => c.filter(q => crabRule(q, []).ok).length); expect(ok / all).toBeGreaterThan(0.25); expect(ok / all).toBeLessThan(0.5);
    expect(crabRule({ cm: 18, male: false }, []).why).toBe('female'); expect(crabRule({ cm: 14, male: true }, []).why).toBe('small'); expect(crabRule({ cm: 15, male: true }, []).ok).toBe(true); expect(crabRule({ cm: 18, male: true }, Array(7).fill({ id: 'mudcrab', cm: 16 })).why).toBe('limit');
  });
});

describe('the cast net', () => {
  const s = { open: 1, spot: 'mangrove', part: 'down', hour: 19, dry: 0, tired: false }, mean = (q, id) => { let n = 0; for (let i = 1; i <= 400; i++) n += netCatch({ ...s, ...q }, dice(i * 31))[id] / 400; return n; };
  it('is wide open for a moment, a little under a second after the throw', () => { expect(netOpen(NET.open)).toBe(1); expect(netOpen(0)).toBe(0); expect(netOpen(0.4)).toBeLessThan(0.7); expect(netOpen(2)).toBe(0); });
  it('good timing pays; prawns come as the tide runs out, after dark, in the wet; mullet by day in the river and off the beach', () => {
    expect(mean({}, 'bait')).toBeGreaterThan(mean({ open: 0.3 }, 'bait') * 3); expect(mean({ part: 'high' }, 'bait')).toBeLessThan(mean({}, 'bait') / 2); expect(mean({ hour: 12 }, 'bait')).toBeLessThan(mean({}, 'bait') * 0.6); expect(mean({ dry: 1 }, 'bait')).toBeLessThan(mean({}, 'bait') * 0.6);
    expect(mean({ spot: 'river', hour: 7 }, 'mullet')).toBeGreaterThan(mean({ spot: 'river', hour: 23 }, 'mullet')); expect(mean({ spot: 'reef' }, 'bait')).toBe(0); expect(mean({ tired: true }, 'bait')).toBeLessThan(mean({}, 'bait') / 3);
  });
  it('twenty mullet at most, counting the ones in the tank', () => { expect(mulletRoom(5, 10)).toBe(5); expect(mulletRoom(15, 10)).toBe(0); expect(LIVE.take).toBe(20); });
});
