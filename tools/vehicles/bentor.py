# Bentor: the motor becak of Gorontalo. Passengers sit in front between two wheels, the back half of a motorbike pushes
import motor; from kit import *; from becak import guard
from mathutils import Matrix
D = -.60
def build(paint=(.05, .22, .62)):
    motor.build(paint); drop = set('forkl forku axn fguard gstay tf rf rfcap hf df crown platef'.split())
    for o in list(bpy.data.objects):
        n = o.name.split('.')[0]
        if n in drop or (o.type == 'FONT' and -o.location.y > .3): bpy.data.objects.remove(o); continue
        o.matrix_world = Matrix.Translation((0, -D, 0)) @ o.matrix_world
    bpy.context.view_layer.update(); mat('stripe', (.95, .74, .10), .3, 0, .8); mat('white3', (.93, .93, .91), .3, 0, .8); mat('vinyl', (.60, .09, .07), .42, bump=(500, .3)); mat('vinylw', (.88, .85, .78), .45); mat('floorm', (.10, .10, .105), .8); mat('canvas', (.80, .78, .72), .75); mat('green', (.07, .42, .22), .4, 0, .6)
    # tub: one sheet that runs from the back round the front, cut low at the sides for getting in
    W, S1 = .515, 1.26
    def plan(u):      # 0..1 from the left back corner round the nose to the right back corner
        L = .86; c = .5 * math.pi * .5 * (W + .40); T = 2 * L + 2 * c; d = u * T
        if d < L: return W, -.02 + d
        if d > T - L: return -W, -.02 + (T - d)
        t = (d - L) / (2 * c) * math.pi; e = .62; return W * np.sign(math.cos(t)) * abs(math.cos(t)) ** e, .84 + (S1 - .84) * abs(math.sin(t)) ** e
    top = spl([-.06, .06, .20, .36, .50, .66, .80, .95, 1.10, 1.30], [1.30, 1.24, 1.00, .80, .60, .565, .66, .86, .955, .985]); bot = spl([-.1, .3, .7, .9, 1.1, 1.3], [.40, .385, .37, .37, .39, .42]); UU = np.linspace(0, 1, 141); bul = lambda z: 1 + .045 * math.sin(min(1, max(0, (z - .38) / .6)) * math.pi) - .05 * (1 - min(1, max(0, (z - .37) / .14))) ** 2
    def P(u, v, o=0): x, s = plan(u); a, b = float(bot(s)), float(top(s)); z = a + (b - a) * v; k = bul(z) + o; return (x * k, .5 + (s - .5) * (k if s > .5 else 1), z)
    sheet('tub', [[P(u, v) for v in np.linspace(0, 1, 15)] for u in UU], 'paint', .012); tube('tubt', [P(u, 1) for u in UU], .013, 'chrome', 10); tube('tubb', [P(u, 0) for u in UU], .013, 'dark', 8); sheet('tubi', [[A(P(u, v, -.035)) for v in np.linspace(.02, .98, 6)] for u in UU[::2]], 'canvas')
    def band(n, a, b, m, o=.0045, u0=0, u1=1, f=None):      # stripes that follow the skin at a height between a and b
        G = []
        for u in np.linspace(u0, u1, 121):
            x, s = plan(u); lo, hi = float(bot(s)), float(top(s)); w = f(u, s) if f else 0; za, zb = min(a + w, hi - .012), min(b + w, hi - .010)
            G.append([(x * (bul(z) + o / W), .5 + (s - .5) * ((bul(z) + o / W) if s > .5 else 1), z) for z in np.linspace(za, max(zb, za + .0005), 4)])
        sheet(n, G, m)
    wave = lambda u, s: .05 * math.sin((s - .1) * 5.0) + .12 * step(.45, -.02, s); band('band', .455, .515, 'stripe', f=wave); band('band2', .530, .546, 'white3', f=wave); band('band3', .420, .440, 'white3', f=wave)
    band('band', .905, .935, 'stripe', u0=.36, u1=.64)
    box('floor', (-.47, .0, .385), (.47, 1.17, .405), 'floorm', .004); [box('rib', (-.45, s, .404), (.45, s + .016, .412), 'steel', .003) for s in np.arange(.62, 1.12, .09)]
    # bench, back, arm rests
    box('seatb', (-.49, .06, .40), (.49, .50, .62), 'canvas', .02); box('seat2', (-.495, .06, .615), (.495, .535, .725), 'vinyl', .045, seg=5); box('back2', (-.485, .005, .72), (.485, .110, 1.245), 'vinyl', .045, seg=5, rot=('x', 9), at=(0, .06, .72))
    for x in np.linspace(-.36, .36, 5): box('pip', (x - .004, .535 - .004, .635), (x + .004, .542, .708), 'vinylw', .002); box('pip', (x - .004, .108, .78), (x + .004, .1145, 1.20), 'vinylw', .002, rot=('x', 9), at=(0, .06, .72))
    # nose: grille of chrome bars, two round lamps, four corner lamps, bumper, name board
    front = lambda x, z, o=0: (x, next((P(u, 0)[1] for u in np.linspace(.5, .3, 60) if plan(u)[0] * bul(z) >= abs(x)), S1) * 1.0, z)
    def fs(x, z): 
        for u in np.linspace(.5, .2, 200):
            q = plan(u); k = bul(z)
            if q[0] * k >= abs(x): return .5 + (q[1] - .5) * k
        return 1.0
    for z in (.60, .645, .69, .735): tube('gb', [(x, fs(x, z) + .012, z) for x in np.linspace(-.17, .17, 9)], .0085, 'chrome', 8)
    box('gbk', (-.19, fs(0, .66) - .01, .575), (.19, fs(0, .66) + .006, .76), 'black', .004)
    for sx in (1, -1):
        s = fs(.325, .67) + .010; lathe('hlb', [(0, -.055), (.050, -.052), (.080, -.010), (.088, .018), (.088, .030)], 'chrome', (.325 * sx, s, .67), 36, 's'); lathe('hlr', [(.088, .022), (.094, .030), (.090, .040), (.080, .038)], 'chrome', (.325 * sx, s, .67), 36, 's'); lathe('hlg', [(0, .050), (.045, .045), (.081, .032)], 'clear', (.325 * sx, s, .67), 32, 's'); lathe('hlx', [(0, .012), (.016, .008), (.020, -.010)], 'bulb', (.325 * sx, s, .67), 16, 's'); lathe('hlm', [(.080, .028), (.055, -.018), (.02, -.034), (0, -.036)], 'silver', (.325 * sx, s, .67), 32, 's')
        for x, z, m in ((.435, .865, 'amber'), (.235, .845, 'amber')): s = fs(x, z); lathe('ind', [(0, .030), (.018, .026), (.027, .012), (.030, 0)], m, (x * sx, s, z), 20, 's'); lathe('indr', [(.030, .010), (.036, .006), (.036, -.006)], 'chrome', (x * sx, s, z), 20, 's')
        lathe('fog', [(0, .036), (.026, .032), (.040, .016)], 'clear', (.20 * sx, 1.345, .515), 24, 's'); lathe('fogr', [(.040, .016), (.045, .010), (.040, -.020), (0, -.034)], 'chrome', (.20 * sx, 1.345, .515), 24, 's'); lathe('fogx', [(0, .014), (.012, .008), (.014, -.004)], 'bulb', (.20 * sx, 1.345, .515), 12, 's')
    tube('bump', [(-.50, 1.00, .455), (-.43, 1.25, .455), (-.25, 1.345, .455), (.25, 1.345, .455), (.43, 1.25, .455), (.50, 1.00, .455)], .019, 'chrome', 12, smooth=50); tube('bump2', [(-.30, 1.33, .455), (-.30, 1.36, .57), (.30, 1.36, .57), (.30, 1.33, .455)], .011, 'chrome', 10, smooth=40)
    text('nm', 'BENTOR', .092, 'stripe', (0, fs(0, .855) + .009, .855), (88, 0, 0), .003, FONT); box('plateb', (-.105, 1.368, .478), (.105, 1.374, .548), 'plate', .003); text('pt', 'DM 1945 GT', .040, 'black', (0, 1.3745, .513), (90, 0, 0), .0005, FONT)
    for sx in (1, -1): text('nm2', 'Putra Gorontalo', .066, 'white3', ((W * bul(.60) + .012) * sx, .205 if sx > 0 else .205, .690), (90, 0, 90 * sx), .001, FONT)
    # windscreen and roof frame
    wt, wb = 1.66, .985; Q = lambda x, z: 1.235 - (z - wb) * .33 - .55 * (x * .9) ** 2; sheet('ws', [[(x * (1 - .06 * (z - wb) / .7), Q(x, z), z) for z in np.linspace(wb + .02, wt, 5)] for x in np.linspace(-.42, .42, 13)], 'glass')
    fr = [(-.43, Q(.43, wb) - .01, wb - .06), (-.43, Q(.43, wb), wb)] + [(-.43 + .02 * t, Q(.42, wb + (wt - wb) * t), wb + (wt - wb) * t) for t in (.5, 1)]; tube('wsf', fr + [(x, Q(x, wt + .01), wt + .01) for x in (-.3, 0, .3)] + [(-p[0], p[1], p[2]) for p in fr[::-1]], .0125, 'chrome', 10, smooth=70); tube('wsb', [(x, Q(x, wb + .01), wb + .01) for x in np.linspace(-.42, .42, 9)], .009, 'chrome', 8)
    tube('wiper', [(.02, Q(0, wb) + .012, wb + .01), (.16, Q(.16, 1.30) + .010, 1.30)], .0045, 'black', 6)
    e0, e1, RX = -1.30, 1.28, .60; rf = lambda s, x: 1.795 + .075 * (1 - abs(x / RX) ** 2.6) - .05 * step(.85, 1.28, s) ** 1.5 - .035 * step(-.9, -1.3, s) ** 1.5; wd = lambda s: RX * (1 - .10 * step(.95, 1.28, s) ** 2 - .10 * step(-1.0, -1.30, s) ** 2); ss = np.linspace(e0, e1, 30); T = np.linspace(-1, 1, 19)
    sheet('roof', [[(t * wd(s), s, rf(s, t * RX)) for t in T] for s in ss], 'paint', .012); sheet('roofi', [[(t * wd(s) * .985, s, rf(s, t * RX) - .012) for t in T] for s in ss], 'canvas'); rim = [(wd(s), s, rf(s, RX)) for s in ss] + [(t * wd(e1), e1, rf(e1, t * RX)) for t in T[::-1][1:-1]] + [(-wd(s), s, rf(s, RX)) for s in ss[::-1]] + [(t * wd(e0), e0, rf(e0, t * RX)) for t in T[1:-1]]; tube('roofe', rim, .012, 'chrome', 8, closed=True)
    vis = [[(t * wd(e1) * .97, e1 + .004 + .05 * k, rf(e1, t * RX) - .008 - (.115 - .035 * abs(t)) * k) for t in T] for k in np.linspace(0, 1, 4)]; sheet('visor', vis, 'stripe', .004); text('nm', 'NUSA KIRANA', .058, 'livt', (0, e1 + .046, 1.755), (68, 0, 0), .0012, FONT) if mat('livt', (.04, .10, .30), .4) else 0
    for k in range(29):      # tassels along the sides of the roof
        s = e0 + .12 + k * (e1 - e0 - .24) / 28; m = ('stripe', 'white3', 'vinyl')[k % 3]; lathe('fringe', [(0, 0), (.005, -.002), (.013, -.045), (0, -.050)], m, (wd(s) - .002, s, rf(s, RX) - .012), 7, 'z', mirror=True)
    for sx in (1, -1):
        tube('post', [(.505 * sx, .0, .52), (.515 * sx, -.01, 1.25), (.535 * sx, -.03, 1.795)], .0145, 'chrome', 12, smooth=20); tube('post', [(.415 * sx, Q(.41, wt), wt), (.45 * sx, .97, 1.735), (.53 * sx, .80, 1.785)], .0125, 'chrome', 10, smooth=16); tube('post', [(.12 * sx, -1.46, .925), (.30 * sx, -1.42, 1.20), (.46 * sx, -1.22, 1.62), (.50 * sx, -1.14, 1.775)], .0125, 'chrome', 10, smooth=24)
        tube('rrail', [(.535 * sx, -.03, 1.783), (.535 * sx, -.6, 1.79), (.50 * sx, -1.16, 1.775)], .011, 'chrome', 8, smooth=16); tube('rrail', [(.535 * sx, -.03, 1.783), (.535 * sx, .4, 1.79), (.525 * sx, .84, 1.78)], .011, 'chrome', 8, smooth=16); tube('hand', [(.505 * sx, .02, 1.02), (.515 * sx, .20, 1.05), (.525 * sx, .38, .86)], .011, 'chrome', 8, smooth=16)
        # wheels: guards, springs, stub axles
        X = .612; guard('guard2', (X * sx, .60, .285), .315, .125, -8, 176, 'paint', crown=.016); guard('guardt', (X * sx, .60, .285), .3235, .012, -6, 174, 'stripe', crown=.001); sheet('spring', [[(x * sx, .60 + .30 * t, .275 + .085 * t * t - .010 * q) for x in (.42, .465)] for q in (0,) for t in np.linspace(-1, 1, 12)], 'dark', .016); tube('stub', [(.40 * sx, .60, .285), (.60 * sx, .60, .285)], .020, 'dark', 12); [tube('gs', [(.50 * sx, s, .46), (X * sx, s, .285 + math.sqrt(max(0, .315 ** 2 - (s - .60) ** 2)))], .008, 'dark', 6) for s in (.42, .78)]
    tube('axle', [(-.55, .60, .270), (.55, .60, .270)], .018, 'dark', 12); [box('chass', (x - .025, -.55, .315), (x + .025, 1.15, .365), 'dark', .008) for x in (-.26, .26)]; box('chassx', (-.30, -.60, .31), (.30, -.55, .37), 'dark', .008); tube('chassy', [(-.26, -.56, .34), (-.07, -.68, .37)], .018, 'dark', 10, mirror=True); [box('chassx', (-.52, s - .02, .345), (.52, s + .02, .385), 'dark', .006) for s in (.05, .60, 1.08)]
    for sx in (1, -1):
        c = (.612 * sx, .60, .285); tyre('tyf', c, .285, .082, .205, 96, side=sx, m='tyre'); lathe('huf', [(0, .040), (.030, .038), (.040, .028), (.042, -.03), (0, -.035)], 'chrome', c, 24, 'x', side=sx)
    alloy('rif', (.612, .60, .285), .209, .060, 'grey', True, 5, .0036)
    # loud speakers under the roof: a bentor is never quiet
    for sx in (1, -1): box('spk', (.27 * sx - .09, -.16, 1.62), (.27 * sx + .09, -.03, 1.77), 'black', .012); lathe('spkc', [(0, -.012), (.02, -.010), (.055, .004), (.062, .010), (.066, .004)], 'grey', (.27 * sx, -.03, 1.695), 28, 's')
