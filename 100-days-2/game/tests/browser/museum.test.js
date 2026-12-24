// The museum's big room, played the way a player does it: walk in, look at things, and Mags is pleased.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';
import { teller } from './story-helper.js';

let q, page, run, until, talk;
/** stand at x, z in the room's own directions, and look at tx, tz, ty metres above the floor */
const stand = (x, z, tx, tz, ty = 1.6) => run((S, G, [x, z, tx, tz, ty]) => { const a = S.inRoom(x, z), b = S.inRoom(tx, tz), p = G.p; p.x = a.x; p.z = a.z; p.y = S.MUSEUM_NOW.y + 0.02; p.vy = 0; p.yaw = Math.atan2(a.x - b.x, a.z - b.z); p.pitch = Math.atan2(ty - 1.62, Math.hypot(a.x - b.x, a.z - b.z)); }, [x, z, tx, tz, ty]);
const at = hour => run((S, G, hour) => { S.R.noStory = true; G.day = 12; G.hour = hour; G.weather = 'clear'; G.weatherHrs = 99; }, hour);
const close = async () => { await wait(380);   /* a panel does not listen for the first third of a second */ await page.click('#panel [data-a="next"]'); await until(S => !S.R.panel && S.R.t - S.R.closedAt > 0.3);   /* nor does E, for a moment after */ };
beforeAll(async () => { q = await player(); ({ page, run } = q); ({ until, talk } = teller(q)); await q.begin(); });
afterAll(() => q && q.close());

describe('the big room', () => {
  it('shut at night: the door is shut, and it says when it opens', async () => {
    await at(20); await stand(0, 7, 0, 5, 1.2); await wait(1500); expect(await run((S, G) => [S.MUSEUM_NOW.box.off, S.MUSEUM_NOW.k])).toEqual([false, 0]); await page.keyboard.press('KeyE'); await until(() => /opens at 9/.test(document.body.textContent));
  }, 240000);
  it('open by day: you walk in from the street, up the ramp, without a jump', async () => {
    await at(11); await run((S, G) => { const a = S.inRoom(0, 9.5); G.p.x = a.x; G.p.z = a.z; G.p.y = S.heightAt(a.x, a.z); G.p.yaw = Math.PI / 2; G.p.pitch = 0; }); await wait(2500); await q.shot('museum-street'); expect(await run(S => S.NODES.filter(n => n.x > -242 && n.x < -229.5 && n.z > 259.9 && n.z < 268.1).map(n => [n.t || n.kind, +n.x.toFixed(1), +n.z.toFixed(1)]))).toEqual([]);
    await page.keyboard.down('KeyW'); try { await until((S, G) => S.isIn(G.p.x, G.p.z, 0.9), 0, 30000); } finally { await page.keyboard.up('KeyW'); } const r = await run((S, G) => [G.p.y - S.MUSEUM_NOW.y, !!S.R.indoors, !!S.R.sheltered]); expect(Math.abs(r[0])).toBeLessThan(0.05); expect(r.slice(1)).toEqual([true, true]);
  }, 240000);
  it('the pictures of each wall', async () => { for (const [n, ...a] of [['door', 0, 4.4, 0, 0, 1.3], ['back', 0, -2.75, 0, -4.9, 1.8], ['first', 2.2, 2.4, -3.8, 1.2], ['first2', 2.0, -0.8, -3.8, -2.4], ['right', -2.2, 2.4, 3.8, 1.2], ['right2', -2.0, -0.8, 3.8, -2.4], ['posters', 0, 1.2, 0, 4.9], ['case', 0, -0.7, 0, -1.9, 0.9], ['anchors', -2.6, -2.7, -1.9, -4.15, 0.6], ['lens', 2.3, -2.7, 1.72, -4.3, 0.9], ['suit', 0.5, 3.7, 0, 2.1, 1.1], ['cannon', -2.4, 1.2, -0.9, 0.4, 0.5], ['shells', 2.0, 1.2, 0.95, 0.4, 0.8], ['country', -2.4, 2.3, -3.8, 2.3]]) { await stand(...a); await wait(700); await q.shot('museum-' + n); } }, 240000);
  it('walk up to anything, press E, and read about it', async () => {
    const spots = await run(S => Object.entries(S.MUSEUM_SHOW).map(([id, q]) => [id, ...q.at, q.up, q.turn, q.kind, q.t])), D = [[0, 1], [1, 0], [0, -1], [-1, 0]], wrong = [];
    for (const [id, x, z, up, turn, kind, t] of spots) { const flat = kind !== 'thing' || id === 'saw', d = flat ? D[turn || 0] : { wren: [0, 0.75], anchors: [-0.35, 0.9], lens: [0.35, 0.9], cannon: [-0.95, 0.3], shells: [0.8, 0.3], helmet: [0.2, 1] }[id], far = id === 'saw' ? 1.9 : 1.6, a = [x + d[0] * far, z + d[1] * far]; await stand(a[0], a[1], x, z, up); try { await until((S, G, id) => S.R.target && S.R.target.kind === 'poi' && S.R.target.ref.id === 'museum_' + id, id, 8000); await page.keyboard.press('KeyE'); await until(S => !!S.R.panel, 0, 8000); } catch { wrong.push(id + ': nothing. ' + JSON.stringify(await run((S, G) => [S.R.panel, S.R.target && (S.R.target.ref.id || S.R.target.ref.t), G.p.x, G.p.z]))); continue; } const got = await page.$eval('#panel h2', e => e.textContent); if (got !== t) wrong.push(id + ': ' + got); const tall = await page.evaluate(() => { const a = document.querySelector('#panel h2').getBoundingClientRect(), b = document.querySelector('#panel [data-a="next"]').getBoundingClientRect(); return a.top < 0 || b.bottom > innerHeight ? [a.top, b.bottom].map(Math.round) : null; }); if (tall) wrong.push(id + ': does not fit the screen, ' + tall); if (['sawfish', 'guyu', 'country', 'home', 'first'].includes(id)) await q.shot('museum-read-' + id); if (Object.keys(await run((S, G) => G.museum.seen)).length < spots.length) await close(); }
    expect(wrong).toEqual([]);
  }, 240000);
  it('that was everything: Mags is delighted, once', async () => {
    const xp = await run((S, G) => [G.p.level, G.p.xp]); await wait(380); await page.click('#panel [data-a="next"]'); await until(S => S.R.panel === 'dialog'); expect(await talk()).toMatch(/looked at EVERYTHING/); expect(await run((S, G) => [G.p.level, G.p.xp])).not.toEqual(xp);
    await stand(0, -0.7, 0, -1.9, 1); await wait(250); await page.keyboard.press('KeyE'); await until(S => !!S.R.panel); expect(await page.$eval('#panel', e => e.textContent)).toMatch(/case is empty.*looked at everything/s); await close(); await wait(400); expect(await run(S => S.R.panel)).toBe(null);
  }, 240000);
  it('the case fills up with the story', async () => { await run((S, G) => { G.story.is.spoon = 20; G.story.is.pudding = 84; G.story.is.card = 1; }); await wait(300); expect(await run(S => S.MUSEUM_NOW.was)).toBe('all'); await q.shot('museum-case-full'); await page.keyboard.press('KeyE'); await until(S => !!S.R.panel); expect(await page.$eval('#panel', e => e.textContent)).toContain('Finch rang the bell'); await close(); await run((S, G) => { delete G.story.is.spoon; delete G.story.is.pudding; delete G.story.is.card; }); }, 240000);
  it('it never shuts you in, and it shuts when you have gone', async () => { await at(20); await wait(1200); expect(await run(S => S.MUSEUM_NOW.box.off)).toBe(true); await stand(0, 8.5, 0, 5); await wait(1500); expect(await run(S => [S.MUSEUM_NOW.box.off, S.MUSEUM_NOW.k])).toEqual([false, 0]); }, 240000);
  it('Scout never gets shut in, and nobody can build in the room', async () => {
    await at(11); await stand(0, -0.7, 0, -1.9, 1); await run((S, G) => { G.story.is.scout = 6; const a = S.inRoom(2.6, -3); S.moveScout(a); }); await wait(500); const spot = () => run(S => S.isIn(S.SCOUT.x, S.SCOUT.z, 0)); expect(await spot()).toBe(true);
    await run((S, G) => { G.inv.log = G.inv.stick = G.inv.leaf = G.inv.rope = G.inv.fibre = G.inv.stone = 60; S.startBuild('campfire'); }); await stand(-2.2, 1.6, -2.2, -1, 0); await wait(700); const b = await run(S => [S.R.build.ok, S.R.build.why]); expect(b[0]).toBe(false); expect(b[1]).toMatch(/museum is here/); await run(S => S.cancelBuild());
    await stand(0, 9.5, 0, 5); await until(S => !S.isIn(S.SCOUT.x, S.SCOUT.z, 0));
  }, 240000);
});
describe('an old camp where the room now stands', () => {
  it('has moved, with everything in it, and you are told once', async () => {
    await run((S, G) => { G.hour = 11; const put = (k, x, z, d = {}, r = 0) => { const s = { k, x, z, y: S.heightAt(x, z), ry: r ? Math.PI / 2 : 0, r, d, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); }; put('floor', -235.5, 262.5); put('floor', -235.5, 265.5); put('wall', -237, 262.5, {}, 1); put('roof', -235.5, 262.5); put('chest', -235.2, 265.2, { items: { stick: 7 } }); put('shelter', -231.5, 267.5); put('campfire', -228.5, 262.5, { fuel: 3, lit: true });
      S.saveGame(); }); await q.reload(); await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started, { timeout: 20000 }); await until(S => S.R.panel === 'msg'); expect(await page.$eval('#panel', e => e.textContent)).toMatch(/carry your camp/); await close();
    const r = await run((S, G) => ({ n: G.structures.length, bad: G.structures.filter(s => S.inWay(s.x, s.z)).map(s => s.k), items: G.structures.find(s => s.k === 'chest').d.items, fire: (f => [f.x, f.z])(G.structures.find(s => s.k === 'campfire')), high: G.structures.filter(s => s.k !== 'roof' && Math.abs(s.y - S.heightAt(s.x, s.z)) > 0.9).map(s => s.k), on: S.MUSEUM_NOW.on, bed: G.structures.map(s => [s.k, s.x, s.z]) })); expect(r.n).toBe(7); expect(r.bad).toEqual([]); expect(r.items).toEqual({ stick: 7 }); expect(r.high).toEqual([]); expect(r.on).toBe(true);
    await run((S, G) => { const s = G.structures.find(s => s.k === 'floor'), p = G.p; p.x = s.x - 7; p.z = s.z + 5; p.y = S.R.ground = S.heightAt(p.x, p.z); p.yaw = Math.atan2(p.x - s.x, p.z - s.z); p.pitch = 0; }); await wait(900); await q.shot('museum-moved-camp');
    await q.reload(); await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started, { timeout: 20000 }); await wait(1500); expect(await run(S => S.R.panel)).toBe(null); expect(await run((S, G) => G.structures.map(s => [s.k, s.x, s.z]))).toEqual(r.bed);
  }, 240000);
});
it('no errors, and game 1 untouched', async () => { expect(await q.clean()).toEqual(CLEAN); });

describe('on a phone', () => {
  let p; beforeAll(async () => { p = await player({ touch: true, width: 844, height: 390 }); await p.begin(); }); afterAll(() => p && p.close());
  it('every sign fits, or scrolls, and its button can be pressed', async () => {
    const ids = await p.run(S => Object.keys(S.MUSEUM_SHOW)), wrong = [];
    for (const id of ids) {
      await p.run((S, G, id) => { while (S.R.panel) S.closePanel(); G.museum = undefined; S.lookMuseum(id); }, id); await p.page.waitForFunction(() => document.getElementById('panelBox').getAnimations().every(a => a.playState === 'finished'), { timeout: 8000 }); await wait(60);   // (it slides up as it opens)
      if (id === 'home' || id === 'country') await p.shot('museum-phone-' + id);
      const r = await p.page.evaluate(() => { const box = document.getElementById('panelBox'), a = box.getBoundingClientRect(), b = box.querySelector('[data-a="next"]'); b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(), on = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2), scrolls = box.scrollHeight <= box.clientHeight + 1 || /auto|scroll/.test(getComputedStyle(box).overflowY); return { inside: a.top >= 0 && a.bottom <= innerHeight && a.left >= 0 && a.right <= innerWidth, scrolls, press: b === on || b.contains(on), wide: box.scrollWidth <= box.clientWidth + 1 }; });
      if (Object.values(r).includes(false)) wrong.push(id + ' ' + JSON.stringify(r));
    }
    expect(wrong).toEqual([]);
  }, 120000);
  it('no errors, and game 1 untouched', async () => { expect(await p.clean()).toEqual(CLEAN); });
});
