// How bodies fall: a light "rag doll" of thirteen points held together by the lengths of the bones. The points are thrown, bounce on the ground, slide along walls and roll
// over cars; src/people.js then lays the skeleton along them, so nobody falls the same way twice. No engine: just points, distances and a few limits for knees and elbows.
import * as THREE from 'three';
const V3 = THREE.Vector3, { min, max, abs, hypot, exp, sqrt } = Math;
export const G = 18;      // the same pull for everything in the game: people, vehicles and things on the street
// 0,1 hips  2,3 shoulders  4 head  5,6 elbows  7,8 hands  9,10 knees  11,12 ankles; left first (+x)
const RAD = [0.11, 0.11, 0.10, 0.10, 0.125, 0.05, 0.05, 0.045, 0.045, 0.065, 0.065, 0.06, 0.06], KG = [3, 3, 3, 3, 1.4, 0.8, 0.8, 0.5, 0.5, 1.6, 1.6, 0.9, 0.9], WT = KG.map(k => 1 / k);
const PLAIN = [[0.1, 0.85, 0], [-0.1, 0.85, 0], [0.2, 1.3, 0], [-0.2, 1.3, 0], [0, 1.56, 0.03], [0.26, 1.02, -0.03], [-0.26, 1.02, -0.03], [0.28, 0.78, 0.08], [-0.28, 0.78, 0.08], [0.11, 0.46, 0.03], [-0.11, 0.46, 0.03], [0.12, 0.08, 0], [-0.12, 0.08, 0]];
const LINK = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [4, 2], [4, 3], [2, 5], [3, 6], [5, 7], [6, 8], [0, 9], [1, 10], [9, 11], [10, 12]];
const x3 = new V3(), y3 = new V3(), z3 = new V3(), t3 = new V3(), u3 = new V3();

export class Fall {
  /* m: the person (makePerson). v: the speed they are thrown with, low: how much more the legs take of it (1 = hit at the shins by a bumper, 0 = pushed as a whole) */
  constructor(m, v, { low = 0, spin = 0, skip = null } = {}) {
    const g = m.g, b = m.body; g.updateWorldMatrix(true, false); this.m = m; this.t = 0; this.rest = 0; this.skip = skip; this.hits = 0; this.hard = 0; this.awake = true; this.up = max(2.6, v.y * 1.15 + 0.8); this.go = hypot(v.x, v.z) * 1.15 + 1.5;
    const s = b ? b.mesh.scale.x : 1, at = b ? [...['th', 'ar'].flatMap(k => b.L.map(l => b.p[l[k]])), t3.set(0, 0.10, 0.02).applyQuaternion(b.q[b.id.head]).add(b.p[b.id.head]), ...['fo', 'ha', 'sh', 'ft'].flatMap(k => b.L.map(l => b.p[l[k]]))] : PLAIN.map(p => new V3(...p));
    this.p = at.map(p => p.clone().multiplyScalar(s).applyMatrix4(g.matrixWorld)); this.o = this.p.map(p => p.clone()); this.size = b ? b.size * s : 1;
    // the lengths come from the skeleton at rest, so a bent start does not shorten a leg
    const R = b ? [...b.L.map(l => b.rest[l.th]), ...b.L.map(l => b.rest[l.ar]), t3.clone().set(0, 0.10, 0.02).add(b.rest[b.id.head]), ...b.L.map(l => b.rest[l.fo]), ...b.L.map(l => b.rest[l.ha]), ...b.L.map(l => b.rest[l.sh]), ...b.L.map(l => b.rest[l.ft])] : at;
    this.len = LINK.map(([i, j]) => R[i].distanceTo(R[j]) * s); this.neck = (R[4].distanceTo(R[0])) * s;
    const foot = min(this.p[11].y, this.p[12].y), tall = max(0.4, this.p[4].y - foot), H = 1 / 90;
    this.p.forEach((p, i) => { const h = (p.y - foot) / tall, k = 1 + low * (0.55 - h) * 1.1, side = (i % 2 ? -1 : 1) * (i === 4 ? 0 : 1); this.o[i].x = p.x - (v.x * k + spin * side * v.z * 0.12) * H; this.o[i].z = p.z - (v.z * k - spin * side * v.x * 0.12) * H; this.o[i].y = p.y - (v.y * (1 + low * (h - 0.5) * 0.3)) * H; });
  }
  get x() { return (this.p[0].x + this.p[1].x) / 2; } get y() { return (this.p[0].y + this.p[1].y) / 2; } get z() { return (this.p[0].z + this.p[1].z) / 2; }
  push(vx, vy, vz) { const H = 1 / 90; this.up = max(this.up, vy + 2); this.go = max(this.go, hypot(vx, vz) * 1.15 + 1.5); for (const o of this.o) { o.x -= vx * H; o.y -= vy * H; o.z -= vz * H; } this.awake = true; this.rest = 0; }
  front(out = z3) { x3.subVectors(this.p[0], this.p[1]).add(t3.subVectors(this.p[2], this.p[3])); y3.addVectors(this.p[2], this.p[3]).sub(this.p[0]).sub(this.p[1]); return out.crossVectors(x3, y3).normalize(); }      // which way the belly points
  /* W: { ground(x, z, y), boxes [{minX..maxZ, h}], cars, sea } */
  step(dt, W) {
    this.t += dt; if (!this.awake) return; const H = 1 / 90, n = max(1, min(5, Math.round(dt / H))); let fast = 0; this.hard = 0;
    for (let k = 0; k < n; k++) this.sub(H, W); for (let i = 0; i < 13; i++) fast = max(fast, this.p[i].distanceTo(this.o[i]) / H);
    this.rest = fast < 0.6 ? this.rest + dt : 0; if (this.rest > 0.45 || this.t > 7) this.awake = false;
  }
  sub(H, W) {
    const P = this.p, O = this.o, s = this.size, drag = exp(-0.12 * H), tone = this.hits > 5 ? 0 : max(0, 1 - this.t / 1.1);
    for (let i = 0; i < 13; i++) { const p = P[i], o = O[i]; let vx = (p.x - o.x) * drag, vy = (p.y - o.y) * drag, vz = (p.z - o.z) * drag; const v = hypot(vx, vy, vz), top = 26 * H; if (v > top) { vx *= top / v; vy *= top / v; vz *= top / v; } o.copy(p); p.x += vx; p.y += vy - G * H * H; p.z += vz; }
    // a living body braces itself: the arms come up in front and the knees bend a little for the first moment
    if (tone > 0) { this.front(z3); x3.normalize(); y3.normalize(); const pull = tone * 0.05; for (let n = 0; n < 2; n++) { const sd = n ? -1 : 1, h = P[7 + n], sh = P[2 + n], f = P[11 + n], hp = P[n]; t3.copy(sh).addScaledVector(z3, 0.36 * s).addScaledVector(y3, 0.05 * s).addScaledVector(x3, sd * 0.16 * s); h.addScaledVector(u3.subVectors(t3, h), pull); t3.copy(hp).addScaledVector(y3, -0.62 * s).addScaledVector(z3, (n ? 0.22 : -0.12) * s).addScaledVector(x3, sd * 0.07 * s); f.addScaledVector(u3.subVectors(t3, f), pull * 0.6); } }
    for (let it = 0; it < 7; it++) {
      LINK.forEach(([i, j], k) => this.hold(i, j, this.len[k], 1)); for (const h of [0, 1]) this.hold(4, h, this.neck, 1, true);
      for (let n = 0; n < 2; n++) { this.apart(n, 11 + n, 0.30 * s); this.apart(2 + n, 7 + n, 0.20 * s); this.apart(4, 7 + n, 0.17 * s); this.apart(7 + n, n, 0.15 * s); this.apart(9 + n, 2 + n, 0.30 * s); this.apart(9 + n, 3 - n, 0.30 * s); } this.apart(9, 10, 0.15 * s); this.apart(11, 12, 0.13 * s);
      if (it % 3 === 0) this.joints(); this.solid(W, it === 6);
    }
    // being squeezed between a bumper and the road may bend a body, but never fire it off faster than it was hit
    let mx = 0, my = 0, mz = 0, kg = 0; for (let i = 0; i < 13; i++) { mx += (P[i].x - O[i].x) * KG[i]; my += (P[i].y - O[i].y) * KG[i]; mz += (P[i].z - O[i].z) * KG[i]; kg += KG[i]; }
    mx /= kg; my /= kg; mz /= kg; const m = hypot(mx, mz), over = m > this.go * H ? 1 - this.go * H / m : 0, rise = max(0, my - this.up * H); if (over || rise) for (const o of O) { o.x += mx * over; o.z += mz * over; o.y += rise; }
  }
  hold(i, j, len, k, minOnly) { const a = this.p[i], b = this.p[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (minOnly && d > len * 0.9 && d < len * 1.02) return; const f = (d - len * (minOnly && d < len ? 0.9 : 1)) / d * k / (WT[i] + WT[j]); a.x += dx * f * WT[i]; a.y += dy * f * WT[i]; a.z += dz * f * WT[i]; b.x -= dx * f * WT[j]; b.y -= dy * f * WT[j]; b.z -= dz * f * WT[j]; }
  apart(i, j, len) { const a = this.p[i], b = this.p[j]; if (a.distanceToSquared(b) < len * len) this.hold(i, j, len, 0.8); }
  joints() {      // knees fold forwards, elbows backwards, thighs do not go far behind the back
    const P = this.p; this.front(z3); x3.normalize(); const f = z3, bend = (a, j, b, way, room) => { t3.addVectors(P[a], P[b]).multiplyScalar(0.5); const d = u3.subVectors(P[j], t3).dot(f) * way + room; if (d < 0) { P[j].addScaledVector(f, -d * way * 0.6); P[a].addScaledVector(f, d * way * 0.15); P[b].addScaledVector(f, d * way * 0.3); } };
    for (let n = 0; n < 2; n++) { bend(n, 9 + n, 11 + n, 1, 0.01); bend(2 + n, 5 + n, 7 + n, -1, 0.05); const d = u3.subVectors(P[9 + n], P[n]).dot(f) + 0.12; if (d < 0) { P[9 + n].addScaledVector(f, -d * 0.5); P[n].addScaledVector(f, d * 0.2); } const w = u3.subVectors(P[9 + n], P[n]).dot(x3) * (n ? -1 : 1); if (w < -0.05) P[9 + n].addScaledVector(x3, (n ? 1 : -1) * (w + 0.05) * 0.6); else if (w > 0.26) P[9 + n].addScaledVector(x3, (n ? 1 : -1) * (w - 0.26) * 0.6); }
  }
  solid(W, last) {
    const P = this.p, O = this.o;
    for (let i = 0; i < 13; i++) { const p = P[i], o = O[i], r = RAD[i] * this.size;
      for (const b of W.boxes) { const top = b.h + 0.15; if (p.y - r > top || p.x < b.minX - r || p.x > b.maxX + r || p.z < b.minZ - r || p.z > b.maxZ + r) continue; if (o.y > top - 0.12 && b.h < 90) { this.floor(p, o, top + r, i, last); continue; } const a = p.x - b.minX + r, c = b.maxX + r - p.x, d = p.z - b.minZ + r, e = b.maxZ + r - p.z, m = min(a, c, d, e); if (m === a) p.x -= a; else if (m === c) p.x += c; else if (m === d) p.z -= d; else p.z += e; if (last) { const v = m === a || m === c ? abs(p.x - o.x) : abs(p.z - o.z); this.hard = max(this.hard, v * 30); } }
      for (const c of W.cars) { if (c === this.skip && this.t < 0.7) continue; const fx = Math.sin(c.h), fz = Math.cos(c.h), dx = p.x - c.x, dz = p.z - c.z, f = dx * fx + dz * fz, q = dx * fz - dz * fx, L = c.spec.l / 2 + r, Wd = c.spec.w / 2 + r; if (abs(f) > L || abs(q) > Wd) continue; const k = f / c.spec.l, tall = c.spec.cab === undefined || c.spec.cab > 0.7, up = c.y + (c.spec.bike ? 0.7 : tall ? 1.8 : k > 0.22 ? 0.92 : k < -0.34 ? 1.0 : 1.42) + r; if (p.y > up) continue;      // the shape of a car from the side: bonnet, cabin, boot
        const over = up - p.y, ex = L - abs(f), ez = Wd - abs(q), mv = 1 / 90 / 7; if (over < min(ex, ez) + 0.12 && !tall) { this.floor(p, o, up, i, last, c); } else if (ex < ez * 1.6 || (c.speed > 4 && k > 0.25)) { const w = Math.sign(f) * ex; p.x += fx * w + c.vx * mv * 0.4; p.z += fz * w + c.vz * mv * 0.4; } else { const w = Math.sign(q) * ez; p.x += fz * w; p.z -= fx * w; } }
      const g = W.ground(p.x, p.z, o.y) + r; if (p.y < g) this.floor(p, o, g, i, last); }
  }
  floor(p, o, y, i, last, on) {      // stands on something: no deeper, a small bounce, and it drags
    if (on && y > p.y) o.y += (y - p.y) * 0.88;      // being lifted onto a bonnet is a shove, not a catapult
    const down = o.y - p.y; p.y = y; if (!last) return; const v = down * 90; if (v > 2) { this.hard = max(this.hard, v); this.hits++; } o.y = y + (v > 3 ? -down * 0.16 : 0); const mu = i > 10 || i === 7 || i === 8 ? 0.20 : 0.10, cx = on ? on.vx / 90 : 0, cz = on ? on.vz / 90 : 0, k = on ? 0.06 : mu; o.x += (p.x - cx - o.x) * k; o.z += (p.z - cz - o.z) * k;
  }
}
/* where to stand up from here: lying on the front you push up with your hands, on the back you sit up first */
export function riseFrom(f) { const front = f.front().y < 0, hx = (f.p[2].x + f.p[3].x) / 2 - f.x, hz = (f.p[2].z + f.p[3].z) / 2 - f.z, h = Math.atan2(front ? hx : -hx, front ? hz : -hz), k = front ? 0.10 : 0.32; return { front, h, x: f.x + Math.sin(h) * k, z: f.z + Math.cos(h) * k }; }
