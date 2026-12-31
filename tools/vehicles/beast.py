# Horse and ox. The body is one soft shape; the legs are pieces of their own (hip or elbow at the origin, pointing down) so that the game can walk them.
from kit import *
from driver import ell, cap
rng = np.random.default_rng(7)
def fcap(p, a, b, ra, rb, sq=1):      # tapered bar, flattened sideways by sq
    return cap([p[0] / sq, p[1], p[2]], [a[0] / sq, a[1], a[2]], [b[0] / sq, b[1], b[2]], ra, rb) * min(1, sq)
def join(p, L, r):
    f = L[0]
    for g in L[1:]: f = rmin(f, g, r)
    return f
def fur(x, s, z): return .0012 * np.sin(23 * s + 9 * z + 2) * np.sin(19 * z + 11 * x + 7 * s)
def patch(x, s, z): return .5 * np.sin(9 * s + 5 * z + 1) * np.sin(11 * z - 4 * s + 8 * x) + .3 * np.sin(23 * s + 17 * x) * np.sin(27 * z + 5 * s) + .2 * np.sin(61 * s + 40 * z) * np.sin(53 * z - 37 * x)
def shades(name, sk, tones, fn, rough=.5, wob=.03, blur=.05):      # colour that runs from one tone into the next: tones = [(limit, colour)...]
    v = fn(*sk.V.T) + wob * patch(*sk.V.T); lim = [t[0] for t in tones[:-1]]; col = A([t[1] for t in tones], float); C = np.repeat(col[:1], len(v), 0)
    for k, l in enumerate(lim): t = step(l - blur, l + blur, v)[:, None]; C = C * (1 - t) + col[k + 1] * t
    o = skin(name, sk, coatmat(rough), False); a = o.data.attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.where(C <= .04045, C / 12.92, ((C + .055) / 1.055) ** 2.4), np.ones(len(C))].astype(np.float32).ravel()); return o
def coatmat(rough):
    n = f'hide{round(rough * 100)}'
    if n not in MATS: m = mat(n, (.5, .5, .5), rough); t = m.node_tree; a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'; t.links.new(a.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
    return n
def strands(name, roots, m, n=4, seg=6):      # hair: (root, tip, bulge, radius)
    for a, b, c, r in roots: tube(name, [A(a), (A(a) + A(b)) / 2 + A(c), A(b)], [r * .5, r, r * .9, r * .15], m, n, smooth=seg, squash=(1, .45))
def shift(o, d): o.data.transform(__import__('mathutils').Matrix.Translation((d[0], -d[1], d[2])))

# ---------- horse ----------
def horse_field(x, s, z):
    p = (np.abs(x), s, z); q = (x, s, z)
    trunk = join(p, [ell(q, (0, .05, .925), (.225, .47, .262)), ell(q, (0, -.20, .905), (.212, .40, .232)), ell(q, (0, -.46, .990), (.205, .29, .235))], .07)
    trunk = rmin(trunk, ell(p, (.108, -.47, .83), (.100, .205, .295)), .06); trunk = rmin(trunk, ell(p, (.114, .345, .865), (.086, .155, .285)), .06); trunk = rmin(trunk, cap(q, (0, .34, 1.155), (0, -.02, 1.135), .062, .075), .09); trunk = rmin(trunk, ell(q, (0, .47, .86), (.135, .130, .175)), .06)
    neck = rmin(fcap(q, (0, .40, 1.02), (0, .80, 1.46), .185, .098, .56), fcap(q, (0, .42, 1.13), (0, .80, 1.53), .080, .052, .50), .05); f = rmin(trunk, neck, .11)
    head = rmin(fcap(q, (0, .88, 1.525), (0, 1.13, 1.245), .092, .056, .74), ell(q, (0, .915, 1.425), (.058, .105, .100)), .035); head = rmin(head, ell(q, (0, 1.150, 1.205), (.050, .062, .060)), .03); head = rmin(head, ell(q, (0, 1.115, 1.155), (.034, .045, .028)), .02); head = rmin(head, ell(p, (.052, .955, 1.520), (.022, .045, .030)), .025)
    head = rmax(head, -ell(p, (.066, .985, 1.375), (.018, .12, .030)), .02); head = rmax(head, -ell(p, (.045, 1.182, 1.222), (.014, .014, .020)), .008); head = rmax(head, -ell(p, (.040, 1.170, 1.172), (.03, .055, .0045)), .006); head = rmax(head, -ell(p, (.078, .975, 1.497), (.020, .021, .015)), .006)
    f = rmin(f, head, .045); f = rmax(f, -ell(p, (.225, -.22, .80), (.030, .10, .10)), .05)      # flank
    return f + fur(x, s, z)
def seg(name, f, L, tones, fn, h=.0075, rough=.5, blur=.05):
    sk = solid(f, (-.14, -.17, -L - .10), (.14, .17, .13), h, 3); shades(name, sk, tones, fn, rough, .02, blur)
def hoof(name, c, ztop, zbot, r, m, split=False):
    P = [(r * .80, ztop + .010), (r * .86, ztop), (r * 1.10, zbot + .004), (r * 1.08, zbot), (0, zbot)]
    if not split: lathe(name, P, m, (0, c, 0), 20, 'z'); shape(bpy.context.collection.objects[-1], c, ztop)
    else:
        for k in (1, -1): lathe(name, [(q[0] * .62, q[1]) for q in P], m, (k * r * .50, c, 0), 14, 'z'); shape(bpy.context.collection.objects[-1], c, ztop, 1.45)
def shape(o, c, zt, long=1.18):      # a hoof leans forward and is longer than wide
    for v in o.data.vertices: v.co.y = -(c + (-v.co.y - c) * long + (zt - v.co.z) * .42)
def horse(coat=(.33, .165, .080), harness=True):
    c = A(coat); hc = [(.055, .040, .034), c * .45 + .02, c * .72, c, np.minimum(1, c * 1.16 + .015)]; mat('hc3', coat, .46); mat('mane', (.045, .032, .026), .5); mat('hoof', (.13, .11, .09), .45); mat('eye', (.02, .012, .01), .06, coat=1); mat('sock', (.80, .76, .70), .65); SOCK = (.80, .76, .70)
    F = horse_field; H = solid(F, (-.36, -.86, .46), (.36, 1.30, 1.70), .0135, 4)
    crestz = spl([.12, .20, .42, .58, .72, .82, .90], [1.20, 1.205, 1.255, 1.385, 1.515, 1.60, 1.625]); tone = lambda x, s, z: z - .9 * step(1.02, 1.17, s) * step(1.42, 1.26, z) - .06 * step(.8, .95, s) - 1.4 * step(.034, .018, np.abs(x)) * step(crestz(s) - .055, crestz(s) - .02, z) * (s > .16) * (s < .90)
    shades('horse', H, [(.40, hc[0]), (.62, hc[1]), (.76, hc[2]), (1.02, hc[3]), (9, hc[4])], tone, .46, .07, .08)
    blaze = H.cut(lambda x, s, z: np.maximum(np.abs(x) - .016 - .012 * step(1.45, 1.53, z), np.maximum(1.27 - z, z - 1.55)) + np.where(s - .955 + (z - 1.44) * .9 > .0, 0, 1))[1]
    if len(blaze.F): skin('horse', blaze.off(.0012), 'sock', False)
    for k in (1, -1):
        e = solid(lambda x, s, z: rmax(ell((x, s, z), (0, 0, 0), (.026, .018, .082)), -ell((x, s, z), (.003, .016, .008), (.017, .014, .062)), .004), (-.04, -.03, -.09), (.04, .03, .09), .0045, 3); R = turn('s', 13 * k) @ turn('x', -8); put('ear', e.V @ R.T + [k * .048, .865, 1.655], e.F, 'hc3', e.normals() @ R.T)
        lathe('eye', [(0, .013), (.008, .011), (.0145, .004), (.016, -.004)], 'eye', (k * .0615, .975, 1.497), 14, 'x', side=k)
    # mane, forelock, tail
    crest = curve([(0, .20, 1.215), (0, .42, 1.262), (0, .58, 1.395), (0, .72, 1.530), (0, .82, 1.615), (0, .88, 1.640)], 60); R = []
    for i in range(210):
        t = rng.random(); c = crest[int(t * 59)]; L = (.15 + .07 * rng.random()) * (1 - .35 * abs(t - .5)); k = 1 if rng.random() < .72 else -1; R.append((c + [-k * .012, 0, .012], c + [k * (.075 + .030 * rng.random()), -.045 + .05 * rng.random(), -L], (k * .034, 0, .050), .010 + .006 * rng.random()))
    for i in range(22): x = (rng.random() - .5) * .05; R.append(((x * .5, .885, 1.632), (x * 1.6, 1.005 + .02 * rng.random(), 1.50 + .03 * rng.random()), (0, .03, .015), .008))
    strands('mane', R, 'mane')
    R = [((.018 * math.cos(a), .012 * math.sin(a), 0), (.065 * math.cos(a) * rng.random() + .01 * math.cos(a), -.17 + .05 * math.sin(a), -.60 - .16 * rng.random()), (.035 * math.cos(a), -.075 + .03 * math.sin(a), .06), .019 + .008 * rng.random()) for a in np.linspace(0, 6.28, 26)]; strands('tail', R, 'mane', 5, 8)
    # legs. front: elbow to knee .345, knee to ground .400; back: stifle to hock .385, hock to ground .445
    
    seg('legfa', lambda x, s, z: join(0, [ell((x, s, z), (0, .005, -.02), (.060, .098, .115)), fcap((x, s, z), (0, 0, -.04), (0, .004, -.30), .066, .036, .82), ell((x, s, z), (0, .008, -.345), (.036, .040, .050))], .03) + fur(x, s, z), .345, [(-.06, hc[0]), (.06, hc[1]), (.19, hc[2]), (9, hc[3])], lambda x, s, z: z + .24)
    low = lambda L, sx: (lambda x, s, z: join(0, [ell((x, s, z), (0, .004, 0), (.034, .038, .046)), fcap((x, s, z), (0, 0, -.02), (0, -.004, -L + .135), .027, .0235, .85), fcap((x, s, z), (0, -.018, -.05), (0, -.020, -L + .14), .012, .013), ell((x, s, z), (0, -.006, -L + .115), (.0285, .036, .032)), cap((x, s, z), (0, 0, -L + .10), (0, .034, -L + .055), .025, .028)], .014) + fur(x, s, z) * .5)
    seg('legfb', low(.400, 1), .40, [(-.262, SOCK), (9, hc[0])], lambda x, s, z: z + .008 * np.sin(60 * x), blur=.010); hoof('legfb', .036, -.348, -.400, .040, 'hoof')
    seg('legha', lambda x, s, z: join(0, [ell((x, s, z), (0, .005, -.01), (.070, .115, .150)), fcap((x, s, z), (0, .002, -.06), (0, -.004, -.33), .072, .033, .80), ell((x, s, z), (0, -.012, -.380), (.030, .046, .050)), ell((x, s, z), (0, -.042, -.355), (.018, .024, .040))], .03) + fur(x, s, z), .385, [(-.08, hc[0]), (.04, hc[1]), (.18, hc[2]), (9, hc[3])], lambda x, s, z: z + .26)
    seg('leghb', low(.445, 1), .445, [(-.30, SOCK), (9, hc[0])], lambda x, s, z: z + .008 * np.sin(60 * x), blur=.010); hoof('leghb', .036, -.393, -.445, .040, 'hoof')
    if harness: tack(H)
    return H
def tack(H):      # leather and brass, cut from the horse's own skin so that it lies on it
    mat('leather', (.115, .045, .025), .42, bump=(300, .3)); mat('strap', (.62, .05, .04), .45); mat('brass', (.83, .60, .24), .22, 1); mat('blanket', (.60, .05, .07), .85); mat('gold2', (.93, .66, .14), .6); mat('pom', (.85, .06, .08), .9); mat('pomy', (.98, .74, .10), .9)
    band = lambda fn, w: H.refine(lambda x, s, z: np.abs(fn(x, s, z)) - w)._cut(lambda x, s, z: np.abs(fn(x, s, z)) - w)[1]
    def strip(fn, w, m, h=.010, where=None):
        b = band(fn, w); b = b.cut(where)[1] if where else b
        if len(b.F): o = b.off(h); skin('tack', o, m, False); walls('tack', o.skirt(h + .004), m, False)
    body = lambda x, s, z: s - .62 + 0 * x
    strip(lambda x, s, z: s - .115 + .10 * (z - .9), .024, 'leather', .014, lambda x, s, z: body(x, s, z) + .3)      # girth
    pad = H.cut(lambda x, s, z: np.maximum(np.abs(s - .115 + .10 * (z - .9)) - .085, .93 - z))[1]; o = pad.off(.018); skin('tack', o, 'blanket', False); walls('tack', o.skirt(.02), 'gold2', False); o = pad.cut(lambda x, s, z: np.maximum(np.abs(s - .115 + .10 * (z - .9)) - .072, .945 - z))[0].off(.0205); skin('tack', o, 'gold2', False)
    strip(lambda x, s, z: z - (.93 + .06 * (s - .1)), .032, 'strap', .013, lambda x, s, z: np.maximum(.12 - s, s - .66))      # breast collar
    strip(lambda x, s, z: z - (.93 + .06 * (s - .1)), .007, 'brass', .017, lambda x, s, z: np.maximum(.13 - s, s - .66))
    strip(lambda x, s, z: z - (.80 - .02 * (s + .5)), .022, 'leather', .012, lambda x, s, z: s - .10)      # breeching round the back
    strip(lambda x, s, z: s + .43 - .12 * (z - 1), .012, 'leather', .012, lambda x, s, z: .80 - z); strip(lambda x, s, z: np.where(z > 1.1, x, 1), .012, 'leather', .012, lambda x, s, z: np.maximum(s - .03, -.70 - s))
    ax = A([0, 1.13 - .88, 1.245 - 1.525]); ax = ax / np.linalg.norm(ax); al = lambda x, s, z: (s - .88) * ax[1] + (z - 1.525) * ax[2]; hd = lambda x, s, z: np.maximum(.84 - s, 1.12 - z)      # bridle: bands across the head
    for q, w in ((.045, .010), (.255, .011)): strip(lambda x, s, z: al(x, s, z) - q, w, 'strap', .007, hd)
    side = lambda x, s, z: (s - .88) * ax[2] - (z - 1.525) * ax[1]; strip(lambda x, s, z: np.where((np.abs(x) > .025) & (al(x, s, z) > .04) & (al(x, s, z) < .30), side(x, s, z) - .012, 1), .009, 'strap', .007, hd); strip(lambda x, s, z: np.where(al(x, s, z) < .06, s - .865 - .10 * (1.5 - z), 1), .010, 'strap', .008, lambda x, s, z: 1.33 - z)
    for k in (1, -1):
        G = [[(k * (.086 + .012 * t + .010 * math.sin(3.14 * u)), .935 + .085 * u, 1.468 + .075 * t - .055 * u) for t in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, 5)]; sheet('tack', G, 'leather', .005); lathe('tack', [(0, .006), (.012, .005), (.015, 0)], 'brass', (k * .104, .975, 1.478), 14, 'x', side=k); lathe('tack', [(.020, 0), (.023, .003), (.020, .006), (.017, .003), (.020, 0)], 'brass', (k * .054, 1.095, 1.215), 18, 'x', side=k)
        tube('tack', [(k * .058, 1.095, 1.215), (k * .13, .80, 1.24), (k * .165, .42, 1.17), (k * .13, .13, 1.215)], .0055, 'leather', 6, smooth=16)      # rein, from the bit to the ring on the back pad
        lathe('tack', [(.016, 0), (.020, .003), (.016, .006), (.012, .003), (.016, 0)], 'brass', (k * .13, .13, 1.215), 16, 's')
        for j in range(5): a = .22 + j * .085; q = A([k * (.215 - .9 * max(0, a - .35) ** 1.5), a, .905 + .06 * (a - .1)]); pom(q + [k * .018, 0, -.045], .021, 'pom' if j % 2 else 'pomy', 'tack')
    for j, (c, r, m) in enumerate((((0, .885, 1.705), .034, 'pom'), ((0, .880, 1.755), .024, 'pomy'), ((.030, .92, 1.655), .020, 'pomy'), ((-.030, .92, 1.655), .020, 'pomy'))): pom(A(c), r, m, 'tack')
    tube('tack', [(0, .875, 1.64), (0, .88, 1.80)], .004, 'brass', 6); G = [[(.030 * math.cos(a) * math.sin(3.14 * t) ** .7, .88 - .050 * t * t, 1.775 + .15 * t + .02 * math.sin(a) * math.sin(3.14 * t)) for a in np.linspace(0, 6.28, 9)] for t in np.linspace(0, 1, 8)]; sheet('tack', G, 'pom')
    for k in range(-2, 3): bell((k * .036, .545 - .004 * k * k, .855 - .0 * abs(k)), .017, 'tack')
def pom(c, r, m, n):
    f = lambda x, s, z: np.sqrt((x - c[0]) ** 2 + (s - c[1]) ** 2 + (z - c[2]) ** 2) - r - r * .16 * np.sin(x * 300) * np.sin(s * 290) * np.sin(z * 310); sk = solid(f, A(c) - r * 1.4, A(c) + r * 1.4, r * .30, 2); skin(n, sk, m, False)
def bell(c, r, n): lathe(n, [(0, r), (r * .6, r * .8), (r, 0), (r * .8, -r * .6), (0, -r)], 'brass', c, 12, 'z')

# ---------- ox ----------
def ox_field(x, s, z):
    p = (np.abs(x), s, z); q = (x, s, z)
    f = join(p, [ell(q, (0, .05, .935), (.262, .58, .300)), ell(q, (0, -.28, .925), (.265, .45, .275)), ell(q, (0, -.58, 1.03), (.205, .27, .220))], .07)
    f = rmin(f, ell(p, (.150, -.45, 1.165), (.060, .110, .060)), .10); f = rmin(f, ell(p, (.085, -.78, 1.150), (.045, .06, .050)), .06); f = rmin(f, ell(p, (.116, -.57, .85), (.096, .20, .290)), .06); f = rmin(f, cap(q, (0, .30, 1.195), (0, -.70, 1.195), .055, .050), .06)
    f = rmin(f, ell(p, (.130, .385, .87), (.092, .165, .30)), .07); f = rmin(f, ell(q, (0, .37, 1.330), (.088, .185, .130)), .055); f = rmin(f, ell(q, (0, .54, .80), (.145, .125, .19)), .07)
    neck = fcap(q, (0, .46, 1.06), (0, .93, 1.19), .205, .125, .62); f = rmin(f, neck, .10)
    head = rmin(ell(q, (0, 1.00, 1.235), (.098, .115, .112)), fcap(q, (0, 1.03, 1.18), (0, 1.27, .945), .098, .062, .84), .05); head = rmin(head, ell(q, (0, 1.290, .925), (.066, .056, .056)), .03); head = rmin(head, ell(p, (.078, 1.065, 1.215), (.030, .045, .032)), .03); head = rmin(head, ell(q, (0, 1.045, 1.09), (.060, .10, .085)), .04)
    head = rmax(head, -ell(p, (.038, 1.333, .945), (.013, .014, .018)), .008); head = rmax(head, -ell(p, (.050, 1.300, .893), (.035, .055, .005)), .006); head = rmax(head, -ell(p, (.110, 1.080, 1.198), (.018, .022, .015)), .006); f = rmin(f, head, .05)
    low = np.interp(s, [.30, .45, .60, .75, .92, 1.06], [.60, .545, .60, .74, .93, 1.06]) + .010 * np.sin(38 * s); mid = np.interp(s, [.30, .60, .92, 1.06], [.92, 1.02, 1.12, 1.14]); lap = np.abs(x + .010 * np.sin(17 * s + 6 * z)) - .015; f = rmin(f, rmax(rmax(rmax(lap, low - z, .012), z - mid, .02), np.maximum(.28 - s, s - 1.07), .02), .035)      # the fold of skin under the throat
    f = rmin(f, rmax(np.abs(x) - .012, np.maximum(np.abs(s + .12) - .20, .575 + .25 * np.abs(s + .12) - z), .01), .04) if False else f
    for k in range(6): f = f + .0022 * np.exp(-((s + .36 - k * .085 - .10 * (z - .9)) / .016) ** 2) * step(.62, .78, z) * step(1.12, 1.0, z)      # ribs
    f = rmax(f, -ell(p, (.285, -.36, 1.02), (.045, .085, .10)), .05); return f + fur(x, s, z)
def ox(at=(0, 0), tint=1.0, seed=0):
    c = A([.80, .765, .70]) * tint
    global OC; OC = [(.10, .085, .08), c * .42, c * .66, c * .86, c]; mat('oc3', c * .86, .76) if 'oc3' not in MATS else 0; mat('oc0', OC[0], .6) if 'oc0' not in MATS else 0
    if 'horn' not in MATS: mat('horn', (.21, .18, .15), .35); mat('hornt', (.07, .06, .055), .3); mat('eye', (.02, .012, .01), .06, coat=1) if 'eye' not in MATS else 0; mat('hoofo', (.12, .10, .09), .5)
    H = solid(ox_field, (-.36, -.92, .44), (.36, 1.38, 1.52), .0145, 4); D = A([at[0], at[1], 0]); f0 = H.f
    tone = lambda x, s, z: 1 - .9 * step(1.19, 1.27, s) * step(1.03, .98, z) - .34 * step(.24, .50, s) * step(1.25, .95, s) * step(.7, 1.3, z) - .22 * step(1.34, 1.43, z) - .30 * step(.98, 1.20, s) * step(1.15, 1.0, z) - .25 * step(.76, .60, z)
    M = H.move(at[0], at[1]); shades('ox', M, [(.22, OC[0]), (.46, OC[1]), (.66, OC[2]), (.86, OC[3]), (9, OC[4])], lambda x, s, z: tone(x - at[0], s - at[1], z), .74, .10, .10)
    for k in (1, -1):
        P = [(k * .070, .955, 1.320), (k * .125, .945, 1.375), (k * .185, .965, 1.450), (k * .190, 1.010, 1.545), (k * .160, 1.045, 1.610)]; tube('ox', A(P[:4]) + D, [.032, .029, .023, .016], 'horn', 12, smooth=16); tube('ox', A(P[3:]) + D, [.016, .004], 'hornt', 10, smooth=6)
        e = solid(lambda x, s, z: rmax(rmax(ell((x, s, z), (.10, 0, 0), (.112, .018, .050)), -ell((x, s, z), (.115, .016, 0), (.085, .012, .034)), .004), -x - .01, .004), (-.03, -.04, -.07), (.23, .04, .07), .006, 3); R = turn('s', 32) @ turn('z', -14); V = e.V @ R.T + [.095, .975, 1.262]; N = e.normals() @ R.T; Fq = e.F
        if k < 0: V, N, Fq = V * [-1, 1, 1], N * [-1, 1, 1], Fq[:, ::-1]
        put('ox', V + D, Fq, 'oc3', N); lathe('ox', [(0, .016), (.010, .013), (.018, .004), (.020, -.004)], 'eye', tuple(A([k * .0935, 1.080, 1.198]) + D), 14, 'x', side=k)
    tube('ox', A([(.0, 1.322, .925), (.052, 1.325, .905), (0, 1.345, .868), (-.052, 1.325, .905), (0, 1.322, .925)]) + D, .005, 'rope', 6, smooth=20)      # nose rope
    return H
def ox_legs():
    seg('legfa', lambda x, s, z: join(0, [ell((x, s, z), (0, .005, -.02), (.066, .105, .125)), fcap((x, s, z), (0, 0, -.04), (0, .004, -.27), .074, .047, .85), ell((x, s, z), (0, .008, -.330), (.047, .049, .055))], .03) + fur(x, s, z), .33, [(-.11, OC[2]), (.05, OC[3]), (9, OC[4])], lambda x, s, z: z + .24)
    low = lambda L: (lambda x, s, z: join(0, [ell((x, s, z), (0, .004, 0), (.045, .047, .052)), fcap((x, s, z), (0, 0, -.02), (0, -.004, -L + .13), .037, .032, .88), ell((x, s, z), (0, -.006, -L + .115), (.043, .045, .040)), cap((x, s, z), (0, .004, -L + .10), (0, .026, -L + .060), .036, .038), ell((np.abs(x), s, z), (.016, -.048, -L + .100), (.011, .013, .018))], .016) + fur(x, s, z) * .5)
    seg('legfb', low(.375), .375, [(-.265, OC[1]), (-.10, OC[2]), (9, OC[3])], lambda x, s, z: z, rough=.74); hoof('legfb', .028, -.322, -.375, .052, 'hoofo', True)
    seg('legha', lambda x, s, z: join(0, [ell((x, s, z), (0, .005, -.01), (.074, .115, .150)), fcap((x, s, z), (0, .002, -.06), (0, -.004, -.31), .078, .042, .82), ell((x, s, z), (0, -.012, -.360), (.042, .056, .056)), ell((x, s, z), (0, -.046, -.335), (.022, .026, .040))], .03) + fur(x, s, z), .365, [(-.12, OC[2]), (.0, OC[3]), (9, OC[4])], lambda x, s, z: z + .26)
    seg('leghb', low(.435), .435, [(-.32, OC[1]), (-.12, OC[2]), (9, OC[3])], lambda x, s, z: z, rough=.74); hoof('leghb', .028, -.382, -.435, .050, 'hoofo', True)
    tube('tail', [(0, 0, 0), (0, -.045, -.10), (0, -.050, -.35), (0, -.030, -.58)], [.022, .016, .011, .010], 'oc3', 8, smooth=14); strands('tail', [((0, -.030, -.55), (.030 * math.cos(a), -.03 + .03 * math.sin(a), -.75 - .04 * math.sin(3 * a)), (.02 * math.cos(a), .02 * math.sin(a), 0), .013) for a in np.linspace(0, 6.28, 9)], 'oc0', 5, 6)
# where the legs hang and how they bend: (piece, side, forward, up, lengths, where the foot stands, how far the foot lies before the shin, which way the joint points)
HORSE = dict(legs=[('legf', .118, .345, .725, .345, .398, .345, .036, 1), ('legh', .112, -.440, .790, .385, .443, -.600, .036, -1)], tail=(0, -.700, 1.110), nod=(.52, 1.10, .50, .82), stride=1.5, lift=.13)
OX = dict(legs=[('legf', .135, .385, .690, .33, .373, .385, .028, 1), ('legh', .125, -.535, .755, .365, .433, -.690, .028, -1)], tail=(0, -.835, 1.170), nod=(.60, 1.08, .55, .95), stride=1.25, lift=.10)
def pose(K, i, foot=0.0, up=0.0):      # angles of upper and lower piece for a foot at (stand + foot, up)
    n, x, s, z, a, b, st, off, d = K['legs'][i]; D = A([st + foot + off - s, up - z]); B = math.hypot(b, off); L = min(np.linalg.norm(D), (a + B) * .999); base = math.atan2(D[0], -D[1]); u = base + d * math.acos((a * a + L * L - B * B) / (2 * a * L)); k = A([s + a * math.sin(u), z - a * math.cos(u)]); e = A([st + foot + off, up]) - k if False else A([s, z]) + D / np.linalg.norm(D) * L - k; return u, math.atan2(e[0], -e[1]) - math.atan2(off, b), k
def stand(K, at=(0, 0), feet=(0, 0, 0, 0)):      # puts copies of the leg pieces in their places (pictures only: names start with "show")
    from mathutils import Matrix
    for i in (0, 1):
        n, x, s, z = K['legs'][i][:4]
        for j, k in enumerate((1, -1)):
            u, v, q = pose(K, i, feet[i * 2 + j], max(0, feet[i * 2 + j]) * .3)
            for part, ang, p in (('a', u, (s, z)), ('b', v, q)):
                for o in [o for o in bpy.data.objects if o.name.split('.')[0] == n + part]:
                    c = o.copy(); c.name = 'show'; bpy.context.collection.objects.link(c); c.hide_render = False; c.matrix_world = Matrix.Translation((at[0] + k * x, -(at[1] + p[0]), p[1])) @ Matrix.Rotation(-ang, 4, 'X') @ Matrix.Scale(k, 4, (1, 0, 0))
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] == 'tail']: c = o.copy(); c.name = 'show'; bpy.context.collection.objects.link(c); c.matrix_world = Matrix.Translation((at[0] + K['tail'][0], -(at[1] + K['tail'][1]), K['tail'][2]))
def hide(): 
    for o in bpy.data.objects:
        if o.name.split('.')[0] in ('legfa', 'legfb', 'legha', 'leghb', 'tail'): o.hide_render = True
