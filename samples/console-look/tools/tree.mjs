import { NodeIO, PropertyType } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { textureCompress, quantize, prune, unpartition, weld, simplify, dedup } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import { statSync } from 'node:fs';
await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read('raw/m/jacaranda_tree/jacaranda_tree.gltf');
let seed = 5; const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
for (const p of d.getRoot().listMeshes()[0].listPrimitives()) {
  const kind = p.getMaterial().getName().split('_').pop(), idx = p.getIndices().getArray(), pos = p.getAttribute('POSITION').getArray(), nv = pos.length / 3, par = new Int32Array(nv).map((_, i) => i);
  const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let i = 0; i < idx.length; i += 3) { const a = find(idx[i]); par[find(idx[i + 1])] = a; par[find(idx[i + 2])] = a; }
  const C = new Map(); for (let i = 0; i < idx.length; i += 3) { const r = find(idx[i]); let c = C.get(r); if (!c) C.set(r, c = []); c.push(i); }
  const cs = [...C.values()]; console.log(kind, 'parts', cs.length, 'avg tris', (idx.length / 3 / cs.length).toFixed(1));
  const target = { trunk: 1e9, branches: 260000, leaves: 88000 }[kind]; let keep;
  if (kind === 'leaves') { const share = target / (idx.length / 3); keep = cs.filter(() => rnd() < share); } else { cs.sort((a, b) => b.length - a.length); let n = 0; keep = cs.filter(c => (n += c.length) <= target || c === cs[0]); }
  const map = new Int32Array(nv).fill(-1), out = [], src = [], off = []; const grow = kind === 'leaves' ? 3.2 : 1;
  for (const c of keep) { let x = 0, y = 0, z = 0; for (const i of c) for (let k = 0; k < 3; k++) { const v = idx[i + k] * 3; x += pos[v]; y += pos[v + 1]; z += pos[v + 2]; } const m = c.length * 3; x /= m; y /= m; z /= m; for (const i of c) for (let k = 0; k < 3; k++) { const v = idx[i + k]; if (map[v] < 0) { map[v] = src.length; src.push(v); off.push(x, y, z); } out.push(map[v]); } }
  for (const s of p.listSemantics()) { const A = p.getAttribute(s), a = A.getArray(), k = A.getElementSize(), b = new a.constructor(src.length * k); src.forEach((v, i) => { for (let q = 0; q < k; q++) b[i * k + q] = s === 'POSITION' ? off[i * 3 + q] + (a[v * k + q] - off[i * 3 + q]) * grow : a[v * k + q]; }); p.setAttribute(s, d.createAccessor().setType(A.getType()).setNormalized(A.getNormalized()).setArray(b).setBuffer(A.getBuffer())); }
  p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(out)).setBuffer(d.getRoot().listBuffers()[0]));
  if (kind !== 'leaves') { const one = d.createMesh('tmp').addPrimitive(p.clone()); one.dispose(); }
}
await d.transform(prune()); const m = d.getRoot().listMeshes()[0];
await d.transform(weld()); const { simplifyPrimitive } = await import('@gltf-transform/functions');
for (const p of m.listPrimitives()) { const kind = p.getMaterial().getName().split('_').pop(); if (kind !== 'leaves') simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: (kind === 'trunk' ? 9000 : 32000) / (p.getIndices().getCount() / 3), error: 0.05 }); console.log(kind, p.getIndices().getCount() / 3); }
await d.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }), quantize({ quantizePosition: 16, quantizeTexcoord: 14 }), prune(), unpartition()); await io.write('out/a/tree.glb', d); console.log((statSync('out/a/tree.glb').size / 1e6).toFixed(1), 'MB');
