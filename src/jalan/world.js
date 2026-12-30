// Jalan Veteran I rebuilt from scanned materials and objects, on the real footprints of its buildings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { road, river, HALF, KERB, BACK, S0, S1 } from './line.js';
// buildings on the street: [index in the map data, which corner the front starts from, which it ends at, floors above the shop, floor height]
const FRONTS = [[418, 2, 3, 1, 3.0], [416, 1, 2, 1, 3.4], [397, 3, 0, 4, 2.8], [402, 3, 0, 1, 3.0], [407, 3, 0, 1, 3.3], [303, 3, 0, 1, 3.1]];
const SHELLS = [301, 302, 304, 305, 306, 307, 308, 388, 389, 390, 391, 392, 393, 394, 395, 396, 398, 399, 400, 403, 404, 405, 406, 415, 417, 423, 422];      // their neighbours, seen over the roofs
const MOSQUE = 414;
export const REPLACED = new Set([...FRONTS.map(f => f[0]), ...SHELLS, MOSQUE]);
const LODS = [13, 34], CHUNK = 34;      // metres at which props lose detail

export function buildStreet({ tex, glb, JK }) {
  let seed = 11; const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646, rr = (a, b) => a + rnd() * (b - a), pick = a => a[rnd() * a.length | 0];
  const group = new THREE.Group(), M = {}, lamps = [], glowers = [], solids = [], big = [], G = KERB, F = 0;
  const pbr = (name, o = {}) => { const t = k => tex[name + '_' + k]; return new THREE.MeshStandardMaterial({ map: t('diff'), normalMap: t('nor'), aoMap: t('arm'), roughnessMap: t('arm'), metalnessMap: t('arm'), roughness: 1, metalness: 1, ...o }); };
  const flat = (color, roughness, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
  Object.assign(M, { yellow: pbr('yellow_plaster'), teal: pbr('blue_plaster_weathered'), worn: pbr('worn_plaster_wall'), white: pbr('white_plaster_rough_01', { color: 0xf4efe6 }), pink: pbr('painted_plaster_wall', { color: 0xe9b9a4 }), beige: pbr('beige_wall_001', { color: 0xfff2dc }), mossy: pbr('worn_mossy_plasterwall'), conc: pbr('concrete_wall_004', { color: 0xcfcac0 }),
    tin: pbr('corrugated_iron_02', { side: THREE.DoubleSide }), roof: pbr('clay_roof_tiles_02'), pave: pbr('concrete_pavers_02', { color: 0xd8d2c8 }), tile: pbr('square_tiles', { color: 0xd8d0c4 }), kerb: pbr('concrete_wall_004', { color: 0xb8b4aa }), grass: pbr('leafy_grass', { color: 0xa9c684, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }),
    road: pbr('asphalt_02', { color: 0xb9b9bb, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), water: flat(0x232a1c, 0.06, 0, { normalMap: tex.ripple, normalScale: new THREE.Vector2(0.16, 0.16), polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }),
    frame: flat(0x4a3222, 0.6), frameW: flat(0xd9d6cc, 0.5), dark: flat(0x1c1a18, 0.9), iron: flat(0x2b2d2f, 0.55, 0.7), cable: flat(0x0b0b0c, 0.7), kerbB: flat(0x26272a, 0.75), kerbW: flat(0xc9c6bc, 0.75),
    paint: flat(0xcfcdc6, 0.7, 0, { polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10, transparent: true, map: tex.wear }), tarp: flat(0x1f5fa8, 0.62, 0, { side: THREE.DoubleSide, normalMap: tex.weave, normalScale: new THREE.Vector2(0.5, 0.5) }),
    sign: flat(0xffffff, 0.45, 0, { map: tex.signs, emissiveMap: tex.signs, emissive: 0xffffff, emissiveIntensity: 0 }), glass0: flat(0x55595c, 0.05, 0, { map: tex.curtain }), bulb: flat(0xffffff, 0.5, 0, { emissive: 0xffd9a0, emissiveIntensity: 0 }) });
  const glass = [0xffc27a, 0xffe2b0, 0x9fc4ff].map((e, i) => { const m = flat(0x8a8f92, 0.06, 0, { map: tex.curtain, emissiveMap: tex.curtain, emissive: e, emissiveIntensity: 0 }); m.userData.night = [2.2, 1.4, 0.7][i]; glowers.push(m); return m; });
  M.sign.userData.night = 1.1; M.bulb.userData.night = 14; glowers.push(M.sign, M.bulb);
  const SIZE = { yellow: 2.4, teal: 2.4, worn: 2.6, white: 2.4, pink: 2.4, beige: 2, mossy: 3, conc: 2.6, tin: 1.8, roof: 2, pave: 2.2, tile: 1.6, kerb: 1.4, road: 3.4, grass: 2.6, water: 5 };

  /* everything is placed in a local frame: x runs north along the street or the front, z points to the canal */
  const FR = new THREE.Matrix4(); let ch = 0, cur = 0;
  const frame = (x, z, tx, tz, s) => { FR.set(tx, 0, -tz, x, 0, 1, 0, 0, tz, 0, tx, z, 0, 0, 0, 1); cur = s; ch = Math.floor(s / 62); };
  const st = s => { const p = road.at(s); frame(p.x, p.z, p.tx, p.tz, s); };
  const parts = new Map(), put = (mat, g, local = true) => { if (local) g.applyMatrix4(FR); const k = local ? ch : g.userData.ch ?? 0; if (!parts.has(mat)) parts.set(mat, new Map()); const m = parts.get(mat); if (!m.has(k)) m.set(k, []); m.get(k).push(g); };
  const mtl = m => typeof m === 'string' ? M[m] : m;
  const box = (mat, x0, x1, y0, y1, z0, z1, rot) => {      // texture runs in metres on every side
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), s = SIZE[mat] || 1, p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, o = cur * 1.37 % 1;
    for (let i = 0; i < 24; i++) { const X = p.getX(i) + cx, Y = p.getY(i) + cy, Z = p.getZ(i) + cz; Math.abs(n.getY(i)) > 0.5 ? uv.setXY(i, X / s + o, Z / s) : Math.abs(n.getX(i)) > 0.5 ? uv.setXY(i, Z / s, Y / s) : uv.setXY(i, X / s + o, Y / s); }
    if (rot) g.applyMatrix4(rot); g.translate(cx, cy, cz); put(mtl(mat), g); };
  const quad = (mat, w, h, x, y, z, ry = 0, rx = 0) => { const g = new THREE.PlaneGeometry(w, h); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); put(mtl(mat), g); return g; };
  const wall = (mat, x0, x1, y0, y1, z0, z1, holes) => { const xs = [...new Set([x0, x1, ...holes.flatMap(h => [h[0], h[1]])])].sort((a, b) => a - b), ys = [...new Set([y0, y1, ...holes.flatMap(h => [h[2], h[3]])])].sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) { let from = null; for (let i = 0; i < xs.length; i++) { const open = i === xs.length - 1 || holes.some(h => xs[i] >= h[0] - 1e-6 && xs[i + 1] <= h[1] + 1e-6 && ys[j] >= h[2] - 1e-6 && ys[j + 1] <= h[3] + 1e-6); if (!open && from === null) from = xs[i]; if (open && from !== null) { box(mat, from, xs[i], ys[j], ys[j + 1], z0, z1); from = null; } } } };
  // a surface that follows the street or the canal: the two edges are given as [line, metres to the side, height]
  const num = v => typeof v === 'function' ? v : () => v;
  const strip = (mat, line, a, b, ya, yb, from, to, step = 2, up = null) => { const A = num(a), B = num(b), YA = num(ya), YB = num(yb), sz = SIZE[mat] || 1;
    for (let c = Math.floor(from / 62); c * 62 < to; c++) { const u0 = Math.max(from, c * 62), u1 = Math.min(to, c * 62 + 62), n = Math.ceil((u1 - u0) / step); if (n < 1) continue; const P = [], U = [], I = [], N = [];
      for (let i = 0; i <= n; i++) { const s = u0 + (u1 - u0) * i / n, p = line.at(s), e = [[A(s), YA(s)], [B(s), YB(s)]]; let v = 0; e.forEach(([d, y], k) => { P.push(p.x - p.tz * d, y, p.z + p.tx * d); if (k) v = Math.hypot(d - e[0][0], y - e[0][1]); U.push(s / sz, (up === 'd' ? d : v) / sz); });
        const dy = e[1][1] - e[0][1], dd = e[1][0] - e[0][0], l = Math.hypot(dy, dd) || 1, nd = -dy / l, ny = dd / l; for (let k = 0; k < 2; k++) N.push(-p.tz * nd, ny, p.tx * nd); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
      // the winding must agree with the normal
      const v = k => new THREE.Vector3(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]), f = v(1).sub(v(0)).cross(v(2).sub(v(0))); if (f.x * N[0] + f.y * N[1] + f.z * N[2] < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.userData.ch = c; put(mtl(mat), g, false); } };
  // objects: every copy of a model shares its geometry and material
  const props = new Map(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const add = (name, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { if (!glb[name]) throw Error('no model ' + name); const m = new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)).premultiply(FR), k = name + '|' + Math.floor(-m.elements[14] / CHUNK); if (!props.has(k)) props.set(k, { name, list: [] }); props.get(k).list.push(m); };
  const world = (x, z) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(FR); return [v.x, v.z]; };
  const solid = (x, z, r, h, tree) => { const [a, b] = world(x, z); solids.push({ minX: a - r, maxX: a + r, minZ: b - r, maxZ: b + r, h, prop: true, tree }); };
  const lamp = (x, y, z, c, i, o = {}) => { const [a, b] = world(x, z); lamps.push({ x: a, y, z: b, c, i, ...o }); };

  /* ground */
  strip('road', road, -HALF, HALF, 0.03, 0.03, 0, S1 + 3, 2, 'd');
  strip('pave', road, BACK, -HALF - 0.18, G, G, S0, S1, 2, 'd'); strip('pave', road, HALF + 0.18, 6.2, G, G, S0, S1, 2, 'd');
  for (const sd of [-1, 1]) for (let s = S0, k = 0; s < S1; s += 1.5, k++) { const m = k % 2 ? 'kerbB' : 'kerbW', e = Math.min(S1, s + 1.5); if (sd < 0) { strip(m, road, -HALF - 0.18, -HALF, G + 0.004, G + 0.004, s, e); strip(m, road, -HALF, -HALF + 0.001, G + 0.004, 0, s, e); } else { strip(m, road, HALF, HALF + 0.18, G + 0.004, G + 0.004, s, e); strip(m, road, HALF - 0.001, HALF, 0, G + 0.004, s, e); } }
  for (const s of [S0, S1]) { st(s); box('kerb', -0.09, 0.09, 0, G + 0.004, BACK, -HALF); box('kerb', -0.09, 0.09, 0, G + 0.004, HALF, 7); }
  for (let s = 6; s < S1 - 4; s += 5) { st(s); quad('paint', 2.4, 0.13, 0, 0.034, 0, 0, -Math.PI / 2); }
  for (const s of [4, S1 - 6]) for (let d = -3.9; d < 4.2; d += 1.05) { st(s); quad('paint', 2.6, 0.5, 0, 0.034, d, 0, -Math.PI / 2); }      // crossings at both ends
  for (const [s, d] of [[37, 1.7], [88, -1.8], [131, 1.8], [172, -1.6], [209, 1.7]]) { st(s); add('manhole', 0, 0.018, d, s); }

  /* the canal, its walls and the far bank */
  const canalOf = s => { const p = road.at(s); return -river.side(p.x, p.z); }, RL = river.len, bankS = z => { for (let s = 0; s < RL; s += 0.5) if (river.at(s).z < z) return s; return RL; }, r0 = bankS(road.at(S0).z - 1) , r1 = bankS(road.at(S1).z);
  strip('water', river, -3.5, 3.5, 0.035, 0.035, 3, RL - 2, 3, 'd');
  const parapet = (d, h, w, mat, from, to) => { strip(mat, river, d - w / 2, d - w / 2 + 0.001, h, 0, from, to); strip(mat, river, d + w / 2 - 0.001, d + w / 2, 0, h, from, to); strip('conc', river, d - w / 2 - 0.05, d + w / 2 + 0.05, h, h, from, to); strip('conc', river, d - w / 2 - 0.05, d - w / 2 - 0.049, h, h - 0.1, from, to); strip('conc', river, d + w / 2 + 0.049, d + w / 2 + 0.05, h - 0.1, h, from, to);
    for (let s = from; s < to; s += 0.8) { const p = river.at(s), x = p.x - p.tz * d, z = p.z + p.tx * d, r = w / 2 + 0.12; solids.push({ minX: x - r, maxX: x + r, minZ: z - 0.45, maxZ: z + 0.45, h, prop: true, rail: true }); } };
  parapet(-3.7, 0.78, 0.3, 'mossy', 3, RL - 2); parapet(3.7, 0.78, 0.3, 'mossy', 3, RL - 2); parapet(11, 2.1, 0.22, 'mossy', r0 + 8, r1 - 4);
  strip('grass', road, 6.2, s => canalOf(s) - 3.45, G + 0.002, G + 0.002, S0, S1, 2, 'd'); strip('grass', river, 3.55, 11, 0.07, 0.07, 3, RL - 2, 2, 'd'); strip('grass', river, 11, 15, 0.05, 0.02, r0 + 8, r1 - 4, 2, 'd'); strip('kerb', road, 6.1, 6.24, G + 0.03, G + 0.03, S0, S1);

  /* shops */
  let signN = 0; const mats = ['yellow', 'teal', 'white', 'pink', 'worn', 'beige'];
  const signAt = (n, x, y, z, w, h) => { box('iron', x - w / 2 - 0.05, x + w / 2 + 0.05, y - h / 2 - 0.05, y + h / 2 + 0.05, z - 0.16, z - 0.01); const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, i = n % tex.signCount; for (let k = 0; k < 4; k++) uv.setXY(k, (i % 2 + uv.getX(k)) / 2, 1 - ((i >> 1) + 1 - uv.getY(k)) / 10); g.translate(x, y, z); put(M.sign, g); };
  const windowAt = (x0, x1, y0, y1, style, z, sill = true) => { const fr = style ? 'frameW' : 'frame', t = 0.055, w = x1 - x0; quad(rnd() < 0.42 ? pick(glass) : 'glass0', w, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, z);
    for (const [a, b, c, d] of [[x0, x1, y0, y0 + t], [x0, x1, y1 - t, y1], [x0, x0 + t, y0, y1], [x1 - t, x1, y0, y1], [(x0 + x1 - t) / 2, (x0 + x1 + t) / 2, y0, y1]]) box(fr, a, b, c, d, z - 0.02, z + 0.05);
    if (!sill) return; box('conc', x0 - 0.09, x1 + 0.09, y0 - 0.08, y0, z - 0.04, z + 0.26); if (style === 2) box('conc', x0 - 0.15, x1 + 0.15, y1 + 0.08, y1 + 0.15, z + 0.16, z + 0.58); if (!style) for (let x = x0 + 0.12; x < x1; x += 0.13) box('iron', x - 0.006, x + 0.006, y0, y1, z + 0.06, z + 0.072); };
  const shop = (x0, w, o) => { const x1 = x0 + w, g = 3.15, fl = o.fh, top = g + fl * o.floors, back = -5.2, holes = [], cx = (x0 + x1) / 2, gx0 = x0 + 0.32, gx1 = x1 - 0.32, gh = 2.62, par = o.par;
    holes.push([gx0, gx1, G, gh]); const wins = []; for (let f = 0; f < o.floors; f++) { const y = g + f * fl, n = 2, ww = 1.15; for (let k = 0; k < n; k++) { const c = x0 + w * (k + 0.5) / n; wins.push([c - ww / 2, c + ww / 2, y + 0.95, y + Math.min(2.3, fl - 0.45)]); } } holes.push(...wins);
    wall(o.mat, x0, x1, G, top + par, -0.24, F, holes); for (const q of wins) windowAt(...q, o.style, -0.16);
    box('conc', x0 - 0.02, x1 + 0.02, g - 0.24, g - 0.04, F, 0.12); box('conc', x0 - 0.02, x1 + 0.02, top + par, top + par + 0.09, -0.32, 0.08); if (o.floors > 2) for (let f = 1; f < o.floors; f++) box('conc', x0, x1, g + f * fl - 0.06, g + f * fl + 0.06, F, 0.07);
    if (o.tile) box('roof', x0 - 0.05, x1 + 0.05, top - 0.24, top - 0.14, 0, 1.0, new THREE.Matrix4().makeRotationX(0.38));
    if (o.ground === 'shutter') { box('dark', gx0, gx1, G, gh, -0.5, -0.42); const n = Math.floor((gx1 - gx0) / 1.02), s = (gx1 - gx0) / n; for (let k = 0; k < n; k++) add(o.graf && k === 1 ? 'shutterG' : 'shutter', gx0 + s * (k + 0.5), G, -0.34, 0, 1.03); }
    if (o.ground === 'open') { box('tile', gx0 - 0.1, gx1 + 0.1, G - 0.02, G + 0.012, back, F); box('beige', x0 + 0.2, x1 - 0.2, G, g, back - 0.1, back); box('conc', x0 + 0.2, x1 - 0.2, g - 0.12, g, back, -0.24); for (const [a, b, c] of [[x0, x0 + 0.2, 1], [x1 - 0.2, x1, -1]]) { box('beige', a, b, G, g, back, -0.24); box('tile', c > 0 ? b : a - 0.015, c > 0 ? b + 0.015 : a, G, G + 1.3, back, -0.24); } }
    if (o.sign !== null) signAt(o.sign, cx, g + 0.36, 0.2, Math.min(w - 0.7, 4.1), 0.6);
    if (o.awn) { const d = 1.5; box('tin', x0 + 0.1, x1 - 0.1, 2.72, 2.76, 0.02, 0.02 + d, new THREE.Matrix4().makeRotationX(0.24)); box('frame', x0 + 0.1, x1 - 0.1, 2.46, 2.56, d - 0.04, d); for (const x of [x0 + 0.25, x1 - 0.25]) box('iron', x - 0.02, x + 0.02, 2.44, 2.48, F, d); }
    if (o.ac) for (let f = 0; f < Math.min(o.floors, 2); f++) if (!f || rnd() < 0.6) add(rnd() < 0.5 ? 'ac' : 'ac2', x1 - 0.72, g + 0.42 + f * fl, 0.2, 0, 0.88);
    box('frameW', x1 - 0.1, x1 - 0.03, G, top, F, 0.07); };
  // what stands against the front of a closed shop
  const clutter = [x => add('plantA', x, G, 0.45, rnd() * 6, 1.1), x => add('plantB', x, G, 0.45, rnd() * 6, 1.15), x => { add('planter', x, G, 0.36); add('calathea', x - 0.25, G + 0.38, 0.35, rnd() * 6, 0.8); add('fern', x + 0.25, G + 0.36, 0.35, rnd() * 6, 0.55); }, x => { for (let k = 0; k < 4; k++) add(k % 2 ? 'plantC' : 'pot', x - 0.5 + k * 0.33, G, 0.3 + (k % 2) * 0.08, k, 1.5); },
    x => add('bench', x, G, 0.4), x => { add('tyre', x, G + 0.085, 0.45, 0, 1, Math.PI / 2); add('tyre', x + 0.03, G + 0.25, 0.46, 1, 1, Math.PI / 2); add('tyre', x - 0.42, G + 0.3, 0.22, 0, 1, -0.2); }, x => { add('trash', x, G, 0.4, rnd() * 6); add('trash', x + 0.44, G, 0.36, rnd() * 6, 0.9); add('box', x - 0.45, G, 0.4, rnd(), 1.2); }, x => { add('crate', x, G, 0.35, 0.1, 1.2); add('crate', x, G + 0.26, 0.35, 0.15, 1.2); add('crate3', x + 0.42, G, 0.35, -0.1, 1.2); add('jerry', x + 0.42, G + 0.27, 0.35, 1); },
    x => add('wcrate', x, G, 0.5, 1.5, 0.9), x => { add('bin', x, G, 0.4, rnd() * 6); add('trash', x + 0.5, G, 0.38, rnd() * 6, 0.85); }, x => add('ubox', x, G, 0.4)];
  const stall = (c, z0) => { const tarp = new THREE.PlaneGeometry(4.7, 2.5, 24, 12), p = tarp.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.35, v = p.getY(i) / 1.25; p.setZ(i, -0.16 * (1 - u * u) * (1 - v * v) - 0.035 * Math.sin(u * 9) * (1 - v * v) + 0.012 * Math.sin(v * 21 + u * 4)); } tarp.rotateX(-Math.PI / 2 + 0.16); tarp.translate(c, 2.42, z0 + 1.42); tarp.computeVertexNormals(); put(M.tarp, tarp);
    for (const x of [c - 2.3, c + 2.3]) { box('iron', x - 0.02, x + 0.02, G, 2.2, z0 + 2.58, z0 + 2.62); } box('iron', c - 2.32, c + 2.32, 2.19, 2.22, z0 + 2.59, z0 + 2.62);
    add('cart', c + 1.35, G, z0 + 1.55, 0.12); solid(c + 1.35, z0 + 1.55, 0.75, 1.9); add('table', c - 1.15, G, z0 + 1.5, 0.03, 1.25); solid(c - 1.15, z0 + 1.5, 0.6, 0.8);
    for (const [x, z, a] of [[-1.7, 2.12, 3.0], [-0.9, 2.2, 3.4], [-1.8, 0.72, -0.2], [-0.65, 0.7, 0.3]]) add('chair', c + x, G, z0 + z, a); const y = G + 0.69; add('kettle', c - 1.65, y, z0 + 1.45, 0.7); add('thermos', c - 1.38, y, z0 + 1.62, 1.2); add('basket', c - 1.0, y, z0 + 1.45, 0.2); add('banana', c - 0.68, y + 0.02, z0 + 1.5, 0.5, 1.2); add('banana', c - 0.98, y + 0.12, z0 + 1.45, 2.1, 0.95);
    for (const [x, z] of [[2.32, 0.6], [2.34, 0.98]]) add('lpg', c + x, G, z0 + z, rnd() * 6, 0.86); for (let k = 0; k < 6; k++) add('gallon', c - 2.25 + (k % 3) * 0.24, G + (k > 2 ? 0.62 : 0), z0 + 0.38 + (k % 2) * 0.03, k, 1.9); box('frame', c - 2.45, c - 1.55, G + 0.56, G + 0.6, z0 + 0.12, z0 + 0.62); bulb(c + 1.2, 2.05, z0 + 1.35, [1, 0.74, 0.44], 14); add('cat', c - 2.2, G, z0 + 2.2, 2.2, 1.1); };
  const bulb = (x, y, z, c, i, o) => { lamp(x, y, z, c, i, o); const g = new THREE.SphereGeometry(0.045, 10, 6); g.translate(x, y, z); put(M.bulb, g); box('iron', x - 0.004, x + 0.004, y + 0.03, y + 0.45, z - 0.004, z + 0.004); };
  const inside = (x0, w) => { const c = x0 + w / 2; add('table2', c - 0.7, G, -2.4, 0.2, 1.35); add('table2', c + 0.9, G, -2.7, -0.1, 1.35); for (const [x, z, a] of [[-1.1, -1.8, 2.8], [-0.2, -3.0, -0.6], [1.2, -2.0, 3.3]]) add('chair', c + x, G, z, a); for (let k = 0; k < 3; k++) box('frame', c - 1.6, c + 1.6, G + 1.1 + k * 0.42, G + 1.13 + k * 0.42, -5.18, -4.9); for (let k = 0; k < 24; k++) add(pick(['thermos', 'gallon', 'jerry', 'kettle', 'pot']), c - 1.5 + (k % 8) * 0.4, G + 1.13 + (k / 8 | 0) * 0.42, -5.04, rnd() * 6, 0.92); add('crate', c - 1.7, G, -3.9, 0.1, 1.2); add('crate3', c - 1.7, G + 0.26, -3.9, 0.15, 1.2); add('hang', c, 2.98, -1.8); bulb(c, 2.35, -1.8, [1, 0.8, 0.54], 20, { day: true }); };
  const corners = i => { const a = JK.bld[i][3], p = []; for (let k = 0; k < a.length; k += 2) p.push([a[k] / 10, a[k + 1] / 10]); return p; };
  const shell = (i, h, skip) => { let p = corners(i); const area = p.reduce((s, a, k) => { const b = p[(k + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), n = p.length, mat = mats[(i * 7 + 2) % 6], big_ = Math.abs(area) / 2 > 380, z0 = Math.max(...p.map(q => q[1])), sAt = Math.max(0, Math.min(S1, road.along(Math.min(...p.map(q => q[1])) / 2 + z0 / 2)));
    for (let k = 0; k < n; k++) { let a = p[k], b = p[(k + 1) % n]; if (skip && ((k === skip[0] && (k + 1) % n === skip[1]))) continue; if (area > 0) [a, b] = [b, a]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) continue; frame(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, sAt);
      box(mat, 0, l, 0, h, -0.2, 0); box('conc', -0.06, l + 0.06, h, h + 0.12, -0.26, 0.07); if (l < 3) continue; const nf = Math.max(1, Math.round(h / 3.3)), fh = h / nf, nb = Math.max(1, Math.floor(l / 3.4)); if (!skip || nf > 1) for (let f = skip ? 1 : 0; f < nf; f++) for (let q = 0; q < nb; q++) { if (rnd() < 0.2) continue; const c = l * (q + 0.5) / nb; windowAt(c - 0.6, c + 0.6, f * fh + 1, f * fh + Math.min(fh - 0.35, 2.3), 1, 0.02, false); } }
    frame(0, 0, 1, 0, sAt); const sh = new THREE.Shape(p.map(q => new THREE.Vector2(q[0], -q[1]))), g = new THREE.ShapeGeometry(sh), uv = g.attributes.uv; g.rotateX(-Math.PI / 2); for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 2.6, uv.getY(k) / 2.6); g.translate(0, h + 0.02, 0); put(M[big_ ? 'conc' : 'roof'], g); return p; };
  const OPEN = new Set([5, 14, 27, 34]); let shopN = 0;
  for (const [id, a, b, floors, fh] of FRONTS) { const top = 3.15 + fh * floors, p = shell(id, top, [a, b]), A = p[a], B = p[b], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / 5)), sA = road.along(A[1]) || 3; let x = 0; const ws = Array.from({ length: n }, () => rr(0.88, 1.12)), sum = ws.reduce((q, w) => q + w, 0);
    for (let k = 0; k < n; k++) { const w = l * ws[k] / sum, s = sA + x + w / 2; frame(A[0], A[1], (B[0] - A[0]) / l, (B[1] - A[1]) / l, s); const mid = world(x + w / 2, 0), room = -road.side(mid[0], mid[1]) - HALF, open = OPEN.has(shopN);
      shop(x, w, { floors, fh, mat: mats[(shopN * 5 + (shopN / 6 | 0)) % 6], ground: open ? 'open' : 'shutter', graf: shopN % 9 === 4, sign: open || rnd() < 0.8 ? signN++ : null, awn: !open && rnd() < 0.45, ac: rnd() < 0.7, style: shopN % 3, par: rr(0.5, 1.05), tile: rnd() < 0.3 });
      if (open) { inside(x, w); if (room > 3.2) stall(x + w / 2, 0.2); } else { const list = room > 2.4 ? 2 : 1; for (let q = 0; q < list; q++) if (rnd() < 0.8) { const cx = x + w * (q ? 0.8 : 0.2); pick(clutter)(cx); solid(cx, 0.4, 0.35, 0.7); } if (shopN % 7 === 2) add('pbox', x + 0.16, G + 1.6, 0.05); if (room > 4.6 && shopN % 4 === 1) { add('car', x + w / 2, G, 2.0, Math.PI / 2 + 0.02); for (const q of [-1.4, 0, 1.4]) solid(x + w / 2 + q, 2.0, 0.85, 1.5); } }
      for (let q = 0; q < 2; q++) add('weed', x + rnd() * w, G, 0.05 + rnd() * 0.08, rnd() * 6, rr(0.7, 1.4)); x += w; shopN++; } }
  for (const i of SHELLS) shell(i, JK.bld[i][0], null);

  /* the great mosque across the canal: white marble, deep galleries behind a screen of upright fins */
  { let p = corners(MOSQUE); const h = JK.bld[MOSQUE][0], area = p.reduce((q, a, k) => { const b = p[(k + 1) % p.length]; return q + a[0] * b[1] - b[0] * a[1]; }, 0); if (area > 0) p.reverse(); M.marble = pbr('white_plaster_rough_01', { color: 0xfbfaf6 }); SIZE.marble = 4; const fh = h / 6;
    p.forEach((a, k) => { const b = p[(k + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) return; frame(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 150); box('dark', 0, l, 0, h - 0.6, -1.7, -1.5); for (let f = 0; f <= 6; f++) box('marble', -0.1, l + 0.1, f * fh - (f ? 0.55 : 0), f * fh + (f ? 0.35 : 0.8), -1.5, 0.12); const n = Math.max(1, Math.round(l / 1.7)); for (let q = 0; q <= n; q++) box('marble', l * q / n - 0.11, l * q / n + 0.11, 0.8, h, -0.75, 0); });
    frame(0, 0, 1, 0, 150); const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(q[0], -q[1])))), uv = g.attributes.uv; g.rotateX(-Math.PI / 2); for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 2.6, uv.getY(k) / 2.6); g.translate(0, h + 0.36, 0); put(M.conc, g); }

  /* trees, shrubs and grass by the water */
  const treeAt = (s, d, y, sc) => { st(s); add('tree', 0, y, d, s * 1.7 % 6.28, sc); solid(0, d, 0.32, Math.round(9 * sc), true); };
  for (let s = 12, k = 0; s < S1 - 4; s += 25, k++) treeAt(s + rr(-2, 2), Math.min(canalOf(s) - 5.2, 8.2), G - 0.02, rr(0.54, 0.7));
  const far = (s, d, f) => { const p = river.at(s); frame(p.x, p.z, p.tx, p.tz, road.along(p.z)); f(d); };
  for (let s = r0 + 6; s < r1; s += 21) far(s + rr(-4, 4), rr(6.5, 9), d => { add('tree', 0, 0.02, d, rnd() * 6, rr(0.6, 0.82)); solid(0, d, 0.36, 7, true); });
  for (let s = r0 + 2; s < r1 - 2; s += 3.1) far(s + rr(-1, 1), rnd() < 0.75 ? rr(12.2, 14) : rr(5, 9.5), d => add(rnd() < 0.55 ? 'tropicC' : 'tropic', 0, 0.02, d, rnd() * 6, rr(1.7, 3.1)));
  for (let s = 20; s < S1 - 8; s += 13) { const c = canalOf(s); if (c < 13.4 && rnd() < 0.4) continue; st(s); add('tropic', 0, G, Math.min(c - 4.7, 9), rnd() * 6, rr(1.1, 1.8)); }
  const tuft = (() => { const P = [], C = [], N = [], I = []; for (let b = 0; b < 9; b++) { const a = rnd() * 6.28, q = rnd() * 0.12, h = rr(0.1, 0.24), w = 0.007, lean = rr(0.02, 0.12), x = Math.cos(a) * q, z = Math.sin(a) * q, dx = Math.cos(a), dz = Math.sin(a), i = P.length / 3; P.push(x - dz * w, 0, z + dx * w, x + dz * w, 0, z - dx * w, x + dx * lean * 0.4 - dz * w * 0.7, h * 0.6, z + dz * lean * 0.4 + dx * w * 0.7, x + dx * lean * 0.4 + dz * w * 0.7, h * 0.6, z + dz * lean * 0.4 - dx * w * 0.7, x + dx * lean, h, z + dz * lean); const t = rr(0.8, 1.2); for (const c of [0.35, 0.35, 0.8, 0.8, 1.15]) C.push(0.13 * c * t, 0.26 * c * t, 0.05 * c * t); for (let k = 0; k < 5; k++) N.push(dx * 0.25, 0.95, dz * 0.25); I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return [{ geometry: g, material: flat(0xffffff, 0.75, 0, { vertexColors: true, side: THREE.DoubleSide }), matrix: new THREE.Matrix4(), lods: [[0, I.length], [0, I.length / 3 / 3 * 1 * 9 | 0], [0, 0]], leaf: true, noShadow: true }]; })(); glb.tuft = tuft;
  for (let k = 0; k < 7600; k++) { const s = rr(S0 + 1, S1 - 1), c = canalOf(s); st(s); add('tuft', 0, G, rr(6.3, c - 3.95), rnd() * 6, rr(0.7, 1.5)); if (k % 2) far(rr(4, RL - 3), rr(4, 9), d => add('tuft', 0, 0.04, d, rnd() * 6, rr(0.8, 1.8))); }
  for (let k = 0; k < 60; k++) { st(rr(4, S1 - 4)); const e = rnd() < 0.5; add('weed', 0, e ? 0.02 : G, e ? pick([-HALF + 0.05, HALF - 0.05]) : 6.2, rnd() * 6, rr(0.6, 1.3)); }
  for (const s of [62, 118, 192, 232]) { st(s); add('bench', 0, G, 6.0, Math.PI); solid(0, 6.0, 0.5, 0.6); add('bin', 1.4, G, 6.0, 0.3); }

  /* poles, cables and lamps */
  const px = [9, 38, 67, 96, 125, 153, 181, 209, 237], D = -HALF - 0.42, at = (s, y, z) => { const p = road.at(s), d = D + z + 0.55; return new THREE.Vector3(p.x - p.tz * d, y, p.z + p.tx * d); };
  const cab = (a, b, sag, r) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0)); })), g = new THREE.TubeGeometry(c, 12, r, 4); g.userData.ch = ch; put(M.cable, g, false); };
  for (const s of px) { st(s); add('poles', 0, 0.05, D, Math.PI / 2, 1.12); solid(0, D, 0.2, 7); }
  for (let k = 0; k < px.length - 1; k++) { st(px[k]); for (const [y, z] of [[6.35, -0.05], [6.35, -0.55], [6.35, -1.05], [5.4, -0.2], [5.4, -0.9]]) cab(at(px[k], y, z), at(px[k + 1], y, z), rr(0.35, 0.75), 0.013); for (let j = 0; j < 5; j++) cab(at(px[k], 4.5 - j * 0.06, -0.45 + rr(-0.08, 0.08)), at(px[k + 1], 4.5 - j * 0.07, -0.45 + rr(-0.08, 0.08)), rr(0.5, 1.15), rr(0.009, 0.022));
    for (let j = 0; j < 3; j++) { const s = px[k] + rr(-9, 9), q = road.at(Math.max(3, s)); cab(at(px[k], 4.6, -0.45), new THREE.Vector3(q.x + q.tz * 7.4, rr(3.4, 5.2), q.z - q.tx * 7.4), rr(0.15, 0.4), 0.009); } }
  for (const s of px) { st(s); add('lamp', 0, 4.7, D + 0.15, 0, 1); lamp(0, 5.0, D + 0.97, [1, 0.72, 0.42], 190, { spot: true }); const g = new THREE.SphereGeometry(0.11, 10, 6); g.scale(1, 0.6, 1.5); g.translate(0, 5.12, D + 0.97); put(M.bulb, g); }

  /* to the scene */
  for (const [mat, chunks] of parts) for (const gs of chunks.values()) { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = ![M.paint, M.road, M.water, M.grass, M.pave].includes(mat); m.receiveShadow = true; m.name = Object.keys(M).find(k => M[k] === mat) || 'glass'; group.add(m); if (mat !== M.cable && mat !== M.paint) big.push(m); }
  const HEAVY = new Set(['tree', 'tropic', 'tropicC', 'car', 'cart', 'shutter', 'shutterG', 'table', 'ubox', 'plantA', 'plantB', 'bench']);
  for (const { name, list } of props.values()) for (const part of glb[name]) { const im = new THREE.InstancedMesh(part.geometry, part.material, list.length); list.forEach((m, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, part.matrix))); im.computeBoundingSphere(); im.name = name; if (name === 'shutter') list.forEach((m, i) => im.setColorAt(i, new THREE.Color(pick([0xc3cfc8, 0xb4c0cc, 0xd8caac, 0xa4b8ac, 0xcdbdb6, 0xdedede, 0xb8a58e, 0x9fc0c4])))); im.castShadow = !part.noShadow; im.receiveShadow = true; im.userData.leaf = part.leaf; group.add(im); if (HEAVY.has(name)) big.push(im);
    if (part.lods) { const L = part.lods, c = im.boundingSphere, v = new THREE.Vector3(), set = ([a, n]) => { im.geometry.setDrawRange(a, n); }; im.onBeforeRender = (r, sc, cam) => { const d = v.copy(c.center).applyMatrix4(im.matrixWorld).distanceTo(cam.getWorldPosition(new THREE.Vector3())) - c.radius * 0.6, k = (d > LODS[1] ? 2 : d > LODS[0] ? 1 : 0) + (cam.userData.rough || 0); set(L[Math.min(k, L.length - 1)]); }; im.onBeforeShadow = () => set(L[Math.min(2, L.length - 1)]); } }
  return { group, M, props, big, lamps, glowers, solids, lodsOf: o => Object.values(glb).flat().find(q => q.geometry === o.geometry).lods };
}
