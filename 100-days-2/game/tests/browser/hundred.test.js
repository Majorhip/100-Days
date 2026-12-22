// All hundred days in the real game, one after the other: every day somebody talks to everybody, goes where the line at the
// top points, tries whatever is there, says yes (or no) to every question, and goes to bed the real way. It cannot fish, dive or cut a
// net, so the chapters that need those stay open: their own tests play them. This one looks for days that get stuck, stories that
// get in each other's way, and words with holes in them. About four minutes each. The log goes to tests/shots/hundred-*.txt.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { player, wait, CLEAN, SHOTS } from './browser.js';

function bot(which) {
  const S = window.__days2, R = S.R, G = () => S.G, nap = ms => new Promise(r => setTimeout(r, ms)), B = window.__hundred = { trouble: [], words: [], at: '' };
  const busy = () => R.panel || R.cinematic || R.sleeping || S.CYCLONE_NOW.busy || R.ride;
  const stand = (x, z) => { const p = G().p; p.x = x; p.z = z; p.y = 9; p.y = R.ground = S.groundAt(x, z); p.vy = 0; };
  /** press on until your hands are free */
  B.free = async (most = 45000) => {
    const t0 = performance.now(); let quiet = 0, last = '';
    while (quiet < 4) {
      if (R.panel) { const e = document.getElementById('panel'), t = e.textContent; if (t !== last) { last = t; B.words.push(t); if (/undefined|NaN|[{}]/.test(t)) B.trouble.push(B.at + ' bad words: ' + t.slice(0, 160)); } R.panelOpenT = 0; const c = [...e.querySelectorAll('[data-a="choose"]')].filter(b => !b.disabled); if (R.panel === 'choice' && c.length) c[which ? Math.min(which, c.length - 1) : 0].click(); else if (R.panelNext) R.panelNext(); else S.closePanel(); }
      quiet = busy() ? 0 : quiet + 1; await nap(30);
      if (performance.now() - t0 > most) { B.trouble.push(B.at + ' stuck: ' + JSON.stringify([R.panel, R.cinematic, R.sleeping, S.CYCLONE_NOW.busy, !!R.ride, last.slice(0, 80)])); while (R.panel) S.closePanel(); return false; }
    } return true;
  };
  const press = async o => { B.at = 'day ' + G().day + ' ' + o.id; if (o.on && !o.on()) return; const l = typeof o.label === 'function' ? o.label() : o.label; if (!l) return; stand(o.x + 1.4, o.z + 0.6); await nap(40); if (busy() || o.on && !o.on()) { await B.free(); return; } try { o.act(); } catch (e) { B.trouble.push(B.at + ' ' + e.message); } await nap(60); await B.free(); if (R.fish) S.stopFishing(); if (R.aboard) S.leaveBoat(); };
  const near = async (x, z, far) => { const done = new Set(); for (let i = 0; i < 9; i++) { const o = S.POIS.filter(o => !done.has(o.id) && !['bluebed', 'halldoor', 'dive', 'bell'].includes(o.id) && Math.hypot(o.x - x, o.z - z) < far && (!o.on || o.on())).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (!o) break; done.add(o.id); await press(o); } };
  const PEOPLE = ['ranger', 'coop', 'bait', 'shed', 'museum', 'kai', 'cup'];
  B.day = async () => {
    const day = G().day, o = { day, goals: [] }, w0 = B.words.length, well = () => { const p = G().p; p.food = p.water = p.rest = p.hp = 100; }; B.at = 'day ' + day; well(); if (G().money < 60) G().money = 60;
    stand(-222, 238); if (G().hour < 8.2 && !busy()) G().hour = 8.2; await nap(1100); await B.free(); if (S.stormStage()) return B.storm(o);
    for (const id of PEOPLE) { const q = S.POIS.find(q => q.id === id); if (q) await press(q); if (S.tripNow && S.tripNow()) { await near(G().p.x, G().p.z, 45); await B.free(); if (S.tripNow()) { S.goHome(); await nap(100); await B.free(); } } }
    for (let i = 0; i < 2; i++) { await nap(1050); const g = document.getElementById('goal'), t = g && g.className === 'on' ? g.textContent : ''; if (t && !o.goals.includes(t)) o.goals.push(t); if (!R.goalWp || o.went === t) break; o.went = t; stand(R.goalWp.x + 2, R.goalWp.z + 2); await nap(300); await B.free(); await near(R.goalWp ? R.goalWp.x : G().p.x, R.goalWp ? R.goalWp.z : G().p.z, 14); }
    if (day === 92) { G().hour = 19.01; await nap(1500); await B.free(); if (S.stormStage()) return B.storm(o); B.trouble.push('day 92: nobody came for you'); }
    if (day === 100) { G().hour = 18.6; await nap(1300); for (const id of PEOPLE.slice(1, 6).concat('ranger')) { const q = S.POIS.find(q => q.id === id); if (q) await press(q); } }
    o.words = B.words.length - w0; o.hour = +G().hour.toFixed(1); return o;
  };
  /** the hall, two nights, the ride */
  B.storm = async o => {
    for (let n = 0; n < 60 && S.stormStage(); n++) { if (S.CYCLONE_NOW.bell && !busy()) { for (let k = 0; k < 14 && S.CYCLONE_NOW.bell && !S.CYCLONE_NOW.bell.done; k++) { const b = S.POIS.find(q => q.id === 'bell'); stand(b.x + 1, b.z + 1); b.act(); await nap(450); } await nap(800); await B.free(); continue; } if (!busy() && S.stormStage() < 4) { const b = S.POIS.find(q => q.id === 'bluebed'); if (!b.on || b.on()) b.act(); } await nap(500); await B.free(150000); }
    if (S.stormStage()) B.trouble.push('still in the hall'); o.day2 = G().day; o.hour = +G().hour.toFixed(1); return o;
  };
}
const play = which => () => {
  let q, page, run; const log = [];
  beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => { S.R.noStory = false; const s = { k: 'shelter', x: -232, z: 262, y: S.heightAt(-232, 262), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); }); await page.evaluate(bot, which); if (process.env.START) await run((S, G, d) => { G.day = d; }, +process.env.START); });
  afterAll(async () => { const words = await page.evaluate(() => window.__hundred.words).catch(() => []); writeFileSync(join(SHOTS, 'hundred-words-' + which + '.txt'), words.join('\n')); writeFileSync(join(SHOTS, 'hundred-' + which + '.txt'), log.map(d => JSON.stringify(d)).join('\n')); return q && q.close(); });
  it('every day comes and goes', async () => {
    const DAYS = +process.env.DAYS || 101, from = Date.now();
    for (let n = 0; n < 110; n++) {
      const d = await page.evaluate(() => window.__hundred.day()); d.trouble = await page.evaluate(() => window.__hundred.trouble.length); d.t = Math.round((Date.now() - from) / 1000); log.push(d); const now = await run((S, G) => G.day); if (now >= DAYS) break; if (d.day2) continue;
      if (n === 40 || n === 95) await run(S => S.saveGame());
      await run((S, G) => { const s = G.structures.find(q => q.k === 'shelter'); G.p.x = -231; G.p.z = 263.5; G.p.rest = 35; if (G.hour < 19.5 && G.hour > 3) G.hour = 19.5; S.useStructure(s); }); await page.waitForFunction(d => { const S = window.__days2; S.R.panelOpenT = 0; const b = document.querySelector('#panel [data-a="choose"]'); if (b && S.R.panel === 'choice') b.click(); else if (S.R.panel === 'dialog' && S.R.panelNext) S.R.panelNext(); return S.G.day > d && !S.R.sleeping || S.R.panel === 'morning' || S.stormStage() > 0; }, { timeout: 30000, polling: 60 }, now); await page.evaluate(() => window.__hundred.free());
    }
    const end = await page.evaluate(() => { const S = window.__days2, G = S.G; return { trouble: window.__hundred.trouble, day: G.day, at: G.story.at, is: G.story.is, missed: G.story.missed, town: G.story.town, black: G.stats.blackouts, notes: Object.keys(G.story.notes || {}).length }; }); log.push(end);
    expect(end.trouble).toEqual([]); expect(end.day).toBe(DAYS); if (DAYS > 100) { /* the season card comes the next morning if you went to bed first */ expect([100, 101]).toContain(end.is.season); expect(end.is.flooded).toBe(94); expect(end.town).toBeTruthy(); }
  }, 900000);
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
};
describe('somebody who says yes', play(0));
describe('somebody who says no', play(1));
