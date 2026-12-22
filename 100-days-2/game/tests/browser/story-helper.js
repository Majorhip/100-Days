// What story.test.js and chapters.test.js share. Everything is done the way a player does it: walk there, press E, click
// the answers.
import { expect } from 'vitest';
import { wait } from './browser.js';

export const teller = q => {
const { page, run } = q, seen = [];
const until = (fn, arg, ms = 15000) => page.waitForFunction(`(() => { const S = window.__days2; return (${fn})(S, S.G, ${JSON.stringify(arg)}); })()`, { timeout: ms, polling: 60 });
const panel = () => run(S => S.R.panel);
/** click through everything somebody says. picks: which answer to give, in turn. Returns all the words */
const talk = async (...picks) => {
  const out = []; await until(S => !!S.R.panel);
  for (let i = 0; i < 60; i++) {
    const p = await panel(); if (!['dialog', 'choice', 'msg', 'ask'].includes(p)) { await wait(120); if (!['dialog', 'choice', 'msg', 'ask'].includes(await panel())) break; continue; }
    out.push(await page.$eval('#panel', e => e.textContent)); await wait(330); if (p === 'dialog') await page.keyboard.press('KeyE'); else if (p === 'choice') await page.click(`#panel [data-a="choose"][data-id="${picks.length ? picks.shift() : 0}"]`); else if (p === 'msg') await page.click('#panel [data-a="next"]'); else break; await wait(40);
  }
  const all = out.join(' | '); seen.push(all); expect(all).not.toMatch(/undefined|NaN|[{}]/); return all;
};
/** stand near something and press E on it */
const use = async (id, at) => {
  const stand = () => run((S, G, a) => { const o = S.POIS.find(o => o.id === a.id), floor = (x, z) => { const d = S.DECKS.find(d => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1); return d ? d.y : S.heightAt(x, z); }; let x, z; if (a.at) [x, z] = a.at; else { let best = null; for (let r = 1.2; r < o.reach - 0.8; r += 0.3) for (let k = 0; k < 16; k++) { const X = o.x + Math.cos(k * 0.393) * r, Z = o.z + Math.sin(k * 0.393) * r, c = S.collide(X, Z, 0.35), g = floor(X, Z), v = Math.hypot(c[0] - X, c[1] - Z) * 9 + Math.abs(g - (o.y - 0.7)) + (g < S.seaLevel() - 0.6 ? 6 : 0); if (!best || v < best[2]) best = [X, Z, v]; } [x, z] = best; } G.p.x = x; G.p.z = z; G.p.y = S.R.ground = floor(x, z); G.p.vy = 0; }, { id, at });
  await wait(300); await stand();   // (a key pressed the moment a panel shuts is ignored)
  let label, now; for (let tries = 0; tries < 4; tries++) {   // (floating in the water you bob up and down: what you look at can slip away for a moment)
  for (let i = 0; i < 90; i++) { if (i % 15 === 14) await stand(); /* somebody walking about */ const ok = await run((S, G, id) => { const o = S.POIS.find(o => o.id === id), e = S.R.camera.position, dx = o.x - e.x, dz = o.z - e.z; G.p.yaw = Math.atan2(-dx, -dz); G.p.pitch = Math.atan2(o.y - e.y, Math.hypot(dx, dz)); const t = S.R.target; return !!t && t.kind === 'poi' && t.ref.id === id; }, id); if (ok) break; await wait(80); }
  label = await page.evaluate(() => (document.getElementById('prompt') || {}).textContent); now = await run((S, G, id) => { const R = S.R, o = S.POIS.find(o => o.id === id), t = R.target; return { at: t && t.ref ? t.ref.id || t.ref.t || t.ref.k : t && t.kind, panel: R.panel, on: !o.on || o.on(), me: [G.p.x, G.p.y, G.p.z].map(v => +v.toFixed(1)), it: [o.x, o.y, o.z].map(v => +v.toFixed(1)), busy: [R.cinematic, R.sleeping, !!R.fish, !!R.aboard, R.swim], story: G.story.is }; }, id); if (now.at === id) break; }
  expect(now.at, 'looking at ' + id + ' (' + label + ') ' + JSON.stringify(now)).toBe(id);
  // look and press in the same instant: on a busy PC somebody who walks about could slip out of the crosshair in between
  await until((S, G, id) => { const t = S.R.target; if (!t || t.kind !== 'poi' || t.ref.id !== id) { const o = S.POIS.find(o => o.id === id), e = S.R.camera.position, dx = o.x - e.x, dz = o.z - e.z; G.p.yaw = Math.atan2(-dx, -dz); G.p.pitch = Math.atan2(o.y - e.y, Math.hypot(dx, dz)); return false; } for (const k of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(k, { code: 'KeyE', bubbles: true })); return true; }, id); await wait(150); return label;
};
/** later: day and hour, awake and well. The new day's rules run, as after a night */
const at = async (day, hour) => { await run((S, G, a) => { while (S.R.panel) S.closePanel(); if (S.R.lesson) S.R.lesson = null; const p = G.p; p.food = p.water = p.rest = p.hp = 100; if (a.day > G.day) { G.hour = 5.9; G.day = a.day - 1; G.hour = 23.99; S.advanceTime(0.02, true); } G.hour = a.hour; if (!G.story.week) { G.weather = 'clear'; G.weatherHrs = 99; } }, { day, hour }); await wait(1300); };
/** the line at the top is worked out once a second */
const goal = async () => { await wait(1150); return line(); }, line = () => page.evaluate(() => { const g = document.getElementById('goal'); return g && g.className === 'on' ? g.textContent : ''; });
const story = () => run((S, G) => G.story);
const shop = async () => { await until(S => S.R.panel === 'shop'); const t = await page.$eval('#panel', e => e.textContent); await run(S => S.closePanel()); return t; };
return { until, panel, talk, use, at, goal, story, shop, seen };
};
