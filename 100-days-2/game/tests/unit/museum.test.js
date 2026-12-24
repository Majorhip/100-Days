// The museum: what is in the room, and its few rules (src/data/museum.js, src/game/museum.js).
import { describe, it, expect } from 'vitest';
import { ROOM, SHOW, CASE, MAGS } from '../../src/data/museum.js';
import { TOWN, PLACES } from '../../src/data/town.js';
import { YARD, COOP } from '../../src/data/hens.js';
import { SHOWN, seenCount, lookAt, caseOf, caseWords, inRoom, isIn } from '../../src/game/museum.js';

const words = s => s.split(/\s+/).length, things = Object.entries(SHOW);
describe('the room', () => {
  it('stands where no tree ever grew, and touches nothing else', () => {
    const b = { x0: ROOM.x - ROOM.d / 2, x1: ROOM.x + ROOM.d / 2, z0: ROOM.z - ROOM.w / 2, z1: ROOM.z + ROOM.w / 2 };
    expect(b.x0).toBeGreaterThan(TOWN.x0); expect(b.x1).toBeLessThan(TOWN.street.x0 - 2); expect(b.z1).toBeLessThan(TOWN.z1);
    for (const p of Object.values(PLACES)) expect(b.z0 > p.z + p.w / 2 || b.z1 < p.z - p.w / 2 || b.x0 > p.x + p.d / 2 || b.x1 < p.x - p.d / 2).toBe(true);
    expect(b.z0).toBeGreaterThan(COOP.z + COOP.w / 2); expect(b.z0).toBeGreaterThanOrEqual(YARD.z + YARD.r);
  });
  it('everything is inside, and there is room to walk between the things', () => {
    for (const [id, q] of things) { const a = inRoom(...q.at); expect(isIn(a.x, a.z), id).toBe(true); }
    const solid = things.filter(([, q]) => q.r); for (const [a, p] of solid) for (const [b, q] of solid) if (a < b) expect(Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]) - p.r - q.r, a + ' ' + b).toBeGreaterThan(0.84);
    const c = SHOW.wren.at; for (const [id, q] of solid) { expect(Math.max(Math.abs(q.at[0] - c[0]) - 0.97, Math.abs(q.at[1] - c[1]) - 0.46) - q.r, id).toBeGreaterThan(0.84); expect(ROOM.w / 2 - Math.abs(q.at[0]) - q.r, id + ' and the wall').toBeGreaterThan(0.84); }
  });
});
describe('the signs', () => {
  it('are short: at most 38 words, and no long sentences', () => { for (const [id, q] of things) { const l = q.say || CASE.none; expect(words(l.join(' ')), id).toBeLessThanOrEqual(38); for (const s of l.join(' ').split(/[.!?]+/)) expect(words(s.trim()), id + ': ' + s).toBeLessThanOrEqual(16); } });
  it('every photo says where it is from, and every copy says so', () => { for (const [, q] of things) { if (q.kind === 'photo') { expect(q.from).toBeTruthy(); expect(q.size.length).toBe(2); } if (q.kind === 'poster') expect(q.lines.length).toBe(q.map ? 0 : 3); } expect(things.filter(([, q]) => q.kind === 'photo').length).toBe(10); });
});
describe('the rules', () => {
  it('counts each thing once, and says when it was the last', () => {
    const seen = {}; SHOWN.forEach((id, i) => { expect(lookAt(seen, id, 5)).toEqual({ first: true, all: i === SHOWN.length - 1 }); expect(lookAt(seen, id, 6)).toEqual({ first: false, all: false }); expect(seenCount(seen)).toBe(i + 1); }); expect(seen[SHOWN[0]]).toBe(5); expect(seenCount(undefined)).toBe(0);
  });
  it('the case fills up with the story, and shows your card', () => { expect(caseOf(undefined)).toBe('none'); expect(caseOf({ spoon: 25 })).toBe('spoon'); expect(caseOf({ spoon: 25, pudding: 84 })).toBe('all'); expect(caseWords({ pudding: 84 }, 'Finch rang the bell.')[1]).toContain('Finch rang the bell.'); expect(MAGS.all.length).toBe(2); });
});
