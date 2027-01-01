# Sound horeg truck: the shared cab under a wall of bass cabinets with rings of light, a generator and a sign. Our own design and an invented name
from kit import *; from lorry import cab, chassis, wheels, inside
def build(paint=(.20, .05, .42)):
    mat('paint', paint, .26, .1, 1.0, dirt=.12); mat('livery', (.98, .70, .04), .32, 0, .8, dirt=.12); mat('frame', (.10, .10, .11), .6, .2, dirt=.4); mat('hub', (.85, .62, .10), .35, .5, dirt=.3); mat('vinyl', (.30, .10, .08), .5); mat('inkr', (.60, .02, .22), .5); mat('inkw', (.96, .95, .90), .4); mat('floorw', (.36, .24, .14), .8, bump=(60, .5), dirt=.3)
    mat('cabw', (.045, .045, .05), .7, bump=(300, .4)); mat('cabb', (.04, .07, .20), .6, bump=(300, .4)); mat('cone', (.085, .085, .09), .75); mat('cap', (.03, .03, .032), .3, 0, .5); mat('surr', (.02, .02, .022), .6); mat('gen', (.95, .74, .05), .4, 0, .6, dirt=.2); mat('blue2', (.04, .10, .45), .3); mat('board', (.55, .02, .30), .35, 0, .7)
    cab('HOREG', 'inkr', 'KIRANA DIESEL', 'N 2026 HRG'); chassis('N 2026 HRG'); wheels(); inside()
    [box('beam', (-1.06, s - .04, .80), (1.06, s + .04, .90), 'frame', .008) for s in np.linspace(-2.85, 1.15, 8)]; box('deck', (-1.10, -3.04, .90), (1.10, 1.30, .955), 'floorw', .008); box('skirtb', (1.085, -3.04, .74), (1.105, 1.30, .955), 'livery', .006, True)
    w, h, z0 = .70, .535, .96; cones = []
    def speaker(at, ax, side, col, k, kind):      # one cabinet front: rubber ring, paper cone, cap, and its ring of light
        p = tuple(at)
        if kind == 'bass':
            lathe('surr', [(.246, .0), (.250, .012), (.235, .020), (.222, .010)], 'surr', p, 36, ax, side=side); lathe('cone', [(.224, .010), (.17, -.030), (.085, -.075)], 'cone', p, 36, ax, side=side); lathe('cap', [(.088, -.074), (.070, -.046), (.035, -.032), (0, -.028)], 'cap', p, 24, ax, side=side)
            lathe('sirr' if k % 2 else 'sirb', [(.262 + .0075 * math.cos(t), .010 + .0075 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 5)], 'red' if k % 2 else 'blue2', p, 20, ax, side=side)
    col = [-2.67 + .70 * i for i in range(5)]
    for r in range(5):
        for i, s in enumerate(col):
            z = z0 + r * h; top = r == 4; m = 'cabb' if (i + r) % 5 == 2 else 'cabw'
            box('cabi', (.40, s - w / 2 + .004, z + .004), (1.07, s + w / 2 - .004, z + h - .004), m, .012, True, seg=2)
            if not top:
                for sx in (1, -1): speaker((1.073 * sx, s, z + h / 2), 'x', sx, m, i + r, 'bass')
            else:      # high notes: three wide horns
                for q in range(3): zz = z + .10 + q * .165; box('horn', (1.060, s - .29, zz - .055), (1.074, s + .29, zz + .055), 'cap', .012, True); box('hornl', (1.070, s - .25, zz - .012), (1.078, s + .25, zz + .012), 'steel', .004, True)
            for q in (-1, 1): box('hnd', (1.066, s + q * .315 - .012, z + .18), (1.080, s + q * .315 + .012, z + .34), 'dark', .005, True) if top else None
        for i, x in enumerate((-.713, 0, .713)):      # the wall that faces back
            z = z0 + r * h; box('cabr', (x - .352, -3.055, z + .004), (x + .352, -2.55, z + h - .004), 'cabb' if (i + r) % 2 else 'cabw', .012, seg=2)
            if r < 4: speaker((x, -3.058, z + h / 2), 's', -1, None, i + r, 'bass')
            else: [box('hornb', (x - .29, -3.062, z + .10 + q * .165 - .055), (x + .29, -3.050, z + .10 + q * .165 + .055), 'cap', .012) for q in range(3)]
    zt = z0 + 5 * h
    # sign boards on top with bulbs along the edge, moving lamps, straps, generator with its own exhaust
    for sx in (1, -1): box('sign', (min(1.00 * sx, 1.05 * sx), -2.95, zt + .03), (max(1.00 * sx, 1.05 * sx), .78, zt + .40), 'board', .012); text('nob', 'KIRANA HOREG AUDIO', .265, 'inkw', (1.0515 * sx, -1.08, zt + .215), (90, 0, 90 * sx), .002, FONT)
    for sx in (1, -1):
        for k, s in enumerate(np.linspace(-2.88, .70, 19)): [lathe('sirr' if k % 2 else 'sirb', [(0, .018), (.014, .012), (.017, 0)], 'red' if k % 2 else 'blue2', (1.05 * sx, s, z), 6, side=sx) for z in (zt + .055, zt + .375)]
    box('signb', (-1.0, -3.02, zt + .03), (1.0, -2.97, zt + .40), 'board', .012); text('nob', 'GETAR SAMPAI TULANG', .150, 'inkw', (0, -3.0215, zt + .215), (90, 0, 180), .002, FONT)
    for s in (-2.3, -1.3, -.3, .5):
        for x in (-.45, .45): box('mhb', (x - .13, s - .13, zt), (x + .13, s + .13, zt + .09), 'dark', .02); tube('mhy', [(x - .13, s, zt + .08), (x - .14, s, zt + .28)], .018, 'dark', 8); tube('mhy', [(x + .13, s, zt + .08), (x + .14, s, zt + .28)], .018, 'dark', 8); k = solid(lambda a, b, c: rmax(np.hypot(a - x, b - s) - .105 - .02 * (c - zt - .28), np.abs(c - zt - .28) - .15, .03), (x - .16, s - .16, zt + .10), (x + .16, s + .16, zt + .46), .012, 2); put('mh', k.V, k.F, 'dark', k.normals()); lathe('mhl', [(0, .012), (.085, .010), (.095, 0)], 'clear', (x, s, zt + .428), 24, 'z')
    for s in (-1.9, .0): tube('strap', [(-1.095, s, .97), (-1.095, s, zt - .01), (-1.06, s, zt + .012), (1.06, s, zt + .012), (1.095, s, zt - .01), (1.095, s, .97)], .010, 'livery', 6)
    box('gen', (-.92, .56, .98), (.92, 1.26, 2.02), 'gen', .03); [box('louv', (.915, .64, 1.14 + q * .075), (.930, 1.18, 1.17 + q * .075), 'dark', .006, True) for q in range(9)]; tube('genx', [(.55, .9, 2.0), (.55, .9, 2.40), (.55, 1.0, 2.50)], .045, 'steel', 12, smooth=20)
    from driver import rider; rider('truck')
