# The person at the wheel (or on the saddle): one soft body bent into each vehicle's seat
from kit import *
def ell(p, c, r): q = [(p[i] - c[i]) / r[i] for i in range(3)]; k0 = np.sqrt(sum(v * v for v in q)); k1 = np.sqrt(sum((v / r[i]) ** 2 for i, v in enumerate(q))); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(p, a, b, ra, rb):
    a, b = A(a, float), A(b, float); d = b - a; w = [p[i] - a[i] for i in range(3)]; t = np.clip(sum(w[i] * d[i] for i in range(3)) / (d @ d), 0, 1); return np.sqrt(sum((w[i] - d[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
def joint(a, b, l1, l2, pole):      # elbow or knee between two ends
    a, b = A(a, float), A(b, float); d = b - a; L = np.linalg.norm(d); u = d / L; L = min(L, (l1 + l2) * .995); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - x * x)); p = A(pole, float); p = p - u * (p @ u); p /= np.linalg.norm(p); return a + u * x + p * h
def blob(name, f, pts, m, pad=.16, h=.009):
    P = A(pts, float); sk = solid(f, P.min(0) - pad, P.max(0) + pad, h, 3); put(name, sk.V, sk.F, m, sk.normals())
def rider(kind):
    mat('shirt', (.85, .85, .85), .85); mat('skin', (.56, .36, .24), .55); mat('hair', (.035, .03, .03), .6); mat('trouser', (.13, .15, .20), .9); mat('shoe', (.09, .08, .08), .7); mat('straw', (.80, .68, .42), .8)
    hip, lean, k, hands, feet, head = {'car': ((-.36, .06, .62), -14, .95, [(-.205, .50, 1.05), (-.515, .50, 1.05)], [(-.27, .80, .37), (-.45, .72, .37)], 2), 'sedan': ((-.36, .06, .50), -16, .95, [(-.205, .49, .95), (-.515, .49, .95)], [(-.27, .80, .30), (-.45, .74, .30)], 3), 'ambulance': ((-.38, .85, .91), -8, .95, [(-.20, 1.38, 1.26), (-.56, 1.38, 1.26)], [(-.28, 1.56, .54), (-.47, 1.52, .54)], 2), 'truck': ((-.46, 1.93, 1.20), -8, .95, [(-.28, 2.48, 1.50), (-.64, 2.48, 1.50)], [(-.36, 2.70, .86), (-.55, 2.66, .86)], 2),
        'matic': ((0, -.315, .812), 4, .94, [(.290, .215, 1.010), (-.290, .215, 1.010)], [(.105, .13, .345), (-.105, .10, .345)], 0),
        'bus': ((-.65, 4.735, 1.24), -6, 1.0, [(-.46, 5.20, 1.60), (-.84, 5.20, 1.60)], [(-.55, 5.41, .88), (-.76, 5.37, .88)], 2),
        'motor': ((0, -.30, .845), 7, .93, [(.300, .245, 1.035), (-.300, .245, 1.035)], [(.165, .03, .315), (-.165, .03, .315)], 0), 'bemo': ((-.24, .21, .755), -4, .80, [(-.115, .77, 1.02), (-.365, .77, 1.02)], [(-.15, .80, .48), (-.33, .78, .48)], 4),
        'angkot': ((-.36, .69, .835), -6, .92, [(-.19, 1.20, 1.10), (-.53, 1.20, 1.10)], [(-.27, 1.34, .47), (-.45, 1.30, .47)], 2), 'becak': ((0, -.705, 1.115), 13, .98, [(.402, -.415, 1.118), (-.402, -.415, 1.118)], None, -4),
        'onthel': ((0, -.360, 1.045), 6, .96, [(.262, .085, 1.075), (-.262, .085, 1.075)], None, -2), 'delman': ((-.24, .56, 1.145), 5, .95, [(-.145, .935, 1.22), (-.335, .935, 1.22)], [(-.15, 1.02, .775), (-.34, 1.00, .775)], -2), 'pedati': ((0, .70, 1.135), 7, .95, [(.10, 1.05, 1.25), (-.13, 1.04, 1.22)], [(.13, 1.10, .72), (-.13, 1.08, .72)], -4),
        'bentor': ((0, -.30, .845), 7, .93, [(.300, .245, 1.035), (-.300, .245, 1.035)], [(.165, .03, .315), (-.165, .03, .315)], 0), 'heli': ((-.34, .345, 1.035), -10, .95, [(-.34, .735, 1.06), (-.075, .30, .905)], [(-.25, 1.15, .74), (-.43, 1.15, .74)], 2), 'pesawat': ((.34, .72, 1.475), -8, .95, [(.47, 1.185, 1.60), (.21, 1.185, 1.60)], [(.43, 1.55, 1.17), (.25, 1.55, 1.17)], 2), 'perahu': ((0, -1.62, .485), 6, .95, [(.17, -1.30, .62), (-.20, -1.86, .80)], [(.15, -1.10, .10), (-.15, -1.08, .10)], -2),
        'sport': ((-.36, -.12, .385), -24, .93, [(-.205, .34, .80), (-.515, .34, .80)], [(-.27, .74, .33), (-.45, .68, .33)], 4)}[kind]
    wear = {'motor': 'helmet', 'matic': 'helmet', 'bentor': 'helmet', 'becak': 'hat', 'pedati': 'hat', 'perahu': 'hat', 'heli': 'headset', 'pesawat': 'headset', 'delman': 'cloth', 'onthel': 'cloth'}.get(kind, 'hair')
    H = A(hip); R = turn('x', -lean); J = lambda x, s, z: H + R @ (A([x, s, z]) * k); neck = J(0, 0, .50); hd = neck + turn('x', -head) @ A([0, .018, .165]) * k; fw = lambda x, s, z: hd + turn('x', -head) @ (A([x, s, z]) * k)
    sh = [J(sx * .185, 0, .455) for sx in (1, -1)]; el = [joint(a, h, .285 * k, .265 * k, (sx * .55, -.25, -1)) for a, h, sx in zip(sh, hands, (1, -1))]
    wob = lambda x, s, z: .0035 * np.sin(31 * z + 9 * s + 5 * x) * np.sin(17 * x + 23 * s) + .002 * np.sin(60 * z + 20 * x)
    L = R.T
    def loc(x, s, z): d = [x - H[0], s - H[1], z - H[2]]; return [sum(L[i, j] * d[j] for j in range(3)) / k for i in range(3)]
    def shirt(x, s, z):
        q = loc(x, s, z); f = rmin(ell(q, (0, .005, .33), (.182, .118, .20)), ell(q, (0, .018, .12), (.158, .125, .20)), .08) * k; f = rmin(f, cap((x, s, z), sh[0], sh[1], .062 * k, .062 * k), .05)
        for a, e in zip(sh, el): f = rmin(f, cap((x, s, z), a, a + (e - a) * .78, .063 * k, .058 * k), .035)
        f = np.maximum(f, -cap((x, s, z), neck + R @ A([0, .012, 0]) * k, neck + R @ A([0, .02, .2]) * k, .062 * k, .07 * k)); return np.maximum(f + wob(x, s, z), -(q[2] * k + .03))
    def body(x, s, z):
        p = (x, s, z); f = cap(p, J(0, -.004, .44), hd + A([0, -.02, -.03]) * k, .056 * k, .052 * k); a = A(hd); q = turn('x', head) if False else None
        d = rmin(ell(p, fw(0, -.012, .035), A([.077, .096, .093]) * k), ell(p, fw(0, .016, -.040), A([.058, .072, .078]) * k), .03); d = rmin(d, ell(p, fw(0, .092, -.018), A([.013, .016, .026]) * k), .014); d = rmin(d, ell(p, fw(0, .078, -.062), A([.024, .012, .010]) * k), .01)
        for sx in (1, -1): d = rmin(d, ell(p, fw(sx * .079, -.012, -.004), A([.010, .020, .032]) * k), .008); d = rmax(d, -(ell(p, fw(sx * .031, .096, .012), A([.017, .014, .011]) * k)), .008)
        f = rmin(f, d, .02)
        for a, e, h in zip(sh, el, hands): h = A(h); u = (h - e) / np.linalg.norm(h - e); f = np.minimum(f, rmin(rmin(cap(p, a + (e - a) * .6, e, .045 * k, .040 * k), cap(p, e, h - u * .05 * k, .041 * k, .027 * k), .01), ell(p, h, A([.036, .046, .042]) * k), .02))
        return f
    pts = [*sh, *el, *map(A, hands), H, hd + A([0, 0, .1])]; blob('rd_shirt', shirt, [*sh, *el, H], 'shirt'); blob('rd_skin', body, pts, 'skin', .10, .0065)
    if wear == 'helmet':      # full-face-open helmet with a clear shield
        mat('helmet' if kind != 'matic' else 'helmetp', (.80, .10, .09), .2, coat=1); mat('visor', (.10, .12, .13), .0, trans=1); e = lambda p, g: ell(p, fw(0, -.012, .035), A([.105 + g, .128 + g, .122 + g]) * k); hole = lambda x, s, z: rmax(poly(loc2(x, s, z)[1], loc2(x, s, z)[2], [(.035, -.25), (.055, -.045), (.045, .075), (.30, .085), (.30, -.25)], .02), np.abs(x) - 1, .01)
        loc2 = lambda x, s, z: [sum(turn('x', -head)[j, i] * (v - hd[j]) for j, v in enumerate((x, s, z))) / k for i in range(3)]
        blob('rd_helmet', lambda x, s, z: rmax(rmax(e((x, s, z), 0), -e((x, s, z), -.016), .004), rmax(-hole(x, s, z), fw(0, 0, -.095)[2] - z, .006), .006), [hd], 'helmet' if kind != 'matic' else 'helmetp', .19, .0065)
        Vz = solid(lambda x, s, z: e((x, s, z), .003), hd - .2, hd + .2, .0085, 3); Vz = Vz.cut(lambda x, s, z: np.maximum(poly(loc2(x, s, z)[1], loc2(x, s, z)[2], [(.045, -.055), (.035, .088), (.30, .098), (.30, -.055)], .015), 0 * x - 1))[1]; put('rd_visor', Vz.V, Vz.F, 'visor', Vz.normals())
        for sx in (1, -1): lathe('rd_pivot', [(0, .008), (.016, .006), (.018, 0)], 'dark', tuple(fw(sx * .107, .005, .045)), 16, 'x', side=sx)
    elif wear in ('hair', 'cloth', 'headset'):
        hair = lambda x, s, z: rmax(ell((x, s, z), fw(0, -.016, .038), A([.084, .103, .098]) * k), -(ell((x, s, z), fw(0, .115, -.035), A([.10, .115, .095]) * k)), .012); blob('rd_hair', hair, [hd], 'hair', .14, .006)
        if wear == 'headset':      # pilot's headset and dark glasses
            mat('ear', (.10, .13, .12), .45); mat('shade', (.02, .02, .025), .1, coat=1); band = [fw(math.sin(a) * .096, -.012, .012 + .118 * math.cos(a)) for a in np.linspace(-1.55, 1.55, 21)]; tube('rd_band', band, .0085 * k, 'ear', 8)
            for sx in (1, -1): lathe('rd_ear', [(.0, .034 * k), (.026 * k, .030 * k), (.036 * k, .014 * k), (.038 * k, 0), (.030 * k, -.010 * k)], 'ear', tuple(fw(sx * .082, -.010, -.004)), 20, 'x', side=sx); q = solid(lambda x, s, z: ell((x, s, z), fw(sx * .031, .094, .012), A([.024, .008, .018]) * k), fw(sx * .031, .094, .012) - .04, fw(sx * .031, .094, .012) + .04, .004, 2); put('rd_shade', q.V, q.F, 'shade', q.normals()); tube('rd_arm', [fw(sx * .052, .088, .018), fw(sx * .082, .02, .018)], .0025, 'ear', 6)
            tube('rd_mic', [fw(.088, .012, -.022), fw(.070, .085, -.055), fw(.022, .108, -.062)], .003, 'ear', 6, smooth=10); lathe('rd_micb', [(0, .010), (.009, .006), (.009, -.006), (0, -.010)], 'ear', tuple(fw(.018, .110, -.062)), 10, 'x')
        if wear == 'cloth':      # blangkon: the folded batik head cloth, with the knot at the back
            mat('batik', (.20, .115, .060), .8); mat('batik2', (.62, .45, .22), .8); cl = lambda x, s, z: rmin(rmin(rmax(ell((x, s, z), fw(0, -.014, .048), A([.092, .112, .094]) * k), fw(0, 0, .048)[2] + .10 * (s - hd[1]) - z, .010), ell((x, s, z), fw(0, -.118, .045), A([.030, .026, .026]) * k), .012), ell((x, s, z), fw(0, .066, .085), A([.052, .040, .018]) * k), .012)
            K = solid(cl, hd - .15, hd + .19, .006, 3); a, b = K.cut(lambda x, s, z: np.sin(210 * (x + .6 * z)) * np.sin(210 * (s - .6 * z)) - .62); put('rd_cloth', b.V, b.F, 'batik', b.normals()); put('rd_cloth', a.V, a.F, 'batik2', a.normals())
    else:      # woven sun hat
        lathe('rd_hat', [(0, .125), (.05, .108), (.12, .070), (.20, .022), (.235, .002), (.236, -.002), (.20, .012), (.12, .058), (.07, .080), (0, .085)], 'straw', tuple(fw(0, -.01, .055)), 40, 'z'); blob('rd_hair', lambda x, s, z: rmax(rmax(ell((x, s, z), fw(0, -.016, .038), A([.083, .102, .097]) * k), -(ell((x, s, z), fw(0, .115, -.035), A([.10, .115, .095]) * k)), .01), z - fw(0, 0, .10)[2], .005), [hd], 'hair', .14, .006)
    for sx in (1, -1): lathe('rd_eye', [(0, .010 * k), (.007 * k, .007 * k), (.010 * k, 0)], 'hair', tuple(fw(sx * .031, .083, .012)), 12, 's'); a, b = fw(sx * .016, .094, .030), fw(sx * .050, .080, .029); tube('rd_brow', [a, (a + b) / 2 + A([0, .003, .004]), b], .0035 * k, 'hair', 6)
    tri = lambda name, f, pts: blob(name, f, pts, 'trouser', .15, .010)
    if feet:
        hp = [H + A([sx * .085 * k, .01, -.01]) for sx in (1, -1)]; kn = [joint(a, A(b) + [0, -.03, .06], .43 * k, .42 * k, (sx * .12, .6, 1)) for a, b, sx in zip(hp, feet, (1, -1))]
        def tr(x, s, z):
            p = (x, s, z); f = ell(p, H + [0, 0, .01], A([.168, .135, .125]) * k)
            for a, b, c in zip(hp, kn, feet): f = rmin(f, rmin(cap(p, a, b, .088 * k, .062 * k), cap(p, b, A(c) + [0, -.03, .06], .060 * k, .052 * k), .015), .04)
            return f + wob(x, s, z)
        tri('rd_trouser', tr, [H, *kn, *map(A, feet)])
        for q in feet: q = A(q); blob('rd_shoe', lambda x, s, z: rmax(ell((x, s, z), q + [0, .045, .02], A([.046, .135, .062]) * k), q[2] - .012 - z, .008), [q], 'shoe', .22, .008)
    else:      # the legs pedal, so they are parts of their own: hip and knee at the origin, pointing down
        tri('rd_seat', lambda x, s, z: ell((x, s, z), H + [0, 0, -.005], A([.165, .135, .115]) * k) + wob(x, s, z), [H]); tri('rd_thigh', lambda x, s, z: cap((x, s, z), (0, 0, 0), (0, 0, -.43), .086, .060) + wob(x, s, z), [(0, 0, 0), (0, 0, -.43)]); tri('rd_shin', lambda x, s, z: np.maximum(cap((x, s, z), (0, 0, 0), (0, 0, -.40), .061, .050) + wob(x, s, z), -.36 - z), [(0, 0, 0), (0, 0, -.40)])
        blob('rd_shinb', lambda x, s, z: rmin(cap((x, s, z), (0, 0, -.30), (0, -.005, -.42), .036, .030), ell((x, s, z), (0, .05, -.455), (.040, .10, .030)), .03), [(0, 0, -.35), (0, .05, -.46)], 'skin', .12, .007); blob('rd_shins', lambda x, s, z: rmax(ell((x, s, z), (0, .048, -.482), (.049, .135, .040)), z + .474, .006), [(0, .05, -.48)], 'shoe', .16, .007)
