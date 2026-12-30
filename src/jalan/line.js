// Jalan Veteran I and the canal beside it, in metres from the centre of the Jakarta map. The map's road line runs through some
// of the shopfronts, so the street is moved up to 4.4 m towards the canal; traffic, minimap and scenery all use the line below.
const BASE = [[179.3, -420.4], [216.4, -499], [233.4, -564.6], [240.7, -605.2], [243.2, -665.6]];
const SHIFT = [[0, 3.6], [16, 4.4], [46, 3.4], [78, 2], [104, 1.4], [136, 1.4], [168, 0.7], [204, 0.2], [252, 0]];
const RIVER = [[198.1, -392], [217, -456], [236.3, -521.1], [247, -565], [255.6, -607.5], [260.2, -650.4], [259.6, -662]];
const spline = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, q = t * t, r = q * t; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * q + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * r))); } } o.push(P[P.length - 1]); return o; };
const ctrl = []; { const len = [0]; BASE.forEach((p, i) => { if (i) len.push(len[i - 1] + Math.hypot(p[0] - BASE[i - 1][0], p[1] - BASE[i - 1][1])); });
  for (const [s, d] of SHIFT) { let i = 0; while (i < BASE.length - 2 && s > len[i + 1]) i++; const [a, b] = [BASE[i], BASE[i + 1]], l = len[i + 1] - len[i], x = (b[0] - a[0]) / l, z = (b[1] - a[1]) / l, t = s - len[i]; ctrl.push([a[0] + x * t - z * d, a[1] + z * t + x * d]); } }
// a line that always runs north, looked up by distance along it or by its z
function track(pts) {
  const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const dir = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const mix = (i, t) => { const a = pts[i], b = pts[i + 1], p = dir(i), q = dir(i + 1), tx = p[0] + (q[0] - p[0]) * t, tz = p[1] + (q[1] - p[1]) * t, l = Math.hypot(tx, tz); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx: tx / l, tz: tz / l, s: S[i] + (S[i + 1] - S[i]) * t }; };
  const z0 = pts[0][1], z1 = pts[pts.length - 1][1], N = Math.ceil(z0 - z1), T = new Float32Array((N + 2) * 3); { let i = 0; for (let k = 0; k <= N + 1; k++) { const z = Math.max(z1, z0 - k); while (i < pts.length - 2 && pts[i + 1][1] > z) i++; const m = mix(i, (pts[i][1] - z) / (pts[i][1] - pts[i + 1][1])); T[k * 3] = m.x; T[k * 3 + 1] = -m.tz; T[k * 3 + 2] = m.s; } }
  return { len: S[S.length - 1], z0, z1, at(s) { let i = 0; while (i < pts.length - 2 && s > S[i + 1]) i++; return mix(i, (s - S[i]) / (S[i + 1] - S[i])); },
    side(x, z) { if (z > z0 || z < z1) return null; const f = z0 - z, k = f | 0, t = f - k, j = k * 3; return (x - (T[j] + (T[j + 3] - T[j]) * t)) * (T[j + 1] + (T[j + 4] - T[j + 1]) * t); },      // metres to the east of the line
    along(z) { return T[Math.max(0, Math.min(N, z0 - z | 0)) * 3 + 2]; } };
}
export const road = track(spline(ctrl, 16)), river = track(spline(RIVER, 16));
export const HALF = 4.5, KERB = 0.13, BACK = -21, S0 = 1.5, S1 = 243;      // half the width of the road, height of the pavement, how far it runs under the shops, where the scenery starts and ends
export const routePoints = () => Array.from({ length: 21 }, (_, i) => { const p = road.at(road.len * i / 20); return [p.x, p.z]; });
/** height of the ground above the map's flat zero */
export function lift(x, z) { const d = road.side(x, z); if (d === null || d < BACK || (d > -HALF && d < HALF)) return 0; if (d < 0) { const s = road.along(z); return s > S0 && s < S1 ? KERB : 0; } const r = river.side(x, z), s = road.along(z); return r !== null && r < -3.9 && s > S0 && s < S1 ? KERB : 0; }
/** 0 on the street, metres away from it otherwise */
export const away = (x, z) => { const q = Math.max(road.z1, Math.min(road.z0, z)), d = road.side(x, q) || 0; return Math.hypot(Math.max(0, Math.abs(d) - 12), z - q); };
