# Wooden cart parts shared by the horse cart and the ox cart
from kit import *
def woodwheel(name, at, R, w, spokes, rim='rim', tyre='iron', spoke='rim', hub='hub', nave=.085, band='iron', t=.012, deep=.062):
    lathe(name + 't', [(R - t, -w * .5), (R - .002, -w * .5), (R, -w * .42), (R, w * .42), (R - .002, w * .5), (R - t, w * .5)], tyre, at, 96, mirror=True); q = R - t
    lathe(name + 'f', [(q, -w * .52), (q - .006, -w * .58), (q - deep + .008, -w * .58), (q - deep, -w * .46), (q - deep, w * .46), (q - deep + .008, w * .58), (q - .006, w * .58), (q, w * .52)], rim, at, 96, mirror=True)
    for i in range(spokes // 2 * 2):      # joints between the felloes
        if i % 2 == 0: a = (i + .5) * 2 * math.pi / spokes; box(name + 'j', (at[0] - w * .595, at[1] + q - deep + .004, at[2] - .002), (at[0] + w * .595, at[1] + q - .004, at[2] + .002), 'dark', .0005, True, rot=('x', math.degrees(a)), at=at, seg=1)
    for i in range(spokes):
        a = i * 2 * math.pi / spokes; d = A([0, math.cos(a), math.sin(a)]); r = np.linspace(nave * .8, q - deep + .006, 7); tube(name + 's', [A(at) + d * x + [.028 * (1 - (x / R)), 0, 0] for x in r], [.022, .023, .020, .0165, .0155, .0175, .021], spoke, 10, mirror=True, squash=(1, 1.25))
    lathe(name + 'h', [(0, .150), (.026, .148), (.030, .140), (nave * .52, .135), (nave * .56, .100), (nave * .80, .070), (nave, .045), (nave * 1.03, 0), (nave, -.045), (nave * .80, -.075), (nave * .70, -.115), (0, -.115)], hub, at, 32, mirror=True)
    for x, r in ((.052, nave * 1.03), (-.052, nave * 1.03), (.120, nave * .60)): lathe(name + 'b', [(r - .012, x - .010), (r, x - .010), (r + .002, x), (r, x + .010), (r - .012, x + .010)], band, at, 32, mirror=True)
    lathe(name + 'c', [(0, .168), (.016, .164), (.024, .150), (.026, .140)], 'brass', at, 20, mirror=True)
def turned(name, a, b, r, m, rings=(), n=14, mirror=False):      # a post from the lathe: rings = (place 0..1, thickness factor)
    a, b = A(a, float), A(b, float); t = np.linspace(0, 1, 41); q = np.full(41, r)
    for p, f in rings: q = np.maximum(q, r * (1 + (f - 1) * np.exp(-((t - p) / .018) ** 2)))
    tube(name, [a + (b - a) * x for x in t], q, m, n, mirror=mirror)
def weave(name, P, nu, nv, mats, h=.0025, mirror=False):      # plaited bamboo: P(u, v) gives the place, every strip dives under the next
    for q in (0, 1):
        V, F = [], []
        for i in range(nu):
            for j in range(nv):
                if (i + j) % 2 != q: continue
                k = len(V); e = .04; c = A(P((i + .5) / nu, (j + .5) / nv)); pu, pv = A(P((i + .52) / nu, (j + .5) / nv)) - c, A(P((i + .5) / nu, (j + .52) / nv)) - c; n = np.cross(pu, pv); n /= np.linalg.norm(n)
                R = [A(P((i + a) / nu, (j + b) / nv)) for a, b in ((e, e), (.5, e), (1 - e, e), (1 - e, 1 - e), (.5, 1 - e), (e, 1 - e))] if q else [A(P((i + a) / nu, (j + b) / nv)) for a, b in ((e, e), (e, .5), (e, 1 - e), (1 - e, 1 - e), (1 - e, .5), (1 - e, e))]
                for g, o in zip(R, (0, 1, 0, 0, 1, 0)): V.append(g + n * h * o)
                F += [(k, k + 1, k + 4, k + 5), (k + 1, k + 2, k + 3, k + 4)]
        o = put(name, V, F, mats[q], mirror=mirror)
def sack(name, c, r, m, seed, tie='rope'):
    g = np.random.default_rng(seed); p = g.random(6) * 6
    f = lambda x, s, z: np.maximum(np.abs((x - c[0]) / r[0]) ** 2.6 + np.abs((s - c[1]) / r[1]) ** 2.6 + np.abs((z - c[2]) / r[2]) ** 2.4, 1e-6) ** (1 / 2.5) * min(r) - min(r) + .010 * np.sin(14 * x + p[0]) * np.sin(13 * s + p[1]) + .005 * np.sin(33 * z + p[2]) * np.sin(29 * s + p[3])
    sk = solid(f, A(c) - A(r) * 1.25, A(c) + A(r) * 1.25, .022, 2); put(name, sk.V, sk.F, m, sk.normals())
