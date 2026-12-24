// Takes the front page's pictures in the built game (dist/), at Ultra, and writes them to site/pictures/.   node build.mjs, then node tools/pictures.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';
import { chrome, settings, title, begin, wait } from './chrome.mjs';

const TO = join(import.meta.dirname, '..', 'site', 'pictures'); mkdirSync(TO, { recursive: true });
const only = process.argv.slice(2), want = n => !only.length || only.includes(n);
const site = await serve(), c = await chrome();
try {
  const page = await c.browser.newPage(); page.on('dialog', d => d.accept()); page.on('pageerror', e => console.log('error', e.message)); await page.setViewport({ width: 1600, height: 900 });
  await page.evaluateOnNewDocument(s => localStorage.setItem('days100two_v1_set', s), settings(4));
  await page.goto(`http://localhost:${site.port}/play/`); await title(page); await page.evaluate(() => { const R = window.__days2.R; R.noLessons = R.noStory = R.noCrocs = true; }); await begin(page);
  await page.addStyleTag({ content: '#hud,#panel,#nums,#fishui,#title{visibility:hidden!important}' });
  const run = (fn, arg) => page.evaluate(`(() => { const S = window.__days2; return (${fn})(S, S.G, ${JSON.stringify(arg)}); })()`);
  const shot = async (n, width) => { const png = await page.screenshot(); await sharp(png).resize(width).webp({ quality: 82 }).toFile(join(TO, n + '.webp')); console.log(n); };
  await run((S, G) => { G.hour = 9.5; G.weather = 'clear'; G.weatherHrs = 99; const p = G.p; p.held = 'hands'; if (S.R.panel) S.closePanel(); });
  const stand = (x, z, yaw, pitch) => run((S, G, a) => { while (S.R.panel) S.closePanel(); const p = G.p; p.x = a[0]; p.z = a[1]; p.y = 9; p.y = S.R.ground = S.groundAt(a[0], a[1]); p.vy = 0; p.yaw = a[2]; p.pitch = a[3]; }, [x, z, yaw, pitch]);
  const at = await run((S, G) => [S.R.start.x, S.R.start.z, G.p.yaw]); console.log('start', at);
  if (want('look')) for (let i = 0; i < 8; i++) { await stand(at[0], at[1], i * Math.PI / 4, -0.05); await wait(900); await shot('look' + i, 480); }
} finally { await c.close(); await site.close(); }
