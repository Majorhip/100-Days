// Mags' camera and the wildlife book in the running game (../ALIVE-PLAN.md, step 5).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, CLEAN } from './browser.js';

let q, run, page;
const wait = ms => new Promise(r => setTimeout(r, ms));
beforeAll(async () => { q = await player(); ({ run, page } = q); await q.begin(); await run((S, G) => { S.R.noCrocs = true;
  /* __near(id, far): stand so far from it, looking at it */
  window.__look = (x, y, z, far, a = 0) => { const p = G.p; p.x = x + Math.sin(a) * far; p.z = z + Math.cos(a) * far; p.y = S.R.ground = S.groundAt(p.x, p.z); p.yaw = Math.atan2(p.x - x, p.z - z); p.pitch = Math.atan2(y - p.y - 1.62, far); }; }); }, 240000);
afterAll(() => q && q.close());
const key = async k => { await page.keyboard.press(k); await wait(250); };

describe('the camera', () => {
  it('without it, V only says where to get one; from day 2 Mags lends it to you', async () => {
    await run((S, G) => { G.day = 1; G.hour = 10; G.weather = 'clear'; G.weatherHrs = 99; }); await key('KeyV'); expect(await run(S => S.R.camUp())).toBe(false);
    await run((S, G) => { G.day = 2; G.p.x = -231.2; G.p.z = 256.5; }); expect(await run(S => S.R.magsCam())).toBe(true); expect(await page.$eval('#panel', e => e.textContent)).toContain('MAGS'); for (let i = 0; i < 3; i++) await key('KeyE'); expect(await run((S, G) => [G.alive.cam, S.R.panel || null])).toEqual([2, null]);
  });
  it('V lifts it, R zooms, V puts it down; the view is as it was before', async () => {
    const f0 = await run(S => S.R.camera.fov); await key('KeyV'); const a = await run(S => [S.R.camUp(), S.R.camera.fov, document.body.classList.contains('camup')]); expect(a[0]).toBe(true); expect(a[2]).toBe(true); expect(a[1]).toBeLessThan(f0 * 0.7); await key('KeyR'); expect(await run(S => S.R.camera.fov)).toBeLessThan(a[1] * 0.7);
    await key('Escape'); expect(await run(S => [S.R.camUp(), S.R.camera.fov, S.R.panel || null])).toEqual([false, f0, null]); await key('KeyV'); await key('KeyJ'); await wait(200); expect(await run(S => [S.R.camUp(), S.R.camera.fov])).toEqual([false, f0]); await run(S => S.closePanel());
  });
  it('the Mayor, from the jetty: his picture is in the book, with a bit of XP, once', async () => {
    await run((S, G) => { G.day = 12; G.hour = 9; S.R.noAlive = true; G.p.x = -222; G.p.z = 205; }); await wait(700); await run((S, G) => { const m = S.MAYOR.g.position; __look(m.x, m.y + 0.45, m.z, 7, S.MAYOR.where === 'post' ? 0 : 1); G.p.y = S.R.ground = S.groundAt(G.p.x, G.p.z); }); await wait(500); await key('KeyV'); await wait(300);
    expect(await page.$eval('#viewer b', e => e.textContent)).toContain('Pelican'); await q.shot('camera'); const xp = await run((S, G) => G.p.xp + G.p.level * 1000); await key('KeyE'); await wait(500);
    const r = await run((S, G) => ({ p: G.alive.photos.pelican, xp: G.p.xp + G.p.level * 1000 })); expect(r.p.d).toBe(12); expect(r.p.p).toMatch(/^data:image\/jpeg;base64,/); expect(r.p.p.length).toBeLessThan(26000); expect(r.xp - xp).toBe(15); await wait(700); await key('KeyE'); await wait(400); expect(await run((S, G) => G.p.xp + G.p.level * 1000)).toBe(r.xp); await key('KeyV');
  }, 240000);
  it('every animal in the book can be framed, and what is behind a hill can\'t', async () => {
    const r = await run((S, G) => { const out = {}, p = G.p; for (const id in S.BOOK) { __look(-60, S.heightAt(-60, 300) + 0.6, 300, Math.min(12, S.BOOK[id].far * 0.6)); S.R.camera.position.set(p.x, p.y + 1.62, p.z); S.R.camera.rotation.set(p.pitch, p.yaw, 0); const v = S.inView(20, [{ id, x: -60, y: S.heightAt(-60, 300) + 0.6, z: 300 }]); out[id] = v && (v.ok || v.why); } const low = S.inView(20, [{ id: 'croc', x: -60, y: S.heightAt(-60, 300) - 3, z: 300 }]); return { out, low: low && low.why }; });
    for (const id in r.out) expect(r.out[id], id).toBe(true); expect(r.low).not.toBe('');
  });
  it('a warning from a croc puts the camera down', async () => { await key('KeyV'); expect(await run(S => S.R.camUp())).toBe(true); await run(S => S.R.camDown()); expect(await run(S => S.R.camUp())).toBe(false); });
});
describe('the book', () => {
  it('is in the journal: a card for each, a page with facts and ticks, and it fits', async () => {
    await run((S, G) => { S.R.noAlive = false; G.alive.met.croc = 3; G.alive.met['croc.warm'] = 3; S.R.jTab = 'wild'; S.openPanel('journal'); }); await wait(450); await q.shot('book'); const n = await page.$$eval('.wcard', l => l.map(e => e.textContent)); expect(n.length).toBeGreaterThanOrEqual(8); expect(n.some(t => t.includes('Pelican'))).toBe(true); expect(n.some(t => t.includes('???'))).toBe(true);
    for (const id of ['croc', 'pelican', 'turtle']) { await page.click(`.wcard[data-id="${id}"]`); await wait(350); await q.shot('book-' + id); const r = await page.$eval('#panel', e => ({ t: e.textContent, wide: e.scrollWidth - e.clientWidth, small: Math.min(...[...e.querySelectorAll('.wfacts, .wticks li, .wweek, .wwhere')].map(x => parseFloat(getComputedStyle(x).fontSize))) })); expect(r.t, id).not.toMatch(/undefined|NaN|\{name\}/); expect(r.wide).toBeLessThan(3); expect(r.small).toBeGreaterThanOrEqual(20); if (id !== 'turtle') expect(r.t).toContain('This week: '); await page.click('.wpage button'); await wait(350); }
    await run(S => S.closePanel());
  }, 240000);
  it('is still there after saving and loading, and a photo from a strange save can\'t do anything', async () => {
    const r = await run((S, G) => { S.saveGame(); const s = S.readSave(), n = JSON.stringify(s).length, P = s.alive.photos.pelican; G.alive.photos.croc = { d: 3, p: '"><script>window.__bad=1</script>' }; const h = S.bookHTML(); delete G.alive.photos.croc; return { P: !!P.p, d: P.d, cam: s.alive.cam, n, bad: h.includes('<script') }; }); expect(r.P).toBe(true); expect(r.d).toBe(12); expect(r.cam).toBe(2); expect(r.bad).toBe(false);
  });
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
