// The cyclone, played the way a player does it: the swirl, the meeting, the jobs, the night in the hall, the wind, the main
// street by boat and the clean-up. First for somebody who has finished every story, then for somebody who has done nothing.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, panel, talk, use, at, story, goal;
const pick = async id => { await wait(380); await page.click(`#panel [data-a="choose"][data-id="${id}"]`); }, dialog = ms => until(S => S.R.panel === 'dialog', 0, ms || 20000), free = (ms = 20000) => until(S => !S.R.cinematic && !S.R.panel && !S.CYCLONE_NOW.busy, 0, ms);
const walk = (x, z, yaw = 0) => run((S, G, a) => { G.p.x = a[0]; G.p.z = a[1]; G.p.y = 9; G.p.y = S.R.ground = S.groundAt(a[0], a[1]); G.p.yaw = a[2]; G.p.vy = 0; }, [x, z, yaw]);
const stage = () => run(S => S.stormStage());

describe('for somebody who has done nothing', () => {
  beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story, goal } = teller(q)); await q.begin(); await run((S, G) => { S.R.noStory = false; G.day = 89; }); });
  afterAll(() => q && q.close());
  it('day 90: Ray has a swirl on his map', async () => { await at(90, 9); await use('ranger'); let t = await talk(); if (!/weather map/.test(t)) { await use('ranger'); t = await talk(); } expect(t).toMatch(/That's a cyclone.*It's called Nigel/); expect((await story()).notes.swirl).toBe(90); });
  it('you can miss the meeting: the town gets a name, and nobody minds', async () => { await at(92, 9); const s = await story(); expect(s.town).toBe('Sandfly Landing'); expect(await run((S, G) => G.weather)).toBe('rain'); });
  it('at seven Ray comes for you, wherever you are, and Jo talks Mick home', async () => {
    await run((S, G) => { G.hour = 18.97; }); await walk(-60, 330); await dialog(); expect(await talk()).toMatch(/three raincoats/); await dialog(); const a = await talk(); expect(a).toMatch(/Where's Mick/); if (!/red post/.test(a)) { await dialog(); expect(await talk()).toMatch(/red post.*count to sixty/); } await dialog(); expect(await talk()).toMatch(/notebook.*Your bed is the blue one/); await free();
    expect(await stage()).toBe(2); expect((await story()).is.mickhow).toBe(3); const h = await run((S, G) => G.hour); await wait(2500); expect(await run((S, G) => G.hour)).toBe(h);   // (the clock waits)
    const r = await run((S, G) => [S.inTheHall(), S.R.sheltered, S.R.rain.visible, S.TOWNSFOLK.folk.bait.g.position.y > 3]); expect(r).toEqual([true, true, false, true]);
  });
  it('nobody can walk out, and an old save starts you in the hall again', async () => {
    await run((S, G) => { const p = S.inHall(0, 4); G.p.x = p.x; G.p.z = p.z; G.p.yaw = -Math.PI / 2; }); await page.keyboard.down('KeyW'); await wait(1200); await page.keyboard.up('KeyW'); expect(await run(S => S.inTheHall())).toBe(true); await use('halldoor'); expect(await talk()).toMatch(/too dangerous outside/);
  });
  it('closing the game in the middle of the night: you are still in the hall, with everybody', async () => {
    await run(S => { while (S.R.panel) S.closePanel(); S.saveGame(); }); await q.reload(); await run(S => { S.R.noStory = false; }); await page.click('#tContinue'); await until(S => S.R.started); await wait(2500); await free(); expect(await run((S, G) => [G.day, S.stormStage(), S.inTheHall(), !!S.CYCLONE_NOW.kai])).toEqual([92, 2, true, true]);
  }, 180000);
  it('two nights, and then the street by boat', async () => {
    await use('bluebed'); await dialog(); expect(await talk()).toMatch(/Cyclone Nigel is here/); expect(await run((S, G) => [G.day, S.stormStage()])).toEqual([93, 3]); await use('bluebed'); await dialog(); expect(await talk()).toMatch(/The street is a river/); /* and in the middle of the ride: it starts again */ await until(S => !!S.CYCLONE_NOW.ride && !S.R.panel && !S.R.cinematic); await wait(1500); await run(S => { while (S.R.panel) S.closePanel(); S.saveGame(); }); await q.reload(); await run(S => { S.R.noStory = false; }); await page.click('#tContinue'); await until(S => S.R.started); await dialog(30000); await talk(); await until(S => !!S.CYCLONE_NOW.ride);
    const said = []; for (let i = 0; i < 6; i++) { await dialog(40000); const t = await talk(); said.push(t); if (/creeks will be brown/.test(t)) break; } const all = said.join(' | '); expect(all).toMatch(/need a boat to get in.*My shed is fine.*museum is DRY.*Good morning, Trevor.*all safe/); await free(); expect(await run((S, G) => [G.day, S.stormStage(), S.R.flood, !!S.R.ride, G.hour >= 12])).toEqual([94, 0, 0, false, true]);
  }, 300000);
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});

describe('for somebody who has done everything', () => {
  beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story, goal } = teller(q)); await q.begin();
    await run((S, G) => { S.R.noStory = false; G.day = 89; const s = G.story; for (const k of ['jeanwon', 'pudding', 'launched', 'letter', 'jofish', 'nest', 'net', 'scout', 'kai', 'cup', 'turtle', 'line', 'done_c4', 'mags', 'log', 'jim', 'mick']) s.is[k] = 80; s.at.ranger = [6, 89]; s.at.legend = [5, 86]; s.at.wreck = [6, 83]; s.at.boat = [6, 70]; s.at.comps = [4, 79]; s.turtle = 'Biscuit'; s.boat.name = 'Second Wind'; G.own.tinny = 1; S.setBoat('tinny'); }); });
  afterAll(() => q && q.close());
  it('day 91: the meeting, and you name the town', async () => {
    await at(91, 8); expect(await goal()).toMatch(/Meeting at the hall/); await walk(-256, 252, Math.PI / 2); await wait(900); await q.shot('end-hall'); await walk(-263, 250, Math.PI / 2); await dialog(); await wait(700); await q.shot('end-meeting'); expect(await talk(1)).toMatch(/Boats go up the creek.*name to be decided.*Our town is called Soggy Point/); await dialog(); expect(await talk()).toMatch(/Do as many jobs as you can/); await free(); expect((await story()).town).toBe('Soggy Point');
    await walk(-219.5, 268, Math.PI); await run((S, G) => { const p = G.p; p.yaw = 0; p.pitch = 0.05; }); await wait(600); await q.shot('end-sign');
  }, 240000);
  it('the jobs, your boat, and Kai with a rope', async () => {
    expect(await goal()).toMatch(/Jobs to do: 10/); for (const id of ['sand0', 'sand2', 'water0', 'shut0', 'shut1']) await use(id); expect(await run((S, G) => S.leftNow())).toBe(5); await walk(-222, 226, Math.PI / 2 + 0.3); await wait(400); await q.shot('end-bags'); await walk(-254.5, 250, Math.PI / 2 + 0.25); await wait(400); await q.shot('end-drums');
    await run((S, G) => { S.setBoat('tinny', { x: -365, z: -52, yaw: 0 }); G.boat.in = true; S.placeBoat(); }); await until(S => S.R.target && S.R.target.ref && S.R.target.ref.id === 'tie'); await wait(200); await page.keyboard.press('KeyE'); await dialog(); expect(await talk()).toMatch(/four big mangrove trees/); await free(); expect((await story()).storm.tied).toBe(91);
    await at(92, 8); await walk(-222, 238); await dialog(); expect(await talk()).toMatch(/I came to help you get ready/); await free(); expect((await story()).storm.kai).toBe(92); for (const k of ['sand1', 'water1', 'water2', 'shut2']) if (!(await story()).storm.jobs[k]) await use(k); expect((await story()).is.allready).toBe(92);
  }, 240000);
  it('the hall by yourself, the bend, and the bell', async () => {
    await walk(-222, 246); await at(92, 17.2); expect(await goal()).toMatch(/Go to the hall NOW/); await walk(-263, 250, Math.PI / 2); await dialog(); await wait(800); await q.shot('end-night'); let t = await talk(); for (let i = 0; i < 3 && !/ten minutes/.test(t); i++) { await dialog(); t += await talk(); } expect(t).toMatch(/behind the big log.*he could HEAR us/); await until(S => !!S.CYCLONE_NOW.bell && !S.R.cinematic); await wait(800);
    for (let i = 0; i < 12 && !(await run(S => S.CYCLONE_NOW.bell.done)); i++) { if (i === 5) { await wait(600); await q.shot('end-bell'); } await use('bell'); await wait(450); } await dialog(); await q.shot('end-light'); expect(await talk()).toMatch(/Who is ringing that/); await dialog(); expect(await talk()).toMatch(/pages that Tess wrote.*blue one/); await free(); expect((await story()).is.mickhow).toBe(1);
  }, 240000);
  it('everybody has something to say', async () => {
    const want = { ranger: /sixty people here/, coop: /four cyclones/, shed: /212 nails/, museum: /one box/, bait: /behind the rocks/, kai: /five aces/, hallvet: /eleven socks/ }; for (const id in want) { await use(id); expect(await talk()).toMatch(want[id]); await wait(200); } await run((S, G) => { const p = S.inHall(1.4, 4.2); G.p.x = p.x; G.p.z = p.z; G.p.yaw = Math.PI / 2 - 0.1; G.p.pitch = -0.12; }); await wait(500); await q.shot('end-inside'); await use('hallwindow'); await talk(); await use('pelican'); expect(await talk()).toMatch(/somebody's hat/);
    await run((S, G) => { const p = S.inHall(4, 3); G.p.x = p.x; G.p.z = p.z; G.p.yaw = Math.PI / 2 - 0.75; G.p.pitch = -0.12; }); await wait(400); await q.shot('end-inside2');
  }, 240000);
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});

// (the same player, from the second night: its own describe, so the parts can run side by side)
describe('the ride and the street', () => {
  beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, panel, talk, use, at, story, goal } = teller(q)); await q.begin();
    await run((S, G) => { S.R.noStory = false; G.day = 89; const s = G.story; for (const k of ['jeanwon', 'pudding', 'launched', 'letter', 'jofish', 'nest', 'net', 'scout', 'kai', 'cup', 'turtle', 'line', 'done_c4', 'mags', 'log', 'jim', 'mick']) s.is[k] = 80; s.at.ranger = [6, 89]; s.at.legend = [5, 86]; s.at.wreck = [6, 83]; s.at.boat = [6, 70]; s.at.comps = [4, 79]; s.turtle = 'Biscuit'; s.boat.name = 'Second Wind'; G.own.tinny = 1; S.setBoat('tinny'); s.is.meeting = 91; s.is.mickhow = 1; s.is.mickin = 92; s.town = 'Soggy Point'; G.day = 93; G.hour = 8; s.storm = { jobs: {}, tied: 91, kai: 92, junk: {}, in: 3, sky: 90 }; const p = S.inHall(0, 3.4); G.p.x = p.x; G.p.z = p.z; G.p.y = 9; }); await wait(1500); });
  afterAll(() => q && q.close());
  it('the piano, and Trevor just where you said', async () => {
    await use('bluebed'); await dialog(); await talk(); await until(S => !!S.CYCLONE_NOW.ride && !S.R.panel && !S.R.cinematic); await wait(3500); await q.shot('end-ride1'); let n = 0, all = '';
    for (let i = 0; i < 7; i++) { await dialog(40000); await wait(700); await q.shot('end-stop' + ++n); const t = await talk(); all += t; if (/creeks will be brown/.test(t)) break; if (n === 2) { await until(S => S.CYCLONE_NOW.ride && S.CYCLONE_NOW.ride.duck > 0.6, 0, 30000); await wait(500); await q.shot('end-duck'); } } expect(all).toMatch(/one piano.*How did you KNOW that/); await free(); expect(await run((S, G) => [Math.round(G.boat.x) < -210, G.boat.z > 180])).toEqual([true, true]);
  }, 300000);
  it('picking up the street', async () => {
    expect(await run((S, G) => [G.day, G.hour >= 12])).toEqual([94, true]); await wait(600); await q.shot('end-street'); expect(await goal()).toMatch(/Pick up what the wind dropped. 6/); for (let i = 0; i < 6; i++) await use('junk' + i); await dialog(); expect(await talk()).toMatch(/The street is clean again/); expect((await story()).is.clean).toBe(94);
    const g = await run((S, G) => { const f = (x, z) => S.R.goodness({ x, z }), a = [f(-758, -228), f(-240, 172)]; const d = G.day; G.day = 99; const b = [f(-758, -228), f(-240, 172)]; G.day = d; return [a[0] / b[0], a[1] / b[1]]; }); expect(g[0]).toBeLessThan(0.5); expect(g[1]).toBeGreaterThan(0.75);
  }, 240000);
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
