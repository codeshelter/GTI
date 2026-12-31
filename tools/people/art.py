"""Our own prints and surfaces: batik, sarong cloth, skins of the visitors from far away. All pictures are float arrays 0..1."""
import numpy as np
from scipy import ndimage as nd
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
line = lambda d, w, s=0.012: 1 - smooth(w, w + s, np.abs(d))
def noise(shape, size, seed=0, octaves=4):
    r = np.random.RandomState(seed); out = np.zeros(shape, np.float32); amp = 1; tot = 0
    for o in range(octaves):
        n = max(2, int(max(shape) / size)); g = r.rand(n + 3, n + 3).astype(np.float32)
        y = np.linspace(0, n * shape[0] / max(shape), shape[0]); x = np.linspace(0, n * shape[1] / max(shape), shape[1])
        out += amp * nd.map_coordinates(g, np.meshgrid(y, x, indexing='ij'), order=1 if n > 200 else 3, mode='wrap'); tot += amp; amp *= 0.5; size = max(1.5, size / 2)
    return out / tot

# every print takes points (u, v), one motif per unit, and gives 0 = ground .. 1 = drawn, plus a second colour
def kawung(u, v):
    a, b = u % 1 - 0.5, v % 1 - 0.5; p, q = np.abs(a), np.abs(b); k = np.maximum(p, q); w = np.minimum(p, q)      # four palm fruits around a point
    d = np.sqrt(((p + q) / 1.414 - 0.35) ** 2 / 0.075 + ((p - q) / 1.414) ** 2 / 0.026); return smooth(1.06, 0.96, d) * (1 - line(p - q, 0.012) * smooth(0.9, 0.6, d)) * (1 - 0.9 * line(d - 0.78, 0.035, 0.03)), line(np.hypot(a, b), 0.05) + line(np.hypot(p - 0.5, q - 0.5), 0.05)
def parang(u, v):
    s = u + v; t = (u - v); k = np.floor(s); f = s % 1; wave = 0.16 * np.sin(6.283 * (t * 1.6 + k * 0.5)); band = smooth(0.12, 0.16, f + wave * 0) * smooth(0.98, 0.94, f)
    knife = line((f - 0.54) - 0.24 * np.sin(6.283 * t * 1.6), 0.085, 0.02); eye = smooth(0.12, 0.09, np.hypot(f - 0.54 - 0.24 * np.sign(np.sin(6.283 * t * 1.6)), ((t * 3.2) % 1 - 0.5) / 3.2)); return np.clip(knife + eye * 0.8, 0, 1) * band + (1 - band) * line(f - 0.05, 0.02), eye
def mendung(u, v):
    i, j = np.floor(u - 0.5 * (np.floor(v) % 2)), np.floor(v); a, b = (u - 0.5 * (j % 2)) % 1 - 0.5, v % 1 - 0.5
    r = np.minimum.reduce([np.hypot(a * 1.0, (b + 0.05) * 1.7), np.hypot((a - 0.24), (b + 0.15) * 1.7) + 0.12, np.hypot((a + 0.24), (b + 0.15) * 1.7) + 0.12, np.hypot(a - 0.08, (b - 0.16) * 1.6) + 0.13]); n = np.floor(r * 11); return np.where(r < 0.47, 1 - n / 6, 0) * (1 - 0.6 * line(r * 11 % 1 - 0.5, 0.45, 0.05) * 0), line(r - 0.45, 0.018)
def ceplok(u, v):
    a, b = u % 1 - 0.5, v % 1 - 0.5; r, t = np.hypot(a, b), np.arctan2(b, a); star = smooth(0.02, 0, r - 0.27 - 0.09 * np.cos(8 * t)) ; edge = line(np.abs(a) + np.abs(b) - 0.5, 0.022); return np.clip(star * (1 - line(r - 0.17, 0.02)) + edge, 0, 1), smooth(0.09, 0.07, r)
def tartan(u, v):      # sarong
    f = lambda x: 0.5 * smooth(0.1, 0.14, x % 1) * smooth(0.56, 0.52, x % 1) + 0.35 * line(x % 1 - 0.75, 0.03) + 0.2 * line(x % 1 - 0.86, 0.015); return np.clip(f(u) + f(v), 0, 1), line(u % 1 - 0.75, 0.02) * line(v % 1 - 0.75, 0.02)
PRINT = dict(kawung=kawung, parang=parang, mendung=mendung, ceplok=ceplok, tartan=tartan)
def cloth(kind, size, repeat, ground, drawn, second, turn=0):
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) / size * repeat; c, s = np.cos(turn), np.sin(turn); a, b = PRINT[kind](x * c - y * s, x * s + y * c); a, b = np.clip(a, 0, 1)[..., None], np.clip(b, 0, 1)[..., None]
    p = np.array(ground) * (1 - a) + np.array(drawn) * a; p = p * (1 - b) + np.array(second) * b; crack = noise((size, size), size / 40, 5, 3)[..., None]; return p * (0.9 + 0.2 * crack)
def bumps(h, strength):
    """height picture to a normal map (up is +green)"""
    gy, gx = np.gradient(h.astype(np.float32)); n = np.dstack([-gx * strength, gy * strength, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5
def spread(rgb, a, n=24):
    """carry the colour a little way out over the empty part, so edges stay clean"""
    i = nd.distance_transform_edt(a < 0.5, return_distances=False, return_indices=True); return rgb[i[0], i[1]]
def cells(X, seed=0):
    """distance to the nearest and the second nearest of many scattered points: stones, cracks and plates"""
    i = np.floor(X).astype(np.int64); f1 = np.full(X.shape[:-1], 9., np.float32); f2 = f1.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                j = i + [a, b, c]; h = (j[..., 0] * 73856093) ^ (j[..., 1] * 19349663) ^ (j[..., 2] * 83492791) ^ (seed * 2654435); o = np.stack([((h * m) % 1000003) / 1000003. for m in (1, 7919, 104729)], -1); d = np.sqrt(((j + o - X) ** 2).sum(-1)).astype(np.float32); f2 = np.where(d < f1, f1, np.minimum(f2, d)); f1 = np.minimum(f1, d)
    return f1, f2
