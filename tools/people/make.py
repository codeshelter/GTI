"""Makes one person: python3 make.py <name|all> <folder>. Needs MH_DATA (the data folder of MakeHuman), numpy, scipy, Pillow. pack.mjs then makes the files of the game."""
import json, sys, os, zlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import body as B, art, wear
Image.MAX_IMAGE_PIXELS = None
ASIA = {'asian': .82, 'caucasian': .14, 'african': .04}; EAST = {'african': .74, 'asian': .16, 'caucasian': .10}; ICE = {'caucasian': .5, 'asian': .3, 'african': .2}
CREAM, SOGA, INK, INDIGO, GOLD, RED = (.93, .88, .76), (.42, .20, .09), (.09, .06, .05), (.10, .16, .36), (.86, .62, .22), (.58, .10, .09)
F = lambda n: f'skins/textures/{n}_diffuse.png'
SOFT = [('head/head-oval', .4), ('nose/nose-width2-incr', .25)]
# print: (motif, ground, drawn, second, repeats), or None for plain woven cloth that takes any colour
PEOPLE = {
 'raka':   dict(g=1, age=24, race=ASIA, muscle=.62, weight=.44, height=0.44, skin=F('young_lightskinned_male').replace('_diffuse.png', '_diffuse2.png'), tone=(0.74, 0.55, 0.42), wear=['male_casualsuit04', 'shoes05'], hair='short02', dye=(.16, .13, .12), brow='002', shirt=None, chest='mendung', extra=SOFT + [('chin/chin-width-incr', .3)]),
 'ayu':    dict(g=0, age=23, race=ASIA, muscle=.46, weight=.42, height=0.44, cup=.42, skin='skins/textures/young_lightskinned_female_diffuse3.png', tone=(0.83, 0.65, 0.52), wear=['female_casualsuit01', 'shoes06'], hair='long01', dye=(.13, .095, .085), brow='010', shirt=None, chest='kawung', lash=1, extra=SOFT + [('mouth/mouth-lowerlip-volume-incr', .3)]),
 'budi':   dict(g=1, age=54, race=ASIA, muscle=.45, weight=.66, height=0.36, skin=F('middleage_lightskinned_male').replace('_diffuse.png', '_diffuse2.png'), tone=(0.66, 0.48, 0.36), wear=['male_casualsuit03', 'shoes01'], hair='short04', dye=(.42, .40, .38), brow='004', shirt=('parang', CREAM, SOGA, INK, 17), hat='peci', extra=SOFT),
 'siti':   dict(g=0, age=27, race=ASIA, muscle=.42, weight=.48, height=0.42, cup=.4, skin='skins/textures/young_lightskinned_female_diffuse2.png', tone=(0.82, 0.64, 0.51), wear=['male_casualsuit02', 'shoes05'], brow='011', shirt=None, hat='hijab', lash=1, extra=SOFT),
 'yosua':  dict(g=1, age=27, race=EAST, muscle=.72, weight=.48, height=0.46, skin=F('young_darkskinned_male'), tone=(0.36, 0.245, 0.18), wear=['male_casualsuit06', 'shoes05'], hair='afro01', dye=(.12, .10, .09), brow='001', shirt=None, chest='ceplok', extra=[]),
 'sri':    dict(g=0, age=58, race=ASIA, muscle=.4, weight=.62, height=0.32, cup=.5, skin='skins/textures/middleage_lightskinned_female_diffuse2.png', tone=(0.72, 0.54, 0.42), wear=['female_elegantsuit01', 'shoes03'], hair='ponytail01', dye=(.50, .48, .48), brow='007', shirt=('ceplok', (.90, .84, .86), (.99, .97, .95), GOLD, 22), long=('kawung', CREAM, SOGA, INK, 13), lash=1, extra=SOFT),
 'joko':   dict(g=1, age=47, race=ASIA, muscle=.60, weight=.36, height=0.34, skin=F('middleage_lightskinned_male').replace('_diffuse.png', '_diffuse2.png'), tone=(0.55, 0.375, 0.265), wear=['male_casualsuit02', 'shoes04'], hair='short04', dye=(.10, .09, .09), brow='005', shirt=None, hat='caping', extra=SOFT + [('cheek/*-cheek-volume-decr', .4)]),
 'rahman': dict(g=1, age=35, race=ASIA, muscle=.68, weight=.55, height=0.5, skin=F('young_lightskinned_male').replace('_diffuse.png', '_diffuse3.png'), tone=(0.68, 0.5, 0.375), wear=['male_casualsuit01', 'shoes03'], hair='short04', dye=(.07, .06, .06), brow='003', shirt=('plain', (.52, .44, .30)), pants=('plain', (.27, .21, .15)), hat='cap', extra=SOFT + [('chin/chin-width-incr', .5)]),
 'agus':   dict(g=1, age=70, race=ASIA, muscle=.38, weight=.42, height=0.32, skin='skins/textures/old_lightskinned_male_diffuse2.png', tone=(0.62, 0.45, 0.345), wear=['male_casualsuit03', 'shoes04'], hair='short01', dye=(.85, .85, .85), brow='006', shirt=('kawung', INDIGO, CREAM, GOLD, 17), hat='udeng', extra=SOFT),
 'putri':  dict(g=0, age=30, race=ASIA, muscle=.45, weight=.46, height=0.47, cup=.45, skin='skins/textures/young_lightskinned_female_diffuse3.png', tone=(0.8, 0.62, 0.5), wear=['female_elegantsuit01', 'shoes03'], hair='bob02', dye=(.17, .125, .11), brow='009', shirt=('mendung', (.42, .05, .09), (.74, .27, .20), GOLD, 20), long=('plain', (.62, .62, .62)), lash=1, extra=SOFT + [('nose/nose-point-up', .2)]),
 'maria':  dict(g=0, age=26, race=EAST, muscle=.52, weight=.46, height=0.45, cup=.42, skin='skins/textures/young_darkskinned_female_diffuse.png', tone=(0.40, 0.27, 0.20), wear=['female_casualsuit01', 'shoes05'], hair='afro01', dye=(.11, .09, .08), brow='010', shirt=None, chest='mendung', lash=1, extra=[('mouth/mouth-lowerlip-volume-incr', .4)]),
 'wayan':  dict(g=1, age=21, race=ASIA, muscle=.55, weight=.42, height=0.47, skin=F('young_lightskinned_male').replace('_diffuse.png', '_diffuse3.png'), tone=(0.62, 0.44, 0.33), wear=['male_casualsuit04', 'shoes05'], hair='short01', dye=(.12, .09, .075), brow='001', shirt=None, hat='udeng', extra=SOFT + [('chin/chin-height-incr', .2)]),
 'dewi':   dict(g=0, age=34, race=ASIA, muscle=.5, weight=.52, height=0.40, cup=.45, skin='skins/textures/young_lightskinned_female_diffuse2.png', tone=(0.70, 0.52, 0.40), wear=['female_casualsuit01', 'shoes06'], hair='braid01', dye=(.10, .08, .075), brow='007', shirt=None, chest='ceplok', lash=1, extra=SOFT + [('cheek/*-cheek-volume-incr', .3)]),
 'lintang': dict(g=.35, age=28, race=ICE, muscle=.45, weight=.28, height=.92, cup=.1, skin='skins/textures/young_lightskinned_female_diffuse3.png', tone=(1, 1, 1), wear=['male_elegantsuit01'], brow=None, alien='star', add='crown', extra=[('eyes/*-eye-scale-incr', 1.0), ('eyes/*-eye-height2-incr', .5), ('eyes/*-eye-corner2-up', 1.0), ('nose/nose-scale-horiz-decr', .9), ('nose/nose-scale-vert-decr', .6), ('mouth/mouth-scale-horiz-decr', .7), ('ears/*-ear-shape-pointed', 1.0), ('ears/*-ear-scale-vert-incr', .7), ('neck/neck-scale-vert-incr', .8), ('chin/chin-width-decr', .8)]),
 'segara': dict(g=.8, age=30, race=ICE, muscle=.78, weight=.42, height=.7, cup=.1, skin='skins/textures/young_lightskinned_male_diffuse2.png', tone=(1, 1, 1), wear=['male_casualsuit04'], brow=None, alien='sea', add='fins', extra=[('eyes/*-eye-scale-incr', .9), ('eyes/*-eye-trans-out', .5), ('nose/nose-scale-depth-decr', 1.0), ('nose/nose-width1-incr', .6), ('ears/*-ear-scale-decr', 1.0), ('mouth/mouth-scale-horiz-incr', .7), ('head/head-diamond', .5)]),
 'rimbun': dict(g=.9, age=46, race=ICE, muscle=.85, weight=.55, height=1.0, cup=.1, skin='skins/textures/middleage_lightskinned_male_diffuse2.png', tone=(1, 1, 1), wear=['male_casualsuit04'], brow=None, alien='forest', add='branches', extra=[('head/head-rectangular', .7), ('eyes/*-eye-scale-incr', .4), ('nose/nose-width2-incr', .9), ('chin/chin-width-incr', .8), ('chin/chin-height-incr', .5), ('ears/*-ear-shape-pointed', 1.0), ('ears/*-ear-scale-vert-incr', 1.0), ('forehead/forehead-trans-forward', .6)]),
 'bara': dict(g=1, age=33, race=ICE, muscle=.95, weight=.6, height=.9, cup=.1, skin='skins/textures/middleage_lightskinned_male_diffuse2.png', tone=(1, 1, 1), wear=['male_casualsuit04'], brow=None, alien='fire', add='shards', extra=[('head/head-square', .8), ('eyes/*-eye-scale-incr', .3), ('eyes/*-eye-corner2-up', .6), ('nose/nose-width2-incr', .7), ('chin/chin-width-incr', 1.0), ('forehead/forehead-trans-forward', .5), ('ears/*-ear-scale-decr', 1.0), ('neck/neck-scale-horiz-incr', .8)]),
 'kunang': dict(g=.25, age=22, race=ICE, muscle=.4, weight=.3, height=.22, cup=.1, skin='skins/textures/young_lightskinned_female_diffuse3.png', tone=(1, 1, 1), wear=['female_casualsuit01'], brow=None, alien='light', add='wings', extra=[('eyes/*-eye-scale-incr', 1.0), ('eyes/*-eye-height2-incr', .8), ('eyes/*-eye-trans-out', .4), ('nose/nose-scale-horiz-decr', .9), ('nose/nose-scale-depth-decr', .7), ('mouth/mouth-scale-horiz-decr', .5), ('chin/chin-width-decr', .7), ('ears/*-ear-scale-decr', 1.0), ('head/head-round', .7)]),
 'besi': dict(g=.9, age=40, race=ICE, muscle=.7, weight=.62, height=.8, cup=.1, skin='skins/textures/middleage_lightskinned_male_diffuse2.png', tone=(1, 1, 1), wear=['male_worksuit01'], brow=None, alien='metal', add='bolts', extra=[('head/head-rectangular', 1.0), ('head/head-square', .6), ('eyes/*-eye-scale-incr', .7), ('nose/nose-scale-depth-decr', 1.0), ('nose/nose-scale-vert-decr', .6), ('mouth/mouth-scale-horiz-incr', .5), ('ears/*-ear-scale-decr', 1.0), ('chin/chin-width-incr', 1.0)]),
}
both = lambda n, w: {'Left' + n: w, 'Right' + n: w}
mouth = lambda n, w: {'MouthLeft' + n: w, 'MouthRight' + n: w}
def plain(n, c):
    """Two pairs of shoes were drawn after real brands: their stripes, marks and labels are painted over."""
    if n not in ('shoes05', 'shoes06'): return c
    H = c.shape[0]; y, x = np.mgrid[0:H, 0:H] / H; l = lum(c); c = c.copy(); sat = c.max(-1) - c.min(-1)
    def box(x0, y0, x1, y1): return (x > x0) & (x < x1) & (y > y0) & (y < y1)
    def over(m, colour, grow=3):
        m = nd.binary_dilation(m, iterations=grow); k = nd.gaussian_filter(m.astype(np.float32), 1.2)[..., None]; g = art.noise((H, H), 60, 3, 7)[..., None] * .05 + .97; c[:] = c * (1 - k) + np.float32(colour) * g * k
    if n == 'shoes05':
        over((box(.215, .53, .385, .72) | box(.585, .55, .775, .705)) & (l < .5), (.79, .77, .75), 5); over(box(.262, .155, .322, .222), (.13, .15, .16)); over(box(.44, .5, .53, .55) & (sat > .1), (.80, .78, .76), 4); over(box(.385, .56, .43, .72) & ((l < .5) | (sat > .1)), (.79, .77, .75), 4); over(box(.53, .56, .61, .72) & ((l < .5) | (sat > .1)), (.79, .77, .75), 4)
    else:
        over(box(.455, .785, .53, .83), (.10, .20, .40)); over(box(.45, .38, .58, .475), (.78, .74, .68)); over(((x < .3) | (x > .7)) & (y > .31) & (y < .95) & (l > .42) & (sat < .3) & ~box(.75, .84, 1, 1), (.16, .30, .55), 4); over(box(.47, .48, .55, .645) & (l > .5), (.16, .30, .55), 4)
    return c

def smiling(V, k=1.0):
    """corners of the mouth out and up, cheeks round"""
    out = np.zeros_like(V); on = np.zeros(B.NV, bool); on[np.unique(B.base['fvert'][B.BODY].astype(int))] = True
    for s, q in ((1, '.L'), (-1, '.R')):
        a, b, l = (B.joint(V, n + q + '____' + e) for n, e in (('oris03', 'tail'), ('oris07', 'tail'), ('levator05', 'head'))); wide = abs(l[0]) - .02; c = np.array([s * wide, (a[1] + b[1]) / 2 - .01, (l[2] + a[2]) / 2])
        for c2, r, move in ((c, (.15, .12, .3), (.055, .085, -.035)), (c + [s * .17, .24, -.08], (.17, .15, .3), (.015, .035, .035)), (c + [s * .02, .10, 0], (.12, .16, .3), (.02, .02, -.012))): q3 = (V - c2) / r; f = np.exp(-(q3 ** 2).sum(1)) * on * art.smooth(-.02, .14, V[:, 0] * s); out += f[:, None] * np.array([s * move[0], move[1], move[2]]) * k
    return out
def expression(V, m): m = dict(m); k = m.pop('smiling', 0); return (B.face(V, m) if m else 0) + (smiling(V, k) if k else 0)
FACES = {'blink': {**both('UpperLidClosed', 1.0), **both('LowerLidUp', .25)}, 'smile': {'smiling': 1.0, 'JawDrop': .07, **both('LowerLidUp', .25), **both('OuterBrowUp', .15)}, 'talk': {'JawDrop': .55, 'lowerLipDown': .25},
         'sad': {**both('InnerBrowUp', 1.0), **mouth('PullDown', .9), **both('UpperLidClosed', .18), 'lowerLipUp': .3}, 'angry': {**both('BrowDown', 1.0), 'NoseWrinkler': .6, 'UpperLipUp': .3, **both('LowerLidUp', .4), 'JawDropStretched': .15}, 'wow': {**both('InnerBrowUp', .9), **both('OuterBrowUp', .9), **both('UpperLidOpen', 1.0), 'JawDrop': .5, 'LipsKiss': .2}}

def img(path, mode='RGBA'): return np.asarray(Image.open(path if os.path.isabs(path) else B.D + path).convert(mode), np.float32) / 255
def size(a, w, h):
    if a.ndim == 2: return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((w, h), Image.LANCZOS))
    return np.dstack([size(a[..., k], w, h) for k in range(a.shape[2])])
lum = lambda a: a[..., :3] @ np.array([.30, .59, .11], np.float32)

def fields(p, rect, w, h):
    """where on the body each spot of a picture lies"""
    out = np.zeros((h, w, 3), np.float32); hit = np.zeros((h, w), bool); u = (p['uv'] - rect[:2]) / (np.array(rect[2:]) - rect[:2]) * [w, h]
    for t, tu in zip(p['T'], p['Tu']):
        q = u[tu]; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 2, [w, h])
        if x1 <= x0 or y1 <= y0: continue
        a, b, c = q; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        y, x = np.mgrid[y0:y1, x0:x1] + 0.5; l = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d; m = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; n = 1 - l - m; ok = (l > -.02) & (m > -.02) & (n > -.02)
        out[y0:y1, x0:x1][ok] = (l[..., None] * p['P'][t[0]] + m[..., None] * p['P'][t[1]] + n[..., None] * p['P'][t[2]])[ok]; hit[y0:y1, x0:x1] |= ok
    i = nd.distance_transform_edt(~hit, return_distances=False, return_indices=True); return out[i[0], i[1]]

def alien_look(kind, X, base, cloth, J):
    """colours and glowing batik lines of a visitor, painted from the place on the body"""
    x, y, z = X[..., 0], X[..., 1], X[..., 2]; N = B.NAMES.index; hy = J[N('eyeL')][1]; A, H = np.abs(J[N('armL')]), J[N('handL')]; A = J[N('armL')]; d = (H - A) / np.linalg.norm(H - A); q = np.dstack([np.abs(x), y, z]) - A; al = q @ d; arm = (al > .25) & (np.linalg.norm(q - al[..., None] * d, axis=-1) < 1.15) & (np.abs(x) > A[0] * .95); side = np.cross(d, [0, 0, 1.]); det = np.clip(base / max(nd.gaussian_filter(base, 25).mean(), .05), .5, 1.5)[..., None]; ax = arm * 1; t = np.where(arm, np.arctan2(q @ side, q[..., 2]) * .55, np.arctan2(x, z + .2)); far = np.linalg.norm(H - A); y = np.where(arm, A[1] - al, y); cuff = art.smooth(.75, .45, np.abs(al - far + .75)) * arm; n = art.noise(base.shape, base.shape[0] / 9, 3, 5)
    shade = art.smooth(-8, 8, y)[..., None]
    if kind == 'star':
        rgb = (np.array([.16, .15, .40]) * (1 - shade) + np.array([.46, .52, .86]) * shade) * (.75 + .5 * n[..., None]); spots = art.smooth(.74, .80, art.noise(base.shape, base.shape[0] / 170, 8, 1)); a, b = art.kawung(t * 2.6, y * 1.25); brow = np.exp(-((y - hy - .75) / .45) ** 2); ex = np.abs(x) - abs(J[N('eyeL')][0]); marks = art.line(np.hypot(ex * .9, y - hy) - .55, .012, .012) * art.smooth(-.1, .25, y - hy) + art.line(x, .014, .012) * art.smooth(hy + .35, hy + .7, y) + sum(art.smooth(.045, .03, np.hypot(ex - .02 - .13 * i, y - hy + .42 + .07 * i)) for i in range(4)); marks = marks * (y > J[N('neck')][1]) * (z > J[N('head')][2]); glow = np.clip(marks + spots * .55 * art.smooth(.55, .7, art.noise(base.shape, base.shape[0] / 4, 21, 2)), 0, 1); col = np.array([.35, .85, 1.0]); rough = .32
        if cloth: a, b = art.kawung(t * 3.0, y * .95); rgb = np.array([.045, .05, .12]) * (1 + .6 * n[..., None]) + np.array([.10, .10, .22]) * a[..., None] * .5; edge = (a > .5) ^ nd.binary_erosion(a > .5, iterations=2); cen = art.smooth(.55, .35, np.abs(x)) * (z > 0); band = np.clip(art.smooth(J[2][1] + 1.7, J[2][1] + 2.1, y) * (ax == 0) + art.smooth(.32, .26, np.abs(y - J[0][1] - .55)) + cuff + art.smooth(J[N('footL')][1] + 1.3, J[N('footL')][1] + .8, y), 0, 1); band[band < .02] = 0; glow = np.clip((edge * .8 + b) * band + art.line(np.abs(x) - .06, .012, .01) * (z > 0) * (y > J[0][1] + .9) * (ax == 0), 0, 1) * .95; rgb = rgb + np.array([.10, .07, .02]) * edge[..., None]; rough = .42
    elif kind == 'sea':
        belly = art.smooth(.0, .9, z - .15 * np.abs(x))[..., None]; band = art.smooth(.45, .62, .5 + .5 * np.sin(y * 3.3 + np.sin(t * 4 + n * 5) * .9 + n * 4))[..., None]; rgb = (np.array([.03, .26, .32]) * (1 - belly) + np.array([.42, .66, .58]) * belly) * (1 - .55 * band * (1 - belly * .6)); sc = art.PRINT['mendung'](t * 9, y * 3.6)[1]; rgb = rgb * (1 - .25 * sc[..., None]) * (.8 + .4 * n[..., None]); glow = (art.smooth(.82, .88, art.noise(base.shape, base.shape[0] / 120, 9, 1)) + art.line(np.sin(y * 3.3 + np.sin(t * 4 + n * 5) * .9 + n * 4) + .1, .05, .06) * .8) * (1 - belly[..., 0] * .7); col = np.array([.10, 1.0, .72]); rough = .25
        if cloth: a, b = art.mendung(t * 2.2, y * .8); rgb = np.array([.02, .10, .13]) + np.array([.10, .30, .30]) * a[..., None] * .8; edge = art.smooth(.8, .2, np.abs(y - J[2][1] - 1.9)) * (ax == 0) + art.smooth(.6, .3, np.abs(y - J[0][1] - .3)) * (ax == 0) + art.smooth(.9, .5, np.abs(y - J[N('footL')][1] - 1.0)) + art.smooth(1.1, 1.6, al) * arm; glow = b * np.clip(edge, 0, 1) * .9; rough = .38
    elif kind == 'fire':      # cooled lava: dark stone that is still burning in its cracks
        f1, f2 = art.cells(X * 1.15 + .12 * (n[..., None] - .5), 3); f3, f4 = art.cells(X * 3.1, 8); hot = art.smooth(.30, .62, art.noise(base.shape, base.shape[0] / 5, 31, 3)); stone = np.array([.085, .072, .07]) * (.55 + .9 * n[..., None]) * (.75 + .5 * art.smooth(.0, .3, f4 - f3)[..., None]); rgb = stone + np.array([.10, .02, .004]) * hot[..., None]
        crack = art.smooth(.085, .02, f2 - f1) * (.35 + .65 * hot); fine = art.smooth(.05, .01, f4 - f3) * hot * .55; glow = np.clip(crack + fine, 0, 1); col = np.array([1.0, .30, .035]) * (.6 + .5 * glow[..., None]) + np.array([.0, .35, .08]) * art.smooth(.8, 1, glow)[..., None]; rough = .72
        if cloth: a, b = art.parang(t * 2.1, y * .75); rgb = np.array([.05, .04, .045]) * (.7 + .7 * n[..., None]) + np.array([.24, .10, .05]) * a[..., None] * .8; tri = lambda y0, hh: (np.abs((t * 5.2) % 1 - .5) * 2 < 1 - np.clip((y - y0) / hh, 0, 1)) * (y > y0) * (y < y0 + hh); hem = tri(J[N('footL')][1] + .55, 2.2) * (ax == 0) + (al > 1.0) * arm * tri(-99, 1); edge = np.clip(hem, 0, 1); inner = nd.binary_erosion(edge > .5, iterations=5); glow = np.clip((edge > .5) ^ inner, 0, 1) * .9 + b * art.smooth(.7, .3, np.abs(y - J[0][1] - .3)) * (ax == 0) * .8 + b * art.smooth(1.0, .3, np.abs(y - J[2][1] - 1.7)) * (ax == 0) * .8; rough = .8; col = np.array([1.0, .34, .05])
    elif kind == 'light':      # the keeper of the night garden: soft moss and honey, with rows of small lanterns
        belly = art.smooth(.1, .9, z + .1 - .2 * np.abs(x))[..., None]; rgb = (np.array([.10, .20, .16]) * (1 - belly) + np.array([.52, .46, .24]) * belly) * (.75 + .5 * n[..., None]); down = art.noise(base.shape, 3, 14, 2); rgb = rgb * (.85 + .3 * down[..., None]); band = art.smooth(.35, .5, np.abs(((y * .95) % 1) - .5)); rgb = rgb * (1 - .28 * band[..., None] * (1 - .6 * belly)); ex = np.abs(x) - abs(J[N('eyeL')][0]); lamps = sum(art.smooth(.055, .03, np.hypot(ex - .04 - .12 * i, y - hy + .36 + .05 * i * i)) for i in range(4)) + sum(art.smooth(.06, .035, np.hypot(np.abs(x) - .13 * k, y - hy - .62 - .09 * (k == 0))) for k in (0, 1)); lamps = lamps * (y > J[N('neck')][1]) * (z > J[N('head')][2]); row = art.smooth(.12, .06, np.hypot(((al * 2.2) % 1 - .5) / 2.2 * 1.0, t - .05)) * arm * art.smooth(.3, 1, al); glow = np.clip(lamps + row + .35 * art.smooth(.80, .86, art.noise(base.shape, base.shape[0] / 130, 6, 1)), 0, 1); col = np.array([.80, 1.0, .22]); rough = .5
        if cloth: a, b = art.kawung(t * 2.4, y * .9); rgb = np.array([.07, .13, .09]) * (.7 + .6 * n[..., None]) + np.array([.36, .34, .12]) * a[..., None] * .75; edge = art.smooth(1.1, .3, np.abs(y - J[2][1] - 1.6)) * (ax == 0) + art.smooth(.6, .3, np.abs(y - J[0][1] - .3)) * (ax == 0) + art.smooth(.5, 1.0, al) * arm + art.smooth(1.3, .6, y - J[N('footL')][1]); lantern = np.exp(-((y - J[1][1] - .55) / .9) ** 2 - (x / .75) ** 2) * (z > 0) * (ax == 0); glow = np.clip(b * np.clip(edge, 0, 1) * .9 + lantern * (.35 + .65 * a), 0, 1); rough = .7
    elif kind == 'metal':      # an old harbour machine: worn plates, rivets, copper, and batik cut into the steel
        pu, pv = t * 1.9, y * .62; iu, iv = np.floor(pu), np.floor(pv); du, dv = np.abs(pu - iu - .5), np.abs(pv - iv - .5); seam = np.maximum(art.smooth(.478, .492, du), art.smooth(.478, .492, dv)); h1 = np.modf(np.abs(np.sin(iu * 127.1 + iv * 311.7) * 43758.5))[0]; cop = (h1 > .74)[..., None]; wear2 = art.smooth(.52, .72, art.noise(base.shape, base.shape[0] / 18, 17, 5) + .10 * art.smooth(3, -8, y))[..., None]
        steel = np.array([.42, .46, .49]) * (.72 + .45 * n[..., None]) * (.86 + .28 * h1[..., None]); rgb = np.where(cop, np.array([.56, .31, .17]) * (.7 + .5 * n[..., None]), steel); rgb = rgb * (1 - wear2) + np.array([.27, .13, .06]) * (.6 + .8 * n[..., None]) * wear2 * 1.0; riv = art.smooth(.035, .02, np.hypot(np.abs(du - .42), np.abs(((pv * 4) % 1) - .5) / 4)); rgb = rgb * (1 - .75 * seam[..., None]) + .22 * riv[..., None]; a, b = art.kawung(t * 2.6, y * 1.25); cut = ((a > .5) ^ nd.binary_erosion(a > .5, iterations=3)) * (h1 > .42) * (h1 < .62); ex = np.abs(x) - abs(J[N('eyeL')][0]); mask = art.line(np.maximum(np.abs(ex) / 1.25, np.abs(y - hy) / .8) - .52, .014, .012) * (y > J[N('neck')][1]) * (z > J[N('head')][2]); glow = np.clip(cut * (1 - wear2[..., 0]) * .9 + mask, 0, 1); col = np.array([1.0, .32, .62]); rough = .34
        if cloth: a, b = art.ceplok(t * 1.9, y * .62); rgb = np.array([.10, .13, .20]) * (.7 + .6 * n[..., None]) + np.array([.42, .24, .10]) * a[..., None] * .35; oil = art.smooth(.60, .75, art.noise(base.shape, base.shape[0] / 7, 41, 4))[..., None]; rgb = rgb * (1 - .6 * oil); edge = art.smooth(.42, .34, np.abs(y - J[2][1] - 1.5)) * (ax == 0) + art.smooth(.3, .2, np.abs(al - 1.4)) * arm + art.smooth(.35, .28, np.abs(y - J[N('footL')][1] - 1.4)); rgb = np.where((edge > .5)[..., None], np.array([.62, .58, .42]) * (.8 + .3 * n[..., None]), rgb); glow = b * np.clip(edge, 0, 1) * .55; rough = .7
    else:
        bark = art.smooth(.35, .75, .5 + .5 * np.sin(t * 13 + 5 * n + np.sin(y * 1.7) * 1.2)); rgb = (np.array([.17, .10, .055]) * (1 - bark[..., None]) + np.array([.40, .28, .16]) * bark[..., None]) * (.7 + .6 * n[..., None]); moss = art.smooth(.52, .74, art.noise(base.shape, base.shape[0] / 26, 12, 5) * .75 + .25 * bark + .06 * art.smooth(2, 7, y) - .16 * art.smooth(.9, .3, np.hypot(x, y - hy + .2)) * (z > 0))[..., None]; rgb = rgb * (1 - moss) + np.array([.15, .20, .07]) * (.6 + .8 * n[..., None]) * moss; glow = art.line(np.sin(t * 13 + 5 * n + np.sin(y * 1.7) * 1.2) + .93, .05, .06) * (1 - moss[..., 0]) * art.smooth(.42, .62, art.noise(base.shape, base.shape[0] / 5, 2, 2)); col = np.array([1.0, .62, .12]); rough = .85
        if cloth: a, b = art.ceplok(t * 2.2, y * .75); rgb = np.array([.09, .13, .05]) * (.7 + .7 * n[..., None]) + np.array([.42, .33, .14]) * a[..., None] * .7; edge = art.smooth(1.2, .4, np.abs(y - J[2][1] - 1.6)) * (ax == 0) + art.smooth(.6, .3, np.abs(y - J[0][1] - .3)) * (ax == 0) + art.smooth(.9, 1.2, al) * arm + art.smooth(1.2, .8, y - J[N('footL')][1]); glow = b * np.clip(edge, 0, 1) * .8; rough = .8
    return np.clip(rgb * (det if not cloth else (.6 + .4 * det)), 0, 1), np.clip(glow, 0, 1)[..., None] * col, rough, (.5 * n + .1 * glow)

def person(name):
    c = PEOPLE[name]; V = B.shape(c['g'], c['age'], c['race'], c['muscle'], c['weight'], c['height'], cup=c.get('cup', .4), extra=c['extra']); alien = c.get('alien')
    if alien == 'star':      # a long skull that sweeps back
        J = B.joints(V); h = np.maximum(0, V[:, 1] - J[5][1] - .15) * (V[:, 1] > J[4][1]) * (np.abs(V[:, 0]) < 1.6) * (V[:, 1] > J[5][1]); V[:, 1] += h * .42; V[:, 2] -= h * .62
    if alien:      # large eyes: the face around each eye opens up
        J = B.joints(V); big = dict(star=.75, sea=.6, forest=.15, fire=.2, light=.8, metal=.45)[alien]
        for k in (5, 6): d = V - J[k]; r = np.sqrt((d[:, 0] / 1.15) ** 2 + (d[:, 1] / .8) ** 2 + (d[:, 2] / 1.2) ** 2); f = big * art.smooth(.62, .16, r)[:, None]; V = (V + d * f * np.array([1, .95, .55])).astype(np.float32)
    if not alien: V = (V + expression(V, dict(smiling=.3, LeftInnerBrowUp=.2, RightInnerBrowUp=.2))).astype(np.float32)      # a friendly face at rest
    B.curl(V); J = B.joints(V); wears = [B.Piece(f'{B.D}clothes/{n}/{n}.mhclo') for n in c['wear']]; hair = B.Piece(f"{B.D}hair/{c['hair']}/{c['hair']}.mhclo") if c.get('hair') else None; hide = set()
    for p in wears: hide |= set(p.hide)
    fv, fu = B.base['fvert'][B.BODY].astype(int), B.base['fuvs'][B.BODY].astype(int); hid = np.isin(fv, list(hide)).any(1); seen = np.unique(fv[~hid]); full = np.unique(fv); disp = {k: expression(V, m) for k, m in FACES.items()}
    uv = B.base['texco'].copy(); uv[:, 1] = 1 - uv[:, 1]; parts = []; ground = V[full][:, 1].min()
    def put(name, P, q, qu, uvs, W, shift=None, **k):
        T, Tu = B.tris(q), B.tris(qu); ok = B.solid(T); parts.append(dict(name=name, P=P, T=T[ok], Tu=Tu[ok], uv=uvs, W=W, shift=shift, **k)); return parts[-1]
    # the skin, cut into head, hands, feet and the rest so that the face gets the finest picture
    skin = img(c['skin'], 'RGB'); isle = uv[fu].mean(1); lab = np.where((isle[:, 0] > .625) & (isle[:, 1] < .86), 0, np.where((isle[:, 0] > .35) & (isle[:, 1] > .82), 1, np.where((isle[:, 0] < .36) & (isle[:, 1] > .82), 2, 3))); red = ((isle[:, 0] < .16) & (np.abs(isle[:, 1] - .41) < .06)) | ((isle[:, 0] > .745) & (isle[:, 1] > .85)); lab[red] = np.where(np.abs(V[fv[red]].mean(1)[:, 0]) > 2, 1, 4) if not alien else np.where(np.abs(V[fv[red]].mean(1)[:, 0]) > 2, 5, 4); long = c.get('long')
    if long: hid |= (V[fv].mean(1)[:, 1] < J[0][1] - .3) & (V[fv].mean(1)[:, 1] > ground + 1.0) & (np.abs(V[fv].mean(1)[:, 0]) < 2.6) & (lab == 3)
    L = lum(skin); face = skin[int(.30 * 2048):int(.62 * 2048), int(.80 * 2048):int(.93 * 2048)].reshape(-1, 3); fm = np.median(face, 0); sk = np.clip((fm + (skin - fm) * np.array([1, .95, .95])) / fm * np.array(c['tone'], np.float32) * .92, 0, 1) if not alien else skin; hp = nd.gaussian_filter(L, .8) - nd.gaussian_filter(L, 6); snorm = art.bumps(np.clip(hp, -.12, .12), 5.5); lips = art.smooth(.10, .22, skin[..., 0] - skin[..., 1] - (skin[..., 0] - skin[..., 1]).mean())
    srough = np.clip(.53 - 1.2 * (L - nd.gaussian_filter(L, 20)) - .12 * lips, .3, .75)
    for i, (n, s) in enumerate((('head', .92), ('hands', .62), ('feet', .3), ('limbs', .42), ('mouth', .15), ('nails', .15))):
        m = (lab == i) & ~hid
        if m.any(): put(n, V, fv[m], fu[m], uv, B.W, disp if i in (0, 4) else None, tex=sk if i != 4 or not alien else sk * .25, mask=np.full((8, 8), .25 if i < 4 and not alien else 0, np.float32), norm=snorm, rough=srough, scale=s, soft=1)
    if alien:
        for p in parts:
            if p['name'] != 'mouth': p['alien'] = 0
    # clothes
    for n, p in zip(c['wear'], wears):
        P = p.fit(V); W = p.weights(); u = p.uv.copy(); u[:, 1] = 1 - u[:, 1]; d = f'{B.D}clothes/{n}/{n}_'; tex = img(d + 'diffuse.png'); H = tex.shape[0]; nr = img(d + 'normal.png', 'RGB') if os.path.exists(d + 'normal.png') else None; ao = img(d + 'ao.png', 'L') if os.path.exists(d + 'ao.png') else None
        if nr is not None and nr.shape[0] != H: nr = size(nr, H, H)
        if ao is not None and ao.shape[0] != H: ao = size(ao, H, H)
        rgb = plain(n, tex[..., :3]); mask = np.zeros((H, H), np.float32); rough = np.full((H, H), .82, np.float32); shoe = n.startswith('shoes')
        if not shoe:
            T, Tu = B.tris(p.faces), B.tris(p.uvs); lab2 = islands(Tu, len(u)); waist = J[0][1] + .25; ped = Image.new('L', (H, H)); from PIL import ImageDraw; dr = ImageDraw.Draw(ped)
            for g in np.unique(lab2):
                f = T[lab2 == g]; ym = P[f].reshape(-1, 3)[:, 1]; y = ym.mean(); k = 255 if y > waist or (ym.min() > waist - 1.1 and y > waist - .5) else 128 if y > ground + 1.5 else 60
                for t in Tu[lab2 == g]: dr.polygon([tuple(q) for q in u[t] * H], fill=k, outline=k)
            lab3 = np.asarray(ped, np.float32); i = nd.distance_transform_edt(lab3 == 0, return_distances=False, return_indices=True); lab3 = lab3[i[0], i[1]]; up, down = lab3 > 200, (lab3 > 100) & (lab3 < 200); l = lum(rgb); weave = art.noise((H, H), 5, 3, 2) * .10 + .95
            fold = np.clip(l / np.maximum(nd.gaussian_filter(l, 40), .02), .6, 1.35) if n in ('male_casualsuit01', 'male_casualsuit06', 'male_worksuit01', 'male_elegantsuit01') else np.ones((H, H), np.float32); fold = nd.gaussian_filter(fold, 9 if n == 'male_casualsuit06' else 1.2)
            def printed(q):
                if q is None: return np.full((H, H, 3), .80, np.float32)
                if q[0] == 'plain': return np.ones((H, H, 3), np.float32) * np.array(q[1], np.float32)
                return art.cloth(q[0], H, q[4], q[1], q[2], q[3])
            if not alien:
                keep = np.zeros((H, H), bool)
                if n == 'male_elegantsuit01': keep = l > .3
                top = printed(c.get('shirt')); new = top * (fold * weave)[..., None]
                if c.get('chest'):      # one large batik motif across the chest
                    fs = P[T[(P[T][:, :, 2].mean(1) > .3) & (np.abs(P[T][:, :, 0]).mean(1) < 1.2) & (P[T][:, :, 1].mean(1) > J[2][1] + .6)]]; X = fields(dict(P=P, T=T, Tu=Tu, uv=u), (0, 0, 1, 1), H // 2, H // 2); X = size(X, H, H); on = (X[..., 2] > .2) & up; a, b = art.PRINT[c['chest']](X[..., 0] / 1.05 + .5, (X[..., 1] - J[2][1] - 1.75) / 1.05 + .5); box = art.smooth(1.65, 1.6, np.abs(X[..., 0])) * art.smooth(.56, .53, np.abs(X[..., 1] - J[2][1] - 1.75)); m = (np.clip(a + b, 0, 1) * box * on)[..., None]; new = new * (1 - m) + np.array([.10, .11, .15]) * m
                rgb = np.where(up[..., None] & ~keep[..., None], new, rgb)
                if 'pants' in c: rgb = np.where(down[..., None], printed(c['pants']) * (fold * weave)[..., None], rgb)
                elif n != 'male_elegantsuit01': g = l / max(l[down].mean(), .05) * .52; rgb = np.where(down[..., None], np.clip(g, 0, 1)[..., None] * np.array([1.0, 1.0, 1.0]), rgb)
                mask = np.where(up & ~keep & (c.get('shirt') is None or c['shirt'][0] != 'plain'), 1.0, np.where(down & ('pants' not in c), .5, 0)).astype(np.float32); rough = np.where(up, .84, .88).astype(np.float32)
            rough = np.where(lab3 < 100, .55, rough)
        else: rough = np.full((H, H), .5, np.float32)
        put(n, P, p.faces, p.uvs, u, W, tex=rgb, norm=nr, ao=ao, rough=rough, mask=mask, scale=(.34 if shoe else .50) if not alien else .42, **({'alien': 1} if alien and not shoe else {}))
    # the part of a shoe or sock that would only sit inside the trouser leg is left out, so it cannot push through
    cl = next((p for p in parts if p['name'].startswith(('male', 'female'))), None)
    for p in parts:
        if cl is not None and p['name'].startswith('shoes'): low = p['P'][p['T']].min(1)[:, 1] < cl['P'][np.unique(cl['T'])][:, 1].min() + .28; p['T'], p['Tu'] = p['T'][low], p['Tu'][low]
    # eyes, teeth, brows, lashes, hair
    e = B.Piece(B.D + 'eyes/high-poly/high-poly.mhclo'); u = e.uv.copy(); u[:, 1] = 1 - u[:, 1]; t = img('eyes/materials/brown_eye.png'); eye = art.spread(t[..., :3], t[..., 3], 8) * (1 if not alien else 1); P = e.fit(V); keep = e.uv[e.uvs].mean(1)[:, 0] - e.uv[e.uvs].mean(1)[:, 1] < .7; e.faces, e.uvs = e.faces[keep], e.uvs[keep]
    if not alien: eye = np.where((lum(eye) > .55)[..., None], eye * np.array([.86, .84, .82]), lum(eye)[..., None] * np.array([1.12, .80, .60]))      # a dark neutral brown, without red
    W = np.zeros((len(P), len(B.NAMES)), np.float32); W[P[:, 0] > 0, B.NAMES.index('eyeL')] = 1; W[P[:, 0] <= 0, B.NAMES.index('eyeR')] = 1
    # some eyes have a clear outer shell that would hide the iris: keep the side with the picture
    put('eyes', P, e.faces, e.uvs, u, W, tex=eye, alpha=np.ones(eye.shape[:2], np.float32), rough=np.full(eye.shape[:2], .09, np.float32), scale=.22, **({'glowEye': alien} if alien else {}))
    p = B.Piece(B.D + 'teeth/teeth_base/teeth_base.mhclo'); u = p.uv.copy(); u[:, 1] = 1 - u[:, 1]; tp = p.fit(V); tp = ((tp - tp.mean(0)) * [.92, 1, .96] + tp.mean(0) - [0, 0, .03]).astype(np.float32); put('teeth', tp, p.faces, p.uvs, u, p.weights(), {k: p.shift(d) for k, d in disp.items()}, tex=img('teeth/materials/teeth.png', 'RGB') * .85, scale=.10, rough=np.full((8, 8), .3, np.float32))
    if c.get('brow'):      # painted into the skin, so they stay soft and move with the forehead
        p = B.Piece(f"{B.D}eyebrows/eyebrow{c['brow']}/eyebrow{c['brow']}.mhclo"); u = p.uv.copy(); u[:, 1] = 1 - u[:, 1]; a = img(f"eyebrows/eyebrow{c['brow']}/eyebrow{c['brow']}.png")[..., 3]; P = p.fit(V); T, Tu = B.tris(p.faces), B.tris(p.uvs); x0, x1, y0, y1 = -1.0, 1.0, P[:, 1].min() - .1, P[:, 1].max() + .1; w, h = 1024, int(1024 * (y1 - y0) / 2); flat = np.column_stack([(P[:, 0] - x0) / (x1 - x0), (y1 - P[:, 1]) / (y1 - y0)]); UV = fields(dict(P=np.column_stack([u, np.ones(len(u))]), T=Tu, Tu=T, uv=flat), (0, 0, 1, 1), w, h); front = nd.map_coordinates(a, [UV[..., 1] * a.shape[0], UV[..., 0] * a.shape[1]], order=1, mode='constant')
        cover = np.zeros((h, w), bool); im = Image.new('L', (w, h)); dr = __import__('PIL.ImageDraw', fromlist=['x']).Draw(im); [dr.polygon([tuple(q) for q in flat[t] * [w, h]], fill=255) for t in T]; front = front * (np.asarray(im) > 0)
        hd = next(p for p in parts if p['name'] == 'head'); q = hd['uv'][np.unique(hd['Tu'])]; r = (q[:, 0].min(), q[:, 1].min(), q[:, 0].max(), q[:, 1].max()); hs = hd['tex'].shape[0]; bx = [int(v * hs) for v in r]; X = size(fields(hd, r, (bx[2] - bx[0]) // 2, (bx[3] - bx[1]) // 2), bx[2] - bx[0], bx[3] - bx[1]); ex, ez = X[..., 0], X[..., 2]; tilt = .05 * art.smooth(.55, .05, np.abs(ex)) - .02; k = nd.map_coordinates(front, [(y1 - (X[..., 1] - tilt)) / (y1 - y0) * h, (ex - x0) / (x1 - x0) * w], order=1, mode='constant') * (ez > J[4][2] + .3); k = np.clip(nd.gaussian_filter(k, .8) * 1.05, 0, .92)[..., None]
        t = hd['tex'].copy(); b = np.s_[bx[1]:bx[3], bx[0]:bx[2]]; t[b] = t[b] * (1 - k) + np.array(c.get('dye', (.1, .08, .07))) * .55 * k; hd['tex'] = t
    if c.get('lash') or alien == 'star':
        p = B.Piece(B.D + 'eyelashes/eyelashes01/eyelashes01.mhclo'); u = p.uv.copy(); u[:, 1] = 1 - u[:, 1]; t = img('eyelashes/eyelashes01/eyelashes01.png'); put('lashes', p.fit(V), p.faces, p.uvs, u, p.weights(), {k: p.shift(d) for k, d in disp.items()}, tex=t[..., :3] * 0 + .03, alpha=np.clip(t[..., 3] * 1.4, 0, 1), scale=.36, rough=np.full((8, 8), .7, np.float32), both=True)
    if hair:
        t = img([f for f in sorted(os.listdir(hair.dir)) if f.endswith('diffuse.png')] and f"hair/{c['hair']}/" + [f for f in os.listdir(hair.dir) if f.endswith('diffuse.png')][0]); u = hair.uv.copy(); u[:, 1] = 1 - u[:, 1]; l = lum(t); on = t[..., 3] > .5; g = l / max(l[on].mean(), .02); d = np.array(c['dye'], np.float32); rgb = art.spread(np.clip(g[..., None] * d, 0, 1), t[..., 3], 8); P = hair.fit(V); t[..., 3] = np.clip(t[..., 3] * 1.7, 0, 1)
        W = np.zeros((len(P), len(B.NAMES)), np.float32); W[:, 4] = 1; low = art.smooth(J[4][1] - .1, J[4][1] - 1.3, P[:, 1])[:, None]; W = W * (1 - low) + hair.weights() * low; put('hair', P, hair.faces, hair.uvs, u, W, tex=rgb, alpha=t[..., 3], norm=art.bumps(nd.gaussian_filter(l, 1), 3.0), rough=np.clip((.88 if c['hair'] == 'afro01' else .55) - .5 * (l - nd.gaussian_filter(l, 30)), .35, .9), scale=.36, both=True)
    if hair:      # the skin under the hair takes its colour, so the hairline has no hard edge
        hd = next(p for p in parts if p['name'] == 'head'); q = hd['uv'][np.unique(hd['Tu'])]; r = (q[:, 0].min(), q[:, 1].min(), q[:, 0].max(), q[:, 1].max()); X = fields(hd, r, 110, 200); hh = next(p for p in parts if p['name'] == 'hair'); sz = hh['alpha'].shape; q = hh['uv'][hh['Tu']].mean(1) % 1; hp = hh['P'][hh['T']].mean(1)[hh['alpha'][np.minimum((q[:, 1] * sz[0]).astype(int), sz[0] - 1), np.minimum((q[:, 0] * sz[1]).astype(int), sz[1] - 1)] > .5]; hp = hp[hp[:, 1] > J[4][1] - .2]; dist = np.array([np.sqrt(((hp - x) ** 2).sum(1).min()) for x in X.reshape(-1, 3)]).reshape(X.shape[:2]); x0, y0, x1, y1 = [int(v * 2048) for v in r]; k = size(art.smooth(.13, .02, dist) * art.smooth(J[5][1] - .1, J[5][1] + .35, X[..., 1]), x1 - x0, y1 - y0); k = np.clip(k * (.75 + .5 * art.noise(k.shape, 7, 4, 2)), 0, 1)[..., None] * .82; t = hd['tex'].copy(); t[y0:y1, x0:x1] = t[y0:y1, x0:x1] * (1 - k) + np.array(c['dye']) * .7 * k; hd['tex'] = t
    if c.get('hat') == 'hijab':      # the inner cap (ciput): a narrow dark brown band shows around the face
        hd = next(p for p in parts if p['name'] == 'head'); q = hd['uv'][np.unique(hd['Tu'])]; r = (q[:, 0].min(), q[:, 1].min(), q[:, 0].max(), q[:, 1].max()); X = fields(hd, r, 110, 200); x0, y0, x1, y1 = [int(v * 2048) for v in r]; cap = wear.reach(wear.oval(V, J, seen), X[..., 0], X[..., 1]); k = size(np.maximum(art.smooth(.90, .93, cap), art.smooth(J[5][2] - .42, J[5][2] - .50, X[..., 2])), x1 - x0, y1 - y0); k = np.clip(k, 0, 1)
        t, m = hd['tex'].copy(), np.full((2048, 2048), .25, np.float32); b = np.s_[y0:y1, x0:x1]; t[b] = t[b] * (1 - k[..., None]) + np.array([.20, .13, .11]) * k[..., None]; m[b] = np.where(k > .5, 0, .25); hd['tex'], hd['mask'] = t, m
    if long:
        n = c['wear'][0]; cl = next(p for p in parts if p['name'] == n); Q0 = wear.cloud([(cl['P'], cl['T'], cl['W']), (V, B.tris(fv), B.W)]); p = wear.skirt(Q0, V, J, ground, cl['P'], cl['W']); s = 1024; ym = cl['P'][cl['T']].mean(1)[:, 1] > J[0][1] + .35; cl['T'], cl['Tu'] = cl['T'][ym], cl['Tu'][ym]; q = long; a = np.ones((s, s, 3), np.float32) * np.array(q[1]) if q[0] == 'plain' else art.cloth(q[0], s, q[4], q[1], q[2], q[3])
        if q[0] != 'plain': y = np.mgrid[0:s, 0:s][0] / s; b = art.smooth(.93, .935, y)[..., None]; a = a * (1 - b) + np.array(q[2]) * (.7 + .3 * art.ceplok(np.mgrid[0:s, 0:s][1] / s * 26, y * 26)[0][..., None]) * b
        p.update(name='skirt', shift=None, tex=(a * (.95 + .1 * art.noise((s, s), 4, 2, 2))[..., None]).astype(np.float32), rough=np.full((8, 8), .82, np.float32), mask=np.full((8, 8), .5 if q[0] == 'plain' else 0, np.float32), scale=.72); parts.append(p)
    # what goes on the head
    solid = [(p['P'], p['T'], p['W']) for p in parts if p['name'] in ('head', 'limbs', 'hair') or p['name'].startswith(('male', 'female'))]; Q = wear.cloud([s for s, p in zip(solid, solid)]); heads = V[seen][B.W[seen][:, 4] > .9]; top = heads[:, 1].max(); hq = Q[Q[:, 1] > J[4][1]]
    if c.get('hat'):
        k = c['hat']
        if k == 'hijab': p = wear.hijab(Q, V, J, seen, wear.cloud(solid, skip=('fore', 'hand', 'fingers', 'thumb'))); s = 512; H = p.pop('H'); hem = p.pop('hem'); lo = nd.gaussian_filter(H, 5); a = np.full((s, s, 3), .90, np.float32) * (np.clip(.86 + .30 * (H - lo) + .10 * lo, .62, 1.06) * (.97 + .06 * art.noise((s, s), 3, 2, 2)) * (1 - .10 * np.clip(hem, 0, 1)))[..., None]; r, mk, nm, sc = .80, .78, art.bumps(nd.gaussian_filter(H, 1.2) + .012 * art.noise((s, s), 90, 2, 2), 7.0), 1.0
        elif k == 'peci': p = wear.peci(hq, V, J, top); s = 256; a = np.full((s, s, 3), .028, np.float32) * (.8 + .5 * art.noise((s, s), 4, 2, 2))[..., None]; r, mk, nm, sc = .95, 0, None, .6
        elif k == 'caping': p = wear.caping(hq, V, J, top); s = 512; y, x = np.mgrid[0:s, 0:s] / s; w = (np.sin(x * 6.283 * 42) * np.sin(y * 6.283 * 26) > 0) * .22 + .78; a = np.array([.74, .57, .30]) * (w * (.8 + .4 * art.noise((s, s), 9, 2, 3)))[..., None] * (1 - .35 * art.line((y * 7) % 1 - .5, .03))[..., None]; r, mk, nm, sc = .8, 0, art.bumps(w, 1.2), .8
        elif k == 'udeng': p = wear.udeng(hq, V, J, top); s = 512; a = art.cloth('kawung', s, 14, INDIGO, CREAM, GOLD); p['uv'][:, 1] *= .24; r, mk, nm, sc = .8, 0, None, .6
        else: p = wear.cap(hq, V, J, top); s = 256; a = np.full((s, s, 3), 1, np.float32) * np.array([.24, .19, .135]) * (.9 + .2 * art.noise((s, s), 3, 2, 2))[..., None]; r, mk, nm, sc = .8, 0, None, .6
        p.update(name=k, shift=None, tex=a.astype(np.float32), norm=nm, rough=np.full((8, 8), r, np.float32), mask=np.full((8, 8), mk, np.float32), scale=sc); parts.append(p)
    if c.get('add'):
        k = c['add']; p = getattr(wear, k)(hq if k in ('crown', 'branches', 'shards') else Q, V, J, top); s = 256; y, x = np.mgrid[0:s, 0:s] / s
        if k == 'crown': a = np.ones((s, s, 3)) * [.7, .85, 1.0]; g = np.ones((s, s, 3)) * [.45, .8, 1.0]; al = None
        elif k == 'fins': rib = np.abs(np.sin(x * np.pi * 11)); a = np.array([.02, .20, .26]) * (1 - y[..., None]) + np.array([.10, .75, .62]) * y[..., None]; a = a * (.55 + .45 * rib[..., None]); g = (art.smooth(.25, .05, rib) * (.3 + .7 * y))[..., None] * [.1, 1, .72]; al = None
        elif k == 'shards': f1, f2 = art.cells(np.dstack([x * 5, y * 7, y * 0]), 5); a = np.ones((s, s, 3)) * [.05, .045, .05] + .16 * art.smooth(.1, .4, f2 - f1)[..., None] * [1, .9, .95]; g = (art.smooth(.10, .02, f2 - f1) * art.smooth(.75, .1, y) + art.smooth(.86, 1, y) * .8)[..., None] * [1.0, .34, .05]; al = None
        elif k == 'wings': w = y > .5; vein = np.maximum(art.line(np.sin(x * 34 + np.sin(y * 9)) * .5, .10, .06), art.line(((y * 2 % 1) * 6 + np.sin(x * 11) * .5) % 1 - .5, .05, .05)); a = np.where(w[..., None], np.array([.16, .30, .20]) * (1 - x[..., None]) + np.array([.80, .62, .22]) * x[..., None], np.array([.18, .15, .08])) * (.75 + .5 * art.noise((s, s), 20, 9, 3))[..., None] * (1 - .55 * (vein * w)[..., None]); eye = np.hypot((x - .80) / .10, (y * 2 % 1 - .5) / .24); g = np.where(w, art.smooth(1.0, .75, eye) * (1 - art.smooth(.55, .4, eye) * .8) + vein * .16 + art.smooth(.93, .99, x) * .5, art.smooth(.42, .49, y))[..., None] * [.80, 1.0, .25]; al = None
        elif k == 'bolts': a = np.where((y < .5)[..., None], np.array([.46, .49, .52]), np.array([.58, .33, .18])) * (.6 + .6 * art.noise((s, s), 22, 9, 4))[..., None]; g = art.smooth(.90, .96, y)[..., None] * [1.0, .32, .62]; al = None
        else:
            lv = y > .5; d = np.abs(x - .5) / .5; v = (y - .52) / .46; bark = art.noise((s, s), 12, 3, 4); a = np.where(lv[..., None], np.array([.16, .36, .07]) * (1.2 - .5 * d[..., None]), np.array([.30, .20, .11]) * (.4 + 1.2 * bark[..., None])); g = np.where(lv, art.line(x - .5, .03) + .5 * art.line(((v * 7 + d * 1.6) % 1) - .5, .05), art.smooth(.68, .75, bark))[..., None] * [1.0, .62, .12]; al = None
        p.update(name=k, shift=None, tex=a.astype(np.float32), emit=g.astype(np.float32), rough=np.full((8, 8), .5, np.float32), scale=.7); parts.append(p)
    return c, V, J, ground, parts

def islands(Tu, n):
    r = np.arange(n)
    while True:
        m = r[Tu].min(1); o = r.copy()
        for k in range(3): np.minimum.at(r, Tu[:, k], m)
        r = r[r]
        if (o == r).all(): return r[Tu[:, 0]]

def place(sizes, S):
    """fit rectangles into a square; gives their corners or None"""
    free = [(0, 0, S, S)]; out = [None] * len(sizes)
    for i in sorted(range(len(sizes)), key=lambda i: -max(sizes[i])):
        w, h = sizes[i]; best = min(((min(f[2] - w, f[3] - h), max(f[2] - w, f[3] - h), k) for k, f in enumerate(free) if f[2] >= w and f[3] >= h), default=None)
        if best is None: return None
        x, y = free[best[2]][:2]; out[i] = (x, y); new = []
        for f in free:
            fx, fy, fw, fh = f
            if x >= fx + fw or x + w <= fx or y >= fy + fh or y + h <= fy: new.append(f); continue
            if x > fx: new.append((fx, fy, x - fx, fh))
            if x + w < fx + fw: new.append((x + w, fy, fx + fw - x - w, fh))
            if y > fy: new.append((fx, fy, fw, y - fy))
            if y + h < fy + fh: new.append((fx, y + h, fw, fy + fh - y - h))
        free = [f for k, f in enumerate(new) if not any(k != j and g[0] <= f[0] and g[1] <= f[1] and g[0] + g[2] >= f[0] + f[2] and g[1] + g[3] >= f[1] + f[3] and (g != f or j < k) for j, g in enumerate(new))]
    return out

def make(name, out, S=2048):
    c, V, J, ground, parts = person(name); alien = c.get('alien'); M = 5; rects = []
    for p in parts:
        u = p['uv'][np.unique(p['Tu'])]; h, w = p['tex'].shape[:2]; e = 3 / max(w, h); p['rect'] = (max(0, u[:, 0].min() - e), max(0, u[:, 1].min() - e), min(1, u[:, 0].max() + e), min(1, u[:, 1].max() + e)); r = p['rect']; rects.append(((r[2] - r[0]) * w * p['scale'], (r[3] - r[1]) * h * p['scale']))
    lo, hi = .2, 2.0
    for _ in range(12):
        k = (lo + hi) / 2; s = [(int(np.ceil(w * k)) + 2 * M, int(np.ceil(h * k)) + 2 * M) for w, h in rects]; at = place(s, S)
        if at: lo = k; good = (s, at)
        else: hi = k
    s, at = good; col = np.zeros((S, S, 4), np.float32); col[..., 3] = 1; nor = np.ones((S, S, 3), np.float32) * [.5, .5, 1]; orm = np.zeros((S, S, 3), np.float32); emi = np.zeros((S, S, 3), np.float32)
    P, N, U, W, I, D, flags, n0, runs = [], [], [], [], [], {k: [] for k in FACES}, [], 0, []
    for p, (w, h), (x, y) in zip(parts, s, at):
        w -= 2 * M; h -= 2 * M; r = np.array(p['rect']); H, WW = p['tex'].shape[:2]
        def cut(a, w=w, h=h):
            if a.shape[0] < 32: return np.full((h, w) + a.shape[2:], a.flat[0], np.float32)
            hh, ww = a.shape[:2]; x0, y0, x1, y1 = r * [ww, hh, ww, hh]; ch = [a] if a.ndim == 2 else [a[..., k] for k in range(a.shape[2])]; o = [np.asarray(Image.fromarray(np.ascontiguousarray(q, np.float32), 'F').resize((w, h), Image.LANCZOS, box=(x0, y0, x1, y1))) for q in ch]; return o[0] if a.ndim == 2 else np.dstack(o)
        rgb = cut(p['tex']); al = cut(p['alpha']) if p.get('alpha') is not None else np.ones((h, w), np.float32); nm = cut(p['norm']) if p.get('norm') is not None else np.ones((h, w, 3), np.float32) * [.5, .5, 1]; ro = cut(p['rough']) if p.get('rough') is not None else np.full((h, w), .8, np.float32); ao = cut(p['ao']) if p.get('ao') is not None else np.ones((h, w), np.float32); mk = cut(p['mask']) if p.get('mask') is not None else np.zeros((h, w), np.float32); em = cut(p['emit']) if p.get('emit') is not None else np.zeros((h, w, 3), np.float32)
        if 'alien' in p:
            X = fields(p, p['rect'], w // 2, h // 2); X = size(X, w, h); b = lum(rgb); rgb, em, rr, hgt = alien_look(alien, X, b, p['alien'], J); ro = np.full((h, w), rr, np.float32); nm = art.bumps(nd.gaussian_filter(hgt, 1.0), dict(forest=7, fire=8, metal=5).get(alien, 3)) if not p['alien'] or nm is None else nm; mk = mk * 0
        if p.get('glowEye'): d = np.clip((.62 - lum(rgb)) / .35, 0, 1)[..., None]; k = {'star': [.35, .85, 1.0], 'sea': [.3, 1.0, .5], 'forest': [1.0, .6, .1], 'fire': [1.0, .55, .08], 'light': [.95, 1.0, .35], 'metal': [1.0, .45, .75]}[p['glowEye']]; pupil = art.smooth(.12, .06, lum(rgb))[..., None]; rgb = np.array([.03, .03, .05]) * np.ones_like(rgb) + d * np.array(k) * .5 * (1 - pupil); em = d * np.array(k) * (1 - pupil) * .9
        full = lambda a: np.pad(a, ((M, M), (M, M)) + ((0, 0),) * (a.ndim - 2), 'edge'); b = np.s_[y:y + h + 2 * M, x:x + w + 2 * M]; col[b] = np.dstack([full(rgb), full(al)]); nor[b] = full(nm); orm[b] = np.dstack([full(ao), full(ro), full(mk)]); emi[b] = full(em)
        key = p['T'].astype(np.int64) * 1000003 + p['Tu']; ku, first, inv = np.unique(key.reshape(-1), return_index=True, return_inverse=True); vi, ui = p['T'].reshape(-1)[first], p['Tu'].reshape(-1)[first]; nn = B.normals(p['P'], p['T'] if p['name'] not in ('head', 'hands', 'feet', 'limbs', 'mouth', 'nails') else B.tris(B.base['fvert'][B.BODY].astype(int)))
        P.append(p['P'][vi]); N.append(nn[vi]); U.append(((p['uv'][ui] - r[:2]) / (r[2:] - r[:2]) * [w, h] + [x + M, y + M]) / S); wt = p['W'][vi]; W.append(wt); t = inv.reshape(-1, 3); I.append(t + n0); runs.append([p['name'], len(t)])
        for k in FACES: D[k].append(p['shift'][k][vi] if p.get('shift') else np.zeros((len(vi), 3)))
        n0 += len(vi)
    P, N, U, W, I = np.concatenate(P), np.concatenate(N), np.concatenate(U), np.concatenate(W), np.concatenate(I); D = {k: np.concatenate(v) for k, v in D.items()}
    org = np.array([0, ground, 0]); f = B.SCALE; o4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o4, 1); w4 /= w4.sum(1, keepdims=True)
    os.makedirs(out, exist_ok=True); blob = b''; idx = {}
    for k, a in dict(P=((P - org) * f).astype('<f4'), N=N.astype('<f4'), U=U.astype('<f4'), J=o4.astype('u1'), W=w4.astype('<f4'), I=I.astype('<u4'), **{'D_' + k: (v * f).astype('<f4') for k, v in D.items()}).items(): idx[k] = [len(blob), a.size]; blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
    open(f'{out}/{name}.bin', 'wb').write(blob); json.dump(dict(name=name, runs=runs, idx=idx, faces=list(FACES), bones=[[b[0], B.NAMES.index(b[1]) if b[1] else -1, *(((J[i] - org) * f).round(5).tolist())] for i, b in enumerate(B.BONES)], alien=alien, tall=float((P[:, 1].max() - ground) * f)), open(f'{out}/{name}.raw.json', 'w'))
    u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('u1'); Image.fromarray(u8(col), 'RGBA').save(f'{out}/{name}_c.png', compress_level=1); Image.fromarray(u8(size(nor, S // 2, S // 2))).save(f'{out}/{name}_n.png', compress_level=1); Image.fromarray(u8(size(orm, S // 2, S // 2))).save(f'{out}/{name}_m.png', compress_level=1)
    if alien: Image.fromarray(u8(size(emi, S // 2, S // 2))).save(f'{out}/{name}_e.png', compress_level=1)
    print(name, len(P), 'points', len(I), 'triangles', 'picture scale %.2f' % lo, [p['name'] for p in parts])
if __name__ == '__main__':
    for n in (PEOPLE if sys.argv[1] == 'all' else sys.argv[1].split(',')): make(n, sys.argv[2])
