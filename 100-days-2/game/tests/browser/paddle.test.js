// Paddling the kayak: your hands stay on the paddle in every frame, and the arms never jump, whichever way you look (src/player/arms.js).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { player, wait, CLEAN } from './browser.js';

let q, page, run;
beforeAll(async () => { q = await player(); ({ page, run } = q); await q.begin(); await run((S, G) => {
  G.hour = 10; G.weather = 'clear'; G.weatherHrs = 99; G.own.kayak = 1; S.setBoat('kayak', S.MOORING); S.placeBoat(); S.getIn(); S.R.lesson = null; const b = S.R.boat.b; b.x = G.boat.x = 40; b.z = G.boat.z = -120; for (let r = 0; r < 600 && S.seaDepth(b.x, b.z) < 2; r += 10) b.x = G.boat.x = 40 + r; b.yaw = G.p.yaw = 0; G.p.pitch = -0.15;
  /* after each picture: where each hand is on the paddle, and where the hand and the elbow are, seen from the boat */
  const R = S.R, V = R.camera.position.constructor, was = R.camShot; window.__log = null; R.camShot = () => { was(); if (!window.__log || !R.paddling) return; const pad = R.boatModel.userData.paddle, row = { t: performance.now(), on: [], hand: [], elbow: [], twist: [], bend: [], reach: [] };
    R.limbs.forEach(l => { const h = l.bones.Hand.getWorldPosition(new V()), e = l.bones.Fore.getWorldPosition(new V()); row.on.push(pad.worldToLocal(h.clone()).toArray()); row.hand.push(R.boatModel.worldToLocal(h).toArray()); row.elbow.push(R.boatModel.worldToLocal(e).toArray()); row.twist.push(l.info.twist); row.bend.push(l.info.bend * 57.3); row.reach.push(l.info.reach); }); window.__log.push(row); };
}); await wait(1500); await run(S => { if (S.R.panel) S.closePanel(); }); });
afterAll(() => q && q.close());
/** paddle with these keys, looking this far round from the bow, for a few seconds: { slip: metres a hand moves on the paddle, hand, elbow: the fastest, metres a second, twist, bend, reach } */
const paddle = async (keys, look = 0, pitch = -0.15, shot = '') => {
  await run((S, G, [look, pitch]) => { window.__look = setInterval(() => { G.p.yaw = S.R.boat.b.yaw + look; G.p.pitch = pitch; }, 5); }, [look, pitch]); for (const k of keys) await page.keyboard.down(k); await wait(900); await run(() => { window.__log = []; }); await wait(1300); if (shot) await q.shot(shot); await wait(1300);
  const r = await run(() => { const L = window.__log, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), out = { n: L.length, slip: 0, hand: 0, elbow: 0, twist: 0, bend: 0, reach: 0 }; window.__log = null; clearInterval(window.__look);
    for (const i of [0, 1]) { const mid = [0, 1, 2].map(k => L.map(r => r.on[i][k]).sort((a, b) => a - b)[L.length >> 1]); L.forEach((r, n) => { out.slip = Math.max(out.slip, d(r.on[i], mid)); out.bend = Math.max(out.bend, r.bend[i]); out.reach = Math.max(out.reach, r.reach[i]); if (!n) return; const p = L[n - 1], t = Math.max(0.016, (r.t - p.t) / 1000); out.hand = Math.max(out.hand, d(r.hand[i], p.hand[i]) / t); out.elbow = Math.max(out.elbow, d(r.elbow[i], p.elbow[i]) / t); out.twist = Math.max(out.twist, Math.abs(r.twist[i] - p.twist[i]) / t); }); }
    for (const k in out) out[k] = +out[k].toFixed(3); return out; });
  for (const k of keys) await page.keyboard.up(k); await wait(500); return r;
};

describe('paddling', () => {
  const ways = [['straight on', ['KeyW']], ['turning', ['KeyW', 'KeyD']], ['back', ['KeyS']], ['looking left', ['KeyW'], 1.1], ['looking right', ['KeyW'], -1.1], ['looking down', ['KeyW'], 0, -0.8], ['looking up', ['KeyW'], 0, 0.3]];
  for (const [n, keys, look, pitch] of ways) it(n + ': the hands stay on the paddle, and nothing jumps', async () => {
    const r = await paddle(keys, look, pitch, 'paddle-' + n.replace(/ /g, '-')); if (process.env.SAY) console.log(n, JSON.stringify(r)); expect(r.n).toBeGreaterThan(15); expect(r.slip, 'slips ' + JSON.stringify(r)).toBeLessThan(0.012); expect(r.elbow, 'elbow ' + JSON.stringify(r)).toBeLessThan(2.5); expect(r.twist, 'twist ' + JSON.stringify(r)).toBeLessThan(9); expect(r.reach, 'reach').toBeLessThan(1.25); expect(r.bend, 'wrist').toBeLessThan(50);
  });
  it('no errors', async () => { expect(await q.clean()).toEqual(CLEAN); });
});
