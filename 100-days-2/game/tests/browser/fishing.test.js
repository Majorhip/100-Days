// Fishing in the real game: throwing, working a lure, the fight, the measuring mat, and all twelve fish held up.
// (Game 1's saves sit in the same browser: the last test checks they were never touched.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => { for (const l in S.LURES) G.box.lures[l] = 60; for (const l in S.LINES) G.box.lines[l] = 1; }); });
afterAll(() => q && q.close());
/** at the water's edge on the beach, rod in hand, looking out */
const beach = () => run((S, G) => { S.stopFishing(); G.hour = 9; G.p.z = 500; G.p.x = S.shoreX(500) - 2; while (S.depthAt(G.p.x, 500) > 0) G.p.x--; G.p.y = S.heightAt(G.p.x, 500); G.p.yaw = -Math.PI / 2; G.p.pitch = -0.1; G.p.hp = G.p.food = G.p.water = 100; S.selectSlot('rod'); });
/** play the fight on the page as somebody who has learned the tricks; stops when the fish is on the mat or gone */
const playFight = () => page.evaluate(async () => {
  const S = window.__days2, R = S.R, t0 = performance.now(), seen = {};
  while (performance.now() - t0 < 90000) {
    await new Promise(r => setTimeout(r, 15)); const f = R.fish; if (!f) return { gone: true, seen };
    if (f.phase === 'bite') f.click = true;
    if (f.phase === 'fight') { const k = f.fight, m = k.mode; seen[m] = 1; R.mouseDown = m === 'leap' ? false : m === 'run' ? k.tension < 0.35 : m === 'dive' ? k.tension < 0.86 : k.tension < 0.58; } else R.mouseDown = false;
    if (f.phase === 'show') return { show: f.id, cm: f.cm, seen };
  } return 'too long';
});
/** hook this fish, here and now */
const hook = (id, cm) => run((S, G, a) => { S.startFishing(S.R.camera.position.x + 10, 500); Object.assign(S.R.fish, { id: a.id, cm: a.cm, phase: 'bite', t: 5, click: true }); }, { id, cm });

describe('fishing', () => {
  it('Q opens the tackle box: pick a lure and a line, and the rod shows them', async () => {
    await beach(); await wait(300); expect(await page.$eval('#tackle', e => e.textContent)).toMatch(/Prawn on a hook.*Medium line/); await page.keyboard.press('KeyQ'); await wait(500); expect(await page.$$eval('.lure', e => e.length)).toBe(16); await q.shot('tacklebox');
    await page.click('[data-a="lure"][data-id="popper"]'); await page.click('[data-a="line"][data-id="heavy"]'); await page.keyboard.press('KeyQ'); await wait(400);
    expect(await run((S, G) => [G.tackle, S.R.panel])).toEqual([{ lure: 'popper', line: 'heavy', rig: 'float' }, null]); expect(await page.$eval('#tackle', e => e.textContent)).toMatch(/Popper.*Heavy line/);
  });
  it('hold to throw, tap in rhythm, and a fish comes for the lure', async () => {
    await beach(); await run((S, G) => { G.tackle = { lure: 'popper', line: 'medium' }; }); await wait(200);
    const r = await page.evaluate(async () => {
      const S = window.__days2, R = S.R, w = ms => new Promise(r => setTimeout(r, ms)); const t0 = performance.now(); let casts = 0, best = 0, shot = 0;
      while (performance.now() - t0 < 100000) {
        if (!R.fish) { casts++; R.mouseDown = true; S.tryCast(); await w(1400); R.mouseDown = false; await w(300); continue; }
        const f = R.fish; if (f.phase === 'work') { best = Math.max(best, f.w.score); f.act = best > 0.7 ? 3 : 0; R.mouseDown = true;   /* nothing bites until it swims right */ await w(70); R.mouseDown = false; await w(900); } else if (f.phase === 'bite') return { casts, best, id: f.id, cm: f.cm }; else await w(30);
      } return { casts, best, late: true };
    });
    expect(r.best, JSON.stringify(r)).toBeGreaterThan(0.7); expect(['gt', 'queenfish']).toContain(r.id); expect(r.cm).toBeGreaterThan(30); await run(S => S.stopFishing());
  });
  it('bait: wait for the float, fight it in, and it lies on the measuring mat', async () => {
    await beach(); await run((S, G) => { G.tackle = { lure: 'bait', line: 'light' }; S.startFishing(S.R.camera.position.x + 13, 500); S.R.fish.id = 'whiting'; S.R.fish.cm = 27; }); await wait(300);
    const end = await playFight(); expect(end.show, JSON.stringify(end)).toBe('whiting'); await wait(600); await q.shot('mat');
    expect(await page.$eval('#fishcard', e => e.textContent)).toMatch(/Sand Whiting.*27 cm.*23 cm or more.*You can keep it/s);
    await page.keyboard.press('KeyE'); await wait(200); const s = await run((S, G) => ({ raw: G.inv.rawfish || 0, esky: G.esky.map(e => [e.id, e.cm, e.age < 1]), book: G.fish.whiting, fish: S.R.fish, card: document.getElementById('fishcard').className })); expect(s).toEqual({ raw: 0, esky: [['whiting', 27, true]], book: { n: 1, best: 27 }, fish: null, card: '' });
  });
  it('a fish that is too small: a warning on Normal and then your own choice; R lets it go', async () => {
    await beach(); await hook('whiting', 18); const end = await playFight(); expect(end.show).toBe('whiting'); await wait(300); expect(await page.$eval('#fishcard', e => e.textContent)).toMatch(/Too small. It has to be 23 cm/); await q.shot('toosmall');
    await page.keyboard.press('KeyE'); await wait(150); expect(await run((S, G) => [G.esky.length, !!S.R.fish])).toEqual([1, true]); expect(await page.$eval('#hint', e => e.textContent)).toMatch(/against the rules/);
    await page.keyboard.press('KeyR'); await wait(150); expect(await run((S, G) => [G.esky.length, !!S.R.fish, G.stats.released])).toEqual([1, false, 1]);
  });
  it('on Easy the wrong size can\'t be kept, and over the limit never can', async () => {
    await run((S, G) => { G.diff = 'easy'; }); await beach(); await hook('whiting', 18); expect((await playFight()).show).toBe('whiting'); await page.keyboard.press('KeyE'); await page.keyboard.press('KeyE'); await wait(150); expect(await run((S, G) => [G.esky.length, !!S.R.fish])).toEqual([1, true]); await page.keyboard.press('KeyR');
    await run((S, G) => { delete G.diff; G.esky = [{ id: 'jungleperch', cm: 30, age: 0 }, { id: 'whiting', cm: 27, age: 0 }]; }); await hook('jungleperch', 28); await run(S => { S.R.fish.phase = 'bite'; }); expect((await playFight()).show).toBe('jungleperch'); expect(await page.$eval('#fishcard', e => e.textContent)).toMatch(/You have 1 already/);
    await page.keyboard.press('KeyE'); await page.keyboard.press('KeyE'); await wait(150); expect(await run((S, G) => [G.esky.length, !!S.R.fish])).toEqual([2, true]); await page.keyboard.press('KeyR');
  });
  it('a full esky takes no more', async () => {
    await run((S, G) => { G.esky = [{ id: 'barra', cm: 100, age: 0 }]; }); await beach(); await hook('flathead', 60); expect((await playFight()).show).toBe('flathead'); await page.keyboard.press('KeyE'); await wait(150); expect(await run((S, G) => [G.esky.length, !!S.R.fish])).toEqual([1, true]); expect(await page.$eval('#hint', e => e.textContent)).toMatch(/esky is full/); await page.keyboard.press('KeyR'); await run((S, G) => { G.esky = []; });
  });
  it('prawns get eaten, lures are lost with the line, and with none left you can\'t throw', async () => {
    await beach(); const n = await run((S, G) => { G.tackle = { lure: 'bait', line: 'medium' }; const a = G.box.lures.bait; S.lostLure(); return [a - G.box.lures.bait]; }); expect(n).toEqual([1]);
    expect(await run((S, G) => { const was = G.box.lures; G.box.lures = { popper: 1 }; const a = [S.canCast(), G.tackle.lure]; S.lostLure(); a.push(S.canCast()); G.box.lures = was; return a; })).toEqual([true, 'popper', false]);
  });
  it('a barra fights in the air, and A and D lean the rod instead of walking', async () => {
    await beach(); await run((S, G) => { G.tackle = { lure: 'minnow', line: 'heavy' }; }); await hook('barra', 75); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.phase === 'fight', { polling: 10 }); const x0 = await run((S, G) => G.p.z); await page.keyboard.down('KeyD'); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.fight && window.__days2.R.fish.fight.mode === 'leap', { timeout: 20000, polling: 20 }); await wait(330); await q.shot('leap');
    expect(await run((S, G) => [S.R.fish.lean, Math.abs(G.p.z)])).toEqual([1, x0]); await page.keyboard.up('KeyD'); await run(S => S.stopFishing());
  });
  // (-99: this fish can't get away while the pictures are taken, however slow the PC is)
  it('a big arrow shows which way to lean, away from the fish, and a big word says hold or let go', async () => {
    await beach(); await run((S, G) => { G.tackle = { lure: 'bait', line: 'heavy' }; }); await hook('jack', 40); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.phase === 'fight', { polling: 10 });
    const see = async (mode, dir, key) => { if (key) await page.keyboard.down(key); await run((S, G, a) => { Object.assign(S.R.fish.fight, { mode: a.mode, dir: a.dir, modeT: 9, tension: 0.5, left: 0.7, rise: 0, snag: -99, over: -99, slack: -99, air: 0 }); }, { mode, dir }); await wait(150); const r = await page.evaluate(() => [document.getElementById('leanto') ? document.getElementById('leanto').className : '', document.querySelector('#leanto b') ? document.querySelector('#leanto b').textContent : '', document.querySelector('#fishbar .fdo').textContent.replace(/^\S+ /, '')]); if (key) await page.keyboard.up(key); return r; };
    expect(await see('run', -1)).toEqual(['on right', 'D', 'LET GO']); const yaw = await run((S, G) => G.p.yaw); expect(await see('run', -1, 'ArrowRight')).toEqual(['on right good', 'D', 'LET GO']); expect(await run((S, G) => G.p.yaw)).toBe(yaw);
    expect(await see('dive', 1)).toEqual(['on left', 'A', 'HOLD']); expect(await see('dive', 1, 'KeyD')).toEqual(['on left bad', 'A', 'HOLD']); expect((await see('swim', 1))[0]).toBe(''); await see('dive', 1); await q.shot('lean'); await run(S => S.stopFishing());   /* (the picture last: it is slow, and a dive you don't hold ends the fight) */
  });
  it('a lesson stops the game until it is closed, and messages wait until the fish is in', async () => {
    await beach(); await run((S, G) => { S.R.noLessons = false; for (const k of ['walk', 'rod', 'fishing', 'fishleap', 'fishdive', 'fishshake']) G.flags['tip_' + k] = 1; for (const k of ['fishfight', 'fishlean']) delete G.flags['tip_' + k]; G.tackle = { lure: 'bait', line: 'heavy' }; }); await hook('jack', 40); await page.waitForFunction(() => window.__days2.R.lesson && (window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })), true), { polling: 10 });   // (a key in the first moment: too soon to have read it)
    const still = () => run((S, G) => [S.R.fish.phase, S.R.fish.fight.left, G.hour]), a = await still(); await wait(1000); await q.shot('lesson'); expect(await still()).toEqual(a); expect(await page.$eval('#lesson h3', e => e.textContent)).toBe('Fish on!');
    await page.keyboard.press('Space'); await wait(100); expect(await page.$eval('#lesson h3', e => e.textContent)).toBe('The big arrow'); await wait(1000); await page.keyboard.press('Space'); await wait(100); expect(await page.$eval('#lesson', e => e.className)).toBe('');
    await run((S, G) => { S.R.noLessons = true; S.toast('Something long enough to read slowly', 'tip'); S.toast('And another thing', 'warn'); }); await wait(300); expect(await page.$eval('#toasts', e => getComputedStyle(e).visibility)).toBe('hidden'); expect(await still()).not.toEqual(a);
    await run(S => S.stopFishing()); await wait(400); expect(await page.$$eval('#toasts .toast:not(.out)', l => l.filter(e => /long enough|another thing/.test(e.textContent)).length)).toBeLessThanOrEqual(1);
  });
  it('swimming takes both hands: no rod, no casting, a line out is dropped, and the rod comes back on land', async () => {
    await beach(); await run((S, G) => { G.tackle = { lure: 'bait', line: 'medium' }; S.startFishing(S.R.camera.position.x + 10, 500); G.p.x = S.shoreX(500) + 45; G.p.y = -1; Object.assign(S.R.fish, { px: G.p.x, pz: G.p.z }); }); await page.waitForFunction(() => window.__days2.R.swim, { timeout: 15000 }); await wait(500);
    expect(await run((S, G) => { const o = [!!S.R.fish, G.p.held, S.tryCast()]; S.selectSlot('rod'); return [...o, G.p.held, S.R.vm.visible]; })).toEqual([false, 'hands', false, 'hands', false]);
    await run((S, G) => { G.p.x = S.shoreX(500) - 3; G.p.y = S.heightAt(G.p.x, 500); }); await page.waitForFunction(() => window.__days2.G.p.held === 'rod', { timeout: 15000 });
  });
  it('paddling takes both hands, and the blade in the water goes backwards when you go forwards', async () => {
    const r = await run((S, G) => {
      G.own = { ...G.own, kayak: 1 }; S.setBoat('kayak'); Object.assign(S.R.boat.b, { x: -100, z: 400, yaw: 0 }); S.selectSlot('rod'); S.getIn(); const o = [G.p.held]; S.selectSlot('rod'); o.push(G.p.held);
      const low = key => { S.R.keys = { [key]: true }; let was = null, back = 0, n = 0; for (let i = 0; i < 240; i++) { S.R.aboard(1 / 60); const p = S.R.boatModel.userData.paddle; p.updateMatrix(); const e = p.matrix.elements, side = e[1] > 0 ? -1 : 1, z = e[2] * side, y = e[1] * side; if (was && was[0] === side && y < -0.2 && i > 60) { back += Math.sign(z - was[1]); n++; } was = [side, z]; } return back / n; };
      o.push(low('KeyW') > 0.95, G.p.held, low('KeyS') < -0.95); S.R.keys = {}; S.leaveBoat(); G.p.x = S.shoreX(500) - 3; G.p.z = 500; G.p.y = S.heightAt(G.p.x, 500); return o;
    }); expect(r).toEqual(['hands', 'rod', true, 'hands', true]);
  });
  it('all twelve can be held up, each with its own look', async () => {
    for (const [id, cm] of [['whiting', 30], ['flathead', 60], ['jungleperch', 32], ['barra', 90], ['jack', 45], ['gt', 85], ['queenfish', 80], ['coraltrout', 55], ['sooty', 36], ['eel', 75], ['tarpon', 38], ['mackerel', 65]]) {
      await beach(); await hook(id, cm); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.fight, { polling: 10 }); await run(S => { S.R.fish.fight.left = 0.0001; S.R.fish.fight.mode = 'swim'; S.R.fish.fight.modeT = 9; S.R.fish.fight.tried = true; S.R.mouseDown = true; }); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.phase === 'show', { timeout: 8000 }); await run(S => { S.R.mouseDown = false; }); await wait(900); await q.shot('fish-' + id); await page.keyboard.press('KeyR'); await wait(100);
    }
    expect(await run((S, G) => Object.keys(G.fish).length)).toBe(12); await page.keyboard.press('KeyJ'); await wait(500); await q.shot('fishbook'); await page.keyboard.press('KeyJ');
  });
  it('every place on the map is the water it looks like', async () => {
    expect(await run(S => [[-700, 40], [-790, -120], [-365, -60], [-330, -200], [S.shoreX(500) + 20, 500], [S.shoreX(-800) + 20, -800], [370, 215], [930, 200], [620, -700], [S.MOORING.x, S.MOORING.z]].map(p => S.spotAt(...p)))).toEqual(['river', 'creek', 'mangrove', 'mangrove', 'beach', 'headland', 'reef', 'outer', 'deep', 'river']);
const cover = await run(S => [S.coverAt(S.MOORING.x, S.MOORING.z), S.coverAt(S.shoreX(500) + 20, 500)]); expect(cover[0]).toBeGreaterThanOrEqual(0.8); expect(cover[1]).toBe(0);
  });
  const shop = () => run((S, G) => { S.stopFishing(); S.R.shopSay = null; S.openPanel('shop', { id: 'bait' }); }), rod = id => `[data-a="buy"][data-id="${id}"]`;
  const buyRod = async id => { await wait(200); const words = await page.$eval(rod(id), b => { b.scrollIntoView({ block: 'center' }); return b.textContent; }); await q.shot('rodshop-' + id); await page.$eval(rod(id), b => b.click()); await wait(100); await run(S => S.closePanel()); return words; };
  it('Old Mick sells three better rods: a new one is the one you use, 5 swaps them, and each fights its own way', async () => {
    await beach(); await run((S, G) => { G.day = 6; G.money = 1100; G.tackle.lure = 'slug'; G.tackle.line = 'medium'; }); const got = {};
    const look = async id => { await run(S => { S.stopFishing(); S.selectSlot('hands'); S.selectSlot('rod'); }); await wait(900); expect(await run(S => [S.heldId(), S.R.vmId])).toEqual([id, id]); await q.shot('rod-' + id); await hook('whiting', 25); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.phase === 'fight', { timeout: 15000 }); got[id] = await run(S => { const f = S.R.fish.fight; S.stopFishing(); return { wide: f.wide, load: f.load, small: f.small }; }); };
    await look('rod'); for (const id of ['lightrod', 'reefrod', 'gamerod']) { await shop(); await buyRod(id); await look(id); }
    expect(await run((S, G) => G.money)).toBe(0); expect(got.lightrod.wide).toBeGreaterThan(got.rod.wide); expect(got.gamerod.wide).toBeLessThan(got.rod.wide - 0.05); expect(got.gamerod.small).toBeGreaterThan(0.9); expect(got.lightrod.load).toBeLessThan(0.1); expect(got.gamerod.load).toBe(0);
    const seen = await run(S => { const out = []; for (let i = 0; i < 4; i++) { S.selectSlot('rod'); out.push(S.heldId()); } return out; }); expect([...seen].sort()).toEqual(['gamerod', 'lightrod', 'reefrod', 'rod']);
  });
  it('a big fish on the light rod: it creaks, then snaps. You still have the others, and Mick mends it for $30', async () => {
    await beach(); await run((S, G) => { while (S.heldId() !== 'lightrod') S.selectSlot('rod'); G.tackle.line = 'heavy'; G.money = 30; }); await hook('gt', 100); await page.waitForFunction(() => window.__days2.R.fish && window.__days2.R.fish.phase === 'fight', { timeout: 15000 });
    await playFight(); await wait(300); await q.shot('rod-snapped'); expect(await page.$eval('#hint', e => e.textContent)).toMatch(/SNAP! .*Light Rod.*mend it for \$30/); expect(await run((S, G) => [G.inv.lightrod || 0, G.flags.snapped.lightrod, S.heldId() !== 'lightrod', S.R.fish])).toEqual([0, 1, true, null]);
    await run(S => S.saveGame()); expect(await run(() => JSON.stringify(localStorage.getItem('days100two_v1')).includes('snapped'))).toBe(true);
    await shop(); expect(await buyRod('lightrod')).toBe('Mend $30'); expect(await run((S, G) => [G.money, G.inv.lightrod, G.flags.snapped.lightrod || 0, S.heldId()])).toEqual([0, 1, 0, 'lightrod']);
    await run((S, G) => { for (const id of ['lightrod', 'reefrod', 'gamerod']) delete G.inv[id]; S.unpick('rod'); S.selectSlot('hands'); S.selectSlot('rod'); }); expect(await run(S => S.heldId())).toBe('rod');
  });
  it('the empty hand is out of sight until it reaches for something', async () => {
    await run(S => { S.stopFishing(); S.selectSlot('hands'); }); await wait(900); expect(await run(S => S.R.vm.visible)).toBe(false); await run(S => S.swingNow(0.22)); await wait(200); expect(await run(S => S.R.vm.visible)).toBe(true); await wait(1500); expect(await run(S => S.R.vm.visible)).toBe(false);
  });
});

it('game 1\'s saves are exactly as they were, nothing wrote to them, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
