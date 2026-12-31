"""Leaves: builds the picture with twigs, palm fronds, grass and ferns that trees and plants in the game are made of,
out of single photographed leaves (CC0, from Poly Haven models).
  python leaves.py <folder for downloads> ../../nyata
nyata/daun.webp     4 x 4 squares of colour, leaf colours spread past the edges so no dark rim shows
nyata/daun_a.webp   green = where there is a leaf; red, blue = slope of the leaf"""
import sys, os, urllib.request, concurrent.futures as F
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
SRC = {'island_tree_01': 'leaves_', 'tree_small_02': 'leaves_', 'jacaranda_tree': 'leaves_', 'shrub_01': '', 'shrub_02': '', 'shrub_03': '', 'fern_02': '', 'grass_medium_01': '', 'grass_medium_02': ''}
C = 1024      # working size of one square; the result is half of it
rng = np.random.default_rng(45)
def get(d, n, m, e):
    f = f'{d}/{n}_{m}.{e}'
    if not os.path.exists(f):
        u = f'https://dl.polyhaven.org/file/ph-assets/Models/{e}/1k/{n}/{n}_{m}_1k.{e}'
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'asset-fetch'}), timeout=60).read())
    return f
def grey(f):
    a = np.asarray(Image.open(f)); a = a[..., 0] if a.ndim == 3 else a; return a.astype(np.float32) / (65535 if a.dtype == np.uint16 or a.max() > 255 else 255)
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def sprites(d, n, least=2500, open_=2, tip_up=True):      # every separate leaf in a photo: [colour, mask, slope] standing upright, stem down
    p = SRC[n]; c = lin(np.asarray(Image.open(get(d, n, p + 'diff', 'jpg')).convert('RGB')) / 255.); a = grey(get(d, n, p + 'alpha', 'png')); r = np.asarray(Image.open(get(d, n, p + 'nor_gl', 'jpg')).convert('RGB')) / 127.5 - 1
    solid = nd.binary_dilation(nd.binary_opening(a > 0.5, iterations=open_), iterations=open_ + 1) if open_ else a > 0.5; lab, k = nd.label(solid); out = []
    for i, s in enumerate(nd.find_objects(lab)):
        m = (lab[s] == i + 1) * a[s]; h, w = m.shape
        if m.sum() < least or h > 1000 and w > 200: continue
        out.append((np.dstack([c[s], m, r[s][..., :2]]).astype(np.float32), m.sum()))
    return [o[0] for o in out]
SMALL = {}
def turn(sp, L, W, ang):      # leaf scaled to L long, W wide (0 = keep shape), pointing to angle ang (0 = right, 90 = up): image, and where the stem is
    h, w = sp.shape[:2]; r = min(1, max(L / h, (W or 0) / w) * 1.25); key = (id(sp), round(r * 12))
    if r < 0.85:      # shrink big photos once, not for every leaf
        if key not in SMALL: r = max(1, key[1]) / 12; SMALL[key] = nd.zoom(nd.gaussian_filter(sp, (0.4 / r, 0.4 / r, 0)), (r, r, 1), order=1)
        sp = SMALL[key]
    h, w = sp.shape[:2]; fy = L / h; fx = W / w if W else fy; t = np.radians(ang - 90); ct, st = np.cos(t), np.sin(t); n = int(np.ceil(np.hypot(w * fx, h * fy))) * 2 + 4; o = np.zeros((n, n, 6), np.float32); c = n / 2
    yy, xx = np.mgrid[0:n, 0:n]; dx, dy = xx - c, yy - c; u = (ct * dx - st * dy) / fx + w / 2; v = (st * dx + ct * dy) / fy + h - 1      # stem in the middle of the bottom edge
    ok = (u >= 0) & (u < w - 1) & (v >= 0) & (v < h - 1); U, V = u[ok], v[ok]; i, j = U.astype(np.int32), V.astype(np.int32); a, b = (U - i)[:, None].astype(np.float32), (V - j)[:, None].astype(np.float32)
    o[ok] = (sp[j, i] * (1 - a) + sp[j, i + 1] * a) * (1 - b) + (sp[j + 1, i] * (1 - a) + sp[j + 1, i + 1] * a) * b
    a, b = o[..., 4].copy(), o[..., 5].copy(); o[..., 4] = ct * a - st * b; o[..., 5] = st * a + ct * b; return o
class Card:
    def __init__(s, w=C, h=C): s.w, s.h = w, h; s.c = np.zeros((h, w, 3), np.float32); s.a = np.zeros((h, w), np.float32); s.n = np.zeros((h, w, 2), np.float32)
    def put(s, im, x, y, tone=(1, 1, 1), shade=0.45, lean=(0, 0)):      # paste with a soft shadow on what lies below
        n = im.shape[0]; x0, y0 = int(round(x - n / 2)), int(round(y - n / 2)); a0, b0 = max(0, -x0), max(0, -y0); a1, b1 = min(n, s.w - x0), min(n, s.h - y0)
        if a1 <= a0 or b1 <= b0: return
        q = im[b0:b1, a0:a1]; S = (slice(y0 + b0, y0 + b1), slice(x0 + a0, x0 + a1)); m = np.clip(q[..., 3:4], 0, 1)
        if shade: sh = nd.gaussian_filter(np.pad(m[..., 0], 8), 5)[2:-14, 8:-8] if m.shape[0] > 16 else m[..., 0]; s.c[S] *= 1 - shade * sh[:m.shape[0], :m.shape[1], None]
        s.c[S] = s.c[S] * (1 - m) + q[..., :3] * np.float32(tone) * m; s.n[S] = s.n[S] * (1 - m) + (q[..., 4:6] + np.float32(lean)) * m; s.a[S] = np.maximum(s.a[S], m[..., 0])
    def stick(s, x0, y0, x1, y1, w0, w1, col):      # a tapering twig
        im = Image.new('L', (s.w, s.h)); d = ImageDraw.Draw(im); l = max(1e-3, np.hypot(x1 - x0, y1 - y0)); nx, ny = -(y1 - y0) / l, (x1 - x0) / l
        d.polygon([(x0 + nx * w0, y0 + ny * w0), (x1 + nx * w1, y1 + ny * w1), (x1 - nx * w1, y1 - ny * w1), (x0 - nx * w0, y0 - ny * w0)], fill=255); m = nd.gaussian_filter(np.asarray(im) / 255., 0.8)[..., None]
        s.c = s.c * (1 - m) + np.float32(col) * m * (0.75 + 0.25 * rng.random()); s.a = np.maximum(s.a, m[..., 0]); s.n = s.n * (1 - m)
WOOD = (0.10, 0.065, 0.035)
def twig(leaves, count, size, tone, spread=1.0, wide=0, width=0.42, wood=WOOD, droop=0):      # a branch end: twigs fan out from the bottom, leaves in layers from dark to light
    k = Card(); ends = []; n = 9
    for i in range(n):
        a = np.radians(90 + (i / (n - 1) - 0.5) * 185 * spread + rng.normal(0, 6)); L = C * (0.40 + 0.09 * np.cos(a - np.pi / 2) + rng.uniform(-0.04, 0.05)); x0, y0 = C / 2, C * (0.86 - 0.10 * rng.random()); x1, y1 = x0 + np.cos(a) * L * 1.02, y0 - np.sin(a) * L * 1.22 + droop * abs(np.cos(a)) * L
        k.stick(x0, y0, x1, y1, 5, 1.6, wood); ends.append((x0, y0, x1, y1, np.degrees(a)))
    k.stick(C / 2, C - 1, C / 2, C * 0.76, 8, 6, wood); order = []
    for j in range(count):
        e = ends[rng.integers(n)]; t = 0.18 + 0.86 * rng.random() ** 0.75; order.append((e, t))
    for j, (e, t) in enumerate(order):
        x, y = e[0] + (e[2] - e[0]) * t, e[1] + (e[3] - e[1]) * t; ang = e[4] + rng.choice([-1, 1]) * rng.uniform(12, 78) * (1.15 - t * 0.6) - droop * 20; z = j / count; sp = leaves[rng.integers(len(leaves))]; s = size * rng.uniform(0.72, 1.18) * (1.12 - 0.3 * t)
        im = turn(sp, s, s * width * rng.uniform(0.75, 1.1) if wide else 0, ang); v = (0.42 + 0.66 * z) * rng.uniform(0.86, 1.14); hue = rng.normal(0, 0.05); k.put(im, x, y, (tone[0] * v * (1 + hue), tone[1] * v, tone[2] * v * (1 - hue)), 0.5, rng.normal(0, 0.22, 2))
    return k
def frond(leaf, n, length, wild, tones, rib, taper=0.5, gap=0.0):      # a palm leaf lying along x, stem at the left
    k = Card(C * 2, C); m = C / 2; todo = []
    for i in range(n):
        for s in (-1, 1):
            if rng.random() < gap: continue
            t = (i + rng.random() * 0.5) / n; todo.append((rng.random(), 0.05 + 0.93 * t, s))
    for z, t, s in sorted(todo):
        L = length * (0.42 + 0.58 * np.sin(np.pi * min(1, t * 0.92 + 0.12)) ** 0.7) * (1 - taper * t ** 3); a = s * (68 - 46 * t ** 1.5 + rng.normal(0, wild)); q = tones[rng.integers(len(tones))]; v = 0.62 + 0.5 * z; x = 24 + t * (2 * C - 60 - L * 0.55 * t)
        k.put(turn(leaf[rng.integers(len(leaf))], L * rng.uniform(0.86, 1.06), rng.uniform(26, 38), a), x, m, (q[0] * v, q[1] * v, q[2] * v), 0.35, rng.normal(0, 0.15, 2))
    k.stick(0, m, 2 * C - 210, m, 12, 2, rib); k.stick(0, m - 3, 2 * C - 260, m - 1, 4, 1, tuple(min(1, v * 1.7) for v in rib)); return k
def banana(dead=False):
    h, w = C // 2, C * 2; y, x = np.mgrid[0:h, 0:w].astype(np.float32); t = x / w; m = h / 2; v = (y - m) / m; half = 0.86 * np.sin(np.pi * np.clip(t * 0.94 + 0.05, 0, 1)) ** 0.55; ed = half * (1 + 0.03 * np.sin(x * 0.021))
    side = np.abs(v); lane = x - side * 95; vein = nd.gaussian_filter(rng.random(w * 2).astype(np.float32), 1.6); vein = (vein - vein.mean()) / vein.std(); g = vein[np.clip(lane + 400, 0, w * 2 - 1).astype(int)]; tone = 1 + 0.10 * g + 0.10 * (1 - side); cut = np.ones_like(x)
    for _ in range(34):
        c0 = rng.uniform(0.12, 0.96) * w; s = rng.choice([-1, 1]); d = rng.uniform(0.15, 0.85); wd = rng.uniform(4, 22); cut *= ~((np.sign(v) == s) & (side > d * half) & (np.abs(lane - c0 + 95 * d) < wd * (side - d * half) / np.maximum(half - d * half, 0.05)))
    a = nd.gaussian_filter(((side < ed) * cut).astype(np.float32), 0.8); col = np.float32([0.30, 0.19, 0.08] if dead else [0.11, 0.24, 0.035]) * tone[..., None]; yel = np.clip((side / np.maximum(ed, 0.05) - 0.86) * 6, 0, 1)[..., None]; col = col * (1 - yel * 0.6) + np.float32([0.32, 0.27, 0.07]) * yel * 0.6
    k = Card(w, h); k.c = col.astype(np.float32); k.a = a; k.n[..., 0] = 0.10 * g; k.n[..., 1] = np.sign(v) * -0.35 * (1 - side); k.stick(0, m, w - 60, m, 13, 2, (0.26, 0.20, 0.08) if dead else (0.30, 0.42, 0.12)); return k
def tuft(blades, extra, n, height, lean, tone, wd=(16, 30)):      # grass standing on the lower edge
    k = Card()
    for i in range(n):
        x = C / 2 + rng.normal(0, C * 0.15); a = 90 + (C / 2 - x) / C * lean + rng.normal(0, 13); v = 0.5 + 0.6 * i / n; q = tone[rng.integers(len(tone))]; k.put(turn(blades[rng.integers(len(blades))], height * rng.uniform(0.5, 1.05), rng.uniform(*wd), a), x, C - 2, (q[0] * v, q[1] * v, q[2] * v), 0.3, rng.normal(0, 0.2, 2))
    return k
def main(dl, out):
    os.makedirs(dl, exist_ok=True); os.makedirs(out, exist_ok=True); jobs = [(n, p + m, e) for n, p in SRC.items() for m, e in (('diff', 'jpg'), ('nor_gl', 'jpg'), ('alpha', 'png'))]
    with F.ThreadPoolExecutor(8) as x: list(x.map(lambda j: get(dl, *j), jobs))
    broad = sprites(dl, 'island_tree_01', 9000); heart = sprites(dl, 'shrub_03', 9000); heart = [s for s in heart if 0.95 < s.shape[0] / s.shape[1] < 1.6]; slim = [s for s in sprites(dl, 'shrub_02', 5000) if 2.2 < s.shape[0] / s.shape[1] < 6]
    comp = [np.rot90(s, 1).copy() for s in sprites(dl, 'jacaranda_tree', 9000, 0)]; fern = sprites(dl, 'fern_02', 8000, 1); blade = [s for s in sprites(dl, 'grass_medium_02', 3000, 0) if s.shape[0] > 5 * s.shape[1]]; nettle = [s for s in sprites(dl, 'shrub_01', 12000) if 1.15 < s.shape[0] / s.shape[1] < 1.8 and s[..., 1].sum() > 1.5 * s[..., 0].sum()]
    for s in comp: a, b = s[..., 4].copy(), s[..., 5].copy(); s[..., 4], s[..., 5] = -b, a
    print({k: len(v) for k, v in dict(broad=broad, heart=heart, slim=slim, comp=comp, fern=fern, blade=blade, nettle=nettle).items()})
    straight = [s for s in blade if s.shape[0] > 6 * s.shape[1]] or blade; pt = [(0.62, 0.92, 0.55), (0.5, 0.8, 0.5), (0.8, 1.0, 0.55)]
    def ferns():
        k = Card(); [k.put(turn(fern[i % len(fern)], C * rng.uniform(0.62, 0.86), 0, 90 + (i - 5) * 15 + rng.normal(0, 4)), C / 2, C - 4, tuple(np.array([0.75, 0.95, 0.7]) * (0.6 + 0.05 * i))) for i in rng.permutation(11)]; return k
    def dry():
        d = frond(straight, 60, C * 0.46, 12, [(1.1, 0.72, 0.42), (0.9, 0.55, 0.3)], (0.22, 0.13, 0.06), gap=0.12); h = Card(C * 2, C // 2); h.c, h.a, h.n = d.c[C // 4:C * 3 // 4], d.a[C // 4:C * 3 // 4], d.n[C // 4:C * 3 // 4]; return h
    cells = [(0, 0, lambda: twig(broad, 250, 165, (0.72, 0.95, 0.95), 1.0)), (1, 0, lambda: twig(broad, 210, 185, (0.60, 0.88, 0.9), 0.95)), (2, 0, lambda: twig(broad + slim, 400, 135, (0.40, 0.62, 0.62), 1.0)), (3, 0, lambda: twig(slim, 260, 185, (0.62, 1.02, 0.6), 0.85, droop=0.25)),
             (0, 1, lambda: twig(comp, 46, 400, (0.85, 1.0, 0.9), 1.0)), (1, 1, lambda: twig(heart + nettle, 120, 190, (0.62, 0.9, 0.8), 1.05)), (2, 1, ferns), (3, 1, lambda: tuft(blade, None, 150, C * 0.8, 70, [(0.6, 0.85, 0.6), (0.75, 0.95, 0.6), (0.9, 0.9, 0.7)])),
             (0, 2, lambda: frond(straight, 74, C * 0.46, 4, pt, (0.30, 0.30, 0.10))), (2, 2, lambda: frond(straight, 92, C * 0.42, 15, [(0.42, 0.70, 0.40), (0.34, 0.60, 0.36), (0.6, 0.8, 0.4)], (0.22, 0.24, 0.08), gap=0.05)),
             (0, 3, banana), (0, 3.5, dry), (2, 3, lambda: twig(broad, 26, 150, (1.25, 0.72, 0.5), 1.0)), (3, 3, lambda: tuft(blade, None, 110, C * 0.92, 45, [(1.0, 0.9, 0.6), (0.8, 0.9, 0.55), (1.2, 0.95, 0.65)], (12, 22)))]
    A = Card(C * 4, C * 4); kids = []
    for i, (cx, cy, make) in enumerate(cells):      # one process for each square, four at a time
        if len(kids) >= 4: os.waitpid(kids.pop(0), 0)
        pid = os.fork()
        if not pid:
            globals()['rng'] = np.random.default_rng(100 + i); k = make(); np.savez(f'{dl}/cell{i}.npz', c=k.c, a=k.a, n=k.n); os._exit(0)
        kids.append(pid)
    for q in kids: os.waitpid(q, 0)
    for i, (cx, cy, make) in enumerate(cells): z = np.load(f'{dl}/cell{i}.npz'); h, w = z['a'].shape; S = (slice(int(cy * C), int(cy * C) + h), slice(cx * C, cx * C + w)); A.c[S], A.a[S], A.n[S] = z['c'], z['a'], z['n']
    A.a[-140:, -140:] = 1; A.c[-140:, -140:] = 0.5; A.n[-140:, -140:] = 0
    half = lambda v: v.reshape(C * 2, 2, C * 2, 2, -1).mean((1, 3)); al = half(A.a[..., None]); col = half(A.c * A.a[..., None]) / np.maximum(al, 1e-4); nr = half(A.n * A.a[..., None]) / np.maximum(al, 1e-4); al = al[..., 0]; N = C // 2
    for cy in range(4):      # spread the colours past the leaves, square by square
        for cx in range(4):
            S = (slice(cy * N, cy * N + N), slice(cx * N, cx * N + N)); i = nd.distance_transform_edt(al[S] < 0.35, return_distances=False, return_indices=True); col[S] = nd.gaussian_filter(col[S][tuple(i)], (1.2, 1.2, 0)) * (al[S] < 0.35)[..., None] + col[S] * (al[S] >= 0.35)[..., None]; nr[S] = nr[S][tuple(i)]
    im = lambda a: Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255 + 0.5)); im(srgb(col)).save(f'{out}/daun.webp', quality=84, method=6); im(np.dstack([nr[..., 0] * 0.5 + 0.5, al, nr[..., 1] * 0.5 + 0.5])).save(f'{out}/daun_a.webp', quality=88, method=6)
    im(srgb(col * al[..., None] + 0.55 * (1 - al[..., None]))).save(f'{dl}/look.png'); print([os.path.getsize(f'{out}/{f}') // 1000 for f in ('daun.webp', 'daun_a.webp')])
main(sys.argv[1], sys.argv[2])
