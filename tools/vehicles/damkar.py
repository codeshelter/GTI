# Fire engine: the shared six-wheeled cab with a water tank, lockers, hoses, a ladder and a water cannon that turns. Our own design
from kit import *; from lorry import cab, chassis, wheels, inside, RA, R
def build(paint=(.70, .025, .03)):
    mat('plate', (.70, .02, .03), .4); mat('plateink', (.95, .95, .93), .4); mat('paint', paint, .26, 0, 1.0, dirt=.12); mat('livery', (.93, .93, .90), .32, 0, .9, dirt=.12); mat('frame', (.10, .10, .11), .6, .2, dirt=.4); mat('hub', (.78, .10, .08), .4, .2, dirt=.3); mat('vinyl', (.12, .12, .13), .5); mat('inkr', (.66, .02, .03), .5); mat('inkw', (.95, .95, .93), .4); mat('yellow', (.98, .82, .05), .35, 0, .6); mat('hose', (.80, .74, .58), .85); mat('hose2', (.10, .10, .11), .7); mat('brass', (.80, .58, .22), .25, 1); mat('dial', (.95, .95, .92), .4); mat('blue2', (.04, .10, .45), .3)
    cab('AWAS API', 'inkr', 'KIRANA DIESEL', 'KT 113 API'); chassis('KT 113 API'); wheels(); inside()
    f = lambda x, s, z: rmax(rmax(rmax(np.abs(x) - 1.08, z - 2.30, .06), rmax(s - 1.28, -3.02 - s, .01), .06), .64 - z, .02)
    B = solid(f, (-.02, -3.08, .58), (1.16, 1.34, 2.38), .0135).cut(lambda x, s, z: x)[0]; B = B.cut(lambda x, s, z: np.where(x > .4, np.hypot(s - RA, z - R) - .51, 1.0))[0]; walls('liner', B.skirt(.42, lambda x, s, z: (x > .4) & (np.hypot(s - RA, z - R) < .515), A([-1, 0, 0])), 'black')
    lo = [(.20, 1.17, .88), (-.88, .10, .88), (-2.02, -.98, 1.06), (-2.93, -2.12, .88)]; rect = lambda s, z, q: poly(s, z, [(q[0], q[2]), (q[1], q[2]), (q[1], 1.90), (q[0], 1.90)], .02); side = lambda g: (lambda x, s, z: np.where(x > .9, g(s, z), 1.0))
    # three roller shutters and one open locker with rolled hoses
    B, L = B.cut(side(lambda s, z: np.minimum.reduce([rect(s, z, q) for q in lo[1:]]))); walls('shw', L.skirt(.032), 'dark'); skin('shut', L.off(-.030), 'alloy'); skin('shrib', L.cut(lambda x, s, z: np.abs((z - .88) % .062 - .031) - .0055)[1].off(-.0275), 'steel')
    for q in lo[1:]: box('shbar', (1.048, q[0] + .03, q[2] + .015), (1.066, q[1] - .03, q[2] + .050), 'steel', .006, True)
    B, L = B.cut(side(lambda s, z: rect(s, z, lo[0]))); walls('lockw', L.skirt(.46, None, A([-1, 0, 0])), 'hose2'); skin('lockb', L.move(-.455), 'dark'); box('shelf', (.64, .21, 1.37), (1.05, 1.16, 1.39), 'alloy', .004, True)
    for s, z in ((.45, 1.63), (.92, 1.63), (.45, 1.13)):
        for k in range(5): lathe('roll', [(.045 + k * .038, .0), (.045 + k * .038, .07), (.060 + k * .038, .078), (.078 + k * .038, .07), (.078 + k * .038, 0)], 'hose', (.94, s, z), 30, mirror=True)
        lathe('rollc', [(0, .075), (.040, .075), (.045, .0)], 'brass', (.94, s, z), 18, mirror=True)
    lathe('ext', [(0, .0), (.085, .0), (.085, .36), (.05, .41), (.02, .42), (0, .42)], 'inkr', (.92, .86, .92), 24, 'z', mirror=True); tube('axe', [(.98, 1.06, .93), (.98, 1.06, 1.34)], .014, 'hose', 8, mirror=True); box('axeh', (.97, .99, 1.26), (.99, 1.13, 1.33), 'inkr', .004, True)
    # bands: a white one with the words, a yellow one that shines at night, slanted warning stripes behind
    B, V = B.cut(lambda x, s, z: np.where(s > -2.98, np.maximum(z - 2.20, 1.95 - z), 1.0)); skin('liv', V, 'livery'); B, V = B.cut(lambda x, s, z: np.where(s > -2.98, np.maximum(z - .83, .75 - z), 1.0)); skin('livg', V, 'yellow')
    B, V = B.cut(lambda x, s, z: np.where((s < -2.96) & (z < 1.02), np.sin((np.abs(x) + z) * 20.0), 1.0)); skin('chev', V.off(.001), 'yellow'); skin('body', B, 'paint')
    for sx in (1, -1): text('nob', 'PEMADAM KEBAKARAN', .175, 'inkr', (1.0815 * sx, -.55, 2.073), (90, 0, 90 * sx), .001, FONT); text('nob', '113', .17, 'inkr', (1.0815 * sx, 1.0, 2.073), (90, 0, 90 * sx), .001, FONT); text('nob', 'PANTANG PULANG SEBELUM PADAM', .060, 'inkr', (1.0815 * sx, -2.45, 2.073), (90, 0, 90 * sx), .001, FONT) if False else None
    # the back: pump panel with dials and valves, hose reel, words
    box('panel', (-.62, -3.045, 1.06), (.62, -3.018, 1.90), 'steel', .01)
    for k, x in enumerate((-.45, -.15, .15, .45)): lathe('dialr', [(.085, .0), (.085, .020), (.072, .024), (.070, .014), (0, .014)], 'chrome', (x, -3.045, 1.74), 30, 's', side=-1); lathe('dial', [(.069, 0), (0, .001)], 'dial', (x, -3.060, 1.74), 30, 's', side=-1); t = .7 + k * .9; box('needle', (x - .004, -3.066, 1.74), (x + .004, -3.062, 1.795), 'inkr', .001, rot=('s', math.degrees(t) - 90), at=(x, -3.064, 1.74))
    for x in (-.45, -.15, .15, .45): lathe('outlet', [(.0, .06), (.040, .06), (.050, .05), (.050, .0), (.062, .0), (.062, -.02)], 'brass', (x, -3.05, 1.50), 24, 's', side=-1); lathe('valve', [(.052 + .009 * math.cos(t), .05 + .009 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 9)], 'inkr', (x, -3.05, 1.24), 24, 's', side=-1); box('spoke', (x - .050, -3.104, 1.235), (x + .050, -3.096, 1.245), 'inkr', .003); tube('stem', [(x, -3.04, 1.24), (x, -3.10, 1.24)], .010, 'steel', 8)
    for sx in (1, -1): box('rstep', (min(.66 * sx, 1.0 * sx), -3.10, 1.02), (max(.66 * sx, 1.0 * sx), -3.0, 1.05), 'steel', .008); tube('grab', [(.84 * sx, -3.03, 1.2), (.84 * sx, -3.09, 1.22), (.84 * sx, -3.09, 1.84), (.84 * sx, -3.03, 1.86)], .014, 'chrome', 10, smooth=30)
    text('nob', 'DAMKAR SERBA BISA', .135, 'inkw', (0, -3.024, 2.08), (90, 0, 180), .0015, FONT)
    # roof: rails, ladder, two stiff suction pipes, light bar
    for sx in (1, -1): tube('rail', [(.98 * sx, 1.2, 2.30), (.98 * sx, 1.15, 2.43), (.98 * sx, -2.85, 2.43), (.98 * sx, -2.95, 2.30)], .018, 'chrome', 10, smooth=60); [tube('railp', [(.98 * sx, s, 2.28), (.98 * sx, s, 2.43)], .013, 'chrome', 8) for s in (.2, -.9, -2.0)]
    for x in (-.78, -.42): box('lad', (x - .020, -2.95, 2.36), (x + .020, .55, 2.43), 'alloy', .006)
    for s in np.linspace(-2.8, .42, 13): tube('rung', [(-.78, s, 2.395), (-.42, s, 2.395)], .014, 'alloy', 8)
    for x in (.42, .64): tube('suck', [(x, -2.85, 2.39), (x, .35, 2.39)], .062, 'hose2', 14); [lathe('suckr', [(.060, -.008), (.068, 0), (.060, .008)], 'dark', (x, s, 2.39), 14, 's') for s in np.linspace(-2.75, .25, 22)]; [lathe('suckc', [(0, .06), (.075, .06), (.075, -.06), (0, -.06)], 'brass', (x, s, 2.39), 18, 's') for s in (-2.85, .35)]
    box('sbase', (-.68, 1.90, 2.12), (.68, 2.14, 2.165), 'dark', .02); box('sirr', (.05, 1.92, 2.16), (.66, 2.12, 2.275), 'red', .03); box('sirb', (-.66, 1.92, 2.16), (-.05, 2.12, 2.275), 'blue2', .03); box('smid', (-.05, 1.94, 2.16), (.05, 2.10, 2.25), 'dark', .01)
    for sx in (1, -1): lathe('toa', [(.02, -.10), (.03, -.02), (.055, .05), (.095, .09), (.100, .09), (.060, .045), (.0, .0)], 'livery', (.42 * sx, 1.72, 2.24), 24, 's')
    # the water cannon stands on its own turntable
    lathe('monb', [(.0, .10), (.14, .10), (.16, .08), (.17, .0)], 'steel', (0, .78, 2.30), 32, 'z'); J = A([0, .78, 2.50])
    lathe('mon_a', [(0, .0), (.085, .0), (.085, .06), (.06, .09), (.055, .17), (0, .17)], 'inkr', tuple(J + [0, 0, -.10]), 24, 'z'); tube('mon_b', [J + [0, 0, .05], J + [0, -.10, .13], J + [0, -.05, .24], J + [0, .14, .26], J + [0, .50, .26]], .050, 'inkr', 14, smooth=40); lathe('mon_c', [(.050, .0), (.056, .30), (.048, .46), (.060, .50), (.066, .60), (.054, .60), (.040, .50), (0, .50)], 'brass', tuple(J + [0, .48, .26]), 24, 's')
    for sx in (1, -1): tube('mon_h', [J + [.05 * sx, -.02, .24], J + [.16 * sx, -.12, .25], J + [.16 * sx, -.30, .22]], .011, 'dark', 8, smooth=16); lathe('mon_g', [(0, .05), (.030, .045), (.030, -.045), (0, -.05)], 'dark', tuple(J + [.065 * sx, .05, .255]), 14, 'x')
    from driver import rider; rider('truck')
