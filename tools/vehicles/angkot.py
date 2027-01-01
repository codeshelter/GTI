# Angkot: the city's shared minivan, short sloping nose, sliding door standing open on the kerb side (+x = left)
from kit import *; from car import plate, seat
def build(paint=(.05, .42, .66), pick=False):      # pick: the small pickup with the same cab
    if not pick: mat('plate', (.98, .74, .04), .4)
    mat('paint', paint, .32, .0, .9, dirt=.25); mat('vinyl', (.42, .05, .05), .42, bump=(500, .3)); mat('cream', (.72, .71, .66), .55, dirt=.15); mat('hub', (.72, .73, .74), .35, .7, dirt=.2); FA, RA, WR = 1.12, -1.08, .285
    F = spl([.22, .32, .45, .62, .80, .92, 1.02], [1.86, 1.93, 1.955, 1.95, 1.915, 1.86, 1.77]); W = spl([.2, .32, .5, .72, .88, 1.0, 1.1], [.735, .765, .780, .788, .790, .775, .755]); G = spl([.9, 1.05, 1.3, 1.55, 1.8, 1.9], [.772, .755, .728, .694, .640, .60])
    fs = lambda ax, z: F(z) - .05 * (ax / .7) ** 2.2 - .13 * step(.5, .8, ax) ** 1.6; tp = lambda s: .012 * step(-1.5, -1.95, s) + .012 * step(1.2, 1.8, s)
    def fl(s, z): return sum(.014 * step(.40, .33, np.hypot(s - a, z - WR)) * step(.05, .3, z) for a in (FA, RA))
    def low(x, s, z):
        ax = np.abs(x); w = W(z) - tp(s) + fl(s, z) + .007 * np.exp(-((z - .90) / .018) ** 2) - .008 * np.exp(-((z - .52) / .05) ** 2) * step(.62, .5, s) * step(-.72, -.6, s); t = np.where(s > 1.3, 1.02 - .30 * np.clip(s - 1.62, 0, 1) ** 1.3, 1.03) - .015 * (ax / .7) ** 2
        return rmax(rmax(rmax(ax - w, z - t, .04), rmax(s - fs(ax, z), -1.945 + .02 * (ax / .7) ** 2 + .03 * step(.55, .78, ax) - s, .01), .075), .235 - z, .03)
    wsS = lambda ax, z: 1.735 - (z - 1.0) * .80 - .06 * (ax / .7) ** 2 - .10 * step(.42, .78, ax) ** 2; bkS = lambda ax, z: -1.93 + (z - 1.0) * .085 + .02 * (ax / .7) ** 2 + .03 * step(.5, .72, ax); rf = spl([-2, -1.6, -.6, .4, .95, 1.3], [1.835, 1.862, 1.88, 1.872, 1.838, 1.79])
    def gh(x, s, z): ax = np.abs(x); return rmax(rmax(rmax(ax - G(z) + tp(s), z - rf(s) + .045 * (ax / .65) ** 2.2, .10), rmax((s - wsS(ax, z)) * .78, bkS(ax, z) - s, .01), .055), .90 - z, .02)
    f = (lambda x, s, z: rmax(rmin(low(x, s, z), gh(x, s, z), .014), .33 - s, .03)) if pick else (lambda x, s, z: rmin(low(x, s, z), gh(x, s, z), .014)); B = solid(f, (-.02, -2.0, .19), (.84, 2.02, 1.92), .012).cut(lambda x, s, z: x)[0]
    for a in (FA,) if pick else (FA, RA): B, _ = B.cut(lambda x, s, z: np.where(x > .45, np.hypot(s - a, z - WR) - .338, 1.0))
    near = lambda s, z: np.minimum(np.hypot(s - FA, z - WR), np.hypot(s - RA, z - WR)); walls('liner', B.skirt(.28, lambda x, s, z: (x > .45) & (near(s, z) < .341), A([-1, 0, 0])), 'black')
    # front: windscreen, lamps, dark grille panel, plastic bumper
    w = lambda x, s, z: np.where(s > .9, poly(x, z, [(-.9, 1.045), (.665, 1.045), (.565, 1.690), (.40, 1.735), (-.9, 1.75)], .06), 1.0); B, g = B.cut(w); r, g = g.cut(lambda x, s, z: w(x, s, z) + .022); skin('wsr', r.off(.002), 'rubber'); walls('wsw', r.off(.002).skirt(.012), 'rubber'); skin('ws', g.off(-.004), 'glass')
    hl = lambda x, s, z: np.where(s > 1.4, poly(x, z, [(.445, .655), (.700, .655), (.690, .815), (.445, .815)], .018), 1.0); B, L = B.cut(hl); skin('hc', L.off(.001), 'clear'); skin('hb', L.off(-.045), 'silver'); walls('hw', L.skirt(.048), 'silver'); r = B.cut(lambda x, s, z: hl(x, s, z) - .010)[1]; skin('hr', r.off(.003), 'dark')
    il = lambda x, s, z: np.where(s > 1.3, np.maximum(poly(x, z, [(.722, .655), (.95, .655), (.95, .815), (.712, .815)], .01), 1.62 - s), 1.0); B, L = B.cut(il); skin('ic', L, 'amber')
    gr = lambda x, s, z: np.where(s > 1.5, poly(x, z, [(-1, .672), (.425, .672), (.425, .798), (-1, .798)], .012), 1.0); B, L = B.cut(gr); walls('gw', L.skirt(.03), 'black'); skin('gb', L.off(-.03), 'black'); m = L.cut(lambda x, s, z: np.minimum.reduce([np.abs(z - q) for q in (.690, .714, .738, .762, .784)]) - .006)[1]; skin('gm', m.off(-.004), 'plastic'); walls('gmw', m.off(-.004).skirt(.02), 'plastic')
    for sx in (1, -1): s = front_of(f, .56, .735); lathe('bulb', [(0, .0), (.015, -.005), (.018, -.03)], 'bulb', (.565 * sx, s - .015, .735), 16, 's')
    bm = lambda x, s, z: np.where(s > 1.50, np.abs(z - .385) - .098, 1.0); b = B.cut(bm)[1]; skin('bumpf', b.off(.035), 'plastic'); walls('bumpfw', b.off(.035).skirt(.036), 'plastic'); bs = b.cut(lambda x, s, z: np.maximum(np.abs(z - .40) - .022, x - .62))[1]; skin('bslot', bs.off(.0365), 'black')
    if not pick:
        bm = lambda x, s, z: np.where(s < -1.72, np.abs(z - .375) - .085, 1.0); b = B.cut(bm)[1]; skin('bumpr', b.off(.045), 'plastic'); walls('bumprw', b.off(.045).skirt(.046), 'plastic')
        # rear: hatch glass, tall lamps
        rg = lambda x, s, z: np.where(s < -1.6, poly(x, z, [(-.9, 1.12), (.60, 1.12), (.535, 1.66), (-.9, 1.68)], .06), 1.0); B, g = B.cut(rg); r, g = g.cut(lambda x, s, z: rg(x, s, z) + .02); skin('rgr', r.off(.002), 'rubber'); walls('rgw', r.off(.002).skirt(.012), 'rubber'); skin('rg', g.off(-.004), 'glass')
        tl = lambda x, s, z: np.where(s < -1.7, np.maximum(poly(x, z, [(.655, .66), (.95, .66), (.95, 1.02), (.655, 1.02)], .012), s + 1.86), 1.0); B, L = B.cut(tl)
        for m, a, b in (('red', .60, .79), ('amber', .794, .90), ('white', .904, 1.1)): L2 = L.cut(lambda x, s, z: np.maximum(a - z, z - b))[1]; skin('tl' + m, L2.off(.004), m)
        walls('tlw', L.off(.004).skirt(.01), 'dark')
    # shut lines and side panes
    dfr = [(1.30, .62), (1.30, .80), (1.335, .98), (1.29, 1.06), (.86, 1.70)]; arcF = [(FA - .36 * math.cos(t), WR + .36 * math.sin(t)) for t in np.linspace(.0, 2.35, 12)]
    door = [[(.52, .33), (.52, 1.745)], [(.52, .33), (.77, .33)], arcF, [(FA + .36 * .7, WR + .36 * .72), (1.30, .62)], dfr, [(.86, 1.70), (.80, 1.745), (.52, 1.752)]]
    gap = lambda x, s, z: np.where((x > .45) & (s > .3), np.minimum.reduce([line(s, z, p) for p in door]) - .0030, 1.0)
    fwin = lambda x, s, z: np.where(x > .45, poly(s, z, [(1.235, 1.075), (.835, 1.655), (.585, 1.680), (.585, 1.075)], .04), 1.0)
    mwin = lambda x, s, z: np.where(x > .45, poly(s, z, [(.40, 1.075), (.40, 1.670), (-.56, 1.670), (-.56, 1.075)], .05), 1.0); rwin = lambda x, s, z: np.where(x > .45, poly(s, z, [(-.70, 1.075), (-.70, 1.670), (-1.66, 1.650), (-1.74, 1.075)], .05), 1.0)
    hatch = lambda x, s, z: np.where(s < -1.7, line(x, z, [(-.1, .475), (.635, .475), (.64, 1.03), (.60, 1.74), (-.1, 1.76)]) - .003, 1.0); track = lambda x, s, z: np.where((x > .6), np.maximum(np.abs(z - .985) - .009, np.abs(s + 1.13) - .56), 1.0)
    dopen = lambda x, s, z: np.where(x > .3, poly(s, z, [(.46, .36), (.46, 1.725), (-.63, 1.725), (-.63, .36)], .05), 1.0); sgap = lambda x, s, z: np.abs(dopen(x, s, z)) - .003
    B = B.cut(gap)[0]
    if pick:      # back wall with a window
        bw = lambda x, s, z: np.where(s < .6, poly(x, z, [(-.9, 1.16), (.52, 1.16), (.47, 1.62), (-.9, 1.64)], .05), 1.0); B, g = B.cut(bw); r, g = g.cut(lambda x, s, z: bw(x, s, z) + .02); skin('bwr', r.off(.002), 'rubber'); skin('bwg', g.off(-.004), 'glass'); Bg, tr = B, None
    else: B = B.cut(hatch)[0]; Bg, tr = B.cut(track)
    def pane(sk, win, name, off=.002, bar=None, tint='tint'):
        sk, g = sk.cut(win); r, g = g.cut(lambda x, s, z: win(x, s, z) + .020); P(name + 'r', r.off(off), 'rubber'); Wl(name + 'w', r.off(off).skirt(.012), 'rubber')
        if bar is not None: b = g.cut(lambda x, s, z: np.abs(s - bar) - .009)[1]; P(name + 'b', b.off(.001), 'dark')
        P(name + 'g', g.off(-.005), tint); return sk
    for sd in (1, -1):
        def P(n, k, m): return skin(n, k if sd > 0 else k.other(), m, False)
        def Wl(n, k, m): return walls(n, k if sd > 0 else k.other(), m, False)
        b = Bg; P('track', tr.off(-.012), 'dark') if tr else None; b = pane(b, fwin, 'fw', tint='glass'); 
        if pick: shell = b
        elif sd > 0:
            shell, D = b.cut(dopen); shell = pane(shell, rwin, 'rw', bar=-1.2); Wl('dow', shell.skirt(.07, lambda x, s, z: np.abs(dopen(x, s, z)) < .004, A([-1, 0, 0])), 'paint')
            D = D.cut(lambda x, s, z: -dopen(x, s, z) - .004)[0]; q = pane(D.move(.055, -.98, 0), lambda x, s, z: mwin(x - .055, s + .98, z), 'dw', bar=-1.06); P('door', q, 'paint'); Wl('doorw', q.skirt(.03), 'paint'); inn = q.off(-.03).flip(); put('dooriv', inn.V, inn.F, 'cream', -inn.normals())
            box('dhand', (.835, -.70, .930), (.856, -.56, .955), 'dark', .008); 
        else: shell = pane(pane(b, mwin, 'mw', bar=-.08), rwin, 'rw', bar=-1.2)
        P('body', shell, 'paint'); inn = shell.off(-.030).flip().cut(lambda x, s, z: z - (.55 if pick else .42))[0]; inn = inn if sd > 0 else Skin(inn.V * [-1, 1, 1], inn.F[:, ::-1], None); put('innr', inn.V, inn.F, 'cream', None)
        Wl('gaps', shell.skirt(.02, lambda x, s, z: (gap(x, s, z) < .003) | (False if pick else hatch(x, s, z) < .003)), 'black')
        hx = (float(W(.93)) + .0) * sd; a, c = sorted((hx + .010 * sd, hx + .030 * sd)); box('hand', (a, .56, .925), (c, .70, .948), 'dark', .007)
    # running boards, mirrors, wipers, aerial, plates, words
    tube('mst', [(.735, 1.25, 1.10), (.80, 1.30, 1.13), (.86, 1.30, 1.17)], .010, 'dark', 10, mirror=True, smooth=16); box('mir', (.80, 1.255, 1.10), (.945, 1.31, 1.30), 'plastic', .022, True); box('mirg', (.812, 1.2525, 1.112), (.933, 1.257, 1.288), 'silver', .015, True)
    for x in (.12, -.50): p = [(x + d, wsS(abs(x + d), z) + e, z) for d, z, e in ((0, 1.03, .03), (.05, 1.10, .022), (.36, 1.22, .015), (.44, 1.25, .015))]; tube('wip', p, .006, 'black', 8)
    s = front_of(f, 0, .40); no = 'AB 8127 KN' if pick else 'B 2468 NKR'; plate(0, s + .045, .40, txt=no)
    if pick: return bed(FA, RA, WR, no)
    plate(0, -1.955, .60, back=True, txt='B 2468 NKR'); box('hbar', (-.20, -1.965, .690), (.20, -1.935, .715), 'dark', .006)
    mat('yel', (.98, .80, .12), .4); z = 1.13; box('route', (-.50, wsS(.3, 1.13) - .052, 1.065), (.10, wsS(.3, 1.13) - .040, 1.185), 'white', .004, rot=('x', 0)); text('rt', 'M 24  SENIN - SLIPY', .055, 'black', (-.20, wsS(.3, 1.13) - .0385, 1.125), (90, 0, 0), .0004, FONT)
    for sd in (1, -1): 
        text('no', 'M 24', .15, 'white', ((float(W(.76)) + .002) * sd, .87, .775), (90 + 1, 0, 90 * sd + (0 if sd > 0 else 0)), .0006, FONT)
    text('nob', 'M 24', .13, 'white', (0, -1.949, .92), (90, 0, 180), .0006, FONT)
    # wheels
    for s in (FA, RA): tyre('ty', (.700, s, WR), WR, .165, .178, mirror=True); steelwheel('sw', (.700, s, WR), .178, .15, 'hub', True, cap='dark')
    # inside: two long benches, front seats, wheel
    box('floor', (-.70, -1.85, .30), (.70, 1.55, .40), 'plastic', .02); box('under', (-.6, -1.8, .20), (.6, 1.7, .30), 'black', .02)
    for sd, s1 in ((1, -.62), (-1, .38)): a, c = sorted((.33 * sd, .70 * sd)); box('bn', (a, -1.78, .66), (c, s1, .77), 'vinyl', .035, seg=4); box('bnb', (a + .02, -1.76, .40), (c - .02, s1 - .02, .66), 'cabin', .01); a, c = sorted((.640 * sd, .715 * sd)); box('bnk', (a, -1.78, .80), (c, s1, 1.05), 'vinyl', .03)
    box('mid', (-.68, .42, .40), (.68, .50, 1.06), 'cabin', .02)
    for sd in (1, -1): seat(.36 * sd, .60, .52, .50, 'vinyl')
    box('dash', (-.60, 1.36, .86), (.60, 1.56, 1.03), 'cabin', .05); lathe('st', [(.19 + .011 * math.cos(t), .011 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'dark', (0, 0, 0), 48); o = bpy.context.collection.objects[-1]; o.location = (-.36, -1.22, 1.04); o.rotation_euler = (0, math.radians(48), math.radians(90)); tube('grab', [(-.35, .40, 1.72), (-.35, -1.75, 1.70)], .012, 'chrome', 10); tube('grabp', [(.66, .43, .75), (.62, .43, 1.35)], .011, 'chrome', 10)
    from driver import rider; rider('angkot')
def bed(FA, RA, WR, no):      # the open bed of the pickup, its frame and the two seats in the cab
    zf = .66; box('rail', (.30, -2.0, .40), (.37, 1.5, .52), 'dark', .008, True); [box('cross', (-.32, s - .03, .42), (.32, s + .03, .50), 'dark', .006) for s in (-1.9, -1.2, -.4, .2)]
    box('bedf', (-.78, -2.06, zf - .045), (.78, .27, zf), 'paint', .008); [box('bedr', (-.755, s - .018, zf), (.755, s + .018, zf + .012), 'paint', .004) for s in np.linspace(-1.9, .12, 12)]
    for sx in (1, -1):
        a, c = sorted((.755 * sx, .790 * sx)); box('bside', (a, -2.06, zf), (c, .27, zf + .315), 'paint', .012); [box('bpan', (min(.789 * sx, .796 * sx), s0 + .05, zf + .05), (max(.789 * sx, .796 * sx), s0 + .68, zf + .265), 'paint', .006) for s0 in (-2.04, -1.27, -.50)]
        [box('bhin', (min(.79 * sx, .803 * sx), s - .03, zf - .06), (max(.79 * sx, .803 * sx), s + .03, zf + .03), 'dark', .004) for s in (-1.75, -.9, -.05)]; tube('hook', [(.80 * sx, -2.0, zf - .06), (.815 * sx, -1.0, zf - .065), (.80 * sx, .2, zf - .06)], .008, 'dark', 8)
        for m, q0, q1 in (('red', .50, .62), ('amber', .625, .70), ('white', .705, .76)): box('tlamp', (min(q0 * sx, q1 * sx), -2.085, .47), (max(q0 * sx, q1 * sx), -2.05, .575), m, .008)
        box('flap', (min(.50 * sx, .74 * sx), RA - .50, .16), (max(.50 * sx, .74 * sx), RA - .485, .58), 'rubber', .004)
    box('btail', (-.755, -2.085, zf), (.755, -2.055, zf + .315), 'paint', .012); box('bhead', (-.755, .245, zf), (.755, .275, zf + .40), 'paint', .012); tube('bguard', [(-.70, .26, zf + .38), (-.70, .26, 1.62), (-.62, .26, 1.70), (.62, .26, 1.70), (.70, .26, 1.62), (.70, .26, zf + .38)], .019, 'dark', 12); [tube('bguard', [(x, .26, zf + .38), (x, .26, 1.70)], .013, 'dark', 8) for x in (-.25, .25)]
    box('rbar', (-.74, -2.10, .40), (.74, -2.05, .47), 'dark', .01); plate(0, -2.105, .535, back=True, txt=no); text('nob', 'REJEKI LANCAR', .13, 'red', (0, -2.0865, zf + .16), (90, 0, 180), .0008, FONT); tube('axr', [(-.66, RA, WR), (.66, RA, WR)], .045, 'dark', 12); lathe('diff', [(0, .11), (.07, .10), (.12, .04), (.12, -.04), (.07, -.10), (0, -.11)], 'dark', (0, RA, WR), 20, 's')
    for s in (FA, RA): tyre('ty', (.700, s, WR), WR, .165, .178, mirror=True); steelwheel('sw', (.700, s, WR), .178, .15, 'hub', True, cap='dark')
    box('floor', (-.70, .42, .36), (.70, 1.55, .42), 'plastic', .02)
    for sd in (1, -1): box('cush', (min(.12 * sd, .60 * sd), .54, .58), (max(.12 * sd, .60 * sd), .98, .74), 'vinyl', .05, seg=4); box('backr', (min(.12 * sd, .60 * sd), .42, .70), (max(.12 * sd, .60 * sd), .54, 1.24), 'vinyl', .05, seg=4, rot=('x', 4)); box('hrest', (min(.22 * sd, .50 * sd), .40, 1.27), (max(.22 * sd, .50 * sd), .49, 1.43), 'vinyl', .035, seg=4)
    box('dash', (-.60, 1.36, .86), (.60, 1.56, 1.03), 'cabin', .05); lathe('st', [(.19 + .011 * math.cos(t), .011 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'dark', (0, 0, 0), 48); o = bpy.context.collection.objects[-1]; o.location = (-.36, -1.22, 1.04); o.rotation_euler = (0, math.radians(48), math.radians(90))
    from driver import rider; rider('angkot')
