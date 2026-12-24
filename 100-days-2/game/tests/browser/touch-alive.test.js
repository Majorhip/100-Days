// What came with the animals' and people's new ways (../ALIVE-PLAN.md), on a phone held sideways, with thumbs only: Mags' camera and its zoom, the
// wildlife book, and what ✋ USE does with the animals and the people. Every button on the screen, none on another, and no words about keys.
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

const W = 844, H = 390, KEYS = /\b(SPACE|SHIFT|TAB|WASD)\b|<(b|kbd)>[A-Z]<\/\2>|\b([Mm]ouse|[Cc]licks?|[Kk]eyboard|[Pp]ress|[Ww]heel)\b|\b[EVRJ]\b(?= to|\.| again)/;
let q, page, run;
const until = (fn, ms = 20000) => page.waitForFunction(`(() => { const S = window.__days2; return (${fn})(S, S.G); })()`, { timeout: ms, polling: 60 });
const box = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, sel);
/** put a thumb there, and check that nothing lies over it */
const tap = async (sel, ms = 90) => { const b = await box(sel); expect(b, sel + ' is on the screen').toBeTruthy(); expect(await page.evaluate((s, x, y) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest(s); }, sel, b.cx, b.cy), sel + ' can be reached').toBe(true); const f = await page.touchscreen.touchStart(b.cx, b.cy); await wait(ms); await f.end(); await wait(200); };
const over = (a, b) => !!a && !!b && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
/** every button that shows: on the screen, and not on another one or on any of these */
async function tidy(what, ...more) {
  const all = await page.$$eval('.tb', l => l.filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { id: '#' + e.id, x: r.x, y: r.y, w: r.width, h: r.height }; })); expect(all.length, what).toBeGreaterThan(10);
  for (const a of all) { expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H, what + ': ' + a.id + ' is on the screen').toBe(true); for (const b of all) if (a.id < b.id) if (a.id + b.id !== '#tCam#tDive') expect(over(a, b), what + ': ' + a.id + ' on ' + b.id).toBe(false); }   /* (those two have a test of their own) */
  for (const s of more) { const m = await box(s); if (!m || !m.w) continue; expect(m.x >= 0 && m.y >= 0 && m.x + m.w <= W && m.y + m.h <= H, what + ': ' + s + ' is on the screen').toBe(true); for (const b of all) expect(over(m, b), what + ': ' + b.id + ' on ' + s).toBe(false); } return all.map(b => b.id);
}
const text = sel => page.$eval(sel, e => e.innerHTML), plain = async (sel, what) => { const t = (await text(sel)).replace(/<(\w+) [^>]*>/g, '<$1>'); expect(t.length, what || sel).toBeGreaterThan(0); expect((t.match(KEYS) || [''])[0] && t.slice(Math.max(0, t.search(KEYS) - 60), t.search(KEYS) + 60), what || sel).toBe(''); return t; };
/** close whatever is open, the way a thumb does it */
const shut = async () => { for (let i = 0; i < 12 && await run(S => S.R.panel || S.R.lesson); i++) { if (await run(S => !!S.R.lesson)) { await wait(700); await page.touchscreen.tap(W / 2, H / 2); } else await run(S => S.closePanel()); await wait(450); } };

beforeAll(async () => { q = await player({ touch: true, width: W, height: H }); ({ page, run } = q); await q.begin(); await run((S, G) => { S.R.noCrocs = true;  G.flags.gift = 2; G.weather = 'clear'; G.weatherHrs = 99;
  /* __see(x, y, z, far, a): stand so far from it, on that side, looking at it */
  window.__see = (x, y, z, far, a = 0) => { const p = G.p; p.x = x + Math.sin(a) * far; p.z = z + Math.cos(a) * far; p.y = S.R.ground = S.groundAt(p.x, p.z); p.vy = 0; p.yaw = Math.atan2(p.x - x, p.z - z); p.pitch = Math.atan2(y - p.y - 1.62, Math.max(0.2, far)); };
  /* __stand(o): the best dry place to stand to reach this, looking at it */
  window.__stand = o => { let best = null; for (let d = 1.1; d < o.reach - 0.3; d += 0.3) for (let a = 0; a < 6.28; a += 0.26) { const x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d, y = S.groundAt(x, z), far = Math.hypot(d, o.y - y - 1.62); if (y > S.seaLevel() + 0.2 && far < o.reach - 0.15 && (!best || far + Math.abs(d - 1.6) < best[2])) best = [d, a, far + Math.abs(d - 1.6)]; } if (best) __see(o.x, o.y + (o.tall || 0) / 2, o.z, best[0], best[1]); return !!best; };
  window.__poi = id => S.POIS.find(o => o.id === id); }); }, 240000);
/* one that goes wrong must not spoil the next */
beforeEach(async () => { await shut(); await run((S, G) => { clearInterval(window.__face); if (S.R.camUp()) S.R.camDown(); if (S.R.dive) S.diveUp(); if (S.R.swim || S.R.dive) { G.p.x = -222; G.p.z = 240; G.p.y = S.R.ground = S.groundAt(-222, 240); } if (S.R.started && G.day > 1 && G.alive && !G.alive.cam) G.alive.cam = 2; S.R.noLessons = true; S.R.noAlive = false; }); await until(S => !S.R.swim && !S.R.dive); });
afterAll(() => q && q.close());

describe('the camera, with thumbs', () => {
  it('there is no 📷 button until Mags has lent it to you; then her words and the lesson say nothing about keys', async () => {
    expect(await box('#tCam')).toBeNull(); await run((S, G) => { G.day = 2; G.hour = 10; S.R.noLessons = false; for (const id of ['boat', 'crocs', 'dive', 'fishfight', 'fishing', 'fishlean', 'kayak', 'lure_', 'mickfight', 'net', 'pots', 'rod', 'spear', 'swim', 'troll', 'troll0', 'walk', 'week']) G.flags['tip_' + id] = 1; G.p.x = -231.2; G.p.z = 256.5; }); expect(await run(S => S.R.magsCam())).toBe(true); await wait(500); await plain('#panel', 'Mags');
    for (let i = 0; i < 8 && !await run(S => !!S.R.lesson); i++) { await wait(300); await tap('#panelBox'); }
    await page.waitForFunction(() => { const l = document.getElementById('lesson'); return l && l.className === 'on'; }, { timeout: 10000 }); const t = await plain('#lesson', 'the lesson'); expect(t).toContain('📷'); expect(t).toContain('📓'); expect(t).toContain('Tap the big button'); const b = await box('#lesson > div'); expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.h).toBeLessThanOrEqual(H); await q.shot('touch-camera-lesson'); await wait(900); await shut();
    await run(S => { S.R.noLessons = true; }); await wait(300); expect(await box('#tCam')).toBeTruthy(); await tidy('walking about', '#minimap', '#hotbar', '#meters');
  }, 240000);
  it('the most buttons there can be: in the water by the reef, with a mask, a canteen and a camera', async () => {
    await run((S, G) => { G.inv.canteen = 1; G.inv.torch = 1; G.inv.mask = 1; G.p.held = 'hands'; let b = null; for (let a = 0; a < 6.28 && !b; a += 0.05) for (let d = 80; d < 170; d += 3) { const x = 370 + Math.cos(a) * d, z = 120 + Math.sin(a) * d, h = S.heightAt(x, z); if (S.reefAt(x, z) > 0.2 && h < -4.2 && h > -6) { b = [x, z]; break; } } G.p.x = b[0]; G.p.z = b[1]; G.p.y = S.seaLevel() - 0.5; }); await until(S => S.R.swim && !S.R.dive); await wait(400);
    const l = await tidy('swimming', '#minimap', '#hotbar'); for (const id of ['#tDive', '#tCam', '#tDrink']) expect(l).toContain(id); await tap('#tDive'); await until(S => !!S.R.dive); await wait(300); await tidy('under the water', '#breath'); await tap('#tCam'); await until(S => S.R.camUp()); await wait(300); await tidy('under the water with the camera', '#breath', '#viewer b', '#viewer span'); await q.shot('touch-camera-reef'); await tap('#tCam'); expect(await run(S => S.R.camUp())).toBe(false);
    for (let i = 0; i < 8 && await run(S => !!S.R.dive); i++) await tap('#tJump', 900); await run((S, G) => { G.p.x = -222; G.p.z = 240; G.p.y = S.R.ground = S.groundAt(-222, 240); }); await until(S => !S.R.swim && !S.R.dive);
  }, 240000);
  it('📷 and 🤿 DIVE don\'t lie on each other', async () => {
    await run((S, G) => { G.inv.mask = 1; for (const id of ['tCam', 'tDive']) document.getElementById(id).style.display = ''; }); const c = await box('#tCam'), d = await box('#tDive'); expect(over(c, d), `📷 from ${c.x} to ${c.x + c.w}, DIVE from ${d.x} to ${d.x + d.w}`).toBe(false);
  });
  it('📷 lifts it, 🔍 zooms, the big button takes the picture, 📷 puts it down', async () => {
    await run((S, G) => { G.day = 12; G.hour = 9; S.R.noAlive = true; G.p.x = -222; G.p.z = 205; }); await wait(700); await run(S => { const m = S.MAYOR.g.position; __see(m.x, m.y + 0.45, m.z, 7, S.MAYOR.where === 'post' ? 0 : 1); }); await wait(500);
    const f0 = await run(S => S.R.camera.fov); await tap('#tCam'); expect(await run(S => S.R.camUp())).toBe(true); expect(await text('#tUse')).toContain('ZOOM'); expect(await text('#tAct')).toContain('📷'); await wait(300); expect(await text('#viewer b')).toContain('Pelican'); await plain('#viewer', 'the camera'); await tidy('the camera', '#viewer b', '#viewer span'); await q.shot('touch-camera');
    const f = [await run(S => S.R.camera.fov)]; expect(f[0]).toBeLessThan(f0 * 0.7); await tap('#tUse'); f.push(await run(S => S.R.camera.fov)); expect(f[1]).toBeLessThan(f[0] * 0.7); expect(await run((S, G) => S.R.panel || null)).toBeNull(); for (let i = 0; i < 5 && Math.abs(await run(S => S.R.camera.fov) - f[0]) > 0.01; i++) await tap('#tUse'); expect(await run(S => S.R.camera.fov)).toBeCloseTo(f[0], 2);
    const yaw = await run((S, G) => G.p.yaw), d = await page.touchscreen.touchStart(480, 200); await d.move(400, 200); await wait(60); await d.move(480, 200); await wait(60); await d.end(); await wait(150); expect(Math.abs(await run((S, G) => G.p.yaw) - yaw)).toBeLessThan(0.05);   // (looking about with the thumb still works, and comes back)
    await wait(300); await tap('#tAct'); await wait(500); const p = await run((S, G) => G.alive.photos.pelican); expect(p && p.p).toMatch(/^data:image\/jpeg;base64,/); await plain('#toasts', 'the toast'); await tap('#tCam'); expect(await run(S => [S.R.camUp(), S.R.camera.fov, document.body.classList.contains('camup')])).toEqual([false, f0, false]); expect(await text('#tUse')).toContain('USE');
  }, 240000);
  it('the longest name, and everything the camera can say, clear of the buttons', async () => {
    await tap('#tCam'); await run(S => { S.R.paused = false; window.__say = t => { document.querySelector('#viewer b').textContent = t; }; }); const names = await run(S => Object.values(S.BOOK).map(b => b.e + ' ' + b.n)), bad = [];
    for (const t of [...names, '🔍 Zoom in', '🔍 Too far away', 'Put it in the middle', 'Something is in the way']) { const r = await page.evaluate(t => { __say(t); const o = document.querySelector('#viewer b').getBoundingClientRect(); return o.width && [...document.querySelectorAll('.tb')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.x < o.right && o.x < b.right && b.y < o.bottom && o.y < b.bottom; }).map(e => e.id); }, t); if (!r || r.length) bad.push([t, r]); }
    expect(bad).toEqual([]); await tap('#tCam');
  });
});
describe('the wildlife book, with thumbs', () => {
  it('📓, then Animals: every card can be reached, a page opens and goes back, and the words are big enough', async () => {
    await run((S, G) => { S.R.noAlive = false; for (const id in S.BOOK) G.alive.met[id] = 3; G.alive.met['croc.warm'] = 3; }); await tap('#tJournal'); expect(await run(S => S.R.panel)).toBe('journal'); await tap('[data-a="jtab"][data-id="wild"]'); await wait(400); await q.shot('touch-book'); await plain('#panel', 'the book'); const ids = await page.$$eval('.wcard', l => l.map(e => e.dataset.id)); expect(ids.length).toBeGreaterThan(15);
    const small = [], wide = []; for (const id of ids) {
      await page.$eval(`.wcard[data-id="${id}"]`, e => e.scrollIntoView({ block: 'center' })); await wait(60); await tap(`.wcard[data-id="${id}"]`); await until(`() => !!document.querySelector('.wpage')`); await plain('#panel', id); const r = await page.$eval('#panel', e => ({ wide: e.scrollWidth - e.clientWidth, out: [...e.querySelectorAll('.wtop, .wfacts li, .wticks li, .wweek')].filter(x => { const b = x.getBoundingClientRect(); return b.left < -0.5 || b.right > innerWidth + 0.5; }).length, small: Math.min(...[...e.querySelectorAll('.wfacts, .wticks li, .wweek')].map(x => parseFloat(getComputedStyle(x).fontSize))) }));
      if (r.wide > 2 || r.out) wide.push(id); if (r.small < 16) small.push(id); if (id === 'whitetip') await q.shot('touch-book-page'); await page.$eval('.wpage button', e => e.scrollIntoView({ block: 'center' })); await tap('.wpage button'); await until(`() => !document.querySelector('.wpage')`);
    } expect(small).toEqual([]); expect(wide).toEqual([]);
  }, 240000);
  it('a thumb scrolls it to the last card', async () => {
    await run(S => { S.R.jTab = 'wild'; S.openPanel('journal'); }); await wait(400); const at = () => page.$$eval('.wcard', l => l.at(-1).getBoundingClientRect().bottom); await page.$eval('.wcard', e => e.scrollIntoView({ block: 'center' })); await wait(150); const a = await at(); expect(a).toBeGreaterThan(H);
    for (let i = 0; i < 14 && await at() > H; i++) { const f = await page.touchscreen.touchStart(420, 320); for (let y = 290; y >= 110; y -= 30) { await f.move(420, y); await wait(16); } await f.end(); await wait(350); } expect(await at()).toBeLessThanOrEqual(H + 1); await run(S => S.closePanel());
  }, 240000);
});
describe('✋ USE with the animals and the people', () => {
  /** walk up to it (stand(id) puts me there), wait until it is what I am looking at; the button lights up, the words are clear of it, and a tap does it */
  async function use(id, move = true) {
    await shut(); await run(`(S, G) => { G.p.held = 'hands'; clearInterval(window.__face); const go = () => { const o = __poi('${id}'); if (!o || o.y < -50) return; if (!window.__stood) { __stand(o); window.__stood = 1; } const p = G.p, dx = o.x - p.x, dz = o.z - p.z, c = S.R.camera.position; p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(o.y + (o.tall || 0) / 2 - c.y, Math.hypot(dx, dz)); }; window.__stood = ${move ? 0 : 1}; go(); window.__face = setInterval(go, 30); }`);
    try { await until(`(S, G) => S.R.target && S.R.target.ref && S.R.target.ref.id === '${id}'`, 9000); } catch { throw new Error(id + ' can\'t be reached: ' + JSON.stringify(await run(`(S, G) => { const o = __poi('${id}'), t = S.R.target; return { on: o && (!o.on || o.on()), at: o && [o.x, o.y, o.z], me: [G.p.x, G.p.y, G.p.z], target: t && [t.kind, t.ref && (t.ref.id || t.ref.t)], panel: S.R.panel, swim: S.R.swim, day: G.day, hour: G.hour, helped: G.alive.helped }; }`))); } await page.waitForFunction(() => document.getElementById('tUse').classList.contains('on') && document.getElementById('prompt').textContent.length > 2, { timeout: 8000 }); const t = await plain('#prompt', id); await tidy(id, '#prompt'); await run(() => { document.getElementById('hint').innerHTML = ''; }); await tap('#tUse'); await run(() => { clearInterval(window.__face); }); return t;
  }
  /** push the left thumb this way for a moment: am I still sitting? */
  const push = async (dx, dy) => { const f = await page.touchscreen.touchStart(150, 250); await f.move(150 + dx, 250 + dy); await wait(700); await f.end(); await wait(150); return run(S => !!S.R.seat); };
  const said = async what => { await wait(150); const t = await page.evaluate(() => document.getElementById('hint').innerHTML); expect(t.length, what).toBeGreaterThan(3); expect(t, what).not.toMatch(KEYS); return t; };
  it('wave back at the whale', async () => {
    await run((S, G) => { const R = S.R, V = S.WHALE_NOW; R.noAlive = false; G.day = 5; G.weather = 'clear'; G.weatherHrs = 99; S.catchUp(); G.alive.who.whale = { s: 'pass', d: 5, n: 3, l: {} }; delete G.alive.helped.whale; let best = null; for (let h = 6; h < 20; h += 0.02) { const a = S.whaleAt(5, h); if (a) { const d = Math.hypot(a.x + 20, a.z - 900); if (!best || d < best[1]) best = [h, d]; } } G.hour = best[0] - 1; window.__hour = best[0]; let dry = null; for (let x = -90; x < 39; x += 3) for (let z = 800; z < 1000; z += 3) { const y = S.groundAt(x, z); if (y > S.seaLevel() + 1 && y < S.seaLevel() + 7) { const d = Math.hypot(x + 20, z - 900); if (!dry || d < dry[2]) dry = [x, z, d]; } } G.p.x = dry[0]; G.p.z = dry[1]; G.p.y = R.ground = S.groundAt(dry[0], dry[1]); }); await until(S => S.WHALE_NOW.all.length === 2 && !!S.WHALE_NOW.poi);
    const found = await run((S, G) => { const R = S.R, V = S.WHALE_NOW, t0 = R.t; for (let h = __hour - 1; h < __hour + 3; h += 1 / 500) { G.hour = h; R.t += 0.1; S.updateWhale(0.1); if (V.now && V.now.name === 'Wave' && V.poi.on()) return h; } return 0; }); expect(found, 'she waved').toBeGreaterThan(0);
    await run(() => { clearInterval(window.__face); }); await run((S, G) => { const a = S.WHALE_NOW.at; window.__face = setInterval(() => { const w = S.WHALE_NOW.at || a; G.p.yaw = Math.atan2(G.p.x - w.x, G.p.z - w.z); G.p.pitch = 0; }, 30); }); await until(S => S.R.target && S.R.target.ref && S.R.target.ref.id === 'whale', 15000); expect(await plain('#prompt', 'whale')).toContain('Wave back'); await tidy('the whale', '#prompt'); await q.shot('touch-whale'); await tap('#tUse'); expect(await said('whale')).toContain('wave'); await run(() => { clearInterval(window.__face); }); expect(await run((S, G) => G.alive.helped.whale)).toBe(5);
  }, 240000);
  it('greet the Mayor, and pat Scout', async () => {
    await run((S, G) => { G.day = 12; G.hour = 9; S.R.noAlive = true; G.p.x = -222; G.p.z = 205; }); await wait(900); await use('pelican'); await said('the Mayor');
    await run((S, G) => { S.R.noAlive = false; const s = { k: 'shelter', x: -232, z: 262, y: S.heightAt(-232, 262), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); G.story.is.scout = 6; G.hour = 9; S.catchUp(); G.alive.who.scout = { s: 'guarding', d: 12, n: 3, l: {} }; __see(-232, 1, 285, 0.5); S.moveScout(S.scoutHome()); }); await until(S => S.SCOUT.m && S.SCOUT.m.g.visible); await wait(500); await use('scout'); await wait(200); await q.shot('touch-scout'); await shut();
  }, 240000);
  it('a box of ice for Jo, a plank for Nev, and a seat beside Mick', async () => {
    const at = (day, hour, x, z) => run((S, G, a) => { G.day = a[0]; G.hour = a[1]; G.weather = 'clear'; G.weatherHrs = 99; const p = G.p; p.x = a[2]; p.z = a[3]; p.y = S.R.ground = S.groundAt(a[2], a[3]); for (const k in S.FOLK_NOW) S.FOLK_NOW[k].off = true; }, [day, hour, x, z]);
    await at(5, 7, -226.5, 233.4); await wait(700); await use('icebox'); await until(S => !!S.FOLK_THINGS.haul); await said('the box'); await tidy('with a box'); await q.shot('touch-icebox'); await run((S, G) => { G.p.x = -222; G.p.z = 206; G.p.y = S.R.ground = S.groundAt(-222, 206); }); await use('icedrop'); await until(S => S.R.panel === 'dialog'); await plain('#panel', 'Jo'); expect(await run((S, G) => G.alive.helped.jo)).toBe(5); await shut();
    await at(5, 7.6, -218.2, 241.8); await wait(700); await use('plank'); await said('the plank'); await until(S => S.R.panel === 'dialog'); await plain('#panel', 'Nev'); expect(await run((S, G) => G.alive.helped.nev)).toBe(5); await shut();
    await at(5, 18.2, -221.6, 203); await wait(700); await use('bait_out', false); await until(S => !!S.R.seat); await until(S => S.R.panel === 'dialog'); await plain('#panel', 'Mick'); expect(await run((S, G) => G.alive.helped.mick)).toBe(5); await shut(); expect(await run(S => !!S.R.seat)).toBe(true);
    expect(await push(50, 0), 'the thumb to the side gets you up').toBe(false);
  }, 240000);
  it('any push of the left thumb gets you up from beside Mick, as any key does, also when you look at him', async () => {
    await run((S, G) => { G.day = 6; G.hour = 18.2; G.weather = 'clear'; G.weatherHrs = 99; const p = G.p; p.x = -221.6; p.z = 203; p.y = S.R.ground = S.groundAt(p.x, p.z); for (const k in S.FOLK_NOW) S.FOLK_NOW[k].off = true; }); await wait(900); await run(S => __poi('bait_out').act()); await until(S => !!S.R.seat); await until(S => S.R.panel === 'dialog'); await shut();
    await run((S, G) => { const o = __poi('bait_out'); G.p.yaw = Math.atan2(G.p.x - o.x, G.p.z - o.z); }); expect(await push(0, -50), 'the thumb up, looking at Mick, gets you up').toBe(false);
  }, 240000);
  it('the hen on her eggs, and Ray\'s sign about the cassowary', async () => {
    await run((S, G) => { G.day = 9; G.hour = 10; const o = __poi('henegg'); __see(o.x, o.y, o.z, 2, -1.57); S.catchUp(); G.alive.who.hens = { s: 'broody', d: 8, n: 6, l: {} }; }); let hen = null; for (let i = 0; i < 60 && !hen; i++) { await wait(500); hen = await run(S => { const o = S.POIS.find(o => /^hen\d$/.test(o.id) && o.on() && Math.hypot(o.x - __poi('henegg').x, o.z - __poi('henegg').z) < 0.6);   /* (the one on the eggs. A cross one can be looked at, too) */ return o && o.id; }); } expect(hen, 'a hen sits on the eggs').toBeTruthy(); await use(hen); await said('the hen');
    await use('casssign'); await until(S => !!S.R.panel); await plain('#panel', 'the sign'); const b = await box('#panel'); expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H).toBe(true); await q.shot('touch-sign'); await shut();
  }, 240000);
});
it('game 1 is untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
