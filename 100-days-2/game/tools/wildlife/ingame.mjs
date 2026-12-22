// Puts the animals into the real game, in its own light, and photographs them.   node tools/wildlife/ingame.mjs <folder for the pictures>
// It runs the source as it is now on its own small server, in a throwaway browser: no save is touched.
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, title, SETTINGS, wait } from '../../tests/browser/browser.js';
const ROOT = resolve(import.meta.dirname, '..', '..'), out = resolve(process.argv[2] || 'pictures'); mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'silent', server: { port: 5197, strictPort: false, hmr: false, watch: null } }); await server.listen(); const b = await launch({ width: 1400, height: 800 });
try {
  const page = await b.browser.newPage(), errors = []; let stage = 'before the animals'; const bad = t => errors.push(stage + ': ' + t.slice(0, 160)); page.on('pageerror', e => bad(String(e && e.message || e))); page.on('response', r => { if (r.status() > 399 && !/favicon/.test(r.url())) bad(r.status() + ' ' + r.url()); }); page.on('console', m => { if ((m.type() === 'error' && !/404/.test(m.text())) || /did not load/.test(m.text())) bad(m.text()); });
  await page.evaluateOnNewDocument(s => { localStorage.setItem('days100two_v1_set', s); sessionStorage.setItem('stranded_new', '1'); }, SETTINGS.replace('"quality":2', '"quality":3'));
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'load', timeout: 60000 }); await title(page); await page.click('#tNew'); await page.click('#iSkip'); await page.waitForFunction(() => window.__days2.R.started, { timeout: 30000 });
  stage = 'with the animals'; const info = await page.evaluate(async () => {
    const S = window.__days2, { G, R } = S, W = await import('/src/models/wildlife.js'), h = S.heightAt; const t0 = performance.now(); await W.loadWildlife(Object.keys(W.WILDLIFE)); const loadMs = Math.round(performance.now() - t0);
    // the flattest dry sand near the start, and the sea off it
    let best = null; for (let x = G.p.x - 150; x < G.p.x + 150; x += 6) for (let z = G.p.z - 150; z < G.p.z + 150; z += 6) { const c = h(x, z); if (c < 1.4 || c > 3.5) continue; let v = 0; for (let i = -9; i <= 9; i += 3) for (let j = -3; j <= 9; j += 3) v += Math.abs(h(x + i, z + j) - c); for (const n of S.NODES || []) if (Math.abs(n.x - x) < 10 && n.z > z - 5 && n.z < z + 11) v += 3; if (!best || v < best.v) best = { x, z, v }; }
    let deep = null; for (let x = -480; x < 480; x += 20) for (let z = -480; z < 480; z += 20) { let hi = -99; for (let i = -24; i <= 24; i += 12) for (let j = -24; j <= 24; j += 12) hi = Math.max(hi, h(x + i, z + j)); if (!deep || hi < deep.hi) deep = { x, z, hi }; }
    const all = window.__zoo = []; const put = (n, x, z, y, yaw) => { const a = W.wildlife(n); a.name = n; a.g.position.set(x, y === undefined ? h(x, z) : y, z); a.g.rotation.y = yaw; R.scene.add(a.g); all.push(a); };
    ['Croc', 'Cassowary', 'Wallaby', 'Pelican', 'SeaEagle', 'Hen', 'Goanna', 'MudCrab'].forEach((n, i) => { const f = [[-4.4, -1.5], [-0.6, -0.8], [1.3, 0.2], [2.7, 0.4], [3.8, 0.9], [2.4, 2.4], [0.2, 2.2], [1.45, 3.1]][i]; put(n, best.x + f[0], best.z + f[1], undefined, n === 'Croc' ? 1.0 : n === 'Goanna' ? 1.2 : 0.35); });
    const sea = (R.sea && R.sea.y) || 0; put('Whale', deep.x + 3, deep.z - 14, sea - 0.5, 1.2); put('Dolphin', deep.x - 2.5, deep.z - 2, sea - 0.05, 1.3); put('Turtle', deep.x + 1.2, deep.z + 2.4, sea - 0.05, 0.9); put('Stingray', deep.x - 1.5, deep.z + 2.6, sea + 0.10, 0.7); put('BoxJelly', deep.x + 3.0, deep.z + 2.4, sea + 0.05, 0);
    let last = performance.now(); (function tick() { const n = performance.now(); for (const a of all) a.step(Math.min(0.05, (n - last) / 1000), 0); last = n; requestAnimationFrame(tick); })(); return { best, deep, loadMs, sea };
  });
  console.log(JSON.stringify(info));
  const view = async (file, x, z, y, pitch) => { await page.evaluate((x, z, y, pitch) => { const { G, R, heightAt } = window.__days2; R.invuln = 1e9; G.hour = 10.5; G.weather = 'clear'; G.weatherHrs = 99; window.__hold && clearInterval(window.__hold); const on = () => { Object.assign(G.p, { x, z, y: y === null ? heightAt(x, z) : y, vy: 0, yaw: 0.12, pitch }); }; on(); window.__hold = setInterval(on, 5); }, x, z, y, pitch); await wait(1500); await page.screenshot({ path: join(out, file) }); };
  await view('ingame-land.png', info.best.x, info.best.z + 5.6, null, -0.20); await page.evaluate(() => { for (const a of window.__zoo) a.play({ Croc: 'Gape', Cassowary: 'Threat', Wallaby: 'Eating', Pelican: 'Glide', SeaEagle: 'Glide', Hen: 'Threat', Goanna: 'Threat', MudCrab: 'Threat', Whale: 'Wave' }[a.name] || 'Swim'); for (const a of window.__zoo) if (/Pelican|SeaEagle/.test(a.name)) a.g.position.y += 1.8; }); await view('ingame-land2.png', info.best.x, info.best.z + 5.6, null, -0.10); await view('ingame-sea.png', info.deep.x, info.deep.z + 8.5, info.sea + 1.0, -0.22);
  console.log(errors.length ? 'errors:\n  ' + errors.slice(0, 6).join('\n  ') : 'no page errors'); process.exitCode = errors.length ? 1 : 0;
} finally { await b.close(); await server.close(); }
