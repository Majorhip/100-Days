// The title screen: whatever the window's size, every button can be reached and pressed, with "How to play" open or
// shut, and with or without a saved game. The small print never lies on top of anything.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { player, wait, CLEAN } from './browser.js';

const SIZES = [[1280, 720], [1920, 1080], [1000, 600], [800, 500], [640, 900]], PHONES = [[844, 390], [667, 375], [390, 844]];
let q, page;
/** each button (and the words): scrolled to the way a player does, is all of it on the screen with nothing on top? */
const look = () => page.evaluate(() => {
  const t = document.getElementById('title'), W = innerWidth, H = innerHeight, bad = [], say = e => (e.id || e.className || e.tagName) + ' "' + e.textContent.slice(0, 18) + '"';
  const all = [...t.querySelectorAll('button, input, select, .logo, .dnote, .credit, .country')];
  for (const e of all) {
    // only a wheel or a finger: it stops at the top and at the end
    let r = e.getBoundingClientRect(); t.scrollTop += r.top + r.height / 2 - H / 2; r = e.getBoundingClientRect();
    if (r.top < 0 || r.left < 0 || r.bottom > H + 0.5 || r.right > W + 0.5) { bad.push('off the screen: ' + say(e)); continue; }
    for (const [x, y] of [[0.5, 0.5], [0.06, 0.5], [0.94, 0.5], [0.5, 0.15], [0.5, 0.85]]) { const o = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (o !== e && !e.contains(o) && !(o && o.contains(e))) { bad.push('covered: ' + say(e) + ' by ' + say(o)); break; } }
  }
  // the words lie beside each other, never on each other
  const box = [...t.children].filter(e => e.offsetHeight).map(e => [say(e), e.getBoundingClientRect()]);
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const a = box[i][1], b = box[j][1]; if (a.bottom > b.top + 1 && b.bottom > a.top + 1 && a.right > b.left + 1 && b.right > a.left + 1) bad.push(box[i][0] + ' on ' + box[j][0]); }
  t.scrollTop = 0; return { bad, n: all.length, sideways: t.scrollWidth > t.clientWidth + 1 };
});
const FINE = { bad: [], sideways: false }, fine = async (w, h, what) => { const { n, ...r } = await look(); expect(r, `${w} x ${h}, ${what}`).toEqual(FINE); return n; };
const size = async (w, h, touch) => { await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, ...(touch ? { isMobile: true, hasTouch: true, isLandscape: w > h } : {}) }); await wait(250); };
const help = on => page.evaluate(on => { if (!!document.querySelector('#tExtra .tbox') !== on) document.getElementById('tHelp').click(); }, on);
const every = async (sizes, touch, what) => { for (const [w, h] of sizes) { await size(w, h, touch); await help(false); const n = await fine(w, h, what + ', help shut'); await help(true); await wait(80); expect(await fine(w, h, what + ', help open')).toBeGreaterThan(n + 3); await help(false); } };

for (const touch of [false, true]) describe(touch ? 'on a phone' : 'on a computer', () => {
  const sizes = touch ? PHONES : SIZES, [w, h] = sizes[0];
  beforeAll(async () => { q = await player(touch ? { touch, width: w, height: h } : {}); page = q.page; });
  afterAll(() => q && q.close());
  it('a new player: everything can be reached, at every size', async () => { expect(await page.$('#tContinue')).toBeNull(); await every(sizes, touch, 'no save'); });
  it('How to play: it opens where you can read it, and shuts again', async () => {
    await size(w, h, touch); await page.click('#tHelp'); await wait(150); await q.shot('title-help' + (touch ? '-touch' : ''));
    const top = await page.evaluate(() => { const r = document.querySelector('#tExtra .tbox').getBoundingClientRect(); return [r.top, innerHeight, document.getElementById('tHelp').getBoundingClientRect().top]; }); expect(top[0]).toBeLessThan(top[1] / 2); expect(top[2], 'the button that shuts it is still there').toBeGreaterThanOrEqual(-1); expect(top[2]).toBeLessThan(top[0]);
    await page.click('#tHelp'); await wait(150); expect(await page.$('#tExtra .tbox')).toBeNull(); expect(await page.evaluate(() => document.getElementById('title').scrollTop)).toBe(0);
  });
  if (touch) it('held upright, the name is on two lines', async () => { await size(390, 844, touch); await q.shot('title-upright'); const at = await page.$$eval('.logo .l1 span', l => l.map(e => Math.round(e.getBoundingClientRect().top))); expect(at.length).toBe(2); expect(at[1]).toBeGreaterThan(at[0] + 20); await size(w, h, touch); await q.shot('title-touch'); const flat = await page.$$eval('.logo .l1 span', l => l.map(e => Math.round(e.getBoundingClientRect().top))); expect(flat[0]).toBe(flat[1]); });
  if (!touch) it('the wheel goes all the way down and back up', async () => {
    await size(1280, 720); await page.click('#tHelp'); await wait(150); await page.mouse.move(640, 300); await page.mouse.wheel({ deltaY: 5000 }); await wait(400);
    expect(await page.evaluate(() => { const t = document.getElementById('title'); return t.scrollHeight - t.clientHeight - t.scrollTop; })).toBeLessThan(2); await q.shot('title-help-end'); await page.mouse.wheel({ deltaY: -9000 }); await wait(400); expect(await page.evaluate(() => document.getElementById('title').scrollTop)).toBe(0);
  });
  it('About: a real press opens it on top, and it shuts again', async () => {
    await size(w, h, touch); await help(true); await page.click('#title [data-a="about"]'); await wait(500); await q.shot('title-about' + (touch ? '-touch' : ''));
    const about = () => page.evaluate(() => { const a = document.querySelector('#title .about'); return a && /Made for/.test(a.textContent); }); expect(await about()).toBe(true); expect(await fine(w, h, 'About open')).toBeGreaterThan(5);
    await page.click('#title [data-a="about"]'); await wait(200); expect(await about()).toBeNull(); await help(false);
  });
  if (touch) it('a finger pushes it up and down', async () => {
    await size(w, h, touch); await page.tap('#tHelp'); await wait(200); const at = () => page.evaluate(() => document.getElementById('title').scrollTop), from = await at();
    const push = async (y0, y1) => { const f = await page.touchscreen.touchStart(120, y0); for (let i = 1; i <= 8; i++) { await f.move(120, y0 + (y1 - y0) * i / 8); await wait(20); } await f.end(); await wait(600); };
    await push(330, 60); const down = await at(); expect(down).toBeGreaterThan(from + 100); await push(60, 330); expect(await at()).toBeLessThan(down - 100); await help(false);
  });
  it('with a saved game: Continue is there too, and works', async () => {
    await size(w, h, touch); await page.evaluate(() => window.scrollTo(0, 0)); await q.begin(); await q.run(S => S.saveGame()); await q.reload(); expect(await page.$('#tContinue')).not.toBeNull(); await every(sizes, touch, 'a save'); await size(w, h, touch); await q.shot('title-saved' + (touch ? '-touch' : ''));
    if (!touch) {   // a file saved while the game was still called 100 Days 2 loads, with the real button
      const dir = mkdtempSync(join(tmpdir(), 'days2-file-')), file = join(dir, '100-days-2-day9-2026-12-24.json'), s = JSON.parse(await page.evaluate(() => localStorage.getItem('days100two_v1'))); s.day = 9; writeFileSync(file, JSON.stringify(s));
      const [pick] = await Promise.all([page.waitForFileChooser(), page.click('#tLoad')]); await pick.accept([file]); await page.waitForFunction(() => /Day 9/.test((document.getElementById('tContinue') || {}).textContent), { timeout: 8000 }); rmSync(dir, { recursive: true, force: true });
    }
    await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started, { timeout: 20000 });
  });
  it('no errors, and game 1 is untouched', async () => expect(await q.clean()).toEqual(CLEAN));
});
