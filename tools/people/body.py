"""Reads the MakeHuman data (bodies, clothes, faces, all CC0) and gives a shaped, dressed body with our own small skeleton."""
import json, os, re
import numpy as np

D = os.environ.get('MH_DATA', '/usr/share/makehuman/data') + '/'
SCALE = 0.1      # the files are in decimetres

# our bones: name, parent, joint of the full skeleton where it starts
BONES = [('hips', None, 'spine05____head'), ('spine', 'hips', 'spine04____head'), ('chest', 'spine', 'spine02____head'), ('neck', 'chest', 'neck01____head'), ('head', 'neck', 'head____head'), ('eyeL', 'head', 'eye.L____head'), ('eyeR', 'head', 'eye.R____head')]
for s in 'LR':
    BONES += [('shoulder' + s, 'chest', f'clavicle.{s}____head'), ('arm' + s, 'shoulder' + s, f'upperarm01.{s}____head'), ('fore' + s, 'arm' + s, f'lowerarm01.{s}____head'), ('hand' + s, 'fore' + s, f'wrist.{s}____head'),
              ('fingers' + s, 'hand' + s, f'finger3-1.{s}____head'), ('thumb' + s, 'hand' + s, f'finger1-1.{s}____head'),
              ('thigh' + s, 'hips', f'upperleg01.{s}____head'), ('shin' + s, 'thigh' + s, f'lowerleg01.{s}____head'), ('foot' + s, 'shin' + s, f'foot.{s}____head'), ('toe' + s, 'foot' + s, f'toe1-1.{s}____head')]
NAMES = [b[0] for b in BONES]

def ours(n):
    """which of our bones carries a bone of the full skeleton"""
    b, _, s = n.partition('.')
    if b in ('root', 'spine05', 'pelvis'): return 'hips'
    if b in ('spine04', 'spine03'): return 'spine'
    if b in ('spine02', 'spine01', 'breast'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b == 'eye': return 'eye' + s
    for k, v in (('clavicle', 'shoulder'), ('shoulder', 'shoulder'), ('upperarm', 'arm'), ('lowerarm', 'fore'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger1', 'thumb'), ('finger', 'fingers'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'toe')):
        if b.startswith(k): return v + s
    return 'head'

base = np.load(D + '3dobjs/base.npz'); targets = np.load(D + 'targets.npz')
skel = json.load(open(D + 'rigs/default.mhskel')); weights = json.load(open(D + 'rigs/default_weights.mhw'))['weights']
names = [bytes(b''.join(base['fgstr'][a:b])).decode() for a, b in zip(base['fgidx'], list(base['fgidx'][1:]) + [None])]
BODY = np.isin(base['group'], [i for i, n in enumerate(names) if n == 'body'])
NV = len(base['coord'])
W = np.zeros((NV, len(NAMES)), np.float32)
for n, l in weights.items():
    if l: a = np.array(l); np.add.at(W[:, NAMES.index(ours(n))], a[:, 0].astype(int), a[:, 1])
W[W.sum(1) == 0, 0] = 1; W /= W.sum(1, keepdims=True)

def target(V, name, w):
    if abs(w) < 1e-4: return
    k = 'targets/' + name
    V[targets[k + '.index']] += targets[k + '.vector'].astype(np.float32) * 1e-3 * w

def shape(gender, age, race, muscle=0.5, weight=0.5, height=0.5, ideal=0.6, cup=0.45, extra=()):
    """gender 0 woman .. 1 man; age in years; race = dict of shares"""
    V = base['coord'].astype(np.float32).copy()
    G = {'female': 1 - gender, 'male': gender}; a = (age - 25) / 65; A = {'young': 1 - max(0, a), 'old': max(0, a)}
    tri = lambda v, n: {'min' + n: max(0, 1 - 2 * v), 'average' + n: 1 - abs(2 * v - 1), 'max' + n: max(0, 2 * v - 1)}
    M, K, C = tri(muscle, 'muscle'), tri(weight, 'weight'), tri(cup, 'cup')
    for g, gw in G.items():
        for y, yw in A.items():
            for r, rw in race.items(): target(V, f'macrodetails/{r}-{g}-{y}', gw * yw * rw)
            for m, mw in M.items():
                for k, kw in K.items():
                    w = gw * yw * mw * kw
                    if w < 1e-4: continue
                    target(V, f'macrodetails/universal-{g}-{y}-{m}-{k}', w)
                    if height != 0.5: target(V, f'macrodetails/height/{g}-{y}-{m}-{k}-{"max" if height > 0.5 else "min"}height', w * abs(height - 0.5) * 2)
                    target(V, f'macrodetails/proportions/{g}-{y}-{m}-{k}-idealproportions', w * ideal)
                    if g == 'female':
                        for c, cw in C.items():
                            n = f'breast/{g}-{y}-{m}-{k}-{c}-averagefirmness'
                            if f'targets/{n}.index' in targets: target(V, n, w * cw)
    for n, w in extra:
        for one in ([n.replace('*', 'l'), n.replace('*', 'r')] if '*' in n else [n]): target(V, one, w)
    return V

def joint(V, name): return V[skel['joints'][name]].mean(0)
def joints(V): return np.array([joint(V, j) for _, _, j in BONES])

def rot(axis, a):
    x, y, z = axis / np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); t = 1 - c
    return np.array([[t*x*x+c, t*x*y-s*z, t*x*z+s*y], [t*x*y+s*z, t*y*y+c, t*y*z-s*x], [t*x*z-s*y, t*y*z+s*x, t*z*z+c]])

def curl(V, amount=1.0):
    """hands at rest are slightly closed, not flat"""
    O = V.copy()
    for s in 'LR':
        j = lambda n: joint(O, f'{n}.{s}____head')
        across = j('finger2-1') - j('finger5-1'); along = j('finger3-1') - j('wrist'); palm = np.cross(across, along) * (1 if s == 'L' else -1)
        for f in range(1, 6):
            chain = [f'finger{f}-{k}' for k in (1, 2, 3)]; R = np.eye(3); T = np.zeros(3); moved = np.zeros((NV, 3), np.float64); tot = np.zeros(NV)
            for i, c in enumerate(chain):
                p = j(c); d = joint(O, f'{c}.{s}____tail') - p; ax = np.cross(d, palm)
                ang = {1: (0.05, 0.12, 0.2)}.get(f, (0.16, 0.36, 0.26))[i] * amount * (1 + 0.12 * (f - 2) if f > 1 else 1)
                r = rot(ax, ang)
                if np.dot(r @ d - d, palm) * (1 if s == 'L' else 1) < 0: r = rot(ax, -ang)
                T = R @ (p - r @ p) + T; R = R @ r
                l = np.array(weights[f'{c}.{s}']); ix = l[:, 0].astype(int); moved[ix] += l[:, 1:2] * ((O[ix] @ R.T) + T); tot[ix] += l[:, 1]
            on = tot > 0; V[on] = moved[on] + O[on] * (1 - np.minimum(tot[on], 1))[:, None]
    return V

# ---- faces: each pose of the full skeleton's face bones becomes a small shift of every point
def bvh(path):
    L = open(path).read().split('\n'); bones, stack, i = [], [], 0; chan = 0
    while not L[i].startswith('MOTION'):
        w = L[i].split()
        if w and w[0] in ('ROOT', 'JOINT'): bones.append(dict(name=w[1], parent=stack[-1] if stack else None, ch=[], at=0)); cur = len(bones) - 1
        elif w and w[0] == 'End': cur = None
        elif w and w[0] == '{': stack.append(cur)
        elif w and w[0] == '}': stack.pop()
        elif w and w[0] == 'CHANNELS': b = bones[stack[-1]]; b['ch'] = w[2:]; b['at'] = chan; chan += len(w) - 2
        i += 1
    F = np.array([[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()]); return bones, F
UNITS = json.load(open(D + 'poseunits/face-poseunits.json'))['framemapping']; FB, FF = bvh(D + 'poseunits/face-poseunits.bvh')
AX = {'X': np.array([1., 0, 0]), 'Y': np.array([0, 1., 0]), 'Z': np.array([0, 0, 1.])}

def face(V, mix):
    """shift of every point for a mix of face poses, e.g. {'JawDrop': 0.6}"""
    out = np.zeros_like(V)
    for u, w in mix.items():
        f = FF[UNITS.index(u)]; R, T, P = {}, {}, np.zeros((NV, 3)); tot = np.zeros(NV)
        for i, b in enumerate(FB):
            r = np.eye(3)
            for k, c in enumerate(b['ch']):
                if c.endswith('rotation'): r = r @ rot(AX[c[0]], np.radians(f[b['at'] + k]))
            p = joint(V, b['name'] + '____head'); pr, pt = (R[b['parent']], T[b['parent']]) if b['parent'] is not None else (np.eye(3), np.zeros(3))
            R[i] = pr @ r; T[i] = pr @ (p - r @ p) + pt
            l = weights.get(b['name'])
            if l: a = np.array(l); ix = a[:, 0].astype(int); P[ix] += a[:, 1:2] * (V[ix] @ R[i].T + T[i]); tot[ix] += a[:, 1]
        on = tot > 1e-6; out[on] += ((P[on] / tot[on][:, None]) - V[on]) * w
    return out

# ---- clothes, hair, eyes: every point hangs on three points of the body
class Piece:
    def __init__(self, path):
        self.dir = os.path.dirname(path); t = open(path).read().split('\n'); self.scale = {}; refs, ws, off, self.hide, mode = [], [], [], [], None
        for l in t:
            w = l.split('#')[0].split()
            if not w: continue
            if w[0] in ('x_scale', 'y_scale', 'z_scale'): self.scale['xyz'.index(w[0][0])] = (int(w[1]), int(w[2]), float(w[3]))
            elif w[0] == 'verts': mode = 'v'
            elif w[0] == 'delete_verts': mode = 'd'
            elif re.match(r'^[a-z_]', w[0]): mode = mode if mode == 'v' and not refs else None
            elif mode == 'v':
                if len(w) == 1: refs.append([int(w[0])] * 3); ws.append([1, 0, 0]); off.append([0, 0, 0])
                else: refs.append([int(x) for x in w[:3]]); ws.append([float(x) for x in w[3:6]]); off.append([float(x) for x in w[6:9]] if len(w) > 6 else [0, 0, 0])
            elif mode == 'd':
                i = 0
                while i < len(w):
                    if i + 2 < len(w) and w[i + 1] == '-': self.hide += range(int(w[i]), int(w[i + 2]) + 1); i += 3
                    else: self.hide.append(int(w[i])); i += 1
        self.refs, self.ws, self.off = np.array(refs), np.array(ws, np.float32), np.array(off, np.float32)
        z = np.load(path[:-6] + '.npz'); self.faces, self.uvs, self.uv = z['fvert'].astype(int), z['fuvs'].astype(int), z['texco']
        assert len(self.refs) == len(z['coord']), path
    def fit(self, V):
        s = np.array([abs(V[self.scale[k][0], k] - V[self.scale[k][1], k]) / self.scale[k][2] if k in self.scale else 1 for k in range(3)], np.float32)
        return self.shift(V) + self.off * s
    def shift(self, X): return (X[self.refs] * self.ws[:, :, None]).sum(1)
    def weights(self): w = np.maximum(self.shift(W), 0); return w / np.maximum(w.sum(1, keepdims=True), 1e-6)

def tris(q):
    """quads to triangles (a triangle is stored with its first corner twice)"""
    t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); return t
def solid(t): return (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
def normals(P, T):
    _, w = np.unique(np.round(P * 500).astype(int), axis=0, return_inverse=True); w = w.reshape(-1); T0 = w[T]; n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T0[:, k], f)
    n = n[w]      # points at the same place share one direction, so seams do not show
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
