// Gives the animal models natural bodies and coats (REALISM-PLAN.md, step 7). pack.mjs calls coat() on each
// working model (assets/animals/game/) before it packs it, so run `node tools/animals/pack.mjs` after a change here.
//
// The skeletons and the clips are not touched. For each animal:
//  1. its patches of plain colour are joined into one skin, each flat face becomes four curved ones
//     (the corners stay put; the middles of the edges bulge out to follow the curve), and it is smoothed;
//  2. the skin is painted corner by corner from its anatomy (back, flanks, belly, legs, muzzle, tail...),
//     once for every kind that uses the model (Wolf: wolf, redwolf, snowwolf);
//  3. every corner gets the length and the lie of its fur, and a place on the hair picture. The game grows
//     the fur from these (src/models/coats.js).
// What the game reads: meshes named Coat (furry) and Hide (bare: hooves, noses, horns, shells); eyes and the rest
// keep their own names. Attributes: COLOR_0, _COL1, _COL2 the colours, one for each kind; _FUR which way and how
// far a hair's tip leans, and how long it is. The sizes are in the material's extras.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * clamp(t)), mul = (a, k) => a.map(x => x * k);
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** smooth noise, -1 to 1 */
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z); let s = 0;
  for (let i = 0; i < 8; i++) s += hash(X + (i & 1), Y + (i >> 1 & 1), Z + (i >> 2)) * (i & 1 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 4 ? w : 1 - w);
  return s * 2 - 1;
}
const spots = (p, size, at = 0.45, soft = 0.12) => ss(at, at + soft, noise(p.x / size + 7, p.y / size, p.z / size) * 0.5 + 0.5);

// ---------------------------------------------------------------- the animals
// tones: back, side, belly, leg (the lower legs), and where they differ muzzle, ear, tip (of the tail), neck.
// light: how strongly the artist's own pale patches (materials named ..Light) stay pale (0 to 1)
const T = (back, side, belly, leg, more = {}) => ({ back: hex(back), side: hex(side), belly: hex(belly), leg: hex(leg), light: 0.75, grain: 0.10, ...Object.fromEntries(Object.entries(more).map(([k, v]) => [k, k === 'light' || k === 'grain' || k === 'from' || typeof v === 'function' ? v : hex(v)])) });
const dark = { hooves: hex(0x2a231e), nose: hex(0x15110f), mouth: hex(0x3a1714) };
// fur lengths in metres: body, neck, head, leg (upper), shin, tail, ear, belly
const FUR = (body, o = {}) => ({ body, neck: body * 1.35, head: body * 0.42, leg: body * 0.6, shin: body * 0.22, tail: body * 1.7, ear: body * 0.25, belly: body * 1.15, ...o });
/** by file: h its height (m; as KINDS in gltf-animals.js), the kinds that use it and their colours, its fur, how many
 *  times to divide its faces (split), what is bare skin (hide: material names), which are the eyes (kept apart) */
const EYES = /^(Eyes?|Eyes?_.*|Eye_.*)$/;
export const COATS = {
  Wolf: { h: 1.05, split: 1, fur: FUR(0.045, { neck: 0.075, tail: 0.085 }), hide: { Nose: dark.nose }, tones: [
    T(0x38352f, 0x7d7464, 0xc6bba4, 0xb09c7c, { muzzle: 0xa89878, ear: 0x4a4238, tip: 0x1d1b19, neck: 0x8c8270 }),
    T(0x17131a, 0x2c2429, 0x4a3a3a, 0x2a2024, { muzzle: 0x3a2a28, ear: 0x17131a, tip: 0x0c0a0c, neck: 0x3d2a28 }),
    T(0xc9cdd0, 0xe4e6e6, 0xf6f4ee, 0xeceae2, { muzzle: 0xeae4d8, ear: 0xc2bcb0, tip: 0xb9bfc4, neck: 0xeef0f0, grain: 0.05 })] },
  Fox: { h: 0.62, split: 1, fur: FUR(0.032, { neck: 0.045, tail: 0.075 }), hide: { Black: dark.nose }, named: { Grey: [0x1c1512, 0xd6d9da] }, tones: [
    T(0x9a4416, 0xc0602a, 0xe9dccb, 0x6a3a22, { muzzle: 0xd88a52, ear: 0x2a1c16, tip: 0xf3ece0, light: 0.95 }),
    T(0xe9edf0, 0xf2f4f5, 0xfbfaf6, 0xe8e9e6, { muzzle: 0xf0eee8, ear: 0xd8dada, tip: 0xfafbfb, grain: 0.04 })] },
  ShibaInu: { h: 0.75, split: 1, fur: FUR(0.030, { neck: 0.045, tail: 0.055 }), hide: { Black: dark.nose }, tones: [
    T(0x9c5a24, 0xc98640, 0xf0e2cb, 0xdcb684, { muzzle: 0xeedcc0, ear: 0x8e5226, tip: 0xf0e0c6, light: 0.95 }),
    T(0x6a3016, 0xa04e26, 0xdcbf9c, 0xb27a4e, { muzzle: 0xd4ae86, ear: 0x54270f, tip: 0xe0c6a4, light: 0.9 })] },
  Deer: { h: 1.55, split: 1, fur: FUR(0.020, { tail: 0.05, neck: 0.026 }), hide: { Hooves: dark.hooves }, eyes: /^Eye_(Black|White)$/, tones: [
    T(0x6e4526, 0xa06c40, 0xe3d2b4, 0x9a7248, { muzzle: 0x5a3d28, from: 0.4, ear: 0x7c5836, tip: 0xf4eee0, paint: deerMarks })] },
  Stag: { h: 2.0, split: 1, fur: FUR(0.022, { tail: 0.05, neck: 0.060 }), hide: { 'Material.001': dark.hooves }, dark: ['Material.010'], light: ['Material.003'], eyes: /^Material\.011$/, tones: [
    T(0x573519, 0x875834, 0xcdb48e, 0x74512f, { muzzle: 0x473020, ear: 0x6a4728, tip: 0xeee6d4, neck: 0x50341f, paint: deerMarks })] },
  Horse: { h: 2.1, split: 1, fur: FUR(0.0, { mane: 0.11 }), hide: { Hooves: hex(0x3a3028) }, mane: ['Hair'], tones: [
    T(0x4a2611, 0x74401f, 0x8a5430, 0x1b1410, { muzzle: 0x2a1c15, from: 0.55, ear: 0x4a2a16, neck: 0x6a3a1c, mane: 0x14100e, light: 0.4, grain: 0.05, paint: (c, q) => mix(c, hex(0x17110d), ss(0.34, 0.16, q.y) * q.legs) })] },
  Horse_White: { h: 2.1, split: 1, fur: FUR(0.0, { mane: 0.11 }), hide: { Hooves: hex(0x6a5a48) }, mane: ['Hair'], tones: [
    T(0xb9b7b0, 0xd2d0c8, 0xe4e1d8, 0x8f8c86, { muzzle: 0x77706a, from: 0.55, ear: 0xb0aca4, neck: 0xdad7ce, mane: 0xe9e4d8, light: 0.4, grain: 0.04, paint: (c, q) => mix(c, mul(c, 0.80), (1 - spots(q.p, 0.085, 0.42, 0.2)) * q.bodily * ss(0.1, 0.5, q.up)) })] },
  Donkey: { h: 1.55, split: 1, fur: FUR(0.018, { neck: 0.022, mane: 0.06, tail: 0.012 }), hide: { Hooves: hex(0x2d2824) }, mane: ['Hair'], tones: [
    T(0x5c534a, 0x8a8074, 0xcfc7b8, 0x938a7e, { muzzle: 0xd9d1c2, ear: 0x5a5046, mane: 0x2a2420, light: 0.25, from: 0.55, paint: (c, q) => mix(c, hex(0x2c2520), q.bodily * Math.max(ss(0.030, 0.012, Math.abs(q.x)) * ss(0.55, 0.9, q.n.y), ss(0.05, 0.02, Math.abs(q.z - q.shoulder)) * ss(0.35, 0.7, q.up))) })] },
  Alpaca: { h: 1.85, split: 1, fur: FUR(0.060, { neck: 0.065, head: 0.035, leg: 0.05, shin: 0.02, tail: 0.07 }), hide: { Hooves: dark.hooves, Muzzle: hex(0x2a1f19) }, lie: 0.15, tones: [
    T(0x7c5634, 0x9a7048, 0xb48a60, 0x7c5a3c, { muzzle: 0x5a4030, ear: 0x7a5636, light: 0.5, grain: 0.14 })] },
  Boar: { h: 0.8, split: 0, fur: FUR(0.030, { neck: 0.050, head: 0.018, belly: 0.030, leg: 0.022, shin: 0.007, tail: 0.035, ear: 0.012, ridge: 0.085 }), hide: { Nose: hex(0x4a342e), Hooves: dark.hooves, Tusk: hex(0xd8ccb0) }, tones: [
    T(0x2c2118, 0x584430, 0x4a3828, 0x2c2119, { muzzle: 0x5a4434, ear: 0x32261c, neck: 0x5e4a36, grain: 0.22 })] },
  Rabbit: { h: 0.5, split: 0, fur: FUR(0.020, { neck: 0.026, head: 0.010, tail: 0.034, belly: 0.026, shin: 0.007, ear: 0.004 }), hide: { Nose: hex(0x5a3a34) }, tones: [
    T(0x54422f, 0x8c7558, 0xe0d6c2, 0xa88e6a, { muzzle: 0xa08868, ear: 0x6f5a44, tip: 0xf6f3ec, neck: 0x9a7450, light: 0.9, grain: 0.18 }),
    T(0xe4e7e9, 0xf0f1f1, 0xfaf9f5, 0xeeeeea, { muzzle: 0xf0eeea, ear: 0xd8d6d2, tip: 0xfbfbfb, grain: 0.04 })] },
  Goat: { h: 1.335, split: 0, fur: FUR(0.070, { neck: 0.095, head: 0.026, leg: 0.085, shin: 0.016, tail: 0.07, belly: 0.11, ear: 0.012 }), hide: { Nose: dark.nose, Hooves: dark.hooves, Horn: hex(0x24201c) }, lie: 1.05, tones: [
    T(0xd6ccb6, 0xe9e3d4, 0xd2c8b2, 0xe2dac8, { muzzle: 0xd8cdb8, ear: 0xcfc4ae, neck: 0xece7da, grain: 0.07 })] },
  Bear: { h: 1.5, split: 2, fur: FUR(0.055, { neck: 0.07, head: 0.026, leg: 0.05, shin: 0.032, tail: 0.05 }), hide: { Mouth: dark.mouth }, tones: [
    T(0x241a13, 0x3a2a1d, 0x33251a, 0x1e1611, { muzzle: 0x8d6a45, from: 0.36, ear: 0x2a1e15, grain: 0.13, paint: bearFace })] },
  Grizzle: { h: 1.5, split: 2, fur: FUR(0.060, { neck: 0.085, head: 0.028, leg: 0.055, shin: 0.035, tail: 0.05 }), hide: { Mouth: dark.mouth }, atlas: 0.3, tones: [
    T(0x6a5036, 0x4c3623, 0x35261a, 0x211710, { muzzle: 0x8f7250, from: 0.36, ear: 0x3a2a1c, grain: 0.22, paint: bearFace })] },
  Frostclaw: { h: 1.5, split: 2, fur: FUR(0.070, { neck: 0.095, head: 0.03, leg: 0.06, shin: 0.04, tail: 0.05 }), hide: { Mouth: hex(0x1a2238) }, atlas: 0.25, tones: [
    T(0xc4d6e4, 0xe6eef4, 0xf4f6f4, 0xbccedd, { muzzle: 0xb4c4d2, ear: 0xc4d2de, grain: 0.07, paint: bearFace })] },
  Bat: { h: 0.4, split: 1, fur: FUR(0.020, { neck: 0.026, head: 0.012, leg: 0.006, shin: 0, ear: 0.003 }), hide: { Black: hex(0x1c1513), Nose: hex(0x3a221e) }, wings: /Wing/, tones: [
    T(0x2c1f17, 0x4a3424, 0x6e5238, 0x2c201a, { muzzle: 0x3a281d, ear: 0x2a1c17 })] },
  Spider: { h: 0.5, split: 1, fur: FUR(0.016, { neck: 0.016, head: 0.010, leg: 0.016, shin: 0.012 }), hairy: true, tones: [
    T(0x2a1d15, 0x39291e, 0x1d1510, 0x2c2018, { muzzle: 0x3a2a1e, grain: 0.16, paint: (c, q) => { const ring = ss(0.55, 0.85, Math.sin(Math.hypot(q.x, q.z) * 34)); return mix(mix(c, hex(0x8a4a22), ring * q.legs * 0.7), hex(0x7a3018), q.w('Material.001') * 0.75); } })] },
  // bare-skinned ones: hide: true
  Frog: { h: 0.22, split: 0, bare: 'skin', eyes: /^(Black|Red|Yellow)$/, keep: true, tones: [
    T(0x3f5a20, 0x66803a, 0xd8d2a8, 0x50682c, { paint: (c, q) => mix(mix(c, hex(0x26381a), spots(q.p, 0.030, 0.60, 0.06) * ss(-0.1, 0.5, q.n.y)), mix(c, q.own, 0.35), q.w('Red') + q.w('Yellow')) })] },
  Snake: { h: 0.7, split: 1, bare: 'scales', tile: 0.34, eyes: /^(Red|Teeth|Yellow|DarkRed)$/, tones: [
    T(0x8a6c3c, 0xa88a54, 0xe2d4a6, 0xa88a54, { paint: (c, q) => { const b = ss(-0.05, 0.22, noise(q.x * 17, q.y * 13, q.z * 13) + 0.12); c = mix(c, hex(0x35230f), b * 0.85 * (1 - ss(0.35, 0.7, q.w('LightGreen')))); return mix(c, hex(0x6a2420), q.w('Purple')); } })] },
  Crab: { h: 0.215, split: 0, bare: 'skin', tile: 0.30, tones: [
    T(0x6e3420, 0x9a5232, 0xe0c49c, 0xb0683e, { paint: (c, q) => mix(mix(c, hex(0x3e1a10), spots(q.p, 0.022, 0.50, 0.14) * 0.65 * ss(-0.1, 0.4, q.n.y)), hex(0x2a1410), ss(0.235, 0.27, q.z) * 0.8) })] },
  Scorpion: { h: 1.5, split: 0, bare: 'skin', eyes: /^(Eyes|Sting)$/, tile: 0.5, tones: [
    T(0x1c1916, 0x2a241e, 0x4a3c2c, 0x3c2e20, { paint: (c, q) => mix(c, hex(0x5c4022), q.shin * 0.45) })] },
  DuneKing: { h: 1.5, split: 0, bare: 'skin', eyes: /^(Eyes|Sting|Crown)$/, tile: 0.6, tones: [
    T(0x2e1f12, 0x4a311a, 0x6e4c26, 0x57381c, { paint: (c, q) => mix(c, hex(0x8a6226), ss(0.45, 0.75, noise(q.x * 9, q.y * 9, q.z * 14) * 0.5 + 0.5) * 0.5) })] },
  Ray: { h: 1.8285, split: 0, fur: FUR(0, { mane: 0.030 }), mane: ['Beard', 'Hair'], eyesPut: true, tile: 0.22, cloth: /^(Shirt|Cuff|Pants|Belt|Buckle|Boots|Sole|Hat|Band|Skin|Lips)$/, bareSkin: /^(Skin|Lips)$/, tones: [
    T(0x4d6e3c, 0x4d6e3c, 0x4d6e3c, 0x4d6e3c, { mane: 0x8d8071, grain: 0, paint: rayColours })] },
  Shark: { h: 1.1, split: 0, bare: 'skin', atlasEyes: true, tones: [
    T(0x3c4850, 0x5e6c74, 0xe4e6e2, 0x55636b, { paint: (c, q) => { const l = ss(0.42, 0.62, q.lum); return q.lum < 0.20 ? hex(0x08090a) : mix(mix(hex(0x47545c), hex(0xdfe2de), ss(0.15, -0.45, q.n.y)), q.own, q.red * 0.9 + (q.lum > 0.8 ? 0.6 : 0)); } })] },
  Fish: { h: 0.14, split: 1, bare: 'scales', tones: [
    T(0x2e4a52, 0x9aa8a4, 0xe6eae4, 0x9aa8a4, { paint: (c, q) => mix(mix(c, hex(0x22383e), q.w('Top') * 0.7), hex(0x8a8a70), q.w('Fins') * 0.7) })] }
};
/** pale throat, white under the tail and round the eyes, a dark blaze down the face */
function deerMarks(c, q) {
  c = mix(c, hex(0x33221a), q.w('Eye_Lighter')); c = mix(c, hex(0xf2ebdc), q.tail * ss(0.2, -0.3, q.n.y)); c = mix(c, hex(0xe9dcc4), ss(0.10, 0.06, q.fromEye) * ss(0.03, 0.05, q.fromEye) * 0.45 * q.head);
  c = mix(c, hex(0xe9dcc4), q.head * ss(0.1, -0.5, q.n.y) * 0.8); return mix(c, hex(0xece0ca), q.rump * 0.75);
}
/** Ray: each material its own colour, the shirt checked, the skin weathered */
const RAY = { Shirt: 0x4d6e3c, Cuff: 0x5c7d49, Pants: 0x6a543c, Belt: 0x3a2616, Buckle: 0xb09a60, Boots: 0x4a3020, Sole: 0x201812, Hat: 0x80613a, Band: 0x2e2116, Skin: 0xd09c74, Lips: 0xa86a54, Beard: 0x9a8e80, Hair: 0x7d7061 };
function rayColours(c, q) {
  let best = 'Skin', bw = 0; for (const k in RAY) if (q.w(k) > bw) { bw = q.w(k); best = k; } let o = hex(RAY[best]);
  const n = noise(q.x * 30, q.y * 30, q.z * 30), m = noise(q.x * 8, q.y * 8, q.z * 8), soft = a => ss(0.35, 0.65, Math.abs((a % 1 + 1) % 1 - 0.5) * 2);
  if (best === 'Shirt' || best === 'Cuff') { const u = q.y / 0.075, v = (Math.abs(q.n.x) > 0.75 ? q.z : q.x) / 0.075; o = mul(o, 0.66 + 0.24 * soft(u) + 0.24 * soft(v)); }
  if (best === 'Skin') o = mix(o, hex(0xb8694e), clamp(0.45 * ss(0.03, 0.015, Math.abs(Math.abs(q.x) - 0.040)) * ss(0.03, 0.01, Math.abs(q.y - 1.640)) + 0.5 * ss(0.022, 0.008, Math.abs(q.x)) * ss(0.118, 0.135, q.z) + 0.25 * ss(1.2, 0.8, q.y)));
  if (best === 'Pants') o = mix(o, hex(0x8a7454), ss(0.45, 0.2, q.y) * 0.4 * (0.6 + m)); if (best === 'Boots') o = mix(o, hex(0x7a6248), ss(0.06, 0.02, q.y) * 0.5); if (best === 'Hat') o = mul(o, 1 + 0.14 * m);
  return mul(o, 1 + 0.05 * n + 0.05 * m);
}
/** a black nose, and the line of the mouth */
function bearFace(c, q) {
  c = mix(c, hex(0x14100e), ss(0.90, 0.96, q.snout) * ss(-0.35, 0.05, q.n.y)); return mix(c, mul(c, 0.45), ss(0.55, 0.75, q.snout) * ss(0.012, 0.004, Math.abs(q.y - q.lip)));
}

// ---------------------------------------------------------------- the work
/** which part of the body a bone belongs to */
function partOf(name) {
  if (/Ear/.test(name)) return 'ear'; if (/Tail/.test(name)) return 'tail'; if (/Wing/.test(name)) return 'wing';
  if (/Head|Jaw|Face|Nose|Mouth|Tongue/.test(name)) return 'head'; if (/Neck/.test(name)) return 'neck';
  if (/Lower|Paw|Toe|Shin|ForeArm|Foot|Feet|FF|IK|Low|Leg[23]|Leg.*_end/.test(name)) return 'shin'; if (/Leg|Arm|Thigh|Shoulder|Hip\./.test(name)) return 'leg';
  return 'body';
}
/** give one model its body and coat, in place. file: its name without .glb */
export function coat(doc, file) {
  const C = COATS[file]; if (!C) return false;
  const root = doc.getRoot(), buffer = root.listBuffers()[0], bySkin = new Map();
  for (const n of root.listNodes()) { if (!n.getMesh() || !n.getSkin()) continue; if (!bySkin.has(n.getSkin())) bySkin.set(n.getSkin(), []); bySkin.get(n.getSkin()).push(n); }
  for (const [skin, nodes] of bySkin) {
    // 1. one skin, welded by position
    const joints = skin.listJoints(), parts = joints.map(j => partOf(j.getName())), bind = joints.map((j, i) => new THREE.Matrix4().fromArray(j.getWorldMatrix()).multiply(new THREE.Matrix4().fromArray(skin.getInverseBindMatrices().getElement(i, []))));
    let verts = [], tris = [], key = new Map(), mats = []; const v = [];
    for (const n of nodes) for (const p of n.getMesh().listPrimitives()) {
      const P = p.getAttribute('POSITION'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), uv = p.getAttribute('TEXCOORD_0'), col = p.getAttribute('COLOR_0'), I = p.getIndices(), m = p.getMaterial(), map = [];
      let mi = mats.indexOf(m); if (mi < 0) { mi = mats.length; mats.push(m); }
      for (let i = 0; i < P.getCount(); i++) {
        P.getElement(i, v); const k = v.map(x => x.toFixed(5)).join(); let id = key.get(k);
        if (id === undefined) { id = verts.length; key.set(k, id); const w = new Map(), j = J.getElement(i, []), ww = W.getElement(i, []); j.forEach((b, q) => { if (ww[q] > 0.001) w.set(b, (w.get(b) || 0) + ww[q]); }); if (!w.size) w.set(0, 1); verts.push({ p: V3(...v), w }); }
        map.push(id);
      }
      const at = i => ({ v: map[i], uv: uv ? uv.getElement(i, []).slice(0, 2) : null });
      const n3 = I ? I.getCount() : P.getCount();
      for (let t = 0; t < n3; t += 3) { const c = [0, 1, 2].map(q => at(I ? I.getScalar(t + q) : t + q)); if (c[0].v !== c[1].v && c[1].v !== c[2].v && c[0].v !== c[2].v) tris.push({ c, m: mi }); }
    }
    const faceN = t => { const [a, b, c] = t.c.map(x => verts[x.v].p); return V3().crossVectors(V3().subVectors(b, a), V3().subVectors(c, a)); };
    const normals = () => { for (const x of verts) x.n = V3(); for (const t of tris) { const n = faceN(t), l = n.length(); if (l < 1e-14) continue; n.divideScalar(l); for (let q = 0; q < 3; q++) { const a = verts[t.c[q].v].p, b = verts[t.c[(q + 1) % 3].v].p, c = verts[t.c[(q + 2) % 3].v].p, ang = V3().subVectors(b, a).angleTo(V3().subVectors(c, a)) || 0; verts[t.c[q].v].n.addScaledVector(n, ang); } } for (const x of verts) x.n.normalize(); };
    normals();
    // divide the faces
    for (let s = 0; s < (C.split || 0); s++) {
      const mid = new Map(), out = [], half = (a, b) => {
        const k = a < b ? a + '|' + b : b + '|' + a; if (mid.has(k)) return mid.get(k);
        const A = verts[a], B = verts[b], m = V3().addVectors(A.p, B.p).multiplyScalar(0.5), pr = x => m.clone().addScaledVector(x.n, -V3().subVectors(m, x.p).dot(x.n)), bent = A.n.dot(B.n), q = pr(A).add(pr(B)).multiplyScalar(0.5);
        m.lerp(q, 0.72 * ss(-0.35, 0.35, bent));
        const w = new Map(); for (const [j, x] of A.w) w.set(j, x / 2); for (const [j, x] of B.w) w.set(j, (w.get(j) || 0) + x / 2);
        verts.push({ p: m, w }); mid.set(k, verts.length - 1); return verts.length - 1;
      };
      for (const t of tris) { const h = [0, 1, 2].map(q => { const a = t.c[q], b = t.c[(q + 1) % 3]; return { v: half(a.v, b.v), uv: a.uv ? [(a.uv[0] + b.uv[0]) / 2, (a.uv[1] + b.uv[1]) / 2] : null }; }); out.push({ c: [t.c[0], h[0], h[2]], m: t.m }, { c: [h[0], t.c[1], h[1]], m: t.m }, { c: [h[2], h[1], t.c[2]], m: t.m }, { c: h, m: t.m }); }
      tris = out; normals();
    }
    const isEye = m => (C.eyes || EYES).test(mats[m].getName()), near = verts.map(() => new Set()), eyeV = new Set(); for (const t of tris) for (let q = 0; q < 3; q++) { near[t.c[q].v].add(t.c[(q + 1) % 3].v); near[t.c[(q + 1) % 3].v].add(t.c[q].v); if (isEye(t.m)) eyeV.add(t.c[q].v); }
    // take the corners off (and puff it back up, so that nothing shrinks). Eyes stay exactly as they were
    if (C.split) for (const k of [0.42, -0.44, 0.36, -0.38]) { const to = verts.map((x, i) => { if (eyeV.has(i) || !near[i].size) return x.p; const a = V3(); for (const j of near[i]) a.add(verts[j].p); return x.p.clone().lerp(a.divideScalar(near[i].size), k); }); verts.forEach((x, i) => { x.p = to[i]; }); }
    normals();
    // eyeballs that are parts of their own: the new curves may have swallowed them, so bring each back to the surface
    { const seen = new Set(), skinV = new Set(); for (const t of tris) if (!isEye(t.m)) for (const c of t.c) skinV.add(c.v);
      for (const i of eyeV) { if (seen.has(i)) continue; const ball = [], todo = [i]; seen.add(i); while (todo.length) { const a = todo.pop(); ball.push(a); for (const b of near[a]) if (!seen.has(b)) { seen.add(b); todo.push(b); } }
        if (ball.some(a => skinV.has(a))) continue; const c = V3(); for (const a of ball) c.addScaledVector(verts[a].p, 1 / ball.length); let r = 0; for (const a of ball) r += verts[a].p.distanceTo(c) / ball.length;
        let best = null, bd = 1e9; for (const t of tris) { if (isEye(t.m)) continue; const m = V3(); for (const q of t.c) m.addScaledVector(verts[q.v].p, 1 / 3); const d = m.distanceTo(c); if (d < bd) { bd = d; best = [m, faceN(t).normalize()]; } }
        const deep = V3().subVectors(c, best[0]).dot(best[1]), want = r * 0.15; if (deep < want && !C.eyesPut) for (const a of ball) verts[a].p.addScaledVector(best[1], want - deep); } }
    // 2. where everything is, standing on the island: metres, y up from the ground, z forward
    for (const x of verts) { const M = new THREE.Matrix4(); M.elements.fill(0); let sum = 0; for (const [, w] of x.w) sum += w; for (const [j, w] of x.w) for (let i = 0; i < 16; i++) M.elements[i] += bind[j].elements[i] * w / sum; x.M = M; x.W = x.p.clone().applyMatrix4(M); x.N = x.n.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(M)).normalize(); }
    const box = new THREE.Box3(); for (const x of verts) box.expandByPoint(x.W); const S = C.h / (box.max.y - box.min.y), cx = (box.min.x + box.max.x) / 2;
    const eye = V3(), E = []; for (const i of eyeV) E.push(verts[i].W); if (E.length) E.forEach(e => eye.addScaledVector(e, 1 / E.length)); else joints.forEach((j, i) => { if (/^Head/.test(j.getName())) eye.setFromMatrixPosition(new THREE.Matrix4().fromArray(j.getWorldMatrix())); });
    const cz = (box.min.z + box.max.z) / 2, fwd = eye.z >= cz ? 1 : -1;
    for (const x of verts) { x.W.set((x.W.x - cx) * S * fwd, (x.W.y - box.min.y) * S, (x.W.z - cz) * S * fwd); x.N.x *= fwd; x.N.z *= fwd; x.part = {}; let sum = 0; for (const [, w] of x.w) sum += w; for (const [j, w] of x.w) x.part[parts[j]] = (x.part[parts[j]] || 0) + w / sum; }
    const eyes = E.map(e => V3((e.x - cx) * S * fwd, (e.y - box.min.y) * S, (e.z - cz) * S * fwd)), eyeY = eyes.length ? eyes.reduce((a, e) => a + e.y, 0) / eyes.length : 0, eyeZ = eyes.length ? eyes.reduce((a, e) => a + e.z, 0) / eyes.length : 0, nose = Math.max(...verts.filter(x => (x.part.head || 0) > 0.5).map(x => x.W.z), -9);
    const trunk = verts.filter(x => (x.part.body || 0) > 0.6), ys = trunk.map(x => x.W.y).sort((a, b) => a - b), y0 = ys[Math.floor(ys.length * 0.08)] || 0, y1 = ys[Math.floor(ys.length * 0.92)] || C.h, zs = trunk.map(x => x.W.z).sort((a, b) => a - b), rumpZ = zs[Math.floor(zs.length * 0.04)], shoulder = zs[Math.floor(zs.length * 0.80)];
    // what each corner is made of: the artist's materials round it, blended a little over the edges between them
    for (const x of verts) { x.mat = new Map(); x.cnt = 0; x.own = [0, 0, 0]; }
    const image = new Map();
    for (const t of tris) for (const c of t.c) { const x = verts[c.v], m = mats[t.m], name = m.getName(); x.mat.set(name, (x.mat.get(name) || 0) + 1); x.cnt++; let o = m.getBaseColorFactor().slice(0, 3).map(a => Math.pow(a, 1 / 2.2)); if (m.getBaseColorTexture() && c.uv) { if (!image.has(m)) image.set(m, coat.pixels(m.getBaseColorTexture())); const im = image.get(m), px = Math.floor((c.uv[0] % 1 + 1) % 1 * im.width), py = Math.floor((c.uv[1] % 1 + 1) % 1 * im.height), k = (py * im.width + px) * im.channels; o = [im.data[k] / 255, im.data[k + 1] / 255, im.data[k + 2] / 255]; } x.own = x.own.map((a, i) => a + o[i]); }
    for (const x of verts) if (x.cnt) { x.own = x.own.map(a => a / x.cnt); for (const [k, n] of x.mat) x.mat.set(k, n / x.cnt); }
    const hideOf = m => C.hide && mats[m].getName() in C.hide && C.hide[mats[m].getName()] !== null;
    for (let r = 0; r < 2; r++) { const next = verts.map((x, i) => { if (!near[i].size) return x.mat; const o = new Map(); for (const [k, n] of x.mat) o.set(k, n * 0.5); for (const j of near[i]) for (const [k, n] of verts[j].mat) o.set(k, (o.get(k) || 0) + n * 0.5 / near[i].size); return o; }); verts.forEach((x, i) => { x.mat = next[i]; }); }
    // 3. paint it
    const facts = verts.map(x => { const p = x.part, W = x.W, N = x.N, up = clamp((W.y - y0) / Math.max(0.01, y1 - y0)), lum = x.own[0] * 0.3 + x.own[1] * 0.59 + x.own[2] * 0.11; let fe = 9; for (const e of eyes) fe = Math.min(fe, e.distanceTo(W));
      return { p: W, x: W.x, y: W.y, z: W.z, n: N, up, legs: (p.leg || 0) + (p.shin || 0), shin: p.shin || 0, head: (p.head || 0) + (p.ear || 0), tail: p.tail || 0, neck: p.neck || 0, bodily: clamp((p.body || 0) + (p.leg || 0) * ss(0.35, 0.6, W.y / y1)), own: x.own, lum, red: ss(0.10, 0.25, x.own[0] - x.own[2]), fromEye: fe, shoulder, lip: eyeY - (eyeY - y0) * 0.5, rump: ss(0.10 * C.h, 0.02 * C.h, W.z - rumpZ) * ss(0.15, 0.6, up) * ss(-0.2, -0.6, N.z), snout: clamp((W.z - eyeZ) / Math.max(0.01, nose - eyeZ)) * (p.head || 0), w: k => x.mat.get(k) || 0 }; });
    const tail = verts.filter(x => (x.part.tail || 0) > 0.8).map(x => x.W), tip0 = tail.length ? Math.max(...tail.map(q => q.distanceTo(V3(0, y1, rumpZ)))) : 1;
    const light = k => C.light ? C.light.includes(k) : /Light$/.test(k);
    function paint(x, q, t, kind) {
      // dark above, pale below, as most wild animals are; it breaks up where the two meet
      const n1 = noise(q.x * 5 / C.h, q.y * 5 / C.h, q.z * 4 / C.h), n2 = noise(q.x * 26, q.y * 26, q.z * 20), h = clamp(q.up * 0.62 + (q.n.y * 0.5 + 0.5) * 0.38 + n1 * 0.10);
      let c = h < 0.42 ? mix(t.belly, t.side, ss(0.16, 0.42, h)) : mix(t.side, t.back, ss(0.50, 0.92, h));
      if (t.neck) c = mix(c, mix(t.neck, c, 0.35), q.neck);
      c = mix(c, mix(t.leg, c, 0.25), Math.max(q.shin, q.legs * ss(0.62, 0.36, q.y / y1)));
      c = mix(c, mix(t.side, t.back, ss(0.2, 0.9, q.n.y) * 0.7), q.head * 0.8); c = mix(c, t.belly, q.head * ss(-0.1, -0.7, q.n.y) * 0.75);
      if (t.muzzle) c = mix(c, t.muzzle, ss(t.from || 0.18, (t.from || 0.18) + 0.33, q.snout)); if (t.ear) c = mix(c, t.ear, (x.part.ear || 0) * 0.85);
      c = mix(c, mix(t.side, t.back, ss(-0.1, 0.8, q.n.y)), q.tail * 0.8); if (t.tip) c = mix(c, t.tip, q.tail * ss(0.74, 0.88, q.p.distanceTo(V3(0, y1, rumpZ)) / tip0));
      for (const [k, w] of x.mat) { if (light(k)) c = mix(c, t.belly, w * t.light * (1 - q.tail * 0.3)); if (C.dark && C.dark.includes(k)) c = mix(c, mul(t.back, 0.7), w * 0.8); if (C.named && C.named[k]) c = mix(c, hex(C.named[k][kind]), w * 0.9); if (C.mane && C.mane.includes(k)) c = mix(c, t.mane, w); }
      if (C.atlas) c = mix(c, x.own, C.atlas);
      c = mul(c, 1 + t.grain * (n1 * 0.7 + n2 * 0.8)); if (t.paint) c = t.paint(c, q);
      c = mix(c, mul(c, 0.35), ss(0.045, 0.012, q.fromEye / Math.max(0.35, C.h)) * (C.bare ? 0 : 0.85));   // dark round the eyes
      return c.map(a => clamp(a));
    }
    const F = C.fur, off = C.eyes || EYES;
    verts.forEach((x, i) => {
      const q = facts[i]; x.cols = C.tones.map((t, k) => paint(x, q, t, k)); x.len = 0; x.comb = V3(); if (!F) return;
      let L = 0; for (const k in x.part) L += (F[k] === undefined ? (k === 'wing' ? 0 : F.body) : F[k]) * x.part[k];
      L += (F.belly - F.body) * (x.part.body || 0) * ss(0.3, 0, q.up); L *= 1 - 0.9 * ss(0.15, 0.75, q.snout); L *= ss(0.010, 0.05, q.fromEye / Math.max(0.5, C.h)); L *= ss(0.02, 0.09, q.y / C.h) * 0.8 + 0.2;
      if (F.ridge) L = Math.max(L, F.ridge * ss(0.07, 0.02, Math.abs(q.x)) * ss(0.6, 0.9, q.n.y) * (q.neck + q.bodily) * ss(-0.35, 0.1, q.z));
      if (F.mane) { const m = C.mane.reduce((a, k) => a + (x.mat.get(k) || 0), 0); L = L * (1 - m) + F.mane * m; }
      if (C.tipThin) L *= 1; x.len = Math.max(0, L) * (1 + 0.18 * noise(q.x * 18, q.y * 18, q.z * 18));
      // it lies back along the body, down the legs
      const f = V3(0, -0.45, -1).lerp(V3(0, -1, -0.15), clamp(q.legs + (x.part.ear ? -0.2 : 0))).lerp(V3(0, 0.6, -0.8), x.part.ear || 0); if (F.mane && x.len > 0.04) f.set(Math.sign(q.x) * 0.2, -1, -0.2); f.addScaledVector(q.n, -f.dot(q.n)); if (f.lengthSq() > 1e-6) f.normalize();
      x.comb = f.multiplyScalar(x.len * (C.lie === undefined ? 0.85 : C.lie));
    });
    // back into the model's own space
    const longest = Math.max(1e-6, ...verts.map(x => x.len)), back = (x, d) => { const M = new THREE.Matrix3().setFromMatrix4(x.M).invert(); return V3(d.x * fwd, d.y, d.z * fwd).divideScalar(S).applyMatrix3(M); };
    const unit = back(verts[0], V3(0, 1, 0)).length();   // a metre, in the model's own units
    // 4. write it: Coat, Hide and the eyes, corners split where the hair picture changes direction
    const groups = new Map(), tile = C.tile || (C.bare === 'scales' ? C.h * 0.5 : clamp(C.h * 0.42, 0.16, 0.55));
    for (const t of tris) { const eyeM = isEye(t.m), name = eyeM && !(C.keep && !/Black/.test(mats[t.m].getName())) ? '@' + t.m : C.cloth && C.cloth.test(mats[t.m].getName()) ? (C.bareSkin.test(mats[t.m].getName()) ? 'Skin' : 'Cloth') : hideOf(t.m) ? 'Hide' : C.bare ? 'Hide' : 'Coat'; if (!groups.has(name)) groups.set(name, { t: [], m: t.m }); groups.get(name).t.push(t); }
    const mesh = doc.createMesh(file + 'Skin'), keep = nodes[0]; let uvMax = 1;
    const make = [...groups].map(([name, g]) => {
      const seen = new Map(), out = [], idx = [];
      for (const t of g.t) {
        const N = V3(); for (const c of t.c) N.add(verts[c.v].N); const a = [Math.abs(N.x), Math.abs(N.y) * 0.9, Math.abs(N.z) * 0.9], ax = a[0] >= a[1] && a[0] >= a[2] ? 0 : a[1] >= a[2] ? 1 : 2, leg = t.c.reduce((s, c) => s + facts[c.v].legs / 3, 0) > 0.5, pr = ax === 0 && leg ? 3 : ax;
        for (const c of t.c) { const k = c.v + '|' + (name[0] === '@' ? 0 : pr); let id = seen.get(k); if (id === undefined) { const W = verts[c.v].W; id = out.length; out.push({ x: verts[c.v], uv: pr === 0 ? [W.y, W.z] : pr === 1 ? [W.x + 3, W.z] : pr === 2 ? [W.x + 5, W.y] : [W.z, W.y] }); seen.set(k, id); } idx.push(id); }
      }
      return { name, g, out, idx };
    });
    let lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (const k of make) for (const o of k.out) o.uv.forEach((u, i) => { lo[i] = Math.min(lo[i], u); hi[i] = Math.max(hi[i], u); }); uvMax = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
    const span = new THREE.Box3(); for (const x of verts) span.expandByPoint(x.p); const sz = span.getSize(V3());
    for (const { name, g, out, idx } of make) {
      const attr = (type, n, f, Arr = Float32Array) => { const a = new Arr(out.length * n); out.forEach((o, i) => a.set(f(o), i * n)); return doc.createAccessor().setType(type).setArray(a).setBuffer(buffer); };
      const four = o => { const l = [...o.x.w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, e) => a + e[1], 0); while (l.length < 4) l.push([0, 0]); return l.map(e => [e[0], e[1] / s]); };
      const own = mats[g.m], eyeM = name[0] === '@', m = eyeM ? own : doc.createMaterial(name).setBaseColorFactor([1, 1, 1, 1]).setExtras({ coat: { fur: longest * unit, uv: uvMax / tile, span: Math.max(sz.x, sz.y, sz.z), hair: name === 'Skin' ? 'skin' : name === 'Cloth' ? 'cloth' : C.bare || 'fur', metre: unit } });
      const p = doc.createPrimitive().setMaterial(m).setIndices(doc.createAccessor().setType('SCALAR').setArray(out.length > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)).setBuffer(buffer)).setAttribute('POSITION', attr('VEC3', 3, o => o.x.p.toArray())).setAttribute('NORMAL', attr('VEC3', 3, o => o.x.n.toArray())).setAttribute('JOINTS_0', attr('VEC4', 4, o => four(o).map(e => e[0]), Uint8Array)).setAttribute('WEIGHTS_0', attr('VEC4', 4, o => four(o).map(e => e[1])));
      if (!eyeM) {
        p.setAttribute('TEXCOORD_0', attr('VEC2', 2, o => [(o.uv[0] - lo[0]) / uvMax, (o.uv[1] - lo[1]) / uvMax]));
        const hc = name === 'Hide' && !C.bare ? o => { let c = [0, 0, 0], s = 0; for (const [k, w] of o.x.mat) if (C.hide && C.hide[k]) { c = c.map((a, i) => a + C.hide[k][i] * w); s += w; } return s ? c.map(a => a / s) : null; } : () => null;
        C.tones.forEach((t, k) => p.setAttribute(k ? '_COL' + k : 'COLOR_0', attr('VEC3', 3, o => hc(o) || o.x.cols[k])));
        if (name === 'Coat') p.setAttribute('_FUR', attr('VEC4', 4, o => { const d = back(o.x, o.x.comb).divideScalar(longest * unit); return [clamp(d.x, -1), clamp(d.y, -1), clamp(d.z, -1), o.x.len / longest]; }));
      }
      mesh.addPrimitive(p);
    }
    for (const n of nodes) { const old = n.getMesh(); n.setMesh(null); if (!root.listNodes().some(q => q.getMesh() === old)) old.dispose(); if (n !== keep) n.setSkin(null); }
    keep.setMesh(mesh);
    for (const m of mats) if (!root.listMeshes().some(q => q.listPrimitives().some(p => p.getMaterial() === m))) m.dispose();
    coat.report = `${verts.length} corners, ${tris.length} faces; longest fur ${(longest * 100).toFixed(1)} cm; ${[...groups.keys()].map(k => k[0] === '@' ? mats[+k.slice(1)].getName() : k).join(' ')}`;
  }
  return true;
}
