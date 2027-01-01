# The six-wheeled cab-over that the timber truck, the fire engine and the sound truck share. Our own design
from kit import *; from car import plate, seat
FA, RA, R = 2.24, -1.45, .40
def cab(visor='DOA IBU', ink='inkr', name='KIRANA DIESEL', no='KT 8214 NK'):
    F = spl([.45, .62, .85, 1.10, 1.24, 1.35], [3.00, 3.045, 3.06, 3.05, 3.03, 2.98]); G = spl([.5, .9, 1.25, 1.7, 2.0, 2.15], [.915, .935, .925, .885, .845, .80])
    fs = lambda ax, z: np.where(z < 1.24, F(z), 3.03 - (z - 1.24) * .27 - .06 * np.clip(z - 1.85, 0, 1)) - .035 * (ax / .85) ** 2.4 - .10 * step(.66, .95, ax) ** 1.6
    def shell(x, s, z):
        ax = np.abs(x); w = G(z) + .008 * np.exp(-((z - 1.20) / .016) ** 2) - .010 * np.exp(-((z - 1.02) / .07) ** 2) + .022 * step(.60, .50, np.hypot(s - FA, z - R)) * step(.1, .35, z); return rmax(rmax(rmax(ax - w, z - (2.125 + .02 * step(2.6, 2.0, s) - .035 * (ax / .85) ** 2.2), .10), rmax((s - fs(ax, z)) * .97, 1.47 - s, .01), .065), .52 - z, .03)
    B = solid(shell, (-.02, 1.42, .46), (1.02, 3.12, 2.20), .0125).cut(lambda x, s, z: x)[0]
    arch = lambda x, s, z: np.where(x > .5, np.hypot(s - FA, z - R) - .485, 1.0); B, _ = B.cut(arch); walls('liner', B.skirt(.34, lambda x, s, z: (x > .5) & (np.hypot(s - FA, z - R) < .490), A([-1, 0, 0])), 'black')
    w = lambda x, s, z: np.where(s > 2.4, poly(x, z, [(-.9, 1.335), (.815, 1.335), (.755, 1.900), (.70, 1.930), (-.9, 1.945)], .06), 1.0); B, g = B.cut(w); r, g = g.cut(lambda x, s, z: w(x, s, z) + .022); skin('wsr', r.off(.003), 'rubber'); walls('wsw', r.off(.003).skirt(.012), 'rubber'); skin('ws', g.off(-.004), 'glass')
    # dark nose panel with lamps, badge bar and ribs; bumper below
    gr = lambda x, s, z: np.where(s > 2.6, poly(x, z, [(-1, .800), (.520, .800), (.520, 1.030), (.45, 1.060), (-1, 1.060)], .02), 1.0); B, L = B.cut(gr); walls('gw', L.skirt(.035), 'black'); skin('gb', L.off(-.035), 'black'); m = L.cut(lambda x, s, z: np.minimum.reduce([np.abs(z - q) for q in (.825, .858, .891, .924, .957)]) - .009)[1]; skin('gm', m.off(-.004), 'plastic'); walls('gmw', m.off(-.004).skirt(.02), 'plastic')
    hl = lambda x, s, z: np.where(s > 2.5, poly(x, z, [(.560, .800), (.860, .810), (.860, .985), (.560, 1.000)], .025), 1.0); B, L = B.cut(hl); skin('hc', L.off(.001), 'clear'); skin('hb', L.off(-.05), 'silver'); walls('hw', L.skirt(.052), 'silver'); r = B.cut(lambda x, s, z: hl(x, s, z) - .016)[1]; skin('hr', r.off(.006), 'chrome'); walls('hrw', r.off(.006).skirt(.008), 'chrome')
    for sx in (1, -1): q = (.70 * sx, front_of(shell, .70, .90, 3.4) - .022, .90); lathe('bulb', [(0, .010), (.03, .006), (.046, -.012)], 'bulb', q, 24, 's'); lathe('bulbr', [(.075, .010), (.066, .012), (.046, -.012)], 'chrome', q, 28, 's')
    il = lambda x, s, z: np.where(s > 2.4, poly(x, z, [(.885, .820), (1.0, .820), (1.0, .975), (.885, .985)], .01), 1.0); B, L = B.cut(il); skin('ic', L.off(.001), 'amber')
    B, C = B.cut(lambda x, s, z: np.where(s > 2.5, z - .735, 1.0)); skin('bumpf', C.off(.045), 'livery'); walls('bumpfw', C.off(.045).skirt(.05), 'livery'); 
    for sx in (1, -1): q = front_of(shell, .62, .62, 3.4) + .045; lathe('fog', [(0, .020), (.045, .014), (.055, .0)], 'clear', (.62 * sx, q, .625), 28, 's'); lathe('fogr', [(.066, -.004), (.064, .012), (.055, .014), (.055, -.01)], 'chrome', (.62 * sx, q, .625), 28, 's')
    box('bslot', (-.42, 3.085, .555), (.42, 3.098, .59), 'black', .005)
    # doors with windows, step, handle; back wall window
    door = [[(1.64, .94), (2.80, .94), (2.835, 1.20), (2.80, 1.30), (2.60, 1.99), (2.54, 2.045), (1.66, 2.055), (1.64, 2.03), (1.64, .94)]]; gap = lambda x, s, z: np.where(x > .5, line(s, z, door[0]) - .0032, 1.0); B = B.cut(gap)[0]
    fw = lambda x, s, z: np.where(x > .5, poly(s, z, [(2.72, 1.335), (2.535, 1.945), (1.745, 1.955), (1.745, 1.335)], .05), 1.0); B, g = B.cut(fw); r, g = g.cut(lambda x, s, z: np.maximum(fw(x, s, z) + .022, -np.abs(s - 2.44) + .010)); skin('fwr', r.off(.002), 'rubber'); walls('fww', r.off(.002).skirt(.012), 'rubber'); skin('fwg', g.off(-.005), 'glass')
    bw = lambda x, s, z: np.where(s < 1.6, poly(x, z, [(-.9, 1.42), (.55, 1.42), (.53, 1.88), (-.9, 1.88)], .06), 1.0); B, g = B.cut(bw); r, g = g.cut(lambda x, s, z: bw(x, s, z) + .02); skin('bwr', r.off(.002), 'rubber'); skin('bwg', g.off(-.004), 'glass')
    B, V = B.cut(lambda x, s, z: np.where((x > .5) | (s > 2.6), np.maximum(z - 1.165, 1.085 - z), 1.0)); skin('liv', V, 'livery'); walls('gaps', B.skirt(.02, lambda x, s, z: gap(x, s, z) < .0035), 'black'); skin('body', B, 'paint'); inn = B.off(-.03).flip().cut(lambda x, s, z: z - .80)[0]; put('innr', inn.V, inn.F, 'cabin2', -inn.normals(), mirror=True)
    box('hand', (.935, 1.72, 1.225), (.962, 1.86, 1.250), 'dark', .008, True); box('stepf', (.62, 2.80, .50), (.93, 2.98, .54), 'frame', .01, True)
    # mirrors on long arms, sun visor with words, wipers, roof lamps, aerial
    for sx in (1, -1):
        tube('mst', [(.86 * sx, 2.78, 1.86), (1.02 * sx, 2.90, 1.84), (1.08 * sx, 2.92, 1.80), (1.08 * sx, 2.92, 1.36), (1.02 * sx, 2.90, 1.32), (.93 * sx, 2.86, 1.30)], .010, 'dark', 10, smooth=50); a, b = sorted((1.00 * sx, 1.17 * sx)); box('mir', (a, 2.905, 1.42), (b, 2.945, 1.78), 'plastic', .02); box('mirg', (a + .012, 2.901, 1.435), (b - .012, 2.906, 1.765), 'silver', .012)
    P = [[(x, 2.835 - .035 * (abs(x) / .85) ** 2.4 + d, z) for x in np.linspace(-.80, .80, 13)] for d, z in ((-.03, 2.06), (.10, 1.985), (.155, 1.925))]; sheet('visor', P, 'livery', .012); text('st', visor, .095, ink, (0, 2.965, 1.983), (55, 0, 0), .0008, FONT)
    for x in (.60, .02): tube('wip', [(x, 3.045, 1.29), (x - .06, 3.030, 1.37), (x - .30, 3.005, 1.46), (x - .46, 2.995, 1.47)], .007, 'black', 8)
    for x in (-.55, 0, .55): box('rl', (x - .055, 2.56, 2.125), (x + .055, 2.63, 2.165), 'amber', .012)
    text('nob', name, .088, 'dark', (0, front_of(shell, 0, 1.125, 3.4) + .002, 1.125), (90, 0, 0), .0008, FONT); plate(0, front_of(shell, 0, .655, 3.4) + .054, .645, txt=no)
def chassis(no='KT 8214 NK'):
    # chassis: rails, cross pieces, axles, springs, tank, battery box, spare wheel, mudguards
    box('rail', (.33, -3.02, .60), (.42, 2.95, .78), 'frame', .008, True); [box('cross', (-.34, s - .04, .63), (.34, s + .04, .74), 'frame', .008) for s in (-2.9, -2.1, -.8, .1, .95, 1.5)]
    tube('axf', [(-.72, FA, R - .03), (.72, FA, R - .03)], .045, 'frame', 12); tube('axr', [(-.72, RA, R), (.72, RA, R)], .065, 'frame', 14); lathe('diff', [(0, .17), (.10, .15), (.17, .06), (.18, 0), (.17, -.06), (.10, -.15), (0, -.17)], 'frame', (0, RA, R), 28, 's'); tube('shaft', [(0, RA + .1, R + .03), (0, 1.5, .62)], .04, 'frame', 12)
    for s in (FA, RA): [sheet('leaf', [[(x, s + d, R + .09 + .028 * q + .10 * (d / .6) ** 2) for x in (.335, .415)] for d in np.linspace(-.6 + q * .09, .6 - q * .09, 9)], 'frame', .016, True) for q in range(4)]
    tube('tank', [(.68, .05, .60), (.68, .78, .60)], .20, 'steel', 32, squash=(1, 1)); [tube('strap', [(.68 + .205 * math.cos(t), s, .60 + .205 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 33)], .009, 'dark', 6) for s in (.2, .62)]; box('batt', (-.88, .15, .42), (-.50, .70, .76), 'frame', .02)
    tyre('spt', (0, 0, 0), .38, .19, .215); o = bpy.context.collection.objects[-1]; o.rotation_euler = (0, math.radians(90), 0); o.location = (0, 2.44, .50)      # the spare lies flat under the bed
    for sx in (1, -1): box('flap', (min(.55 * sx, .98 * sx), -2.02, .28), (max(.55 * sx, .98 * sx), -2.005, .78), 'rubber', .004); 
    box('rbar', (-.92, -3.06, .52), (.92, -3.00, .62), 'livery', .01); [box('rbl', (.60 * sx - .02, -3.03, .55), (.60 * sx + .02, -2.95, .82), 'frame', .006) for sx in (1, -1)]
    for sx in (1, -1):
        for m, a, b in (('red', .56, .72), ('amber', .73, .82), ('white', .83, .90)): box('rlamp', (min(a * sx, b * sx), -3.085, .70), (max(a * sx, b * sx), -3.05, .80), m, .008)
        box('rlb', (min(.54 * sx, .92 * sx), -3.052, .685), (max(.54 * sx, .92 * sx), -3.02, .815), 'dark', .008)
    plate(0, -3.066, .57, back=True, txt=no)
def wheels():
    # wheels: single in front, double behind
    tyre('tf', (.80, FA, R), R, .21, .225, mirror=True); steelwheel('rf', (.80, FA, R), .225, .20, 'hub', True, cap='steel'); tyre('tr', (.86, RA, R), R, .20, .225, mirror=True); tyre('ts', (.63, RA, R), R, .20, .225, mirror=True)
    lathe('rr', [(.229, .095), (.221, .10), (.211, .09), (.207, -.03), (.185, -.075), (.12, -.082), (.115, -.05), (.10, .035), (.085, .055), (0, .058)], 'hub', (.86, RA, R), 48, mirror=True); lathe('rs', [(.225, -.10), (.215, -.08), (.20, 0), (0, 0)], 'dark', (.63, RA, R), 32, mirror=True, side=-1)
    for q in range(6): t = q * math.pi / 3; lathe('rn', [(0, .016), (.011, .014), (.012, 0)], 'steel', (.775, RA + .152 * math.cos(t), R + .152 * math.sin(t)), 6, mirror=True)
def inside():
    # cab inside
    box('floor', (-.86, 1.52, .78), (.86, 2.90, .84), 'black', .02); box('hump', (-.20, 1.52, .84), (.20, 2.4, 1.06), 'cabin', .04); box('dash', (-.82, 2.66, 1.06), (.82, 2.92, 1.30), 'cabin', .05)
    for sx in (1, -1): seat(.46 * sx, 1.87, .90, .50, 'vinyl')
    lathe('st', [(.215 + .013 * math.cos(t), .013 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 13)], 'dark', (0, 0, 0), 40); o = bpy.context.collection.objects[-1]; o.location = (-.46, -2.49, 1.43); o.rotation_euler = (0, math.radians(55), math.radians(90)); tube('col', [(-.46, 2.51, 1.41), (-.46, 2.70, 1.15)], .022, 'dark', 10)
