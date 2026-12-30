# Vehicle modelling kit. Own frame: x = right/left, s = forward, z = up (metres). Bodies are fields (below 0 = inside) turned into smooth skins and then cut.
import numpy as np, bpy, math, os
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator, CubicSpline
A = np.asarray
def rmax(a, b, r): return np.minimum(np.maximum(a, b), -r) + np.hypot(np.maximum(a + r, 0), np.maximum(b + r, 0))
def rmin(a, b, r): return -rmax(-a, -b, r)
def spl(xs, ys, smooth=True):
    f = (CubicSpline(xs, ys, bc_type='natural') if smooth == 2 else PchipInterpolator(xs, ys)); lo, hi = xs[0], xs[-1]; return lambda t: f(np.clip(t, lo, hi))
def step(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def poly(px, py, pts, r=0.0):      # signed distance to a rounded polygon (negative inside)
    P = A(pts, float)
    if r:      # shrink by r first
        area = 0.5 * np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]); P = P if area > 0 else P[::-1]; n = len(P); Q = []
        for i in range(n):
            a, b, c = P[i - 1], P[i], P[(i + 1) % n]; u = (b - a) / np.linalg.norm(b - a); v = (c - b) / np.linalg.norm(c - b); n1 = A([-u[1], u[0]]); n2 = A([-v[1], v[0]]); k = 1 + n1 @ n2; Q.append(b + (n1 + n2) / k * r)
        P = A(Q)
    d = np.full(np.broadcast(px, py).shape, 1e9); ins = np.zeros(d.shape, bool)
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]; e = b - a; wx, wy = px - a[0], py - a[1]; t = np.clip((wx * e[0] + wy * e[1]) / (e @ e), 0, 1); d = np.minimum(d, (wx - e[0] * t) ** 2 + (wy - e[1] * t) ** 2)
        c = (a[1] > py) != (b[1] > py)
        with np.errstate(divide='ignore', invalid='ignore'): ins ^= c & (px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
    return np.where(ins, -1, 1) * np.sqrt(d) - r
def line(px, py, pts):      # distance to an open polyline
    d = np.full(np.broadcast(px, py).shape, 1e9); P = A(pts, float)
    for a, b in zip(P[:-1], P[1:]): e = b - a; wx, wy = px - a[0], py - a[1]; t = np.clip((wx * e[0] + wy * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(wx - e[0] * t, wy - e[1] * t))
    return d
def curve(pts, n=60, closed=False):      # smooth line through points
    P = A(pts, float); 
    if closed: P = np.vstack([P, P[:1]])
    t = np.r_[0, np.cumsum(np.maximum(1e-6, np.linalg.norm(np.diff(P, axis=0), axis=1)) ** 0.5)]; return CubicSpline(t, P, bc_type='periodic' if closed else 'natural')(np.linspace(0, t[-1], n))

def pairs(E):
    lo, hi = np.minimum(E[:, 0], E[:, 1]).astype(np.int64), np.maximum(E[:, 0], E[:, 1]).astype(np.int64); k, inv = np.unique((lo << 32) | hi, return_inverse=True); return np.c_[k >> 32, k & 0xffffffff], inv.ravel()

class Skin:      # triangles; f(x,s,z) is the field they lie on
    def __init__(s, V, F, f=None): s.V, s.F, s.f = V, F, f
    def grad(s, V=None, e=1.5e-3):
        V = s.V if V is None else V; g = np.empty_like(V)
        for i in range(3): a = V.copy(); b = V.copy(); a[:, i] += e; b[:, i] -= e; g[:, i] = (s.f(*a.T) - s.f(*b.T)) / (2 * e)
        return g
    def normals(s):
        g = s.grad(); return g / np.maximum(1e-9, np.linalg.norm(g, axis=1))[:, None]
    def tidy(s):
        u, i = np.unique(s.F, return_inverse=True); return Skin(s.V[u], i.reshape(-1, 3), s.f)
    def refine(s, fn, w=0.0, tiny=.0025):      # split triangles along the line where fn = 0 until they are small
        sk = s
        for _ in range(4):
            V, F = sk.V, sk.F; d = np.abs(fn(*V.T)); E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); L = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1); n = len(F); tl = np.maximum(np.maximum(L[:n], L[n:2 * n]), L[2 * n:]); hot = (d[F].min(1) < tl * .8 + w) & (tl > tiny * 2)
            if not hot.any(): break
            ue, inv = pairs(E); inv = inv.reshape(3, n).T; mark = np.zeros(len(ue), bool); mark[inv[hot].ravel()] = True; ids = np.full(len(ue), -1); ids[mark] = np.arange(mark.sum()) + len(V); M = (V[ue[mark, 0]] + V[ue[mark, 1]]) / 2
            if sk.f is not None:
                q = Skin(M, None, sk.f); g = q.grad(); M = M - np.clip(sk.f(*M.T) / np.maximum(.2, (g ** 2).sum(1)), -.002, .002)[:, None] * g
            m = ids[inv]; k = (m >= 0).sum(1); out = [F[k == 0]]; t, e = F[k == 3], m[k == 3]; out += [np.c_[t[:, 0], e[:, 0], e[:, 2]], np.c_[t[:, 1], e[:, 1], e[:, 0]], np.c_[t[:, 2], e[:, 2], e[:, 1]], e]
            for q in (1, 2):
                t, e = F[k == q], m[k == q]
                if not len(t): continue
                j = (e >= 0).argmax(1) if q == 1 else (e < 0).argmax(1); i = np.arange(len(t)); a, b, c = t[i, j], t[i, (j + 1) % 3], t[i, (j + 2) % 3]
                if q == 1: x = e[i, j]; out += [np.c_[a, x, c], np.c_[x, b, c]]
                else: y, z = e[i, (j + 1) % 3], e[i, (j + 2) % 3]; out += [np.c_[a, b, y], np.c_[a, y, z], np.c_[z, y, c]]      # edge ab whole; bc and ca split
            sk = Skin(np.vstack([V, M]), np.vstack(out), sk.f)
        if os.environ.get('LOG'): print('refine', len(s.F), '->', len(sk.F))
        return sk
    def cut(s, d):
        if callable(d) and len(s.F): s = s.refine(d)
        return s._cut(d)
    def _cut(s, d):      # d: values at the points or a function of (x,s,z); returns (part with d>0, part with d<0)
        d = d(*s.V.T) if callable(d) else d; d = np.where(np.abs(d) < 1e-6, 1e-6, d); pos = d > 0; p = pos[s.F]; k = p.sum(1); keep, drop = s.F[k == 3], s.F[k == 0]; m = (k == 1) | (k == 2)
        if not m.any(): return Skin(s.V, keep, s.f).tidy(), Skin(s.V, drop, s.f).tidy()
        T = s.F[m]; pp = p[m]; lone_pos = k[m] == 1; lone = np.where(lone_pos, pp.argmax(1), (~pp).argmax(1)); r = np.arange(len(T)); a, b, c = T[r, lone], T[r, (lone + 1) % 3], T[r, (lone + 2) % 3]
        ue, inv = pairs(np.concatenate([np.c_[a, b], np.c_[a, c]])); da, db = d[ue[:, 0]], d[ue[:, 1]]; t = (da / (da - db))[:, None]; NV = s.V[ue[:, 0]] * (1 - t) + s.V[ue[:, 1]] * t; e1, e2 = inv[:len(T)] + len(s.V), inv[len(T):] + len(s.V)
        one, two = np.c_[a, e1, e2], np.concatenate([np.c_[e1, b, c], np.c_[e1, c, e2]]); l2 = np.r_[lone_pos, lone_pos]; V = np.vstack([s.V, NV])
        return Skin(V, np.vstack([keep, one[lone_pos], two[~l2]]), s.f).tidy(), Skin(V, np.vstack([drop, one[~lone_pos], two[l2]]), s.f).tidy()
    def rim(s):      # open edges, in face order
        E = np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]); k = np.sort(E, 1) @ A([1 << 32, 1]); _, i, n = np.unique(k, return_index=True, return_counts=True); return E[i[n == 1]]
    def off(s, h): return Skin(s.V + s.normals() * h, s.F, s.f)
    def other(s): f = s.f; return Skin(s.V * [-1, 1, 1], s.F[:, ::-1], (lambda x, s, z: f(-x, s, z)) if f else None)
    def move(s, dx=0, ds=0, dz=0): f = s.f; return Skin(s.V + [dx, ds, dz], s.F, (lambda x, s, z: f(x - dx, s - ds, z - dz)) if f else None)
    def flip(s): return Skin(s.V, s.F[:, ::-1], s.f)
    def skirt(s, depth, where=None, dirn=None, steps=1):      # walls going in from the open edges
        E = s.rim()
        if where is None: where = lambda x, s, z: x > -9
        if True: w = where(*s.V.T); E = E[w[E[:, 0]] & w[E[:, 1]]]
        if len(E): m = np.abs(s.V[:, 0]) < 1e-4; E = E[~(m[E[:, 0]] & m[E[:, 1]])]      # not along the middle, where both halves meet
        if not len(E): return Skin(np.zeros((0, 3)), np.zeros((0, 3), int))
        u, i = np.unique(E, return_inverse=True); i = i.reshape(-1, 2); n = len(u); D = -Skin(s.V[u], None, s.f).normals() if dirn is None else np.broadcast_to(dirn, (n, 3)) if not callable(dirn) else dirn(s.V[u]); W = np.vstack([s.V[u], s.V[u] + D * depth]); a, b = i.T; return Skin(W, np.vstack([np.c_[b, a, a + n], np.c_[b, a + n, b + n]]))
def front_of(f, x, z, a=2.6, b=0.0, n=400):      # where the skin is, coming from the front (or from behind if a < b)
    t = np.linspace(a, b, n); v = f(np.full(n, float(x)), t, np.full(n, float(z))); i = int(np.argmax(v < 0)); return float(t[i - 1] + (t[i] - t[i - 1]) * v[i - 1] / (v[i - 1] - v[i]))
def solid(f, lo, hi, h, newton=4):
    ax = [np.arange(l, u + h, h) for l, u in zip(lo, hi)]; vol = np.broadcast_to(f(ax[0][:, None, None], ax[1][None, :, None], ax[2][None, None, :]), [len(a) for a in ax]).astype(np.float32); V, F, _, _ = marching_cubes(vol, 0.0); V = V * h + A(lo); sk = Skin(V.astype(float), F[:, ::-1].astype(int), f)
    for _ in range(newton): g = sk.grad(); q = f(*sk.V.T) / np.maximum(0.2, (g ** 2).sum(1)); sk.V -= np.clip(q, -h / 2, h / 2)[:, None] * g
    a, b, c = (sk.V[sk.F[:, i]] for i in range(3)); n = np.cross(b - a, c - a)
    if (n * sk.normals()[sk.F[:, 0]]).sum() < 0: sk.F = sk.F[:, ::-1]
    return sk

# ---------- into Blender ----------
MATS = {}
def mat(name, col=(0.5, 0.5, 0.5), rough=0.5, metal=0.0, coat=0.0, emit=0, trans=0, alpha=1, bump=None, dirt=0.0, sheen=0, tex=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; c = tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in col[:3]) + (1,); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.03
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if tex: t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); l.new(t.outputs['Color'], b.inputs['Base Color']); l.new(t.outputs['Alpha'], b.inputs['Alpha'])
    if trans:      # thin glass
        o = n['Material Output']; t = n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = c; g = n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = rough; fr = n.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; x = n.new('ShaderNodeMixShader'); l.new(fr.outputs[0], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(g.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0]); MATS[name] = m; return m
    if dirt or bump:
        tc = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); l.new(tc.outputs['Object'], no.inputs['Vector'])
    if dirt:      # dust gathers low down and in patches
        no.inputs['Scale'].default_value = 3.5; no.inputs['Detail'].default_value = 9; no.inputs['Roughness'].default_value = 0.68; sx = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sx.inputs[0]); mr = n.new('ShaderNodeMapRange'); l.new(sx.outputs['Z'], mr.inputs[0]); mr.inputs[1].default_value = 0.12; mr.inputs[2].default_value = 0.75; mr.inputs[3].default_value = 1.0; mr.inputs[4].default_value = 0.22; mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(mr.outputs[0], mu.inputs[0]); r2 = n.new('ShaderNodeMapRange'); l.new(no.outputs[0], r2.inputs[0]); r2.inputs[1].default_value = 0.38; r2.inputs[2].default_value = 0.72; r2.inputs[4].default_value = dirt; l.new(r2.outputs[0], mu.inputs[1])
        mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(mu.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = c; mx.inputs[7].default_value = (0.19, 0.145, 0.10, 1); l.new(mx.outputs[2], b.inputs['Base Color']); ro = n.new('ShaderNodeMapRange'); l.new(mu.outputs[0], ro.inputs[0]); ro.inputs[3].default_value = rough; ro.inputs[4].default_value = 0.85; l.new(ro.outputs[0], b.inputs['Roughness'])
        if coat: co = n.new('ShaderNodeMapRange'); l.new(mu.outputs[0], co.inputs[0]); co.inputs[2].default_value = 0.6; co.inputs[3].default_value = coat; co.inputs[4].default_value = 0; l.new(co.outputs[0], b.inputs['Coat Weight'])
    if bump: nb = n.new('ShaderNodeTexNoise'); l.new(tc.outputs['Object'], nb.inputs['Vector']); nb.inputs['Scale'].default_value = bump[0]; bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump[1]; bu.inputs['Distance'].default_value = 0.002; l.new(nb.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
    MATS[name] = m; return m
ROOT = [None]
def put(name, V, F, m, N=None, smooth=True, mirror=False, uv=None):
    V = A(V, float); 
    if not len(F): return None
    if mirror: k = len(V); W = V * [-1, 1, 1]; F = [*map(tuple, F)] + [tuple(i + k for i in f[::-1]) for f in F] if not isinstance(F, np.ndarray) else np.vstack([F, F[:, ::-1] + k]); V = np.vstack([V, W]); N = None if N is None else np.vstack([N, N * [-1, 1, 1]])
    me = bpy.data.meshes.new(name); P = V * [1, -1, 1]; me.from_pydata(P.tolist(), [], [f[::-1] for f in (F.tolist() if isinstance(F, np.ndarray) else F)]); me.materials.append(MATS[m] if isinstance(m, str) else m); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); me.update()
    if uv is not None: L = me.uv_layers.new(); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); u = np.vstack([uv, uv]) if mirror else A(uv, float); L.data.foreach_set('uv', u[vi].ravel())
    if N is not None: me.normals_split_custom_set_from_vertices((N * [1, -1, 1]).tolist())
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = ROOT[0]; return o
def skin(name, sk, m, mirror=True, inward=False): N = sk.normals() if sk.f and len(sk.V) else None; return put(name, sk.V, sk.F, m, N, mirror=mirror)
def walls(name, sk, m, mirror=True): return put(name, sk.V, sk.F, m, smooth=False, mirror=mirror)
def tube(name, pts, r, m, n=10, closed=False, mirror=False, caps=True, smooth=None, squash=None):      # round bar along a path; r may vary
    P = A(pts, float); 
    if smooth: P = curve(P, smooth, closed)
    if closed and np.allclose(P[0], P[-1]): P = P[:-1]
    k = len(P); r = np.broadcast_to(r if np.ndim(r) == 0 or len(r) == k else np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(r)), r), k); T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; up = A([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else A([1.0, 0, 0]); u = np.cross(T[0], up); u /= np.linalg.norm(u); V = []; a = np.arange(n) / n * 2 * np.pi
    for i in range(k): u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u); v = np.cross(T[i], u); q = squash or (1, 1); V.append(P[i] + r[i] * (np.cos(a)[:, None] * u * q[0] + np.sin(a)[:, None] * v * q[1]))
    V = np.vstack(V); F = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j) for i in range(k if closed else k - 1) for j in range(n)]
    if caps and not closed: F += [tuple(range(n))[::-1], tuple(range((k - 1) * n, k * n))]
    o = put(name, V, F, m, mirror=mirror); edge(o); return o
def edge(o, ang=40):
    m = o.modifiers.new('e', 'EDGE_SPLIT'); m.split_angle = math.radians(ang); return o
def lathe(name, prof, m, at=(0, 0, 0), n=64, axis='x', mirror=False, side=1, sharp=35, mod=None):      # prof: (radius, along axis)
    P = A(prof, float); a = np.arange(n) / n * 2 * np.pi; k = len(P); R = np.repeat(P[:, 0][:, None], n, 1); X = np.repeat(P[:, 1][:, None], n, 1)
    if mod: R, X = mod(R, X, np.broadcast_to(a, R.shape))
    c, d = R * np.cos(a), R * np.sin(a); V = {'x': np.stack([X * side, c, d], -1), 's': np.stack([c, X * side, d], -1), 'z': np.stack([c, d, X * side], -1)}[axis].reshape(-1, 3) + A(at); F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)]
    o = put(name, V, F, m, mirror=mirror); me = o.data; import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); edge(o, sharp); return o
def box(name, lo, hi, m, r=0.01, mirror=False, rot=None, at=None, seg=3, taper=None):      # soft box; rot = 3x3 or (axis, degrees) about `at`
    lo, hi = A(lo, float), A(hi, float); V = A([[x, y, z] for x in (0, 1) for y in (0, 1) for z in (0, 1)], float) * (hi - lo) + lo
    if taper: V = taper(V)
    if rot is not None: c = (lo + hi) / 2 if at is None else A(at); V = (V - c) @ turn(*rot).T + c
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; o = put(name, V, F, m, mirror=mirror); import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free()
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); q = o.modifiers.new('b', 'BEVEL'); q.width = min(r, 0.49 * (hi - lo).min()); q.segments = seg; q.harden_normals = False; w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); return o
def turn(ax, deg): t = math.radians(deg); c, s = math.cos(t), math.sin(t); return A({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 's': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def sheet(name, G, m, thick=0.0, mirror=False, sub=0, sharp=None, uv=False):      # grid of points -> panel
    G = A(G, float); a, b = G.shape[:2]; o = put(name, G.reshape(-1, 3), [(i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j) for i in range(a - 1) for j in range(b - 1)], m, mirror=mirror, uv=np.stack(np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b), indexing='ij'), -1).reshape(-1, 2) if uv else None)
    if thick: q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 0
    if sub: q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = sub
    if sharp: edge(o, sharp)
    return o
def text(name, body, size, m, at, rot, depth=0.001, font=None, align='CENTER'):
    c = bpy.data.curves.new(name, 'FONT'); c.body = body; c.size = size; c.extrude = depth; c.align_x = align; c.align_y = 'CENTER'
    if font: c.font = bpy.data.fonts.load(font)
    c.materials.append(MATS[m]); o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.location = (at[0], -at[1], at[2]); o.rotation_euler = [math.radians(v) for v in rot]; o.parent = ROOT[0]; return o

# ---------- wheels ----------
def tyre(name, at, R, w, rim, n=96, mirror=False, side=1, m='tyre', tread=True):      # side: +1 outer face towards +x
    h = w / 2; k = R - rim; p = [(rim - .004, -h * .72), (rim + k * .12, -h * .86), (rim + k * .45, -h * 1.0), (rim + k * .75, -h * .97), (R - .012, -h * .86), (R - .002, -h * .74)]; g = []
    for q in ([-.42, 0, .42] if tread else []): g += [(R, h * (q - .045)), (R - .007, h * (q - .035)), (R - .007, h * (q + .035)), (R, h * (q + .045))]
    p = p + g + [(r, -x) for r, x in p[::-1]]
    def mod(Rr, X, a): z = (np.abs(X) > h * .5) & (Rr > R - .013); cut = (np.floor(a / (2 * np.pi) * n) % 3 == 0); return np.where(z & cut & tread, Rr - .006, Rr), X
    return lathe(name, p, m, at, n, mirror=mirror, side=side, sharp=30, mod=mod)
def alloy(name, at, R, w, m, mirror=False, spokes=5, h=.004):      # cast rim, face towards +x
    def f(x, y, z):
        r = np.hypot(y, z); a = np.arctan2(z, y); seg = 2 * np.pi / spokes; b = np.abs((a + seg / 2) % seg - seg / 2); dish = w * .30 - .035 * np.sqrt(np.clip(1 - (r / R - .45) ** 2, 0, 1)) + .028 * step(.10, .0, r) * 0
        barrel = rmax(rmax(r - R, (R - .012) - r, .002), np.abs(x) - w / 2, .003); lip = rmax(rmax(r - (R + .004), (R - .018) - r, .004), np.abs(x - w * .46) - .008, .004)
        arc = r * b; tw = np.abs(arc - (.012 + .15 * r)) - (.013 + .012 * step(R, .06, r)); sp = rmax(rmax(tw, r - (R - .006), .004), rmax(x - (dish + .055), (dish + .015) - x, .008), .009); hub = rmax(r - .062, rmax(x - (dish + .056), (dish - .02) - x, .004), .010)
        nut = 1e9
        for q in range(5): t = q * 2 * np.pi / 5 + .628; nut = np.minimum(nut, np.hypot(y - .045 * np.cos(t), z - .045 * np.sin(t)) - .0085)
        hub = rmax(hub, -rmax(nut, (dish + .042) - x, .001), .002); return np.minimum(rmin(rmin(sp, hub, .015), lip, .010), barrel)
    sk = solid(f, (-w / 2 - .01, -R - .012, -R - .012), (w / 2 + .03, R + .012, R + .012), h, 3); o = put(name, sk.V + A(at), sk.F, m, sk.normals(), mirror=mirror); lathe(name + 'cap', [(0, w * .30 + .024), (.024, w * .30 + .022), (.027, w * .30 + .016)], 'dark', at, 24, mirror=mirror); return o
def disc(name, at, R, mirror=False): lathe(name, [(.05, .0), (R, .0), (R, -.02), (.05, -.02)], 'steel', at, 48, mirror=mirror); lathe(name + 'h', [(0, .05), (.07, .05), (.075, .0)], 'steel', at, 32, mirror=mirror); box(name + 'c', (at[0] - .045, at[1] + R * .35, at[2] - .07), (at[0] + .03, at[1] + R * 1.02, at[2] + .07), 'dark', .012, mirror=mirror)

def steelwheel(name, at, R, w, m, mirror=False, side=1, cap='chrome', holes=8):      # pressed steel wheel
    def mod(r, x, a): return r, x - .006 * np.clip(np.cos(a * holes), 0, 1) * ((r > R * .55) & (r < R * .8))
    lathe(name, [(R + .004, w * .48), (R - .004, w * .50), (R - .014, w * .44), (R - .018, w * .1), (R * .86, w * .02), (R * .78, w * .10), (R * .66, w * .20), (R * .55, w * .24), (R * .42, w * .23), (R * .40, w * .16), (0, w * .16)], m, at, 72, mirror=mirror, side=side, mod=mod); lathe(name + 'b', [(R, -w * .5), (R - .012, -w * .45), (R - .018, w * .1), (R * .5, w * .05), (0, w * .05)], 'dark', at, 48, mirror=mirror, side=side)
    lathe(name + 'c', [(R * .37, w * .16), (R * .36, w * .26), (R * .25, w * .38), (R * .12, w * .42), (0, w * .425)], cap, at, 40, mirror=mirror, side=side)
    for q in range(5 if holes > 6 else 4): t = q * 2 * math.pi / (5 if holes > 6 else 4); lathe(name + 'n', [(0, .014), (.007, .012), (.008, 0)], 'steel', (at[0] + side * w * .235, at[1] + R * .48 * math.cos(t), at[2] + R * .48 * math.sin(t)), 6, mirror=mirror, side=side)

# ---------- scene ----------
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.environ.get('PLATE_FONT', f'{HERE}/tex/plate.ttf')      # any bold sans-serif .ttf
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    mat('tyre', (.12, .12, .125), .82, bump=(400, .25), dirt=.3); mat('dark', (.05, .05, .055), .55); mat('plastic', (.105, .105, .11), .62, bump=(900, .2), dirt=.3); mat('rubber', (.045, .045, .05), .7); mat('chrome', (.86, .87, .88), .07, 1); mat('steel', (.55, .55, .56), .35, 1); mat('alloy', (.72, .73, .75), .24, 1, .6); mat('glass', (.60, .68, .64), .0, trans=1); mat('tint', (.20, .235, .225), .0, trans=1); mat('clear', (.95, .96, .97), .0, trans=1); mat('red', (.72, .02, .03), .12, coat=1); mat('redglass', (.85, .03, .04), .02, trans=1); mat('amber', (.95, .38, .02), .15, coat=1); mat('bulb', (1, .97, .9), .3, emit=1.4); mat('silver', (.9, .9, .9), .12, 1); mat('cabin', (.20, .20, .215), .8); mat('cabin2', (.40, .375, .34), .85); mat('seat', (.22, .22, .24), .85, bump=(700, .5)); mat('white', (.92, .92, .9), .5); mat('black', (.02, .02, .02), .6)
