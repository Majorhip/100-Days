// The River Legend, the follow and the pool (step 9). Everything is done the way a player does it.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, talk, use, at, story;
beforeAll(async () => {
  q = await player(); ({ page, run } = q); await q.begin(); ({ until, talk, use, at, story } = teller(q));
  await run((S, G) => { S.R.noStory = false; S.R.noCrocs = true; const s = G.story; s.week = 0; s.at = { legend: [1, 5], ranger: [2, 20], wreck: [1, 8], boat: [1, 10], comps: [1, 16] }; for (const k of ['mick', 'log', 'jim', 'rod', 'dinner', 'mayor', 'scout', 'bottle', 'mags', 'pearls', 'turtle', 'line', 'nev', 'gone_bait', 'gone_shed', 'mick_barra', 'mick_jack', 'mick_eighty', 'mick_dry', 'scoutray', 'beat', 'sold', 'kai', 'barge']) s.is[k] = 9; G.fish = { barra: { n: 3, best: 84 } }; G.own = { kayak: 1 }; G.box.lures = { bait: 30, minnow: 9, diver: 9 }; G.box.lines = { medium: 1, heavy: 1 }; });
});
afterAll(() => q && q.close());
/** on the bank of deep water at (x, z), lure already in the water there */
const cast = (P, lure, line = 'heavy') => run((S, G, [P, lure, line]) => {
  while (S.R.panel) S.closePanel(); S.stopFishing(); const p = G.p, A = S.R.at_ || (S.R.at_ = {}); let best = null; for (let r = 3; r < 40; r += 1) for (let a = 0; a < 6.3; a += 0.2) { const x = P[0] + Math.cos(a) * r, z = P[1] + Math.sin(a) * r, h = S.heightAt(x, z); if (h > S.seaLevel() + 0.1 && (!best || r < best[2]) && S.collide(x, z, 0.4)[0] === x) best = [x, z, r]; }
  p.x = best[0]; p.z = best[1]; p.y = S.R.ground = S.groundAt(p.x, p.z); p.vy = 0; p.yaw = Math.atan2(-(P[0] - p.x), -(P[1] - p.z)); p.pitch = -0.1; p.hp = p.food = p.water = p.rest = p.stam = 100; G.tackle.lure = lure; G.tackle.line = line; S.startFishing(P[0], P[1]); return best[2];
}, [P, lure, line]);
/** play the fight well, in the page, faster than life. what: stop when this is true */
const fightOn = (ms = 30000) => run((S, G) => { clearInterval(window.__hand); window.__hand = setInterval(() => { const f = S.R.fish; if (!f || f.phase !== 'fight') { S.R.mouseDown = false; return; } const k = f.fight; S.R.mouseDown = k.mode === 'dive' ? true : k.mode === 'leap' ? false : k.mode === 'run' ? false : k.tension < 0.55; }, 30); }).then(() => ms);
const mick = async (...picks) => { await use('bait'); return talk(...picks); };
const shut = () => run(S => { while (S.R.panel) S.closePanel(); });
const last = () => run((S, G) => (G.story.at.legend || [0])[0]);

describe('the follow (day 22)', () => {
  it('a huge shadow comes in behind the lure, looks, burps, and goes', async () => {
    await at(23, 15); const A = await run(S => [S.AT.logwater.x, S.AT.logwater.z + 4]); await cast(A, 'minnow'); await until(S => S.R.fish && S.R.fish.follow, 0, 9000); await wait(500); await q.shot('legend-follow'); await run(S => { S.R.mouseDown = true; });
    await until(S => !!S.R.cinematic, 0, 30000); await run(S => { S.R.mouseDown = false; }); await wait(1500); await q.shot('legend-burp'); const t = await talk(); expect(t).toContain('Then it looks at you'); expect(await last()).toBe(2);
  });
  it('Mick shows you his notebook, and shuts it when you ask who drew the good one', async () => { await at(25, 10); const t = await mick(0); expect(t).toContain('Mick shuts the book'); await shut(); expect(await run(S => S.R.storyMarks().some(m => m[0] === '📓'))).toBe(true); });
});
describe('the deep pool (day 41)', () => {
  it('without a boat, Mick rows you there', async () => { await at(41, 9); await run((S, G) => { G.own = {}; }); await use('bait'); await until(S => S.R.panel === 'choice'); await wait(400); await page.click('#panel [data-a="choose"][data-id="0"]'); expect(await talk()).toContain('CRUNCH'); await wait(1900); expect(await run((S, G) => Math.hypot(G.p.x - S.AT.pool.x, G.p.z - S.AT.pool.z) < 30 && S.heightAt(G.p.x, G.p.z) > 0.2)).toBe(true); await run((S, G) => { G.own = { kayak: 1 }; }); });
  it('a lure that swims on top only makes her roll over', async () => { const A = await run(S => [S.AT.pool.x, S.AT.pool.z]); await cast(A, 'minnow'); await until(S => S.R.fish && S.R.fish.boiled, 0, 12000); expect(await last()).toBe(2); await run(S => S.stopFishing()); });
  it('one that dives hooks her; she fights, then goes round a snag', async () => {
    const A = await run(S => [S.AT.pool.x, S.AT.pool.z]); await cast(A, 'diver'); await until(S => S.R.fish && S.R.fish.phase === 'fight', 0, 9000); await fightOn(); await wait(2500); await q.shot('legend-pool'); await until(S => S.R.panel === 'dialog', 0, 25000); expect(await talk()).toContain('You nearly had him'); expect(await last()).toBe(3); expect(await run((S, G) => G.box.lures.diver)).toBe(8);
  });
  it('an old lure with a T on it hangs on a branch there', async () => { await use('tlure'); await q.shot('legend-lure').catch(() => {}); expect(await talk()).toContain('T'); await run((S, G) => { delete G.story.is.clue; }); });
});
it('nothing went wrong', async () => { expect(await q.clean()).toEqual(CLEAN); });
