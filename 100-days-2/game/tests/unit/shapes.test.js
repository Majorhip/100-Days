// The models made from numbers for the reef, the bigger boats and the wreck: whole, facing outwards, and not too heavy to draw.
import { describe, it, expect } from 'vitest';
import { V, skin, facing, up, branch, fuse, bar, loft, hullOf } from '../../src/models/shapes.js';
const sound = g => { for (const n of ['position', 'color', 'normal']) { const a = g.attributes[n]; expect(a, n).toBeDefined(); expect(a.count).toBe(g.attributes.position.count); expect([...a.array].every(Number.isFinite), n).toBe(true); } };
const H = hullOf(5.5, [[0, 1.04, 0.90, 0.64, -0.03, -0.28], [0.6, 1.04, 0.80, 0.70, 0.04, -0.33], [1, 0.03, 0.015, 0.92, 0.66, 0.50]]);
describe('shapes', () => {
  it('a skin that looks the wrong way is turned over', () => { const g = facing(skin(2, 2, (u, v) => [u, 0, v], () => [1, 1, 1]), up), h = facing(skin(2, 2, (u, v) => [-u, 0, v], () => [1, 1, 1]), up); for (const q of [g, h]) { q.computeVertexNormals(); expect(q.attributes.normal.getY(0)).toBeCloseTo(1); } });
  it('pieces join into one sound shape', () => { const g = fuse([branch([[0, 0, 0, 0.1], [0, 1, 0, 0.05]], 5, 0xff0000, 0xffffff), bar([0, 0, 0], [1, 1, 0], 0.02, 0x00ff00), ...loft([[0, 0.2, -0.2, 0.2], [1, 0.1, -0.1, 0.1]], 0x0000ff)]); sound(g); expect(g.attributes.position.count % 3).toBe(0); });
  it('a hull is the same on both sides, and knows how wide it is inside', () => {
    for (const t of [0, 0.3, 0.7, 1]) { const a = H.at(t, 0.8, -1), b = H.at(t, 0.8, 1); expect(a[0]).toBeCloseTo(-b[0]); expect(a[1]).toBeCloseTo(b[1]); } expect(H.z(1)).toBeLessThan(H.z(0));   // the bow is at -z
    expect(H.wide(0.4, 0.5, 0)).toBeGreaterThan(H.wide(0.4, 0, 0)); const u = H.uAt(0.2)(0.4); expect(H.at(0.4, u, 1)[1]).toBeCloseTo(0.2, 2); for (const g of [...H.band(0, 1, 0, 1, 8, 4, () => [1, 1, 1]), H.back(() => [1, 1, 1]), H.deck(0, 0.9, 0.1, 6, () => [1, 1, 1]), ...H.rib(0.5, 0.03, 0xffffff)]) { if (!g.attributes.normal) g.computeVertexNormals(); sound(g); }
  });
  it('places are plain vectors', () => { expect(V(1, 2, 3).toArray()).toEqual([1, 2, 3]); });
});
