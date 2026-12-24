// Takes the front page's pictures in the built game (dist/), at Ultra, and writes them to site/pictures/.
//   node build.mjs, then node tools/pictures.mjs [beach fish paddle dive], then build again
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';
import { chrome, settings, title, begin, wait } from './chrome.mjs';

const TO = join(import.meta.dirname, '..', 'site', 'pictures'); mkdirSync(TO, { recursive: true });
const only = process.argv.slice(2), want = n => !only.length || only.includes(n), TRY = process.env.YAWS;   // YAWS=0,1,2 tries the beach picture looking those ways
const site = await serve(), c = await chrome();
try {
  const page = await c.browser.newPage(); page.on('dialog', d => d.accept()); page.on('pageerror', e => console.log('error', e.message)); await page.setViewport({ width: 1600, height: 900 });
  await page.evaluateOnNewDocument(s => localStorage.setItem('days100two_v1_set', s), settings(4));
  await page.goto(`http://localhost:${site.port}/play/`); await title(page); await page.evaluate(() => { const R = window.__days2.R; R.noLessons = R.noStory = R.noCrocs = true; }); await begin(page);
  await page.addStyleTag({ content: '#hud,#panel,#nums,#title{visibility:hidden!important} body>div:not(#loading):not(#fade):not(#vignette){visibility:hidden!important}' });
  const run = (fn, arg) => page.evaluate(`(() => { const S = window.__days2; return (${fn})(S, S.G, ${JSON.stringify(arg)}); })()`);
  const until = (fn, ms = 60000) => page.waitForFunction(`(() => { const S = window.__days2; return (${fn})(S, S.G); })()`, { timeout: ms, polling: 50 });
  const shot = async (n, width) => { await sharp(await page.screenshot()).resize(width).webp({ quality: 82 }).toFile(join(TO, n + '.webp')); console.log(n); };
  await run((S, G) => { G.hour = 9.5; G.weather = 'clear'; G.weatherHrs = 99; if (S.R.panel) S.closePanel(); S.selectSlot('hands'); });
  const stand = (x, z, yaw, pitch) => run((S, G, a) => { while (S.R.panel) S.closePanel(); const p = G.p; p.x = a[0]; p.z = a[1]; p.y = S.R.ground = S.groundAt(a[0], a[1]); p.vy = 0; p.yaw = a[2]; p.pitch = a[3]; }, [x, z, yaw, pitch]);
  const Z = +(process.env.Z || 500), x = await run((S, G, z) => { let x = S.shoreX(z); while (S.depthAt(x, z) > 0) x--; return x; }, Z);

  // the top of the page: along the beach
  if (want('beach')) for (const [i, yaw] of (TRY || '-2.6').split(',').entries()) { await stand(x - 3, Z, +yaw, 0.02); await wait(2500); await shot(TRY ? 'try' + i : 'beach', TRY ? 640 : 1600); }

  if (want('fish')) {   // a barramundi in the air
    await stand(x - 2, Z, -Math.PI / 2, -0.1); await run((S, G) => { G.tackle = { lure: 'minnow', line: 'heavy' }; S.selectSlot('rod'); }); await wait(1200);
    await run((S, G, z) => { S.startFishing(S.R.camera.position.x + 10, z); Object.assign(S.R.fish, { id: 'barra', cm: 75, phase: 'bite', t: 5, click: true }); }, Z);
    await until(S => S.R.fish && S.R.fish.phase === 'fight'); await run(S => { const f = S.R.fish.fight; f.plan = ['leap']; f.modeT = 0; }); await wait(+(process.env.LEAP || 450)); await shot('fish', 960); await run(S => { S.stopFishing(); S.selectSlot('hands'); });
  }
  if (want('paddle')) {   // ISLE: the island's middle, and where the kayak is from there
    await run((S, G) => { G.own.kayak = 1; S.setBoat('kayak', S.MOORING); S.placeBoat(); S.getIn(); S.R.lesson = null; if (S.R.panel) S.closePanel(); });
    console.log('kayak', await run((S, G, [ix, iz, dx, dz]) => { const b = S.R.boat.b; b.x = G.boat.x = ix + dx; b.z = G.boat.z = iz + dz; b.yaw = G.p.yaw = Math.atan2(dx, dz); G.p.pitch = -0.08; return [b.x, b.z, S.seaDepth(b.x, b.z)]; }, (process.env.ISLE || '170,-330,-190,120').split(',').map(Number)));
    await page.keyboard.down('KeyW'); await wait(2300); await shot('paddle', 960); await page.keyboard.up('KeyW'); await run(S => S.leaveBoat());
  }
  if (want('dive')) {   // over the coral at the northern island (as in game/tests/browser/reef.test.js)
    await run((S, G) => { G.day = 30; G.hour = 10; G.flags.exportNudge = 30; G.inv.mask = 1; while (S.R.panel) S.closePanel(); S.R.dive = false; let best = null; for (let r = 80; r < 170; r += 4) for (let a = 0; a < 6.28; a += 0.12) { const x = 170 + Math.cos(a) * r, z = -330 + Math.sin(a) * r, d = S.seaDepth(x, z); if (d < 2.4 || d > 4) continue; let n = 0; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (S.coralIn(Math.round(x / 1.9) + i, Math.round(z / 1.9) + j)) n++; if (!best || n > best[2]) best = [x, z, n]; } const p = G.p; p.x = best[0]; p.z = best[1]; p.y = S.swimLevel(); p.vy = 0; p.pitch = -0.2; S.R.ground = S.groundAt(p.x, p.z); });
    await until(S => S.R.swim); await run(S => { S.DIVE_NOW.left = 1; if (S.REEF_NOW.turtle) S.REEF_NOW.turtle.t = 0; }); await until(S => S.REEF_NOW.fish.length > 5); await until(S => S.REEF_NOW.turtle && S.REEF_NOW.turtle.on);
    await page.keyboard.press('KeyC'); await wait(900); await run((S, G) => { const t = S.REEF_NOW.turtle, p = G.p, c = S.R.camera.position; t.x = c.x + 1; t.z = c.z - 2.6; t.y = c.y - 0.45; t.yaw = 1.2; p.yaw = -0.35; p.pitch = -0.2; }); await wait(200); await shot('dive', 960);
  }
} finally { await c.close(); await site.close(); }
