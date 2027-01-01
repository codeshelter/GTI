# Timber truck: a six-wheeled cab-over with a wooden load bed, stacked with logs. Our own design
from kit import *; from lorry import cab, chassis, wheels, inside
def build(paint=(.92, .62, .06)):
    mat('plate', (.98, .74, .04), .4); mat('paint', paint, .30, 0, .9, dirt=.22); mat('livery', (.90, .89, .84), .34, 0, .8, dirt=.2); mat('frame', (.10, .10, .11), .6, .2, dirt=.4); mat('hub', (.72, .72, .70), .4, .5, dirt=.3); mat('plank', (.10, .33, .26), .62, bump=(60, .4), dirt=.3); mat('plank2', (.80, .60, .16), .62, bump=(60, .4), dirt=.3); mat('floorw', (.36, .24, .14), .8, bump=(60, .5), dirt=.3); mat('bark', (.27, .17, .10), .95, bump=(40, .9)); mat('bark2', (.34, .23, .15), .95, bump=(40, .9)); mat('cutw', (.74, .55, .34), .8, bump=(90, .3)); mat('ring', (.52, .34, .19), .85); mat('vinyl', (.30, .10, .08), .5); mat('inkr', (.62, .03, .03), .5)
    cab()
    chassis()
    # wooden bed: floor boards on beams, posts, painted side boards, painted tail board
    bw_, z0 = 1.00, .96; [box('beam', (-.98, s - .04, .80), (.98, s + .04, .90), 'frame', .008) for s in np.linspace(-2.85, 1.15, 8)]
    for k in range(9): x = -.98 + k * .218; box('board', (x, -3.02, .90), (x + .212, 1.30, z0), 'floorw', .006)
    for sx in (1, -1):
        for s in np.linspace(-2.98, 1.26, 6): box('post', (min(1.0 * sx, 1.055 * sx), s - .035, .80), (max(1.0 * sx, 1.055 * sx), s + .035, 1.70), 'frame', .006)
        for q in range(4): z = .985 + q * .175; box('sboard', (min(.965 * sx, 1.0 * sx), -3.02, z), (max(.965 * sx, 1.0 * sx), 1.30, z + .160), 'plank' if q != 2 else 'plank2', .008)
        [box('side_r', (min(1.055 * sx, 1.062 * sx), s - .03, .86), (max(1.055 * sx, 1.062 * sx), s + .03, .92), 'amber', .003) for s in (-2.1, -.3)]
    for q in range(6): z = .985 + q * .175; box('hboard', (-.965, 1.265, z), (.965, 1.30, z + .160), 'plank' if q not in (2, 5) else 'plank2', .008)
    for q in range(4): z = .985 + q * .175; box('tboard', (-.965, -3.055, z), (.965, -3.02, z + .160), 'plank' if q in (0, 3) else 'plank2', .008)
    text('nob', 'PULANG BAWA RINDU', .150, 'inkr', (0, -3.0565, 1.415), (90, 0, 180), .001, FONT); text('nob', 'jangan ngebut, ditunggu anak istri', .072, 'plank', (0, -3.0565, 1.235), (90, 0, 180), .001, FONT)
    for sx in (1, -1): box('hinge', (min(.80 * sx, .86 * sx), -3.066, .90), (max(.80 * sx, .86 * sx), -3.052, 1.70), 'frame', .005)
    # the load: five logs with rough bark and pale cut ends, chained down
    rng = np.random.default_rng(7)
    def log(x, z, r, s0, s1, m):
        ph = rng.uniform(0, 6.28, 6); a = np.arange(26) / 26 * 2 * np.pi; S = np.linspace(s0, s1, 17); bend = rng.uniform(-.018, .018, 2); V = []
        for s in S: u = (s - s0) / (s1 - s0); q = r * (1 - .07 * u) * (1 + .035 * np.sin(3 * a + ph[0]) + .025 * np.sin(5 * a + ph[1] + 1.5 * u) + .018 * np.sin(9 * a + ph[2] + 4 * u) + .012 * math.sin(7 * u + ph[3])); c = (x + bend[0] * math.sin(3.1 * u), z + bend[1] * math.sin(3.1 * u)); V.append(np.c_[c[0] + q * np.cos(a), np.full(26, s), c[1] + q * np.sin(a)])
        n = 26; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(16) for j in range(n)]; put('log', np.vstack(V), [f[::-1] for f in F], m)
        for e, sg in ((0, -1), (-1, 1)):
            c = V[e].mean(0); put('logcap', np.vstack([V[e], c[None]]), [(j, (j + 1) % n, n) if sg > 0 else ((j + 1) % n, j, n) for j in range(n)], 'cutw', smooth=False)
            for k0, k1, mm in ((0, .30, 'cutw'), (.30, .36, 'ring'), (.36, .62, 'cutw'), (.62, .67, 'ring'), (.67, .93, 'cutw'), (.93, .995, 'bark')):
                P0, P1 = c + (V[e] - c) * k0, c + (V[e] - c) * k1; W = np.vstack([P0, P1]) + [0, sg * .004, 0]; Fq = [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]; put('logend', W, [f if sg > 0 else f[::-1] for f in Fq], mm, smooth=False)
    log(-.635, z0 + .315, .310, -2.94, 1.14, 'bark'); log(.005, z0 + .320, .315, -2.90, 1.20, 'bark2'); log(.640, z0 + .310, .305, -2.96, 1.10, 'bark'); log(-.320, z0 + .860, .305, -2.80, 1.10, 'bark2'); log(.325, z0 + .855, .300, -2.92, 1.16, 'bark')
    for s in (.35, -1.85): tube('chain', [(-1.02, s, 1.62), (-.80, s, z0 + .78), (-.62, s, z0 + 1.02), (-.36, s, z0 + 1.178), (0, s, z0 + 1.172), (.36, s, z0 + 1.168), (.62, s, z0 + 1.01), (.80, s, z0 + .77), (1.02, s, 1.62)], .013, 'steel', 8, smooth=60)
    wheels()
    inside()
    from driver import rider; rider('truck')
