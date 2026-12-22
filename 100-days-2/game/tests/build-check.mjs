// Build check: the code rules that hold for every change.  node tests/build-check.mjs
// 1. LF line endings, no byte-order mark.            2. Every name is declared, imported or a known browser global.
// 3. src/data/ and src/game/ are pure rules: no three.js, no page, no runtime state R.
// 4. This game never touches game 1's saves: no code mentions their key, and ours can't be mistaken for it.
// 5. Nothing of game 1's story is left in the code.  6. Every sound the code plays exists.
// 7. three.js is r128, and the built page is one self-contained file, newer than the source.
import { readFileSync, statSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { parse } from 'acorn';
import { analyze } from 'eslint-scope';

const ROOT = resolve(import.meta.dirname, '..'), SRC = join(ROOT, 'src'), built = join(ROOT, 'dist', 'index.html');
/** browser globals the code may use: a new one goes in this list */
const GLOBALS = new Set(('Array Blob Boolean Date Error Event FileReader Float32Array Image Infinity Int16Array Int8Array JSON Map Math NaN Number Object Promise Set String URL URLSearchParams Uint16Array Uint32Array Uint8Array Uint8ClampedArray ' +
  'addEventListener alert confirm console devicePixelRatio document innerHeight innerWidth isFinite isNaN localStorage location matchMedia navigator parseFloat parseInt performance requestAnimationFrame screen sessionStorage setTimeout clearTimeout undefined window').split(' '));

let ok = true;
const check = (label, bad) => { console.log(`${bad.length ? 'FAIL' : 'ok  '}  ${label}`); bad.forEach(b => console.log('      ' + b)); if (bad.length) ok = false; };
const files = (function walk(d) { return readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [relative(ROOT, join(d, e.name)).split('\\').join('/')]); })(SRC);
const js = files.filter(f => f.endsWith('.js')), text = new Map([...files, 'index.html'].map(f => [f, readFileSync(join(ROOT, f), 'utf8')]));
const lines = (list, test) => list.flatMap(f => text.get(f).split('\n').flatMap((l, i) => test(l, f) ? [`${f}:${i + 1}: ${l.trim().slice(0, 110)}`] : []));

check(`${files.length} source files: LF line endings, no byte-order mark`, files.filter(f => text.get(f).includes('\r') || text.get(f).charCodeAt(0) === 0xfeff));

check(`every name in ${js.length} modules is known`, js.flatMap(f => {
  let sm; try { sm = analyze(parse(text.get(f), { ecmaVersion: 'latest', sourceType: 'module', locations: true, ranges: true }), { ecmaVersion: 2022, sourceType: 'module' }); } catch (e) { return [`${f}: does not parse: ${e.message}`]; }
  const missing = [...new Set(sm.globalScope.through.map(r => r.identifier.name))].filter(n => !GLOBALS.has(n));
  return missing.length ? [`${f}: ${missing.join(', ')}`] : [];
}));
check('every module that is imported is there', js.flatMap(f => [...text.get(f).matchAll(/(?:from|import)\s+'(\.[^'?]+)/g)].filter(m => !existsSync(join(ROOT, dirname(f), m[1]))).map(m => `${f}: ${m[1]}`)));

const pure = js.filter(f => /^src\/(data|game)\//.test(f)), code = l => !/^\s*(\/\/|\*|\/\*)/.test(l) && !/^import\b/.test(l);
check(`the rules (${pure.length} files) are pure: no three.js, no page, no R`, lines(pure, l => /^import\b.*['"]three['"]/.test(l) || (/^import\s.+\sfrom\s/.test(l) && !/from '(\.\.\/core\/|\.\.\/data\/|\.\.\/game\/|\.\/)/.test(l) && !/^import \{ (G|setG|newGameState)(, (G|setG|newGameState))* \} from '\.\.\/state\.js';$/.test(l)) ||
  (code(l) && (/\bTHREE\./.test(l) || /\b(document|window|localStorage|navigator|sessionStorage)\s*\./.test(l) || /(^|[^.\w$])R\.\w/.test(l)))));

// The welcome gift (src/world/gift.js) may look at game 1's save, and do nothing else with it: these two pieces of code, once each.
const LOOK = ["const GAME_1 = 'stranded100_v3';", 'localStorage.getItem(GAME_1)'], gift = text.get('src/world/gift.js'), look = f => l => f(LOOK.reduce((t, piece) => t.replace(piece, ''), l));
const key = /const SAVE_KEY = '([^']+)'/.exec(text.get('src/core/constants.js'))[1];
check(`the save key "${key}" is this game's own`, [
  ...(/^stranded/i.test(key) ? ['it starts like game 1\'s'] : []),
  ...(LOOK.every(piece => gift.split(piece).length === 2) && gift.split('GAME_1').length === 3 ? [] : ['src/world/gift.js does more than look at game 1\'s save']),
  ...lines(js.filter(f => f !== 'src/world/gift.js'), l => /stranded/i.test(l.replace(/\/\/.*$/, ''))), ...lines(['src/world/gift.js'], look(l => /stranded/i.test(l))),
  ...lines(['src/world/gift.js'], look(l => /Storage/.test(l))),
  ...lines(js.filter(f => f !== 'src/world/gift.js'), l => /(local|session)Storage\.(set|get|remove)Item\((?!key\b|SAVE_KEY\b|'days100two_|BROKEN\b|bk\(|k\b)/.test(l) || /(local|session)Storage\.clear/.test(l))
]);
// (Uncle Ray is in this game too: he is the ranger)
check('nothing of game 1\'s story is left', lines(files.concat('index.html'), l => /kestrel|wolf|wolves|tomas|grizzle|frostpeak|dust flats|deepwood|\bidol|petrel|whiskers|ice ghost/i.test(l)));
const sounds = new Set([...text.get('src/audio/audio.js').matchAll(/^  (\w+)\([^)]*\) \{/gm)].map(m => m[1]));
check(`every sound played exists (${sounds.size})`, js.flatMap(f => [...text.get(f).matchAll(/sfx\(([^()]*?)\)/g)].flatMap(m => [...m[1].split(',')[0].matchAll(/(?<!== )'(\w+)'/g)].map(q => q[1]).filter(n => !sounds.has(n)).map(n => `${f}: ${n}`))));

const three = createRequire(import.meta.url)('three/package.json').version;
check(`three.js is r128 (${three})`, three === '0.128.0' ? [] : [three]);
const page = readFileSync(built, 'utf8'), tags = [...page.matchAll(/<script\b([^>]*)>/g)].map(m => m[1]);
check('the built page is one self-contained file', [...(tags.length === 1 && !/\bsrc=/.test(tags[0]) ? [] : ['scripts: ' + tags.join(' | ')]), ...(/<link\b[^>]*\bhref=["'](?!data:)/.test(page) ? ['a <link> to another file'] : [])]);
check('the built page is newer than the source', files.concat('index.html').filter(f => statSync(join(ROOT, f)).mtimeMs > statSync(built).mtimeMs));
console.log(`\n${(statSync(built).size / 1e6).toFixed(1)} MB. ${ok ? 'PASS' : 'FAIL: see above'}`);
process.exit(ok ? 0 : 1);
