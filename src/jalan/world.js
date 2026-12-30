// Jalan Veteran I rebuilt from scanned materials and objects, on the real footprints of its buildings.
import * as THREE from 'three';
import { createKit } from './kit.js';
import { road, river, HALF, KERB, BACK, S0, S1 } from './line.js';
// buildings on the street: [index in the map data, which corner the front starts from, which it ends at, floors above the shop, floor height]
const FRONTS = [[418, 2, 3, 1, 3.0], [416, 1, 2, 1, 3.4], [397, 3, 0, 4, 2.8], [402, 3, 0, 1, 3.0], [407, 3, 0, 1, 3.3], [303, 3, 0, 1, 3.1]];
const SHELLS = [301, 302, 304, 305, 306, 307, 308, 388, 389, 390, 391, 392, 393, 394, 395, 396, 398, 399, 400, 403, 404, 405, 406, 415, 417, 423, 422];      // their neighbours, seen over the roofs
const MOSQUE = 414;
export const REPLACED = new Set([...FRONTS.map(f => f[0]), ...SHELLS, MOSQUE]);

export function buildStreet({ tex, glb, JK }) {
  const { M, G, SIZE, rnd, rr, pick, pbr, frame, put, box, quad, strip, add, world, solid, lamp, mats, windowAt, shop, clutter, stall, inside, makeTuft, cab, solids, finish } = createKit({ tex, glb, G: KERB }); let signN = 0;
  const st = s => { const p = road.at(s); frame(p.x, p.z, p.tx, p.tz, s); };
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
  makeTuft();
  for (let k = 0; k < 7600; k++) { const s = rr(S0 + 1, S1 - 1), c = canalOf(s); st(s); add('tuft', 0, G, rr(6.3, c - 3.95), rnd() * 6, rr(0.7, 1.5)); if (k % 2) far(rr(4, RL - 3), rr(4, 9), d => add('tuft', 0, 0.04, d, rnd() * 6, rr(0.8, 1.8))); }
  for (let k = 0; k < 60; k++) { st(rr(4, S1 - 4)); const e = rnd() < 0.5; add('weed', 0, e ? 0.02 : G, e ? pick([-HALF + 0.05, HALF - 0.05]) : 6.2, rnd() * 6, rr(0.6, 1.3)); }
  for (const s of [62, 118, 192, 232]) { st(s); add('bench', 0, G, 6.0, Math.PI); solid(0, 6.0, 0.5, 0.6); add('bin', 1.4, G, 6.0, 0.3); }

  /* poles, cables and lamps */
  const px = [9, 38, 67, 96, 125, 153, 181, 209, 237], D = -HALF - 0.42, at = (s, y, z) => { const p = road.at(s), d = D + z + 0.55; return new THREE.Vector3(p.x - p.tz * d, y, p.z + p.tx * d); };
  for (const s of px) { st(s); add('poles', 0, 0.05, D, Math.PI / 2, 1.12); solid(0, D, 0.2, 7); }
  for (let k = 0; k < px.length - 1; k++) { st(px[k]); for (const [y, z] of [[6.35, -0.05], [6.35, -0.55], [6.35, -1.05], [5.4, -0.2], [5.4, -0.9]]) cab(at(px[k], y, z), at(px[k + 1], y, z), rr(0.35, 0.75), 0.013); for (let j = 0; j < 5; j++) cab(at(px[k], 4.5 - j * 0.06, -0.45 + rr(-0.08, 0.08)), at(px[k + 1], 4.5 - j * 0.07, -0.45 + rr(-0.08, 0.08)), rr(0.5, 1.15), rr(0.009, 0.022));
    for (let j = 0; j < 3; j++) { const s = px[k] + rr(-9, 9), q = road.at(Math.max(3, s)); cab(at(px[k], 4.6, -0.45), new THREE.Vector3(q.x + q.tz * 7.4, rr(3.4, 5.2), q.z - q.tx * 7.4), rr(0.15, 0.4), 0.009); } }
  for (const s of px) { st(s); add('lamp', 0, 4.7, D + 0.15, 0, 1); lamp(0, 5.0, D + 0.97, [1, 0.72, 0.42], 190, { spot: true }); const g = new THREE.SphereGeometry(0.11, 10, 6); g.scale(1, 0.6, 1.5); g.translate(0, 5.12, D + 0.97); put(M.bulb, g); }

  return finish();
}
