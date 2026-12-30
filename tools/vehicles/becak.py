# Becak: the pedalled three-wheeler. Passengers sit in front between two wheels, the driver pedals behind
from kit import *
def spoked(name, at, R=.330, w=.046, mirror=False, hub=.10):
    rim = R - .040; tyre(name + 't', at, R, w, rim + .004, 96, mirror, m='tyre'); lathe(name + 'ww', [(rim + .010, w * .415), (rim + .020, w * .475), (rim + .021, w * .47), (rim + .012, w * .40)], 'whitewall', at, 72, mirror=mirror); lathe(name + 'ww2', [(rim + .010, w * .415), (rim + .020, w * .475), (rim + .021, w * .47), (rim + .012, w * .40)], 'whitewall', at, 72, mirror=mirror, side=-1)
    lathe(name + 'r', [(rim + .008, .017), (rim - .003, .018), (rim - .008, .012), (rim - .010, 0), (rim - .008, -.012), (rim - .003, -.018), (rim + .008, -.017), (rim + .002, 0), (rim + .008, .017)], 'chrome', at, 96, mirror=mirror)
    lathe(name + 'h', [(0, hub * .62), (.008, hub * .62), (.009, hub * .5), (.014, hub * .48), (.026, hub * .40), (.026, hub * .37), (.013, hub * .30), (.013, -hub * .30), (.026, -hub * .37), (.026, -hub * .40), (.014, -hub * .48), (.009, -hub * .5), (.008, -hub * .62), (0, -hub * .62)], 'chrome', at, 24, mirror=mirror)
    V, F = [], []
    for i in range(36):
        sd = 1 if i % 2 else -1; a = i * 2 * math.pi / 36; h = a + (1 if (i // 2) % 2 else -1) * 1.15; p, q = A([sd * hub * .385, .0235 * math.cos(h), .0235 * math.sin(h)]), A([sd * .004, (rim - .006) * math.cos(a), (rim - .006) * math.sin(a)]); d = (q - p) / np.linalg.norm(q - p); u = np.cross(d, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); k = len(V)
        for c in (p, q):
            for j in range(6): t = j * math.pi / 3; V.append(c + .0015 * (math.cos(t) * u + math.sin(t) * v) + A(at))
        F += [(k + j, k + (j + 1) % 6, k + 6 + (j + 1) % 6, k + 6 + j) for j in range(6)]
    put(name + 's', V, F, 'chrome', mirror=mirror)
def guard(name, c, R, w, a0, a1, m, mirror=False, crown=.012):      # wheel guard: an arc with a rolled section
    t = np.radians(np.linspace(a0, a1, 40)); q = np.linspace(-1, 1, 9); G = [[(c[0] + w / 2 * k, c[1] + (R + crown * (1 - k * k) - .014 * (abs(k) > .9)) * math.cos(a), c[2] + (R + crown * (1 - k * k) - .014 * (abs(k) > .9)) * math.sin(a)) for k in q] for a in t]; return sheet(name, G, m, .0022, mirror)
def build(body=(.72, .06, .05), hoodA=(.07, .20, .50), hoodB=(.93, .72, .10)):
    mat('paint', body, .30, 0, .95, dirt=.14); mat('blue', (.05, .17, .44), .32, 0, .9, dirt=.14); mat('yellow', (.95, .73, .08), .4, 0, .6, dirt=.1); mat('hoodA', hoodA, .52, bump=(160, .35), dirt=.18); mat('hoodB', hoodB, .52, bump=(160, .35), dirt=.18); mat('vinyl', (.42, .05, .05), .40, bump=(500, .3)); mat('whitewall', (.80, .77, .68), .7, dirt=.3); mat('leather', (.20, .10, .05), .45, bump=(300, .3)); mat('wood', (.36, .22, .12), .6, bump=(60, .4), dirt=.2); mat('art', (1, 1, 1), .32, coat=.8, tex=f'{HERE}/tex/panel.png'); mat('name', (1, 1, 1), .4, coat=.5, tex=f'{HERE}/tex/name.png'); mat('lin', (.30, .27, .22), .8)
    R = .330; FX, FS, RS = .515, .48, -1.02
    spoked('wf', (FX, FS, R), mirror=True); spoked('wr', (0, RS, R), hub=.12)
    # passenger tub: curved side panels, footboard, seat
    top = spl([-.12, .05, .30, .55, .78, .98], [1.00, .985, .93, .80, .62, .47], 2); bot = spl([-.12, .30, .60, .98], [.42, .36, .29, .27]); S = np.linspace(-.12, .98, 34); xw = lambda s, t: .428 + .012 * math.sin(math.pi * t) + .0 * s
    sheet('side', [[(xw(s, t), s, float(bot(s) + (top(s) - bot(s)) * t)) for t in np.linspace(0, 1, 12)] for s in S], 'paint', .004, True); tube('sidetop', [(xw(s, 1), s, float(top(s)) + .004) for s in S], .011, 'chrome', 12, mirror=True); tube('sidebot', [(xw(s, 0), s, float(bot(s)) - .004) for s in S], .010, 'paint', 10, mirror=True)
    prof = [(.20, .355), (.45, .315), (.70, .275), (.90, .262), (1.02, .285), (1.10, .345), (1.135, .43)]; C = curve(prof, 26); sheet('foot', [[(x, s, z) for x in np.linspace(-.425, .425, 8)] for s, z in C], 'paint', .005); [sheet('mat', [[(x, s, z + .006) for x in (a, a + .05)] for s, z in C[2:20]], 'lin', .004) for a in np.arange(-.36, .34, .075)]; tube('toe', [(-.425, 1.135, .43), (.425, 1.135, .43)], .012, 'chrome'); tube('toeb', [(.428, .97, .475), (.45, 1.06, .50), (.40, 1.15, .52), (0, 1.165, .525), (-.40, 1.15, .52), (-.45, 1.06, .50), (-.428, .97, .475)], .012, 'chrome', 12, smooth=70)
    sheet('namep', [[(x, 1.137 + .02 * (z - .36), z) for z in (.352, .432)] for x in (-.19, .19)], 'name', .002, uv=True)
    box('seatbox', (-.415, .0, .36), (.415, .42, .60), 'blue', .012); sheet('sfront', [[(x, .4245, z) for z in (.385, .575)] for x in (.38, -.38)], 'art', 0, uv=True)
    box('cush', (-.41, -.02, .60), (.41, .47, .715), 'vinyl', .045, seg=5); [box('pipe', (-.415, .44, z), (.415, .47, z + .008), 'yellow', .003) for z in (.655,)]
    for k in range(6): x = -.345 + k * .138; box('bk', (x - .069, -.115, .72), (x + .069, -.035, 1.12), 'vinyl', .034, rot=('x', 9), at=(0, -.08, .72), seg=4)
    sheet('backp', [[(x, -.125 - .17 * (z - .42), z) for z in np.linspace(.42, 1.16, 6)] for x in np.linspace(-.42, .42, 6)], 'blue', .004); sheet('backart', [[(x, -.133 - .17 * (z - .42), z) for z in (.56, 1.00)] for x in (-.40, .40)], 'art', 0, uv=True); tube('backtop', [(-.43, -.255, 1.165), (.43, -.255, 1.165)], .013, 'chrome', 12)
    # side pictures sit on the outer face above the wheels; guards over the wheels
    sheet('sideart', [[(xw(s, .55) + .0065, s, z) for z in (.70, .90)] for s in (-.09, .33)], 'art', 0, True, uv=True)
    guard('gf', (FX, FS, R), R + .028, .085, 8, 172, 'blue', True); [guard('gfl', (FX + d, FS, R), R + .040, .007, 10, 170, 'yellow', True, .001) for d in (-.022, .022)]
    for a in (20, 90, 160): t = math.radians(a); tube('gs', [(FX - .05, FS, R), (FX - .052, FS + (R + .02) * math.cos(t), R + (R + .02) * math.sin(t))], .004, 'chrome', 8, mirror=True)
    tube('axle', [(-.60, FS, R), (.60, FS, R)], .012, 'steel', 12); lathe('nut', [(0, .012), (.012, .010), (.014, 0)], 'chrome', (.592, FS, R), 6, mirror=True)
    for x in (.40,): tube('leaf', [(x, FS - .30, .365), (x, FS - .12, .345), (x, FS, .338), (x, FS + .12, .33), (x, FS + .30, .315)], .012, 'dark', 8, mirror=True, smooth=24, squash=(1.6, .5)); tube('spr', [(x, FS - .28, .372), (x, FS + .28, .325)], .012, 'paint', 10, mirror=True)
    # hood: cloth stretched over five hoops that swing from the seat arms
    piv = A([-.10, 1.02]); ang = [126, 106, 85, 63, 40]; rad = [.56, .72, .80, .82, .84]; HW = .455
    def hoop(a, r, n=33):      # across the car: up one arm, over, down the other
        d = A([math.cos(math.radians(a)), math.sin(math.radians(a))]); P = []
        for t in np.linspace(0, 1, n): u = t * math.pi; k = min(1, math.sin(u) ** .42) if 0 < t < 1 else 0; x = HW * np.sign(math.cos(u)) * min(1, abs(math.cos(u)) ** .42) if abs(math.cos(u)) > 1e-9 else 0; q = piv + d * r * k; P.append((x, q[0], q[1]))
        return A(P)
    H = [hoop(a, r) for a, r in zip(ang, rad)]
    for i in range(4):
        a, b = H[i], H[i + 1]; n = 9; G = []
        for t in np.linspace(0, 1, n): m = a * (1 - t) + b * t; c = A([0, piv[0], piv[1]]); d = m - c; sag = 1 - .045 * math.sin(math.pi * t); G.append(c + d * [1 - .012 * math.sin(math.pi * t), sag, sag])
        G = A(G); half = 4; sheet('hood', G[:half + 1], 'hoodA', .003); sheet('hood', G[half:], 'hoodB', .003)
    for h in H: tube('hoop', h, .009, 'chrome', 8)
    e = H[-1]; fr = []; 
    for i in range(len(e) - 1):
        for t in np.linspace(0, 1, 4)[:3]: fr.append(e[i] * (1 - t) + e[i + 1] * t)
    fr = A(fr)[6:-6]; d = A([0, .3, -.95]); sheet('valance', [[p + d * .002, p + d * (.060 + .022 * abs(math.sin(i * .55)))] for i, p in enumerate(fr)], 'yellow', .003); tube('piping', [p + d * (.060 + .022 * abs(math.sin(i * .55))) for i, p in enumerate(fr)], .004, 'paint', 6)
    lathe('pv', [(0, .02), (.022, .018), (.026, 0)], 'chrome', (HW - .004, piv[0], piv[1]), 20, mirror=True); tube('arm', [(HW, piv[0], piv[1]), (HW - .01, .0, .99), (.435, .05, .985)], .010, 'chrome', 10, mirror=True)
    tube('prop', [(HW + .012, piv[0] + .02, piv[1]), (HW + .012, piv[0] + .30, piv[1] + .20), (HW + .006, piv[0] + math.cos(math.radians(40)) * .56, piv[1] + math.sin(math.radians(40)) * .56)], .006, 'chrome', 8, mirror=True)
    # driver's half: frame, saddle, chain
    BB, SA, AX = A([0, -.52, .315]), A([0, -.70, .93]), A([0, RS, R]); T = lambda n, a, b, r=.0165, m='paint': tube(n, [a, b], r, m, 14)
    T('down', (0, -.10, .43), BB, .019); T('topt', (0, -.18, .86), SA + [0, .05, -.10], .017); T('seatt', BB, SA, .017); [tube('cs', [BB + [x * .5, -.02, 0], BB + [x, -.09, .002], AX + [x, 0, 0]], .010, 'paint', 10) for x in (.052, -.052)]; [tube('ss', [SA + [x * .4, -.0, -.12], SA + [x, -.05, -.18], AX + [x, 0, 0]], .009, 'paint', 10) for x in (.052, -.052)]; tube('yoke', [(-.36, -.12, .40), (0, -.13, .43), (.36, -.12, .40)], .018, 'paint', 14); T('stem', (0, -.10, .43), (0, -.20, .90), .018); T('post', SA, SA + [0, -.022, .075], .013, 'chrome')
    G = []
    for s in np.linspace(0, 1, 18): w = .018 + .105 * step(.35, .85, s); z = 1.035 - .012 * math.sin(s * math.pi) + .018 * step(.8, 1, s); G.append([(w * k, -.575 - .275 * s, z - .035 * abs(k) ** 2.5 * (1 + s)) for k in np.linspace(-1, 1, 13)])
    sheet('saddle', G, 'leather', .006); [tube('sspring', [(x + .014 * math.cos(t), -.80 + .014 * math.sin(t), .955 + .0085 * t / math.pi * .5 * 2) for t in np.linspace(0, 6 * math.pi, 60)], .0028, 'chrome', 6) for x in (.055, -.055)]; tube('srail', [(.02, -.60, 1.015), (.03, -.72, .965), (.055, -.80, .955), (-.055, -.80, .955), (-.03, -.72, .965), (-.02, -.60, 1.015)], .004, 'chrome', 8)
    tube('hbar', [(-.40, -.40, 1.10), (-.36, -.33, 1.09), (-.33, -.285, 1.075), (.33, -.285, 1.075), (.36, -.33, 1.09), (.40, -.40, 1.10)], .0125, 'chrome', 12, smooth=60); tube('grip', [(.385, -.375, 1.098), (.415, -.44, 1.105)], .017, 'rubber', 14, mirror=True); lathe('bell', [(.028, 0), (.026, .012), (.016, .022), (0, .025)], 'chrome', (.27, -.288, 1.09), 28, 'z'); tube('brake', [(-.10, -.30, 1.02), (-.10, -.40, 1.05), (-.10, -.47, 1.04)], .006, 'chrome', 8); tube('brod', [(-.10, -.30, 1.02), (-.06, -.45, .45), (-.055, -.80, .40)], .004, 'steel', 6)
    # chain and pedals (right-hand side = -x)
    cx = -.062; r1, r2 = .088, .038; lathe('ring', [(.0885, .002), (.088, -.002), (.076, -.002), (.076, .002), (.0885, .002)], 'chrome', (cx, BB[1], BB[2]), 48); [tube('sp', [(cx, BB[1], BB[2]), (cx, BB[1] + .08 * math.cos(t), BB[2] + .08 * math.sin(t))], .0045, 'chrome', 6) for t in np.arange(5) * 2 * math.pi / 5]; lathe('cog', [(r2, .002), (r2, -.002), (0, -.002)], 'steel', (cx, RS, R), 24)
    t1 = [(cx, BB[1] + r1 * math.cos(t), BB[2] + r1 * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, 16)]; t2 = [(cx, RS + r2 * math.cos(t), R + r2 * math.sin(t)) for t in np.linspace(math.pi / 2, 3 * math.pi / 2, 10)]; ch = curve(A(t1 + t2), 2, True) if False else A(t1 + t2); pts = []
    for i in range(len(ch)): a, b = ch[i], ch[(i + 1) % len(ch)]; m = max(1, int(np.linalg.norm(b - a) / .0127)); pts += [a + (b - a) * j / m for j in range(m)]
    tube('chain', pts, [.0038 if i % 2 else .0055 for i in range(len(pts))], 'steel', 6, closed=True); box('guard', (cx - .012, RS + .10, BB[2] + .055), (cx - .009, BB[1] + .02, BB[2] + .115), 'yellow', .001)
    for sd, a in ((-1, -35), (1, 145)):
        t = math.radians(a); e = A([sd * .085, BB[1] + .165 * math.cos(t), BB[2] + .165 * math.sin(t)]); tube('crank', [(sd * .078, BB[1], BB[2]), e], [.012, .009], 'chrome', 10); x0, x1 = sorted((e[0] + sd * .01, e[0] + sd * .105)); [box('ped', (x0, e[1] + d - .011, e[2] - .012), (x1, e[1] + d + .011, e[2] + .012), 'rubber', .005) for d in (-.034, .034)]; tube('pax', [e, e + [sd * .108, 0, 0]], .006, 'chrome', 8)
    tube('bbs', [(-.085, BB[1], BB[2]), (.085, BB[1], BB[2])], .014, 'dark', 14)
    guard('gr', (0, RS, R), R + .025, .075, 20, 200, 'blue'); [guard('grl', (d, RS, R), R + .037, .006, 22, 198, 'yellow', False, .001) for d in (-.02, .02)]; [tube('gst', [(x, RS, R), (x * .72, RS + (R + .02) * math.cos(t), R + (R + .02) * math.sin(t))], .0035, 'chrome', 6) for x in (.052, -.052) for t in (math.radians(120), math.radians(185))]
    t = math.radians(200); q = A([0, RS + (R + .025) * math.cos(t), R + (R + .025) * math.sin(t)]); sheet('flap', [[(x, q[1] - .008 - .03 * k, q[2] + .01 - .13 * k) for x in (-.055 - .012 * k, .055 + .012 * k)] for k in np.linspace(0, 1, 4)], 'rubber', .003); lathe('refl', [(0, .012), (.024, .008), (.026, 0)], 'red', (0, q[1] - .03 + .0, R + .20 - .03), 24, 's', side=-1)
    lathe('lamp', [(.0, .035), (.028, .030), (.042, .012), (.044, .0), (.036, -.035), (.012, -.055), (0, -.056)], 'chrome', (.47, .92, .56) if False else (.455, 1.075, .55), 28, 's', mirror=True)
    from driver import rider; rider('becak')
