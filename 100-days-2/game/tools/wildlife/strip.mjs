// Film strips and movement pages. look.mjs --strip runs this:
//   node tools/wildlife/look.mjs <folder> [names] --strip [--old=<folder with older .glb files>] [--no-pages] [--no-pictures]
// For each movement one picture, <name>-<movement>.webp: eight moments, from the side and from above, over a ruler, and a foot chart. For each
// model one page, <name>.html, that plays them. With --old, the older model is above (pictures) or beside (page) the one there is now.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { launch } from '../../tests/browser/browser.js';
import { MODELS, measure } from './feet.mjs';

const HERE = import.meta.dirname, TITLE = { Hermit: 'Hermit crab', HermitTall: 'Hermit crab (long shell)', Gull: 'Silver gull', YoungGull: 'Young silver gull', SeaEagle: 'Sea eagle', YoungEagle: 'Young sea eagle', MudCrab: 'Mud crab', BoxJelly: 'Box jellyfish', Man: 'Man (raw file)' }, SPLIT = { Man: 'the raw file the people were made from' };
/** this page's code and three.js in one piece */
async function bundle(file) { const out = await build({ configFile: false, root: HERE, logLevel: 'error', build: { write: false, minify: true, lib: { entry: join(HERE, file), formats: ['es'], fileName: 'page' } } }); return [].concat(out)[0].output[0].code; }
const slim = info => ({ size: info.size, scale: info.scale, base: info.base, water: info.water, clips: Object.fromEntries(Object.entries(info.clips).map(([n, c]) => [n, { secs: c.secs, off: c.off, gait: c.gait, game: c.game, speed: c.speed, way: c.way, feet: c.feet.map(f => ({ joint: f.joint, tip: f.tip, name: f.name, down: f.down.map(d => d ? 1 : 0).join('') })) }])) });
function people() { const t = readFileSync(resolve(HERE, '..', '..', 'src', 'models', 'people.js'), 'utf8'), get = k => Object.fromEntries([...t.match(new RegExp(k + ' = \\{([^}]*)\\}'))[1].matchAll(/(\w+): ([\d.]+)/g)].map(m => [m[1], +m[2]])); return { tall: get('TALL'), head: get('HEAD') }; }
const words = c => [`${c.secs.toFixed(2)} seconds long.`, c.game && c.off ? `The ruler (metres) slides at ${c.game.toFixed(2)} m/s, the speed the game moves it.` : c.game ? `The ruler (metres) slides at ${c.game.toFixed(2)} m/s, the speed the game moves it. A foot that is down should stay at the same number.` : c.speed ? `The ruler (metres) slides at ${c.speed.toFixed(2)} m/s, the speed of its own feet. A foot that is down should stay at the same number.` : 'The ruler is in metres.'].join(' ');
const html = (page, code) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Movements</title><style>
body{margin:0;padding:14px 20px;font:17px/1.45 system-ui,"Segoe UI",sans-serif;color:#191919;background:#fff}h1{font-size:26px;margin:0 0 8px}button,select{font:inherit;padding:7px 13px;margin:0 6px 6px 0;border:1px solid #999;border-radius:7px;background:#f4f4f2;color:inherit;cursor:pointer}button.on{background:#191919;color:#fff}button:focus-visible{outline:3px solid #257de0}#view{display:block;touch-action:none;cursor:grab;border-radius:8px}#panes{display:flex;gap:4px;margin-top:8px}.pane{flex:1;min-width:0}.pane canvas{display:block;margin-top:4px;touch-action:none;cursor:pointer}#bar{margin-top:10px}#speed{width:200px;vertical-align:middle}#fast{display:inline-block;width:3.2em}p{margin:6px 0}</style>
<h1 id="name"></h1><div id="clips"></div><div id="wrap"><canvas id="view"></canvas><div id="panes"></div></div>
<div id="bar"><button id="play">⏸ Pause</button><button id="back">◀ One frame back</button><button id="next">One frame on ▶</button><label>Speed <input id="speed" type="range" min="0.1" max="2" step="0.05" value="1"> <span id="fast">1.0×</span></label> <label id="slideBox"><input id="slide" type="checkbox" checked> The ground slides by</label></div>
<div id="views"></div><p id="note"></p><p>Drag the picture to turn it, roll the wheel to go nearer. Space: pause. Arrow keys: one frame. Click on the chart to go to that moment.</p>
<script>window.PAGE=${JSON.stringify(page).replace(/</g, '\\u003c')};
(async()=>{const z=Uint8Array.from(atob("${gzipSync(code, { level: 9 }).toString('base64')}"),c=>c.charCodeAt(0)),t=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text(),s=document.createElement('script');s.type='module';s.textContent=t;document.body.append(s)})()</script></html>`;

export async function strip(argv) {
  const only = argv.slice(1).filter(a => !a.startsWith('--')), old = (argv.find(a => a.startsWith('--old=')) || '').slice(6), out = resolve(argv[0] || 'pictures'); mkdirSync(out, { recursive: true }); for (const n of only) if (!MODELS[n]) throw new Error('No model called ' + n + '. There are: ' + Object.keys(MODELS).join(', '));
  const [page1, page2] = await Promise.all([bundle('strip-page.js'), bundle('player-page.js')]), b = await launch({ width: 1200, height: 900 }), errors = []; let total = 0; const save = (name, data) => { total += data.length; writeFileSync(join(out, name), data); };
  try {
    const page = await b.browser.newPage(); page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); await page.setContent('<!doctype html><link rel=icon href="data:,"><body>'); await page.addScriptTag({ content: page1, type: 'module' }); await page.waitForFunction(() => window.started, { timeout: 20000 });
    for (const name of Object.keys(MODELS).filter(n => !only.length || only.includes(n))) {
      const k = MODELS[name], t0 = Date.now(), file = basename(k.file), was = old && join(resolve(old), file), title = TITLE[name] || name, panes = [], infos = [];
      if (was && existsSync(was)) { infos.push(await measure(name, was)); panes.push({ label: 'Before', glb: readFileSync(was).toString('base64') }); }
      infos.push(await measure(name)); panes.push({ label: panes.length ? 'After' : 'As it is today' + (SPLIT[name] ? ', ' + SPLIT[name] : ''), glb: readFileSync(k.file).toString('base64') }); panes.forEach((p, i) => Object.assign(p, { info: slim(infos[i]) }, k.people ? people() : {}));
      const pick = argv.find(a => a.startsWith('--only=')), few = pick && pick.slice(7).split(','), clips = [...new Set(infos.flatMap(i => Object.keys(i.clips)))].filter(c => !few || few.includes(c)), who = argv.includes('--no-pictures') ? [] : await page.evaluate(p => window.ready(p), panes);
      if (!argv.includes('--no-pictures')) for (const clip of clips) {
        const own = who.find(w => clip.startsWith(w)), c = infos[infos.length - 1].clips[clip] || infos[0].clips[clip], pic = async (f, a, to) => save(to + '.webp', Buffer.from((await page.evaluate((f, a) => window[f](a), f, a)).split(',')[1], 'base64'));
        await pic('strip', { clip, title: `${title}: ${clip}` + (who.length ? ` (${own || who[0]})` : ''), words: words(c), side: k.sideways ? 'x' : 'z', who: own || who[0], dark: name === 'BoxJelly' }, `${name}-${clip}`); if (who.length && !own && !few) await pic('crowd', { clip, title: `Everybody: ${clip}`, words: `${c.secs.toFixed(2)} seconds long. They all share one recording. From in front, at four moments.` }, `${name}-${clip}-everybody`);
      }
      if (!argv.includes('--no-pages')) save(name + '.html', Buffer.from(html({ name: title, sideways: !!k.sideways, panes }, page2)));
      console.log(name.padEnd(10), clips.length + ' movements', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    }
  } finally { await b.close(); }
  console.log(`${(total / 1048576).toFixed(1)} MB in ${out}`); if (errors.length) { console.log('errors:\n  ' + errors.slice(0, 5).join('\n  ')); process.exitCode = 1; }
}
