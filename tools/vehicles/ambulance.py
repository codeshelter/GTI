# Ambulance: a high-roofed van of our own design, white with a red band
from kit import *; from car import plate, seat
def build(paint=(.94, .94, .93)):
    mat('paint', paint, .28, .0, 1.0, dirt=.12); mat('livery', (.74, .03, .04), .28, 0, 1.0); mat('hub', (.72, .73, .74), .35, .7, dirt=.2); mat('frost', (.80, .86, .88), .35, 0, .3); mat('blue2', (.04, .16, .50), .4)
    FA, RA, WR = 1.42, -1.30, .325
    F = spl([.22, .32, .46, .62, .80, .96, 1.08, 1.2], [2.12, 2.19, 2.22, 2.21, 2.17, 2.09, 1.97, 1.80]); W = spl([.2, .32, .5, .72, .92, 1.08, 1.2], [.80, .835, .852, .862, .862, .850, .835]); G = spl([.95, 1.1, 1.4, 1.7, 1.95, 2.1, 2.2], [.852, .838, .812, .782, .750, .70, .64])
    fs = lambda ax, z: F(z) - .06 * (ax / .75) ** 2.2 - .16 * step(.55, .88, ax) ** 1.6; tp = lambda s: .015 * step(-1.7, -2.15, s) + .020 * step(1.4, 2.1, s)
    def fl(s, z): return sum(.016 * step(.46, .375, np.hypot(s - a, z - WR)) * step(.05, .3, z) for a in (FA, RA))
    def low(x, s, z):
        ax = np.abs(x); w = W(z) - tp(s) + fl(s, z) + .007 * np.exp(-((z - 1.02) / .018) ** 2) - .009 * np.exp(-((z - .55) / .06) ** 2) * step(.80, .7, s) * step(-.80, -.7, s); t = np.where(s > 1.4, 1.17 - .34 * np.clip(s - 1.70, 0, 1) ** 1.25, 1.18) - .018 * (ax / .75) ** 2
        return rmax(rmax(rmax(ax - w, z - t, .05), rmax(s - fs(ax, z), -2.19 + .025 * (ax / .75) ** 2 + .035 * step(.6, .86, ax) - s, .01), .085), .235 - z, .03)
    wsS = lambda ax, z: 1.93 - (z - 1.14) * .86 - .10 * np.clip(z - 1.70, 0, 1) - .07 * (ax / .75) ** 2 - .12 * step(.46, .84, ax) ** 2; bkS = lambda ax, z: -2.175 + (z - 1.0) * .045 + .025 * (ax / .75) ** 2 + .035 * step(.55, .8, ax); rf = spl([-2.3, -1.9, -1.0, .2, .75, 1.05, 1.35, 1.6], [2.05, 2.10, 2.13, 2.12, 2.07, 1.98, 1.84, 1.75])
    def gh(x, s, z): ax = np.abs(x); return rmax(rmax(rmax(ax - G(z) + tp(s), z - rf(s) + .05 * (ax / .7) ** 2.2, .13), rmax((s - wsS(ax, z)) * .75, bkS(ax, z) - s, .01), .06), 1.0 - z, .02)
    f = lambda x, s, z: rmin(low(x, s, z), gh(x, s, z), .016); B = solid(f, (-.02, -2.25, .19), (.92, 2.28, 2.18), .0135).cut(lambda x, s, z: x)[0]
    near = lambda s, z: np.minimum(np.hypot(s - FA, z - WR), np.hypot(s - RA, z - WR)); B, _ = B.cut(lambda x, s, z: np.where(x > .5, near(s, z) - .382, 1.0)); walls('liner', B.skirt(.30, lambda x, s, z: (x > .5) & (near(s, z) < .386), A([-1, 0, 0])), 'black')
    # windscreen, lamps, grille, bumper
    w = lambda x, s, z: np.where(s > .9, poly(x, z, [(-.9, 1.215), (.735, 1.215), (.655, 1.800), (.45, 1.850), (-.9, 1.865)], .07), 1.0); B, g = B.cut(w); r, g = g.cut(lambda x, s, z: w(x, s, z) + .024); skin('wsr', r.off(-.001), 'black'); skin('ws', g.off(-.003), 'glass')
    hl = lambda x, s, z: np.where(s > 1.5, np.maximum(poly(x, z, [(.46, .700), (.70, .685), (.95, .740), (.95, .985), (.80, .960), (.52, .835)], .02), 1.78 + .6 * (z - .8) - s), 1.0); B, L = B.cut(hl); skin('hc', L.off(-.001), 'clear'); skin('hb', L.off(-.05), 'plastic'); walls('hw', L.skirt(.055), 'plastic')
    for sx in (1, -1):
        for (x, z, r) in ((.600, .765, .040), (.715, .800, .036)): q = (x * sx, front_of(f, x, z) - .046, z); lathe('proj', [(0, .022), (r * .55, .018), (r * .9, .006), (r, 0)], 'bulb', q, 28, 's'); lathe('projr', [(r * 1.2, .012), (r * 1.1, .014), (r, .0), (r * .6, -.01), (0, -.012)], 'chrome', q, 28, 's')
        lathe('ind', [(0, .012), (.022, .008), (.026, 0)], 'amber', (.775 * sx, front_of(f, .775, .885) - .046, .885), 20, 's')
    gr = lambda x, s, z: np.where(s > 1.7, poly(x, z, [(-1, .690), (.40, .690), (.45, .80), (.42, .835), (-1, .850)], .014), 1.0); B, L = B.cut(gr); walls('gw', L.skirt(.035), 'black'); skin('gb', L.off(-.035), 'black'); m = L.cut(lambda x, s, z: np.minimum.reduce([np.abs(z - q) for q in (.715, .745, .775, .805, .83)]) - .0065)[1]; skin('gm', m.off(-.004), 'dark'); walls('gmw', m.off(-.004).skirt(.02), 'dark'); ed = B.cut(lambda x, s, z: gr(x, s, z) - .012)[1]; skin('gtrim', ed.off(.003), 'chrome')
    lg = lambda x, s, z: np.where(s > 1.7, poly(x, z, [(-1, .315), (.52, .315), (.60, .37), (.55, .49), (-1, .51)], .02), 1.0); B, G2 = B.cut(lg); walls('lgw', G2.skirt(.05), 'black'); skin('lgb', G2.off(-.05), 'black'); m = G2.cut(lambda x, s, z: np.minimum.reduce([np.abs(z - q) for q in (.35, .39, .43, .47)]) - .006)[1]; skin('lgm', m.off(-.010), 'dark')
    for sx in (1, -1): q = (.70 * sx, front_of(f, .70, .42) + .004, .42); lathe('fog', [(0, .014), (.03, .011), (.040, .0)], 'clear', q, 28, 's'); lathe('fogr', [(.052, -.004), (.050, .008), (.040, .010), (.040, -.01)], 'dark', q, 28, 's')
    B, C = B.cut(lambda x, s, z: z - .30 + .03 * step(1.6, 2.0, np.abs(s))); skin('sill', C.off(.001), 'plastic')
    # back: two doors with frosted panes, tall lamps, step
    rg = lambda x, s, z: np.where(s < -1.8, poly(x, z, [(.06, 1.26), (.66, 1.26), (.62, 1.80), (.06, 1.80)], .05), 1.0); B, g = B.cut(rg); r, g = g.cut(lambda x, s, z: rg(x, s, z) + .020); skin('rgr', r.off(.002), 'rubber'); walls('rgw', r.off(.002).skirt(.012), 'rubber'); skin('rg', g.off(-.004), 'frost')
    tl = lambda x, s, z: np.where(s < -1.8, np.maximum(poly(x, z, [(.735, .72), (1.0, .72), (1.0, 1.16), (.735, 1.16)], .012), s + 2.04), 1.0); B, L = B.cut(tl)
    for m, a, b in (('red', .60, .885), ('amber', .889, 1.015), ('white', 1.019, 1.3)): skin('tl' + m, L.cut(lambda x, s, z: np.maximum(a - z, z - b))[1].off(.004), m)
    walls('tlw', L.off(.004).skirt(.01), 'dark'); box('bstep', (-.80, -2.30, .335), (.80, -2.13, .425), 'plastic', .02); box('btread', (-.60, -2.29, .425), (.60, -2.17, .432), 'steel', .003)
    # shut lines and side panes
    arc = [(FA - .405 * math.cos(t), WR + .405 * math.sin(t)) for t in np.linspace(.0, 2.0, 12)]; door = [[(.72, .34), (.72, 1.90)], [(.72, .34), (1.02, .34)], arc, [(FA + .405 * .42, WR + .405 * .91), (1.60, .80), (1.625, 1.13), (1.56, 1.24), (1.05, 1.83)], [(1.05, 1.83), (.98, 1.89), (.72, 1.90)]]
    gap = lambda x, s, z: np.where((x > .5) & (s > .5), np.minimum.reduce([line(s, z, p) for p in door]) - .0030, 1.0); slide = lambda x, s, z: np.where(x > .5, np.abs(poly(s, z, [(.66, .38), (.66, 1.93), (-.62, 1.93), (-.62, .82), (-.80, .74), (-.80, .38)], .05)) - .003, 1.0); hatch = lambda x, s, z: np.where(s < -1.9, np.minimum(line(x, z, [(-.1, .445), (.70, .445), (.705, 1.20), (.665, 1.93), (-.1, 1.96)]), np.abs(x)) - .003, 1.0); track = lambda x, s, z: np.where(x > .6, np.maximum(np.abs(z - 1.10) - .010, np.abs(s + 1.36) - .60), 1.0)
    fwin = lambda x, s, z: np.where(x > .5, poly(s, z, [(1.50, 1.245), (1.02, 1.790), (.79, 1.810), (.79, 1.235)], .04), 1.0); mwin = lambda x, s, z: np.where(x > .5, poly(s, z, [(.55, 1.25), (.55, 1.79), (-.50, 1.79), (-.50, 1.25)], .05), 1.0)
    B = B.cut(gap)[0]; B = B.cut(slide)[0]; B = B.cut(hatch)[0]; B, tr = B.cut(track); skin('track', tr.off(-.012), 'dark')
    for win, n, m, bar in ((fwin, 'fw', 'glass', None), (mwin, 'mw', 'frost', .02)):
        B, g = B.cut(win); r, g = g.cut(lambda x, s, z: win(x, s, z) + .020); skin(n + 'r', r.off(.002), 'rubber'); walls(n + 'w', r.off(.002).skirt(.012), 'rubber')
        if bar is not None: b = g.cut(lambda x, s, z: np.abs(s - bar) - .010)[1]; skin(n + 'b', b.off(.001), 'dark')
        skin(n + 'g', g.off(-.005), m)
    walls('gaps', B.skirt(.02, lambda x, s, z: (gap(x, s, z) < .003) | (slide(x, s, z) < .003) | (hatch(x, s, z) < .003)), 'black')
    # colours: broad red band with a thin one above, both rising to the back; the bonnet tip stays white
    up = lambda s: .10 * step(.9, 1.7, s) * -1; lv = lambda x, s, z: np.where((x > .5) & (s < 2.0), np.minimum(np.maximum(z - (1.075 + up(s)), (.90 + up(s)) - z), np.maximum(np.abs(z - (.855 + up(s))) - .012, -2.05 - s)), np.where(s < -1.9, np.maximum(z - 1.075, .90 - z), 1.0)); B, V = B.cut(lv); skin('liv', V, 'livery'); skin('body', B, 'paint')
    inn = B.off(-.03).flip().cut(lambda x, s, z: z - .5)[0]; put('innr', inn.V, inn.F, 'white', -inn.normals(), mirror=True)
    for s0, z0 in ((.86, 1.135), (.50, 1.135)): hx = float(W(z0)); box('hand', (hx + .006, s0 - .07, z0 - .013), (hx + .030, s0 + .07, z0 + .013), 'dark', .008, True)
    box('hand2', (.03, -2.215, 1.02), (.055, -2.185, 1.20), 'dark', .008)
    # mirrors, wipers, plates, exhaust
    tube('mst', [(.80, 1.46, 1.27), (.88, 1.50, 1.29), (.94, 1.50, 1.31)], .016, 'dark', 10, mirror=True, smooth=16); box('mir', (.885, 1.45, 1.22), (1.045, 1.52, 1.50), 'plastic', .028, True); box('mirg', (.899, 1.447, 1.235), (1.031, 1.452, 1.485), 'silver', .015, True)
    for x in (.14, -.56): tube('wip', [(x + d, wsS(abs(x + d), z) + e, z) for d, z, e in ((0, 1.20, .03), (.05, 1.27, .022), (.40, 1.40, .015), (.50, 1.43, .015))], .006, 'black', 8)
    plate(0, front_of(f, 0, .60) + .010, .600, txt='B 1118 NKR'); plate(0, -2.205, .60, back=True, txt='B 1118 NKR'); tube('exhaust', [(-.5, -1.7, .27), (-.5, -2.2, .265)], .024, 'steel', 14)
    # light bar over the cab, side and rear beacons, roof fan
    T = float(rf(.70)) - .012; box('barf', (-.66, .58, T), (.66, .84, T + .040), 'dark', .012); mat('beacon', (.05, .20, .95), .15, coat=1)
    for n, m, a, b in (('sirr', 'red', -.65, -.12), ('sirb', 'beacon', .12, .65)): box(n, (a, .595, T + .040), (b, .825, T + .125), m, .035, seg=4)
    box('barm', (-.12, .60, T + .040), (.12, .82, T + .115), 'white', .02); T2 = float(rf(-1.9))
    for n, m, x in (('sirr', 'red', -.5), ('sirb', 'beacon', .5)): lathe(n, [(.055, 0), (.053, .05), (.040, .075), (0, .082)], m, (x, -1.92, T2 - .035), 24, 'z'); lathe('bbase', [(.066, -.03), (.066, .004), (.05, .006)], 'dark', (x, -1.92, T2 - .035), 24, 'z')
    lathe('fan', [(.17, -.01), (.17, .035), (.15, .055), (0, .062)], 'white', (0, -.9, 2.125), 36, 'z')
    # words: mirrored on the nose, so drivers ahead read it in their mirror
    o = text('nob', 'AMBULANS', .150, 'livery', (0, 1.99, 1.015), (52, 0, 0), .0008, FONT); o.scale = (-1, 1, 1); o.location = (0, -float(front_of(f, 0, 1.045)) - .006, 1.045); o.rotation_euler = (math.radians(40), 0, 0)
    for sx in (1, -1): text('no', 'AMBULANS', .235, 'livery', ((float(G(1.57)) + .004) * sx, -1.28, 1.57), (83, 0, 90 * sx), .0008, FONT); text('no', 'GAWAT DARURAT 118', .098, 'livery', ((float(G(1.33)) + .004) * sx, -1.28, 1.33), (85, 0, 90 * sx), .0008, FONT); text('no', 'RS Kirana Husada', .095, 'blue2', ((float(W(.72)) + .003) * sx, -.02, .73), (90, 0, 90 * sx), .0008, FONT)
    text('nob', 'AMBULANS', .175, 'livery', (0, -2.143, 1.875), (88, 0, 180), .0008, FONT)
    for s in (FA, RA): tyre('ty', (.755, s, WR), WR, .195, .205, mirror=True); steelwheel('sw', (.755, s, WR), .205, .17, 'hub', True, cap='chrome')
    # inside: cab, partition, stretcher and cupboard
    box('floor', (-.76, -2.1, .36), (.76, 1.7, .46), 'plastic', .02); box('under', (-.66, -2.0, .21), (.66, 2.0, .36), 'black', .02); box('mid', (-.76, .30, .46), (.76, .34, 1.98), 'white', .01); box('bench', (.36, -1.9, .46), (.74, .1, .86), 'white', .03); box('benchp', (.36, -1.9, .86), (.74, .1, .92), 'blue2', .025); box('strf', (-.55, -1.95, .74), (.05, -.05, .80), 'chrome', .02); box('strm', (-.53, -1.93, .80), (.03, -.07, .89), 'blue2', .035, seg=4)
    for sx in (1, -1): seat(.38 * sx, .78, .60, .50)
    box('dash', (-.68, 1.52, .98), (.68, 1.78, 1.18), 'cabin', .05); lathe('st', [(.19 + .012 * math.cos(t), .012 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'dark', (0, 0, 0), 40); o = bpy.context.collection.objects[-1]; o.location = (-.38, -1.38, 1.20); o.rotation_euler = (0, math.radians(42), math.radians(90)); tube('col', [(-.38, 1.40, 1.18), (-.38, 1.56, 1.06)], .02, 'dark', 10)
    from driver import rider; rider('ambulance')
