// Plays the built site in Chrome, on this PC only: computer and phone sizes.   node tools/check.mjs   (about 3 minutes; pictures go to shots/)
import { mkdirSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serve } from './serve.mjs';
import { chrome, WIDE, PHONE, SIDEWAYS, settings, title, begin, wait } from './chrome.mjs';

const SHOTS = join(import.meta.dirname, '..', 'shots'), DOWN = join(SHOTS, 'down'); rmSync(SHOTS, { recursive: true, force: true }); mkdirSync(DOWN, { recursive: true });
const say = (ok, t) => { console.log((ok ? 'ok    ' : 'FAIL  ') + t); if (!ok) process.exitCode = 1; };
const log = []; let broken = () => false;
const site = await serve(0, { log, broken: p => broken(p) }), HOME = `http://localhost:${site.port}/`, KEY = 'days100two_v1';
const errors = [], outside = [];
async function open(browser, view, quality = 2) {
  const page = await browser.newPage(); await page.setViewport(view);
  page.on('pageerror', e => errors.push(String(e && e.message || e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warn' && /did not load|could not be loaded/.test(m.text())) errors.push(m.text()); });
  page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(HOME)) outside.push(r.url()); }); page.on('dialog', d => d.accept());
  await page.evaluateOnNewDocument(s => { try { if (!localStorage.getItem('days100two_v1_set')) localStorage.setItem('days100two_v1_set', s); } catch { } }, settings(quality)); return page;
}
const wide = page => page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
const store = page => page.evaluate(k => localStorage.getItem(k), KEY);
const looks = async (page, what) => {
  const [w, v] = await wide(page); say(w <= v, `${what}: nothing sticks out sideways (${w} of ${v})`);
  const r = await page.evaluate(() => { const b = document.querySelector('.play').getBoundingClientRect(); return { on: b.top >= 0 && b.bottom <= innerHeight, small: [...document.querySelectorAll('p,dd,dt,a,figcaption')].filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 18).length, img: [...document.images].every(i => i.complete && i.naturalWidth) }; });
  say(r.on, `${what}: Play is on the first screen`); say(!r.small, `${what}: no text under 18 px`); say(r.img, `${what}: every picture loads`);
};

let save;
const pc = await chrome();
try {
  const page = await open(pc.browser, WIDE);
  await page.goto(HOME, { waitUntil: 'load' }); await looks(page, 'computer'); await page.screenshot({ path: join(SHOTS, 'front-pc.png'), fullPage: true });
  const t0 = Date.now(); await page.click('.play'); await page.waitForFunction(() => location.pathname === '/play/'); await title(page); say(true, `Play opens the game's title (${((Date.now() - t0) / 1000).toFixed(0)} s here)`);
  await page.screenshot({ path: join(SHOTS, 'title-pc.png') }); say(!/caspar/i.test(await page.evaluate(() => document.body.innerText)), 'the title has no name on it');
  await page.click('#tHelp'); await page.evaluate(() => document.querySelector('[data-a="about"]').click()); say(/threejs|three\.js/.test(await page.$eval('.about', e => e.textContent)) && !/caspar/i.test(await page.$eval('.about', e => e.textContent)), 'About has the credits and no name');
  await page.evaluate(() => document.querySelectorAll('.about').forEach(e => e.remove())); await page.screenshot({ path: join(SHOTS, 'help-pc.png') }); await page.reload({ waitUntil: 'load' }); await title(page);
  await begin(page); await wait(2500); await page.screenshot({ path: join(SHOTS, 'game-pc.png') });
  await page.evaluate(() => { const S = window.__days2; S.G.day = 7; S.G.money = 123; S.saveGame(); });
  log.length = 0; await page.reload({ waitUntil: 'load' }); await title(page); say(/Day 7/.test(await page.$eval('#tContinue', e => e.textContent)), 'after a reload the title offers Day 7'); say(!log.some(p => p.startsWith('/game/')), 'the second time, no piece is fetched again');
  await page.click('#tContinue'); await page.waitForFunction(() => window.__days2.R.started); say(await page.evaluate(() => window.__days2.G.money) === 123, 'and the game goes on where it stopped');

  const cdp = await page.createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: DOWN });
  await page.evaluate(() => { const b = document.createElement('button'); b.id = 'zz'; b.dataset.a = 'export'; document.body.appendChild(b); }); await wait(600); await page.evaluate(() => document.getElementById('zz').click());   // (the pause menu's own button does the same: data-a="export")
  for (let i = 0; i < 40 && !(save = readdirSync(DOWN).find(f => f.endsWith('.json'))); i++) await wait(250); say(/^100-days-2-day7-/.test(save || ''), 'Export save gives a file: ' + save); await wait(500);
  await page.close();
} finally { await pc.close(); }

const phone = await chrome();
try {
  const front = await open(phone.browser, PHONE, 1); await front.goto(HOME, { waitUntil: 'load' }); await looks(front, 'phone'); await front.screenshot({ path: join(SHOTS, 'front-phone.png'), fullPage: true });
  say(await front.evaluate(() => !!document.querySelector('dl.phone').offsetParent && !document.querySelector('dl.pc').offsetParent), 'phone: shows the thumbs, not the keys');
  await front.setViewport(SIDEWAYS); await front.reload({ waitUntil: 'load' }); await looks(front, 'phone sideways'); await front.screenshot({ path: join(SHOTS, 'front-sideways.png') });
  // the first try fails: the page says so, and Try again works
  broken = p => p.startsWith('/game/'); const quiet = errors.length;
  await front.tap('.play'); await front.waitForFunction(() => /did not load/.test((document.getElementById('loading') || {}).textContent), { timeout: 60000 }); await front.screenshot({ path: join(SHOTS, 'no-internet.png') }); say(true, 'with no internet it says so'); errors.length = quiet; broken = () => false;
  await front.tap('.again'); await title(front); say(true, 'Try again starts the game'); await front.screenshot({ path: join(SHOTS, 'title-phone.png') });
  // an old save moves in: this browser has never seen the game
  say(await store(front) === null, 'a new device has no save'); const [pick] = await Promise.all([front.waitForFileChooser(), front.tap('#tLoad')]); await pick.accept([resolve(DOWN, save)]);
  await front.waitForFunction(() => document.getElementById('tContinue')); say(/Day 7/.test(await front.$eval('#tContinue', e => e.textContent)), 'Load a save file takes the exported save');
  await front.tap('#tContinue'); await front.waitForFunction(() => window.__days2.R.started); await wait(2500); await front.screenshot({ path: join(SHOTS, 'game-phone.png') });
  say(await front.evaluate(() => window.__days2.G.money === 123 && window.__days2.R.touch === true), 'and it plays on, with the touch buttons');
} finally { await phone.close(); await site.close(); }
say(!errors.length, 'no page errors ' + [...new Set(errors)].join(' | ')); say(!outside.length, 'nothing is fetched from any other website ' + [...new Set(outside)].join(' '));
writeFileSync(join(SHOTS, 'errors.txt'), errors.join('\n'));
