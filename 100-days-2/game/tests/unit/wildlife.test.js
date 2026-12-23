// The new animals' files (assets/wildlife/, made by tools/wildlife/make.mjs): all there, sound, and with the movements the game asks for.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
const ROOT = resolve(import.meta.dirname, '..', '..'), DIR = join(ROOT, 'assets', 'wildlife'), src = readFileSync(join(ROOT, 'src', 'models', 'wildlife.js'), 'utf8');
const read = name => { const b = readFileSync(join(DIR, name + '.glb')); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')); };
const names = readdirSync(DIR).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)), kinds = [...src.matchAll(/(\w+): \{ url: (\w+), go: '(\w+)'(?:, fast: '(\w+)')?/g)].map(m => ({ name: m[1], go: m[3], fast: m[4] }));
describe('the new animals', () => {
  it('has a file for every kind, and a kind for every file', () => { expect(names.length).toBe(21); expect(kinds.map(k => k.name).sort()).toEqual([...names].sort()); });
  for (const { name, go, fast } of kinds) it(`${name} has its bones, colours and movements`, () => {
    const g = read(name), clips = g.animations.map(a => a.name), prims = g.meshes.flatMap(m => m.primitives); expect(clips).toContain('Idle'); expect(clips).toContain(go); if (fast) expect(clips).toContain(fast);
    for (const p of prims) for (const a of ['POSITION', 'NORMAL', 'COLOR_0', 'JOINTS_0', 'WEIGHTS_0']) expect(p.attributes[a], a).toBeDefined(); expect(g.skins.length).toBeGreaterThan(0); expect(g.materials.every(m => m.name === 'Skin' || m.name === 'Clear')).toBe(true);
    const count = l => l.flatMap(m => m.primitives).reduce((n, p) => n + g.accessors[p.indices].count / 3, 0), far = g.nodes.filter(n => n.name === 'Far').map(n => g.meshes[n.mesh]), faces = count(g.meshes.filter(m => !far.includes(m))); expect(faces).toBeLessThan(20000);
    if (far.length) expect(count(far), 'the light copy, for a few metres away').toBeLessThan(faces * 0.27);
  });
});
