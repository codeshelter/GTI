# Four-door saloon of our own design, dressed as the blue taxi or the police patrol car
from kit import *; from car import plate, seat
def build(kind='taxi'):
    cop = kind == 'police'; mat('paint', (.93, .93, .93) if cop else (.10, .42, .80), .24, .0 if cop else .3, 1.0, dirt=.10)
    if cop: mat('livery', (.03, .10, .34), .26, 0, 1.0); mat('gold', (.86, .62, .12), .35)
    else: mat('livery', (.93, .93, .92), .28, 0, 1.0); mat('sign', (1, .93, .70), .4, emit=1.2)
    FA, RA, WR = 1.36, -1.34, .318
    top = spl([-2.3, -2.1, -1.7, -1.3, 0, 1.0, 1.15, 1.6, 1.95, 2.12, 2.25], [1.00, 1.045, 1.055, 1.04, 1.0, .985, .975, .905, .815, .74, .65]); front = spl([.12, .22, .34, .5, .64, .76, .88, 1.0], [2.09, 2.17, 2.215, 2.225, 2.205, 2.14, 2.03, 1.85]); back = spl([.12, .22, .38, .55, .70, .85, .98, 1.08], [-2.10, -2.17, -2.205, -2.21, -2.20, -2.18, -2.175, -2.15])
    side = spl([.14, .22, .32, .45, .58, .70, .82, .92, 1.02, 1.10], [.80, .828, .838, .834, .848, .862, .862, .842, .815, .79]); taper = spl([-2.25, -1.7, -1.0, 0, 1.0, 1.6, 2.0, 2.25], [-.075, -.022, 0, 0, -.004, -.024, -.062, -.095])
    roof = spl([-1.6, -1.1, -.7, -.3, .1, .5, .9], [1.33, 1.418, 1.452, 1.462, 1.45, 1.405, 1.33]); gside = spl([.90, 1.0, 1.15, 1.30, 1.42, 1.5], [.825, .800, .745, .682, .625, .58]); gt = spl([-1.9, -1.2, -.4, .5, 1.2], [-.09, -.025, 0, -.006, -.06])
    def flare(s, z):
        k = 0
        for a in (FA, RA): d = np.hypot(s - a, z - WR); k = k + .018 * step(.46, .38, d) * step(.05, .3, z)
        return k
    def low(x, s, z):
        ax = np.abs(x); zc = .80 + .055 * (.9 - s) / 2.8; W = side(z) + taper(s) + flare(s, z) + .009 * np.exp(-((z - zc) / .018) ** 2) * step(-2.1, -1.5, s) * step(1.95, 1.2, s) - .014 * np.exp(-((z - .33 - .05 * (.9 - s) / 1.8) / .07) ** 2) * step(-1.0, -.7, s) * step(1.0, .7, s)
        f = ax - W; q = z - (top(s) - .045 * (ax / .8) ** 2.4 * step(.9, 1.4, s) - .035 * (ax / .8) ** 3 * step(-1.2, -1.7, s) + .015 * step(.30, .55, ax) * step(1.10, 1.4, s) * step(.75, .6, ax) * step(2.1, 1.8, s)); fr = s - (front(z) - .10 * (ax / .7) ** 2.2 - .17 * step(.55, .86, ax) ** 1.5); bk = -s + (back(z) + .035 * (ax / .7) ** 2.5 + .07 * step(.55, .86, ax))
        return rmax(rmax(rmax(f, q, .035), rmax(fr, bk, .01), .075), (.165 + .03 * step(1.5, 2.1, s) + .05 * step(-1.6, -2.1, s)) - z, .03)
    ws = lambda z: 1.10 - (z - .98) * 1.58 - .20 * np.clip(z - 1.30, 0, 1) ** 1.5; tg = lambda z: -1.62 + (z - 1.0) * 1.62 + .30 * np.clip(z - 1.33, 0, 1) ** 1.5
    def gh(x, s, z):
        ax = np.abs(x); f = ax - gside(z) - gt(s); q = z - (roof(s) - .05 * (ax / .6) ** 2.2); fr = (s - (ws(z) - .09 * (ax / .7) ** 2.2 - .10 * step(.42, .82, ax) ** 2)) * .535; bk = (-s + (tg(z) + .05 * (ax / .7) ** 2.2 + .08 * step(.42, .8, ax))) * .525
        return rmax(rmax(rmax(f, q, .07), rmax(fr, bk, .02), .045), .86 - z, .02)
    f = lambda x, s, z: rmin(low(x, s, z), gh(x, s, z), .014)
    B = solid(f, (-.02, -2.32, .10), (.95, 2.32, 1.52), .0125); B, _ = B.cut(lambda x, s, z: x)
    near = lambda s, z: np.minimum(np.hypot(s - FA, z - WR - .005), np.hypot(s - RA, z - WR - .005)); B, _ = B.cut(lambda x, s, z: np.where(x > .45, near(s, z) - .370, 1.0)); walls('liner', B.skirt(.30, lambda x, s, z: (x > .5) & (near(s, z) < .375), A([-1, 0, 0])), 'black')
    # glass
    bt = [(.93, 1.020), (.33, 1.350), (-.42, 1.385), (-.86, 1.345), (-1.30, 1.085), (-1.20, 1.050), (-.5, 1.035), (.5, 1.010)]
    sg = lambda x, s, z: np.where((x > .5) & (z > .95), poly(s, z, bt, .03), 1.0); wsq = lambda x, s, z: np.where(s > .1, poly(x, z, [(-.80, 1.035), (.70, 1.035), (.515, 1.365), (.3, 1.390), (-.8, 1.395)], .04), 1.0); rg = lambda x, s, z: np.where((s < -.7) & (z > 1.06), poly(x, z, [(-.9, 1.09), (.64, 1.09), (.49, 1.35), (.3, 1.375), (-.9, 1.38)], .04), 1.0)
    B, band = B.cut(lambda x, s, z: sg(x, s, z) - .015); pil = lambda x, s, z: np.minimum(np.abs(s + .175 + (z - 1.02) * .16) - .028, np.abs(s + .93 + (z - 1.0) * -.15) - .012); frame, pane = band.cut(lambda x, s, z: np.maximum(sg(x, s, z), -pil(x, s, z))); skin('sidegasket', frame.off(-.001), 'rubber'); skin('sideglass', pane.off(-.005), 'tint')
    B, w1 = B.cut(wsq); fr, g1 = w1.cut(lambda x, s, z: wsq(x, s, z) + .020 + .020 * step(1.11, 1.04, z)); skin('wsedge', fr.off(-.002), 'black'); skin('windscreen', g1.off(-.002), 'glass')
    B, r1 = B.cut(rg); fr, g1 = r1.cut(lambda x, s, z: rg(x, s, z) + .020); skin('rwedge', fr.off(-.002), 'black'); skin('rearglass', g1.off(-.002), 'tint')
    B, ch = B.cut(lambda x, s, z: np.where((x > .5) & (z > .92), np.maximum(np.abs(sg(x, s, z) - .020) - .005, z - 1.075), 1)); skin('belttrim', ch.off(.002), 'chrome')
    # lamps: long clear covers that run into the wings
    hl = lambda x, s, z: np.where(s > 1.3, np.maximum(1.66 + 1.2 * (z - .80) - s, poly(x, z, [(.36, .665), (.62, .640), (.90, .690), (.90, .835), (.78, .815), (.56, .755), (.36, .728)], .016)), 1.0)
    B, L = B.cut(hl); skin('lampcover', L.off(-.001), 'clear'); skin('lampback', L.off(-.05), 'plastic'); walls('lampwall', L.skirt(.055), 'plastic'); d = L.cut(lambda x, s, z: np.where(s > 0, np.maximum(np.abs(hl(x, s, z) + .018) - .0045, z - .735), 1))[1]; skin('drl', d.off(-.018), 'bulb')
    for sx in (1, -1):
        for (x, z, r) in ((.535, .692, .026), (.655, .707, .027)):
            s = front_of(f, x, z) - .040; lathe('proj', [(0, .022), (r * .55, .018), (r * .9, .006), (r, 0)], 'clear', (x * sx, s, z), 28, 's'); lathe('projr', [(r * 1.18, .012), (r * 1.10, .014), (r, .0), (r * .6, -.02), (0, -.028)], 'chrome', (x * sx, s, z), 28, 's')
        lathe('ind', [(0, .012), (.015, .008), (.017, 0)], 'amber', (.755 * sx, front_of(f, .755, .755) - .040, .755), 16, 's')
    # grille and lower intakes
    ug = lambda x, s, z: np.where(s > 1.8, poly(x, z, [(-1, .575), (.27, .575), (.335, .665), (.320, .725), (-1, .745)], .014), 1.0); B, G = B.cut(ug); walls('ugw', G.skirt(.045), 'black'); skin('ugb', G.off(-.045), 'black')
    b1 = G.cut(lambda x, s, z: np.minimum(np.minimum.reduce([np.abs(z - q) for q in (.600, .625, .650, .675, .700, .722)]) - .0045, np.abs(np.abs((x + .055) % .11 - .055)) - .0030))[1]; skin('bars', b1.off(-.010), 'dark'); walls('barsw', b1.off(-.010).skirt(.02), 'dark'); ed = B.cut(lambda x, s, z: ug(x, s, z) - .011)[1]; skin('ugtrim', ed.off(.0035), 'chrome')
    lg = lambda x, s, z: np.where(s > 1.8, poly(x, z, [(-1, .270), (.50, .270), (.58, .320), (.50, .430), (-1, .455)], .02), 1.0); B, G = B.cut(lg); walls('lgw', G.skirt(.06), 'black'); skin('lgb', G.off(-.06), 'black'); m = G.cut(lambda x, s, z: np.minimum.reduce([np.abs(z - q) for q in (.305, .34, .375, .41)]) - .006)[1]; skin('lgm', m.off(-.012), 'dark'); walls('lgmw', m.off(-.012).skirt(.02), 'dark')
    fg = lambda x, s, z: np.where(s > 1.6, poly(x, z, [(.64, .315), (.80, .335), (.80, .455), (.72, .465), (.64, .405)], .018), 1.0); B, G = B.cut(fg); walls('fgw', G.skirt(.05), 'plastic'); skin('fgb', G.off(-.035), 'plastic')
    for sx in (1, -1): q = (.715 * sx, front_of(f, .715, .385) - .030, .385); lathe('fog', [(0, .02), (.024, .016), (.031, .0)], 'clear', q, 28, 's'); lathe('fogr', [(.041, .010), (.035, .016), (.031, .0), (.018, -.02), (0, -.022)], 'chrome', q, 28, 's')
    B, C = B.cut(lambda x, s, z: z - .245 + np.where(np.abs(s) > 1.75, .03, 0)); skin('sill', C.off(-.002), 'plastic')
    # tail lamps wrap round the corner; boot lid, bumper insert, reflectors
    tl = lambda x, s, z: np.where(s < -1.6, np.where(s < -2.02, poly(x, z, [(.44, .845), (.95, .775), (.95, .975), (.44, .955)], .018), poly(s, z, [(-2.4, .775), (-2.0, .790), (-1.80, .905), (-1.90, .960), (-2.4, .975)], .018)), 1.0)
    B, L = B.cut(tl); skin('tailcover', L.off(-.001), 'redglass'); skin('tailback', L.off(-.03), 'silver'); walls('tailw', L.skirt(.03), 'red'); t2 = L.cut(lambda x, s, z: np.abs(tl(x, s, z) + .024) - .008)[1]; skin('tailled', t2.off(-.012), 'red')
    rb = lambda x, s, z: np.where(s < -1.9, poly(x, z, [(-1, .235), (.58, .235), (.64, .30), (.58, .365), (-1, .375)], .02), 1.0); B, G = B.cut(rb); skin('rbi', G.off(-.012), 'plastic'); walls('rbw', G.skirt(.012), 'plastic'); rf = lambda x, s, z: np.where(s < -1.9, poly(x, z, [(.54, .445), (.72, .445), (.72, .475), (.54, .475)], .006), 1.0); B, G = B.cut(rf); skin('refl', G.off(.001), 'red')
    # shut lines
    doors = [[(.92, .25), (.905, .5), (.92, .72), (.955, .88), (1.00, .975), (.97, 1.03)], [(-.175, .25), (-.175, 1.06)], [(-.93, .25)] + [(RA + .445 * math.cos(t), WR + .445 * math.sin(t)) for t in np.linspace(.05, 1.10, 8)] + [(-1.155, .76), (-1.16, 1.06)], [(.92, .25), (-.94, .25)]]
    dl = lambda x, s, z: np.where((x > .55) & (z < 1.05), np.minimum.reduce([line(s, z, p) for p in doors]), 1.0); fuel = lambda x, s, z: np.where(x > .5, np.abs(poly(s, z, [(-1.72, .74), (-1.55, .74), (-1.55, .90), (-1.72, .90)], .03)), 1.0); hood = lambda x, s, z: np.where((z > .70) & (s > .95) & (s < 2.2), line(x, s, [(-.1, 2.065), (.34, 2.05), (.52, 2.0), (.70, 1.86), (.750, 1.6), (.765, 1.06)]), 1.0)
    gate = lambda x, s, z: np.where(s < -1.62, np.where(z > 1.0, np.minimum(np.abs(x - .66 - .02 * (s + 1.6)), 9), np.where(s < -2, line(x, z, [(-.1, .60), (.52, .60), (.56, .66), (.60, .80), (.655, 1.02)]), 1.0)), 1.0); bump = lambda x, s, z: np.where((x > .6) & (s > 1.5), line(s, z, [(1.735, .38), (1.79, .62), (1.86, .68)]), 1.0); bumpr = lambda x, s, z: np.where((x > .6) & (s < -1.5), line(s, z, [(-1.70, .40), (-1.77, .60), (-2.06, .64), (-2.12, .78)]), 1.0)
    for g, w in ((dl, .0026), (fuel, .0018), (hood, .0028), (gate, .0026), (bump, .0016), (bumpr, .0016)): B = B.cut(lambda x, s, z: g(x, s, z) - w)[0]
    walls('gaps', B.skirt(.022, lambda x, s, z: (z > .25) & (z < 1.07)), 'black')
    # colours: the taxi has a white roof, the patrol car a dark sweep along the side and a dark bonnet stripe
    if cop: lv = lambda x, s, z: np.minimum(np.where((x > .45) & (np.abs(s) < 2.6), np.maximum(z - (.66 + .10 * step(.4, -1.9, s)), (.43 + .10 * step(.4, -1.9, s) - .06 * step(1.0, 1.9, s)) - z), 1.0), 1.0)
    else: lv = lambda x, s, z: np.where((z > 1.09), (1.395 - .03 * step(-.3, -.9, s)) - z, 1.0)
    B, V = B.cut(lv); skin('liv', V, 'livery')
    if cop: B, V = B.cut(lambda x, s, z: np.where((x > .45), np.abs(z - (.69 + .10 * step(.4, -1.9, s))) - .009, 1.0)); skin('livg', V, 'gold')
    skin('body', B, 'paint'); al = Skin(np.vstack([B.V, V.V]), np.vstack([B.F, V.F + len(B.V)]), f); inn = B.off(-.024).flip().cut(lambda x, s, z: z - .58)[0]; put('trimin', inn.V, inn.F, 'cabin2', -inn.normals(), mirror=True)
    # handles, mirrors, wipers
    for s0, z0 in ((-.02, .865), (-.99, .885)):
        hx = float(side(z0)) + .002; box('cup', (hx - .012, s0 - .08, z0 - .020), (hx + .004, s0 + .08, z0 + .020), 'dark', .008, True); box('handle', (hx + .012, s0 - .105, z0 - .011), (hx + .030, s0 + .10, z0 + .013), 'paint', .010, True, seg=4)
        for e in (-.09, .085): box('hpost', (hx - .005, s0 + e - .012, z0 - .010), (hx + .022, s0 + e + .012, z0 + .011), 'paint', .006, True)
    mf = lambda x, s, z: rmax(rmax(rmax(np.abs(z - 1.075 - .02 * (x - .93)) - .062, np.abs(x - .945) - .100, .042), (s - (.80 + .05 - 2.6 * (z - 1.075) ** 2 - 2.2 * (x - .93) ** 2)), .03), .735 - s, .012); M = solid(mf, (.81, .70, .98), (1.08, .90, 1.17), .006); M, g = M.cut(lambda x, s, z: np.where(s < .738, poly(x, z, [(.862, 1.032), (1.030, 1.036), (1.028, 1.118), (.872, 1.118)], .03), 1)); skin('mirror', M, 'paint'); skin('mirrorglass', g.off(-.003), 'chrome'); tube('mstalk', [(.775, .80, 1.018), (.84, .79, 1.032), (.90, .78, 1.044)], [.028, .022, .020], 'dark', 12, mirror=True, squash=(1, .6))
    for x0, x1 in ((.58, -.06), (-.05, -.60)):
        P = [(x, float(ws(z) - .09 * (abs(x) / .7) ** 2.2 - .10 * step(.42, .82, abs(x)) ** 2) + .014, z + .004) for x, z in zip(np.linspace(x0, x1, 14), np.linspace(1.048, 1.066, 14))]; tube('wiper', P, .006, 'black', 8, squash=(1, 1.4)); tube('arm', [(x0 - .02, P[0][1] + .01, 1.018), (x0 - .10, P[2][1] + .014, 1.034), ((x0 + x1) / 2, P[7][1] + .008, P[7][2] + .003)], .005, 'black', 8)
    box('cowl', (-.58, 1.03, .982), (.58, 1.085, 1.002), 'black', .01); box('gatebar', (-.33, -2.215, .815), (.33, -2.185, .850), 'chrome', .008); plate(0, 2.228, .515, txt='B 1908 NKR'); plate(0, -2.218, .715, back=True, txt='B 1908 NKR'); tube('exhaust', [(-.48, -1.7, .225), (-.48, -2.15, .22)], .022, 'steel', 16)
    T = 1.462
    if cop:      # light bar, aerial, push bar and words
        box('barf', (-.52, -.32, T + .012), (.52, -.10, T + .045), 'dark', .012); [box('barl', (x - .02, -.30, T - .015), (x + .02, -.12, T + .02), 'dark', .006) for x in (-.42, .42)]
        for n, m, a, b in (('sirr', 'red', -.51, -.10), ('sirb', 'beacon', .10, .51)): mat(m, (.05, .20, .95), .15, coat=1) if m not in MATS else 0; box(n, (a, -.305, T + .045), (b, -.115, T + .125), m, .03, seg=4)
        box('barm', (-.10, -.30, T + .045), (.10, -.12, T + .115), 'white', .02); tube('aerial', [(.40, -.95, 1.40), (.40, -1.06, 1.85)], [.005, .002], 'black', 6)
        for sx in (1, -1): text('no', 'POLISI', .20, 'white', ((float(side(.60)) + .010) * sx, -.02 if sx > 0 else -.02, .575), (90, 0, 90 * sx), .0008, FONT)
        text('nob', 'POLISI', .17, 'livery', (0, 1.50, float(top(1.50)) + .013), (9, 0, 0), .0008, FONT); text('nor', 'POLISI', .085, 'livery', (0, -2.182, .925), (90, 0, 180), .0008, FONT)
        for sx in (1, -1): tube('push', [(.20 * sx, 2.18, .30), (.20 * sx, 2.31, .36), (.20 * sx, 2.31, .64), (.20 * sx, 2.17, .69)], .016, 'dark', 10, smooth=24)
        [tube('push', [(-.20, 2.31, z), (.20, 2.31, z)], .013, 'dark', 10) for z in (.40, .60)]
    else:      # roof sign and words
        box('sgb', (-.17, -.27, T - .012), (.17, -.13, T + .014), 'dark', .008); box('sign', (-.155, -.262, T + .014), (.155, -.138, T + .130), 'sign', .03, seg=4, taper=lambda V: V * [1, 1, 1] - np.sign(V) * [1, 0, 0] * np.clip(V[:, 2:3] - T - .014, 0, 1) * .25)
        for k in (1, -1): text('st', 'TAKSI', .072, 'livdark', (0, -.2 + .0625 * k, T + .068), (90, 0, 0 if k > 0 else 180), .0006, FONT) if 'livdark' in MATS or mat('livdark', (.03, .12, .32), .4) else 0
        for sx in (1, -1): text('no', 'Taksi Biru', .135, 'white', ((float(side(.70)) + .006) * sx, .38, .68), (90, 0, 90 * sx), .0008, FONT); text('no', '(021) 794-BIRU', .058, 'white', ((float(side(.60)) + .005) * sx, -.55, .62), (90, 0, 90 * sx), .0008, FONT)
        text('nor', 'TB 1908', .060, 'white', (.18, -2.182, .925), (90, 0, 180), .0008, FONT)
    for s in (FA, RA):
        tyre('tyre', (.735, s, WR), WR, .195, .205, mirror=True)
        if cop: alloy('rim', (.735, s, WR), .205, .18, 'alloy', True, 7)
        else: steelwheel('rim', (.735, s, WR), .205, .17, 'silver', True, cap='chrome')
        disc('brake', (.69, s, WR), .13 if s > 0 else .115, True)
    # cabin
    box('floor', (-.70, -1.5, .19), (.70, 1.2, .28), 'black', .02); box('under', (-.60, -2.0, .16), (.60, 1.9, .23), 'black', .02); box('shelf', (-.62, -1.62, .98), (.62, -1.10, 1.01), 'cabin', .01); box('dash', (-.68, .60, .74), (.68, 1.02, .985), 'cabin', .06); box('dashlow', (-.12, .3, .27), (.12, .78, .80), 'cabin', .04); box('screen', (-.13, .58, .87), (.13, .605, 1.00), 'dark', .006)
    lathe('swheel', [(.175 + .013 * math.cos(t), .013 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'cabin', (0, 0, 0), 40, 'x'); w = bpy.context.collection.objects[-1]; w.location = (-.36, -.49, .88); w.rotation_euler = (0, math.radians(25), math.radians(90)); box('shub', (-.42, .48, .83), (-.30, .52, .93), 'cabin', .02)
    for s0, w in ((.05, .50), (-.86, .62)):
        for sx in (1, -1): seat(.36 * sx, s0, .19, w)
    from driver import rider; rider('sedan')
