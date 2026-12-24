// The comps after the Creek Cup, the first flood with Scout's secret shop, and Jo's marlin.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, panel, talk, use, at, story;
beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story } = teller(q)); await q.begin();
  await run((S, G) => { S.R.noStory = false; G.day = 34; const s = G.story; Object.assign(s.is, { bottle: 8, mags: 8, pearls: 9, scout: 6, kai: 14, cup: 16, net: 3, rod: 1, turtle: 20, line: 21, turtlesick: 20 }); s.at.comps = [1, 16]; s.at.ranger = [2, 20]; s.cup = { fish: [], in: 1, place: 2, points: 9 }; }); });
afterAll(() => q && q.close());
const catches = (id, cm, n, x, z) => run((S, G, a) => { for (let i = 0; i < a.n; i++) S.R.onFish('free', { id: a.id, cm: a.cm, from: { x: a.x, z: a.z } }); }, { id, cm, n, x, z });

describe('the comps', () => {
  it('day 35: a sign for the Mangrove Classic', async () => { await at(35, 10); await use('cup'); await wait(300); await q.shot('mid-sign'); expect(await run((S, G) => !!G.story.notes.c2)).toBe(true); });
  it('day 37: Kai is drifting on purpose. Jo can fetch him', async () => {
    await at(37, 8); await use('cup'); expect(await talk()).toContain('Catch jacks, javelin fish'); await catches('jack', 45, 4, -480, 40); await catches('barra', 80, 1, -480, 40); expect((await story()).comps.c2.fish.length).toBe(4);
    await run((S, G) => { G.hour = 10; G.boat = null; S.setBoat('tinny'); G.p.x = G.boat.x; G.p.z = G.boat.z; S.getIn(); const b = S.R.boat.b; b.x = G.boat.x = -345; b.z = G.boat.z = 124; b.yaw = 0.9; }); await wait(1300); await q.shot('mid-drift'); await run(S => S.POIS.find(o => o.id === 'kaidrift').act()); expect(await talk(0)).toContain('on PURPOSE'); await until(S => S.R.panel === 'dialog', 0, 9000); expect(await talk()).toContain('You\'re all right, you know'); await wait(400); expect((await story()).is.towby).toBe(1);
  }, 240000);
  it('the weigh-in, with Kai back at the table', async () => { await run(S => S.leaveBoat()); await at(37, 16.2); await use('cup'); await wait(400); await q.shot('mid-weigh'); expect(await talk()).toMatch(/the Mayor.*First place: (Sam|Kai)/s); expect((await story()).at.comps).toEqual([2, 37]); }, 240000);
  it('day 58: 57 centimetres', async () => {
    await at(58, 8); await use('cup'); expect(await talk()).toContain('I have a ruler'); await catches('barra', 66, 3, -480, 40); await at(58, 16.2); await use('cup'); const t = await talk(1); expect(t).toMatch(/Kai knows that you saw.*only 57! I squeezed it.*ever seen shrink.*with \d+/s); const s = await story(); expect([s.is.squeezed, s.at.comps[0]]).toEqual([2, 3]); await at(59, 10); await use('kai'); expect(await talk()).toContain('can you teach me how you fish?');
  }, 240000);
  it('day 76 to 79: a boat with two seats', async () => {
    await at(76, 10); await use('kai'); expect(await talk()).toMatch(/don't have a partner yet.*YES/s); await at(79, 7); await use('cup'); await talk(0); await wait(300); await run((S, G) => { G.p.x = G.boat.x; G.p.z = G.boat.z; S.getIn(); const b = S.R.boat.b; b.x = G.boat.x = 430; b.z = G.boat.z = 108; b.yaw = 0.4; }); await wait(1200); await q.shot('mid-pair');
    expect(await run((S, G) => { const k = S.STORY_THINGS.kai.g; return Math.hypot(k.position.x - G.boat.x, k.position.z - G.boat.z) < 2 && k.visible; })).toBe(true); await run((S, G) => { for (let i = 0; i < 5; i++) S.R.onFish('free', { id: ['coraltrout', 'sweetlip'][i % 2], cm: 50, from: { x: G.boat.x, z: G.boat.z } }); }); await until(S => !!S.R.panel, 0, 9000); expect(await talk()).toContain('sea cucumber'); await run(S => S.leaveBoat()); await at(79, 16.1); await use('cup'); const t = await talk(); expect(t).toMatch(/Ray and Mags/); await until(S => !!S.R.panel, 0, 6000); expect(await talk()).toContain('best comp ever'); expect((await story()).at.comps).toEqual([4, 79]);
  }, 240000);
  it('without a boat, Kai takes you to the island', async () => { await run((S, G) => { G.boat = null; S.placeBoat(); const s = G.story; G.day = 78; s.at.comps = [3, 58]; delete s.comps.c4; delete s.is.done_c4; }); await at(79, 7); await use('cup'); await talk(); await until((S, G) => G.story.trip === 'reefday' && !S.R.cinematic, 0, 9000); await wait(1500); await q.shot('mid-kaiboat'); expect(await run((S, G) => [S.spotAt(G.p.x + 14, G.p.z), S.R.swim])).toEqual(['reef', false]); await use('tripboat'); await until((S, G) => !G.story.trip && !S.R.cinematic, 0, 9000); }, 240000);
});
describe('the first flood', () => {
  it('day 73: thunder, paw prints, and a loft full of socks', async () => {
    await run((S, G) => { G.day = 72; }); await at(73, 14); await run((S, G) => { const d = S.SCOUT; G.p.x = d.x + 3; G.p.z = d.z; }); await until((S, G) => G.story.is.bolt && S.R.panel, 0, 9000); expect(await talk()).toContain('paw prints in the mud'); await wait(1200); await run((S, G) => { G.p.x = -225.5; G.p.z = 236; G.p.yaw = -2; G.p.pitch = -0.35; }); await wait(1300); await q.shot('mid-prints'); await run((S, G) => { G.p.x = -216.5; G.p.z = 241.5; }); await wait(1300); await use('loft'); await until(S => S.R.panel === 'dialog', 0, 9000); await wait(1200); await q.shot('mid-stash'); expect(await talk()).toMatch(/eleven socks.*until the rain stops/s); await until((S, G) => G.story.is.stash && !S.R.cinematic, 0, 9000); await wait(400); expect(await run(S => [S.SCOUT.loft, S.R.panel])).toEqual([null, null]); await q.shot('mid-stashout');
  }, 240000);
  it('ignored, he comes home by himself', async () => { await run((S, G) => { const s = G.story; delete s.is.stash; s.is.bolt = 73; }); await at(75, 9); await until(S => !!S.R.panel, 0, 9000); expect(await talk()).toContain('Scout came home in the night, all by himself'); expect(await run(S => S.SCOUT.loft)).toBeNull(); }, 240000);
});
describe('Jo\'s marlin', () => {
  it('day 81: she sits in your boat, and tells you something', async () => {
    await run((S, G) => { G.own.console = 1; G.own.mo = G.own.mo || {}; S.setBoat('console'); G.boat.hp = 60; G.boat.fuel = 90; S.placeBoat(); }); await at(81, 9); await use('coop'); expect(await talk(0)).toMatch(/rod as big as a flagpole.*giant fish with a sword on its nose/s); await wait(1300);
    await run((S, G) => { G.p.x = G.boat.x; G.p.z = G.boat.z; S.getIn(); const b = S.R.boat.b; b.x = G.boat.x = 905; b.z = G.boat.z = 260; }); await until(S => !!S.R.panel, 0, 9000); await q.shot('mid-jo'); expect(await talk(0)).toMatch(/So I cut the line.*Don't you dare/s);
  }, 240000);
  it('the reel screams, you fight it, and she lets it go', async () => {
    await run((S, G) => { S.FRIENDS_NOW.out = 99; }); await until(S => !!S.R.panel, 0, 9000); await talk(); await until(S => S.R.fish && S.R.fish.id === 'marlin'); const was = await run((S, G) => S.FRIENDS_NOW.keep); await run(S => { S.R.fish.click = true; }); await until(S => S.R.fish && S.R.fish.phase === 'fight'); await wait(700); await q.shot('mid-marlin'); expect(await run((S, G) => G.tackle.line)).toBe('game');
    await run(S => { S.R.fish.fight.left = 0; S.R.fish.fight.end = 'land'; }); await until(S => S.R.fish && S.R.fish.phase === 'show', 0, 20000); await wait(1000); await page.keyboard.press('KeyR'); await until(S => !!S.R.panel, 0, 9000); await q.shot('mid-jogo'); expect(await talk()).toMatch(/The one I lost was bigger.*It wasn't/s); expect(await run((S, G) => [G.tackle.line, G.tackle.lure])).toEqual([was.line, was.lure]); expect((await story()).is.jofish).toBe(81);
  }, 240000);
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
