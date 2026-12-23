// The lists of things (src/data/): everything a recipe or a building asks for can be found on the beach.
import { describe, it, expect, vi } from 'vitest';
vi.mock('../../src/gfx/update.js', () => ({}));   // load-order import: not needed in Node
const { ITEMS, HOTBAR } = await import('../../src/data/items.js');
const { RECIPES } = await import('../../src/data/recipes.js');
const { BUILDS } = await import('../../src/data/buildings.js');
const { GOODS } = await import('../../src/data/shop.js');
const { WASH } = await import('../../src/data/washup.js');
const { LURES, RIGS } = await import('../../src/data/lures.js');

const FOUND = ['wood', 'stick', 'stone', 'flint', 'fibre', 'coconut', 'berries', 'herb', 'rawfish', 'egg'];   // trees, rocks, plants, the sea; and Mags' hens
const WASHED = [...new Set(Object.values(WASH).flatMap(w => [...Object.keys(w.gives), ...(w.or || [])]))].filter(Boolean), TABLE = ['frame', 'smokedfish', 'crab'], STORY = ['tlure', 'mickrod'], BOUGHT = Object.values(GOODS).map(g => g.give).filter(Boolean);   // the tide line, the cleaning table and smokehouse, the shops

describe('what you can make', () => {
  it('every recipe and building can be made from what you can find, or buy for a few dollars', () => {
    const have = new Set([...FOUND, ...WASHED, ...TABLE, ...STORY, ...BOUGHT]); let more = true;
    while (more) { more = false; for (const r of RECIPES) if (!have.has(r.id) && Object.keys(r.cost).every(k => have.has(k))) { have.add(r.id); more = true; } }
    expect(RECIPES.filter(r => !have.has(r.id)).map(r => r.id)).toEqual([]);
    expect(BUILDS.filter(b => !Object.keys(b.cost).every(k => have.has(k))).map(b => b.id)).toEqual([]);
    expect(Object.keys(ITEMS).filter(k => !have.has(k))).toEqual([]);   // and nothing is listed that can't be had
  });
  it('only limes and the swag have to be bought: everything else can be made without a cent', () => {
    const have = new Set([...FOUND, ...WASHED, ...TABLE]); let more = true; while (more) { more = false; for (const r of RECIPES) if (!have.has(r.id) && Object.keys(r.cost).every(k => have.has(k))) { have.add(r.id); more = true; } }
    expect([...RECIPES, ...BUILDS].filter(r => !Object.keys(r.cost).every(k => have.has(k))).map(r => r.id)).toEqual(['limefish', 'chillicrab', 'swag']);
  });
  it('a recipe makes something real, and tackle goes in the tackle box', () => {
    for (const r of RECIPES) { expect(!!(r.lure ? LURES[r.id] : r.rig ? RIGS[r.id] : r.bait || ITEMS[r.id]), r.id).toBe(true); if (r.lure || r.rig || r.bait) expect(ITEMS[r.id], r.id).toBeUndefined(); expect(Object.keys(r.cost).length, r.id).toBeLessThanOrEqual(3); for (const k in r.cost) expect(ITEMS[k], r.id + ' needs ' + k).toBeTruthy(); }
    for (const b of BUILDS) for (const k in b.cost) expect(ITEMS[k], b.id + ' needs ' + k).toBeTruthy(); expect(new Set(RECIPES.map(r => r.id)).size).toBe(RECIPES.length);
  });
  it('every line about a thing is short enough to read: 22 words at most', () => { for (const d of [...Object.values(ITEMS), ...BUILDS, ...Object.values(RIGS)]) expect(d.d.split(/\s+/).length, d.n).toBeLessThanOrEqual(22); });
  it('the costs changed from game 1, because there are no hides here', () => {
    const cost = (list, id) => list.find(q => q.id === id).cost;
    expect(cost(RECIPES, 'canteen')).toEqual({ coconut: 2, rope: 1 });
    expect(cost(BUILDS, 'bed')).toEqual({ wood: 4, fibre: 3, rope: 2 });
    expect(cost(BUILDS, 'collector')).toEqual({ wood: 4, rope: 1 });
    expect(cost(BUILDS, 'flag')).toEqual({ stick: 2, fibre: 2 });
  });
  it('every hotbar slot has a tool', () => { for (const s of HOTBAR.slice(1)) expect(Object.values(ITEMS).some(d => d.tool && d.tool.slot === s), s).toBe(true); });
});
