"""Things made here and not taken from MakeHuman: hijab, peci, caping, caps, and what the visitors carry: crown, fins, branches."""
import numpy as np
import body as B
tau = 2 * np.pi

def cloud(parts, skip=('arm', 'fore', 'hand', 'fingers', 'thumb'), n=14):
    """points spread over the surface, without the arms"""
    bad = [i for i, k in enumerate(B.NAMES) if k.rstrip('LR') in skip]; out = []
    for P, T, W in parts:
        ok = W[T].sum(1)[:, bad].sum(1) < 0.6; T = T[ok]; r = np.random.RandomState(1)
        for _ in range(n): a = r.dirichlet([0.8] * 3, len(T)); out.append((P[T] * a[:, :, None]).sum(1))
    return np.concatenate(out)
def grid(nr, nc, closed):
    q = []
    for r in range(nr - 1):
        for c in range(nc if closed else nc - 1): a, b = r * nc + c, r * nc + (c + 1) % nc; q.append((a, b, b + nc, a + nc))
    return np.array(q)
def blur(R, wrap=True, n=1):
    for _ in range(n):
        R = (R + np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 3 if wrap else R; p = np.pad(R, ((1, 1), (0, 0)), 'edge'); R = (p[:-2] + R + p[2:]) / 3
    return R
def near(P, V, idx):
    out = np.zeros(len(P), int)
    for i in range(0, len(P), 400): out[i:i + 400] = idx[((P[i:i + 400, None] - V[idx][None]) ** 2).sum(2).argmin(1)]
    return out
def piece(P, q, uv, W, **k):
    T = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]) if q.shape[1] == 4 else q
    return dict(P=np.asarray(P, np.float32), T=T, Tu=T, uv=np.asarray(uv, np.float32), W=W, **k)
def only(n, bone): W = np.zeros((n, len(B.NAMES)), np.float32); W[:, B.NAMES.index(bone)] = 1; return W

def scan(Q, c, nt, rows):
    """how far the head reaches in each direction; rows are angles above the middle"""
    d = Q - c; r = np.linalg.norm(d, axis=1); t = (np.arctan2(d[:, 0], d[:, 2]) % tau) / tau * nt; f = np.arcsin(np.clip(d[:, 1] / r, -1, 1)); R = np.zeros((len(rows), nt)); w = abs(rows[1] - rows[0]) * 0.7
    for i, a in enumerate(rows):
        m = np.abs(f - a) < w
        for o in (-0.5, 0, 0.5): np.maximum.at(R[i], (t[m] + o).astype(int) % nt, r[m])
    for i in range(len(rows)):
        z = R[i] == 0
        if z.any(): R[i][z] = R[i][~z].mean() if (~z).any() else 0
    return R

def oval(V, J, idx):
    """the part of the face a scarf leaves free: from the hairline to just under the chin, inside the ears"""
    C = B.NAMES.index; c = V[idx][B.W[idx][:, C('head')] > 0.9]; f = c[(c[:, 2] > J[C('eyeL')][2] - 0.1) & (np.abs(c[:, 0]) < 0.25)]; chin = f[:, 1].min(); eye = J[C('eyeL')][1]
    return dict(mid=eye - 0.22, up=0.86, down=eye - 0.22 - chin + 0.05, wide=0.60, chin=chin, eye=eye)
def reach(o, x, y):      # 1 on the edge of the free part, less inside
    k = (y - o['mid']) / np.where(y > o['mid'], o['up'], o['down']); return (np.abs(k) ** 2.3 + (np.abs(x) / (o['wide'] * np.where(k < 0, 1 - 0.16 * k * k, 1 - 0.05 * k * k))) ** 2.3) ** (1 / 2.3)
def hijab(Q, V, J, idx, arms):
    """a square scarf worn the Indonesian way: close around the face, pinned under the chin, one side laid over the other, shoulders and chest covered, a point down the back.
    Q: the body without arms, arms: the body with them"""
    nt, C = 96, B.NAMES.index; c = V[idx][B.W[idx][:, C('head')] > 0.9]; o = oval(V, J, idx); head = np.array([0, o['eye'] + 0.05, (c[:, 2].max() + c[:, 2].min()) / 2 - 0.05]); tb = np.arange(181) * tau / 180; sm = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (b - a), 0, 1))
    pick = lambda r, t: np.interp(t % tau, tb, np.append(r, r[0])); wide = lambda y: o['wide'] * (1 - (0.16 if y < o['mid'] else 0.05) * ((y - o['mid']) / (o['down'] if y < o['mid'] else o['up'])) ** 2) * max(0, 1 - abs((y - o['mid']) / (o['up'] if y > o['mid'] else o['down'])) ** 2.3) ** (1 / 2.3)
    rows = []      # each row: (x, y, z) for every column; column 0 and the last lie on the edge of the face
    def row(at, y0):      # at(t) gives the place on the skin and on the loose cloth
        x = wide(y0); r = pick(at[2], 0.0) * at[3]; e = np.arcsin(min(0.95, x / max(r, 0.2))) if x > 0 else 0; t = e + (tau - 2 * e) * (0.5 - 0.5 * np.sign(1 - 2 * np.arange(nt + 1) / nt) * np.abs(1 - 2 * np.arange(nt + 1) / nt) ** 1.0); d = np.minimum(t - e, tau - e - t)
        s, l = pick(at[0], t), pick(at[1], t); w = sm(0, 0.55, d) if x > 0 else sm(-0.4, 0.4, d); q = s + 0.04 + (l - s - 0.04) * w; return t, q
    ang = np.linspace(np.pi / 2, 0, 17); R = scan(Q, head, 180, ang); at = np.arcsin(np.clip((o['mid'] + o['up'] - head[1]) / R[4:12, [0, 1, 2, 178, 179]].mean(), 0.2, 0.95)); new = np.append(np.linspace(np.pi / 2, at + 0.02, 6), at * np.cos(np.linspace(0.12, np.pi / 2, 11))); R = np.stack([np.interp(-new, -ang, R[:, k]) for k in range(180)], 1); ang = new; R[0] = R[0].mean(); skin = blur(R, n=1); loose = blur(R, n=2) + 0.12; loose = np.maximum(loose, blur(loose, n=4)); loose[0] = loose[0].mean(); back = sm(1.9, 3.1, np.minimum(tb[:180], tau - tb[:180])); loose = loose + 0.10 * back * np.sin(np.clip(1.9 * (np.pi / 2 - ang), 0, np.pi))[:, None] * (ang < 1.2)[:, None]
    for i, a in enumerate(ang):
        t, q = row((skin[i], loose[i], skin[i], np.cos(a)), head[1] + np.sin(a) * pick(skin[i], 0.4)); rows.append(np.stack([np.sin(t) * np.cos(a) * q, head[1] + np.sin(a) * q, head[2] + np.cos(t) * np.cos(a) * q], 1))
    # from the eyes to the chin
    end = o['mid'] - o['down']; n1 = 17; ys = end + (head[1] - end) * (1 - np.sin(np.linspace(0, np.pi / 2, n1 + 1)[1:])); pol = lambda Q: (np.hypot(Q[:, 0], Q[:, 2] - head[2]), ((np.arctan2(Q[:, 0], Q[:, 2] - head[2]) % tau) / tau * 180).astype(int) % 180); r, tq = pol(Q); L = np.zeros((n1 + 1, 180)); L[0] = R[-1]
    for i, y in enumerate(ys): m = np.abs(Q[:, 1] - y) < 0.07; np.maximum.at(L[i + 1], tq[m], r[m])
    for i in range(1, len(L)): z = L[i] < 0.3; L[i][z] = L[i - 1][z]
    skin = blur(L, n=1); loose2 = blur(np.maximum(L, 0.86 * np.maximum.accumulate(L, 0)), n=2) + 0.12; loose2 = loose2 + (loose[-1] - loose2[0]) * np.linspace(1, 0, n1 + 1)[:, None] ** 2
    for i, y in enumerate(ys, 1): t, q = row((skin[i], loose2[i], skin[i], 1), y); rows.append(np.stack([np.sin(t) * q, np.full(nt + 1, y), head[2] + np.cos(t) * q], 1))
    # from the chin over neck, shoulders and chest: every line follows the body from outside, like cloth under its own weight
    ra, ta = pol(arms); m2 = 34; t = np.linspace(0, tau, nt + 1); K = np.zeros((nt, m2, 2)); front = np.exp(-(np.minimum(t, tau - t) / 0.95) ** 2)[:nt]; rear = np.exp(-(np.abs(t - np.pi) / 0.75) ** 2)[:nt]; long = 1.95 + 0.65 * front + 1.25 * rear; r0 = np.hypot(rows[-1][:nt, 0], rows[-1][:nt, 2] - head[2]); y0 = ys[-1]
    for k in range(nt):
        dt = np.abs((ta + 0.5) * tau / 180 - t[k]); dt = np.minimum(dt, tau - dt); m = (dt < 0.075) & (arms[:, 1] < y0 + 0.05); p0 = np.array([r0[k], y0]); q = np.stack([ra[m], arms[m, 1]], 1); q = q + np.array([0.13, 0.10]) * (0.15 + 0.85 * sm(0.3, 1.3, np.hypot(*(q - p0).T)))[:, None]; q = q[(q[:, 1] < y0 - 0.12) | (q[:, 0] < r0[k])]; q = q[(np.hypot(*(q - p0).T) < long[k] + 0.1) & (q[:, 0] > 0.1)]
        path, p, d = [p0], p0, np.array([1.0, -0.3]) / np.hypot(1, 0.3); left = q      # wrap a thread clockwise around the points
        while len(left) and len(path) < 60:
            v = left - p; n = np.hypot(*v.T); ok = n > 0.04; left, v, n = left[ok], v[ok], n[ok]
            if not len(left): break
            a = np.arctan2(-v[:, 1], v[:, 0]) - np.arctan2(-d[1], d[0]); a = (a + 1e-6) % tau; b = a.argmin(); nd = v[b] / n[b]
            if nd[0] < -0.02: break
            path.append(left[b]); p, d = left[b], nd; left = left[(left[:, 1] < p[1] + 0.02) | (left[:, 0] > p[0])]
        path.append(p + [0.03, -6]); path = np.array(path); g = np.append(0, np.cumsum(np.hypot(*np.diff(path, axis=0).T))); u = np.linspace(0, 1, m2 + 1)[1:] ** 1.15 * long[k]; K[k] = np.stack([np.interp(u, g, path[:, 0]), np.interp(u, g, path[:, 1])], 1)
    for _ in range(5): K = (np.roll(K, 1, 0) + 2 * K + np.roll(K, -1, 0)) / 4; K[:, 1:-1] = (K[:, :-2] + 2 * K[:, 1:-1] + K[:, 2:]) / 4
    # the cloth sinks into the hollow of the neck, but never into the body
    gap = np.zeros((nt, m2))
    for k in range(nt):
        dt = np.abs((tq + 0.5) * tau / 180 - t[k]); dt = np.minimum(dt, tau - dt); m = dt < 0.09
        for i in range(m2): h = m & (np.abs(Q[:, 1] - K[k, i, 1]) < 0.09); gap[k, i] = K[k, i, 0] - (r[h].max() if h.any() else 9)
    gap = np.clip(gap, 0, 0.6); gap = blur(gap.T, n=4).T; s = np.arange(1, m2 + 1) / m2; K[..., 0] -= 0.42 * gap * np.sin(np.clip(s / 0.40, 0, 1) * np.pi)
    # folds: bows across the front that hang from shoulder to shoulder, straight ones at the sides and the back
    tt = np.where(t[:nt] > np.pi, t[:nt] - tau, t[:nt])[:, None]; ridge = lambda x: (1 - np.abs(np.sin(x))) ** 1.6 - 0.36; f = front[:, None]; bow = ridge(5.4 * s[None] + 1.15 * tt - 0.85 * tt * tt + 0.4 * np.sin(2.1 * tt)); fall = ridge(5.5 * tt + 1.4 * s[None] + 0.6 * np.sin(3 * tt)); fold = 0.20 * f * bow * sm(0.02, 0.22, s) * (1 - 0.55 * sm(0.6, 1, s)) + (1 - f) * fall * 0.20 * sm(0.15, 0.9, s)
    dK = np.gradient(K, axis=1); nn = np.stack([-dK[..., 1], dK[..., 0]], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True) + 1e-6; K += nn * (np.maximum(fold, -0.055) + 0.02)[..., None]
    for i in range(m2): q = np.append(K[:, i], K[:1, i], 0); rows.append(np.stack([np.sin(t) * q[:, 0], q[:, 1], head[2] + np.cos(t) * q[:, 0]], 1))
    G = np.array(rows); nr = len(G)
    # a turned-in edge gives the cloth thickness around the face
    e = 17 + n1; rim = lambda a, b: a + (b - a) * 0.35 + (np.array([0, 0, head[2]]) + a * [0, 1, 0] - a) * 0.10; G = np.concatenate([rim(G[:, 0], G[:, 1])[:, None], G, rim(G[:, -1], G[:, -2])[:, None]], 1); G[e:, 0] = G[e:, 1]; G[e:, -1] = G[e:, -2]; nc = nt + 3
    uv = np.stack(np.broadcast_arrays(np.linspace(0, 0.62, nc)[None], np.linspace(0, 1, nr)[:, None]), 2); q1 = grid(nr, nc, False)[:, ::-1]
    # the side laid over the other: a second layer that ends in a slanting edge across the chest
    cols = np.arange(-30, 25); sc = cols / nt * tau; far = np.clip(0.60 + 0.26 * sc / 1.6 + 0.05 * np.sin(2.4 * sc), 0.1, 0.96); far = far * sm(-1.98, -1.55, sc) * sm(1.62, 1.25, sc); nl = 20; T2 = np.zeros((nl, len(cols), 3)); base = np.concatenate([np.stack([np.sin(t[:nt]) * r0, np.full(nt, y0), head[2] + np.cos(t[:nt]) * r0], 1)[:, None], np.stack([np.sin(t[:nt, None]) * K[..., 0], K[..., 1], head[2] + np.cos(t[:nt, None]) * K[..., 0]], 2)], 1)
    for b, k in enumerate(cols):
        a = np.minimum(np.linspace(0, 1, nl) * 1.04, 1) * far[b] * m2; fl = np.clip(a.astype(int), 0, m2 - 1); w = (a - fl)[:, None]; pt = base[k % nt][fl] * (1 - w) + base[k % nt][fl + 1] * w; N = np.stack([np.sin(t[k % nt]) * np.r_[nn[k % nt][:1, 0], nn[k % nt][:, 0]], np.r_[nn[k % nt][:1, 1], nn[k % nt][:, 1]], np.cos(t[k % nt]) * np.r_[nn[k % nt][:1, 0], nn[k % nt][:, 0]]], 1)[fl]; T2[:, b] = pt + N * (0.055 * sm(0, 0.12, np.linspace(0, 1, nl)) * (np.arange(nl) < nl - 1))[:, None]
    uv2 = np.stack(np.broadcast_arrays(np.linspace(0.64, 1, len(cols))[None], np.linspace(0, 1, nl)[:, None]), 2); q2 = grid(nl, len(cols), False) + nr * nc
    P = np.concatenate([G.reshape(-1, 3), T2.reshape(-1, 3)]); W = B.W[near(P, V, idx)].copy(); W[:, C('foreL')] = W[:, C('foreR')] = 0; W /= W.sum(1, keepdims=True) + 1e-9; A, D = W[:nr * nc].reshape(nr, nc, -1), W[nr * nc:].reshape(nl, len(cols), -1); hd = np.arange(nr) < 17 + n1 - 1; A[hd] = 0; A[hd, :, C('head')] = 1
    for _ in range(5): A[17 + n1 - 1:-1] = (A[17 + n1 - 2:-2] + A[17 + n1 - 1:-1] + A[17 + n1:]) / 3; A = (np.roll(A[:, 1:-1], 1, 1) + A[:, 1:-1] + np.roll(A[:, 1:-1], -1, 1)) / 3; A = np.concatenate([A[:, :1], A, A[:, -1:]], 1)
    for b, k in enumerate(cols): a = np.linspace(0, 1, nl) * far[b] * m2 + 16 + n1; fl = np.clip(np.round(a).astype(int), 0, nr - 1); D[:, b] = A[fl, k % nt + 1]
    P, W = np.concatenate([G.reshape(-1, 3), T2.reshape(-1, 3)]), np.concatenate([A.reshape(-1, W.shape[1]), D.reshape(-1, W.shape[1])]); W /= W.sum(1, keepdims=True)
    # the same folds, finer, as a picture (512 x 512: left the scarf, right the upper layer)
    def pleat(tt, s, crease=1.0):
        f = np.exp(-(tt / 0.95) ** 2); ridge = lambda x, w: (1 - np.abs(np.sin(x))) ** w; bow = ridge(5.4 * s + 1.15 * tt - 0.85 * tt * tt + 0.4 * np.sin(2.1 * tt), 1.6) + 0.55 * ridge(12.5 * s + 2.4 * tt - 1.6 * tt * tt + 0.7 * np.sin(1.7 * tt + 1), 2.2); fall = ridge(5.5 * tt + 1.4 * s + 0.6 * np.sin(3 * tt), 1.6) + 0.5 * ridge(12 * tt - 1.1 * s + np.sin(2 * tt), 2); return (f * bow * sm(0, 0.2, s) + (1 - f) * fall * sm(0.05, 0.7, s)) * crease
    H = np.zeros((512, 512), np.float32); y, x = np.mgrid[0:512, 0:512] / 511; n0 = 17 + n1; tx = np.clip(x / 0.62, 0, 1) * tau; tx = np.where(tx > np.pi, tx - tau, tx); v = y * (nr - 1); left = x < 0.63; edge = np.where(tx < 0, tx + np.pi * 2, tx)
    crown = 0.30 * (1 - np.abs(np.sin(3.2 * np.abs(tx) + 2.6 * y * nr / n0))) ** 2 * sm(0.6, 1.2, np.abs(tx)) * sm(3, 12, v) * (1 - sm(n0 - 3, n0 + 2, v)); H = np.where(left, crown + pleat(tx, np.clip((v - n0) / m2, 0, 1)), 0); xx = np.clip((x - 0.64) / 0.36, 0, 1) * (len(cols) - 1); fr = np.interp(xx, np.arange(len(cols)), far); H = np.where(left, H, pleat(np.interp(xx, np.arange(len(cols)), sc), np.clip(y * 1.04, 0, 1) * fr))
    hem = np.where(left, np.exp(-((v - (nr - 2.2)) / 0.22) ** 2), np.exp(-((y - 0.93) / 0.008) ** 2)); return piece(P, np.concatenate([q1, q2[:, ::-1]]), np.concatenate([uv.reshape(-1, 2), uv2.reshape(-1, 2)]), W, both=True, H=H.astype(np.float32), hem=hem.astype(np.float32))

def around(Q, y0, y1, nt=48, pad=0.06):
    m = (Q[:, 1] > y0) & (Q[:, 1] < y1); q = Q[m]; c = np.array([0, (q[:, 2].max() + q[:, 2].min()) / 2]); d = q[:, [0, 2]] - c; t = ((np.arctan2(d[:, 0], d[:, 1]) % tau) / tau * nt).astype(int) % nt; r = np.zeros(nt); np.maximum.at(r, t, np.hypot(d[:, 0], d[:, 1])); r[r == 0] = r[r > 0].mean(); r = blur(r[None], n=4)[0]; return c, np.maximum(r, r.mean() * 0.8) + pad
def turned(Q, prof, y0, y1, nt=48, pad=0.06, tilt=0.0, **k):
    """a hat: outline (factor of the head's width, height), all the way round"""
    c, r = around(Q, y0, y1, nt, pad); P, uv = [], []
    for i, (f, y) in enumerate(prof):
        for j in range(nt + 1): t = j / nt * tau; a = r[j % nt] * f if f < 1.3 else r.mean() * f; x, z = np.sin(t) * a, np.cos(t) * a; P.append((x, y - z * tilt, c[1] + z)); uv.append((j / nt, i / (len(prof) - 1)))
    return piece(P, grid(len(prof), nt + 1, False)[:, ::-1], uv, only(len(P), 'head'), both=True, **k), c, r
def peci(Q, V, J, top): b = top - 0.72; return turned(Q, [(0.99, b), (1.0, b), (1.0, b + 0.4), (0.975, top + 0.12), (0.94, top + 0.17), (0.8, top + 0.12), (0.05, top + 0.10)], b - 0.05, b + 0.5, tilt=-0.10)[0]
def caping(Q, V, J, top): b = top - 0.42; return turned(Q, [(0.03, top + 0.98), (0.35, top + 0.72), (1.5, top + 0.28), (2.6, b), (2.63, b - 0.05), (2.5, b - 0.02), (1.4, top + 0.16), (0.3, top + 0.45)], b - 0.3, b + 0.2, tilt=-0.06)[0]
def udeng(Q, V, J, top): b = top - 0.85; return turned(Q, [(0.99, b), (1.04, b + 0.04), (1.055, b + 0.25), (1.02, b + 0.5), (0.93, top - 0.12), (0.72, top + 0.05), (0.4, top + 0.12), (0.03, top + 0.13)], b - 0.05, b + 0.5, tilt=-0.16)[0]
def cap(Q, V, J, top):
    b = top - 0.68; p, c, r = turned(Q, [(1.0, b - 0.02), (1.01, b), (1.03, b + 0.25), (0.97, b + 0.55), (0.78, top + 0.14), (0.45, top + 0.24), (0.03, top + 0.27)], b - 0.05, b + 0.5, tilt=-0.10); n = 17; P, uv = [], []
    for i in range(5):
        for j in range(n): t = (j / (n - 1) - 0.5) * 1.95; a = np.interp((t % tau) / tau * 48, np.arange(49), np.append(r, r[0])); e = a * 1.0 + 0.78 * (min(i, 3) / 3) * np.cos(t * 0.72) ** 0.7; x, z = np.sin(t) * (a + (e - a) * 0.55), np.cos(t) * e; P.append((x, b + 0.03 + np.cos(t) * a * 0.10 - 0.16 * min(i, 3) / 3 - 0.10 * (t / 0.97) ** 2 * min(i, 3) / 3 - (0.03 if i == 4 else 0), c[1] + z)); uv.append((0.3 + j / n * 0.2, 0.02 + i * 0.03))
    v = piece(P, grid(5, n, False), uv, only(len(P), 'head')); return dict(P=np.concatenate([p['P'], v['P']]), T=np.concatenate([p['T'], v['T'] + len(p['P'])]), Tu=np.concatenate([p['T'], v['T'] + len(p['P'])]), uv=np.concatenate([p['uv'], v['uv']]), W=np.concatenate([p['W'], v['W']]), both=True)

def skirt(Q, V, J, ground, P0, W0):
    """a long batik cloth from the waist to the ankles"""
    N = B.NAMES.index; turn = {}
    for s, m in (('L', 1), ('R', -1)): a = np.arctan2(m * (J[N('foot' + s)][0] * m - .80 - (J[N('thigh' + s)][0] * m - 1.0)), J[N('thigh' + s)][1] - J[N('foot' + s)][1]) * -1; turn[s] = B.rot(np.array([0, 0, 1.]), a), J[N('thigh' + s)]
    q = Q.copy(); wt = np.clip((J[0][1] + .3 - Q[:, 1]) / 1.6, 0, 1)      # it is cut on closed legs
    for s, m in (('L', 1), ('R', -1)): r, o = turn[s]; k = (wt * (Q[:, 0] * m > 0))[:, None]; q = q * (1 - k) + ((Q - o) @ r.T + o) * k
    Q = q; y1, y0 = J[0][1] + 0.95, ground + 0.75; ys = np.linspace(y1, y0, 30); nt = 60; d = Q[(Q[:, 1] < y1 + .3) & (Q[:, 1] > y0)]; L = np.zeros((30, nt)); c = np.array([0, np.median(d[:, 2])]); t = ((np.arctan2(d[:, 0], d[:, 2] - c[1]) % tau) / tau * nt).astype(int) % nt; r = np.hypot(d[:, 0], d[:, 2] - c[1])
    for i, y in enumerate(ys): m = np.abs(d[:, 1] - y) < .22; np.maximum.at(L[i], t[m], r[m])
    a = np.arange(nt) / nt * tau
    for i in range(30):      # around both legs the cloth is pulled tight: the outline that has no hollows
        x, z = np.sin(a) * L[i], np.cos(a) * L[i]; L[i] = np.array([max((x * np.sin(b) + z * np.cos(b))) for b in a]) * .5 + L[i] * .0 + np.array([max((x * np.sin(b) + z * np.cos(b)) * 1.0) for b in a]) * .5
    L = blur(L, n=2) + .07; hip = L[7].copy()
    for i in range(8, 30): L[i] = np.minimum(L[i], hip * (1 - .010 * (i - 7))) if i < 24 else np.maximum(np.minimum(L[i], hip * .86), hip * .66)
    L = blur(L, n=2); P, uv, W = [], [], []
    for i, y in enumerate(ys):
        for k in range(nt + 1):
            b = k / nt * tau; r = L[i, k % nt] + .035 * np.sin(b * 7 + i * .1) * i / 30 + (.05 if 2 < k < 7 else 0) * i / 30; x, z = np.sin(b) * r, np.cos(b) * r + c[1]; P.append((x, y, z)); uv.append((k / nt, i / 29)); w = np.zeros(len(B.NAMES)); s = .5 + .5 * np.clip(x / 1.5, -1, 1); up = np.clip((J[0][1] + .3 - y) / 1.6, 0, 1); knee = J[N('shinL')][1]; dn = np.clip((knee + .6 - y) / 1.4, 0, 1); w[0] = 1 - up
            for q, v in (('L', s), ('R', 1 - s)): w[N('thigh' + q)] = up * v * (1 - dn); w[N('shin' + q)] = up * v * dn
            W.append(w)
    P, W = np.array(P), np.array(W, np.float32); out = np.zeros_like(P)
    for i, p in enumerate(P):      # and then opened again, as far as each point follows the legs
        A, b = np.eye(3) * W[i, 0], np.zeros(3)
        for s in 'LR': r, o = turn[s]; k = W[i, N('thigh' + s)] + W[i, N('shin' + s)]; A += r * k; b += (o - r @ o) * k
        out[i] = np.linalg.solve(A, p - b)
    return piece(out, grid(30, nt + 1, False)[:, ::-1], uv, W, both=True)

def tube(path, rad, n=7, bone='head', v0=0.0, v1=1.0):
    path = np.array(path, float); P, uv = [], []; up = np.array([0.13, 0.2, 1.0])
    for i, p in enumerate(path):
        d = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, up); a /= np.linalg.norm(a); b = np.cross(d, a); r = np.interp(i / (len(path) - 1), np.linspace(0, 1, len(rad)), rad)
        for k in range(n + 1): t = k / n * tau; P.append(p + (a * np.cos(t) + b * np.sin(t)) * r); uv.append((k / n, v0 + (v1 - v0) * i / (len(path) - 1)))
    return piece(P, grid(len(path), n + 1, False), uv, only(len(P), bone), both=True)
def join(L):
    P, T, uv, W, n = [], [], [], [], 0
    for p in L: P.append(p['P']); T.append(p['T'] + n); uv.append(p['uv']); W.append(p['W']); n += len(p['P'])
    return dict(P=np.concatenate(P), T=np.concatenate(T), Tu=np.concatenate(T), uv=np.concatenate(uv), W=np.concatenate(W), both=True)
def curve(*p, n=12):
    p = np.array(p, float); t = np.linspace(0, len(p) - 1, n); out = []
    for x in t: i = min(int(x), len(p) - 2); f = x - i; a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]; out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)

def branches(Q, V, J, top):
    """the forest visitor: living branches with leaves"""
    L = []; c = np.array([0, top, V[:, 2].min() * 0 + J[4][2]]); r = np.random.RandomState(4)
    for s in (-1, 1):
        a = c + [s * 0.45, -0.22, 0.25]; main = curve(a, a + [s * 0.35, 0.65, -0.05], a + [s * 0.95, 1.15, -0.35], a + [s * 1.05, 1.95, -0.45], n=14); L.append(tube(main, [0.15, 0.11, 0.075, 0.02], v0=0, v1=0.45))
        for k, (f, d) in enumerate(((4, (0.75, 0.3, 0.35)), (7, (-0.35, 0.85, 0.25)), (10, (0.65, 0.45, -0.35)))): b = main[f]; d = np.array(d) * [s, 1, 1]; L.append(tube(curve(b, b + d * 0.5 + [0, 0.05, 0], b + d, n=8), [0.07, 0.045, 0.012], v0=0.1, v1=0.45)); L += [leaf(b + d * q, r) for q in (0.55, 0.8, 1.0)]
        L += [leaf(main[k], r) for k in (6, 9, 11, 12, 13)]
    return join(L)
def leaf(p, r, size=0.36, bone='head'):
    d = r.randn(3) * [1, 0.7, 1] + [0, 0.5, 0]; d /= np.linalg.norm(d); a = np.cross(d, r.randn(3)); a /= np.linalg.norm(a); n = np.cross(d, a); P, uv = [], []; l = size * (0.7 + 0.6 * r.rand())
    for i in range(5):
        t = i / 4; w = np.sin(np.pi * t ** 0.8) * 0.36 * l + 0.004
        for k in (-1, 0, 1): P.append(p + d * t * l + a * w * k + n * (abs(k) * 0.05 * l - 0.25 * t * t * l)); uv.append((0.5 + k * 0.45, 0.52 + t * 0.46))
    return piece(P, grid(5, 3, False), uv, only(len(P), bone), both=True)
def sheet(edge0, edge1, n, rows, bone, wave=0.03):
    P, uv = [], []; ax = None
    for i in range(rows):
        f = i / (rows - 1)
        for k in range(n): a, b = edge0[k], edge1[k]; w = np.cross(b - a, edge0[min(k + 1, n - 1)] - edge0[max(k - 1, 0)]); w = w / (np.linalg.norm(w) + 1e-9); P.append(a + (b - a) * f + w * wave * np.cos(k * np.pi) * f); uv.append((k / (n - 1), f))
    return piece(P, grid(rows, n, False), uv, only(len(P), bone), both=True)
def fins(Q, V, J, top):
    """the sea visitor: a crest over the head, fins behind the ears and along the forearms"""
    N = B.NAMES.index; z = J[N('head')][2]; h = Q[np.abs(Q[:, 0]) < 0.25]; c = np.array([0, J[N('eyeL')][1] + 0.1, z + 0.35]); a = np.linspace(1.0, 3.75, 23); e0, e1 = [], []
    for k, t in enumerate(a):
        d = np.array([0, np.sin(t), np.cos(t)]); q = h - c; along = q @ d; off = np.linalg.norm(q - along[:, None] * d, axis=1); r = along[off < 0.25].max(); s = np.sin(np.pi * k / 22) ** 0.6; e0.append(c + d * (r - 0.06)); e1.append(c + d * (r + 0.08 + 0.72 * s * (1 if k % 2 == 0 else 0.86)) + np.array([0, 0.05, -0.28 * s]))
    L = [sheet(np.array(e0), np.array(e1), 23, 6, 'head')]
    for s, m in (('L', 1), ('R', -1)):
        e = np.array([m * 0.72, J[N('eyeL')][1] - 0.05, z + 0.12]); f = np.linspace(-0.9, 1.15, 9); L.append(sheet(np.array([e + [0, 0.18 * t, -0.02] for t in f]), np.array([e + [m * 0.55 * np.cos(t * 0.8), 0.62 * t + 0.1, -0.62 * np.cos(t * 0.7)] for t in f]), 9, 5, 'head'))
        a, b = J[N('fore' + s)], J[N('hand' + s)]; d = b - a; out = np.cross(d, [0, 0, 1.0]) * -m; out = np.cross(d, np.array([m * 0.6, 0.2, 1.0])); out = np.array([m * 0.75, 0.35, -0.75]); out -= d * (out @ d) / (d @ d); out /= np.linalg.norm(out); f = np.linspace(0.12, 0.9, 11); L.append(sheet(np.array([a + d * t + out * 0.27 for t in f]), np.array([a + d * (t - 0.16) + out * (0.33 + 0.55 * np.sin(np.pi * k / 10) ** 0.7) for k, t in enumerate(f)]), 11, 4, 'fore' + s))
    return join(L)
def crown(Q, V, J, top):
    """the star visitor: a thin ring of light that floats behind the head, with rays"""
    N = B.NAMES.index; c = np.array([0, J[N('eyeL')][1] + 0.45, J[N('head')][2] - 0.75]); L = []; tilt = lambda p: c + np.array([p[0], p[1], -p[1] * 0.18])
    ring = lambda r, w: tube([tilt((np.sin(t) * r, np.cos(t) * r)) for t in np.linspace(0, tau, 49)], [w, w], n=6); L += [ring(1.5, 0.028), ring(1.28, 0.014)]
    for k in range(16): t = k / 16 * tau; r1 = 1.95 if k % 4 == 0 else 1.75 if k % 2 == 0 else 1.62; L.append(tube([tilt((np.sin(t) * r, np.cos(t) * r)) for r in np.linspace(1.5, r1, 4)], [0.03, 0.004], n=5))
    return join(L)

def shards(Q, V, J, top):
    """the lava visitor: splinters of black glass that grow from the skull and the shoulders"""
    L = []; r = np.random.RandomState(7); z = J[4][2]; N = B.NAMES.index
    for s in (-1, 1):
        for k, (x, y, zz, l) in enumerate(((.16, -.10, .55, .95), (.42, -.22, .30, 1.25), (.55, -.42, -.05, 1.0), (.30, -.18, -.25, 1.15), (.48, -.62, -.40, .75))): a = np.array([s * x, top + y, z + zz]); d = np.array([s * (.30 + .5 * x), 1.0 - .25 * k * .5, -.75 - .12 * k]) * l + r.randn(3) * .06; L.append(tube(curve(a, a + d * .45 + [0, .08, 0], a + d, n=6), [.15, .12, .008], n=5))
        a = J[N('arm' + ('L' if s > 0 else 'R'))]
        for x, zz, l in ((-.15, .05, .95), (.22, -.10, .75), (-.50, -.15, .65)): b = a + [s * x, .30, zz]; d = np.array([s * (.45 + x), 1.0, -.45]) * l; L.append(tube(curve(b, b + d * .5, b + d, n=5), [.19, .13, .01], n=5, bone='chest' if 'chest' in B.NAMES else B.NAMES[2]))
    return join(L)
def wings(Q, V, J, top):
    """the lantern visitor: four moth wings and two feelers with a light at the tip"""
    L = []; z = J[4][2]; back = B.NAMES[2]; c = J[2]; q = Q[(np.abs(Q[:, 0]) < .6) & (np.abs(Q[:, 1] - c[1] - .9) < .5)]; zb = q[:, 2].min() - .02
    def half(p, a, b): p = dict(p); p['uv'] = np.stack([p['uv'][:, 1], .5 + (a + (b - a) * p['uv'][:, 0]) * .5], 1); return p
    for s in (-1, 1):
        a = np.array([s * .22, top - .12, z + .45]); L.append(tube(curve(a, a + [s * .25, .75, .25], a + [s * .75, 1.25, .45], a + [s * 1.05, 1.10, .85], n=14), [.045, .03, .02, .015], v0=.0, v1=.42)); tip = a + [s * 1.05, 1.10, .85]; L.append(tube([tip + [0, y, 0] for y in np.linspace(-.075, .075, 5)], [.01, .07, .08, .07, .01], n=8, v0=.46, v1=.5))
        for k, (r0, r1, spread) in enumerate((([.15, 1.25], [4.6, 3.6], 1), ([.15, .65], [3.4, -1.9], 0))):
            n = 15; f = np.linspace(0, 1, n); e0, e1 = [], []
            for t in f:
                th = (1.02 - 1.05 * t) if k == 0 else (-.05 - 1.15 * t); R = (4.7 * (np.sin(np.pi * (t * .72 + .24)) ** .55) if k == 0 else 3.5 * (np.sin(np.pi * (t * .78 + .14)) ** .6)) * (1 + .035 * np.cos(t * 26)); d = np.array([s * np.cos(th) * .86, np.sin(th), -.50 * np.cos(th)]); o = np.array([s * .16, c[1] + (1.35 - .35 * t if k == 0 else .95 - .35 * t), zb]); e0.append(o); e1.append(o + d * R)
            L.append(half(sheet(np.array(e0), np.array(e1), n, 9, back, .04), 0, 1))
    return join(L)
def bolts(Q, V, J, top):
    """the harbour machine: ear discs, an aerial, a neck ring and round shoulder plates"""
    N = B.NAMES.index; L = []; h = J[N('eyeL')]; z = J[4][2] + .35; w = np.abs(Q[np.abs(Q[:, 1] - h[1]) < .3][:, 0]).max()
    for s in (-1, 1):
        x = lambda d: np.array([s * (w + d), h[1] - .05, z]); L += [tube([x(d) for d in (-.12, -.02, .10, .12, .13)], [.34, .34, .32, .26, .01], n=14, v0=0, v1=.45), tube([x(d) for d in (.12, .20, .22, .23)], [.15, .15, .12, .01], n=10, v0=.55, v1=.85)]
        a, o = J[N('arm' + ('L' if s > 0 else 'R'))], np.array([s * .55, .62, 0]); o /= np.linalg.norm(o); a = a + [s * .02, .02, 0]; L.append(tube([a + o * d for d in (.18, .34, .50, .60, .64)], [.92, .86, .62, .32, .01], n=14, bone='arm' + ('L' if s > 0 else 'R'), v0=0, v1=.45)); L += [tube([a + o * (.40 + .02 * k) + np.array([0, .0, .0]) + np.cross(o, [0, 0, 1.]) * .62 * np.cos(t) + np.array([0, 0, 1.]) * .62 * np.sin(t) + o * d for d in (0, .07, .08)], [.07, .06, .01], n=6, bone='arm' + ('L' if s > 0 else 'R'), v0=.55, v1=.7) for k, t in enumerate(np.linspace(0, tau, 6, endpoint=False))]
    b = np.array([.42, top - .10, z - .05]); L += [tube([b, b + [.03, .7, -.05], b + [.05, 1.35, -.12]], [.045, .03, .02], n=6, v0=.55, v1=.8), tube([b + [.05, 1.35 + y, -.12] for y in np.linspace(-.09, .09, 5)], [.01, .08, .10, .08, .01], n=8, v0=.92, v1=1)]
    n = J[N('neck')]; q = Q[np.abs(Q[:, 1] - n[1] - .25) < .15]; q = q[np.hypot(q[:, 0], q[:, 2] - n[2]) < 1.3]; R = np.hypot(q[:, 0], q[:, 2] - n[2]).max() + .04; R = min(R, .95)
    L += [tube([n + [np.sin(t) * R, .28 + y, np.cos(t) * R] for t in np.linspace(0, tau, 25)], [.085, .085], n=7, v0=.05 if y == 0 else .55, v1=.45 if y == 0 else .85) for y in (0, .19)]
    return join(L)
