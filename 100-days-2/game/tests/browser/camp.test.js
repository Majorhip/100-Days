// A camp on the beach: building, the fire, the panels, blacking out.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); });
afterAll(() => q && q.close());

describe('a camp', () => {
  it('build everything, one of each', async () => {
    const built = await run((S, G) => {
      G.p.x = S.START.x - 10; G.p.z = S.START.z + 34; G.p.y = S.heightAt(G.p.x, G.p.z); G.p.yaw = 0.2; G.hour = 10; const bad = [];
      const all = S.BUILDS.filter(b => b.id !== 'landing');   // (your own jetty needs a river: crafts.test.js)
      all.forEach((b, i) => {
        const before = G.structures.length, x = G.p.x - 9 + (i % 4) * 6, z = G.p.z - 7 - Math.floor(i / 4) * 6; for (const k in b.cost) G.inv[k] = (G.inv[k] || 0) + b.cost[k];
        S.startBuild(b.id); const y = S.heightAt(x, z); Object.assign(S.R.build, { ok: true, pos: { x, y, z, ry: 0, r: 0 } }); S.placeBuild(); S.cancelBuild(); if (G.structures.length !== before + 1) bad.push(b.id);
      }); return { bad, n: G.structures.length, all: all.length };
    });
    expect(built.bad).toEqual([]); expect(built.n).toBe(built.all); await wait(800); await q.shot('camp');
  });
  it('light a fire, cook a fish and eat it', async () => {
    const r = await run((S, G) => {
      G.weather = 'clear'; G.weatherHrs = 9; const s = G.structures.find(s => s.k === 'campfire'); G.inv.wood = 5; S.addFuel(s, 'wood'); S.addFuel(s, 'wood'); S.lightFire(s);
      G.p.x = s.x + 1.5; G.p.z = s.z; G.p.y = S.heightAt(G.p.x, G.p.z); G.p.food = 40; G.inv.rawfish = 1; return { lit: s.d.lit };
    }); expect(r.lit).toBe(true); await wait(700);
    expect(await run(S => !!S.R.nearFire)).toBe(true);
    await run((S, G) => S.openPanel('fire', G.structures.find(s => s.k === 'campfire'))); await wait(400); await q.shot('fire');
    await run((S, G) => { document.querySelector('#panel [data-a="craft"][data-id="fish"]').click(); }); await run(S => { if (S.R.panel) S.closePanel(); });
    const ate = await run((S, G) => { const cooked = G.inv.fish || 0; const a = G.p.food; S.eat('fish'); return [cooked, G.p.food - a]; }); expect(ate[0]).toBe(1); expect(ate[1]).toBeCloseTo(32, 0);
  });
  it('every panel opens and shows only this game\'s things', async () => {
    for (const p of ['inv', 'craft', 'build', 'journal', 'map', 'pause']) {
      await run((S, G, p) => S.openPanel(p), p); await wait(350); const text = await page.$eval('#panel', e => e.textContent);
      expect(text.length, p).toBeGreaterThan(40); expect(text, p).not.toMatch(/undefined|NaN|wolf|scout|kestrel|badge|workbench|furnace|idol|boss/i);
      if (p === 'map' || p === 'craft') await q.shot(p);
      if (p === 'journal') for (const id of ['stats', 'help', 'fish', 'tides']) { await page.click(`#panel [data-a="jtab"][data-id="${id}"]`); await wait(320); expect(await page.$eval('#panel', e => e.textContent), id).not.toMatch(/undefined|NaN|wolf|scout|horse|whistle/i); }
      await run(S => { if (S.R.panel) S.closePanel(); }); await wait(100);
    }
  });
  it('black out: wake at the beach or in bed, with the pack marked and easy to get back', async () => {
    await run((S, G) => { G.inv.stick = 7; S.blackout('thirst'); }); await page.waitForFunction(() => window.__days2.R.panel && window.__days2.G.pack, { timeout: 15000 }); await wait(400);
    await run(S => S.R.panelNext ? S.R.panelNext() : S.closePanel()); await wait(1000);
    expect(await run((S, G) => { const had = G.inv.stick || 0, shown = S.R.packMesh.visible; S.R.packPoi.act(); return [had, shown, G.inv.stick, G.pack, S.R.packMesh.visible]; })).toEqual([0, true, 7, null, false]);
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
