// A test Chrome with a throwaway profile, so no real save is touched. puppeteer-core is the one game 1 already uses.
import puppeteer from 'puppeteer-core';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean);
export const wait = ms => new Promise(r => setTimeout(r, ms));
export async function chrome() {
  const executablePath = CHROME.find(p => existsSync(p)); if (!executablePath) throw new Error('No Chrome or Edge found. Set CHROME_PATH.');
  const userDataDir = mkdtempSync(join(tmpdir(), 'days2-web-'));
  const browser = await puppeteer.launch({ executablePath, userDataDir, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars', '--enable-gpu', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] });
  return { browser, close: async () => { await browser.close(); try { rmSync(userDataDir, { recursive: true, force: true }); } catch { } } };
}
export const WIDE = { width: 1280, height: 720, deviceScaleFactor: 1 };
export const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, SIDEWAYS = { ...PHONE, width: 844, height: 390, isLandscape: true };
/** the game's settings: drag to look (no pointer lock), no sound, this graphics level */
export const settings = quality => JSON.stringify({ sens: 1, vol: 0, music: false, quality, drag: true, gfxV: 2, gfxManual: true });
/** wait for the game's title */
export const title = page => page.waitForFunction(() => { const l = document.getElementById('loading'), t = document.getElementById('title'); if (/went wrong|can't show|did not load/.test(l.textContent)) throw new Error(l.textContent); return t.style.display === '' && l.style.display === 'none'; }, { timeout: 180000, polling: 200 });
export const begin = async page => { await page.click('#tNew'); await page.click('#iSkip'); await page.waitForFunction(() => window.__days2.R.started); await wait(500); };
