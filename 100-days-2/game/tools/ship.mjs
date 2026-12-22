// The release: copies the built game to 100-days-2/release/, then opens that copy in a throwaway Chrome and plays its first minute:
// start, save, close, continue. Game 1's saves sit beside it and must not change. Run through `npm run ship`.
import { copyFileSync, mkdirSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), to = join(ROOT, '..', 'release', '100-Days-2.html');
mkdirSync(join(ROOT, '..', 'release'), { recursive: true }); copyFileSync(join(ROOT, 'dist', 'index.html'), to);
const say = (ok, t) => { console.log((ok ? 'ok    ' : 'FAIL  ') + t); if (!ok) process.exitCode = 1; };
process.env.BUILT = to; const { player, wait } = await import('../tests/browser/browser.js'), q = await player();
try {
  await q.begin(); await wait(1500); const day = await q.run((S, G) => { G.day = 7; G.money = 123; S.saveGame(); return G.day; }); say(day === 7, 'a new adventure starts, and saves');
  await q.reload(); const t = await q.page.$eval('#tContinue', e => e.textContent); say(/Day 7/.test(t), 'the title offers it again: ' + t); await q.page.click('#tContinue'); await q.page.waitForFunction(() => window.__days2.R.started); say(await q.run((S, G) => G.money) === 123, 'and it goes on where it stopped');
  const c = await q.clean(); say(!c.errors.length, 'no errors ' + c.errors.join(' | ')); say(c.game1 && !c.strays.length, 'game 1\'s saves are untouched');
} finally { await q.close(); }
console.log('\nrelease/100-Days-2.html  ' + (statSync(to).size / 1e6).toFixed(1) + ' MB  sha256 ' + createHash('sha256').update(readFileSync(to)).digest('hex').slice(0, 16));
