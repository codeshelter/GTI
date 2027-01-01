// The things that belong to the street events and the wild missions: the big Betawi puppets, ghost costumes, loads on motorbikes, holes in the road with a banana tree in them,
// paper balloons, a racing longboat, a python and a small crocodile, the fire post and the yard of the sound truck. All made here with the workbench of src/benda.js.
import * as THREE from 'three';
import { kit, tent, rubbish } from './benda.js';
const { sin, cos, PI, abs, max, min, floor, hypot, atan2 } = Math, TAU = PI * 2, V3 = THREE.Vector3, mix = (a, b, t) => a + (b - a) * t;
const dice = seed => { let a = seed * 7919 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const STEEL = '#4b4e54', WOOD = '#8a6a45', BAMBOO = '#a08a4c', RUB = '#1d1e20';

/* ------------------------------------------------------------------ costumes, worn by a real person inside */
/** ondel-ondel, the giant puppets of Betawi: about 2.5 m tall, carried by somebody who looks out through the chest. The man has a red face, the woman a white one */
export function ondel(woman = false) {
  const q = kit(), baju = woman ? '#d9304a' : '#1d5fb8', face = woman ? '#f6f1e6' : '#c3272b', gold = '#e3b62f';
  q.turn([[0.56, 0.62], [0.55, 0.8], [0.5, 1.08]], woman ? '#2f8f4a' : '#7a2f8f', 'kain', null, 22).turn([[0.505, 1.0], [0.48, 1.25], [0.5, 1.6], [0.44, 1.84], [0.2, 1.96], [0.12, 2.0]], baju, 'kain', null, 22);
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; q.box(sin(a) * 0.553, 0.66, cos(a) * 0.553, 0.06, 0.1, 0.02, gold, 'kain', { ry: a }); }
  q.put(new THREE.TorusGeometry(0.5, 0.055, 6, 28).rotateY(PI / 2).scale(1.02, 1.1, 1), gold, 'kain', [0, 1.45, 0, PI / 2, 0, 0.62]); for (let k = 0; k < 4; k++) q.ball(0, 1.3 + k * 0.14, 0.495 - k * 0.012, 0.028, gold, 'cat');
  q.box(0, 1.5, 0.475, 0.2, 0.1, 0.03, '#15110f', 'kain');      // the slit the carrier looks through
  for (const s of [-1, 1]) q.bar([s * 0.42, 1.8, 0], [s * 0.64, 1.42, 0.1], 0.1, baju, 'kain', 10, 0.085).bar([s * 0.64, 1.42, 0.1], [s * 0.56, 1.12, 0.3], 0.085, baju, 'kain', 10, 0.075).ball(s * 0.55, 1.08, 0.33, 0.07, face, 'cat');
  q.rod(0, 1.96, 0, 0.13, 0.12, face, 'cat', { n: 14 }).put(new THREE.SphereGeometry(0.27, 22, 16).scale(0.95, 1.14, 0.92), face, 'cat', [0, 2.3, 0]); const Z = 0.245;
  for (const s of [-1, 1]) { q.put(new THREE.SphereGeometry(0.062, 12, 8).scale(1.25, 0.8, 0.5), '#ffffff', 'cat', [s * 0.1, 2.35, Z - 0.012]).ball(s * 0.1, 2.35, Z + 0.022, 0.026, '#101010', 'cat').put(new THREE.TorusGeometry(0.075, 0.014, 5, 10, PI).scale(1.2, 0.8, 1), '#15110f', 'cat', [s * 0.1, 2.39, Z - 0.01]); if (woman) q.ball(s * 0.15, 2.24, Z - 0.055, 0.045, '#f08a9a', 'cat', 1); q.ball(s * 0.27, 2.24, 0, 0.045, gold, 'cat'); }
  q.ball(0, 2.28, Z + 0.02, 0.034, face, 'cat', 1.2).put(new THREE.SphereGeometry(0.06, 12, 8).scale(1.25, 0.5, 0.5), woman ? '#c8202e' : '#f4efe6', 'cat', [0, 2.15, Z - 0.02]); if (!woman) for (const s of [-1, 1]) q.bar([0, 2.215, Z + 0.02], [s * 0.12, 2.2, Z - 0.02], 0.024, '#15110f', 'kain', 6, 0.008);
  q.put(new THREE.SphereGeometry(0.285, 20, 10, 0, TAU, 0, PI * 0.42).scale(0.97, 1.1, 0.96), '#15110f', 'kain', [0, 2.33, -0.015]).put(new THREE.TorusGeometry(0.27, 0.035, 6, 24, PI).rotateX(-0.35), gold, 'cat', [0, 2.4, 0.09]);
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.3; q.put(new THREE.ConeGeometry(0.035, 0.12, 5), gold, 'cat', [sin(a) * 0.24, 2.66 + cos(a) * 0.03, 0.14, 0, 0, -a * 0.6]); }
  const R = dice(woman ? 5 : 3), COL = ['#e8303a', '#ffd23f', '#2f9f5a', '#3f7fe0', '#f472b6', '#ffffff']; for (let k = 0; k < 30; k++) { const a = k * 2.4, r = 0.14 + 0.3 * Math.sqrt(k / 30), y = 2.98 - r * 0.55 + R() * 0.06, x = sin(a) * r, z = cos(a) * r - 0.05; q.bar([x * 0.3, 2.55, z * 0.3], [x, y, z], 0.007, '#e8dcb0', 'polos', 4).put(new THREE.CylinderGeometry(0.02, 0.006, 0.26, 5), COL[k % 6], 'kain', [x * 0.93, y - 0.06, z * 0.93, Math.atan2(x, z), 0.55]); }      // kembang kelapa, the paper flowers
  return q.geo();
}
/** the white wrapping of a pocong, open in front of the face */
export function pocong() {
  const q = kit(), prof = [[0.02, 0.16], [0.25, 0.2], [0.7, 0.27], [1.05, 0.33], [1.35, 0.31], [1.5, 0.22], [1.6, 0.185], [1.74, 0.17], [1.82, 0.1], [1.87, 0.045], [1.93, 0.07], [2.02, 0.13]];
  const at = v => { const f = v * (prof.length - 1), i = min(prof.length - 2, floor(f)), t = f - i; return [mix(prof[i][0], prof[i + 1][0], t), mix(prof[i][1], prof[i + 1][1], t)]; };
  q.cloth((u, v) => { const [y, r] = at(v), gap = y > 1.5 && y < 1.755 ? 0.78 * Math.sqrt(max(0, 1 - ((y - 1.628) / 0.13) ** 2)) : 0, a = mix(gap, TAU - gap, u), w = 1 + 0.02 * sin(a * 7 + y * 9); return [sin(a) * r * w, y, cos(a) * r * w * 0.86 + (y > 1.45 && y < 1.8 ? 0.015 : 0)]; }, 30, 40, '#ece9df', 'kain');
  for (const [y, r] of [[0.14, 0.185], [0.72, 0.285], [1.12, 0.34], [1.84, 0.085]]) q.put(new THREE.TorusGeometry(r, 0.014, 5, 22).rotateX(PI / 2).scale(1, 1, 0.87), '#cfcab8', 'kain', [0, y, 0]); return q.geo();
}
/** long black hair and a long white dress */
export function kunti() {
  const q = kit(); q.cloth((u, v) => { const a = u * TAU, y = mix(1.02, 0.05, v), r = mix(0.19, 0.46, v ** 0.8) * (1 + 0.06 * v * sin(a * 9)); return [sin(a) * r, y + 0.03 * v * sin(a * 4), cos(a) * r * 0.85]; }, 36, 8, '#efece2', 'kain');
  q.cloth((u, v) => { const a = mix(0.95, TAU - 0.95, u), y = mix(1.76, 0.86, v), r = y > 1.5 ? 0.13 * Math.sqrt(max(0.05, 1 - ((y - 1.62) / 0.17) ** 2)) + 0.02 : mix(0.15, 0.22, (1.5 - y) / 0.64); return [sin(a) * r, y + 0.02 * sin(a * 11), cos(a) * r - 0.02]; }, 26, 12, '#0d0b0c', 'kain'); return q.geo();
}
/** a loudspeaker on a little cart, pushed along by street musicians */
export function trolley() {
  const q = kit(); for (const x of [-0.24, 0.24]) for (const z of [-0.2, 0.2]) q.rod(x, 0.07, z, 0.07, 0.04, RUB, 'karet', { along: 'x', n: 10 }); q.box(0, 0.14, 0, 0.56, 0.05, 0.5, STEEL, 'baja').box(0, 0.19, 0, 0.5, 0.86, 0.42, '#1b1b1f', 'polos', { b: 0.03 });
  for (const [y, r] of [[0.42, 0.17], [0.8, 0.12]]) q.rod(0, y, 0.215, r, 0.03, '#33363c', 'baja', { along: 'z', n: 18 }).rod(0, y, 0.232, r * 0.42, 0.02, '#c9a227', 'cat', { along: 'z', n: 12 }); return q.bar([-0.22, 0.2, -0.24], [-0.22, 1.15, -0.34], 0.015, STEEL, 'baja').bar([0.22, 0.2, -0.24], [0.22, 1.15, -0.34], 0.015, STEEL, 'baja').bar([-0.22, 1.15, -0.34], [0.22, 1.15, -0.34], 0.015, STEEL, 'baja').geo();
}
export const tin = (hex = '#c9ced4') => kit().rod(0, 0, 0, 0.11, 0.2, hex, 'seng', { n: 14, top: 0.13 }).rod(0, 0.155, 0, 0.1, 0.02, '#e8dcb0', 'polos', { n: 12 }).geo();
/** the plastic stool of every warung */
export const bangku = (hex = '#d7263d') => { const q = kit(); q.turn([[0.15, 0], [0.145, 0.03], [0.115, 0.4], [0.112, 0.425], [0, 0.43]], hex, 'polos', [0, 0, 0], 14).rod(0, 0.425, 0, 0.13, 0.022, hex, 'polos', { n: 14 }); return q.geo(); };

/* ------------------------------------------------------------------ what people tie on a motorbike (the scooter's own frame: seat at 0.8 m, looking along +z) */
export const LOADS = {
  kerupuk: () => { const q = kit(); for (const s of [-1, 1]) { q.box(s * 0.42, 0.42, -0.55, 0.42, 0.78, 0.62, '#dfe6ea', 'seng', { b: 0.02 }).box(s * 0.632, 0.56, -0.55, 0.012, 0.44, 0.46, '#1f6fb0', 'cat'); for (let k = 0; k < 9; k++) q.put(new THREE.TorusGeometry(0.06, 0.022, 4, 9), '#f2e2b8', 'polos', [s * 0.645, 0.66 + floor(k / 3) * 0.12, -0.7 + (k % 3) * 0.15, PI / 2]); } return q.box(0, 0.84, -0.55, 0.44, 0.5, 0.6, '#dfe6ea', 'seng', { b: 0.02 }).box(0, 1.36, -0.55, 1.1, 0.05, 0.66, '#b9a06a', 'papan').geo(); },
  galon: () => { const q = kit(); q.box(0, 0.5, -0.6, 1.06, 0.03, 0.34, STEEL, 'baja').box(0, 0.83, -0.58, 0.98, 0.03, 0.34, STEEL, 'baja'); const jug = (x, y, z) => q.turn([[0, 0], [0.13, 0], [0.135, 0.06], [0.125, 0.12], [0.135, 0.18], [0.135, 0.29], [0.1, 0.35], [0.032, 0.38], [0.03, 0.43], [0, 0.43]], '#7fc4ea', 'polos', [x, y, z], 12).rod(x, y + 0.42, z, 0.036, 0.03, '#1f5fb0', 'polos', { n: 10 }); for (const s of [-1, 1]) { jug(s * 0.38, 0.52, -0.6); jug(s * 0.36, 0.86, -0.58); } jug(0, 0.86, -0.72); jug(0, 1.3, -0.6); return q.geo(); },
  kasur: () => { const q = kit(), P = [[-0.95, 0.78], [-0.8, 1.02], [-0.45, 1.16], [0, 1.2], [0.45, 1.16], [0.8, 1.02], [0.95, 0.78], [0.86, 0.66], [0.7, 0.86], [0.4, 0.97], [0, 1.0], [-0.4, 0.97], [-0.7, 0.86], [-0.86, 0.66]]; q.skin([-1.5, -0.2].map(z => P.map(([x, y]) => [x, y, z])), '#d9a7b8', 'kain', null, {}); for (let k = 0; k < 5; k++) q.skin([-1.4 + k * 0.27, -1.32 + k * 0.27].map(z => P.map(([x, y]) => [x * 1.006, y + (y > 0.98 ? 0.004 : 0), z])), '#8f3f63', 'kain', null, {}); return q.put(new THREE.TorusGeometry(0.62, 0.012, 4, 20).scale(1.5, 0.5, 1), '#e8d23f', 'polos', [0, 0.92, -0.6]).geo(); },
  balon: () => { const q = kit(), R = dice(4), C = ['#e8303a', '#ffd23f', '#2f9fe0', '#f472b6', '#5fd06a', '#a06bff', '#ff8a2a']; for (let k = 0; k < 34; k++) { const t = k / 34, a = k * 2.4, r = 0.62 * Math.sqrt(1 - (t * 2 - 1) ** 2) + 0.05, y = 1.35 + t * 1.5, x = sin(a) * r, z = cos(a) * r - 0.5, s = 0.17 + R() * 0.05; q.put(new THREE.SphereGeometry(s, 9, 7).scale(1, 1.18, 1), C[k % 7], 'cat', [x, y, z]); if (k % 3 === 0) q.bar([0, 0.85, -0.5], [x, y - s, z], 0.004, '#e8e4d8', 'polos', 3); } return q.geo(); },
  sayur: () => { const q = kit(), R = dice(9); for (const s of [-1, 1]) q.box(s * 0.4, 0.38, -0.55, 0.4, 0.5, 0.66, '#9a7a48', 'papan', { b: 0.02 }); q.box(0, 0.84, -0.55, 1.2, 0.05, 0.7, '#7d6238', 'papan'); for (let k = 0; k < 26; k++) { const x = (R() - 0.5) * 1.1, z = -0.55 + (R() - 0.5) * 0.6, y = 0.93 + R() * 0.25, c = k % 5; if (c < 2) q.ball(x, y, z, 0.09 + R() * 0.05, c ? '#5f9a3a' : '#8fc257', 'kain', 0.85); else if (c === 2) q.bar([x, y, z], [x + 0.18, y + 0.06, z + 0.1], 0.028, '#e8702a', 'polos', 6, 0.006); else if (c === 3) q.ball(x, y, z, 0.05, '#d7263d', 'polos'); else q.bar([x, y - 0.05, z], [x + (R() - 0.5) * 0.3, y + 0.34, z - 0.1], 0.03, '#3f7f2f', 'kain', 5, 0.05); } return q.geo(); },
  ayam: () => { const q = kit(), R = dice(2), cage = (x, y) => { q.box(x, y, -0.58, 0.46, 0.025, 0.72, BAMBOO, 'polos').box(x, y + 0.37, -0.58, 0.46, 0.025, 0.72, BAMBOO, 'polos'); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) q.rod(x + s * 0.22, y, -0.9 + k * 0.107, 0.009, 0.38, BAMBOO, 'polos', { n: 4 }); for (let k = 0; k < 4; k++) { const cx = x + (k % 2 ? 0.1 : -0.1), cz = -0.74 + floor(k / 2) * 0.32, c = R() < 0.6 ? '#f2eee2' : '#b0622a'; q.ball(cx, y + 0.13, cz, 0.095, c, 'kain', 0.9).ball(cx, y + 0.25, cz + 0.07, 0.042, c, 'kain').ball(cx, y + 0.3, cz + 0.07, 0.018, '#d7263d', 'polos'); } }; cage(-0.36, 0.45); cage(0.36, 0.45); cage(-0.24, 0.86); cage(0.24, 0.86); return q.geo(); },
  kursi: () => { const q = kit(); for (let k = 0; k < 15; k++) { const y = 0.9 + k * 0.1; q.box(0, y, -0.55, 0.42, 0.03, 0.42, ['#d7263d', '#1e6fd9', '#2f8f4a'][floor(k / 5)], 'polos', { b: 0.01 }); for (const x of [-1, 1]) q.box(x * 0.19, y, -0.74, 0.035, 0.1, 0.03, '#b51f33', 'polos'); } return q.box(0, 2.42, -0.76, 0.4, 0.36, 0.03, '#2f8f4a', 'polos', { b: 0.01 }).geo(); },
};

/* ------------------------------------------------------------------ on and beside the road */
/** a hole in the asphalt with water in it */
export function lubang(seed = 1, r = 0.85) {
  const q = kit(), R = dice(seed), n = 15, edge = Array.from({ length: n }, () => 0.78 + R() * 0.34), ring = (k, y, s) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [sin(a) * r * k * edge[i], y, cos(a) * r * k * edge[i] * s]; });
  q.skin([ring(1.18, 0.012, 1.3), ring(1.0, 0.03, 1.3)], '#55524c', 'aspal', null, { ends: false }).skin([ring(1.0, 0.031, 1.3), ring(0.8, 0.014, 1.3), ring(0.02, 0.013, 1.3)], '#2c2620', 'tanah', null, { ends: false }).skin([ring(0.72, 0.02, 1.25), ring(0.02, 0.021, 1.25)], '#6b5a42', 'kaca', null, { ends: false });
  for (let k = 0; k < 12; k++) { const a = R() * TAU, d = r * (1.05 + R() * 0.45); q.ball(sin(a) * d, 0.02, cos(a) * d * 1.3, 0.025 + R() * 0.05, '#3c3a37', 'kerikil', 0.7, 0); } return q.geo();
}
export const tambal = (seed = 1, r = 0.85) => { const q = kit(), R = dice(seed), n = 13; return q.skin([1.15, 0.02].map((k, j) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, e = 0.9 + R() * 0.16; return [sin(a) * r * k * e, 0.016 + j * 0.006, cos(a) * r * k * e * 1.3]; })), '#232327', 'aspal', null, { ends: false }).geo(); };
/** a young banana tree in the hole, and the neighbours' sign */
export function protes(seed = 1, id = 'pajak') {
  const q = kit(), R = dice(seed + 20), h = 1.25 + R() * 0.3; q.rod(0, 0, 0, 0.075, h, '#8fa84f', 'kulit', { n: 9, top: 0.05 });
  for (let k = 0; k < 7; k++) { const a = k * 2.4 + seed, L = 0.95 + R() * 0.4, up = k < 2 ? 1.1 : 0.55, sn = sin(a), cs = cos(a), dr = 0.55 + R() * 0.35; q.cloth((u, v) => { const t = v, w = 0.19 * sin(PI * min(1, t * 1.02 + 0.03)) ** 0.7 * (u - 0.5) * 2, f = L * t * (up > 1 ? 0.45 : 0.85), y = h + L * up * t - dr * L * t * t + abs(u - 0.5) * 0.07; return [sn * f + cs * w, y, cs * f - sn * w]; }, 4, 9, k % 3 ? '#5f9a35' : '#78ad3f', 'daun'); }
  q.rod(0.42, 0, 0.1, 0.018, 0.95, BAMBOO, 'polos', { n: 5 }).box(0.42, 0.6, 0.125, 0.78, 0.4, 0.02, '#c9a877', 'polos').text(id, 0.42, 0.8, 0.14, 0.76, 0.38); return q.geo();
}
/** a handcart full of other people's iron */
export function rongsok(full = true) {
  const q = kit(); for (const s of [-1, 1]) q.put(new THREE.TorusGeometry(0.3, 0.035, 6, 18).rotateY(PI / 2), RUB, 'karet', [s * 0.47, 0.33, -0.1]).rod(s * 0.47, 0.33, -0.1, 0.05, 0.06, STEEL, 'baja', { along: 'x', n: 8 }); q.box(0, 0.42, -0.1, 0.84, 0.05, 1.5, '#7a5a3a', 'papan'); for (const s of [-1, 1]) q.box(s * 0.42, 0.45, -0.1, 0.03, 0.34, 1.5, '#8a6a45', 'papan').bar([s * 0.3, 0.5, 0.6], [s * 0.3, 0.92, 1.25], 0.022, WOOD, 'kayu', 6); q.bar([-0.3, 0.92, 1.25], [0.3, 0.92, 1.25], 0.022, WOOD, 'kayu', 6).box(0, 0.45, -0.84, 0.84, 0.34, 0.03, '#8a6a45', 'papan');
  if (full) { for (let k = 0; k < 5; k++) q.box(0.02 * (k % 2), 0.48 + k * 0.035, -0.12 + k * 0.02, 0.72, 0.025, 1.1, k % 2 ? '#8c6a50' : '#7c8288', 'karat', { ry: (k - 2) * 0.05 }); for (let k = 0; k < 4; k++) q.bar([-0.3 + k * 0.2, 0.7, -0.9], [-0.22 + k * 0.17, 0.78 + k * 0.02, 0.9], 0.02, '#7a4b33', 'karat', 6); q.put(new THREE.TorusGeometry(0.2, 0.02, 5, 14), '#6f4a36', 'karat', [0.1, 0.84, 0.2, 0.3, 1.3]); } return q.geo();
}
export const pelat = () => { const q = kit(); q.box(0, 0, 0, 1.5, 0.035, 0.98, '#8b9096', 'baja'); for (let k = 0; k < 20; k++) q.box(-0.6 + (k % 5) * 0.3, 0.036, -0.36 + floor(k / 5) * 0.24, 0.11, 0.006, 0.025, '#a4a9ae', 'baja', { ry: k % 2 ? 0.78 : -0.78 }); return q.geo(); };
/** a footbridge over a main road, walkway at height h; gaps: the plates that are missing */
export function jpo(span = 21, h = 5.4) {
  const q = kit(), w = 2.1, e = span / 2 + 1.5; for (const s of [-1, 1]) { for (const z of [-0.8, 0.8]) q.rod(s * span / 2, 0, z, 0.17, h - 0.2, '#3f7f9a', 'cat', { n: 12 }); q.box(s * span / 2, 0, 0, 0.9, 0.3, 2.5, '#a9a69e', 'beton', { b: 0.04 }); }
  const rail = (a, b, y0, y1, n) => { const at = (k, up) => [mix(a[0], b[0], k), mix(y0, y1, k) + up, mix(a[1], b[1], k)]; q.bar(at(0, 1.1), at(1, 1.1), 0.04, '#e2b62c', 'cat', 8).bar(at(0, 0.6), at(1, 0.6), 0.025, '#3f7f9a', 'cat', 6); for (let k = 0; k <= n; k++) { const p = at(k / n, -0.1); q.rod(p[0], p[1], p[2], 0.025, 1.2, '#3f7f9a', 'cat', { n: 6 }); } };
  for (const z of [-1, 1]) q.box(0, h - 0.42, z * w / 2, span + 3, 0.36, 0.12, '#3f7f9a', 'cat'); rail([-e, -w / 2], [e, -w / 2], h, h, 16); rail([-e + 1.7, w / 2], [e - 1.7, w / 2], h, h, 14);
  for (const s of [-1, 1]) { rail([s * e, -w / 2], [s * e, w / 2], h, h, 2); for (const x of [e, e - 1.6]) { rail([s * x, w / 2], [s * x, w / 2 + 7.44], h, 0, 7); q.bar([s * x, h - 0.25, w / 2], [s * x, 0, w / 2 + 7.44], 0.09, '#3f7f9a', 'cat', 6); } for (let k = 0; k < 12; k++) q.box(s * (e - 0.8), h - 0.45 * (k + 1) + 0.38, w / 2 + 0.31 + k * 0.62, 1.55, 0.07, 0.6, k % 2 ? '#8b9096' : '#82878d', 'baja'); }
  for (let k = 0; k <= 16; k++) q.box((k / 16 - 0.5) * (span + 2.9), h - 0.15, 0, 0.08, 0.1, w - 0.1, '#35606f', 'baja'); return q.text('jpo', 0, h - 0.22, 1.135, 6, 0.75, {}).text('jpo2', 0, h - 0.22, -1.135, 6, 0.75, { ry: PI }).geo();
}
/** the walkway of the footbridge: two rows of steel plates; gone holds the numbers of those that were stolen */
export const lantai = (gone = new Set(), h = 5.4) => { const q = kit(); for (let k = 0; k < 32; k++) { if (gone.has(k)) continue; const x = -11.25 + (k >> 1) * 1.5, z = k % 2 ? 0.5 : -0.5; q.box(x, h - 0.035, z, 1.48, 0.035, 0.98, k * 7 % 5 < 2 ? '#838990' : '#8f959b', 'baja'); for (let i = 0; i < 12; i++) q.box(x - 0.55 + (i % 4) * 0.36, h, z - 0.3 + floor(i / 4) * 0.3, 0.12, 0.005, 0.025, '#a4a9ae', 'baja', { ry: i % 2 ? 0.78 : -0.78 }); } return q.geo(); };
/** balon udara liar: a wild paper balloon, 6 m tall, with a string of firecrackers */
export function balonUdara(seed = 1) {
  const q = kit(), C = [['#e8303a', '#ffffff'], ['#2f9f5a', '#ffd23f'], ['#1e6fd9', '#ff8a2a']][seed % 3], prof = [[0.5, 0], [0.95, 0.9], [1.55, 2.2], [1.9, 3.6], [1.75, 4.9], [1.15, 5.8], [0.4, 6.2], [0, 6.25]], N = 16;
  for (let s = 0; s < N; s++) q.cloth((u, v) => { const f = v * (prof.length - 1), i = min(prof.length - 2, floor(f)), t = f - i, r = mix(prof[i][0], prof[i + 1][0], t) * (1 + 0.035 * sin(u * PI)), a = (s + u) / N * TAU; return [sin(a) * r, mix(prof[i][1], prof[i + 1][1], t), cos(a) * r]; }, 2, 12, C[s % 2], 'kain');
  q.put(new THREE.TorusGeometry(0.5, 0.02, 4, 20).rotateX(PI / 2), BAMBOO, 'polos', [0, 0, 0]).rod(0, -0.15, 0, 0.1, 0.16, '#d9a23a', 'polos', { n: 8 }).bar([0, -2.6, 0], [0, 0, 0], 0.008, '#c9b27c', 'polos', 3); for (let k = 0; k < 14; k++) q.rod((k % 2 ? 0.05 : -0.05), -2.6 + k * 0.14, 0, 0.022, 0.12, '#d7263d', 'polos', { n: 5 }); return q.geo();
}

/* ------------------------------------------------------------------ Pacu Jalur */
/** a jalur: one long tree, cut into a racing boat. Looks along +z, the water line is y = 0 */
export function jalur(hex = '#c8202e', L = 26, id = 'jalur') {
  const q = kit(), S = [-1, -0.94, -0.8, -0.5, 0, 0.5, 0.8, 0.94, 1], ring = (t, k = 1, y0 = 0) => { const w = 0.66 * (1 - abs(t) ** 5) * k + 0.03, up = 0.55 * max(0, abs(t) - 0.8) * 5 * 0.45, z = t * L / 2, d = 0.3 * (1 - abs(t) ** 6) + 0.04; return [[-w, 0.42 + up, z], [-w * 0.92, 0.1 + up + y0, z], [-w * 0.55, -d + up + y0, z], [0, -d - 0.06 + up + y0, z], [w * 0.55, -d + up + y0, z], [w * 0.92, 0.1 + up + y0, z], [w, 0.42 + up, z]]; };
  q.skin(S.map(t => ring(t)), hex, 'cat', null, { closed: false, ends: false }).skin(S.map(t => ring(t, 0.9, 0.05).reverse()), '#8a5f3a', 'papan', null, { closed: false, ends: false });
  for (const s of [-1, 1]) { for (let i = 0; i < S.length - 1; i++) { const a = ring(S[i])[s < 0 ? 0 : 6], b = ring(S[i + 1])[s < 0 ? 0 : 6]; q.bar(a, b, 0.035, '#ffd23f', 'cat', 6); } for (let k = 0; k < 11; k++) { const t = (k / 10 - 0.5) * 1.5, w = 0.66 * (1 - abs(t) ** 5) * 0.985 + 0.035; q.put(new THREE.CircleGeometry(0.09, 10), k % 2 ? '#ffffff' : '#ffd23f', 'cat', [s * (w + 0.004), 0.27, t * L / 2, s * PI / 2]); } }
  const wide = z => 0.66 * (1 - abs(z / (L / 2)) ** 5) + 0.03; for (let k = 0; k < 15; k++) { const z = (k - 7) * 1.55; q.box(0, 0.24, z, wide(z) * 1.8, 0.045, 0.2, '#a5743f', 'papan'); if (k > 0 && k < 14) q.box(0, -0.215, z, wide(abs(z) + 0.7) * 1.2, 0.03, 1.54, '#7c5532', 'papan'); }      // benches as wide as the hull is there, and floor boards above the water
  for (const s of [-1, 1]) q.bar([0, 0.5, s * (L / 2 - 0.16)], [0, 1.75, s * (L / 2 + 0.35)], 0.05, '#ffd23f', 'cat', 8, 0.02).cloth((u, v) => [u * 0.5 * (1 - v * 0.3), 1.75 - v * 0.5 - 0.06 * sin(u * 5), s * (L / 2 + 0.33)], 5, 4, s > 0 ? '#ffd23f' : '#c8202e', 'kain');
  return q.text(id, 0.655, 0.2, 2, 3.4, 0.36, { ry: PI / 2 }).text(id, -0.655, 0.2, 2, 3.4, 0.36, { ry: -PI / 2 }).geo();
}
export const dayung = (hex = '#ffd23f') => kit().rod(0, -0.7, 0, 0.018, 1.45, '#c9a46a', 'kayu', { n: 6 }).slab([[-0.085, -1.05], [0.085, -1.05], [0.1, -0.8], [0.03, -0.55], [-0.03, -0.55], [-0.1, -0.8]], 0.022, hex, 'cat').geo();

/* ------------------------------------------------------------------ animals of the emergency calls */
/** a python that really crawls: a tube laid along a wave. set(x, z, h, t, curl) moves it */
export class Sanca {
  constructor(mat, L = 3.2, r = 0.062) {
    this.L = L; this.r = r; const N = this.N = 84, M = this.M = 12, g = this.g = new THREE.BufferGeometry(), I = [], C = new Float32Array(N * M * 3), c = new THREE.Color(); for (let i = 0; i < N - 1; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M; I.push(a, b + M, b, a, a + M, b + M); }
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = k / M * TAU, top = cos(a), net = abs(((i / 7 + 0.5) % 1) - 0.5) * 2, side = abs(atan2(sin(a), cos(a))) / 1.9, hex = top < -0.42 ? '#eadfb6' : i < 7 ? (abs(sin(a)) > 0.75 ? '#1c130b' : '#c9a24e') : abs(net - side) < 0.2 ? '#17100a' : net > side ? '#b98a35' : side > 0.72 ? '#f0e6c4' : '#dcc07a'; c.set(hex); c.toArray(C, (i * M + k) * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * M * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * M * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('nk', new THREE.BufferAttribute(new Float32Array(N * M), 1)); g.setIndex(I); this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false; this.head = new V3();
  }
  set(t, curl = 0) {      // t: how far it has crawled; curl 1: rolled up like a rope
    const { N, M, L, r, g } = this, P = g.attributes.position.array, Q = g.attributes.normal.array, line = s => { const a = s * 2.6 + t, x0 = 0.24 * sin(a) * min(1, 0.35 + s), z0 = -s * 0.86, k = s * 7.2, R0 = 0.16 + s * 0.085; return [mix(x0, sin(k) * R0, curl), r + curl * 0.1 * max(0, 1 - s / L * 1.4), mix(z0, cos(k) * R0 - 0.2, curl)]; };
    for (let i = 0; i < N; i++) { const s = i / (N - 1) * L, a = line(s), b = line(s + 0.03), dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, f = i / (N - 1), w = r * (f < 0.03 ? 0.55 : f < 0.07 ? 1.05 : f < 0.12 ? 0.72 : min(1.25, 0.8 + f * 1.3) * (f > 0.72 ? max(0.08, 1 - ((f - 0.72) / 0.28) ** 1.6) : 1)); for (let k = 0; k < M; k++) { const q = k / M * TAU, u = sin(q), v = cos(q), o = (i * M + k) * 3; P[o] = a[0] + nx * u * w; P[o + 1] = a[1] * (w / r * 0.5 + 0.5) + v * w * 0.82; P[o + 2] = a[2] + nz * u * w; Q[o] = nx * u; Q[o + 1] = v; Q[o + 2] = nz * u; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; const h = line(0); this.head.set(...h);
  }
}
/** a young crocodile, a good metre long */
export function buaya() {
  const q = kit(), S = [[0.56, 0.02, 0.035], [0.5, 0.035, 0.045], [0.38, 0.045, 0.05], [0.3, 0.075, 0.08], [0.22, 0.07, 0.08], [0.1, 0.1, 0.09], [-0.1, 0.12, 0.1], [-0.28, 0.095, 0.09], [-0.42, 0.055, 0.075], [-0.7, 0.03, 0.06], [-0.95, 0.012, 0.03]], ring = ([z, w, h]) => Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [sin(a) * w, 0.1 + cos(a) * h * (cos(a) < 0 ? 0.8 : 1), z]; });
  q.skin(S.map(ring), null, 'kulit', null, { paint: (x, y, z) => y < 0.07 ? '#cdbf8f' : (floor(z * 14) % 2 ? '#4f5a36' : '#5f6a40') }); for (let k = 0; k < 15; k++) { const z = 0.16 - k * 0.07, h = k > 7 ? 0.045 : 0.03; for (const s of k > 7 ? [0] : [-0.05, 0.05]) q.put(new THREE.ConeGeometry(0.016, h, 4), '#3f4a2c', 'kulit', [s, 0.1 + (k < 8 ? 0.1 : 0.085 - (k - 8) * 0.006), z]); }
  for (const s of [-1, 1]) { q.ball(s * 0.045, 0.185, 0.3, 0.022, '#d9c23f', 'polos'); for (const z of [0.14, -0.28]) q.bar([s * 0.08, 0.1, z], [s * 0.2, 0.07, z + 0.02], 0.03, '#55603a', 'kulit', 6).bar([s * 0.2, 0.07, z + 0.02], [s * 0.22, 0.012, z + 0.07], 0.024, '#55603a', 'kulit', 6).box(s * 0.23, 0, z + 0.1, 0.07, 0.014, 0.08, '#55603a', 'kulit'); } return q.geo();
}
export const sarang = () => { const q = kit(); for (let k = 0; k < 6; k++) q.put(new THREE.TorusGeometry(0.13 + 0.1 * sin(k / 5 * PI), 0.05, 6, 14).rotateX(PI / 2), k % 2 ? '#b98a55' : '#9a6f3f', 'polos', [0, -0.08 - k * 0.075, 0]); return q.ball(0, -0.27, 0, 0.2, '#a67c48', 'polos', 1.1).ball(0, -0.5, 0, 0.05, '#2a1c10', 'polos').geo(); };

/* ------------------------------------------------------------------ places */
/** the fire post: a wide shelter with room for the engine, hoses on the wall. Its open side looks along +z */
export function posDamkar() {
  const q = kit(), w = 9.6, d = 9, h = 4.3; q.box(0, 0, 0, w + 0.6, 0.06, d + 0.8, '#a8a59c', 'beton').box(0, 0, -d / 2, w, h, 0.18, '#e9e4d6', 'tembok').box(-w / 2, 0, 0, 0.18, h, d, '#e9e4d6', 'tembok').box(w / 2, 0, 0, 0.18, h, d, '#e9e4d6', 'tembok').box(-w / 2, 0, 0, 0.22, 0.9, d + 0.04, '#b8232c', 'cat').box(w / 2, 0, 0, 0.22, 0.9, d + 0.04, '#b8232c', 'cat');
  for (const x of [-w / 2, 0.9, w / 2]) q.box(x, 0, d / 2, 0.3, h, 0.3, '#b8232c', 'cat', { b: 0.02 }); q.box(0, h, 0, w + 0.8, 0.16, d + 1, '#8a8f94', 'seng').box(0, h - 0.75, d / 2 + 0.2, w + 0.5, 0.85, 0.16, '#b8232c', 'cat').text('damkar', 0, h - 0.325, d / 2 + 0.29, 6.4, 0.8);
  for (let k = 0; k < 4; k++) q.put(new THREE.TorusGeometry(0.28, 0.07, 6, 18), k % 2 ? '#d9cfae' : '#c8202e', 'kain', [-3.9 + k * 0.72, 2.3, -d / 2 + 0.17]); for (let k = 0; k < 5; k++) q.box(1.6 + k * 0.6, 1.45, -d / 2 + 0.2, 0.44, 0.78, 0.14, k % 2 ? '#e0a020' : '#33363c', 'kain', { b: 0.03 }).ball(1.6 + k * 0.6, 2.42, -d / 2 + 0.25, 0.15, '#e8c22a', 'cat', 0.8); q.box(3.1, 0, -d / 2 + 0.5, 3, 0.45, 0.45, '#8a6a45', 'papan', { b: 0.02 });
  for (const s of [-1, 1]) q.bar([2.6 + s * 0.2, 0.06, 2.9], [2.6 + s * 0.2, 3.9, 1.4], 0.03, '#c9ced4', 'baja', 6); for (let k = 0; k < 10; k++) q.bar([2.4, 0.4 + k * 0.36, 2.77 - k * 0.138], [2.8, 0.4 + k * 0.36, 2.77 - k * 0.138], 0.02, '#c9ced4', 'baja', 5); return q.geo();
}
/** the yard of the sound truck: a big tent, a stack of boxes, generator, flags */
export function gudangHoreg() {
  const q = kit(); q.put(tent('#5b21a6', 7.4, 5, 3.2), null, null, [0, 0, 0]); const box = (x, y, z, ry = 0) => q.box(x, y, z, 0.8, 1.05, 0.72, '#1d1d21', 'polos', { ry, b: 0.02 }).group([x, y + 0.52, z, ry], p => p.rod(0, 0, 0.37, 0.33, 0.03, '#33363c', 'baja', { along: 'z', n: 20 }).rod(0, 0, 0.392, 0.14, 0.02, '#c9a227', 'cat', { along: 'z', n: 14 }));
  for (let k = 0; k < 7; k++) box(-2.7 + (k % 4) * 0.86, floor(k / 4) * 1.06, -1.5, 0); box(1.9, 0, -1.2, -0.5); q.box(2.6, 0, 0.8, 0.8, 0.75, 1.3, '#e0a020', 'cat', { b: 0.04 }).rod(2.6, 0.75, 1.2, 0.05, 0.3, STEEL, 'baja', { n: 8 }); return q.text('horeg', 0, 3.45, 2.56, 5.2, 0.85).box(0, 3, 2.5, 5.4, 0.9, 0.06, '#2a1440', 'kain').geo();
}
/** the school kitchen: counters, big steel pots, trays */
export function dapur() {
  const q = kit(); for (const x of [-4.4, 4.4]) for (const z of [-2.6, 2.6]) q.rod(x, 0, z, 0.06, 3, '#c9ced4', 'baja', { n: 8 }); q.box(0, 3, 0, 9.4, 0.08, 5.8, '#4f9ad0', 'seng', { rx: 0.03 }).box(0, 2.55, 2.66, 9, 0.5, 0.08, '#ffffff', 'cat').text('dapur', 0, 2.8, 2.72, 4.2, 0.5).box(0, 0, 0, 9.2, 0.05, 5.6, '#cfd2cf', 'ubin');
  for (const z of [-1.7]) q.box(0, 0, z, 8, 0.85, 0.8, '#b9bec4', 'baja', { b: 0.02 }); for (let k = 0; k < 5; k++) q.rod(-3.2 + k * 1.6, 0.85, -1.7, 0.33, 0.46, '#d2d6da', 'baja', { n: 20 }).rod(-3.2 + k * 1.6, 1.31, -1.7, 0.34, 0.03, '#aeb4ba', 'baja', { n: 20 }).ball(-3.2 + k * 1.6, 1.37, -1.7, 0.035, '#26282c', 'polos'); for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) q.box(-3.6 + k * 0.5, 0.75 + j * 0.07, 1.6, 0.42, 0.06, 0.3, '#c2c7cc', 'baja', { b: 0.01 }); return q.box(-1.9, 0, 1.6, 4.3, 0.74, 0.7, '#e8e4d8', 'cat', { b: 0.02 }).geo();
}
/** the gate of a village school: red and white posts, the name above */
export const gerbangSekolah = () => { const q = kit(); for (const x of [-1.9, 1.9]) q.box(x, 0, 0, 0.42, 2.5, 0.42, '#f3efe4', 'tembok', { b: 0.02 }).box(x, 0, 0, 0.46, 0.55, 0.46, '#b8232c', 'cat').box(x, 2.5, 0, 0.56, 0.1, 0.56, '#b8232c', 'cat').ball(x, 2.72, 0, 0.13, '#f3efe4', 'cat'); q.box(0, 2.62, 0, 3.7, 0.62, 0.1, '#b8232c', 'cat').text('sekolah', 0, 2.93, 0.06, 3.5, 0.55); for (let k = 0; k < 9; k++) q.rod(-1.62 + k * 0.17, 0.08, 0.04 + k * 0.155, 0.014, 1.25, '#2f6b8f', 'cat', { n: 6 }); q.bar([-1.66, 0.2, 0], [-0.24, 0.2, 1.3], 0.02, '#2f6b8f', 'cat', 6).bar([-1.66, 1.3, 0], [-0.24, 1.3, 1.3], 0.02, '#2f6b8f', 'cat', 6); return q.geo(); };
export const omprengan = () => { const q = kit(); for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) q.box((i - 1) * 0.44, j * 0.075, 0, 0.42, 0.066, 0.3, '#c2c7cc', 'baja', { b: 0.012 }); return q.geo(); };
export const poster = id => { const q = kit(); return q.rod(0, 0, 0, 0.02, 1.25, WOOD, 'kayu', { n: 5 }).box(0, 1.1, 0, 0.94, 0.5, 0.02, '#f6f2e4', 'polos').text(id, 0, 1.35, 0.016, 0.92, 0.48, { two: false }).geo(); };
export const sampahBan = () => { const q = kit(); q.put(rubbish(1.5, 0.6, 3, 60), null, null, [0, 0, 0]); for (let k = 0; k < 4; k++) q.put(new THREE.TorusGeometry(0.27, 0.095, 7, 16).rotateX(PI / 2), RUB, 'karet', [(k % 2 - 0.5) * 0.5, 0.14 + floor(k / 2) * 0.18, 0.1 * k]); return q.geo(); };
