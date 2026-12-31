# Gerobak sapi: two oxen, big iron-tyred wheels, plaited bamboo walls and an arched roof
from beast import *; from cart import *
def build(paint=(.10, .32, .55)):
    mat('paint', paint, .5, 0, .15, dirt=.2); mat('teak', (.33, .205, .115), .62, bump=(60, .4), dirt=.25); mat('teak2', (.235, .145, .085), .66, dirt=.25); mat('rim', (.30, .185, .105), .6, dirt=.3); mat('hub', (.22, .135, .08), .55, dirt=.3); mat('iron', (.26, .235, .22), .42, .8, dirt=.3); mat('brass', (.83, .60, .24), .25, 1); mat('rope', (.60, .47, .28), .9)
    mat('bam1', (.74, .60, .36), .62); mat('bam2', (.60, .46, .25), .66); mat('bam3', (.52, .40, .24), .7); mat('bam4', (.44, .33, .19), .72); mat('yellow', (.90, .66, .12), .5); mat('red2', (.66, .10, .07), .5); mat('sack', (.80, .74, .60), .85, bump=(300, .4)); mat('sack2', (.72, .62, .44), .85, bump=(300, .4)); mat('straw2', (.78, .64, .34), .85)
    AX, R = -.38, .70; woodwheel('w', (.90, AX, R), R, .062, 14, nave=.105, deep=.085); tube('axle', [(-1.0, AX, R), (1.0, AX, R)], .030, 'iron', 14); box('axb', (-.74, AX - .055, R - .05), (.74, AX + .055, R + .075), 'teak2', .012)
    # frame: two long beams, cross beams, floor boards, the pole
    [box('beam', (x - .045, -1.62, .815), (x + .045, .92, .915), 'teak', .012, True) for x in (.55,)]; [box('cross', (-.72, s - .035, .890), (.72, s + .035, .945), 'teak2', .008) for s in (-1.55, -.95, .20, .80)]
    for k in range(9): x = -.60 + k * .15; box('floor', (x - .071, -1.60, .945), (x + .071, .90, .968), 'teak', .004)
    tube('pole', [(0, -1.30, .84), (0, .6, .86), (0, 1.6, .93), (0, 2.62, 1.235)], [.050, .052, .046, .040], 'teak2', 14, smooth=30); [box('pstay', (-.05, s - .03, .80), (.05, s + .03, .90), 'iron', .008) for s in (-1.2, .15)]
    # walls: painted rails and posts, plaited panels between
    X, Z0, Z1 = .705, .985, 1.60; S0, S1 = -1.58, .52
    for z, h, m in ((Z0, .034, 'paint'), (1.375, .022, 'paint'), (Z1, .034, 'paint')): box('rail', (X - .020, S0 - .03, z - h), (X + .024, S1 + .03, z + h), m, .008, True)
    for z in (Z0 + .046, 1.375 + .030, Z1 - .046): box('line', (X + .010, S0, z - .006), (X + .0265, S1, z + .006), 'yellow', .002, True)
    for i, s in enumerate(np.linspace(S0, S1, 5)): box('post', (X - .022, s - .026, .93), (X + .026, s + .026, 1.86), 'teak' if 0 < i < 4 else 'paint', .008, True); lathe('knob', [(0, .012), (.012, .008), (.016, 0)], 'yellow', (X + .026, s, Z0), 12, 'x', mirror=True); lathe('knob', [(0, .012), (.012, .008), (.016, 0)], 'yellow', (X + .026, s, Z1), 12, 'x', mirror=True)
    weave('wall', lambda u, v: (X, S0 + u * (S1 - S0), Z0 + .03 + v * (1.355 - Z0 - .03)), 36, 7, ('bam1', 'bam2'), mirror=True)
    for i in range(4):      # upper panels: painted diamonds, each cart has its own
        a = S0 + (i + .5) * (S1 - S0) / 4; w = (S1 - S0) / 8 - .035; box('panel', (X - .006, a - w, 1.405), (X + .008, a + w, 1.565), 'red2', .003, True); D = [(0, .062), (.10, 0), (0, -.062), (-.10, 0)]
        for sc, m, h in ((1, 'yellow', .0095), (.62, 'paint', .011)): put('dia', [(X + h, a + p * sc, 1.485 + q * sc) for p, q in D], [(0, 1, 2, 3)], m, smooth=False, mirror=True)
        for q in (-1, 1): put('dia', [(X + .0095, a + q * w * .95, 1.555), (X + .0095, a + q * w * .95, 1.415), (X + .0095, a + q * (w * .95 - .055), 1.485)], [(0, 1, 2)], 'yellow', smooth=False, mirror=True)
    for s in (S0, .0):      # back gate and front rail
        if s: weave('gate', lambda u, v: ((u - .5) * 2 * (X - .03), S0, Z0 + .03 + v * .36), 24, 7, ('bam1', 'bam2')); box('grail', (-X, S0 - .022, 1.375 - .028), (X, S0 + .022, 1.375 + .028), 'paint', .008); box('grail', (-X, S0 - .022, Z0 - .034), (X, S0 + .022, Z0 + .034), 'paint', .008)
    # roof: bent ribs, plaited cover, ridge pole, painted boards at both ends
    RX, RZ, RH = .84, 1.86, .40; arch = lambda t: (RX * math.sin(t), RZ + RH * (math.cos(t) - math.cos(1.36)) / (1 - math.cos(1.36))); T = 1.36; e0, e1 = -1.92, 1.14
    top = lambda u, v: (lambda a: (a[0] / math.sin(T), e0 + u * (e1 - e0) + .10 * (2 * u - 1) * (1 - abs(2 * v - 1)), a[1]))(arch((2 * v - 1) * T)); weave('roof', top, 44, 28, ('bam3', 'bam4'), .004); weave('roofi', lambda u, v: A(top(u, 1 - v)) - [0, 0, .012], 22, 14, ('bam2', 'bam1'), .002)
    for u in (.004, .25, .5, .75, .996): tube('rib', [A(top(u, v)) - [0, 0, .018] for v in np.linspace(0, 1, 26)], .013, 'teak', 8)
    for u, m in ((0, 'paint'), (1, 'paint')):
        g = [A(top(u, v)) for v in np.linspace(0, 1, 34)]; d = 1 if u else -1; sheet('edge', [[p + [0, d * .008, .016], p + [0, d * .012, -.075 - .022 * abs(math.sin(i * math.pi / 3))]] for i, p in enumerate(g)], m, .010); tube('edgel', [p + [0, d * .016, -.018] for p in g], .007, 'yellow', 6)
    tube('ridge', [(0, e0 - .13, RZ + RH + .012), (0, e1 + .13, RZ + RH + .012)], .022, 'teak2', 10); box('plate', (X - .03, S0 - .1, 1.845), (X + .03, S1 + .1, 1.890), 'teak', .008, True); tube('eave', [(RX, e0, RZ - .012), (RX, e1, RZ - .012)], .015, 'teak2', 8, mirror=True); [tube('strut', [(X, s, 1.72), (RX - .005, s, RZ - .02)], .012, 'teak', 8, mirror=True) for s in (S0, -.53, S1)]
    turned('fpost', (X, .84, .94), (X + .04, .98, 1.86), .018, 'paint', ((.3, 1.6), (.7, 1.6)), mirror=True)
    # load, water jar, lantern, bench
    for i, (c, r) in enumerate((((.33, -1.20, 1.11), (.29, .36, .15)), ((-.33, -1.18, 1.11), (.29, .37, .15)), ((.33, -.45, 1.11), (.29, .36, .15)), ((-.33, -.42, 1.11), (.29, .36, .15)), ((.0, -1.15, 1.37), (.33, .35, .145)), ((.05, -.45, 1.37), (.34, .35, .145)))): sack('sack', c, r, 'sack' if i % 3 else 'sack2', i)
    box('bench', (-.62, .52, .97), (.62, .84, 1.035), 'teak', .012); lathe('lant', [(0, .10), (.012, .098), (.020, .070), (.042, .060), (.044, .052), (.034, .046), (.034, -.030), (.044, -.036), (.044, -.052), (0, -.054)], 'brass', (.60, .98, 1.62), 20, 'z'); lathe('lantg', [(.0345, .045), (.037, .008), (.0345, -.030)], 'lampglass', (.60, .98, 1.62), 20, 'z') if mat('lampglass', (1, .80, .42), .3, emit=1.0) else 0; tube('lanth', [(.60, .98, 1.72), (.60, .98, 1.84)], .003, 'iron', 6)
    # oxen under the yoke
    D = 2.02; X2 = .435; ox((X2, D)); ox((-X2, D), .95); ox_legs(); ys, yz = D + .635, 1.355
    tube('yoke', [(-.86, ys, yz - .03), (-.62, ys, yz - .015), (-X2, ys, yz + .030), (-.16, ys, yz - .010), (0, ys, yz - .005), (.16, ys, yz - .010), (X2, ys, yz + .030), (.62, ys, yz - .015), (.86, ys, yz - .03)], [.030, .040, .046, .044, .050, .044, .046, .040, .030], 'teak', 14, smooth=50); tube('ybind', [(.055 * math.cos(t) + .03 * t / 20 - .02, ys, yz - .03 + .085 * math.sin(t)) for t in np.linspace(0, 31, 90)], .007, 'rope', 6)
    for k in (1, -1):
        for d in (-.185, .185): tube('pin', [(k * X2 + d, ys, yz + .075), (k * X2 + d * .92, ys + .01, yz - .36)], .013, 'teak2', 10)
        tube('throat', [(k * X2 - .172, ys + .01, yz - .34), (k * X2, ys + .02, yz - .52), (k * X2 + .172, ys + .01, yz - .34)], .010, 'rope', 8, smooth=16); bell((k * X2, ys + .035, yz - .545), .034, 'obell')
        tube('rein', [(k * (X2 - .055), D + 1.325, .905), (k * (X2 - .15), D + 1.02, 1.13), (k * (X2 - .135), D + .50, 1.27), (k * .16, D - .3, 1.32), (k * .10 - .015, 1.06, 1.25)], .006, 'rope', 6, smooth=40)
        for j, a in enumerate((-.30, .0, .30)): pom((k * X2 + a * .28, D + 1.045 + .03 * math.cos(a * 5), 1.345 - .16 * abs(a)), .016, 'red2', 'obell')
    from driver import rider; rider('pedati')
