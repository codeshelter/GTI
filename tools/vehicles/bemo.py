# Bemo: the three-wheeled 1960s minibus. Rounded nose on one front wheel, passenger box behind
from kit import *; from car import plate
def build(low=(.06, .30, .58), up=(.90, .87, .76)):
    mat('paint', low, .34, .0, .9, dirt=.22); mat('paint2', up, .36, .0, .9, dirt=.16); mat('vinyl', (.50, .06, .05), .42, bump=(500, .3)); mat('cream', (.80, .76, .64), .5, dirt=.15); FA, RA, WR = 1.03, -.92, .238
    ncen = spl([.24, .33, .5, .68, .82, .92, 1.02], [1.27, 1.35, 1.43, 1.455, 1.42, 1.34, 1.18]); W = spl([.24, .4, .6, .84, 1.0], [.545, .585, .605, .61, .585]); gw = spl([.85, 1.0, 1.2, 1.40, 1.5], [.602, .592, .565, .525, .49])
    ns = lambda ax, z: ncen(z) - .10 * (ax / .6) ** 2 - .17 * (ax / .6) ** 5
    def nose(x, s, z):
        ax = np.abs(x); b = rmax(rmax(ax - W(z), z - .97 + .02 * (ax / .6) ** 2, .07), rmax((s - ns(ax, z)) * .9, .0 - s, .01), .11); b = rmax(b, .27 + .03 * step(.3, .9, s) - z, .03)
        pod = rmax(np.hypot(ax - .395, z - .665) - .108 - .10 * np.clip(1.36 - s, 0, .5), s - 1.405, .025); return rmin(b, rmax(pod, 1.15 - s, .02), .035)
    wsS = lambda ax, z: 1.225 - (z - .95) * .50 - .05 * (ax / .55) ** 2 - .10 * step(.35, .62, ax) ** 2
    def cab(x, s, z): ax = np.abs(x); return rmax(rmax(rmax(ax - gw(z), z - 1.435 + .035 * (ax / .5) ** 2 + .02 * step(.6, 1.1, s), .07), rmax((s - wsS(ax, z)) * .89, .0 - s, .01), .055), .84 - z, .02)
    f = lambda x, s, z: rmin(nose(x, s, z), cab(x, s, z), .02); B = solid(f, (-.02, -.03, .22), (.70, 1.50, 1.48), .010).cut(lambda x, s, z: x)[0]
    B, _ = B.cut(lambda x, s, z: np.where(z < .5, np.maximum(np.maximum(x - .14, z - .43), .72 - s), 1.0)); walls('wheelwell', B.skirt(.10, lambda x, s, z: (x < .15) & (z < .44) & (s > .71), A([0, 0, 1])), 'black')
    # windscreen, door window
    w = lambda x, s, z: np.where(s > .9, poly(x, z, [(-.8, .995), (.485, .995), (.430, 1.335), (.32, 1.350), (-.8, 1.355)], .05), 1.0); B, g = B.cut(w); r, g = g.cut(lambda x, s, z: w(x, s, z) + .018); skin('wsr', r.off(.003), 'rubber'); walls('wsw', r.off(.003).skirt(.012), 'rubber'); skin('ws', g.off(-.004), 'glass')
    dw = lambda x, s, z: np.where(x > .4, poly(s, z, [(.93, .985), (.80, 1.300), (.18, 1.325), (.155, .985)], .045), 1.0); B, g = B.cut(dw); r, g = g.cut(lambda x, s, z: np.maximum(dw(x, s, z) + .014, -np.abs(s - .52) + .008)); skin('dwr', r.off(.002), 'chrome'); walls('dww', r.off(.002).skirt(.012), 'chrome'); skin('dg', g.off(-.006), 'glass')
    # lamps
    B, _ = B.cut(lambda x, s, z: np.where(s > 1.1, np.hypot(x - .395, z - .665) - .087, 1.0))
    for sx in (1, -1):
        q = (.395 * sx, 1.400, .665); lathe('hring', [(.082, .002), (.086, .016), (.096, .020), (.106, .010), (.109, -.012)], 'chrome', q, 56, 's'); lathe('hlens', [(.084, .008), (.070, .024), (.045, .034), (.02, .038), (0, .039)], 'clear', q, 48, 's'); lathe('hbowl', [(.084, .006), (.070, -.02), (.04, -.045), (0, -.052)], 'silver', q, 48, 's'); lathe('hbulb', [(0, .0), (.012, -.004), (.014, -.045)], 'bulb', q, 16, 's')
        for k in range(-3, 4): h = math.sqrt(max(0, .078 ** 2 - (k * .022) ** 2)); tube('flute', [(q[0] + k * .022, q[1] + .010 + .026 * (1 - (abs(t) / .08) ** 2) * (1 - (k / 4) ** 2), .665 + t) for t in np.linspace(-h, h, 7)], .0016, 'clear', 6)
        s = front_of(f, .45, .475); lathe('ind', [(.030, 0), (.029, .012), (.018, .022), (0, .025)], 'amber', (.45 * sx, s - .004, .475), 32, 's'); lathe('indr', [(.038, -.01), (.037, .006), (.030, .006)], 'chrome', (.45 * sx, s - .004, .475), 32, 's')
    # two-tone paint with a bright strip that dips to the nose
    zc = lambda x, s: .845 - .095 * step(.55, .0, x) * step(1.0, 1.25, s); B, st = B.cut(lambda x, s, z: np.abs(z - zc(x, s)) - .008); st = st.off(.006); skin('strip', st, 'chrome'); walls('stripw', st.skirt(.008), 'chrome')
    slots = lambda x, s, z: np.where(s > 1.1, np.minimum.reduce([poly(x, z, [(-1, q - .010), (.20 - k * .012, q - .010), (.20 - k * .012, q + .010), (-1, q + .010)], .008) for k, q in enumerate((.60, .565, .53, .495, .46))]), 1.0); B, g = B.cut(slots); walls('slotw', B.skirt(.02, lambda x, s, z: (x < .22) & (z > .44) & (z < .615) & (s > 1.2)), 'dark'); skin('slotb', g.off(-.02), 'black')
    door = lambda x, s, z: np.where((x > .4), np.minimum(line(s, z, [(.955, .35), (.965, .6), (.985, .84), (.96, .965), (.815, 1.345)]), np.minimum(line(s, z, [(.955, .35), (.115, .35)]), line(s, z, [(.115, .35), (.115, 1.36), (.815, 1.345)]))), 1.0); B = B.cut(lambda x, s, z: door(x, s, z) - .0028)[0]; walls('gaps', B.skirt(.018, lambda x, s, z: (x > .45) & (s > .10) & (s < 1.0) & (z > .34) & (np.abs(door(x, s, z)) < .006)), 'black')
    u, l = B.cut(lambda x, s, z: z - zc(x, s)); skin('up', u, 'paint2'); skin('low', l, 'paint'); inn = B.off(-.016).flip().cut(lambda x, s, z: z - .45)[0]; put('inner', inn.V, inn.F, 'cream', -inn.normals(), mirror=True)
    # passenger box
    def bx(x, s, z): ax = np.abs(x); return rmax(rmax(ax - .640 + .10 * np.clip(z - .95, 0, 1) ** 1.6, z - 1.475 + .05 * (ax / .6) ** 2, .10), rmax(rmax(s + .045, -1.50 - s + .02 * (z > 9), .01), .40 - z, .02), .035)
    X = solid(bx, (-.02, -1.54, .36), (.68, 0, 1.52), .012).cut(lambda x, s, z: x)[0]; X, _ = X.cut(lambda x, s, z: np.where(x > .35, np.hypot(s - RA, z - WR) - .300, 1.0)); walls('xarch', X.skirt(.20, lambda x, s, z: (x > .35) & (np.hypot(s - RA, z - WR) < .303), A([-1, 0, 0])), 'black')
    wn = lambda x, s, z: np.where(x > .4, np.minimum(poly(s, z, [(-.13, .93), (-.13, 1.29), (-.71, 1.29), (-.71, .93)], .05), poly(s, z, [(-.80, .93), (-.80, 1.29), (-1.38, 1.29), (-1.38, .93)], .05)), 1.0); X, g = X.cut(wn); r, g = g.cut(lambda x, s, z: wn(x, s, z) + .013); skin('xwr', r.off(.003), 'rubber'); walls('xww', r.off(.003).skirt(.03), 'rubber'); half = g.cut(lambda x, s, z: np.where(s > -.76, s + .43, s + 1.10))[0]; skin('xg', half.off(-.012), 'glass'); 
    for s0 in (-.43, -1.10): box('xbar', (.590, s0 - .009, .935), (.606, s0 + .009, 1.285), 'chrome', .004, True, taper=lambda V: V - A([1, 0, 0]) * (np.clip(V[:, 2:3] - .95, 0, 1) ** 1.6 * .10) + A([.018, 0, 0]))
    op = lambda x, s, z: np.where(s < -1.3, poly(x, z, [(-.8, .485), (.47, .485), (.43, 1.36), (-.8, 1.37)], .07), 1.0); X, _ = X.cut(op); rim = X.cut(lambda x, s, z: op(x, s, z) - .014)[1]; skin('opr', rim.off(.004), 'rubber'); walls('oprw', rim.off(.004).skirt(.03), 'rubber')
    zb = .845; X, st = X.cut(lambda x, s, z: np.where((x > .3), np.abs(z - zb) - .008, 1.0)); st = st.off(.006); skin('xst', st, 'chrome'); walls('xstw', st.skirt(.008), 'chrome')
    for q in (.56, .64, .72): r = X.cut(lambda x, s, z: np.where((x > .5) & (s < -.10) & (s > -1.45), np.maximum(np.abs(z - q) - .010, .315 - np.hypot(s - RA, z - WR)), 1.0))[1]; skin('rib', r.off(.007), 'paint'); walls('ribw', r.off(.007).skirt(.010), 'paint')
    u, l = X.cut(lambda x, s, z: z - zb); skin('xu', u, 'paint2'); skin('xl', l, 'paint'); inn = X.off(-.022).flip(); put('xin', inn.V, inn.F, 'cream', -inn.normals(), mirror=True)
    box('xfloor', (-.60, -1.47, .43), (.60, -.08, .47), 'plastic', .01)
    for sx in (1, -1): a, b = sorted((.26 * sx, .59 * sx)); box('bench', (a, -1.42, .70), (b, -.12, .79), 'vinyl', .03); box('benchb', (a, -1.40, .47), (b, -.14, .70), 'paint', .01); a, b = sorted((.555 * sx, .600 * sx)); box('bback', (a, -1.40, .80), (b, -.14, .915), 'vinyl', .02)
    tube('grab', [(.30, -.12, 1.36), (.30, -1.42, 1.36)], .011, 'chrome', 10, mirror=True); tube('hang', [(.505, -1.512, .60), (.515, -1.545, .64), (.505, -1.545, 1.2), (.50, -1.51, 1.24)], .010, 'chrome', 10, mirror=True, smooth=30)
    box('step', (-.44, -1.63, .36), (.44, -1.48, .385), 'steel', .008); tube('rbump', [(.58, -1.40, .40), (.60, -1.54, .41), (.50, -1.575, .41), (0, -1.58, .41), (-.50, -1.575, .41), (-.60, -1.54, .41), (-.58, -1.40, .40)], .019, 'chrome', 12, smooth=60)
    for sx in (1, -1):
        for z0, m in ((.60, 'red'), (.69, 'amber')): lathe('tl', [(.034, 0), (.033, .012), (.02, .022), (0, .025)], m, (.555 * sx, -1.500, z0), 32, 's', side=-1); lathe('tlr', [(.042, -.004), (.041, .008), (.034, .008)], 'chrome', (.555 * sx, -1.500, z0), 32, 's', side=-1)
    # bumper, mirrors, wiper, handle
    P = [(x, front_of(f, x, .345) + .05, .335) for x in (-.50, -.40, -.2, 0, .2, .40, .50)]; tube('bump', [(-.57, .98, .34)] + P + [(.57, .98, .34)], .021, 'chrome', 14, smooth=70)
    for x in (-.25, .25): tube('bst', [(x, front_of(f, x, .345) - .03, .345), (x, front_of(f, x, .345) + .05, .335)], .012, 'steel', 8)
    tube('mst', [(.585, .90, .95), (.66, .97, 1.02), (.705, .98, 1.10)], .006, 'chrome', 8, mirror=True, smooth=16); lathe('mir', [(0, .022), (.04, .018), (.062, .004), (.064, -.004), (.060, -.004)], 'chrome', (.71, .985, 1.14), 36, 's', mirror=True); lathe('mirg', [(.060, -.004), (0, -.003)], 'silver', (.71, .985, 1.14), 36, 's', mirror=True)
    for x in (.10, -.32): tube('wip', [(x, wsS(abs(x), .985) + .022, .975), (x + .02, wsS(abs(x), 1.05) + .020, 1.05), (x + .10, wsS(abs(x) + .05, 1.24) + .014, 1.24)], .005, 'black', 8)
    hx = float(W(.79)); box('hand', (hx + .012, .17, .782), (hx + .026, .29, .800), 'chrome', .007, True); lathe('handb', [(0, .016), (.018, .014), (.021, 0)], 'chrome', (hx - .003, .185, .791), 24, 'x', mirror=True); lathe('fcap', [(0, .018), (.032, .016), (.036, 0)], 'chrome', (.606, -.055 - 9, .7), 24)
    # wheels: one in front
    tyre('tf', (0, FA, WR), WR, .125, .125, mirror=False); [steelwheel('wf', (0, FA, WR), .125, .10, 'cream', side=sd, holes=6) for sd in (1, -1)]; tube('fork', [(.095, FA, WR), (.095, FA - .24, WR + .10), (.05, FA - .30, .42)], .018, 'dark', 10, mirror=True); tyre('tr', (.545, RA, WR), WR, .125, .125, mirror=True); steelwheel('wr', (.545, RA, WR), .125, .11, 'cream', True, holes=6); tube('axle', [(-.5, RA, WR), (.5, RA, WR)], .03, 'dark'); lathe('diff', [(0, .09), (.07, .06), (.09, 0), (.07, -.06), (0, -.09)], 'dark', (0, RA, WR), 24, 's')
    # cabin
    box('under', (-.50, -1.45, .33), (.50, .70, .40), 'black', .02); box('dash', (-.54, 1.00, .84), (.54, 1.16, .96), 'paint2', .04); box('seatc', (-.52, .06, .56), (.52, .46, .68), 'vinyl', .05, seg=4); box('seatb', (-.52, .01, .66), (.52, .12, 1.08), 'vinyl', .05, seg=4)
    lathe('sw', [(.165 + .010 * math.cos(t), .010 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'dark', (0, 0, 0), 48); o = bpy.context.collection.objects[-1]; o.location = (-.24, -.80, .97); o.rotation_euler = (0, math.radians(38), math.radians(90)); tube('col', [(-.24, .80, .97), (-.24, 1.02, .70)], .014, 'dark')
    box('sign', (-.27, wsS(0, 1.31) + .012, 1.375), (.27, wsS(0, 1.31) + .030, 1.455), 'black', .006); mat('yel', (.98, .80, .12), .4); text('st', 'MANGGARAI', .062, 'yel', (0, wsS(0, 1.31) + .0312, 1.414), (90, 0, 0), .0004, FONT); plate(0, front_of(f, 0, .39) + .006, .405, txt='B 1967 NKR') if False else None; plate(.0, -1.502, .438, back=True, txt='B 1967 NKR'); s = front_of(f, 0, .40); box('pb', (-.17, s + .008, .372), (.17, s + .018, .440), 'black', .004); text('pt', 'B 1967 NKR', .052, 'white', (0, s + .0185, .406), (90, 0, 0), .0004, FONT)
    text('no', 'BEMO 07', .085, 'white', (.6435, -.76 + 9, .77), (90, 0, 90), .0004, FONT)
    from driver import rider; rider('bemo')
