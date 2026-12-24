// The museum: what is in the room, and its few rules (src/data/museum.js, src/game/museum.js).
import { describe, it, expect } from 'vitest';
import { ROOM, SHOW, CASE, MAGS } from '../../src/data/museum.js';
import { TOWN, PLACES } from '../../src/data/town.js';
import { YARD, COOP } from '../../src/data/hens.js';
import { inWay, moveCamp, SHOWN, seenCount, lookAt, caseOf, caseWords, inRoom, isIn } from '../../src/game/museum.js';

const words = s => s.split(/\s+/).length, things = Object.entries(SHOW);
describe('an old camp where the room now stands', () => {
  const s = (k, x, z, y = 5) => ({ k, x, y, z, d: {} }), flat = () => 5, free = () => true;
  it('leaves camps alone that are not in the way', () => expect(moveCamp([s('bed', -222, 262), s('floor', -250.5, 262.5)], free, flat)).toEqual([]));
  it('one thing goes to the nearest clear spot, and never on top of another', () => {
    const l = [s('shelter', -232, 262), s('campfire', -234, 264), s('bed', -236, 270.5)], m = moveCamp(l, free, flat); expect(m.length).toBe(2);
    const at = [...m, l[2]]; for (const a of at) { expect(inWay(a.x, a.z)).toBe(false); for (const b of at) if (a !== b) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z))).toBeGreaterThanOrEqual(2.4); } for (const a of m) expect(Math.hypot(a.x - a.s.x, a.z - a.s.z)).toBeLessThan(12);
  });
  it('a hut moves in one piece, on the building grid, with what stands in it', () => {
    const l = [s('floor', -235.5, 262.5), s('floor', -235.5, 265.5), s('floor', -235.5, 268.5), s('wall', -237, 262.5), s('door', -235.5, 270), s('roof', -235.5, 262.5, 5), s('bed', -235.8, 268.2, 5.2), s('flag', -225, 262)], m = moveCamp(l, (x, z) => x < -245, (x, z) => x < -245 ? 6 : 5);
    expect(m.length).toBe(7); const [dx, dz] = [m[0].x - m[0].s.x, m[0].z - m[0].s.z]; expect(Math.abs(dx % 3) + Math.abs(dz % 3)).toBe(0); for (const o of m) { expect([o.x - o.s.x, o.z - o.s.z]).toEqual([dx, dz]); expect(o.y - o.s.y).toBeCloseTo(1, 6); expect(inWay(o.x, o.z)).toBe(false); }
  });
  it('no clear ground anywhere: it says so, and moves nothing', () => { const l = [s('bed', -234, 262)]; expect(moveCamp(l, () => false, flat)).toBe(null); expect(l[0].x).toBe(-234); });
});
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
  // the wall about the first people may be a little longer: there, being exact matters more
  it('are short: at most 38 words (45 on the first people\'s wall), and no long sentences', () => { for (const [id, q] of things) { const l = q.say || CASE.none; expect(words(l.join(' ')), id).toBeLessThanOrEqual(q.at[0] === -3.8 && q.kind === 'poster' ? 45 : 38); for (const s of l.join(' ').split(/[.!?]+/)) expect(words(s.trim()), id + ': ' + s).toBeLessThanOrEqual(16); } });
  it('every photo says where it is from, and every copy says so', () => { for (const [, q] of things) { if (q.kind === 'photo') { expect(q.from).toBeTruthy(); expect(q.size.length).toBe(2); } if (q.kind === 'poster') expect(q.lines.length).toBe(q.map ? 0 : 3); } expect(things.filter(([, q]) => q.kind === 'photo').length).toBe(10); });
});
describe('the rules', () => {
  it('counts each thing once, and says when it was the last', () => {
    const m = { seen: {} }, { seen } = m; SHOWN.forEach((id, i) => { expect(lookAt(m, id, 5)).toEqual({ first: true, all: i === SHOWN.length - 1 }); expect(lookAt(m, id, 6)).toEqual({ first: false, all: false }); expect(seenCount(seen)).toBe(i + 1); }); expect(m.done).toBe(5); expect(seen[SHOWN[0]]).toBe(5); expect(seenCount(undefined)).toBe(0);
  });
  it('a poster was taken down: nobody is paid twice, and nobody misses out', () => {
    const had = (...not) => ({ seen: Object.fromEntries([...SHOWN, 'turtles'].filter(id => !not.includes(id)).map(id => [id, 12])) }), [a, b] = SHOWN; expect(SHOWN).not.toContain('turtles');
    const paid = had(); for (const id of SHOWN) expect(lookAt(paid, id, 20).all, 'was paid before').toBe(false);
    const one = had('turtles'); expect(lookAt(one, a, 20)).toEqual({ first: false, all: true }); expect(lookAt(one, b, 20).all, 'only once').toBe(false);
    const two = had(a); expect(lookAt(two, b, 20).all).toBe(false); expect(lookAt(two, a, 20)).toEqual({ first: true, all: true }); expect(lookAt(two, a, 21).all).toBe(false);
  });
  it('the case fills up with the story, and shows your card', () => { expect(caseOf(undefined)).toBe('none'); expect(caseOf({ spoon: 25 })).toBe('spoon'); expect(caseOf({ spoon: 25, pudding: 84 })).toBe('all'); expect(caseWords({ pudding: 84 }, 'Finch rang the bell.')[1]).toContain('Finch rang the bell.'); expect(MAGS.all.length).toBe(2); });
});
