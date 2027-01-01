# Family seven-seater: an own design with the size and stance of the common Indonesian MPV
from kit import *
def build(paint=(.56, .58, .60)):
    mat('paint', paint, .26, .55, 1.0, dirt=.10)
    FA, RA, WR = 1.375, -1.375, .322; HL = 2.20
    top = spl([-2.3, -1.9, -1.0, 0, 1.02, 1.2, 1.6, 1.95, 2.12, 2.25], [1.09, 1.10, 1.06, 1.03, 1.03, 1.035, .975, .885, .80, .70]); front = spl([.12, .22, .34, .5, .66, .78, .9, 1.05], [2.06, 2.13, 2.175, 2.19, 2.18, 2.14, 2.06, 1.92]); back = spl([.12, .22, .38, .55, .66, .8, 1.0, 1.12], [-2.08, -2.15, -2.19, -2.19, -2.165, -2.16, -2.14, -2.11])
    side = spl([.14, .22, .32, .45, .60, .74, .86, .94, 1.02, 1.12], [.815, .838, .842, .834, .842, .862, .868, .856, .838, .812]); taper = spl([-2.2, -1.7, -1.0, 0, 1.0, 1.6, 2.0, 2.2], [-.055, -.018, 0, 0, -.004, -.022, -.055, -.075])
    # greenhouse
    roof = spl([-2.25, -1.95, -1.4, -.6, 0, .5, 1.0], [1.55, 1.635, 1.675, 1.695, 1.68, 1.635, 1.55]); gside = spl([.95, 1.05, 1.2, 1.4, 1.55, 1.7], [.845, .826, .784, .724, .672, .60]); gt = spl([-2.2, -1.5, -.5, .5, 1.2], [-.055, -.012, 0, -.004, -.05])
    def flare(s, z):
        k = 0
        for a in (FA, RA): d = np.hypot(s - a, z - WR); k = k + .020 * step(.47, .385, d) * step(.05, .3, z)
        return k
    def low(x, s, z):
        ax = np.abs(x); zc = .865 + .045 * (.8 - s) / 2.6; W = side(z) + taper(s) + flare(s, z) + .010 * np.exp(-((z - zc) / .020) ** 2) * step(-2.15, -1.5, s) * step(1.9, 1.2, s) - .016 * np.exp(-((z - .30 - .05 * (.9 - s) / 1.8) / .07) ** 2) * step(-1.0, -.7, s) * step(1.0, .7, s)
        f = ax - W; q = z - (top(s) - .05 * (ax / .8) ** 2.4 * step(.9, 1.4, s) + .018 * step(.30, .55, ax) * step(1.15, 1.4, s) * step(.75, .6, ax) * step(2.05, 1.8, s)); fr = s - (front(z) - .10 * (ax / .7) ** 2.2 - .16 * step(.55, .86, ax) ** 1.5); bk = -s + (back(z) + .035 * (ax / .7) ** 2.5 + .05 * step(.6, .86, ax))
        return rmax(rmax(rmax(f, q, .035), rmax(fr, bk, .01), .085), (.175 + .03 * step(1.5, 2.1, s) + .05 * step(-1.6, -2.1, s)) - z, .03)
    ws = lambda z: 1.16 - (z - 1.02) * 1.42 - .18 * np.clip(z - 1.35, 0, 1) ** 1.5; tg = lambda z: -2.145 + (z - 1.05) * .20 + .42 * np.clip(z - 1.5, 0, 1) ** 1.6
    def gh(x, s, z):
        ax = np.abs(x); f = ax - gside(z) - gt(s); q = z - (roof(s) - .055 * (ax / .65) ** 2.2); fr = (s - (ws(z) - .09 * (ax / .7) ** 2.2 - .10 * step(.45, .85, ax) ** 2)) * .575; bk = (-s + (tg(z) + .03 * (ax / .7) ** 2.5 + .05 * step(.5, .8, ax))) * .96
        return rmax(rmax(rmax(f, q, .075), rmax(fr, bk, .02), .05), .9 - z, .02)
    f = lambda x, s, z: rmin(low(x, s, z), gh(x, s, z), .012)
    B = solid(f, (-.02, -2.30, .10), (.96, 2.30, 1.76), .0125); B, _ = B.cut(lambda x, s, z: x)
    side_ok = lambda x, s, z: (x > .5)
    # wheel arches
    for a in (FA, RA):
        d = lambda x, s, z: np.maximum(np.hypot(s - a, (z - WR) * 1.0) - .372, .0 * x + .5 - x) if False else np.where(x > .45, np.hypot(s - a, z - WR - .005) - .375, 1.0); B, _ = B.cut(d)
    N = lambda x, s, z: np.where(x > .5, 1, 0)
    W1 = B.skirt(.30, lambda x, s, z: (x > .5) & (np.minimum(np.hypot(s - FA, z - WR - .005), np.hypot(s - RA, z - WR - .005)) < .380), A([-1, 0, 0])); walls('liner', W1, 'black'); 
    lip = B.cut(lambda x, s, z: np.where(x > .5, np.minimum(np.hypot(s - FA, z - WR - .005), np.hypot(s - RA, z - WR - .005)) - .398, 1))[1]; 
    # glass, side: one band of three panes
    belt = lambda s: 1.045 + .035 * (.6 - s) / 2.2; bt = [(1.03, 1.055), (.30, 1.545), (-.55, 1.585), (-1.35, 1.565), (-1.83, 1.50), (-1.98, 1.205), (-1.88, 1.150), (-.6, 1.085), (.6, 1.060)]
    sg = lambda x, s, z: np.where((x > .55) & (z > .98), poly(s, z, bt, .035), 1.0); wsq = lambda x, s, z: np.where(s > .1, poly(x, z, [(-.80, 1.075), (.71, 1.075), (.545, 1.585), (.3, 1.625), (-.8, 1.635)], .04), 1.0); rg = lambda x, s, z: np.where(s < -1.7, poly(x, z, [(-.9, 1.15), (.64, 1.15), (.555, 1.53), (.3, 1.555), (-.9, 1.56)], .05), 1.0)
    B, band = B.cut(lambda x, s, z: sg(x, s, z) - .016); pil = lambda x, s, z: np.minimum(np.abs(s + .215 + (z - 1.05) * .10) - .030, np.minimum(np.abs(s + 1.20 + (z - 1.1) * -.12) - .030, np.abs(s - .66) - .010)); frame, pane = band.cut(lambda x, s, z: np.maximum(sg(x, s, z), -pil(x, s, z))); skin('sidegasket', frame.off(-.001), 'rubber'); skin('sideglass', pane.off(-.005), 'tint')
    B, w1 = B.cut(lambda x, s, z: wsq(x, s, z)); fr, g1 = w1.cut(lambda x, s, z: wsq(x, s, z) + .020 + .022 * step(1.16, 1.08, z)); skin('wsedge', fr.off(-.002), 'black'); skin('windscreen', g1.off(-.002), 'glass')
    B, r1 = B.cut(rg); fr, g1 = r1.cut(lambda x, s, z: rg(x, s, z) + .022); skin('rwedge', fr.off(-.002), 'black'); skin('rearglass', g1.off(-.002), 'tint')
    trim = lambda x, s, z: np.maximum(np.abs(sg(x, s, z) - .021) - .005, z - 1.17 if False else (z - (1.10 + .035 * (.6 - s) / 2.2))); 
    B, ch = B.cut(lambda x, s, z: np.where((x > .5) & (z > .95), trim(x, s, z), 1)); skin('belttrim', ch.off(.002), 'chrome')
    # head lamps: clear cover over a deep housing
    hl = lambda x, s, z: np.where(s > 1.3, np.maximum(1.60 + 1.3 * (z - .83) - s, poly(x - (2.1 - s) * .0, z, [(.40, .735), (.60, .715), (.90, .755), (.90, .905), (.80, .895), (.56, .835), (.40, .790)], .018)), 1.0)
    B, L = B.cut(hl); skin('lampcover', L.off(-.001), 'clear'); inner = L.off(-.05); skin('lampback', inner, 'plastic'); walls('lampwall', L.skirt(.055), 'plastic')
    drl = L.cut(lambda x, s, z: np.where(s > 0, np.maximum(np.abs(hl(x, s, z) + .020) - .0045, z - .775), 1))[1]; skin('drl', drl.off(-.018), 'bulb')
    for sx in (1, -1):
        for (x, z, r) in ((.575, .765, .029), (.690, .785, .027)):
            s = front_of(f, x, z) - .040; lathe('proj', [(0, .022), (r * .55, .018), (r * .9, .006), (r, 0)], 'clear', (x * sx, s, z), 32, 's'); lathe('projr', [(r * 1.18, .012), (r * 1.10, .014), (r * 1.0, .0), (r * .6, -.02), (0, -.028)], 'chrome', (x * sx, s, z), 32, 's')
        lathe('ind', [(0, .012), (.016, .008), (.018, 0)], 'amber', (.780 * sx, front_of(f, .78, .835) - .040, .835), 20, 's')
    # upper grille with bars, lower intake, fog lamps
    ug = lambda x, s, z: np.where(s > 1.8, poly(x, z, [(-1, .665), (.36, .665), (.43, .720), (.40, .800), (.30, .812), (-1, .815)], .014), 1.0); B, G = B.cut(ug); walls('ugw', G.skirt(.045), 'black'); skin('ugb', G.off(-.045), 'black')
    bars = lambda z: np.minimum.reduce([np.abs(z - q) for q in (.690, .716, .766, .792)]) - .0055; b1 = G.cut(lambda x, s, z: bars(z))[1]; skin('bars', b1.off(-.008), 'dark'); walls('barsw', b1.off(-.008).skirt(.02), 'dark'); b2 = G.cut(lambda x, s, z: np.abs(z - .741) - .010)[1]; skin('bar', b2.off(.004), 'chrome'); walls('barw', b2.off(.004).skirt(.02), 'chrome')
    ed = B.cut(lambda x, s, z: ug(x, s, z) - .010)[1]; skin('ugtrim', ed.off(.0035), 'chrome')
    lg = lambda x, s, z: np.where(s > 1.8, poly(x, z, [(-1, .290), (.46, .290), (.56, .345), (.50, .470), (-1, .490)], .02), 1.0); B, G = B.cut(lg); walls('lgw', G.skirt(.06), 'black'); skin('lgb', G.off(-.06), 'black'); m = G.cut(lambda x, s, z: np.minimum.reduce([np.abs(z - q) for q in (.325, .36, .395, .43, .465)]) - .006)[1]; skin('lgm', m.off(-.012), 'dark'); walls('lgmw', m.off(-.012).skirt(.02), 'dark')
    fg = lambda x, s, z: np.where(s > 1.6, poly(x, z, [(.60, .335), (.79, .355), (.80, .50), (.72, .515), (.60, .44)], .02), 1.0); B, G = B.cut(fg); walls('fgw', G.skirt(.05), 'plastic'); skin('fgb', G.off(-.035), 'plastic')
    for sx in (1, -1): lathe('fog', [(0, .02), (.028, .016), (.036, .0)], 'clear', (.69 * sx, front_of(f, .69, .418) - .030, .418), 32, 's'); lathe('fogr', [(.046, .012), (.040, .018), (.036, .0), (.018, -.02), (0, -.022)], 'chrome', (.69 * sx, front_of(f, .69, .418) - .032, .418), 32, 's')
    # lower cladding
    cl = lambda x, s, z: z - (.262 + .0 * s) + np.where(np.abs(s) > 1.75, .03, 0); B, C = B.cut(cl); skin('sill', C.off(-.002), 'plastic')
    # tail lamps: wrap from the side into the tailgate
    tl = lambda x, s, z: np.where(s < -1.7, np.where(s < -2.02, poly(x, z, [(.56, .905), (.95, .885), (.95, 1.115), (.72, 1.105), (.56, 1.01)], .02), poly(s, z, [(-2.4, .895), (-2.0, .915), (-1.83, 1.055), (-1.92, 1.10), (-2.4, 1.105)], .02)), 1.0)
    B, L = B.cut(tl); skin('tailcover', L.off(-.001), 'redglass'); skin('tailback', L.off(-.03), 'silver'); walls('tailw', L.skirt(.03), 'red'); t2 = L.cut(lambda x, s, z: np.abs(tl(x, s, z) + .026) - .008)[1]; skin('tailled', t2.off(-.012), 'red'); 
    # rear bumper insert, reflectors, number plates
    rb = lambda x, s, z: np.where(s < -1.9, poly(x, z, [(-1, .255), (.60, .255), (.66, .32), (.60, .39), (-1, .40)], .02), 1.0); B, G = B.cut(rb); skin('rbi', G.off(-.012), 'plastic'); walls('rbw', G.skirt(.012), 'plastic')
    rf = lambda x, s, z: np.where(s < -1.9, poly(x, z, [(.56, .455), (.74, .455), (.74, .485), (.56, .485)], .006), 1.0); B, G = B.cut(rf); skin('refl', G.off(.001), 'red')
    # shut lines
    arcF, arcR = [(FA - .392 * math.cos(t), WR + .392 * math.sin(t)) for t in np.linspace(.15, .9, 8)], [(RA + .397 * math.cos(t), WR + .397 * math.sin(t)) for t in np.linspace(.05, 1.35, 10)]
    doors = [[(.90, .27), (.885, .5), (.90, .75), (.945, .93), (1.02, 1.03), (.98, 1.075)], [(-.215, .27), (-.215, 1.1)], [(-.92, .27)] + [(RA + .455 * math.cos(t), WR + .455 * math.sin(t)) for t in np.linspace(.05, 1.25, 8)] + [(-1.245, .80), (-1.245, 1.13)], [(.90, .27), (-.93, .27)]]
    dl = lambda x, s, z: np.where((x > .55) & (z < 1.10), np.minimum.reduce([line(s, z, p) for p in doors]), 1.0)
    fuel = lambda x, s, z: np.where(x > .5, np.abs(poly(s, z, [(-1.70, .80), (-1.52, .80), (-1.52, .97), (-1.70, .97)], .03)), 1.0); hood = lambda x, s, z: np.where((z > .75) & (s > 1.0) & (s < 2.2), np.where(z > .70, line(x, s, [(-.1, 2.055), (.36, 2.045), (.52, 2.005), (.70, 1.86), (.752, 1.6), (.765, 1.12)]), 1.0), 1.0)
    gate = lambda x, s, z: np.where(s < -1.8, line(x, z, [(-.1, .60), (.60, .60), (.665, .66), (.675, .895), (.60, .90)]), 1.0); bump = lambda x, s, z: np.where((x > .6) & (s > 1.5), line(s, z, [(1.745, .40), (1.80, .70), (1.86, .775)]), 1.0); bumpr = lambda x, s, z: np.where((x > .6) & (s < -1.5), line(s, z, [(-1.74, .42), (-1.80, .66), (-2.06, .70), (-2.10, .885)]), 1.0)
    for g, w in ((dl, .0026), (fuel, .0018), (hood, .0028), (gate, .0028), (bump, .0016), (bumpr, .0016)): B = B.cut(lambda x, s, z: g(x, s, z) - w)[0]
    walls('gaps', B.skirt(.022, lambda x, s, z: (z > .27) & (z < 1.11)), 'black')
    skin('body', B, 'paint'); inn = B.off(-.024).flip(); inn = inn.cut(lambda x, s, z: z - .62)[0]; o = put('trimin', inn.V, inn.F, 'cabin2', -inn.normals(), mirror=True)
    # handles, mirrors, wipers, aerial, badge bar
    for s0, z0 in ((-.06, .915), (-1.06, .945)):
        hx = float(side(z0)) + .002; o = box('cup', (hx - .012, s0 - .08, z0 - .020), (hx + .004, s0 + .08, z0 + .020), 'dark', .008, True); box('handle', (hx + .012, s0 - .105, z0 - .011), (hx + .030, s0 + .10, z0 + .013), 'paint', .010, True, seg=4)
        for e in (-.09, .085): box('hpost', (hx - .005, s0 + e - .012, z0 - .010), (hx + .022, s0 + e + .012, z0 + .011), 'paint', .006, True)
    mf = lambda x, s, z: rmax(rmax(rmax(np.abs(z - 1.135 - .02 * (x - .95)) - .070, np.abs(x - .965) - .105, .045), (s - (.80 + .05 - 2.6 * (z - 1.135) ** 2 - 2.2 * (x - .95) ** 2)), .03), .735 - s, .012); M = solid(mf, (.83, .70, 1.03), (1.10, .90, 1.24), .006); M, g = M.cut(lambda x, s, z: np.where(s < .738, poly(x, z, [(.878, 1.085), (1.052, 1.09), (1.05, 1.185), (.89, 1.185)], .03), 1)); skin('mirror', M, 'paint'); skin('mirrorglass', g.off(-.003), 'chrome'); tube('mstalk', [(.80, .80, 1.075), (.86, .79, 1.09), (.92, .78, 1.10)], [.030, .024, .022], 'dark', 12, mirror=True, squash=(1, .6)); box('mind', (.985, .825, 1.135), (1.055, .842, 1.147), 'amber', .004, True, rot=('z', -26))
    for x0, x1 in ((.60, -.06), (-.05, -.62)): 
        xs = np.linspace(x0, x1, 14); zz = np.linspace(1.092, 1.112, 14); P = [(x, float(ws(z) - .09 * (abs(x) / .7) ** 2.2 - .10 * step(.45, .85, abs(x)) ** 2) + .012, z + .004) for x, z in zip(xs, zz)]; tube('wiper', P, .006, 'black', 8, squash=(1, 1.4)); tube('arm', [(x0 - .02, P[0][1] + .01, 1.066), (x0 - .10, P[2][1] + .014, 1.082), ((x0 + x1) / 2, P[7][1] + .008, P[7][2] + .003)], .005, 'black', 8)
    box('cowl', (-.60, 1.09, 1.030), (.60, 1.150, 1.052), 'black', .01); tube('rwiper', [(.0, -2.16, 1.14), (-.03, -2.15, 1.17), (-.30, -2.13, 1.21)], .007, 'black', 8); lathe('rwp', [(0, .03), (.02, .025), (.022, 0)], 'black', (0, -2.13, 1.14), 20, 's', side=-1); shark = solid(lambda x, s, z: rmax(np.abs(x) - .022 * step(-1.93, -1.72, s) - .004, rmax(z - 1.655 - .055 * step(-1.70, -1.86, s), 1.62 - z, .004), .008), (-.04, -1.92, 1.60), (.04, -1.68, 1.73), .004); skin('shark', shark.cut(lambda x, s, z: s + 1.90)[0], 'paint', False)
    rail = [(.565, .30, 1.632), (.572, .20, 1.660), (.578, -.4, 1.683), (.572, -1.2, 1.672), (.555, -1.70, 1.648), (.550, -1.78, 1.622)]; tube('rail', rail, .012, 'alloy', 10, mirror=True, smooth=40, squash=(1, 1.3))
    box('gatebar', (-.36, -2.185, .905), (.36, -2.155, .945), 'chrome', .008); plate(0, 2.195, .565); plate(0, -2.178, .79, back=True); tube('exhaust', [(-.45, -1.7, .24), (-.45, -2.12, .235)], .022, 'steel', 16)
    # wheels
    for s in (FA, RA):
        tyre('tyre', (.745, s, WR), WR, .195, .212, mirror=True); alloy('rim', (.745, s, WR), .212, .185, 'alloy', True); disc('brake', (.70, s, WR), .135 if s > 0 else .12, True)
    # cabin
    box('floor', (-.72, -2.05, .20), (.72, 1.2, .30), 'black', .02); box('under', (-.62, -2.0, .17), (.62, 1.9, .24), 'black', .02); box('dash', (-.70, .62, .78), (.70, 1.08, 1.045), 'cabin', .06); box('dashlow', (-.12, .3, .3), (.12, .80, .85), 'cabin', .04); box('screen', (-.13, .60, .93), (.13, .625, 1.07), 'dark', .006)
    lathe('swheel', [(.175 + .013 * math.cos(t), .013 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'cabin', (0, 0, 0), 48, 'x'); w = bpy.context.collection.objects[-1]; w.location = (-.36, -.50, .98); w.rotation_euler = (0, math.radians(0), math.radians(90)); w.rotation_euler = (math.radians(0), math.radians(25), math.radians(90)); box('shub', (-.42, .49, .93), (-.30, .53, 1.03), 'cabin', .02)
    for s0, n in ((.05, 2), (-.80, 3), (-1.55, 2)):
        for sx in (1, -1): seat(.36 * sx, s0, .30, .50 if n == 2 else .62)
    from driver import rider; rider('car')
    return dict(L=4.4)
def seat(x, s, z, w, m='seat'):
    h = w / 2; box('cush', (x - h, s - .10, z + .05), (x + h, s + .42, z + .22), m, .06, seg=4, rot=('x', 6)); box('backr', (x - h, s - .20, z + .18), (x + h, s - .05, z + .80), m, .06, seg=4, rot=('x', 14), at=(x, s - .1, z + .2)); box('hrest', (x - .13, s - .36, z + .82), (x + .13, s - .26, z + 1.0), m, .045, seg=4, rot=('x', 10))
def plate(x, s, z, back=False, txt='B 1945 NKR'):
    k = -1 if back else 1; mat('plate', (.93, .93, .91), .4) if 'plate' not in MATS else 0; ink = 'plateink' if 'plateink' in MATS else 'black';      # private cars white, hired ones yellow, the government's red
    box('plateb', (x - .215, s - .006, z - .068), (x + .215, s + .006, z + .068), 'plate', .004); font = FONT; text('pt', txt, .082, ink, (x, s + k * .0065, z + .012), (90, 0, 0 if not back else 180) if False else ((90, 0, 0) if k > 0 else (90, 0, 180)), .0006, font); text('pd', '12 · 29', .034, ink, (x, s + k * .0065, z - .046), (90, 0, 0) if k > 0 else (90, 0, 180), .0006, font)
