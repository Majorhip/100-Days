// Makes the people of the town: Jo, Mick, Nev, Ray, Mags, Kai and the vet.   node tools/people/people.mjs
// Each is a new body on the skeleton of 'Man' by Quaternius (CC0), read from game 1's folder and never changed there.
// Ray's shapes are game 1's (tools/animals/bodies.mjs); the others are made from the same ones. They all share the
// skeleton and its movements, in one file: assets/people/people.glb. The colours are painted on the corners. Standing and clapping came
// with the skeleton; the other movements are in moves.mjs.
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { join, resolve } from 'node:path';
import { statSync } from 'node:fs';
import { addMoves } from './moves.mjs';
import { V, clamp, ss, rod, egg, both, skinOver, tube } from './solid.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..'), MAN = resolve(ROOT, '..', '..', 'assets', 'animals', 'game', 'Man.glb'), OUT = join(ROOT, 'assets', 'people', 'people.glb');
const SIZE = 0.36877507741296717;   // metres to one of the skeleton's units
const S = (b, a, c, r0, r1, mat, melt) => ({ ...rod(b, a, c, r0, r1, mat), ...(melt ? { melt } : {}) }), g = (b, c, r, mat, melt, tip = 0) => ({ ...egg(b, c, r, tip, mat), ...(melt ? { melt } : {}) });

/* belly, chest, hips: how wide; bust; neck; arms: how thick; nose; jaw; beard: 0 none, 1 short, 2 long; hair: 'short', 'bun', 'curls', 'wisps' */
const PEOPLE = {
  Ray: { belly: 1, chest: 1, hips: 1, neck: 1, arms: 1, jaw: 1, nose: 1, beard: 1, hair: 'short', hat: 'bush', c: { Shirt: 0xa8956a, Cuff: 0xb5a378, Pants: 0x4c5638, Belt: 0x3a2616, Boots: 0x4a3020, Skin: 0xd09c74, Lips: 0xa86a54, Hat: 0x80613a, Band: 0x2e2116, Beard: 0x9a8e80, Hair: 0x7d7061 } },
  Jo: { belly: 0.92, chest: 0.90, hips: 1.04, bust: 0.30, neck: 0.94, arms: 0.84, jaw: 0.88, nose: 0.85, hair: 'bun', hat: 'cap', apron: 0xd9cfb4, c: { Shirt: 0x2c4766, Cuff: 0x3a5878, Pants: 0x39424c, Belt: 0x2a2a2a, Boots: 0xe4e2d8, Skin: 0xc08a64, Lips: 0x9c5a4a, Hat: 0xb8382c, Band: 0xf0ead8, Hair: 0x5c4634 } },
  Mick: { belly: 1.22, chest: 1, hips: 1.05, neck: 1, arms: 0.98, jaw: 1.02, nose: 1.25, beard: 2, hair: 'wisps', hat: 'bucket', shorts: 1, c: { Shirt: 0x7f9aa0, Cuff: 0x7f9aa0, Pants: 0x8c7a5c, Belt: 0x5a4632, Boots: 0x3a3a3c, Skin: 0xc98f6c, Lips: 0xa06450, Hat: 0xd8d0b8, Band: 0xc2b99f, Beard: 0xeeeae2, Hair: 0xe6e2da } },
  Nev: { belly: 0.80, chest: 0.84, hips: 0.92, bust: 0.12, neck: 0.90, arms: 0.76, jaw: 0.86, nose: 1.0, hair: 'short', hat: null, overalls: 0x3f5f86, c: { Shirt: 0xd8c9a8, Cuff: 0xcabb98, Pants: 0x3f5f86, Belt: 0x3f5f86, Boots: 0x5a3c26, Skin: 0xd7a684, Lips: 0xa86f5c, Hair: 0xdedcd8 } },
  Mags: { belly: 0.95, chest: 0.86, hips: 1.08, bust: 0.35, neck: 0.92, arms: 0.80, jaw: 0.90, nose: 0.8, hair: 'curls', hat: null, glasses: 1, open: 0xf3ead6, c: { Shirt: 0xd39a2c, Cuff: 0xc48c22, Pants: 0x6a3f5c, Belt: 0x6a3f5c, Boots: 0x2f5d62, Skin: 0xe0ac88, Lips: 0xb8584e, Hair: 0x8c3b1e } },
  Kai: { belly: 0.74, chest: 0.78, hips: 0.86, neck: 0.82, arms: 0.74, jaw: 0.88, nose: 0.78, hair: 'short', hat: 'cap', shorts: 1, c: { Shirt: 0xc8e23c, Cuff: 0x1f8f86, Pants: 0x2a5f8c, Belt: 0x24507a, Boots: 0xf0ede4, Skin: 0xa8734e, Lips: 0x8c5040, Hat: 0x1f8f86, Band: 0xf0ead8, Hair: 0x1c1410 } },
  Vet: { belly: 0.88, chest: 0.86, hips: 1.0, bust: 0.28, neck: 0.90, arms: 0.80, jaw: 0.86, nose: 0.85, hair: 'bun', hat: null, glasses: 1, c: { Shirt: 0x3f9a8c, Cuff: 0x368a7e, Pants: 0x368a7e, Belt: 0x368a7e, Boots: 0x3a4a5c, Skin: 0x8a5a3c, Lips: 0x7a4034, Hair: 0x15100e } },
  // Mick's nose, and the rest of the town: they come to the hall and to the last day (src/world/cyclone.js, finale.js)
  Tess: { belly: 0.90, chest: 0.88, hips: 1.02, bust: 0.26, neck: 0.92, arms: 0.86, jaw: 0.90, nose: 1.15, hair: 'bun', hat: 'bucket', shorts: 1, c: { Shirt: 0x3f7fa8, Cuff: 0x376f94, Pants: 0x5a5f4a, Belt: 0x3a2f24, Boots: 0x6a4a34, Skin: 0xc48a66, Lips: 0xa05c4c, Hat: 0x9fb08a, Band: 0x6f8060, Hair: 0x8a5a34 } },
  Bo: { belly: 1.28, chest: 1.06, hips: 1.06, neck: 1.06, arms: 1.12, jaw: 1.08, nose: 1.1, beard: 1, hair: 'short', hat: null, shorts: 1, c: { Shirt: 0xc85a3c, Cuff: 0xb84f34, Pants: 0x3a4a5c, Belt: 0x2a2a2a, Boots: 0x2c2c2e, Skin: 0x9a6644, Lips: 0x86503c, Beard: 0x1c1512, Hair: 0x1c1512 } },
  Pam: { belly: 1.06, chest: 0.94, hips: 1.12, bust: 0.36, neck: 0.94, arms: 0.86, jaw: 0.92, nose: 0.9, hair: 'curls', hat: null, c: { Shirt: 0x8f5fa8, Cuff: 0x7f5298, Pants: 0xd8cdb4, Belt: 0xb8a888, Boots: 0xe8e4da, Skin: 0xe2b496, Lips: 0xb0584e, Hair: 0xb9b4ac } },
  Lil: { belly: 0.74, chest: 0.76, hips: 0.88, neck: 0.82, arms: 0.72, jaw: 0.86, nose: 0.72, hair: 'curls', hat: null, shorts: 1, c: { Shirt: 0xf0c23c, Cuff: 0xe0b234, Pants: 0xd0527a, Belt: 0xb84468, Boots: 0x4a86a8, Skin: 0xb87e58, Lips: 0x985044, Hair: 0x2a1c14 } },
  // the visitors who go fishing with you (src/data/charter.js)
  Gus: { belly: 1.30, chest: 1.04, hips: 1.08, neck: 1.04, arms: 1.04, jaw: 1.06, nose: 1.1, hair: 'wisps', hat: 'bucket', shorts: 1, c: { Shirt: 0xe8562c, Cuff: 0xf2b632, Pants: 0xd8cba4, Belt: 0x6a4a34, Boots: 0x7a5a3c, Skin: 0xe0a080, Lips: 0xb0604c, Hat: 0xf4f0e2, Band: 0xe8562c, Hair: 0x8a6a48 } },
  Dot: { belly: 0.98, chest: 0.84, hips: 1.06, bust: 0.32, neck: 0.90, arms: 0.76, jaw: 0.88, nose: 1.0, hair: 'curls', hat: null, glasses: 1, c: { Shirt: 0xe58fb0, Cuff: 0xf4e6ea, Pants: 0x5f7fa8, Belt: 0x5f7fa8, Boots: 0xf0ede4, Skin: 0xe4bca0, Lips: 0xc0506a, Hair: 0xf2f0ec } },
  Priya: { belly: 0.88, chest: 0.86, hips: 1.0, bust: 0.28, neck: 0.90, arms: 0.80, jaw: 0.86, nose: 0.95, hair: 'bun', hat: 'cap', c: { Shirt: 0x7a3fa0, Cuff: 0x6a3490, Pants: 0x2c3a5c, Belt: 0x2a2a2a, Boots: 0xc8402c, Skin: 0x8c5a3a, Lips: 0x7a3c34, Hat: 0x2c3a5c, Band: 0xf2c23c, Hair: 0x14100e } },
  Theo: { belly: 0.78, chest: 0.80, hips: 0.88, neck: 0.82, arms: 0.74, jaw: 0.88, nose: 0.75, hair: 'short', hat: null, shorts: 1, c: { Shirt: 0x3aa0d8, Cuff: 0xf4f4f4, Pants: 0x2f5a3c, Belt: 0x2f5a3c, Boots: 0xe0482c, Skin: 0xe6b898, Lips: 0xb0604c, Hair: 0xc8642c } },
  Hank: { belly: 0.96, chest: 1.08, hips: 0.98, neck: 1.02, arms: 1.06, jaw: 1.06, nose: 1.0, beard: 1, hair: 'short', hat: 'cap', glasses: 1, c: { Shirt: 0x3c8a4a, Cuff: 0x347a40, Pants: 0x9a8a6a, Belt: 0x3a2a1c, Boots: 0x4a3828, Skin: 0x6e4630, Lips: 0x5c3428, Hat: 0xf2f0e8, Band: 0x3c8a4a, Beard: 0x14100e, Hair: 0x14100e } },
  Ivy: { belly: 0.82, chest: 0.84, hips: 0.96, bust: 0.24, neck: 0.88, arms: 0.74, jaw: 0.84, nose: 0.8, hair: 'curls', hat: 'bucket', shorts: 1, c: { Shirt: 0xf4f0e4, Cuff: 0xe4dcc8, Pants: 0x4f8a7a, Belt: 0x4f8a7a, Boots: 0x9a6a3c, Skin: 0xd8a47c, Lips: 0xb0584e, Hat: 0x4f8a7a, Band: 0xf2c23c, Hair: 0xe0b45c } },
  Otto: { belly: 0.90, chest: 0.94, hips: 0.94, neck: 0.96, arms: 0.88, jaw: 0.96, nose: 1.3, hair: 'short', hat: 'bush', c: { Shirt: 0xf2d24a, Cuff: 0xe0c040, Pants: 0x3a6ab0, Belt: 0xc8402c, Boots: 0xf2d24a, Skin: 0xe8c0a4, Lips: 0xb0604c, Hat: 0xc8402c, Band: 0xf4f0e2, Hair: 0x6a4a2c } },
  Marge: { belly: 1.18, chest: 0.98, hips: 1.18, bust: 0.40, neck: 0.98, arms: 0.94, jaw: 0.96, nose: 0.9, hair: 'bun', hat: null, open: 0xf6e8c8, c: { Shirt: 0x1f8f86, Cuff: 0x18766e, Pants: 0xc84a6a, Belt: 0xc84a6a, Boots: 0x2a2a2a, Skin: 0x9a6a48, Lips: 0xc03040, Hair: 0x3a1c14 } }
};

function bodyOf(k) {
  const b = k.belly, c = k.chest, h = k.hips, n = k.neck, a = k.arms, j = k.jaw, fingers = [], leg = k.shorts ? 'Skin' : 'Pants', out = [];
  [[0.056, 0.690], [0.037, 0.677], [0.018, 0.681], [0.000, 0.700]].forEach(([z, y]) => fingers.push(S('MiddleHand.L', [0.226, 0.772, z], [0.224, 0.735, z], 0.0105, 0.0098, 'Skin', 0.009), S('Fingers.L', [0.224, 0.735, z], [0.214, y, z + 0.004], 0.0098, 0.0080, 'Skin', 0.009)));
  out.push({ cell: 0.0185, melt: 0.055, shapes: [
    g('Torso', [0, 1.285, 0.030], [0.168 * c, 0.155, 0.112 * (0.5 + c / 2)], 'Shirt'), S('Torso', [0.0005, 1.395, 0.030], [0.150 * (0.3 + 0.7 * c), 1.385, 0.044], 0.062 * (0.3 + 0.7 * c), 0.060 * a, 'Shirt'), g('Torso', [0, 1.30, -0.030], [0.135 * c, 0.13, 0.060], 'Shirt'), g('Abdomen', [0, 1.075, 0.050 + (b - 1) * 0.09], [0.152 * b, 0.150, 0.118 * b], 'Shirt'), g('Hips', [0, 0.960, 0.042], [0.145 * h, 0.070, 0.106 * h], 'Shirt'), g('Neck', [0, 1.462, 0.026], [0.072 * n, 0.026, 0.068 * n], 'Shirt', 0.02),
    ...(k.bust ? [g('Torso', [0.064 * c, 1.262, 0.100], [0.062, 0.058, 0.050 * (0.6 + k.bust * 0.6)], 'Shirt', 0.05)] : []),
    S('UpperArm.L', [0.178, 1.380, 0.046], [0.213, 1.155, 0.006], 0.060 * a, 0.052 * a, 'Shirt'), g('UpperArm.L', [0.213, 1.145, 0.004], [0.057 * a, 0.024, 0.057 * a], 'Cuff', 0.012),
    g('Hips', [0, 0.925, 0.042], [0.160 * h, 0.021, 0.118 * h], 'Belt', 0.010), g('Hips', [0, 0.845, 0.044], [0.155 * h, 0.090, 0.112 * h], 'Pants'), S('UpperLeg.L', [0.085, 0.810, 0.045], [0.120, 0.560, 0.072], 0.090 * h, (k.shorts ? 0.082 : 0.070) * h, 'Pants'),
    S('UpperLeg.L', [0.118, 0.560, 0.072], [0.121, 0.490, 0.078], k.shorts ? 0.055 : 0.070 * h, k.shorts ? 0.052 : 0.066, leg), S('LowerLeg.L', [0.122, 0.490, 0.078], [0.148, 0.200, -0.015], k.shorts ? 0.052 : 0.066, k.shorts ? 0.044 : 0.062, leg), ...(k.shorts ? [] : [g('LowerLeg.L', [0.149, 0.175, -0.020], [0.067, 0.026, 0.067], 'Pants', 0.015)])] });
  out.push({ cell: 0.0150, melt: 0.030, shapes: [S('LowerLeg.L', [0.150, 0.200, -0.020], [0.153, 0.110, -0.042], 0.052, 0.050, 'Boots'), S('Foot.L', [0.153, 0.095, -0.045], [0.154, 0.060, -0.052], 0.050, 0.050, 'Boots'), S('Foot.L', [0.154, 0.056, -0.050], [0.162, 0.044, 0.095], 0.048, 0.041, 'Boots'), g('Foot.L', [0.158, 0.016, 0.022], [0.052, 0.016, 0.132], 'Sole', 0.008)] });
  out.push({ cell: 0.0105, melt: 0.020, shapes: [S('LowerArm.L', [0.212, 1.165, 0.004], [0.220, 1.020, 0.012], 0.042 * a, 0.041 * a, 'Skin'), S('LowerArm.L', [0.220, 1.020, 0.012], [0.227, 0.850, 0.026], 0.041 * a, 0.027, 'Skin'), g('Palm.L', [0.227, 0.800, 0.030], [0.017, 0.045, 0.039], 'Skin'), S('Thumb1.L', [0.222, 0.820, 0.055], [0.212, 0.782, 0.084], 0.014, 0.012, 'Skin', 0.014), S('Thumb2.L', [0.212, 0.782, 0.084], [0.203, 0.745, 0.096], 0.012, 0.0095, 'Skin', 0.01), ...fingers] });
  const head = [S('Neck', [0, 1.440, 0.012], [0, 1.560, 0.022], 0.058 * n, 0.054 * n, 'Skin'), g('Head', [0, 1.678, 0.016], [0.076, 0.100, 0.096], 'Skin'), g('Head', [0, 1.606, 0.050], [0.056 * j, 0.058, 0.066], 'Skin'), g('Head', [0.036, 1.640, 0.078], [0.027, 0.023, 0.025], 'Skin'),
    S('Head', [0, 1.676, 0.108], [0, 1.643, 0.134], 0.0095, 0.0150 * k.nose, 'Skin', 0.014), g('Head', [0.013 * k.nose, 1.638, 0.122], [0.0095 * k.nose, 0.0085, 0.0100], 'Skin', 0.008), g('Head', [0.032, 1.696, 0.096], [0.030, 0.010, 0.016], 'Skin', 0.016), g('Head', [0.0805, 1.655, 0.006], [0.0095, 0.031, 0.019], 'Skin', 0.008),
    g('Head', [0.032, 1.6825, 0.104], [0.0175, 0.0050, 0.0105], 'Skin', 0.004), g('Head', [0.032, 1.6585, 0.101], [0.0165, 0.0045, 0.0100], 'Skin', 0.004), g('Head', [0, 1.5985, 0.1165], [0.020, 0.0050, 0.008], 'Lips', 0.004), S('Head', [0.017, 1.7015, 0.1105], [0.052, 1.7000, 0.092], 0.0050, 0.0036, k.beard ? 'Beard' : 'Hair', 0.004)];
  if (k.beard) head.push(g('Head', [0, 1.570, 0.062], [0.050, 0.042, 0.054], 'Beard', 0.014), g('Head', [0.048, 1.600, 0.050], [0.020, 0.046, 0.040], 'Beard', 0.014), S('Head', [0.006, 1.6165, 0.124], [0.040, 1.6020, 0.102], 0.0095, 0.0070, 'Beard', 0.008));
  if (k.beard === 2) head.push(g('Head', [0, 1.530, 0.088], [0.050, 0.062, 0.040], 'Beard', 0.02), g('Head', [0.020, 1.500, 0.095], [0.026, 0.042, 0.026], 'Beard', 0.02));
  const hair = { short: [g('Head', [0, 1.692, -0.018], [0.084, 0.092, 0.084], 'Hair', 0.010), g('Head', [0, 1.745, 0.030], [0.066, 0.036, 0.066], 'Hair', 0.012)], wisps: [g('Head', [0, 1.665, -0.022], [0.082, 0.064, 0.080], 'Hair', 0.010)],
    bun: [g('Head', [0, 1.686, -0.018], [0.084, 0.092, 0.086], 'Hair', 0.010), g('Head', [0, 1.660, -0.120], [0.042, 0.042, 0.036], 'Hair', 0.014)],
    curls: [g('Head', [0, 1.705, -0.024], [0.100, 0.098, 0.096], 'Hair', 0.02), ...[[0.075, 1.735, 0.030], [0.040, 1.785, 0.030], [0.095, 1.680, -0.010], [0.092, 1.620, -0.015], [0.060, 1.790, -0.040], [0.085, 1.735, -0.060], [0.080, 1.590, -0.040], [0.050, 1.640, -0.100], [0.045, 1.720, -0.115], [0.040, 1.570, -0.075]].map(p => g('Head', p, [0.036, 0.036, 0.036], 'Hair', 0.012)), g('Head', [0, 1.800, 0.010], [0.034, 0.034, 0.034], 'Hair', 0.012)] };
  if (!k.beard && k.hair !== 'curls') head.push(g('Head', [0.074, 1.690, 0.030], [0.012, 0.040, 0.034], 'Hair', 0.008));
  head.push(...hair[k.hair]); out.push({ cell: 0.0088, melt: 0.024, shapes: head });
  return out;
}
/* the hats, turned like a pot; Ray's brim turns up at the sides and dips at the front */
function partsOf(k) {
  const out = [{ bone: 'Head', at: [0.032, 1.6705, 0.0985], r: 0.0115, mat: 'White' }, { bone: 'Head', at: [0.0325, 1.6700, 0.1070], r: 0.0064, mat: 'Black' }], HAT = [0, 1.722, 0.012];
  const brim = (c, r, s) => 0.060 * ss(0.10, 0.22, r) * c * c - 0.030 * ss(0.10, 0.22, r) * Math.max(0, s) ** 2 - 0.014 * ss(0.10, 0.22, r), hat = (prof, warp, mat = 'Hat') => out.push({ bone: 'Head', at0: HAT, mat, prof, warp });
  if (k.hat === 'bush') {
    hat([[0.0005, 0.100], [0.026, 0.104], [0.050, 0.112], [0.074, 0.106], [0.088, 0.085], [0.094, 0.050], [0.096, 0.020], [0.100, 0.010], [0.160, 0.004], [0.216, 0.005], [0.215, 0.000]], (c, s, r, y) => [c * r * 0.94, y + (r > 0.11 ? brim(c, r, s) : y > 0.06 ? -0.020 * Math.exp(-((c * r / 0.018) ** 2)) : 0), s * r * 1.12]);
    hat([[0.215, 0.000], [0.160, -0.002], [0.100, 0.003], [0.085, 0.005]], (c, s, r, y) => [c * r * 0.94, y + brim(c, r, s), s * r * 1.12]); hat([[0.0965, 0.034], [0.0985, 0.030], [0.0995, 0.014], [0.098, 0.010]], (c, s, r, y) => [c * r * 0.94, y, s * r * 1.12], 'Band');
  }
  const flop = (c, r, s) => -0.045 * ss(0.10, 0.17, r) + 0.006 * Math.sin(Math.atan2(s, c) * 3) * ss(0.12, 0.17, r);
  if (k.hat === 'bucket') { hat([[0.0005, 0.098], [0.050, 0.098], [0.080, 0.088], [0.092, 0.060], [0.100, 0.010], [0.130, 0.004], [0.168, 0.000], [0.167, -0.004]], (c, s, r, y) => [c * r * 0.94, y + flop(c, r, s), s * r * 1.12]); hat([[0.167, -0.004], [0.130, -0.001], [0.092, 0.004]], (c, s, r, y) => [c * r * 0.94, y + flop(c, r, s), s * r * 1.12]); hat([[0.0975, 0.040], [0.0995, 0.036], [0.1035, 0.010], [0.102, 0.006]], (c, s, r, y) => [c * r * 0.94, y, s * r * 1.12], 'Band'); }
  if (k.hat === 'cap') { const peak = (c, s, r, y) => [c * Math.min(r, 0.101) * 0.96, y - (r > 0.1 ? 0.020 * c * c : 0), s > 0 || r <= 0.1 ? s * r * 1.12 : s * 0.1 * 1.12]; hat([[0.0005, 0.086], [0.040, 0.082], [0.070, 0.066], [0.090, 0.036], [0.0965, 0.004], [0.0970, -0.010], [0.150, -0.010], [0.182, -0.014], [0.181, -0.018]], peak); hat([[0.181, -0.018], [0.150, -0.014], [0.092, -0.012]], peak); hat([[0.0005, 0.094], [0.010, 0.090], [0.012, 0.084]], (c, s, r, y) => [c * r, y, s * r], 'Band'); }
  if (k.glasses) { const ring = [], n = 10; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; ring.push([0.034 + Math.cos(a) * 0.022, 1.670 + Math.sin(a) * 0.020, 0.1205 - Math.abs(Math.cos(a)) * 0.004]); } out.push({ bone: 'Head', pts: ring, r0: 0.0022, r1: 0.0022, mat: 'Black' }, { bone: 'Head', pts: [[0.056, 1.672, 0.116], [0.076, 1.672, 0.070], [0.086, 1.668, 0.010]], r0: 0.0020, r1: 0.0020, mat: 'Black' }); }
  return out;
}

const hex = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t)), mul = (a, k) => a.map(v => clamp(v * k));
const rnd = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const i = [x, y, z].map(Math.floor), f = [x, y, z].map((v, q) => { const t = v - i[q]; return t * t * (3 - 2 * t); }); let s = 0; for (let c = 0; c < 8; c++) { const o = [c & 1, c >> 1 & 1, c >> 2]; s += rnd(i[0] + o[0], i[1] + o[1], i[2] + o[2]) * o.reduce((n, v, q) => n * (v ? f[q] : 1 - f[q]), 1); } return s * 2 - 1; };
/** the colour of the corner at p, facing n, made of mat */
function paint(k, mat, p, n) {
  let o = hex({ Sole: 0x201812, White: 0xe6e0d6, Black: 0x14100e, ...k.c }[mat]); if (mat === 'White' || mat === 'Black') return o;
  const f = noise(p.x * 30, p.y * 30, p.z * 30), m = noise(p.x * 8, p.y * 8, p.z * 8), ax = Math.abs(p.x), front = n.z > 0.15;
  if (mat === 'Shirt') {
    if (k.overalls && (p.y < 1.17 || front && p.y < 1.30 && ax < 0.085 || p.y > 1.16 && Math.abs(ax - 0.075) < 0.022 && ax < 0.12)) o = hex(k.overalls);
    if (k.open && front && ax < 0.035 + (p.y - 1.1) * 0.10) o = hex(k.open);
  }
  if (k.apron && front && (mat === 'Shirt' && p.y < 1.36 && ax < 0.115 || mat === 'Belt' || mat === 'Pants' && p.y > 0.60 && n.z > 0.35)) o = hex(k.apron);
  if (mat === 'Skin') { o = mix(o, hex(0xb8694e), 0.45 * ss(0.03, 0.015, Math.abs(ax - 0.040)) * ss(0.03, 0.01, Math.abs(p.y - 1.640)) + 0.4 * ss(0.022, 0.008, ax) * ss(0.118, 0.135, p.z) + (p.y < 1.2 && p.y > 0.6 ? 0.18 : 0)); }
  if (mat === 'Hair' || mat === 'Beard') o = mul(o, 1 + 0.22 * noise(p.x * 90, p.y * 26, p.z * 90));
  if (mat === 'Pants') o = mix(o, hex(0x8a7454), ss(0.45, 0.2, p.y) * 0.25 * (0.6 + m)); if (mat === 'Boots') o = mix(o, hex(0x7a6248), ss(0.06, 0.02, p.y) * 0.4);
  return mul(o, 1 + 0.06 * f + 0.06 * m);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(MAN), root = doc.getRoot(), buf = root.listBuffers()[0], scene = root.listScenes()[0], bones = [];
for (const s of root.listSkins()) { for (const j of s.listJoints()) bones.push(j); for (const n of root.listNodes()) if (n.getMesh()) { n.getMesh().dispose(); n.setSkin(null); } s.dispose(); }
const order = bones.map(b => b.getName()), acc = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf), skin = doc.createSkin('People'); bones.forEach(b => skin.addJoint(b));
skin.setInverseBindMatrices(acc('MAT4', new Float32Array(bones.flatMap(b => new THREE.Matrix4().fromArray(b.getWorldMatrix()).invert().multiply(new THREE.Matrix4().makeScale(1 / SIZE, 1 / SIZE, 1 / SIZE)).elements))));
const mat = doc.createMaterial('Person'), FAR = 6000;   // faces
await MeshoptSimplifier.ready;
for (const name in PEOPLE) {
  const k = PEOPLE[name], P = [], N = [], C = [], J = [], W = [], T = [];
  for (const G of [...bodyOf(k).map(s => skinOver(both(s.shapes), s.cell, s.melt)), ...both(partsOf(k)).map(tube)]) {
    const at = P.length / 3; G.P.forEach((p, i) => { P.push(p.x, p.y, p.z); N.push(...G.N[i].toArray()); C.push(...paint(k, G.M[i], p, G.N[i]));
      const l = Object.entries(G.W[i]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, e) => a + e[1], 0); while (l.length < 4) l.push([order[0], 0]); for (const e of l) { J.push(order.indexOf(e[0])); W.push(e[1] / s); } });
    for (const t of G.T) T.push(...t.map(i => i + at));
  }
  if (J.includes(-1)) throw new Error('a bone that is not there: ' + name);
  const prim = doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', acc('VEC3', new Float32Array(P))).setAttribute('NORMAL', acc('VEC3', new Float32Array(N))).setAttribute('COLOR_0', acc('VEC3', new Float32Array(C))).setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(J))).setAttribute('WEIGHTS_0', acc('VEC4', new Float32Array(W))).setIndices(acc('SCALAR', P.length / 3 > 65535 ? new Uint32Array(T) : new Uint16Array(T)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setSkin(skin));
  // the same person for further away: a fifth of the faces, on the same corners
  const Q = new Float32Array(N.length * 2); for (let i = 0; i < N.length / 3; i++) for (let a = 0; a < 3; a++) { Q[i * 6 + a] = N[i * 3 + a]; Q[i * 6 + 3 + a] = C[i * 3 + a]; }
  const [far] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(T), new Float32Array(P), 3, Q, 6, [0.25, 0.25, 0.25, 1, 1, 1], null, Math.min(T.length, FAR * 3), 0.03), low = prim.clone().setIndices(acc('SCALAR', new Uint32Array(far)));
  scene.addChild(doc.createNode(name + 'Far').setMesh(doc.createMesh(name + 'Far').addPrimitive(low)).setSkin(skin)); console.log(name.padEnd(5), P.length / 3, 'corners', T.length / 3, 'faces;', far.length / 3, 'from far away');
}
console.log('movements', addMoves(doc).join(' '));
await MeshoptEncoder.ready; io.registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(OUT, doc); console.log((statSync(OUT).size / 1024).toFixed(0) + ' KB');
