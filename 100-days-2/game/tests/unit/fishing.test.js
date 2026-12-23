// Fishing: who bites where, the eight fights played by simulated players, working a lure, and the law.
import { describe, it, expect, vi } from 'vitest';
import { FISH, SPOTS, FIGHT } from '../../src/data/fish.js';
import { LURES, LINES } from '../../src/data/lures.js';
vi.mock('../../src/gfx/update.js', () => ({}));   // load-order import: not needed in Node
const { ITEMS } = await import('../../src/data/items.js');
import { castPower, castDistance, CAST_TIME, partOfDay, biting, activity, pickFish, fishLength, weightOf, rawFrom, waitTime, nibbles, recordCatch, FISH_KINDS } from '../../src/game/fishing.js';
import { newFight, stepFight, pullOn, rodFor, band } from '../../src/game/fight.js';
import { newWork, stepWork, followRate, takesIt } from '../../src/game/lure.js';
import { mayKeep, ifWrong } from '../../src/game/limits.js';

/** the ones that take a hook; the mud crab is for pots */
const HOOKED = FISH_KINDS.filter(id => !FISH[id].pot);
/** the same luck every run */
const dice = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
/** the line each fish is meant to be caught on */
const RIGHT = { whiting: 'light', flathead: 'light', jungleperch: 'light', barra: 'medium', jack: 'heavy', gt: 'heavy', queenfish: 'medium', coraltrout: 'heavy', sooty: 'medium', eel: 'medium', tarpon: 'light', mackerel: 'medium', golden: 'medium', threadfin: 'medium', grunter: 'medium', cod: 'heavy', bream: 'light', spangled: 'heavy', redthroat: 'medium', tuskfish: 'heavy', nannygai: 'heavy', cobia: 'heavy', spanish: 'heavy', redemperor: 'heavy', mahi: 'medium', wahoo: 'heavy', yellowfin: 'heavy', sailfish: 'heavy', marlin: 'game' };
const COVER = { whiting: 0, flathead: 0.5, jungleperch: 0.7, barra: 0.8, jack: 1, gt: 0.7, queenfish: 0, coraltrout: 1, sooty: 0.7, eel: 0.7, tarpon: 0.5, mackerel: 0.7, golden: 0.7, threadfin: 0.5, grunter: 0.5, cod: 0.9, bream: 0.6, spangled: 0.8, redthroat: 0.6, tuskfish: 1, nannygai: 0.6, cobia: 0.4, spanish: 0.4, redemperor: 0.7, mahi: 0, wahoo: 0.2, yellowfin: 0, sailfish: 0, marlin: 0 };

/** somebody playing, `late` seconds behind. knows: which moves they have learned to answer (they pull on a jumping fish until they learn not to); lean: they use A and D */
function play(id, { late = 0.45, seed = 1, line = RIGHT[id], cm = FISH[id].cm[1], level = 'normal', knows = ['run', 'leap', 'dive'], lean = false, fps = 30, rod = 'rod' } = {}) {
  const rand = dice(seed * 977), f = newFight(id, cm, { line, cover: COVER[id], ...rodFor(ITEMS[rod].tool, weightOf(id, cm)) }), seen = [], count = {}; let was = null;
  while (!f.end && f.time < 150) {
    seen.push([f.tension, f.mode, f.dir]); const [t, mode, dir] = seen[Math.max(0, seen.length - 1 - Math.round(late * fps))], m = knows.includes(mode) ? mode : 'swim';
    const reel = m === 'run' ? t < 0.35 : f.mode === 'leap' && !knows.includes('leap') ? true : m === 'leap' ? false : m === 'dive' ? true : t < 0.58;
    stepFight(f, reel, lean ? -dir : 0, level, 1 / fps, rand); if (f.mode !== was || f.leap) { if (f.mode !== was || f.leap) count[f.mode] = (count[f.mode] || 0) + 1; was = f.mode; }
  }
  return { ...f, count };
}
function many(id, o = {}, n = 80) {
  let land = 0, time = 0; const ends = {}, count = {};
  for (let s = 1; s <= n; s++) { const f = play(id, { ...o, seed: s }); ends[f.end] = (ends[f.end] || 0) + 1; if (f.end === 'land') { land++; time += f.time; } for (const k in f.count) count[k] = (count[k] || 0) + f.count[k] / n; }
  return { share: land / n, time: time / (land || 1), ends, count };
}

describe('the rods', () => {
  const t = id => ITEMS[id].tool, go = (id, rod, o = {}) => many(id, { rod, ...o }, 50);
  it('the right rod catches what it is for, as well as Ray\'s old one or better', () => {
    for (const [rod, ids] of [['lightrod', ['whiting', 'bream', 'sooty', 'flathead', 'jack']], ['reefrod', ['jack', 'coraltrout', 'barra', 'gt', 'cobia', 'sailfish']], ['gamerod', ['gt', 'sailfish', 'marlin']]]) for (const id of ids) expect(go(id, rod).share, rod + ' ' + id).toBeGreaterThan(0.95);
    expect(go('barra', 'gamerod', { cm: 120 }).share).toBeGreaterThan(go('barra', 'rod', { cm: 120 }).share + 0.5);   // the giants Ray's rod can't stop
  });
  it('a fish much too big snaps the rod, however well you play it; a bit too big and you may get away with it', () => {
    for (const [rod, id] of [['lightrod', 'sailfish'], ['lightrod', 'marlin'], ['lightrod', 'gt'], ['reefrod', 'marlin']]) { const m = go(id, rod); expect(m.share, rod + ' ' + id).toBeLessThan(0.05); expect(m.ends.rod, rod + ' ' + id).toBeGreaterThan(45); }
    expect(go('spanish', 'lightrod').share).toBeGreaterThan(0.8); for (const id of ['marlin', 'gt']) for (const rod of ['rod', 'mickrod', 'gamerod']) expect(go(id, rod).ends.rod, rod).toBeUndefined();
  });
  it('small fish are harder on a big rod: the green part gets narrow', () => {
    for (const id of ['whiting', 'bream']) { expect(go(id, 'gamerod').share, id).toBeLessThan(0.8); expect(go(id, 'gamerod').share, id).toBeLessThan(go(id, 'lightrod').share - 0.2); }
    const wide = (rod, kg) => { const k = band(rodFor(t(rod), kg), 'normal'); return k.hi - k.lo; }; expect(wide('lightrod', 0.3)).toBeGreaterThan(wide('rod', 0.3)); expect(wide('gamerod', 0.3)).toBeLessThan(wide('rod', 0.3) - 0.15); expect(wide('gamerod', 20)).toBe(wide('rod', 20)); for (const l of ['easy', 'normal', 'hard']) { const k = band(rodFor(t('gamerod'), 0), l); expect(k.hi - k.lo).toBeGreaterThan(0.2); }
  });
  it('the light one throws furthest, the game one throws short, and Mick\'s own is the only one with no catch', () => {
    const far = id => castDistance(1, 'medium', t(id).far || 1); expect(far('lightrod')).toBeCloseTo(27.5); expect(far('gamerod')).toBeCloseTo(17.6); expect(t('mickrod').max || t('mickrod').min).toBeUndefined();
    for (const id of ['lightrod', 'reefrod', 'gamerod']) { expect(t(id).slot).toBe('rod'); expect(t(id).tier).toBeGreaterThan(t('rod').tier); expect(t(id).tier).toBeLessThan(t('mickrod').tier); }
  });
});

describe('the cast', () => {
  it('4 m at a tap, 22 m after holding for 1.3 s; light line goes further, heavy line less', () => {
    expect([0, CAST_TIME / 2, CAST_TIME, 9].map(t => castDistance(castPower(t)))).toEqual([4, 13, 22, 22]);
    expect(castDistance(1, 'light')).toBeCloseTo(25.3); expect(castDistance(1, 'heavy')).toBeCloseTo(18.7);
  });
});

describe('who bites', () => {
  const best = s => biting(s).sort((a, b) => b[1] - a[1])[0][0];
  it('the parts of the day', () => { expect([4.9, 5, 8, 17, 20, 23].map(partOfDay)).toEqual(['night', 'dawn', 'day', 'dusk', 'night', 'night']); });
  it('each place has its own fish, and each fish has a lure that finds it', () => {
    const s = (spot, lure, line, tide) => best({ spot, lure, line, tide, hour: 6 });
    expect([s('beach', 'bait', 'light', 0.3), s('beach', 'plastic', 'light', -0.3), s('creek', 'spinner', 'light', 0), s('river', 'minnow', 'medium', -0.3), s('headland', 'popper', 'heavy', 0.3), s('beach', 'slug', 'medium', 0.3), s('reef', 'plastic', 'heavy', 0)])
      .toEqual(['whiting', 'flathead', 'jungleperch', 'barra', 'gt', 'queenfish', 'coraltrout']);
    expect(biting({ spot: 'mangrove', lure: 'plastic', line: 'heavy', tide: -0.3, hour: 18 }).map(q => q[0])).toContain('jack');
  });
  it('the new places: tarpon in the river at dusk, eels after dark, sooty grunter above the falls, no barra up there', () => {
    const all = (o) => Object.fromEntries(biting({ tide: 0.2, line: 'medium', ...o }));
    expect(best({ spot: 'river', lure: 'spinner', line: 'light', tide: 0, hour: 18 })).toBe('tarpon'); const eel = h => all({ spot: 'creek', lure: 'bait', hour: h }).eel; expect(eel(22)).toBeGreaterThan(eel(12) * 8);
    expect(all({ spot: 'falls', lure: 'popper', hour: 18 }).sooty).toBeGreaterThan(3); expect(all({ spot: 'falls', lure: 'minnow', hour: 18 }).barra).toBeUndefined(); expect(best({ spot: 'deep', lure: 'slug', line: 'medium', tide: 0.3, hour: 6 })).toBe('mackerel');
  });
  it('good water brings bites sooner', () => { const s = { spot: 'river', lure: 'minnow', line: 'medium', tide: -0.3, hour: 9 }; expect(activity({ ...s, hold: 1.4 })).toBeCloseTo(activity(s) * 1.4); });
  it('something bites everywhere, at every hour, on at least two lures', () => {
    for (const spot in SPOTS) for (let hour = 0; hour < 24; hour++) expect(Object.keys(LURES).filter(lure => biting({ spot, hour, tide: 0, lure, line: 'medium' }).some(q => q[0] !== 'boot')).length, spot + ' ' + hour).toBeGreaterThan(1);
  });
  it('thick line puts shy fish off, and moving water wakes everything up', () => {
    const w = (id, line) => Object.fromEntries(biting({ spot: id === 'whiting' ? 'beach' : 'mangrove', lure: 'bait', line, tide: 0.3, hour: 10 }))[id];
    expect(w('whiting', 'heavy') / w('whiting', 'light')).toBeLessThan(0.3); expect(w('jack', 'heavy') / w('jack', 'light')).toBeGreaterThan(0.7);
    const a = tide => activity({ spot: 'beach', lure: 'bait', line: 'light', tide, hour: 10 }); expect(a(0.5)).toBeGreaterThan(a(0) * 1.3);
  });
  it('a fish with bait takes 3 to 15 seconds to find you', () => {
    const rand = dice(4); for (const spot of ['beach', 'river', 'mangrove', 'reef']) { let t = 0; for (let i = 0; i < 200; i++) t += waitTime(activity({ spot, lure: 'bait', line: 'medium', tide: 0.2, hour: 10 }), rand) / 200; expect(t, spot).toBeGreaterThan(2.5); expect(t, spot).toBeLessThan(15); }
    for (let s = 1; s < 50; s++) { const n = nibbles(dice(s)).length; expect(n >= 1 && n <= 3).toBe(true); }
  });
  it('lengths: mostly the usual size, never outside the range; weights look right', () => {
    const rand = dice(3);
    for (const id of HOOKED) { const all = Array.from({ length: 500 }, () => fishLength(id, rand)).sort((a, b) => a - b), [lo, mid, hi] = FISH[id].cm; expect(all[0]).toBeGreaterThanOrEqual(lo); expect(all[499]).toBeLessThanOrEqual(hi); expect(Math.abs(all[250] - mid) / mid, id).toBeLessThan(0.08); }
    expect(fishLength('boot', rand)).toBe(0); expect(weightOf('barra', 100)).toBeCloseTo(11, 0); expect(weightOf('whiting', 30)).toBeLessThan(0.3); expect([rawFrom(0.2), rawFrom(1), rawFrom(8), rawFrom(30)]).toEqual([1, 2, 4, 6]);
  });
  it('every fish can be too small, too big or just right where the law says so', () => { for (const id of HOOKED) { const { cm, legal } = FISH[id]; if (legal.min) expect(cm[0]).toBeLessThan(legal.min); if (legal.max && id !== 'barra') expect(cm[2]).toBeGreaterThan(legal.max); } });
});

describe('the fight', () => {
  it('holding all the time never lands a fish, and doing nothing loses it', () => {
    for (const id of HOOKED) for (const reel of [true, false]) { const f = newFight(id, FISH[id].cm[1], { line: RIGHT[id], cover: COVER[id] }), r = dice(5); while (!f.end && f.time < 140) stepFight(f, reel, 0, 'normal', 1 / 30, r); expect(f.end, id + reel).not.toBe('land'); expect(f.end, id + reel).toBeTruthy(); }
  });
  it('on the right line, someone who takes half a second to react lands nearly all of them', () => {
    const out = {}; for (const id of HOOKED) { const r = many(id); out[id] = [r.share, +r.time.toFixed(1), r.ends]; }
    for (const id of HOOKED) { expect(out[id][0], id).toBeGreaterThan(0.85); expect(out[id][1], id).toBeGreaterThan(3); expect(out[id][1], id).toBeLessThan(id === 'marlin' ? 125 : 46); }   /* (the marlin is the longest fight there is) */
    expect(out.gt[1]).toBeGreaterThan(out.queenfish[1]); expect(out.barra[1]).toBeGreaterThan(out.flathead[1]); expect(out.whiting[1]).toBeLessThan(9);
  });
  it('they feel different: each has a move that is its own', () => {
    const c = Object.fromEntries(HOOKED.map(id => [id, many(id).count])), top = id => Object.entries(c[id]).filter(q => !['swim', 'rest'].includes(q[0])).sort((a, b) => b[1] - a[1])[0][0];
    expect([top('barra'), top('queenfish'), top('coraltrout'), top('flathead'), top('gt'), top('whiting')]).toEqual(['leap', 'leap', 'dive', 'still', 'run', 'run']);
    for (const id of ['whiting', 'flathead', 'queenfish']) expect(c[id].dive || 0, id).toBe(0); for (const id of ['whiting', 'flathead', 'jack', 'gt', 'coraltrout']) expect(c[id].leap || 0, id).toBe(0);
  });
  it('what each fish teaches: miss its trick and you lose most of them', () => {
    expect(many('barra', { knows: ['run', 'dive'] }).share).toBeLessThan(0.5); expect(many('queenfish', { knows: ['run', 'dive'] }).share).toBeLessThan(0.5);
    const dive = id => { let n = 0; for (let s = 1; s <= 80; s++) { const r = dice(s * 31), f = newFight(id, FISH[id].cm[1], { line: RIGHT[id], cover: 1 }); while (!f.end && f.time < 90) stepFight(f, f.mode === 'run' || f.mode === 'dive' ? f.tension < 0.3 : f.tension < 0.58, 0, 'normal', 1 / 30, r); if (f.end === 'land') n++; } return n / 80; };
    expect(dive('jack')).toBeLessThan(0.5); expect(dive('coraltrout')).toBeLessThan(0.7);
  });
  it('the wrong line: light line can\'t hold a jack or a trevally', () => {
    expect(pullOn('gt', 72, 'light')).toBeGreaterThan(2); expect(many('gt', { line: 'light' }).share).toBeLessThan(0.1); expect(many('jack', { line: 'light' }).share).toBeLessThan(0.6);
    expect(many('gt', { line: 'medium' }).share).toBeLessThan(many('gt').share); expect(many('gt', { line: 'medium' }).share).toBeGreaterThan(0.1);
  });
  it('no fight goes on for ever: every fish on every line is over within two minutes and a half', () => {
    let worst = 0; for (const id of HOOKED) for (const line of ['light', 'medium', 'heavy']) for (const cm of FISH[id].cm.slice(1)) for (let s = 1; s <= 25; s++) { const r = dice(s * 97), f = newFight(id, cm, { line, cover: 0.7 }), q = []; while (!f.end && f.time < 200) { q.push(f.mode); const m = q[Math.max(0, q.length - 15)]; stepFight(f, m === 'leap' ? false : m === 'run' ? f.tension < 0.35 : m === 'dive' ? f.tension < 0.86 : f.tension < 0.58, 0, 'normal', 1 / 30, r); } worst = Math.max(worst, f.time); }
    expect(worst).toBeLessThan(150);
  });
  it('a mackerel bites through light line much more often than medium', () => { expect(many('mackerel', { line: 'light', late: 0.6 }).share).toBeLessThan(many('mackerel', { late: 0.6 }).share - 0.25); });
  it('leaning the rod the right way helps and is never needed', () => { let a = 0, b = 0; for (const id of ['gt', 'jack', 'barra', 'coraltrout']) { a += many(id, { lean: true, cm: FISH[id].cm[1] * 1.3 }).share; b += many(id, { cm: FISH[id].cm[1] * 1.3 }).share; } expect(a).toBeGreaterThanOrEqual(b - 0.06); expect(many('gt', { lean: true }).time).toBeLessThan(many('gt').time); });
  it('no fish is a brick wall: each can be won at each level, by someone as quick as that level asks', () => {
    for (const [level, late, floor] of [['easy', 0.75, 0.8], ['easy', 0.9, 0.6], ['normal', 0.6, 0.75], ['normal', 0.75, 0.35], ['hard', 0.4, 0.8], ['hard', 0.5, 0.5]]) for (const id of HOOKED) expect(many(id, { level, late }, 60).share, `${id}, ${level}, ${late} s behind`).toBeGreaterThan(id === 'marlin' ? floor - 0.1 : floor);   // (a marlin fight is twice as long, so there is twice the time to slip)
  });
  it('when it says HOLD ON, holding on is right: a dive never snaps the right line', () => {
    for (const id of ['jack', 'coraltrout', 'barra']) for (const level of ['easy', 'normal', 'hard']) { const f = newFight(id, FISH[id].cm[1], { line: RIGHT[id], cover: 1 }), r = dice(3); f.plan = ['dive']; f.modeT = 0; do stepFight(f, true, 0, level, 1 / 30, r); while (f.mode === 'dive' && !f.end); expect(f.end, id + level).toBe(null); }
  });
  it('a jump gives a warning first: the line comes up 0.3 s before', () => { const f = newFight('barra', 62, { line: 'medium' }), r = dice(3); f.plan = ['leap']; f.modeT = 0; let t = 0; do { stepFight(f, true, 0, 'normal', 1 / 30, r); t += 1 / 30; if (!f.leap) expect(f.air).toBe(0); } while (!f.leap); expect(t).toBeGreaterThan(0.25); expect(t).toBeLessThan(0.4); });
  it('a slow player does fine on Easy; Hard is harder than Normal', () => {
    const avg = o => HOOKED.reduce((n, id) => n + many(id, o, 40).share, 0) / HOOKED.length, slow = { late: 0.75 };
    const e = avg({ ...slow, level: 'easy' }), n = avg({ ...slow }), h = avg({ ...slow, level: 'hard' }); expect(e).toBeGreaterThan(0.75); expect(e).toBeGreaterThan(n); expect(n).toBeGreaterThan(h);
    for (const k of ['snap', 'spit', 'air', 'snag']) expect(FIGHT.easy[k] > FIGHT.normal[k] && FIGHT.normal[k] > FIGHT.hard[k], k).toBe(true);
  });
  it('the biggest barra on heavy line is a long fight you can win', () => { const r = many('barra', { cm: 115, line: 'heavy' }); expect(r.share).toBeGreaterThan(0.6); expect(r.time).toBeGreaterThan(14); });
  it('is the same at 20 and at 60 frames a second, near enough', () => { const t = fps => { let n = 0; for (let s = 1; s <= 60; s++) n += play('flathead', { seed: s, fps }).time / 60; return n; }; expect(Math.abs(t(20) - t(60))).toBeLessThan(1.5); });
});

describe('working a lure', () => {
  /** button(t): is it down at time t? */
  const work = (id, button, secs = 12) => { const w = newWork(id); let moved = 0; for (let t = 0; t < secs; t += 1 / 30) { stepWork(w, button(t), 1 / 30); moved += w.move; } return { score: w.score, moved }; };
  const every = (gap, press = 0.1) => t => t % gap < press, HAND = { popper: every(1), minnow: t => { const q = t % 1.6; return q < 0.1 || q > 0.3 && q < 0.4; }, plastic: every(2), slug: () => true, spinner: every(1.8, 1.1) };
  it('the right rhythm wakes each lure up, and nothing else does', () => {
    for (const id in HAND) { expect(work(id, HAND[id]).score, id).toBeGreaterThan(0.8); expect(work(id, () => false).score, id).toBe(0); expect(work(id, every(0.25, 0.1)).score, id + ' frantic').toBeLessThan(0.45); }
    for (const id of ['popper', 'minnow', 'plastic']) expect(work(id, () => true).score, id).toBeLessThan(0.2); expect(work('slug', HAND.plastic).score).toBeLessThan(0.2);
  });
  it('good rhythm brings a fish about every other cast or better; none, hardly ever', () => { for (const id in HAND) { const secs = Math.min(25, 18 / work(id, HAND[id], 10).moved * 10), miss = Math.exp(-followRate(0.85, 1) * secs * 0.7); expect(1 - miss, id).toBeGreaterThan(0.55); } expect(followRate(0, 1)).toBeLessThan(0.05); expect([takesIt(0.3), takesIt(0.6)]).toEqual([false, true]); });
});

describe('the law', () => {
  it('sizes and numbers as Queensland has them', () => {
    expect(Object.fromEntries(FISH_KINDS.map(id => [id, [FISH[id].legal.min || 0, FISH[id].legal.max || 0, FISH[id].legal.take]]))).toEqual({ whiting: [23, 0, 30], flathead: [40, 75, 5], jungleperch: [0, 35, 1], barra: [58, 120, 5], jack: [35, 0, 5], gt: [0, 0, 20], queenfish: [50, 0, 5], coraltrout: [38, 0, 7], sooty: [28, 0, 10], eel: [30, 0, 10], tarpon: [0, 0, 20], mackerel: [50, 0, 10], golden: [35, 0, 5], threadfin: [65, 0, 5], grunter: [40, 0, 10], cod: [38, 120, 5], bream: [25, 0, 30], mudcrab: [15, 0, 7], spangled: [45, 0, 5], redthroat: [38, 0, 8], tuskfish: [30, 0, 6], nannygai: [40, 0, 9], cobia: [75, 0, 2], spanish: [75, 0, 1], redemperor: [55, 0, 5], mahi: [50, 0, 5], wahoo: [75, 0, 2], yellowfin: [0, 0, 20], sailfish: [0, 0, 0], marlin: [0, 0, 0] });
    expect([mayKeep('barra', 57).why, mayKeep('barra', 58).why, mayKeep('barra', 120).why, mayKeep('barra', 121).why]).toEqual(['small', null, null, 'big']);
    const five = Array(5).fill({ id: 'barra', cm: 60, age: 0 }); expect(mayKeep('barra', 60, five)).toEqual({ ok: false, why: 'limit', n: 5, take: 5 }); expect(mayKeep('jack', 40, five).ok).toBe(true);
  });
  it('wrong size: blocked on Easy, your own choice after a warning on Normal and Hard. Over the limit: never', () => { expect([ifWrong('small', 'easy'), ifWrong('small', 'normal'), ifWrong('big', 'hard'), ifWrong('limit', 'normal'), ifWrong('limit', 'hard')]).toEqual(['no', 'warn', 'warn', 'no', 'no']); });
  it('selling or cleaning one makes room again', () => { const five = Array(5).fill({ id: 'barra', cm: 60, age: 0 }); expect(mayKeep('barra', 60, five.slice(1))).toMatchObject({ ok: true, n: 4 }); });
});

describe('the fish book', () => {
  it('counts catches and keeps the biggest', () => {
    let r = recordCatch(undefined, 'barra', 70); expect([r.first, r.record, r.book]).toEqual([true, false, { barra: { n: 1, best: 70 } }]);
    r = recordCatch(r.book, 'barra', 65); expect([r.record, r.book.barra]).toEqual([false, { n: 2, best: 70 }]); r = recordCatch(r.book, 'barra', 82); expect([r.record, r.book.barra]).toEqual([true, { n: 3, best: 82 }]);
    expect(FISH_KINDS).toHaveLength(30); expect(Object.keys(LINES)).toEqual(['light', 'medium', 'heavy', 'game']);
  });
});
