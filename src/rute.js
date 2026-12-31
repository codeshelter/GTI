/* The way there: a map of every street in the game, the shortest way along it, and a line of arrows on the road that shows it. */
import * as THREE from 'three';
const { hypot, floor, min, max, abs, sin, cos, atan2 } = Math, V3 = THREE.Vector3;

/* nets: [{ key, inside(x, z), lines() -> [[[x, z], ...], ...], links [[x0, z0, x1, z1]] }]; a net is only read when somebody walks into it */
export function createRute({ scene, ground, nets, small }) {
  const J = 4.5, CELL = 40, self = { path: null, len: 0 }, made = new Map();
  function build(net) {
    const N = { x: [], z: [], e: [] }, near = new Map(), wide = new Map(), put = (m, c, x, z, i) => { const k = floor(x / c) * 100003 + floor(z / c); (m.get(k) || m.set(k, []).get(k)).push(i); };
    const find = (m, c, x, z, r, ok = () => true) => { let b = -1, bd = r; const n = Math.ceil(r / c), cx = floor(x / c), cz = floor(z / c); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const k of m.get((cx + i) * 100003 + cz + j) || []) { const d = hypot(N.x[k] - x, N.z[k] - z); if (d < bd && ok(k)) { bd = d; b = k; } } return b; };
    const node = (x, z) => { let i = find(near, J, x, z, J); if (i < 0) { i = N.x.length; N.x.push(x); N.z.push(z); N.e.push([]); put(near, J, x, z, i); put(wide, CELL, x, z, i); } return i; };
    const link = (a, b) => { if (a !== b && a >= 0 && b >= 0 && !N.e[a].includes(b)) { N.e[a].push(b); N.e[b].push(a); } };
    for (const p of net.lines()) { let last = -1; for (let i = 0; i < p.length; i++) { const [x, z] = p[i]; if (last >= 0) { const [px, pz] = p[i - 1], n = Math.ceil(hypot(x - px, z - pz) / 30); for (let k = 1; k < n; k++) { const m = node(px + (x - px) * k / n, pz + (z - pz) * k / n); link(last, m); last = m; } } const m = node(x, z); link(last, m); last = m; } }
    for (let i = 0; i < N.x.length; i++) if (N.e[i].length === 1) link(i, find(wide, CELL, N.x[i], N.z[i], 17, k => k !== i && !N.e[i].includes(k)));      // a street that stops just short of another one
    for (const [a, b, c, d] of net.links || []) { const l = hypot(c - a, d - b) || 1; link(find(wide, CELL, a, b, 60), find(wide, CELL, c, d, 200, k => ((N.x[k] - a) * (c - a) + (N.z[k] - b) * (d - b)) / l > 6)); }      // over a bridge
    // streets that hang loose are tied to the nearest other street; what stays loose is not used
    const parts = () => { const of = new Int32Array(N.x.length).fill(-1), size = []; for (let i = 0; i < of.length; i++) { if (of[i] >= 0) continue; const c = size.length, q = [i]; of[i] = c; size.push(0); while (q.length) { const u = q.pop(); size[c]++; for (const v of N.e[u]) if (of[v] < 0) { of[v] = c; q.push(v); } } } return { of, size, main: size.indexOf(max(...size)) }; };
    let q = parts(); for (let round = 0; round < 3 && q.size.length > 1; round++) { const best = q.size.map(() => null); for (let i = 0; i < N.x.length; i++) { const c = q.of[i]; if (c === q.main) continue; const k = find(wide, CELL, N.x[i], N.z[i], best[c] ? best[c][2] : 60, k => q.of[k] !== c); if (k >= 0) best[c] = [i, k, hypot(N.x[i] - N.x[k], N.z[i] - N.z[k])]; } for (const b of best) if (b) link(b[0], b[1]); q = parts(); }
    N.loose = q.size.length - 1; N.near = (x, z) => { for (const r of [80, 420]) { const k = find(wide, CELL, x, z, r, k => q.of[k] === q.main); if (k >= 0) return k; } return -1; }; return N;
  }
  const netAt = (x, z) => { const n = nets.find(n => n.inside(x, z)); if (!n) return null; if (!made.has(n.key)) made.set(n.key, build(n)); return made.get(n.key); };
  /** the way from a to b: a list of [x, z], or null when no street joins them */
  self.find = (ax, az, bx, bz) => {
    const na = nets.find(n => n.inside(ax, az)), nb = nets.find(n => n.inside(bx, bz)); if (!na || na !== nb) return null; if (hypot(ax - bx, az - bz) < 26) return [[ax, az], [bx, bz]]; const N = netAt(ax, az), s = N.near(ax, az), t = N.near(bx, bz); if (s < 0 || t < 0) return null;
    const g = new Map([[s, 0]]), from = new Map(), heap = [[0, s]], up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, down = i => { for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } }, shut = new Set();
    while (heap.length) { const [, u] = heap[0], z = heap.pop(); if (heap.length) { heap[0] = z; down(0); } if (u === t) break; if (shut.has(u)) continue; shut.add(u); for (const v of N.e[u]) { const d = g.get(u) + hypot(N.x[u] - N.x[v], N.z[u] - N.z[v]); if (d < (g.get(v) ?? 1e9)) { g.set(v, d); from.set(v, u); heap.push([d + hypot(N.x[v] - N.x[t], N.z[v] - N.z[t]), v]); up(heap.length - 1); } } }
    if (s !== t && !from.has(t)) return null; const P = [[bx, bz]]; for (let u = t; u !== undefined; u = from.get(u)) P.push([N.x[u], N.z[u]]); P.push([ax, az]); return P.reverse();
  };

  /* the arrows */
  const n = small ? 16 : 26, GAP = 6.5, sh = new THREE.Shape([[0, 0.75], [0.8, -0.35], [0.8, -0.85], [0, 0.15], [-0.8, -0.85], [-0.8, -0.35]].map(p => new THREE.Vector2(...p))), geo = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).rotateY(Math.PI);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new V3(0, 1, 0), P0 = new V3(), S0 = new V3(), C0 = new THREE.Color(), C1 = new THREE.Color();
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; for (let i = 0; i < n; i++) mesh.setColorAt(i, C1.set(0)); scene.add(mesh); let clock = 0, wait = 0, goal = null;
  const trim = (x, z) => { const p = self.path; let b = 0, bd = 1e9, bt = 0; for (let i = 0; i < min(p.length - 1, 14); i++) { const [ax, az] = p[i], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, l = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = hypot(ax + dx * t - x, az + dz * t - z); if (d < bd - 0.5) { bd = d; b = i; bt = t; } } if (p.length > 1) { const [ax, az] = p[b], q = p[b + 1]; p.splice(0, b + 1, [ax + (q[0] - ax) * bt, az + (q[1] - az) * bt]); } return bd; };
  self.clear = () => { self.path = null; goal = null; mesh.visible = false; };
  /** keeps the line fresh: from the player to { x, z }, in a colour; show: draw the arrows on the road */
  self.update = (dt, x, z, to, color, show, bright = 1) => {
    clock += dt; wait -= dt; if (!to) { if (self.path || mesh.visible) self.clear(); return; }
    const moved = !goal || hypot(goal.x - to.x, goal.z - to.z) > 12; let off = 0; if (self.path && !moved) off = trim(x, z); if (moved || (wait <= 0 && (off > 14 || !self.path))) { goal = { x: to.x, z: to.z }; wait = 1.5; self.path = self.find(x, z, to.x, to.z); if (self.path) trim(x, z); }
    const p = self.path; self.len = 0; if (p) { p[p.length - 1] = [to.x, to.z]; self.len = hypot(p[0][0] - x, p[0][1] - z); for (let i = 1; i < p.length; i++) self.len += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); }
    mesh.visible = !!(p && show && self.len > 9); if (!mesh.visible) return; C0.set(color); let i = 0, run = 0, k = 0; const slide = (clock * 5) % GAP, end = min(self.len - 5, n * GAP);
    for (let at = 4 + slide; at < end && k < n; at += GAP) { while (i < p.length - 2 && run + hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) < at) { run += hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); i++; } const [ax, az] = p[i], [bx, bz] = p[i + 1], l = hypot(bx - ax, bz - az) || 1, t = (at - run) / l; if (t > 1) break; const px = ax + (bx - ax) * t, pz = az + (bz - az) * t, h = atan2(bx - ax, bz - az), fade = min(1, (at - 3) / 6, (end - at) / 30 + 0.25);
      const lx = cos(h) * 1.5, lz = -sin(h) * 1.5, e = 1.6, y = ground(px + lx, pz + lz), y1 = ground(px + lx + sin(h) * e, pz + lz + cos(h) * e); Q.setFromAxisAngle(UP, h); mesh.setMatrixAt(k, M.compose(P0.set(px + lx, max(y, y1) + 0.1, pz + lz), Q, S0.setScalar(max(0.01, min(1, fade)) * 1.25))); mesh.setColorAt(k, C1.copy(C0).multiplyScalar(bright)); k++; }
    mesh.count = k; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  };
  self.mesh = mesh; self.nodes = (x, z) => netAt(x, z)?.x.length || 0; void abs;
  return self;
}
