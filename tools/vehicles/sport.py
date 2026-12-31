# Halilintar GT: a two-seat sports car with the engine behind the seats, drawn for this game
from kit import *; from car import plate, seat
def build(paint=(.88, .30, .02)):
    mat('paint', paint, .20, .25, 1.0, dirt=.05); mat('blackg', (.012, .012, .014), .12, 0, 1.0); mat('carbon', (.035, .036, .04), .35, .2, .8); mat('redc', (.70, .03, .03), .3, 0, 1); mat('sporta', (.10, .10, .105), .28, .8, .6); mat('suede', (.055, .055, .06), .85); mat('leatherr', (.55, .10, .04), .5, bump=(500, .3)); mat('gold', (.80, .60, .22), .3, .8)
    FA, RA, WF, WR = 1.33, -1.30, .333, .348
    top = spl([-2.28, -2.0, -1.6, -1.25, -.8, -.4, .2, .8, 1.05, 1.35, 1.7, 1.95, 2.12, 2.26], [.915, .925, .930, .925, .905, .880, .855, .840, .815, .765, .690, .620, .560, .495]); front = spl([.10, .18, .28, .40, .50, .60, .70, .85], [2.14, 2.215, 2.235, 2.215, 2.165, 2.06, 1.90, 1.5]); back = spl([.12, .25, .40, .60, .76, .88, .96, 1.1], [-1.93, -2.06, -2.14, -2.175, -2.185, -2.215, -2.245, -2.20])
    side = spl([.12, .20, .32, .45, .58, .70, .80, .90, 1.0], [.885, .925, .958, .972, .978, .972, .948, .900, .84]); taper = spl([-2.3, -1.9, -1.3, -.8, -.2, .3, .8, 1.33, 1.75, 2.0, 2.25], [-.085, -.030, .004, -.012, -.052, -.062, -.045, -.018, -.050, -.100, -.170])
    roof = spl([-2.1, -1.7, -1.25, -.9, -.55, -.2, .1, .4, .8], [.88, .945, 1.020, 1.078, 1.122, 1.143, 1.142, 1.120, 1.05]); gside = spl([.78, .86, .95, 1.04, 1.10, 1.16], [.835, .800, .735, .655, .585, .48]); gt = spl([-2.1, -1.7, -1.2, -.7, -.2, .3, .9, 1.2], [-.38, -.27, -.145, -.045, 0, -.005, -.075, -.13])
    bump = lambda ax, c, w: np.exp(-((ax - c) / w) ** 2)
    def low(x, s, z):
        ax = np.abs(x); dF, dR = np.hypot(s - FA, z - WF), np.hypot(s - RA, z - WR); fl = .016 * np.maximum(step(.47, .385, dF), step(.49, .40, dR)) * step(.05, .3, z); zl = .60 + .10 * step(.9, -.9, s)
        W = side(z) + taper(s) + fl - .040 * np.exp(-((z - zl + .155) / .085) ** 2) * step(.95, .1, s) * step(-1.0, -.75, s) + .010 * np.exp(-((z - zl) / .016) ** 2) * step(-1.0, -.8, s) * step(1.0, .7, s)
        t = top(s) + .052 * bump(ax, .72, .17) * np.exp(-((s - FA + .05) / .46) ** 2) + .040 * bump(ax, .76, .18) * np.exp(-((s - RA) / .55) ** 2) - .030 * step(.50, .20, ax) * step(1.05, 1.35, s) * step(2.15, 1.7, s) - .10 * step(.62, 1.0, ax) ** 2 + .012 * np.exp(-((ax - .40 - .10 * (1.7 - s)) / .035) ** 2) * step(1.0, 1.2, s) * step(2.05, 1.8, s)
        f = ax - W; q = z - t; fr = s - (front(z) - .24 * (ax / .9) ** 2.4 - .10 * step(.70, .95, ax)); bk = -s + (back(z) + .055 * (ax / .85) ** 2.4 + .06 * step(.72, .95, ax))
        return rmax(rmax(rmax(f, q, .045), rmax(fr, bk, .01), .055), (.125 + .02 * step(1.8, 2.2, s) + .10 * step(-1.85, -2.2, s)) - z, .02)
    ws = lambda z: 1.10 - (z - .82) * 2.15 - .9 * np.clip(z - 1.02, 0, 1) ** 1.4
    def gh(x, s, z): ax = np.abs(x); f = (ax - gside(z) - gt(s)) * .78; q = z - (roof(s) - .055 * (ax / .6) ** 2.2); fr = (s - (ws(z) - .16 * (ax / .7) ** 2.2)) * .42; return rmax(rmax(rmax(f, q, .055), rmax(fr, -2.10 - s, .02), .035), .76 - z, .02)
    f = lambda x, s, z: rmin(low(x, s, z), gh(x, s, z), .022)
    B = solid(f, (-.02, -2.32, .10), (1.02, 2.30, 1.18), .0125); B, _ = B.cut(lambda x, s, z: x)
    nF, nR = (lambda s, z: np.hypot(s - FA, z - WF - .004)), (lambda s, z: np.hypot(s - RA, z - WR - .004)); arch = lambda s, z: np.minimum(nF(s, z) - .372, nR(s, z) - .386)
    B, _ = B.cut(lambda x, s, z: np.where(x > .5, arch(s, z), 1.0)); walls('liner', B.skirt(.36, lambda x, s, z: (x > .55) & (arch(s, z) < .006), A([-1, 0, 0])), 'black')
    # glass: a dark band that runs round the cabin like a visor
    bt = [(.92, .872), (.55, 1.005), (.20, 1.078), (-.18, 1.098), (-.50, 1.070), (-.86, .985), (-1.02, .935), (-.60, .915), (.2, .885)]
    sg = lambda x, s, z: np.where((x > .45) & (z > .86) & (s < 1.05), poly(s, z, bt, .025), 1.0); wsq = lambda x, s, z: np.where((s > .22) & (z > .82), poly(x, z, [(-.80, .845), (.735, .845), (.560, 1.075), (.40, 1.108), (-.8, 1.118)], .03), 1.0)
    B, band = B.cut(lambda x, s, z: sg(x, s, z) - .016); pil = lambda x, s, z: np.abs(s + .50 + (z - 1.0) * .3) - .020; frame, pane = band.cut(lambda x, s, z: np.maximum(sg(x, s, z), -pil(x, s, z))); skin('sidegasket', frame.off(-.001), 'blackg'); skin('sideglass', pane.off(-.004), 'tint')
    B, w1 = B.cut(wsq); fr, g1 = w1.cut(lambda x, s, z: wsq(x, s, z) + .018); skin('wsedge', fr.off(-.001), 'blackg'); skin('windscreen', g1.off(-.002), 'glass')
    # engine lid: glass between two buttresses with slats across it
    rg = lambda x, s, z: np.where((s < -.62) & (z > .85), poly(x, s, [(-1, -.70), (.36, -.70), (.30, -1.72), (-1, -1.78)], .04), 1.0); B, r1 = B.cut(rg); skin('lidb', r1.off(-.055), 'black'); walls('lidw', r1.skirt(.055), 'carbon')
    for i, s in enumerate(np.linspace(-.80, -1.66, 7)): w = .345 - .008 * i; z = lambda x: float(roof(s)) - .055 * (abs(x) / .6) ** 2.2; sheet('slat', [[(x, s + ds, z(x) + dz) for ds, dz in ((.055, -.004), (-.045, -.024), (-.055, -.045))] for x in np.linspace(-w, w, 9)], 'paint', .010)
    # lamps: thin blades of light in front
    hl = lambda x, s, z: np.where((s > 1.45) & (x > .3), poly(x, s, [(.50, 2.035), (.74, 1.875), (.875, 1.60), (.850, 1.56), (.70, 1.74), (.52, 1.93)], .012), 1.0); B, L = B.cut(hl); skin('lampcover', L.off(-.001), 'clear'); skin('lampback', L.off(-.034), 'blackg'); walls('lampwall', L.skirt(.036), 'blackg'); d = L.cut(lambda x, s, z: np.abs(hl(x, s, z) + .013) - .0045)[1]; skin('drl', d.off(-.010), 'bulb')
    top_at = lambda x, s: float(top(s) + .052 * bump(x, .72, .17) * np.exp(-((s - FA + .05) / .46) ** 2) - .10 * step(.62, 1.0, x) ** 2)
    for x, s in ((.655, 1.865), (.745, 1.755), (.810, 1.655)):
        for sx in (1, -1): lathe('proj', [(0, .016), (.014, .012), (.022, 0)], 'clear', (x * sx, s, top_at(x, s) - .030), 20, 'z'); lathe('projr', [(.025, .004), (.022, .002), (.012, -.014), (0, -.018)], 'chrome', (x * sx, s, top_at(x, s) - .030), 20, 'z')
    # openings in the nose
    def hole(name, fn, depth, m='black', edge=None, where='s'):
        nonlocal B; B, G = B.cut(fn); walls(name + 'w', G.skirt(depth), 'black'); skin(name + 'b', G.off(-depth), m); return G
    fi = lambda x, s, z: np.where((s > 1.5) & (x > .3), poly(x, z, [(.44, .185), (.80, .205), (.885, .36), (.80, .425), (.62, .405), (.48, .300)], .018), 1.0); G = hole('fi', fi, .09); m = G.cut(lambda x, s, z: np.minimum(np.abs(z - .265), np.abs(z - .335)) - .006)[1]; skin('fin1', m.off(-.012), 'carbon'); walls('fin1w', m.off(-.012).skirt(.05), 'carbon')
    fc = lambda x, s, z: np.where(s > 1.5, poly(x, z, [(-1, .175), (.375, .175), (.410, .275), (.33, .335), (-1, .350)], .016), 1.0); G = hole('fc', fc, .08); hx = lambda x, z: np.minimum.reduce([np.abs((x * c + z * d + .0) % .034 - .017) for c, d in ((1, .577), (1, -.577))]) - .0035; m = G.cut(lambda x, s, z: hx(x, z))[1]; skin('mesh', m.off(-.028), 'carbon')
    B, E = B.cut(lambda x, s, z: np.minimum(fc(x, s, z), fi(x, s, z)) - .011); skin('fcl', E, 'blackg')
    # side: scoop behind the door, sill blade; vent behind the front wheel
    si = lambda x, s, z: np.where((x > .6), poly(s, z, [(-.50, .800), (-.885, .835), (-.885, .640), (-.80, .500), (-.68, .400), (-.575, .420)], .022), 1.0); G = hole('si', si, .11); m = G.cut(lambda x, s, z: np.abs(z - .62 + .2 * (s + .7)) - .010)[1]; skin('sib', m.off(-.02), 'paint'); walls('sibw', m.off(-.02).skirt(.05), 'black')
    vt = lambda x, s, z: np.where(x > .6, poly(s, z, [(.895, .70), (.925, .46), (.86, .40), (.80, .44), (.78, .66)], .014), 1.0); G = hole('vt', vt, .035, 'blackg'); m = G.cut(lambda x, s, z: np.minimum.reduce([np.abs(z - q + .25 * (s - .85)) for q in (.47, .53, .59, .65)]) - .006)[1]; skin('vtb', m.off(-.004), 'carbon')
    B, C = B.cut(lambda x, s, z: np.where(np.abs(s) < .97, z - .225, z - .165)); skin('sill', C.off(-.003), 'carbon')
    # tail: one line of light from corner to corner over a dark honeycomb, big outlets and a diffuser
    tl = lambda x, s, z: np.where(s < -1.9, np.maximum(poly(x, z, [(-1, .795), (.70, .795), (1.1, .770), (1.1, .815), (.72, .840), (-1, .840)], .006), 0 * x - 1), 1.0); B, L = B.cut(tl); skin('tailcover', L.off(-.001), 'redglass'); skin('tailback', L.off(-.022), 'blackg'); walls('tailw', L.skirt(.022), 'blackg'); d = L.cut(lambda x, s, z: np.abs(z - .8175 + .02 * step(.70, 1.0, x)) - .0095)[1]; skin('tailled', d.off(.002), 'red')
    rm = lambda x, s, z: np.where(s < -1.8, poly(x, z, [(-1, .405), (.19, .405), (.27, .52), (.62, .52), (.80, .58), (.83, .74), (-1, .755)], .02), 1.0); G = hole('rm', rm, .07); m = G.cut(lambda x, s, z: hx(x, z))[1]; skin('mesh', m.off(-.020), 'carbon')
    df = lambda x, s, z: np.where(s < -1.75, poly(x, z, [(-1, .10), (.80, .10), (.70, .40), (-1, .43)], .02), 1.0); G = hole('df', df, .10, 'black')
    for x in (.0, .15, .30, .45, .60): box('dif', (x - .006, -2.075 + .10 * x, .125), (x + .006, -1.80, .36), 'carbon', .004, x > 0)
    for sx in (1, -1):
        lathe('exo', [(.050, -.10), (.050, .012), (.056, .016), (.060, .010), (.060, -.10)], 'steel', (.095 * sx, -2.165, .468), 32, 's', side=-1); lathe('exi', [(.050, -.02), (.0, -.03)], 'black', (.095 * sx, -2.165, .468), 24, 's', side=-1)
    # shut lines
    door = [[(.735, .23), (.715, .50), (.735, .70), (.800, .84), (.84, .90)], [(-.505, .92), (-.480, .80), (-.545, .42), (-.52, .23)]]; dl = lambda x, s, z: np.where((x > .5) & (z < .93), np.minimum.reduce([line(s, z, p) for p in door]), 1.0); hood = lambda x, s, z: np.where((z > .55) & (s > .9) & (s < 2.1), line(x, s, [(-.1, 1.985), (.30, 1.965), (.44, 1.88), (.58, 1.60), (.66, 1.10)]), 1.0); lid = lambda x, s, z: np.where((s < -.6) & (z > .86), line(x, s, [(-.1, -2.06), (.55, -2.02), (.62, -1.90), (.52, -1.0), (.47, -.64)]), 1.0); fuel = lambda x, s, z: np.where((x > .5) & (z > .7), np.abs(np.hypot(s + 1.02, z - .885) - .062), 1.0)
    for g, w in ((dl, .0026), (hood, .0032), (lid, .0030)): B = B.cut(lambda x, s, z: g(x, s, z) - w)[0]
    walls('gaps', B.skirt(.022, lambda x, s, z: (z > .24) & (z < 1.05) & (np.minimum(np.minimum(dl(x, s, z), hood(x, s, z)), lid(x, s, z)) < .006)), 'black')
    rl = lambda x, s, z: np.where(z > .99, np.maximum(.995 - z, np.maximum(s - .55, -.66 - s)), 1.0); B, V = B.cut(rl); skin('liv', V, 'blackg')      # black roof
    ln = lambda x, s, z: np.where((x > .6) & (z < .5) & (np.abs(s) < 1.0), np.abs(z - .262 - .02 * (s < -9)) - .007, 1.0); B, V = B.cut(ln); skin('livg', V, 'gold')
    skin('body', B, 'paint'); inn = Skin(np.vstack([B.V, V.V]), np.vstack([B.F, V.F + len(B.V)]), f).off(-.024).flip().cut(lambda x, s, z: np.maximum(.45 - z, np.abs(s - .1) - .75))[1]; put('trimin', inn.V, inn.F, 'suede', -inn.normals(), mirror=True)
    # flush handles, mirrors on blades, splitter, wing
    hxs = lambda s, z: float(side(z) + taper(s)); box('handle', (hxs(-.32, .80) - .012, -.42, .792), (hxs(-.32, .80) + .006, -.25, .812), 'blackg', .005, True)
    mf = lambda x, s, z: rmax(rmax(rmax(np.abs(z - 1.010 - .03 * (x - .98)) - .050, np.abs(x - .985) - .095, .036), (s - (.60 + .06 - 3.0 * (z - 1.010) ** 2 - 2.6 * (x - .96) ** 2)), .03), .55 - s, .012); M = solid(mf, (.86, .52, .93), (1.12, .70, 1.10), .006); M, g = M.cut(lambda x, s, z: np.where(s < .553, poly(x, z, [(.905, .972), (1.060, .978), (1.058, 1.048), (.912, 1.046)], .02), 1)); skin('mirror', M, 'blackg'); skin('mirrorglass', g.off(-.003), 'chrome'); tube('mstalk', [(.800, .72, .885), (.86, .66, .945), (.93, .62, .985)], [.024, .018, .016], 'carbon', 12, mirror=True, squash=(1, .45))
    pf = lambda x, z=.16: float(front(z)) - .24 * (abs(x) / .9) ** 2.4 - .10 * float(step(.70, .95, abs(x))); xs = np.linspace(-.90, .90, 41); sheet('split', [[(x, pf(x) + d, .128) for d in (-.22, .045)] for x in xs], 'carbon', .012); [sheet('canard', [[(sx * (.868 + .035 * t), 1.86 - .02 * t - .20 * u, z + .055 * u) for t in (0, 1)] for u in np.linspace(0, 1, 5)], 'carbon', .006) for sx in (1, -1) for z in (.30,)]
    [sheet('skirtb', [[(sx * (hxs(s, .2) + d), s, .150 + .01 * (d > 0)) for d in (-.12, .030)] for s in np.linspace(-.86, .88, 14)], 'carbon', .012) for sx in (1, -1)]
    foil = lambda c, t: [(c * (.5 - .5 * math.cos(a)) , t * math.sin(a) * (1 - .55 * (.5 - .5 * math.cos(a))) * (1 if a < math.pi else .45)) for a in np.linspace(0, 2 * math.pi, 23)]
    def blade(x): e = abs(x) / .90; z = 1.205 - .035 * e ** 2; return [(x, -1.915 - .02 * e ** 2 - p, z + q + .16 * p) for p, q in foil(.27, .017)]
    sheet('wing', [blade(x) for x in np.linspace(-.90, .90, 31)], 'carbon'); [box('wingend', (x - .005, -2.205, 1.130), (x + .005, -1.905, 1.215), 'paint', .004, True) for x in (.902,)]; [sheet('wingpost', [[(sx * (.46 + .0), s, z), (sx * .46, s - w, z)] for s, z, w in ((-1.87, .885, .22), (-1.93, 1.03, .16), (-1.965, 1.195, .13))], 'carbon', .014) for sx in (1, -1)]
    for x0, x1 in ((.50, -.20),): P = [(x, float(ws(z) - .16 * (abs(x) / .7) ** 2.2) + .016, z + .006) for x, z in zip(np.linspace(x0, x1, 14), np.linspace(.862, .872, 14))]; tube('wiper', P, .006, 'black', 8)
    # own mark on the nose: a small bolt of lightning
    nz = float(top(1.93)) - .030; put('mark', [(p * .055, 1.93 + q * .055, nz + .022 - q * .024 + .003) for p, q in ((.25, 1), (-.45, -.10), (-.02, -.10), (-.25, -1), (.45, .12), (.04, .12))], [(0, 1, 2, 5), (2, 3, 4, 5)], 'gold', smooth=False); text('logend', 'HALILINTAR', .050, 'gold', (0, -2.275, .892), (95, 0, 180), .0015, FONT); plate(0, -2.178, .645, back=True, txt='B 17 HLT')
    for s, R, w, r in ((FA, WF, .235, .248), (RA, WR, .295, .262)):
        n = 'f' if s > 0 else 'r'; x = .955 - w / 2 + (.006 if s > 0 else .018); tyre('ty' + n, (x, s, R), R, w, r, mirror=True); alloy('al' + n, (x, s, R), r, w * .88, 'sporta', True, 7); disc('br' + n, (x - .03, s, R), r - .055, True); lathe('nut' + n, [(0, w * .36), (.018, w * .36), (.026, w * .30), (.030, w * .22)], 'redc', (x, s, R), 6, 'x', mirror=True); lathe('ring' + n, [(r - .003, w * .47), (r + .003, w * .48), (r + .007, w * .46)], 'gold', (x, s, R), 80, 'x', mirror=True)
        box('cal' + n, (x + .0, s - .055 - (r - .1), R - .08), (x + .055, s + .015 - (r - .1), R + .08), 'redc', .02, True)
    # cabin
    box('floor', (-.72, -.62, .15), (.72, 1.0, .20), 'black', .02); box('under', (-.70, -2.0, .14), (.70, 2.0, .19), 'black', .02); box('dash', (-.72, .50, .62), (.72, .98, .815), 'suede', .06); box('dashlow', (-.13, -.45, .20), (.13, .74, .50), 'suede', .05); box('screen', (-.12, .485, .66), (.12, .505, .78), 'blackg', .006); box('screen', (-.50, .485, .705), (-.22, .505, .80), 'blackg', .012); box('shelf', (-.72, -.66, .19), (.72, -.56, .93), 'suede', .02)
    lathe('swheel', [(.165 + .014 * math.cos(t), .014 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'suede', (0, 0, 0), 40, 'x'); w = bpy.context.collection.objects[-1]; w.location = (-.36, -.40, .755); w.rotation_euler = (0, math.radians(20), math.radians(90)); box('shub', (-.41, .39, .715), (-.31, .43, .795), 'suede', .02)
    for sx in (1, -1):      # bucket seats
        c = .36 * sx; box('cush', (c - .22, -.28, .205), (c + .22, .30, .325), 'leatherr', .05, seg=4, rot=('x', 8), at=(c, 0, .26)); box('backr', (c - .22, -.40, .28), (c + .22, -.28, .84), 'leatherr', .05, seg=4, rot=('x', 24), at=(c, -.30, .30)); box('hrest', (c - .11, -.585, .83), (c + .11, -.51, .96), 'leatherr', .035, seg=4); [box('bol', (c + k * .225 - .035, -.36, .32), (c + k * .225 + .035, -.24, .68), 'suede', .03, seg=4, rot=('x', 24), at=(c, -.30, .30)) for k in (1, -1)]
    from driver import rider; rider('sport')
