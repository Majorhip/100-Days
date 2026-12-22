// The game on a phone held sideways (nobody has tried it on a real one yet): the thumbs, the buttons, and no words about keys
// or the mouse. Then, with a mouse and keyboard, the title screen and the parcel for somebody who has played the first game.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'acorn';
import { player, wait, CLEAN, ROOT } from './browser.js';

let q, page, run;
const until = (fn, ms = 15000) => page.waitForFunction(`(() => { const S = window.__days2; return (${fn})(S, S.G); })()`, { timeout: ms, polling: 60 });
const box = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, sel);
const tap = async (sel, ms = 90) => { const b = await box(sel); expect(b, sel + ' is on the screen').toBeTruthy(); const f = await page.touchscreen.touchStart(b.cx, b.cy); await wait(ms); await f.end(); await wait(120); };
/** push the left thumb this way for a while */
const thumb = async (dx, dy, ms) => { const f = await page.touchscreen.touchStart(150, 250); await f.move(150 + dx, 250 + dy); await wait(ms); await f.end(); await wait(80); };
const over = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const put = (x, z, yaw = 0) => run((S, G, a) => { while (S.R.panel) S.closePanel(); G.p.x = a[0]; G.p.z = a[1]; G.p.y = 9; G.p.y = S.R.ground = S.groundAt(a[0], a[1]); G.p.yaw = a[2]; G.p.pitch = 0; G.p.vy = 0; }, [x, z, yaw]);

describe('on a phone', () => {
  beforeAll(async () => { q = await player({ touch: true, width: 844, height: 390 }); ({ page, run } = q); });
  afterAll(() => q && q.close());
  it('the title fits', async () => { await q.shot('touch-title'); const words = await box('.country'), credit = await box('.credit'); expect(await run(S => S.R.touch)).toBe(true); expect(over(words, credit)).toBe(false); for (const id of ['#tNew', '#tHelp', '#tLoad', '.dnote', '.logo']) expect(over(words, await box(id)), id).toBe(false); expect(words.y + words.h).toBeLessThan(391); });
  it('no words about keys or the mouse are left, anywhere in the game', async () => {
    const files = d => readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(join(d, f.name)) : f.name.endsWith('.js') && !/touch\.js|settings\.js|debug-exports|about\.js|savefile\.js|keyboard\.js/.test(f.name) ? [join(d, f.name)] : []), words = [];
    const walk = (n, f) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(c => walk(c, f)); return; } if (n.type === 'Literal' && typeof n.value === 'string' && /[ >]/.test(n.value)) words.push([f, n.value]); if (n.type === 'TemplateElement') words.push([f, n.value.cooked]); for (const k in n) if (k !== 'type') walk(n[k], f); };
    for (const f of files(join(ROOT, 'src'))) walk(parse(readFileSync(f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }), f.slice(ROOT.length + 5));
    const left = (await page.evaluate(w => w.map(([f, t]) => [f, window.__days2.tx(t)]), words)).filter(([, t]) => (/\b(SPACE|SHIFT)\b/.test(t) || /<(b|kbd)>(W|A|S|D|E|Q|K|Z|C|B|J|M|T|X|R|F|G|Space|Shift|Tab|W A S D)<\/\1>|\b(mouse|click|clicks|keyboard)\b|\bpress\b|\((M|C|B|J|Q)\)/i.test(t)) && t !== 'Best with a mouse and keyboard' /* (not shown on a phone) */ && !/<\/b>\/5 <kbd>G/.test(t) /* (the canteen has a button there) */ && !/gl_|uniform|function|addEventListener/.test(t)); expect(left).toEqual([]);
  });
  it('the left thumb walks, the right thumb looks', async () => {
    await page.evaluate(() => document.getElementById('tNew').click()); await page.waitForSelector('#iSkip'); await page.evaluate(() => document.getElementById('iSkip').click()); await until(S => S.R.started); await wait(900); await put(-222, 240); const a = await run((S, G) => [G.p.x, G.p.z, G.p.yaw]); await thumb(0, -50, 900); const b = await run((S, G) => [G.p.x, G.p.z, G.p.yaw]); expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThan(1.5);
    const f = await page.touchscreen.touchStart(500, 200); await f.move(420, 200); await wait(60); await f.end(); await wait(80); expect(Math.abs((await run((S, G) => G.p.yaw)) - b[2])).toBeGreaterThan(0.2); await q.shot('touch-play');
  });
  it('every button is on the screen, and none lies on another', async () => {
    await run((S, G) => { G.inv.canteen = 1; G.inv.torch = 1; }); await page.waitForFunction(() => document.getElementById('tTorch').style.display !== 'none', { timeout: 15000 }); await wait(300); const all = await page.$$eval('.tb', l => l.filter(e => getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x: r.x, y: r.y, w: r.width, h: r.height }; })); expect(all.length).toBeGreaterThan(11);
    for (const a of all) { expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= 844 && a.y + a.h <= 390, a.id).toBe(true); for (const b of all) if (a.id < b.id) expect(over(a, b), a.id + ' on ' + b.id).toBe(false); }
    const map = await box('#minimap'); expect(map.x < 150 && map.y > 80 && map.y + map.h < 200).toBe(true); for (const b of all) expect(over(map, b), b.id + ' on the map').toBe(false); for (const id of ['#meters', '#hotbar', '#compass']) expect(over(map, await box(id)), id).toBe(false);
    for (const [id, p] of [['#tTackle', 'tackle'], ['#tEsky', 'esky'], ['#tJournal', 'journal'], ['#tMap', 'map'], ['#tPack', 'inv']]) { await tap(id); expect(await run(S => S.R.panel), id).toBe(p); if (p === 'tackle') await q.shot('touch-tackle'); await run(S => S.closePanel()); await wait(120); }
  });
  it('a throw: hold the button, then let go', async () => {
    await run((S, G) => { let b = null; for (let x = -330; x < -240; x += 3) for (let z = 120; z < 215; z += 3) { if (S.depthAt(x, z) > -0.2) continue; const d = S.depthAt(x, z - 13); if (!b || d > b[2]) b = [x, z, d]; } G.p.x = b[0]; G.p.z = b[1]; G.p.y = S.R.ground = S.groundAt(b[0], b[1]); G.p.yaw = 0; G.p.pitch = -0.1; }); const slot = await page.evaluate(() => { const e = [...document.querySelectorAll('.slot')].at(-1), r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await page.touchscreen.tap(...slot); await wait(250); expect(await run((S, G) => G.p.held)).toBe('rod');
    await tap('#tAct', 700); await until(S => !!S.R.fish && ['fly', 'wait', 'nibble', 'work', 'cast'].includes(S.R.fish.phase)); await wait(1200); await q.shot('touch-fish'); await run(S => S.stopFishing());
  });
  it('a boat, and towing a lure', async () => {
    await run((S, G) => { G.day = 30; G.hour = 10; G.own.tinny = 1; S.setBoat('tinny'); G.boat.hp = 8; G.boat.fuel = 25; G.boat.x = 420; G.boat.z = 420; G.boat.in = true; S.placeBoat(); S.getIn(); }); await until(S => !!S.R.aboard); await wait(300); expect(await box('#tTow')).toBeNull(); const a = await run((S, G) => [G.boat.x, G.boat.z]); await thumb(0, -50, 2200); const b = await run((S, G) => [G.boat.x, G.boat.z]); expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThan(1.5);
    await run((S, G) => { const f = S.R.fitted; S.R.fitted = k => k === 'rods' || f(k); }); await until(() => { const e = document.getElementById('tTow'); return e.style.display !== 'none'; }); await q.shot('touch-boat'); const said = await page.evaluate(() => document.getElementById('hint').textContent); await tap('#tTow'); await wait(200); expect(await page.evaluate(w => window.__days2.R.troll ? 'out' : document.getElementById('hint').textContent !== w ? 'told' : 'nothing', said)).not.toBe('nothing');
  });
  it('down to the reef and up again', async () => {
    await run((S, G) => { if (S.R.troll) S.R.trollKey(); if (S.R.aboard) S.leaveBoat(); G.inv.mask = 1; G.p.held = 'hands'; let b = null; for (let a = 0; a < 6.28 && !b; a += 0.05) for (let d = 80; d < 170; d += 3) { const x = 370 + Math.cos(a) * d, z = 120 + Math.sin(a) * d, h = S.heightAt(x, z); if (S.reefAt(x, z) > 0.2 && h < -4.2 && h > -6) { b = [x, z]; break; } } G.p.x = b[0]; G.p.z = b[1]; G.p.y = S.seaLevel() - 0.5; }); await until(S => S.R.swim && !S.R.dive); await wait(400); await q.shot('touch-swim'); await tap('#tDive'); await until(S => !!S.R.dive); const y = await run((S, G) => G.p.y); await tap('#tDive', 1100); const low = await run((S, G) => G.p.y); expect(low).toBeLessThan(y - 0.3); const air = await box('#breath'); for (const id of ['#toasts', '#minimap', '#meters', '#tDive']) expect(over(air, await box(id)), id + ' on the breath bar').toBe(false); await q.shot('touch-dive'); for (let i = 0; i < 8 && await run(S => !!S.R.dive); i++) await tap('#tJump', 900); expect(await run(S => !!S.R.dive)).toBe(false);
  });
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
describe('with a mouse and keyboard', () => {
  beforeAll(async () => { q = await player(); ({ page, run } = q); });
  afterAll(() => q && q.close());
  it('the title fits', async () => { await q.shot('title'); const words = await box('.country'); for (const id of ['#tNew', '#tHelp', '#tLoad', '.dnote', '.logo', '.credit']) expect(over(words, await box(id)), id).toBe(false); });
  it('a parcel comes on the second morning', async () => {
    await q.begin(); await run((S, G) => { S.R.noStory = false; }); expect(await run((S, G) => G.flags.gift)).toBe(1); const was = await run((S, G) => ({ ...G.box.lures })); await wait(1300); expect(await run((S, G) => G.flags.gift)).toBe(1);
    await run((S, G) => { while (S.R.panel) S.closePanel(); G.day = 2; G.hour = 9; }); await until((S, G) => G.flags.gift === 2, 30000); const now = await run((S, G) => G.box.lures); for (const k of ['minnow', 'popper', 'slug']) expect(now[k]).toBe((was[k] || 0) + 1); await until(() => /that island/.test(document.getElementById('toasts').textContent)); expect(await run((S, G) => G.story.notes.gift)).toBe(2); await wait(2500); expect(await run((S, G) => G.box.lures.minnow)).toBe(now.minnow);
  });
  it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
