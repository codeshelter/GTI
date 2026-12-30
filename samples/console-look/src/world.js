// One street corner built from scanned materials and objects.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
let seed = 11; const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646, rr = (a, b) => a + rnd() * (b - a), pick = a => a[rnd() * a.length | 0];
export function buildWorld({ scene, tex, glb, sky }) {
  const M = {}, big = [], lamps = [], glowers = [];
  const pbr = (name, o = {}) => { const t = k => tex[name + '_' + k]; return new THREE.MeshStandardMaterial({ map: t('diff'), normalMap: t('nor'), aoMap: t('arm'), roughnessMap: t('arm'), metalnessMap: t('arm'), roughness: 1, metalness: 1, ...o }); };
  Object.assign(M, { yellow: pbr('yellow_plaster'), teal: pbr('blue_plaster_weathered'), worn: pbr('worn_plaster_wall'), white: pbr('white_plaster_rough_01', { color: 0xf4efe6 }), pink: pbr('painted_plaster_wall', { color: 0xe9b9a4 }), beige: pbr('beige_wall_001', { color: 0xfff2dc }), mossy: pbr('worn_mossy_plasterwall'), conc: pbr('concrete_wall_004', { color: 0xcfcac0 }),
    tin: pbr('corrugated_iron_02', { side: THREE.DoubleSide }), rust: pbr('painted_metal_shutter', { color: 0x9fb0a8 }), roof: pbr('clay_roof_tiles_02'), pave: pbr('concrete_pavers_02', { color: 0xd8d2c8 }), tile: pbr('square_tiles', { color: 0xd8d0c4 }), kerb: pbr('concrete_wall_004', { color: 0xb8b4aa }), road: pbr('asphalt_02', { color: 0xb9b9bb }),
    frame: new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.6 }), frameW: new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.5 }), dark: new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.9 }), iron: new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: 0.55, metalness: 0.7 }), cable: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.7 }),
    paint: new THREE.MeshStandardMaterial({ color: 0xcfcdc6, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true, map: tex.wear }) });
  const glass = [0, 1, 2].map(i => new THREE.MeshStandardMaterial({ color: 0x10161a, roughness: 0.06, metalness: 0, envMapIntensity: 1.1, map: tex.curtain, emissiveMap: tex.curtain, emissive: [0xffc27a, 0xffe2b0, 0x9fc4ff][i], emissiveIntensity: 0 })); glass.forEach((m, i) => { m.color.setHex(0x8a8f92); m.userData.night = [2.2, 1.4, 0.7][i]; glowers.push(m); });
  const SIZE = { yellow: 2.4, teal: 2.4, worn: 2.6, white: 2.4, pink: 2.4, beige: 2, mossy: 3, conc: 2.6, tin: 1.8, rust: 2, roof: 2, pave: 2.2, tile: 1.6, kerb: 1.4, road: 3.4 };
  const parts = new Map(), put = (mat, g) => { if (!parts.has(mat)) parts.set(mat, []); parts.get(mat).push(g); };
  const box = (mat, x0, x1, y0, y1, z0, z1, rot) => {      // texture runs in metres on every side
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), s = SIZE[mat] || 1, p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < 24; i++) { const X = p.getX(i) + cx, Y = p.getY(i) + cy, Z = p.getZ(i) + cz; Math.abs(n.getY(i)) > 0.5 ? uv.setXY(i, X / s, Z / s) : Math.abs(n.getX(i)) > 0.5 ? uv.setXY(i, Z / s, Y / s) : uv.setXY(i, X / s, Y / s); }
    if (rot) g.applyMatrix4(rot); g.translate(cx, cy, cz); put(typeof mat === 'string' ? M[mat] : mat, g);
  };
  const quad = (mat, w, h, x, y, z, ry = 0, rx = 0) => { const g = new THREE.PlaneGeometry(w, h); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); put(mat, g); return g; };
  const wall = (mat, x0, x1, y0, y1, z0, z1, holes) => { const xs = [...new Set([x0, x1, ...holes.flatMap(h => [h[0], h[1]])])].sort((a, b) => a - b), ys = [...new Set([y0, y1, ...holes.flatMap(h => [h[2], h[3]])])].sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) { let from = null; for (let i = 0; i < xs.length; i++) { const open = i === xs.length - 1 || holes.some(h => xs[i] >= h[0] - 1e-6 && xs[i + 1] <= h[1] + 1e-6 && ys[j] >= h[2] - 1e-6 && ys[j + 1] <= h[3] + 1e-6); if (!open && from === null) from = xs[i]; if (open && from !== null) { box(mat, from, xs[i], ys[j], ys[j + 1], z0, z1); from = null; } } } };
  // objects: every copy of a model shares its geometry and material
  const props = new Map(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const add = (name, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { if (!props.has(name)) props.set(name, []); props.get(name).push(new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)).clone()); };

  /* ground */
  const G = 0.16, F = -2.8, X0 = -56, X1 = 26;
  box('kerb', X0, X1, 0, G, -0.18, 0); box('pave', X0, X1, 0, G, F, -0.18); box('kerb', X0, X1, 0, G, 7, 7.18); box('pave', X0, X1, 0, G, 7.18, 10);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 7.02, 40, 6), M.road); { road.geometry.rotateX(-Math.PI / 2); road.geometry.translate((X0 + X1) / 2, 0, 3.5); const p = road.geometry.attributes.position, uv = road.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.4, p.getZ(i) / 3.4); road.receiveShadow = true; scene.add(road); big.push(road); }
  for (let x = X0; x < X1; x += 5) quad(M.paint, 2.4, 0.13, x, 0.004, 3.5, 0, -Math.PI / 2);
  add('manhole', 3.2, -0.012, 1.7, 0.4); add('manhole', -11, -0.012, 5.2);

  /* shophouses */
  const signAt = (t, x, y, z, w, h) => { const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.45 }); m.userData.night = 1.5; glowers.push(m); box('iron', x - w / 2 - 0.05, x + w / 2 + 0.05, y - h / 2 - 0.05, y + h / 2 + 0.05, z - 0.16, z - 0.01); quad(m, w, h, x, y, z); };
  const windowAt = (x0, x1, y0, y1, style) => { const z = F - 0.16, fr = style ? 'frameW' : 'frame', t = 0.055, w = x1 - x0; quad(rnd() < 0.42 ? pick(glass) : glass0, w, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, z);
    for (const [a, b, c, d] of [[x0, x1, y0, y0 + t], [x0, x1, y1 - t, y1], [x0, x0 + t, y0, y1], [x1 - t, x1, y0, y1], [(x0 + x1 - t) / 2, (x0 + x1 + t) / 2, y0, y1], [x0, x1, y1 - 0.48, y1 - 0.44]]) box(fr, a, b, c, d, z - 0.02, z + 0.05);
    box('conc', x0 - 0.09, x1 + 0.09, y0 - 0.08, y0, F - 0.2, F + 0.1); if (style === 2) { box('conc', x0 - 0.15, x1 + 0.15, y1 + 0.08, y1 + 0.15, F, F + 0.42); } if (!style) for (let x = x0 + 0.12; x < x1; x += 0.12) box('iron', x - 0.006, x + 0.006, y0, y1, z + 0.06, z + 0.072); };
  const glass0 = new THREE.MeshStandardMaterial({ color: 0x55595c, roughness: 0.05, map: tex.curtain, envMapIntensity: 1.1 });
  const shop = (x0, w, o) => { const x1 = x0 + w, g = 3.15, fl = 3.0, top = g + fl * o.floors, back = F - 8, holes = [], cx = (x0 + x1) / 2; const gx0 = x0 + 0.32, gx1 = x1 - 0.32, gh = 2.62;
    holes.push([gx0, gx1, G, gh]); const wins = []; for (let f = 0; f < o.floors; f++) { const y = g + f * fl, n = o.wins || 2, ww = 1.15; for (let k = 0; k < n; k++) { const c = x0 + w * (k + 0.5) / n; wins.push([c - ww / 2, c + ww / 2, y + 0.95, y + 2.3]); } } holes.push(...wins);
    wall(o.mat, x0, x1, G, top, F - 0.24, F, holes); for (const q of wins) windowAt(...q, o.style);
    box(o.mat, x0, x0 + 0.2, G, top, back, F - 0.24); box(o.mat, x1 - 0.2, x1, G, top, back, F - 0.24); box('conc', x0 + 0.2, x1 - 0.2, g - 0.12, g, back, F - 0.24); box('conc', x0, x1, top - 0.1, top, back, F);
    box('conc', x0 - 0.02, x1 + 0.02, g - 0.24, g - 0.04, F, F + 0.12); 
    if (o.roof === 'tile') { const L = 4.6, a = 0.42; box('roof', x0 - 0.12, x1 + 0.12, top + 0.75, top + 0.87, F - 2 - L / 2, F - 2 + L / 2, new THREE.Matrix4().makeRotationX(a)); box(o.mat, x0, x1, top, top + 0.12, F - 6, F + 0.1); } else { box(o.mat, x0, x1, top, top + 0.75, F - 0.18, F); box('conc', x0 - 0.05, x1 + 0.05, top + 0.75, top + 0.84, F - 0.26, F + 0.08); box(o.mat, x0, x0 + 0.18, top, top + 0.75, back, F); box(o.mat, x1 - 0.18, x1, top, top + 0.75, back, F); }
    if (o.ground === 'shutter') { box('dark', gx0, gx1, G, gh, F - 0.5, F - 0.42); const n = Math.floor((gx1 - gx0) / 1.02), s = (gx1 - gx0) / n; for (let k = 0; k < n; k++) add(o.graf && k === 1 ? 'shutterG' : 'shutter', gx0 + s * (k + 0.5), G, F - 0.34, 0, 1.03); }
    if (o.ground === 'open') { box('tile', gx0 - 0.1, gx1 + 0.1, G - 0.02, G + 0.01, F - 5, F); box('beige', x0 + 0.2, x1 - 0.2, G, g, F - 5.1, F - 5); box('tile', x0 + 0.2, x0 + 0.215, G, G + 1.3, F - 5, F - 0.24); box('tile', x1 - 0.215, x1 - 0.2, G, G + 1.3, F - 5, F - 0.24); }
    if (o.sign) signAt(o.sign, cx, g + 0.34, F + 0.2, Math.min(w - 0.9, 3.6), 0.78);
    if (o.awn) { const d = 1.55; box(o.awn, x0 + 0.1, x1 - 0.1, 2.6, 2.625, F + 0.05, F + 0.05 + d, new THREE.Matrix4().makeRotationX(0.2)); for (const x of [x0 + 0.25, x1 - 0.25]) box('iron', x - 0.02, x + 0.02, 2.3, 2.34, F, F + d); }
    if (o.ac) add(rnd() < 0.5 ? 'ac' : 'ac2', x1 - 0.75, g + 1.5 + (o.floors > 1 ? fl : 0) - 0.55, F + 0.2, 0, 0.92);
    box('frameW', x1 - 0.1, x1 - 0.03, G, top, F, F + 0.07); };
  const S = tex.signs, mats = ['yellow', 'teal', 'white', 'pink', 'worn', 'beige'];
  shop(6.6, 5, { floors: 1, mat: 'teal', ground: 'shutter', sign: S[1], awn: 'tin', ac: 1, style: 1, roof: 'tile' });
  shop(1.4, 5.2, { floors: 2, mat: 'yellow', ground: 'open', awn: null, ac: 1, style: 2, sign: S[0] });
  shop(-3.4, 4.8, { floors: 1, mat: 'worn', ground: 'shutter', graf: 1, sign: S[2], awn: 'tin', style: 0, roof: 'tile' });
  shop(-8.4, 5, { floors: 2, mat: 'white', ground: 'shutter', sign: S[3], ac: 1, style: 1 });
  shop(11.6, 5, { floors: 2, mat: 'pink', ground: 'shutter', sign: S[4], ac: 1, style: 2 }); shop(16.6, 5, { floors: 1, mat: 'yellow', ground: 'shutter', style: 0, roof: 'tile' });
  { let x = -8.4, k = 0; while (x > X0 + 5) { const w = rr(4.4, 5.6); x -= w; shop(x, w, { floors: pick([1, 2, 2, 3]), mat: mats[(k * 5 + 1) % 6], ground: 'shutter', sign: rnd() < 0.7 ? S[5 + k % 3] : null, awn: rnd() < 0.5 ? 'tin' : null, ac: rnd() < 0.6, style: k % 3, roof: rnd() < 0.45 ? 'tile' : '' }); k++; } }

  /* the warung in front of the yellow shop */
  const wx = 4, tarp = new THREE.PlaneGeometry(4.7, 2.5, 30, 16); { const p = tarp.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.35, v = p.getY(i) / 1.25; p.setZ(i, -0.16 * (1 - u * u) * (1 - v * v) - 0.035 * Math.sin(u * 9) * (1 - v * v) + 0.012 * Math.sin(v * 21 + u * 4)); } tarp.rotateX(-Math.PI / 2 + 0.16); tarp.translate(wx, 2.42, F + 1.42); tarp.computeVertexNormals(); }
  M.tarp = new THREE.MeshStandardMaterial({ color: 0x1f5fa8, roughness: 0.62, side: THREE.DoubleSide, normalMap: tex.weave, normalScale: new THREE.Vector2(0.5, 0.5) }); put(M.tarp, tarp);
  for (const [x, z, h] of [[wx - 2.3, F + 2.6, 2.2], [wx + 2.3, F + 2.6, 2.2]]) box('iron', x - 0.02, x + 0.02, G, h, z - 0.02, z + 0.02); box('iron', wx - 2.32, wx + 2.32, 2.19, 2.22, F + 2.59, F + 2.62);
  add('cart', 5.35, G, F + 1.55, 0.12); add('table', 2.85, G, F + 1.5, 0.03, 1.25); add('table2', 3.4, G, F - 2.4, 0.2, 1.35); add('table2', 4.9, G, F - 2.7, -0.1, 1.35);
  for (const [x, z, a] of [[2.3, F + 2.12, 3.0], [3.1, F + 2.2, 3.4], [2.2, F + 0.72, -0.2], [3.35, F + 0.7, 0.3], [3.0, F - 1.8, 2.8], [3.9, F - 3.0, -0.6], [5.2, F - 2.0, 3.3]]) add('chair', x, G, z, a);
  { const y = G + 0.69; add('kettle', 2.35, y, F + 1.45, 0.7); add('thermos', 2.62, y, F + 1.62, 1.2); add('basket', 3.0, y, F + 1.45, 0.2); add('banana', 3.32, y + 0.02, F + 1.5, 0.5, 1.2); add('banana', 3.02, y + 0.12, F + 1.45, 2.1, 0.95); }
  for (const [x, z] of [[6.32, F + 0.6], [6.34, F + 0.98]]) add('lpg', x, G, z, rr(0, 6), 0.86); add('jerry', 6.3, G, F + 1.35, 0.6);
  for (let k = 0; k < 6; k++) add('gallon', 1.75 + (k % 3) * 0.24, G + (k > 2 ? 0.62 : 0), F + 0.38 + (k % 2) * 0.03, k, 1.9); box('frame', 1.55, 2.45, G + 0.56, G + 0.6, F + 0.12, F + 0.62); box('iron', 1.57, 1.6, G, G + 0.58, F + 0.14, F + 0.17); box('iron', 2.4, 2.43, G, G + 0.58, F + 0.56, F + 0.59);
  for (const [x, y, z, a, n] of [[1.75, G, F - 3.9, 0.1, 'crate'], [1.76, G + 0.26, F - 3.9, 0.15, 'crate'], [2.15, G, F - 3.95, -0.1, 'crate3'], [2.14, G + 0.27, F - 3.95, 0.04, 'crate3'], [5.9, G, F - 4.2, 1.5, 'crate3'], [5.92, G + 0.27, F - 4.2, 1.6, 'crate'], [5.9, G, F - 3.7, 0.2, 'box'], [5.86, G + 0.34, F - 3.72, 0.5, 'box'], [2.7, G, F - 4.4, 0.4, 'box']]) add(n, x, y, z, a, n === 'box' ? 1.3 : 1.2);
  for (let k = 0; k < 3; k++) box('frame', 2.4, 5.6, G + 1.1 + k * 0.42, G + 1.13 + k * 0.42, F - 4.98, F - 4.7); for (let k = 0; k < 26; k++) add(pick(['thermos', 'gallon', 'jerry', 'kettle', 'pot']), 2.5 + (k % 9) * 0.37, G + 1.13 + (k / 9 | 0) * 0.42, F - 4.84, rnd() * 6, 0.92);
  add('broom', 6.1, G, F - 0.6, 0, 1, -0.12); add('hang', wx, 2.98, F - 1.6, 0, 1); add('cat', 1.7, G, F + 2.35, 2.2, 1.1);

  /* along the pavement */
  add('plantA', 7.0, G, F + 0.42, 1.0, 1.15); add('plantB', 11.3, G, F + 0.45, 0.3, 1.2); add('planter', -1.0, G, F + 0.35); add('calathea', -1.25, G + 0.38, F + 0.34, 0, 0.8); add('fern', -0.8, G + 0.36, F + 0.35, 1, 0.55); add('plantB', -3.1, G, F + 0.5, 2, 1.05); add('plantA', -7.9, G, F + 0.45, 4);
  for (let k = 0; k < 5; k++) add(k % 2 ? 'plantC' : 'pot', 7.6 + k * 0.33, G, F + 0.3 + (k % 2) * 0.08, k, 1.5); add('plantC', 7.6, G + 0.3, F + 0.3, 0, 1.5);
  add('ubox', -4.3, G, F + 0.4); add('trash', -2.1, G, -0.55, 0.4); add('trash', -2.55, G, -0.62, 2.2, 0.92); add('trash', -2.3, G, -0.98, 4.1, 0.85); add('box', -1.75, G, -0.75, 0.9, 1.2); add('bin', -1.2, G, -0.6, 0.3); add('tyre', 10.55, G + 0.3, F + 0.22, 0, 1, -0.2); add('tyre', 10.95, G + 0.085, F + 0.75, 0, 1, Math.PI / 2); add('tyre', 10.97, G + 0.25, F + 0.76, 1, 1, Math.PI / 2);
  add('bench', -5.6, G, F + 0.4); add('wcrate', 9.6, G, F + 0.5, 1.5, 0.9); add('pbox', 1.1, G + 1.6, F + 0.05); add('pbox', -3.55, G + 1.7, F + 0.05);
  add('car', -8.6, 0, 1.15, Math.PI / 2 + 0.02); add('car', -26, 0, 5.8, -Math.PI / 2);
  for (let k = 0; k < 46; k++) { const s = rnd() < 0.6, x = rr(-30, 14); add('weed', x, s ? G : 0.0, s ? F + 0.05 + rnd() * 0.08 : pick([0.05, 6.95]), rnd() * 6, rr(0.7, 1.5)); }
  /* far side: old garden wall, trees and shrubs over it */
  wall('mossy', X0, X1, 0, 2.1, 10, 10.22, []); box('conc', X0, X1, 2.1, 2.2, 9.94, 10.28);
  add('tree', -13, 0, 13.6, 0.8, 0.62); add('tree', -33, 0, 14.5, 3.9, 0.7); add('tree', 14, 0, 14, 2.3, 0.6);
  add('tropic', 1.2, 0.3, 12.0, 0.6, 3.1); add('tropicC', -4.6, 0.2, 11.7, 2.6, 3.6); add('tropic', -21, 0.2, 12, 3.8, 3.3); add('tropicC', 7, 0.2, 11.9, 1.2, 3.4);
  for (let x = -34; x < 14; x += 2.3) add(rnd() < 0.6 ? 'tropicC' : 'tropic', x + rr(-0.6, 0.6), 0.2, rr(11.2, 12.6), rnd() * 6, rr(2.3, 3.5));
  add('tree', -52, 0, -1.5, 1.2, 0.62); add('tree', -58, 0, 6, 5, 0.75);
  add('tropic', -5.2, G, -0.62, 1.1, 1.9); box('kerb', -5.6, -4.8, G - 0.1, G + 0.12, -1.0, -0.24);

  /* poles and cables */
  const px = [-46, -27, -9.7, 8.6, 25], cab = (a, b, sag, r) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0)); })); put(M.cable, new THREE.TubeGeometry(c, 16, r, 5)); }, P = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const x of px) add('poles', x, 0.05, -0.55, Math.PI / 2, 1.12);
  for (let k = 0; k < px.length - 1; k++) { for (const [y, z] of [[6.35, -0.05], [6.35, -0.55], [6.35, -1.05], [5.4, -0.2], [5.4, -0.9]]) cab(P(px[k], y, z), P(px[k + 1], y, z), rr(0.35, 0.75), 0.013); for (let j = 0; j < 5; j++) cab(P(px[k], 4.5 - j * 0.06, -0.45 + rr(-0.08, 0.08)), P(px[k + 1], 4.5 - j * 0.07, -0.45 + rr(-0.08, 0.08)), rr(0.5, 1.15), rr(0.009, 0.022)); }
  for (const [x, y, k] of [[7.4, 3.4, 3], [2.2, 5.6, 3], [9.8, 5.2, 3], [-7.5, 5.4, 2], [-12, 4.6, 2], [12.6, 6.0, 3]]) cab(P(px[k], 4.6, -0.45), P(x, y, F + 0.03), rr(0.15, 0.4), 0.009);
  for (const x of [-9.7, 8.6]) { add('lamp', x, 4.7, -0.4, 0, 1); lamps.push({ x, y: 5.0, z: 0.42, c: [1, 0.72, 0.42], i: 120, spot: true }); }
  lamps.push({ x: wx, y: 2.2, z: F - 1.6, c: [1, 0.78, 0.5], i: 15, day: true, shadow: true }, { x: 5.2, y: 2.05, z: F + 1.35, c: [1, 0.74, 0.44], i: 9 }, { x: -8.9 + 3, y: 2.55, z: F + 0.75, c: [0.75, 0.88, 1], i: 6 });
  for (const l of lamps.slice(3)) { const b = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(...l.c), emissiveIntensity: 0 }); b.userData.night = 14; glowers.push(b); const g = new THREE.SphereGeometry(0.045, 12, 8); g.translate(l.x, l.y, l.z); put(b, g); box('iron', l.x - 0.004, l.x + 0.004, l.y + 0.03, l.y + 0.4, l.z - 0.004, l.z + 0.004); }

  /* to the scene */
  for (const [mat, gs] of parts) { const m = new THREE.Mesh(mergeGeometries(gs.map(g => g.index ? g : g)), mat); m.castShadow = mat !== M.paint; m.receiveShadow = true; scene.add(m); if (mat !== M.cable && mat !== M.paint) big.push(m); }
  const HEAVY = new Set(['tree', 'tropic', 'tropicC', 'car', 'cart', 'shutter', 'shutterG', 'table', 'ubox', 'plantA', 'plantB', 'bench']);
  for (const [name, list] of props) { const src = glb[name]; src.updateMatrixWorld(true); src.traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, list.length); list.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, o.matrixWorld))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.name = name; scene.add(im); if (HEAVY.has(name)) big.push(im); }); }
  return { M, road, props, big, lamps, glowers, bounds: { min: new THREE.Vector3(-30, 0.02, -8.2), max: new THREE.Vector3(16, 9.5, 11.2) } };
}
