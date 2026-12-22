// Packs what arm.py wrote into assets/arms/arm.glb (the skin and the sleeve on one skeleton) and copies its two pictures.
//   node tools/arms/pack.mjs <folder arm.py wrote to>        (make.sh runs both)
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { readFileSync, copyFileSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
const from = resolve(process.argv[2]), OUT = resolve(import.meta.dirname, '..', '..', 'assets', 'arms'), D = JSON.parse(readFileSync(join(from, 'arm.json'), 'utf8')); mkdirSync(OUT, { recursive: true });
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('Scene'), acc = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf), nodes = {}, skin = doc.createSkin('Arm');
for (const b of D.bones) { const p = b.parent && D.bones.find(q => q.name === b.parent), n = doc.createNode(b.name).setTranslation(b.at.map((x, i) => x - (p ? p.at[i] : 0))); if (p) nodes[b.parent].addChild(n); nodes[b.name] = n; skin.addJoint(n); }
// what the game needs to know about the fingers: where each ends and how thick it is at each joint
nodes.Upper.setExtras({ tips: D.tips, radii: D.radii });
skin.setInverseBindMatrices(acc('MAT4', new Float32Array(D.bones.flatMap(b => new THREE.Matrix4().makeTranslation(...b.at.map(x => -x)).elements)))).setSkeleton(nodes.Upper); scene.addChild(nodes.Upper);
const mat = doc.createMaterial('Skin');
for (const name of ['skin', 'sleeve']) { const q = D[name], prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array(q.index)));
  for (const [k, type, a] of [['POSITION', 'VEC3', new Float32Array(q.position)], ['NORMAL', 'VEC3', new Float32Array(q.normal)], ['TEXCOORD_0', 'VEC2', new Float32Array(q.uv)], ['JOINTS_0', 'VEC4', new Uint8Array(q.joints)], ['WEIGHTS_0', 'VEC4', new Float32Array(q.weights)]]) prim.setAttribute(k, acc(type, a));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setSkin(skin)); console.log(name, q.position.length / 3, 'corners', q.index.length / 3, 'faces'); }
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); io.registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14, quantizeWeight: 8 })); await io.write(join(OUT, 'arm.glb'), doc);
for (const f of ['arm.webp', 'armN.webp']) copyFileSync(join(from, f), join(OUT, f)); for (const f of ['arm.glb', 'arm.webp', 'armN.webp']) console.log(f, (statSync(join(OUT, f)).size / 1024).toFixed(0) + ' KB');
