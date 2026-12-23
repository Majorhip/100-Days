// The mud crabs: when they are out, how they take you, and how they walk (src/game/crabs.js, assets/wildlife/MudCrab.glb).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { crabShare, crabOut, moults, crabDoes, crabFear, crabHides } from '../../src/game/crabs.js';
import { CRAB_GO } from '../../src/data/crabs.js';
import { GAITS, gaitSpeed } from '../../src/data/gaits.js';
import { measure, open, rig, MODELS } from '../../tools/wildlife/feet.mjs';

const IDS = Array.from({ length: 60 }, (_, i) => i + ',3');
describe('the mud crabs', () => {
  it('more are out on a low and rising tide, more after dark, and more in warm water', () => {
    const s = o => crabShare({ part: 'up', hour: 12, water: 27, spell: 'feeding', ...o }); expect(s({})).toBeGreaterThan(s({ part: 'high' })); expect(s({ part: 'low' })).toBeGreaterThan(s({ part: 'down' })); expect(s({ part: 'high', hour: 21 })).toBeGreaterThan(s({ part: 'high' })); expect(s({ water: 18 })).toBeLessThan(s({}));
    for (const part of ['up', 'high', 'down', 'low']) for (const hour of [3, 12, 20]) for (const spell of ['feeding', 'moulting', 'moving']) { const v = s({ part, hour, spell }); expect(v).toBeGreaterThan(0.1); expect(v).toBeLessThanOrEqual(1); }
    const n = part => IDS.filter(id => crabOut(id, 40, 12, { part, water: 27, spell: 'feeding' })).length; expect(n('up')).toBeGreaterThan(n('high') + 10);
  });
  it('about half change their shell in those weeks, and stay in; nobody does in the others', () => { const n = IDS.filter(id => moults(id, 'moulting')).length; expect(n).toBeGreaterThan(18); expect(n).toBeLessThan(42); for (const id of IDS) { expect(moults(id, 'feeding')).toBe(false); if (moults(id, 'moulting')) for (let h = 0; h < 24; h++) expect(crabOut(id, 9, h, { part: 'low', water: 27, spell: 'moulting' })).toBe(false); } });
  it('mostly does nothing', () => { let eat = 0; for (let n = 0; n < 300; n++) if (crabDoes('4,4', n) === 'eat') eat++; expect(eat).toBeGreaterThan(80); expect(eat).toBeLessThan(150); });
  it('eyes at 5 metres, claws at 3.2 as before, and close by it doesn\'t wait', () => { expect([6, 4.9, 3.3, 3.1, 1.4].map(crabFear)).toEqual([0, 1, 1, 2, 3]); });
  it('comes out again after a fright, always about as fast: some are bold, some are shy', () => { const all = IDS.map(id => [1, 2, 3].map(n => crabHides(id, n))); for (const t of all) { expect(Math.max(...t) - Math.min(...t)).toBeLessThan(5); for (const v of t) { expect(v).toBeGreaterThanOrEqual(CRAB_GO.hide[0]); expect(v).toBeLessThanOrEqual(CRAB_GO.hide[1]); } } expect(Math.max(...all.map(t => t[0])) - Math.min(...all.map(t => t[0]))).toBeGreaterThan(18); });
  it('three pairs of legs walk, two teams of three; the paddles never touch the ground', async () => {
    expect(gaitSpeed(GAITS.MudCrab.Walk)).toBeCloseTo(CRAB_GO.walk, 1); expect(gaitSpeed(GAITS.MudCrab.Gallop)).toBeCloseTo(CRAB_GO.run, 1); const m = await measure('MudCrab'), g = rig(await open(MODELS.MudCrab.file));
    for (const n of ['Walk', 'WalkR', 'Gallop', 'GallopR']) { for (const leg of m.clips[n].feet) { expect(leg.share, n + leg.name).toBeGreaterThan(0.4); expect(leg.slip, n + leg.name).toBeLessThan(0.02); } g.pose(g.clips[n], 0.05); for (const s of 'LR') expect(new THREE.Vector3().setFromMatrixPosition(g.bone[g.bone.findIndex(b => b.name === 'LegLowD' + s)].m).y, n).toBeGreaterThan(0.03); }
  });
});
