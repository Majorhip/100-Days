// The lists of things (src/data/): everything a recipe or a building asks for can be found on the beach.
import { describe, it, expect, vi } from 'vitest';
vi.mock('../../src/gfx/update.js', () => ({}));   // load-order import: not needed in Node
const { ITEMS, HOTBAR } = await import('../../src/data/items.js');
const { RECIPES } = await import('../../src/data/recipes.js');
const { BUILDS } = await import('../../src/data/buildings.js');
const { GOODS } = await import('../../src/data/shop.js');

const FOUND = ['wood', 'stick', 'stone', 'flint', 'fibre', 'coconut', 'berries', 'herb', 'rawfish'];   // trees, rocks, plants, the sea

describe('what you can make', () => {
  it('every recipe and building can be made from what is on the beach', () => {
    const have = new Set(FOUND); let more = true;
    while (more) { more = false; for (const r of RECIPES) if (!have.has(r.id) && Object.keys(r.cost).every(k => have.has(k))) { have.add(r.id); more = true; } }
    expect(RECIPES.filter(r => !have.has(r.id)).map(r => r.id)).toEqual([]);
    expect(BUILDS.filter(b => !Object.keys(b.cost).every(k => have.has(k))).map(b => b.id)).toEqual([]);
    for (const g of Object.values(GOODS)) if (g.give) have.add(g.give);   // or bought from Jo
    expect(Object.keys(ITEMS).filter(k => !have.has(k))).toEqual([]);   // and nothing is listed that can't be had
  });
  it('the costs changed from game 1, because there are no hides here', () => {
    const cost = (list, id) => list.find(q => q.id === id).cost;
    expect(cost(RECIPES, 'canteen')).toEqual({ coconut: 2, rope: 1 });
    expect(cost(BUILDS, 'bed')).toEqual({ wood: 4, fibre: 3, rope: 2 });
    expect(cost(BUILDS, 'collector')).toEqual({ wood: 4, rope: 1 });
    expect(cost(BUILDS, 'flag')).toEqual({ stick: 2, fibre: 2 });
  });
  it('every hotbar slot has a tool', () => { for (const s of HOTBAR.slice(1)) expect(Object.values(ITEMS).some(d => d.tool && d.tool.slot === s), s).toBe(true); });
});
