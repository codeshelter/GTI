# Delman: the two-wheeled horse cart. The driver sits in front, passengers face each other behind
from beast import *; from cart import *
def build(paint=(.66, .07, .06)):
    mat('paint', paint, .30, 0, .8, dirt=.14); mat('rim', (.92, .78, .30), .45, 0, .4, dirt=.2); mat('hub', (.60, .07, .05), .4, 0, .5, dirt=.2); mat('iron', (.10, .10, .105), .5, .5); mat('teak', (.42, .25, .13), .5, 0, .3, bump=(60, .4)); mat('white2', (.93, .91, .85), .45, 0, .4); mat('blue', (.05, .20, .47), .38, 0, .7, dirt=.12); mat('vinyl', (.55, .06, .06), .42, bump=(500, .3)); mat('canvas', (.88, .84, .74), .8); mat('green', (.06, .36, .20), .4, 0, .6)
    mat('art', (1, 1, 1), .32, coat=.8, tex=f'{HERE}/tex/panel.png'); mat('lampglass', (1, .84, .50), .25, emit=1.0); D = 2.16; H = horse(); shift_all(D)
    R, X = .56, .735; woodwheel('w', (X, 0, R), R, .046, 14, tyre='tyre', t=.020, deep=.055, nave=.072, band='brass'); lathe('wl', [(R - .040, .0275), (R - .046, .0285), (R - .052, .0275)], 'hub', (X, 0, R), 72, mirror=True); tube('axle', [(-.78, 0, R), (.78, 0, R)], .020, 'iron', 12)
    # springs under the body
    for q in (0, 1, 2): L = .46 - q * .11; tube('spring', [(.565, -L, R + .165 - .012 * q), (.565, -L * .5, R + .075 - .010 * q), (.565, 0, R + .045 - .012 * q), (.565, L * .5, R + .075 - .010 * q), (.565, L, R + .165 - .012 * q)], .0075, 'iron', 8, mirror=True, smooth=20, squash=(3.2, 1)) if False else sheet('spring', [[(x, L * t, R + .040 + .125 * (L / .46) ** 2 * t * t - .011 * q) for x in (.54, .59)] for t in np.linspace(-1, 1, 14)], 'iron', .009, True)
    # body: floor, curved sides, panels
    zb = lambda s: .735 + .10 * step(-.75, -1.05, s) + .05 * step(.55, .95, s); xt = lambda z: .520 + .075 * step(.72, 1.12, z); SS = np.linspace(-1.02, .62, 30); zt = lambda s: 1.115 + .06 * step(-.6, -1.02, s)
    sheet('side', [[(xt(z), s, z) for z in np.linspace(zb(s), zt(s), 9)] for s in SS], 'paint', .018, True); tube('sbot', [(xt(zb(s)), s, zb(s)) for s in SS], .015, 'rim', 10, mirror=True); tube('stop', [(xt(zt(s)), s, zt(s)) for s in SS], .017, 'rim', 10, mirror=True)
    box('floor', (-.52, -1.0, .72), (.52, .98, .75), 'teak', .006); box('chass', (.36, -1.0, .665), (.42, .95, .725), 'iron', .008, True)
    sheet('sideart', [[(xt(z) + .0125, s, z) for z in np.linspace(.82, 1.06, 4)] for s in np.linspace(-.42, .30, 6)], 'art', 0, True, uv=True)
    fr = lambda a, b: [(a, .800), (b, .800), (b, 1.075), (a, 1.075), (a, .800)]
    for a, b in ((-.44, .32), (-.93, -.50), (.37, .59)): P = []; [P.extend([(xt(p[1] + (q[1] - p[1]) * t) + .012, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in np.linspace(0, 1, 5)[:-1]]) for p, q in zip(fr(a, b)[:-1], fr(a, b)[1:])]; tube('frame', P, .0075, 'rim', 6, closed=True, mirror=True)
    for c, m in (((-.715), 'blue'), ((.48), 'blue')):      # flowers in the small panels
        for i in range(8): a = i * math.pi / 4; q = A([c + .052 * math.cos(a), .938 + .052 * math.sin(a)]); lathe('flower', [(0, .006), (.018, .003), (.024, 0)], 'white2' if i % 2 else 'rim', (xt(q[1]) + .010, q[0], q[1]), 10, 'x', mirror=True)
        lathe('flower', [(0, .010), (.018, .006), (.024, 0)], m, (xt(.938) + .010, c, .938), 12, 'x', mirror=True)
    # benches and rails with turned spindles
    box('seat', (.22, -.98, 1.000), (.575, .28, 1.075), 'vinyl', .032, True, seg=4); box('seatb', (.24, -.98, .75), (.262, .28, 1.0), 'teak', .004, True); [box('seatl', (.262 - .024, s - .004, .77), (.264 - .026, s + .004, .98), 'rim', .001, True) for s in np.arange(-.9, .3, .16)]
    rl = [(.605, -1.0, 1.42), (.605, -.3, 1.40), (.605, .30, 1.42)]; tube('rail', rl, .015, 'teak', 12, mirror=True, smooth=20); box('back', (.578, -.96, 1.245), (.600, .26, 1.375), 'vinyl', .010, True)
    for s in np.linspace(-.94, .24, 12): turned('spin', (xt(1.12), s, 1.125), (.604, s, 1.405), .0085, 'white2', ((.25, 1.9), (.75, 1.9), (.5, 1.5)), 10, True)
    box('dseat', (-.56, .38, 1.02), (.56, .74, 1.095), 'vinyl', .035, seg=4); box('dseatb', (-.555, .40, .75), (.555, .425, 1.02), 'paint', .006); box('dseatb', (-.555, .70, .75), (.555, .722, 1.02), 'paint', .006); tube('drail', [(-.60, .36, 1.12), (-.60, .33, 1.36), (.60, .33, 1.36), (.60, .36, 1.12)], .013, 'teak', 10); box('dback', (-.55, .325, 1.22), (.55, .345, 1.33), 'vinyl', .008)
    dash = curve([(.60, .74), (.88, .735), (1.02, .77), (1.10, .90), (1.13, 1.06)], 16); sheet('dash', [[(x * (1 - .06 * step(.8, 1.06, z)), s, z) for x in np.linspace(-.54, .54, 8)] for s, z in dash], 'paint', .014); tube('dasht', [(x, 1.13, 1.065 + .03 * math.cos(x * 2.8)) for x in np.linspace(-.51, .51, 16)], .014, 'rim', 10); sheet('dashart', [[(x * (1 - .06 * step(.8, 1.06, z)), s + .010, z) for z, s in ((.86, 1.079), (1.03, 1.124))] for x in (-.34, .34)], 'art', 0, uv=True)
    # guards over the wheels, lamps, step
    from becak import guard
    guard('guard', (X + .005, 0, R), R + .045, .135, 18, 162, 'paint', True, .014); [guard('guardl', (X + .005 + d, 0, R), R + .058, .010, 20, 160, 'rim', True, .001) for d in (-.040, .040)]; [tube('gst', [(.57, .40 * k, .76), (X, (R + .05) * math.cos(math.radians(90 - 52 * k)), R + (R + .05) * math.sin(math.radians(90 - 52 * k)))], .008, 'iron', 8, mirror=True) for k in (1, -1)]
    tube('step', [(-.20, -1.00, .73), (-.20, -1.16, .42), (.20, -1.16, .42), (.20, -1.00, .73)], .011, 'iron', 8); box('stepb', (-.20, -1.26, .412), (.20, -1.10, .432), 'iron', .006); [box('door', (x - .012, -1.04, .85), (x + .012, -1.01, 1.40), 'rim', .005, True) for x in (.22,)]
    # roof: four turned posts, arched canvas, scalloped fringe, carved boards
    for s in (.66, -1.0): turned('post', (.600, s, 1.10), (.610, s, 2.10), .0165, 'white2', ((.10, 1.7), (.14, 1.4), (.45, 1.8), (.50, 2.0), (.55, 1.8), (.90, 1.6)), 14, True)
    e0, e1, RX = -1.24, 1.16, .74; rf = lambda s, x: 2.115 + .165 * (1 - abs(x / RX) ** 2.3) + .035 * ((s + .04) / 1.2) ** 2; xs = np.linspace(-RX, RX, 21); ss = np.linspace(e0, e1, 16); sheet('roof', [[(x, s, rf(s, x)) for x in xs] for s in ss], 'canvas', .012); sheet('roofp', [[(x, s, rf(s, x) + .010) for x in xs] for s in ss], 'paint', .006)
    [tube('bow', [(x, s, rf(s, x) - .014) for x in xs], .011, 'teak', 8) for s in (e0 + .03, -.62, .0, .62, e1 - .03)]; box('plate', (.595, -1.1, 2.085), (.625, .95, 2.120), 'teak', .006, True); tube('eave', [(RX, s, rf(s, RX)) for s in ss], .014, 'rim', 8, mirror=True)
    for k, s in ((1, e1), (-1, e0)):
        g = [A([x, s, rf(s, x)]) for x in np.linspace(-RX, RX, 57)]; tube('edge', g, .015, 'rim', 8); sheet('fringe', [[p + [0, .006 * k, -.008], p + [0, .012 * k, -.075 - .035 * abs(math.sin(i * math.pi / 4)) - .03 * abs(p[0] / RX) ** 2]] for i, p in enumerate(g)], 'blue', .006); [pom(g[i] + [0, .014 * k, -.085 - .03 * abs(g[i][0] / RX) ** 2], .013, 'pomy', 'poms') for i in range(4, 56, 8)]
    g = [A([RX, s, rf(s, RX)]) for s in np.linspace(e0, e1, 73)]; sheet('fringe', [[p + [.004, 0, -.008], p + [.010, 0, -.070 - .032 * abs(math.sin(i * math.pi / 4))]] for i, p in enumerate(g)], 'blue', .006, True); [pom(A([k * (RX + .012), g[i][1], g[i][2] - .080]), .012, 'pomy', 'poms') for i in range(4, 72, 8) for k in (1, -1)]
    for i, x in enumerate(np.linspace(-.42, .42, 7)): lathe('crown', [(0, .10 - .022 * abs(i - 3)), (.012, .07 - .015 * abs(i - 3)), (.030, .030), (.034, 0)], 'rim', (x, e1 - .02, rf(e1, x) + .012), 12, 'z')
    for x in (.655,):      # oil lamps
        c = (x, .74, 1.56); lathe('lamp', [(0, .165), (.010, .16), (.014, .125), (.040, .105), (.055, .080), (.055, .070), (.044, .064)], 'brass', c, 20, 'z', mirror=True); lathe('lampg', [(.043, .064), (.047, 0), (.043, -.062)], 'lampglass', c, 20, 'z', mirror=True); lathe('lamp', [(.044, -.062), (.055, -.070), (.055, -.084), (.034, -.100), (.018, -.135), (0, -.140)], 'brass', c, 20, 'z', mirror=True); tube('lamph', [(.612, .68, 1.62), (.655, .74, 1.62), (.655, .74, 1.66)], .007, 'iron', 8, mirror=True); [tube('lampb', [(x + .046 * math.cos(a), .74 + .046 * math.sin(a), 1.56 - .066), (x + .046 * math.cos(a), .74 + .046 * math.sin(a), 1.56 + .068)], .0025, 'brass', 5, mirror=True) for a in np.arange(4) * math.pi / 2]
    # shafts, reins, whip
    tube('shaft', [(.39, -.3, .695), (.39, .6, .70), (.40, 1.05, .76), (.37, 1.6, .90), (.335, 2.2, .965), (.31, 2.78, .985), (.33, 2.92, 1.01)], [.026, .027, .026, .024, .022, .019, .015], 'teak', 12, mirror=True, smooth=44); [lathe('sband', [(.024, -.02), (.029, -.018), (.029, .018), (.024, .02)], 'brass', (.335 if s < 2.3 else .312, s, .962 if s < 2.3 else .982), 16, 's', mirror=True) for s in (2.12, 2.24, 2.76)]
    tube('tug', [(.335, 2.27, 1.00), (.345, 2.27, .955), (.335, 2.27, .925), (.30, 2.27, .94)], .011, 'leather', 8, mirror=True, smooth=14); tube('trace', [(.30, 1.12, .80), (.32, 1.75, .85), (.275, 2.30, .90)], .009, 'leather', 6, mirror=True, smooth=16); box('swing', (-.34, 1.09, .775), (.34, 1.13, .815), 'teak', .012)
    for k, h in ((1, -.145), (-1, -.335)): tube('rein', [(k * .13, D + .13, 1.215), (k * .15 - .05, 1.8, 1.235), (h, 1.3, 1.21), (h, .95, 1.225), (h + .01, .86, 1.13), (h, .80, 1.0)], .0055, 'leather', 6, smooth=30)
    tube('whip', [(-.60, .72, 1.05), (-.62, .80, 1.55), (-.63, .98, 2.02)], [.009, .006, .0025], 'teak', 8, smooth=20)
    from driver import rider; rider('delman')
def shift_all(d):
    from mathutils import Matrix
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.split('.')[0] in ('horse', 'ear', 'eye', 'mane', 'tack'): o.data.transform(Matrix.Translation((0, -d, 0)))
