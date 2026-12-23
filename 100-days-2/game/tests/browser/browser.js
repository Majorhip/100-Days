// Opens the built game in the installed Chrome, with a throwaway profile, so no real save is ever touched.
import puppeteer from 'puppeteer-core';
import { existsSync, mkdtempSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ROOT = resolve(import.meta.dirname, '..', '..'), BUILT = process.env.BUILT || join(ROOT, 'dist', 'index.html'), GAME1 = resolve(ROOT, '..', '..');
export const SHOTS = join(ROOT, 'tests', 'shots'); mkdirSync(SHOTS, { recursive: true });
const CHROME = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
/* Windows draws with the graphics chip (d3d11). Anywhere else (a cloud machine) Chrome draws on the processor with SwiftShader, and a container
 * needs the last two. TEST_GFX is the graphics level, 1 (Low) to 4 (Ultra); TEST_SIZE is the window, such as 800x450. */
const WINDOWS = process.platform === 'win32', DRAW = WINDOWS ? ['--use-angle=d3d11', '--enable-unsafe-swiftshader'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage'];
const [WIDE, HIGH] = (/^\d+x\d+$/.test(process.env.TEST_SIZE) ? process.env.TEST_SIZE : '1200x675').split('x').map(Number), LEVEL = /^[1-4]$/.test(process.env.TEST_GFX) ? +process.env.TEST_GFX : 2;
/* Drawing on the processor takes about half a second a picture, and the game's clock moves 0.1 s a picture at most: it would crawl while the tests
 * wait in real seconds. So there the game runs in full but leaves the drawing out, except for the title, for every photograph, and when a test
 * draws a picture itself. TEST_DRAW=all draws everything; TEST_DRAW=shots leaves it out. Windows draws everything, as always. */
const SKIP = (process.env.TEST_DRAW || (WINDOWS ? 'all' : 'shots')) === 'shots';
function skipDrawing() {   // runs in the page, before the game
  const D = window.__draw = { skip: false, inFrame: false, drawn: 0 }, raf = window.requestAnimationFrame.bind(window), P = WebGL2RenderingContext.prototype;
  window.requestAnimationFrame = f => raf(t => { D.inFrame = true; try { f(t); } finally { D.inFrame = false; if (!D.skip) D.drawn++; } });
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'blitFramebuffer', 'clear']) { const was = P[n]; P[n] = function (...a) { if (!(D.skip && D.inFrame)) return was.apply(this, a); }; }
}
/** photographs draw two whole pictures first (the glow and the shadows use the one before) */
function drawForShots(page) {
  const was = page.screenshot.bind(page), skip = on => page.evaluate(on => { if (window.__draw) { window.__draw.skip = on; window.__draw.drawn = 0; } }, on);
  page.screenshot = async (...a) => { await skip(false); await page.waitForFunction(() => !window.__draw || window.__draw.drawn > 1, { timeout: 60000, polling: 30 }); try { return await was(...a); } finally { await skip(true); } };
}

export async function launch({ width = WIDE, height = HIGH, touch = false } = {}) {
  const executablePath = CHROME.find(p => existsSync(p)); if (!executablePath) throw new Error('No Chrome or Edge found. Set CHROME_PATH.');
  const userDataDir = mkdtempSync(join(tmpdir(), 'days2-test-'));
  const browser = await puppeteer.launch({ executablePath, userDataDir, headless: true, defaultViewport: { width, height, deviceScaleFactor: 1, ...(touch ? { isMobile: true, hasTouch: true, isLandscape: true } : {}) },
    args: [`--window-size=${width},${height}`, '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--enable-gpu', ...DRAW] });
  return { browser, close: async () => { await browser.close(); try { rmSync(userDataDir, { recursive: true, force: true }); } catch { } } };
}
/** drag-to-look, so no pointer lock is needed; Medium graphics that don't step down (several browsers share this
 *  PC's small graphics chip); no sound */
export const SETTINGS = JSON.stringify({ sens: 1, vol: 0, music: false, quality: LEVEL, drag: true, gfxV: 2, gfxManual: true });
/** wait for the title screen; errors collects everything that goes wrong on the page */
export async function openPage(browser, file, before, ...args) {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e && e.message || e)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warn' && /did not load|could not be loaded/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  if (before) await page.evaluateOnNewDocument(before, ...args);
  await page.goto(pathToFileURL(file).href + (browser.touchTest ? '?touch=1' : ''), { waitUntil: 'load', timeout: 120000 });
  await title(page); return { page, errors };
}
export async function title(page) {
  await page.waitForFunction(() => { const l = document.getElementById('loading'), t = document.getElementById('title'); return l && (/went wrong|can't show/.test(l.textContent) || t && t.style.display === '' && l.style.display === 'none'); }, { timeout: 180000, polling: 200 });
  const bad = await page.evaluate(() => { const l = document.getElementById('loading'); return l.style.display === 'none' ? null : l.textContent; }); if (bad) throw new Error('The game did not start: ' + bad);
  await page.evaluate(still => { if (window.__draw) window.__draw.skip = true; if (window.__days2) { window.__days2.R.noLessons = true; window.__days2.R.noStory = true; window.__days2.R.noAlive = still; } }, !!process.env.TEST_STILL);   // the lessons that stop the game and the stories are off, except in the tests about them (fishing.test.js, story.test.js, twenty.test.js)
  // TEST_STILL=1: the people and animals stay at their old fixed places (R.noAlive). The stories' tests must pass both ways.
}

/** everything game 1 keeps in the browser */
const fixture = join(GAME1, 'tests', 'fixtures', 'save-v3.json');
export const save1 = existsSync(fixture) ? readFileSync(fixture, 'utf8') : JSON.stringify({ v: 3, day: 12, hour: 9, p: { x: 0, z: 0, level: 4 }, inv: {} });
export const OLD = { stranded100_v3: save1, stranded100_v3_set: '{"quality":2}', stranded100_v3_diff: 'hard', stranded100_v3_bak1: save1, stranded100_v3_bak2: save1.replace('"day"', ' "day"'), stranded100_v3_bak3: 'x', stranded100_v3_broken: 'not even a save' };
export const wait = ms => new Promise(r => setTimeout(r, ms));

/** the game, open at its title, in a browser where game 1 has been played. Every write to storage is noted */
export async function player(how = {}) {   // how: { touch: true, width: 844, height: 390 } is a phone held sideways
  const b = await launch(how); b.browser.touchTest = !!how.touch; const { page, errors } = await openPage(b.browser, BUILT, (old, settings, skip) => {
    if (skip) new Function(skip)();
    window.__writes = [];
    if (!sessionStorage.getItem('test_ready')) { for (const k in old) localStorage.setItem(k, old[k]); localStorage.setItem('days100two_v1_set', settings); sessionStorage.setItem('stranded_new', '1'); sessionStorage.setItem('test_ready', '1'); }
    for (const f of ['setItem', 'removeItem', 'clear']) { const was = Storage.prototype[f]; Storage.prototype[f] = function (...a) { window.__writes.push(f + ' ' + (a[0] === undefined ? '' : a[0])); return was.apply(this, a); }; }
  }, OLD, SETTINGS, SKIP ? `(${skipDrawing})()` : '');
  if (SKIP) drawForShots(page);
  const writes = [], q = {
    ...b, page, errors,
    /** run fn(S, G, arg) in the game */
    run: (fn, arg) => page.evaluate(`(() => { const S = window.__days2; return (${fn})(S, S.G, ${JSON.stringify(arg)}); })()`),
    store: () => page.evaluate(() => ({ ...localStorage })),
    shot: name => page.screenshot({ path: join(SHOTS, name + '.png') }),
    keepWrites: async () => { writes.push(...await page.evaluate(() => window.__writes.splice(0))); },
    reload: async () => { await q.keepWrites(); await page.reload({ waitUntil: 'load' }); await title(page); },
    begin: async () => { await page.click('#tNew'); await page.click('#iSkip'); await page.waitForFunction(() => window.__days2.R.started); await wait(500); },
    /** the last test of each file: game 1's saves are exactly as they were, nothing ever wrote to them, no errors */
    clean: async () => {
      await q.keepWrites(); const s = await q.store();
      if (await page.evaluate(() => window.__days2.R.renderer.getContext().isContextLost())) errors.push('the graphics chip gave up during this test: run it again with fewer at once');
      return { errors: [...new Set(errors)], game1: JSON.stringify(Object.fromEntries(Object.keys(OLD).map(k => [k, s[k]]))) === JSON.stringify(OLD) && !Object.keys(s).some(k => /^stranded/.test(k) && !(k in OLD)) && await page.evaluate(() => sessionStorage.getItem('stranded_new')) === '1',
        wrote: writes.length > 0, strays: writes.filter(w => !/ days100two_/.test(w)) };
    }
  };
  return q;
}
export const CLEAN = { errors: [], game1: true, wrote: true, strays: [] };
