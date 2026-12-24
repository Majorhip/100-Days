// Days 1 to 20, played in the real game by a made-up player who takes no notice of the stories (they are on): gathers a lean-to, buys bait, fishes,
// keeps to the rules, eats, sleeps, sells, saves up for the kayak and paddles it to better water.
// It uses the game's own steps (no drawing in between, so a day takes seconds), and reacts half a second late.
// The day by day log goes to tests/shots/twenty.txt. (Game 1's saves sit in the same browser: the last test checks them.)
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { player, wait, CLEAN, SHOTS } from './browser.js';

let q, page, run; const log = [];
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run(S => { S.R.noStory = false; }); await page.evaluate(bot, +process.env.SEED || 11); });
afterAll(() => { writeFileSync(join(SHOTS, 'twenty' + (process.env.SEED || '') + '.txt'), log.map(d => JSON.stringify(d)).join('\n')); return q && q.close(); });

function bot(first) {
  const S = window.__days2, R = S.R, DT = 1 / 30, B = window.__bot = { trouble: [], far: {} }; let sec = 0;
  let seed = first; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // the same 20 days every time
  const clearPanel = () => { for (let i = 0; i < 20 && R.panel; i++) S.closePanel(); };
  /** one step of the game, as frame() in src/boot.js does it, without drawing */
  const step = B.step = () => {
    const gh = DT / S.HOUR_SECONDS; R.t += DT; S.ambientTemp(); S.survivalStep(gh, { sprint: R.sprinting }); S.structuresStep(gh); S.advanceTime(gh, false);
    S.updatePlayer(DT); S.updateBoat(DT); S.updateFishing(DT); S.updateTown(DT); S.updateWild(DT); S.updateStory(DT, true); S.updateMayor(DT); S.updateScout(DT); if ((sec -= DT) <= 0) { sec = 1; S.slowTick(); } if (R.panel) clearPanel();
  };
  /** time goes by: walking somewhere, gathering, sitting about */
  const pass = B.pass = hours => { while (hours > 1e-6) { const gh = Math.min(0.02, hours); hours -= gh; S.ambientTemp(); S.survivalStep(gh, {}); S.structuresStep(gh); S.advanceTime(gh, false); } clearPanel(); };
  const go = B.go = (x, z) => { const G = S.G; if (R.aboard) S.leaveBoat(); pass(Math.hypot(G.p.x - x, G.p.z - z) * 1.25 / 4.2 / S.HOUR_SECONDS); G.p.x = x; G.p.z = z; G.p.y = R.ground = S.groundAt(x, z); G.p.vy = 0; };
  B.gather = (kind, n) => { const G = S.G; for (let i = 0; i < n; i++) { const c = S.NODES.filter(q => q.t === kind && !(q.i in G.nodeState) && q.hp > 0 && !q.gone).sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z))[0]; if (!c) return; go(c.x + 0.8, c.z); S.pickNode(c); pass(0.02); } };
  /** a way over the water for this boat: 6 m squares, then drive it with the real controls */
  B.sail = (x, z, waited) => {
    const G = S.G; if (!R.aboard) { G.boat.in = true; S.placeBoat(); } step();   // (look first: the Thursday barge may be in)
    const C = 4, b = R.boat.b, k = G.boat.kind, X = i => b0[0] + i * C, Z = j => b0[1] + j * C, b0 = [b.x, b.z], key = (i, j) => i * 100000 + j, t0 = G.hour + G.day * 24;
    let need = 0; const ok = (x, z) => !S.DECKS.some(d => x > d.x0 - 0.5 && x < d.x1 + 0.5 && z > d.z0 - 0.5 && z < d.z1) && (need > 5 ? S.heightAt(x, z) < need - 12 : S.seaDepth(x, z) > need) && Math.hypot(S.collide(x, z, 1.6)[0] - x, S.collide(x, z, 1.6)[1] - z) < 0.02, came = new Map(); let edge = [], hit = null;
    for (need of k === 'kayak' ? [10.2, 10.4, 0.9, 0.35] : [9.7, 1.1, 0.75]) { if (hit) break; came.clear(); came.set(key(0, 0), null); edge = [[0, 0]];   /* where there is water even at low tide (the bed under -1.8 m), if it can */
    while (edge.length && !hit && came.size < 200000) { const next = []; for (const c of edge) { const [i, j] = c; if (Math.hypot(X(i) - x, Z(j) - z) < C) { hit = c; break; } for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = key(i + a, j + d); if (came.has(q)) continue; let good = true; for (const f of [0.25, 0.5, 0.75, 1]) if (!ok(X(i + a * f), Z(j + d * f)) && (Math.hypot(X(i + a * f) - b0[0], Z(j + d * f) - b0[1]) > 5 || Math.hypot(S.collide(X(i + a * f), Z(j + d * f), 1)[0] - X(i + a * f), S.collide(X(i + a * f), Z(j + d * f), 1)[1] - Z(j + d * f)) > 0.02)) good = false;   /* (not between the posts of the jetty) */ if (S.DECKS.some(q => X(i + a) > q.x0 && X(i + a) < q.x1 && Z(j + d) > q.z0 && Z(j + d) < q.z1)) good = false;   /* (and never under it) */ if (!good) continue; came.set(q, c); next.push([i + a, j + d]); } } edge = next; } }
    if (!hit) { B.trouble.push('no way by ' + k + ' to ' + x + ',' + z + ' on day ' + G.day + ' at ' + G.hour.toFixed(1)); return false; }
    const path = []; for (let c = hit; c; c = came.get(key(...c))) path.unshift([X(c[0]), Z(c[1])]); let n = 1, t = 0, hits = 0, still = 0, back = 0; const stuck = [];
    while (n < path.length && t < path.length * 9 && R.aboard) { while (n < path.length - 1 && Math.hypot(path[n][0] - b.x, path[n][1] - b.z) < 7) n++; if (n === path.length - 1 && Math.hypot(path[n][0] - b.x, path[n][1] - b.z) < 5) break; let d = Math.atan2(-(path[n][0] - b.x), -(path[n][1] - b.z)) - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); R.keys = { KeyW: Math.abs(d) < 0.9 || k === 'tinny' && Math.abs(b.u) < 2.5, KeyA: d > 0.12, KeyD: d < -0.12 }; if (back > 0) { back -= DT; R.keys = { KeyS: true, [stuck.length % 2 ? 'KeyA' : 'KeyD']: back < 1.2 }; } step(); still = back <= 0 && Math.abs(b.u) < 0.4 && R.keys.KeyW ? still + DT : 0; if (still > 2.5) { stuck.push([Math.round(b.x), Math.round(b.z), +S.seaDepth(b.x, b.z).toFixed(1), +S.tideAt(G.day, G.hour).toFixed(1), Math.hypot(S.collide(b.x, b.z, 1.1)[0] - b.x, S.collide(b.x, b.z, 1.1)[1] - b.z) > 0.02 ? 'against something' : 'shallow']); still = 0; back = 2.5; if (stuck.length > 12) break; } if (b.hit > 0.8) hits++; t += DT; }
    for (let i = 0; i < 90; i++) { R.keys = { KeyS: k === 'tinny' && b.u > 0.6 }; step(); } R.keys = {}; const left = Math.hypot(b.x - x, b.z - z), hours = G.hour + G.day * 24 - t0; if (left > 15 && !waited && R.aboard && G.hour < 15) { let h = 0; while (h < 8 && G.hour < 17 && (h < 1 || S.seaDepth(b.x, b.z) < 1.1)) { pass(0.5); h += 0.5; } step(); const r = B.sail(x, z, true); return r && { ...r, hours: G.hour + G.day * 24 - t0, tide: h }; }   /* run aground: wait for the tide, as the game tells you to, and try once more */
    if (left > 15) B.trouble.push(k + ' stopped ' + Math.round(left) + ' m short of ' + x + ',' + z + ' on day ' + G.day + ', stuck at ' + JSON.stringify(stuck[stuck.length - 1])); return { left, hours, hits, stuck, far: path.length * 4 };
  };
  /** where a lure would land: the first good depth you can throw to from here */
  const water = () => { const G = S.G; let best = null; for (let a = 0; a < 24; a++) for (const r of G.tackle.lure === 'bait' ? [8, 11, 14] : [14, 17, 20]) { const x = G.p.x + Math.sin(a / 24 * 6.283) * r, z = G.p.z + Math.cos(a / 24 * 6.283) * r, d = S.depthAt(x, z); if (d < 0.5) continue; const v = S.holdAt(x, z)[0] + Math.min(1, d * 0.3); if (!best || v > best[2]) best = [x, z, v]; } return best; };
  /** fish until this hour (or the esky is full); returns what happened */
  B.fish = until => {
    const G = S.G, out = { casts: 0, bites: 0, landed: 0, kept: 0, lost: {}, spot: null }; let mode = [], full = false; S.selectSlot('rod');
    while (G.hour < until && !full && out.casts < 400) {
      let w = water(); for (let i = 0; i < 20 && !w && !R.aboard; i++) { go(G.p.x + 3, G.p.z); w = water(); } /* follow the tide out */ if (!w) { B.trouble.push('no water to throw to, day ' + G.day); break; } if (!S.canCast()) break;
      R.mouseDown = false; for (let i = 0; i < 70; i++) step(); S.startFishing(w[0], w[1]); out.casts++; out.spot = R.fish.spot; let t = 0, was = null;
      while (R.fish && t < 200) {
        const f = R.fish; t += DT; let down = false;
        if (f.phase === 'work') { const L = S.LURES[f.lure], c = t % 2; down = L.way === 'fast' ? true : L.way === 'wind' ? t % 1.7 < 1.1 : L.way === 'pair' ? c < 0.1 || c > 0.25 && c < 0.35 : t % (L.gap[0] + 0.6) < 0.1; }
        else if (f.phase === 'bite') { if (was !== 'bite') { out.bites++; f.dozy = Math.random() < 0.2; } f.click = !f.dozy && f.t < S.BITE_TIME - 0.45; }
        else if (f.phase === 'fight') { const k = f.fight; mode.push(k.mode); const m = mode.length > 15 ? mode[mode.length - 15] : 'swim'; down = m === 'leap' ? false : m === 'run' ? k.tension < 0.35 : m === 'dive' ? k.tension < 0.86 : k.tension < 0.58; if (was !== 'fight') mode = []; }
        else if (f.phase === 'show') { out.landed++; const had = G.esky.length; if (!f.may.why && S.FISH[f.id].cm) { S.keyFish('KeyE'); if (G.esky.length > had) out.kept++; else if (R.fish) full = true; } if (R.fish) S.keyFish('KeyR'); }
        was = f.phase; R.mouseDown = down; const id = f.id; step(); if (!R.fish && was === 'fight') out.lost[id] = (out.lost[id] || 0) + 1;
      } R.mouseDown = false; if (R.fish) { { const f = R.fish, k = f.fight || {}; B.trouble.push('a fish stuck in ' + f.phase + ': ' + f.id + ' ' + f.cm + ' on ' + G.tackle.line + ', left ' + (k.left || 0).toFixed(2) + ', tired ' + (G.p.rest < 30) + ', day ' + G.day); } S.stopFishing(); }
    } return out;
  };
  S.keyFish = code => R.fishKey(code);
  /** eat and drink what a sensible person would */
  B.feed = () => { const G = S.G, p = G.p; for (let i = 0; i < 6 && p.food < 65; i++) { const id = ['fish', 'pie', 'berries', 'coconut'].find(k => G.inv[k]); if (!id || !S.eat(id)) break; } if (p.water < 60 && G.inv.juice) S.eat('juice'); };
}
/** one day, from waking to going to bed */
const day = plan => page.evaluate(plan => {
  const S = window.__days2, G = S.G, R = S.R, B = window.__bot, T = S.TOWNSFOLK, o = { day: G.day, money0: G.money, boat: G.boat ? G.boat.kind : 'feet' }, low = { food: 100, water: 100, rest: 100, hp: 100 }, note = () => { for (const k in low) low[k] = Math.min(low[k], Math.round(G.p[k])); };
  const COOP = [-229.3, 227], BAIT = [-214.9, 226], SHED = [-217.8, 244]; B.feed();
  if (G.day === 1) { B.gather('sticks', 5); B.gather('reed', 5); if ((G.inv.stick || 0) >= 6 && (G.inv.fibre || 0) >= 4) { S.take('stick', 6); S.take('fibre', 4); const s = { k: 'shelter', x: -232, z: 262, y: S.heightAt(-232, 262), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); } o.camp = [G.structures.length, +G.hour.toFixed(1)];
    B.gather('stones', 4); B.gather('sticks', 4); if ((G.inv.stick || 0) >= 4 && (G.inv.stone || 0) >= 3) { S.take('stick', 4); S.take('stone', 3); const s = { k: 'campfire', x: -229, z: 264, y: S.heightAt(-229, 264), ry: 0, r: 0, d: {}, id: G.sid++ }; G.structures.push(s); S.spawnStructure(s); } o.fire = G.structures.length; }
  const open = () => S.shopOpen(G.day, G.hour).open;
  const early = plan.sail && plan.far && !G.esky.length && S.lureCount('bait') > 3;   // a long way to paddle: off at first light
  if (G.hour < 8 && G.day > 1 && !early) B.pass(8.05 - G.hour);
  if (!early) B.go(...COOP); if (!early && open()) { if (G.esky.length) { if (G.order) S.handOver(); S.sell(); } if (G.money >= 12) S.buy('ice'); if (G.p.food < 75 && G.money >= 10 && !G.inv.pie) S.buy('pie'); if (G.money > 40 && (G.inv.pie || 0) < 2) S.buy('pie'); if (G.money > 40 && !G.inv.juice) S.buy('juice'); if (G.p.water < 75 && G.money >= 8) S.buy('juice'); if (G.eskySize === 'small' && G.money > 250 && G.own.kayak) S.buy('bigesky');
    B.go(...BAIT); if (S.lureCount('bait') < 14 && G.money >= 4) S.buy('bait'); if (S.broke()) S.freeBait(); for (const id of ['minnow', 'spinner', 'slug']) if (!S.lureCount(id) && G.money > S.GOODS[id].cost * 3) { S.buy(id); break; } } else if (!early) B.go(...BAIT);
  B.feed(); if (G.p.water < 70) { S.drinkHere(); }
  // where to: the beach and the river on foot, better places by kayak
  let to = plan; if (G.boat && G.boat.kind === 'kayak' && plan.sail) { const r = B.sail(...plan.sail); o.sail = r && { hours: +r.hours.toFixed(2), left: Math.round(r.left), hits: r.hits, stuck: r.stuck, far: r.far }; } else if (plan.walk) { B.go(...plan.walk); }
  o.at = [Math.round(G.p.x), Math.round(G.p.z)]; note();
  // a lure for the daylight, bait when the lures are gone
  const lures = { river: ['minnow', 'plastic', 'bait'], beach: ['bait'], mangrove: ['minnow', 'plastic', 'bait'], creek: ['spinner', 'minnow', 'bait'], headland: ['slug', 'plastic', 'bait'] }[plan.spot]; G.tackle.lure = lures.find(l => S.lureCount(l)) || 'bait';
  if (o.sail) plan.until = 17.3 - o.sail.hours * 1.05;
  const noon = Math.min(12.5, plan.until); o.fish = B.fish(noon); B.feed(); if (G.hour < plan.until) { const a = B.fish(plan.until); o.fish.landed += a.landed; o.fish.casts += a.casts; o.fish.kept += a.kept; for (const k in a.lost) o.fish.lost[k] = (o.fish.lost[k] || 0) + a.lost[k]; } o.t = +G.hour.toFixed(1); note(); B.feed();
  if (R.aboard) { const r = B.sail(S.MOORING.x + 1, S.MOORING.z); o.home = r && { hours: +r.hours.toFixed(2), stuck: r.stuck }; S.leaveBoat(); }
  o.esky = G.esky.map(q => q.id + ' ' + q.cm); B.go(...COOP); if (open()) { if (G.order) S.handOver(); S.sell(); if (G.p.food < 60 && G.money >= 6) S.buy('pie'); if (G.p.water < 60) S.buy('juice'); if (G.money > 30) { if (S.lureCount('bait') < 14) S.buy('bait'); S.buy('ice'); if (!G.inv.pie) S.buy('pie'); if (!G.inv.juice) S.buy('juice'); } if (!G.own.kayak && G.money >= S.HULLS.kayak.cost + 15) { B.go(...SHED); o.bought = S.buyHull('kayak'); } } o.sold = open();
  B.feed(); o.money = Math.round(G.money); note(); B.go(-231, 263.5); if (G.hour < 19.5) B.pass(19.5 - G.hour); note(); o.low = low; o.rest = Math.round(G.p.rest); o.level = G.p.level; o.gone = G.stats.blackouts; return o;
}, plan);
const night = async () => {   // the real way to bed: E on the lean-to
  const d = await run((S, G) => { const s = G.structures.find(q => q.k === 'shelter'); G.p.x = -231; G.p.z = 263.5; if (s && G.hour < 24 && G.hour > 12) S.useStructure(s); return G.day; }); await wait(350);
  if (await run(S => S.R.panel === 'choice')) await page.click('#panel [data-a="choose"][data-id="0"]'); await page.waitForFunction(() => window.__days2.R.panel === 'morning', { timeout: 15000 }); await wait(350); await run(S => S.R.panelNext ? S.R.panelNext() : S.closePanel()); await page.waitForFunction(() => !window.__days2.R.sleeping); return d;
};
const FEET = [{ spot: 'river', walk: [-258, 172], until: 16.4 }, { spot: 'beach', until: 16.2 }], KAYAK = [{ spot: 'mangrove', sail: [-362, -45] }, { spot: 'creek', far: 1, sail: [-797, -110] }, { spot: 'mangrove', sail: [-362, -45] }, { spot: 'headland', far: 1, sail: [10, 830] }, { spot: 'river', far: 1, sail: [-1046, 18] }];

describe('days 1 to 20', () => {
  it('can be played, day after day, and the kayak opens the coast', async () => {
    const beach = await run(S => { for (let z = 420; z < 560; z += 2) { const x = S.shoreX(z); if (S.gutterAt(x + 14, z) > 0.5) return [x - 3, z]; } return [S.shoreX(480) - 3, 480]; }); FEET[1].walk = beach;
    const bank = await run(S => { let b = null; for (let x = -330; x < -240; x += 2) for (let z = 120; z < 215; z += 2) { if (S.depthAt(x, z) > -0.2 || S.heightAt(x, z) > 2.6) continue; let d = 0; for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) d = Math.max(d, S.depthAt(x + Math.cos(a * 0.785) * 11, z + Math.sin(a * 0.785) * 11)); if (!b || d > b[2]) b = [x, z, d]; } return b; }); FEET[0].walk = bank.slice(0, 2); FEET.forEach(p => { p.walk = Object.assign([...p.walk]); });
    let k = 0; for (let n = 1; n <= (+process.env.DAYS || 20); n++) { const has = await run((S, G) => !!G.own.kayak), plan = has ? KAYAK[k++ % KAYAK.length] : FEET[n % 2]; const d = await day({ ...plan }); log.push(d); await night(); }
    const trouble = await page.evaluate(() => window.__bot.trouble), end = await run((S, G) => ({ day: G.day, own: G.own, book: Object.keys(G.fish), fish: G.stats.fish, earned: G.stats.earned, black: G.stats.blackouts, level: G.p.level })); const told = await run((S, G) => G.story); log.push({ trouble, end, told }); expect(Object.keys(told.at).filter(k => told.at[k][0] > 0)).toEqual(['comps']); expect(told.missed).toEqual(['creekcup']);   // (nothing was lost by not listening)
   
    expect(trouble).toEqual([]); expect(end.day).toBe(21); expect(end.black).toBe(0); expect(end.own.kayak).toBe(1); const got = log.find(d => d.bought); expect(got.day).toBeLessThanOrEqual(14); expect(got.day).toBeGreaterThanOrEqual(2);   /* usually day 4 or 5; one very good second day can do it */ expect(end.book.length).toBeGreaterThanOrEqual(6);
  }, 240000);
  it('then the tinny: out to the reef and home, and up the river over the rock bars, with fuel to spare', async () => {
    const r = await page.evaluate(() => {
      const S = window.__days2, G = S.G, B = window.__bot; G.day = 21; G.hour = 7; G.weather = 'clear'; G.weatherHrs = 99; G.money = 2000; B.trouble.length = 0; G.p.food = G.p.water = G.p.rest = 100; const paid = [S.buyHull('tinny'), S.buyMotor(4)], full = G.boat.fuel;
      let reef = null; for (let a = 0; a < 6.28 && !reef; a += 0.1) for (const d of [164, 167, 170, 173]) { const x = 370 + Math.cos(a) * d, z = 120 + Math.sin(a) * d; if (S.spotAt(x, z) === 'reef' && S.heightAt(x, z) < -1.9) { reef = [x, z]; break; } }
      const out = B.sail(...reef), spot = S.spotAt(G.p.x, G.p.z); G.tackle = { lure: 'bait', line: 'medium' }; G.box.lures.bait = 20; G.esky = []; const fish = B.fish(G.hour + 1.5), home = B.sail(S.MOORING.x + 1, S.MOORING.z), gas = S.buyFuel(), river = B.sail(-1046, 18), back = B.sail(S.MOORING.x + 1, S.MOORING.z);
      return { paid, spot, landed: fish.landed, hours: [out, home, river, back].map(v => v && +v.hours.toFixed(2)), stuck: [out, home, river, back].map(v => v && v.stuck.length), used: +(full + gas - G.boat.fuel).toFixed(1), trouble: B.trouble, tank: gas };
    }); log.push({ trouble: r, end: 'tinny' });
    expect(r.trouble).toEqual([]); expect(r.paid).toEqual([true, true]); expect(r.spot).toBe('reef'); expect(r.landed).toBeGreaterThan(0); expect(r.used).toBeGreaterThan(5); expect(r.used).toBeLessThan(40); expect(r.tank).toBeLessThan(18);
  }, 240000);
});
describe('game 1', () => { it('its saves are untouched, and there were no errors', async () => { expect(await q.clean()).toEqual(CLEAN); }); });
