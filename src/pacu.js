/* Two things the wild missions share: the beat bar (drums run towards a ring, hit them when they are in it) and the racing longboat with its crew.
   The crew are the same detailed people as everybody else: each one is bent into three poses of one paddle stroke, and the whole boat then moves between those three. */
import * as THREE from 'three';
import * as M from './barang.js';
import { kit } from './benda.js';
import { Body, bodyMaterial } from './people.js';
const { abs, floor } = Math, V3 = THREE.Vector3, ease = x => x * x * (3 - 2 * x);

/* ------------------------------------------------------------------ the beat bar */
export function createIrama(sfx, words = t => t) {
  const RING = 17, LOOK = 1.9, e = document.createElement('div'), self = { on: false, hits: 0, perfect: 0, miss: 0, total: 0, t: 0 }; e.className = 'hud'; e.id = 'irama'; e.hidden = true;
  e.innerHTML = '<p></p><div><b></b>' + '<i></i>'.repeat(9) + '</div><em></em>'; document.body.appendChild(e); const [head, lane, word] = e.children, ring = lane.firstChild, dots = [...lane.querySelectorAll('i')];
  let notes = [], next = 0, made = 0, want = false, o = {}, flash = 0; const say = (t, hex) => { word.textContent = t; word.style.color = hex; flash = 0.45; };
  e.addEventListener('pointerdown', ev => { ev.preventDefault(); want = true; });
  /** o: bpm(t, made) beats a minute, n how many (endless when left out), text */
  self.start = opts => { o = { n: Infinity, ...opts }; Object.assign(self, { on: true, hits: 0, perfect: 0, miss: 0, total: 0, t: 0, last: -9, gap: 1 }); notes = []; next = opts.lead ?? 2.2; made = 0; want = false; head.innerHTML = words(opts.text || 'Press <b>E</b> when a drum is in the ring') + (document.body.classList.contains('phone') ? ' or tap here' : ''); say('', '#fff'); e.hidden = false; };
  self.stop = () => { self.on = false; e.hidden = true; notes = []; };
  self.press = () => { if (!self.on) return false; want = true; return true; };
  /** the note that is nearest to the ring, in seconds from now */
  self.due = () => { const q = notes.find(n => !n.done); return q ? q.at - self.t : 9; };
  /** one frame; gives what happened: { beat, hit: 0 | 1 | 2, miss, done } */
  self.step = dt => {
    const r = { beat: false, hit: 0, miss: 0, done: false }; if (!self.on) return r; const t = self.t += dt;
    while (next < t + LOOK && made < o.n) { notes.push({ at: next }); made++; next += 60 / (typeof o.bpm === 'function' ? o.bpm(next, made) : o.bpm); }
    if (want) { want = false; const q = notes.find(n => !n.done && abs(n.at - t) < 0.27); if (q) { const d = abs(q.at - t); q.done = true; self.total++; self.hits++; r.hit = d < 0.13 ? 2 : 1; if (d < 0.13) self.perfect++; say(d < 0.13 ? 'PAS!' : q.at > t ? 'a bit early' : 'a bit late', d < 0.13 ? '#9dff5a' : '#ffd23f'); } else if (notes.length && self.due() < 1.2) { r.miss = 1; self.miss++; say('too early', '#ff6b81'); } }
    for (const q of notes) { if (!q.beat && t >= q.at) { q.beat = true; r.beat = true; self.gap = q.at - self.last < 3 ? q.at - self.last : 1; self.last = q.at; sfx.kick(o.loud || 0.5); } if (!q.done && t > q.at + 0.27) { q.done = true; self.total++; self.miss++; r.miss = 1; say('missed', '#ff6b81'); } } notes = notes.filter(q => t < q.at + 0.3);
    dots.forEach((d, k) => { const q = notes[k]; d.style.opacity = q && !q.done ? 1 : 0; if (q) d.style.left = RING + (q.at - t) / LOOK * (100 - RING) + '%'; }); flash -= dt; word.style.opacity = flash > 0 ? 1 : 0; ring.className = self.due() < 0.13 && self.due() > -0.13 ? 'now' : '';
    r.done = made >= o.n && !notes.length; return r;
  };
  return self;
}

/* ------------------------------------------------------------------ one paddle stroke: how somebody sits who paddles on side s (1 left, -1 right) */
const POSES = [
  { lean: 0.55, low: [0.45, 0.62, 0.50], top: [0.18, 1.12, 0.42] },      // the blade goes in, far in front
  { lean: -0.04, low: [0.45, 0.58, 0.05], top: [0.16, 1.10, 0.22] },     // pulled through
  { lean: 0.20, low: [0.50, 0.80, 0.28], top: [0.02, 1.08, 0.30] },      // out of the water, back to the front
];
const SEAT = 0.375, side = (p, s) => [p[0] * s, p[1], p[2]];
/** the skin of somebody in one pose, worked out once: places and directions of every point */
function pose(lib, lod, p, s) {
  const b = new Body(lib, null), low = side(p.low, s), top = side(p.top, s); b.solve({ dt: 0, v: 0, mode: 'ride', seat: [SEAT, 0], hands: s > 0 ? [low, top] : [top, low], feet: [[0.09 - s * 0.05, -0.17, 0.44], [-0.09 - s * 0.05, -0.17, 0.40]], lean: p.lean });
  const g = lib.lod[lod], P = g.attributes.position, N = g.attributes.normal, J = g.attributes.skinIndex, W = g.attributes.skinWeight, B = b.skeleton.boneMatrices, n = P.count, out = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = N.getX(i), v = N.getY(i), w = N.getZ(i); let all = 0; for (let k = 0; k < 4; k++) { const q = W.getComponent(i, k); if (!q) continue; all += q; const m = J.getComponent(i, k) * 16; for (let r = 0; r < 3; r++) { out[i * 3 + r] += q * (B[m + r] * x + B[m + 4 + r] * y + B[m + 8 + r] * z + B[m + 12 + r]); nor[i * 3 + r] += q * (B[m + r] * u + B[m + 4 + r] * v + B[m + 8 + r] * w); } } if (all) for (let r = 0; r < 3; r++) out[i * 3 + r] /= all; }
  b.skeleton.dispose(); return { P: out, N: nor, g };
}
/** the same when the body files are missing: a plain figure made with the workbench */
function plain(p, s, hex) {
  const q = kit(), low = side(p.low, s), top = side(p.top, s), z = p.lean * 0.5, sh = [0, 0.9 - abs(p.lean) * 0.12, z]; q.bar([0, SEAT - 0.05, 0], sh, 0.17, hex, 'kain', 10, 0.19).ball(sh[0], sh[1] + 0.27, sh[2] + 0.04, 0.11, '#9a6a44', 'polos').ball(sh[0], sh[1] + 0.32, sh[2] + 0.02, 0.11, '#17110c', 'polos');
  for (const [k, to] of [[s, low], [-s, top]]) q.bar([k * 0.18, sh[1], sh[2]], to, 0.05, '#9a6a44', 'polos', 6, 0.035); for (const k of [-1, 1]) q.bar([k * 0.1, SEAT, 0], [k * 0.13, 0.35, 0.42], 0.08, '#22252c', 'kain', 8).bar([k * 0.13, 0.35, 0.42], [k * 0.13, -0.16, 0.44], 0.06, '#22252c', 'kain', 8); const g = q.geo(); return { P: g.attributes.position.array, N: g.attributes.normal.array, g };
}
/** one mesh for everybody of the same kind: the first pose, and how far each point goes to the other two */
function merge(list) {
  const nv = list.reduce((s, r) => s + r.set[0].P.length / 3, 0), ni = list.reduce((s, r) => s + r.set[0].g.index.count, 0), P = [0, 1, 2].map(() => new Float32Array(nv * 3)), N = [0, 1, 2].map(() => new Float32Array(nv * 3)), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), g = new THREE.BufferGeometry(), src = list[0].set[0].g, extra = Object.keys(src.attributes).filter(k => !/^(position|normal|skin)/.test(k)), E = extra.map(k => { const a = src.attributes[k]; return new a.array.constructor(nv * a.itemSize); });
  let v = 0, at = 0; for (const { set, x, z } of list) { const n = set[0].P.length / 3, s = set[0].g; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const j = (v + i) * 3 + c, q = set[k].P[i * 3 + c] + (c === 0 ? x : c === 2 ? z : 0); P[k][j] = k ? q - P[0][j] : q; N[k][j] = k ? set[k].N[i * 3 + c] - N[0][j] : set[k].N[i * 3 + c]; } extra.forEach((k, e) => E[e].set(s.attributes[k].array, v * s.attributes[k].itemSize)); const J = s.index.array; for (let i = 0; i < J.length; i++) I[at + i] = J[i] + v; at += J.length; v += n; }
  g.setAttribute('position', new THREE.BufferAttribute(P[0], 3)); g.setAttribute('normal', new THREE.BufferAttribute(N[0], 3)); extra.forEach((k, e) => { const a = src.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(E[e], a.itemSize, a.normalized)); }); g.setIndex(new THREE.BufferAttribute(I, 1)); g.morphTargetsRelative = true; g.morphAttributes.position = [1, 2].map(k => new THREE.BufferAttribute(P[k], 3)); g.morphAttributes.normal = [1, 2].map(k => new THREE.BufferAttribute(N[k], 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 1; return g;
}

const TEAM = ['raka', 'wayan', 'joko', 'yosua'];
/** 24 people in a jalur. to: the boat's body; row(f) moves them, f = how far the stroke is (0 the blades go in, 1 the next time) */
export async function createCrew({ people, mesh, to, shirt, pants = 0x1c1f26, blade, fine }) {
  const libs = (await Promise.all(TEAM.map(k => (people.state === 'ready' || people.state === 'loading' ? people.need(k) : Promise.reject()).catch(() => null)))), rows = []; for (let r = 0; r < 12; r++) for (const s of [1, -1]) rows.push({ s, x: s * (abs(r - 6) > 4 ? 0.26 : 0.3), z: (r - 6) * 1.55, k: (r * 2 + (s > 0 ? 0 : 1) + floor(r / 2)) % TEAM.length });
  const group = new THREE.Group(), all = []; group.name = 'crew';
  TEAM.forEach((kind, k) => { const lib = libs[k], mine = rows.filter(r => r.k === k), sets = {}; for (const s of [1, -1]) sets[s] = POSES.map(p => lib ? pose(lib, fine ? 1 : 2, p, s) : plain(p, s, shirt)); const g = merge(mine.map(r => ({ set: sets[r.s], x: r.x, z: r.z }))); let m; if (lib) { const mat = bodyMaterial(lib); people.tint(mat, kind, { shirt, pants, skin: 0.9 + k * 0.05 }); m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; } else m = mesh(g, true); m.morphTargetInfluences = [0, 0]; m.userData.mat = m.material; group.add(m); all.push(m); });
  const pad = new THREE.InstancedMesh(M.dayung(blade), mesh(M.dayung(blade), true).material, rows.length), m4 = new THREE.Matrix4(), up = new V3(), low = new V3(), y = new V3(), x = new V3(), z = new V3(); pad.castShadow = true; pad.frustumCulled = false; pad.userData.mat = pad.material; group.add(pad); to.add(group);
  const self = { group, people: libs.filter(Boolean).length }; self.row = f => {
    f -= floor(f); const pull = f < 0.42 ? ease(f / 0.42) : f < 0.62 ? 1 - ease((f - 0.42) / 0.2) : 0, back = f < 0.42 ? 0 : f < 0.62 ? ease((f - 0.42) / 0.2) : 1 - ease((f - 0.62) / 0.38), w = [1 - pull - back, pull, back]; for (const m of all) { m.morphTargetInfluences[0] = pull; m.morphTargetInfluences[1] = back; }
    rows.forEach((r, i) => { up.set(0, 0, 0); low.set(0, 0, 0); POSES.forEach((p, k) => { up.x += p.top[0] * r.s * w[k]; up.y += p.top[1] * w[k]; up.z += p.top[2] * w[k]; low.x += p.low[0] * r.s * w[k]; low.y += p.low[1] * w[k]; low.z += p.low[2] * w[k]; }); y.subVectors(up, low).normalize(); z.set(0, 0, 1).addScaledVector(y, -y.z).normalize(); x.crossVectors(y, z); low.addScaledVector(y, -0.1); pad.setMatrixAt(i, m4.makeBasis(x, y, z).setPosition(low.x + r.x, low.y, low.z + r.z)); }); pad.instanceMatrix.needsUpdate = true; self.wet = f > 0.02 && f < 0.4; };
  self.row(0); self.drop = () => { group.removeFromParent(); for (const m of all) { m.geometry.dispose(); } }; return self;
}
