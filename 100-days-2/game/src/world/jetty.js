// The jetty at the river mouth, where a new game begins and the boat is tied up. A tide pole at its end
// shows how high the water is. The town behind it is in src/world/town.js.
import * as THREE from 'three';
import { box, cyl, part } from '../core/geometry.js';
import { vcMesh, windShadow } from '../gfx/core.js';
import { START, heightAt } from './terrain.js';
import { addCollider } from './collision.js';
import { DECKS } from '../player/movement.js';
import { JETTY } from '../data/coast.js';
import { TOWN } from '../data/town.js';

/** where the boat is tied up, set by buildJetty() */
const MOORING = { x: 0, z: 0, yaw: 0 };
/** find the bank, run the deck out to deep water, and put the start in the street behind it (src/boot.js, before the trees) */
function buildJetty(scene) {
  const { x, w, deck } = JETTY; let z0 = 330;
  while (z0 > 60 && heightAt(x, z0 - 1) > deck - 0.35) z0--;                 // the shore end: where the bank drops below the deck
  let z1 = z0; while (z1 > z0 - 90 && heightAt(x, z1) > -2.4) z1--;          // the far end: at least a metre deep at the lowest tide
  DECKS.push({ x0: x - w, x1: x + w, z0: z1, z1: z0 + 1.2, y: deck });
  const wood = [0x8a7355, 0x7d684c, 0x957d5e, 0x857050], parts = []; let i = 0;
  for (let z = z1 + 0.16; z < z0 + 1.2; z += 0.34) parts.push(part(box(w * 2, 0.07, 0.31), wood[i++ % 4], [x, deck - 0.035, z], [0, 0, 0], null, 0.05));
  for (const s of [-1, 1]) parts.push(part(box(0.14, 0.18, z0 - z1 + 1), 0x5e4c37, [x + s * (w - 0.2), deck - 0.16, (z0 + z1) / 2 + 0.6]));
  for (let z = z1 + 0.3; z < z0; z += 4.2) for (const s of [-1, 1]) {
    const bed = heightAt(x + s * w, z) - 0.6, top = deck + (z < z1 + 1 ? 0.75 : 0.12); parts.push(part(cyl(0.13, 0.15, top - bed, 8), 0x4d4032, [x + s * w, (top + bed) / 2, z]));
    addCollider({ x: x + s * w, z, r: 0.17 });
  }
  // the tide pole: a mark every half metre, the average sea in red
  const px = x - w - 0.45, pz = z1 + 0.5, bed = heightAt(px, pz) - 0.4;
  parts.push(part(box(0.16, 2.6 - bed, 0.16), 0xf2efe6, [px, (2.6 + bed) / 2, pz], null, null, 0));
  for (let y = -2; y <= 2; y += 0.5) parts.push(part(box(0.19, y % 1 ? 0.05 : 0.12, 0.19), y === 0 ? 0xd03a2c : 0x20262c, [px, y, pz], null, null, 0));
  const m = vcMesh(parts); m.castShadow = m.receiveShadow = true; scene.add(windShadow(m));
  START.x = x + 0.3; START.z = TOWN.start; START.yaw = 0.0;
  Object.assign(MOORING, { x: x + w + 1.15, z: z1 + 3.2, yaw: 0 });
}

export { MOORING, buildJetty };
