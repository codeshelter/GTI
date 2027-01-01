# parts.py <name>: the finished vehicle, taken apart for the game (out/<name>.parts.json + .bin)
import sys, json; from kit import *; from kit import Skin
n = sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'{HERE}/out/{n}.blend'); dg = bpy.context.evaluated_depsgraph_get(); ARC = lambda a, b, R, t0, t1, m: [(a - R * math.cos(t), b + R * math.sin(t)) for t in np.linspace(t0, t1, m)]
SEDAN = dict(wheels=[('tyre rim rimb rimc rimn rimcap brake brakeh', .735, (1.36, -1.34), .318)], steer=1.36, inner='trimin floor under dash dashlow screen shelf swheel shub cush backr hrest',
   door=[(.92, .25), (.905, .5), (.92, .72), (.955, .88), (1.0, .975), (.97, 1.03), (.33, 1.372), (-.215, 1.405), (-.205, 1.06), (-.175, 1.0), (-.175, .25)], cut='sidegasket sideglass belttrim body liv livg gaps trimin sill cup handle hpost no', whole='mirror mirrorglass mstalk')
CFGS = {      # wheels: (names, side, forward, radius, steers); door outline (forward, up) and which skins it cuts
 'car': dict(wheels=[('tyre rim rimcap brake brakeh', .745, (1.375, -1.375), .322)], steer=1.375, inner='trimin floor under dash dashlow screen swheel shub cush backr hrest',
   door=[(.90, .27), (.885, .5), (.90, .75), (.945, .93), (1.02, 1.03), (1.052, 1.058), (.31, 1.563), (-.262, 1.600), (-.215, 1.10), (-.215, .27)], cut='sidegasket sideglass belttrim body gaps trimin sill cup handle hpost', whole='mirror mirrorglass mstalk mind'),
 'bemo': dict(wheels=[('tf wf wfb wfc wfn', 0, (1.03,), .238), ('tr wr wrb wrc wrn', .545, (-.92,), .238)], steer=1.03, inner='inner xin xfloor bench benchb bback under dash seatc seatb sw col',
   door=[(.955, .35), (.965, .6), (.985, .84), (.96, .965), (.815, 1.345), (.115, 1.36), (.115, .35)], cut='dwr dww dg strip stripw up low inner hand handb gaps', whole='mst mir mirg'),
 'angkot': dict(wheels=[('ty sw swb swc swn', .700, (1.12, -1.08), .285)], steer=1.12, inner='innr dooriv floor under bn bnb bnk mid cush backr hrest dash st grab grabp',
   door=[(.52, .33), (.77, .33)] + ARC(1.12, .285, .36, .15, 2.35, 12) + [(1.30, .62), (1.30, .80), (1.335, .98), (1.29, 1.06), (.86, 1.70), (.80, 1.745), (.52, 1.752)], cut='fwr fww fwg body innr gaps hand no', whole='mst mir mirg'),
 'matic': dict(wheels=[('tf rf rfcap hf df', 0, (.640,), .272), ('tr rr rrcap hr dr', 0, (-.610,), .272)]),
 'pikap': dict(inner='innr floor cush backr hrest dash st'),
 'taxi': dict(cut='sidegasket sideglass belttrim body gaps trimin sill cup handle hpost no'),
 'police': SEDAN,
 'ambulance': dict(wheels=[('ty sw swb swc swn', .755, (1.42, -1.30), .325)], steer=1.42, inner='innr floor under mid bench benchp strf strm cush backr hrest dash st col',
   door=[(.72, .34), (1.01, .34)] + ARC(1.42, .325, .405, .06, 2.0, 12) + [(1.60, .80), (1.625, 1.13), (1.56, 1.24), (1.05, 1.83), (.98, 1.89), (.72, 1.90)], cut='fwr fww fwg body liv innr gaps hand', whole='mst mir mirg'),
 'truck': dict(wheels=[('tf rf rfb rfc rfn', .80, (2.24,), .40), ('tr ts rr rs rn', .745, (-1.45,), .40)], steer=2.24, inner='innr floor hump dash cush backr hrest st col',
   door=[(1.64, .94), (2.80, .94), (2.835, 1.20), (2.80, 1.30), (2.60, 1.99), (2.54, 2.045), (1.66, 2.055), (1.64, 2.03)], cut='fwr fww fwg body liv innr gaps hand', whole=''),
 'damkar': dict(wheels=[('tf rf rfb rfc rfn', .80, (2.24,), .40), ('tr ts rr rs rn', .745, (-1.45,), .40)], moves={'mon_': ('monitor', (0, .78, 2.50), 0)}),
 'horeg': dict(wheels=[('tf rf rfb rfc rfn', .80, (2.24,), .40), ('tr ts rr rs rn', .745, (-1.45,), .40)]),
 'bus': dict(wheels=[('tf rf rfb rfc rfn', 1.0815, (3.36,), .483), ('tr ts rr rrb rrc rrn rs', 1.0815, (-2.5725,), .483)], steer=3.36, side=1, inner='under floor floorf dash cush backr hrest curt swh col', whole='', cut='dwr dwg sgr sg body body2 wav wav2 gaps sash sashw sashl',
   door=[(4.7565, .441), (5.6385, .441), (5.6385, 1.491), (5.4915, 2.751), (4.7565, 2.751)]),
 'motor': dict(wheels=[('tf rf rfcap hf df', 0, (.615,), .285), ('tr rr rrcap hr dr', 0, (-.615,), .285)], steer=9, inner='', door=None, cut='', whole=''),
 'delman': dict(wheels=[('wt wf wj ws wh wb wc wl', .735, (0,), .56)], steer=9, inner='', door=None, cut='', whole=''), 'pedati': dict(wheels=[('wt wf wj ws wh wb wc', .90, (-.38,), .70)], steer=9, inner='', door=None, cut='', whole=''),
 'onthel': dict(wheels=[('wft wfww wfww2 wfr wfh wfs', 0, (.605,), .355), ('wrt wrww wrww2 wrr wrh wrs', 0, (-.565,), .355)], steer=9, inner='', door=None, cut='', whole=''),
 'bentor': dict(wheels=[('tyf rif huf', .612, (.60,), .285), ('tr rr rrcap hr dr', 0, (-1.215,), .285)], steer=.60, inner='floor tubi seatb', door=None, cut='', whole=''),
 'sport': dict(wheels=[('tyf alf brf brfh nutf ringf calf brfc', .8375, (1.33,), .333), ('tyr alr brr brrh nutr ringr calr brrc', .8255, (-1.30,), .348)], steer=1.33, inner='trimin floor under dash dashlow screen shelf swheel shub cush backr hrest bol',
   door=[(.735, .23), (.715, .50), (.735, .70), (.800, .84), (.92, .872), (.55, 1.024), (.20, 1.097), (-.18, 1.116), (-.475, 1.092), (-.505, .92), (-.480, .80), (-.545, .42), (-.52, .23)], cut='sidegasket sideglass body gaps trimin sill livg handle', whole='mirror mirrorglass mstalk'),
 # moves: names that start like this turn on their own: (piece, joint, lean of the joint, hangs on)
 'heli': dict(wheels=[], steer=9, inner='trimin floor bulk ped dash dashh scr scr2 knob cyc cycg coll ped2 cush backr hrest', whole='', side=-1, mid=0, cut='wae wag body livg livgg gaps trimin handle', moves={'mr_': ('rotor', (0, 0, 2.5), 0), 'tr_': ('trotor', (.23, -5.99, 1.95), 0)},
   door=[(.955, 1.035), (.885, .800), (.800, .690), (-.265, .650), (-.325, .720), (-.325, 1.840), (.420, 1.850), (.560, 1.785), (.840, 1.370)]),
 'pesawat': dict(wheels=[('tm rm rmb rmc rmn', 1.52, (-.38,), .40), ('tn rn rnb rnc rnn', 0, (2.72,), .335)], steer=2.72, inner='trimin floor bulk ped dash dashh scr scr2 lever yok yokh cargo cush backr hrest', whole='', side=1, mid=0, cut='q2e q2g body livb livg livg2 gaps trimin handle',
   moves={'pr_': ('prop', (0, 4.115, 1.735), 0), 'ail_l': ('aill', (0, -.253, 3.0), 0), 'ail_r': ('ailr', (0, -.253, 3.0), 0), 'el_': ('elev', (0, -5.365, 2.33), 0), 'ru_': ('rud', (0, -5.276, 2.42), math.atan2(-.482, 1.56))}, door=[(1.180, 1.18), (1.180, 2.46), (.930, 2.620), (.310, 2.620), (.310, 1.18)]),
 'perahu': dict(wheels=[], steer=9, inner='floor thw', whole='', door=None, cut='', moves={'mo_': ('motor', (0, -2.62, .56), 0), 'pr_': ('prop', (0, -4.72, -.42), math.atan2(-1.12, 2.38), 'motor')}),
 'becak': dict(wheels=[('wft wfww wfww2 wfr wfh wfs', .515, (.48,), .330), ('wrt wrww wrww2 wrr wrh wrs cog', 0, (-1.02,), .330)], steer=9, inner='', door=None, cut='', whole='')}
LIKE = {'damkar': 'truck', 'horeg': 'truck', 'taxi': 'car', 'pikap': 'angkot', 'matic': 'motor'}; CFG = {**CFGS.get(LIKE.get(n), {}), **CFGS.get(n, {})}      # same cab or body, same seams
REAR = set('down topt seatt cs ss post saddle sspring srail bbs chain guard gr grl gst flap refl brod'.split()); CRANK = set('ring sp crank'.split()); PEDAL = set('ped pax'.split()); BB = A([0, -.52, .315]) if n == 'becak' else A([0, -.105, .288]); PX = .085 if n == 'becak' else .092
BEAST = {'delman': 'horse ear eye mane tack', 'pedati': 'ox obell'}.get(n, '').split(); BAT = (0, 2.16) if n == 'delman' else (.435, 2.02)      # the animal is a piece of its own; both oxen are the same one
TXT = set('pt pd rt no nob nor'.split()) | ({'st'} if n == 'car' else set()) | ({'logend'} if n in ('truck', 'sport') else set()) | ({'nm', 'nm2'} if n in ('bentor', 'heli', 'pesawat', 'perahu') else set()); GAP = set('mouthw lvw incapw locapw gaps liner ugw lgw fgw barsw lgmw lampwall tailw rbw wheelwell xarch slotw gmw gw hw oprw dow doorw fww mw swbw bpw hrw bumpfw tlw rgw wsw indfw sidepw lampw lidw fiw fin1w fcw siw sibw vtw rmw dfw'.split()) if n != 'becak' else set(); W = {k: (i, w) for i, w in enumerate(CFG['wheels']) for k in w[0].split()}; inner = set(CFG['inner'].split()); cutn, whole = set(CFG['cut'].split()), set(CFG['whole'].split()); out = {}; mats = []; mid = {}
def palette(c, k=12):
    q = c ** .5; g = np.random.default_rng(1); p = q[g.integers(0, len(q), 6000)]; C = p[np.linspace(0, len(p) - 1, k).astype(int)][:, :]; o = np.argsort(p.sum(1)); C = p[o[np.linspace(0, len(o) - 1, k).astype(int)]]
    for _ in range(12): a = ((p[:, None] - C[None]) ** 2).sum(2).argmin(1); C = np.array([p[a == i].mean(0) if (a == i).any() else C[i] for i in range(k)])
    return C ** 2
def add(part, V, F, m):
    if len(F): out.setdefault(part, []).append((V, F, m))
for o in bpy.data.objects:
    if o.type not in ('MESH', 'FONT'): continue
    e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); nt = len(me.loop_triangles)
    if not nt: continue
    li = np.empty(nt * 3, int); me.loop_triangles.foreach_get('loops', li); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); no = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', no); M = np.array(o.matrix_world)
    P = co.reshape(-1, 3)[vi[li]] @ M[:3, :3].T + M[:3, 3]; N = no.reshape(-1, 3)[li] @ np.linalg.inv(M[:3, :3]); N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]; uv = np.zeros((len(li), 2))
    if me.uv_layers and o.type == 'MESH': u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); uv = u.reshape(-1, 2)[li]
    e.to_mesh_clear()
    if np.abs(P[:, 1]).max() > 14: continue
    V = np.hstack([P * [1, -1, 1], N * [1, -1, 1], uv]); F = np.arange(len(V)).reshape(-1, 3)[:, ::-1]      # own frame again: left, forward, up
    nm = o.name.split('.')[0]; mt = o.data.materials[0].name
    if mt not in mid: mid[mt] = len(mats); b = o.data.materials[0]; I = lambda s: b.node_tree.nodes['Principled BSDF'].inputs[s].default_value; mats.append(dict(name=mt, col=[round(v, 4) for v in list(I('Base Color'))[:3]], rough=round(I('Roughness'), 3), metal=round(I('Metallic'), 3), coat=round(I('Coat Weight'), 3), glass=any(x.type == 'BSDF_TRANSPARENT' for x in b.node_tree.nodes)))
    m = mid[mt]; at = o.data.attributes.get('tint') if o.type == 'MESH' else None
    if at:      # hides: every point carries its own colour, sorted into a small palette
        c = np.zeros(len(at.data) * 4, np.float32); at.data.foreach_get('color', c); c = c.reshape(-1, 4)[vi[li], :3]; pal = palette(c); ids = []
        for q in pal: nm_ = f"{mt}.{len(mats)}"; ids.append(len(mats)); mats.append({**mats[m], 'name': nm_, 'col': [round(float(v), 4) for v in q], 'hide': m})
        m = A(ids)[((c[:, None] ** .5 - pal[None] ** .5) ** 2).sum(2).argmin(1)].astype(float)
    cen = V[F].mean(1)[:, :3]; keep = lambda q: Skin(V, F[q]).tidy(); inn = '.txt' if nm in TXT else '.gap' if nm in GAP else '.in' if nm in inner else ''
    if nm.startswith('rd_'): add({'rd_thigh': 'thigh', 'rd_shin': 'shin', 'rd_shinb': 'shin', 'rd_shins': 'shin'}.get(nm, 'rider'), V, F, m); continue
    if BEAST and nm in ('legfa', 'legfb', 'legha', 'leghb', 'tail'): add(nm, V, F, m); continue
    if nm in BEAST:
        if n == 'pedati' and V[:, 0].mean() < 0: continue
        add('beast', V - ([BAT[0], BAT[1], 0] + [0] * 5), F, m); continue
    if nm in ('sirr', 'sirb'): add(nm, V, F, m); continue
    mv = next((v for k, v in CFG.get('moves', {}).items() if nm.startswith(k)), None)
    if mv: c, s = math.cos(mv[2]), math.sin(mv[2]); V = V - (list(mv[1]) + [0] * 5); V[:, [2, 5]], V[:, [1, 4]] = V[:, [2, 5]] * c + V[:, [1, 4]] * s, V[:, [1, 4]] * c - V[:, [2, 5]] * s; add(mv[0], V, F, m); continue
    if nm in W:
        i, (_, wx, ws, wz) = W[nm]; k = keep((np.abs(cen[:, 1] - ws[0]) < wz + .05) & ((cen[:, 0] > 0) if wx else True)); k.V = k.V - ([wx, ws[0], wz] + [0] * 5); add(f'wheel{i}', k.V, k.F, m); continue
    if n in ('becak', 'onthel'):
        if nm in CRANK: V = V - (list(BB) + [0] * 5); add('crank', V, F, m); continue
        if nm in PEDAL: k = keep(cen[:, 0] > 0); t = math.radians(145); k.V = k.V - ([PX, BB[1] + .165 * math.cos(t), BB[2] + .165 * math.sin(t)] + [0] * 5); add('pedal', k.V, k.F, m); continue
        add('body' if nm in REAR or n == 'onthel' else 'front', V, F, m); continue
    if nm in whole: s = cen[:, 0] < 0; a, b = keep(s), keep(~s); add('door', a.V, a.F, m); add('body', b.V, b.F, m); continue
    if nm in cutn and CFG['door']:
        s = cen[:, 0] * CFG.get('side', -1) > .35; a, b = keep(s), keep(~s); add('body' + inn, b.V, b.F, m)
        if len(a.F): d = poly(a.V[:, 1], a.V[:, 2], CFG['door']); q, r = a._cut(d); add('body' + inn, q.V, q.F, m); add('door' + inn, r.V, r.F, m)
        continue
    add('body' + inn, V, F, m)
al = np.vstack([v[:, :3] for k in out if k.split('.')[0] in ('body', 'front') for v, _, _ in out[k]]); al = np.vstack([al] + [v[:, :3] + [0, BAT[1], 0] for v, _, _ in out.get('beast', [])]); lo, hi = al.min(0), al.max(0); mid_s = CFG.get('mid', (lo[1] + hi[1]) / 2); blob_, idx, at = [], {}, 0
for k, L in out.items():
    V, F, c = [], [], 0
    for v, f, m in L: V.append(np.c_[v, np.full(len(v), m)]); F.append(f + c); c += len(v)
    V, F = np.vstack(V), np.vstack(F)
    if k.split('.')[0] in ('body', 'front', 'door', 'rider', 'sirr', 'sirb'): V[:, 1] -= mid_s
    V[:, :3] = np.round(V[:, :3] * 16384) / 16384; V = V[:, [0, 2, 1, 3, 5, 4, 6, 7, 8]]; F = F[:, ::-1]      # game frame: left, up, forward (a mirrored order, so faces turn round)
    b = V.astype(np.float32).tobytes() + F.astype(np.uint32).tobytes(); idx[k] = dict(nv=len(V), nt=len(F), at=at); at += len(b); blob_.append(b)
sh = lambda s: round(float(s - mid_s), 4); info = dict(name=n, l=round(float(hi[1] - lo[1]), 3), h=round(float(hi[2]), 3), wide=round(float(hi[0] - lo[0]), 3), mats=mats, parts=idx, wheels=[[i, sx * w[1], sh(s), w[3], int(s == CFG['steer'])] for i, w in enumerate(CFG['wheels']) for s in w[2] for sx in ((1, -1) if w[1] else (1,))], hinge=[-.70 if CFG['wheels'] and CFG['wheels'][0][1] > .71 else -.60, sh(max(p[0] for p in CFG['door']) - .06)] if CFG['door'] else None, shift=round(float(mid_s), 4))
if BEAST:
    from beast import HORSE, OX
    K = HORSE if n == 'delman' else OX; info['beast'] = dict(at=[[x, sh(BAT[1])] for x in ((0,) if n == 'delman' else (BAT[0], -BAT[0]))], legs=[list(q) for q in K['legs']], tail=K['tail'], nod=K['nod'], stride=K['stride'], lift=K['lift'])
if 'moves' in CFG: info['moves'] = {v[0]: [v[1][0], v[1][2], sh(v[1][1]) if len(v) < 4 else round(v[1][1] - CFG['moves']['mo_'][1][1], 4), round(v[2], 5)] for v in CFG['moves'].values()}
if n == 'perahu': info['moves']['prop'][1] = round(-.42 - .56, 4)
if n == 'onthel': info['pedal'] = dict(at=[-.105, .288], hip=[-.360, 1.035], x=.092, r=.355, ratio=2.4)
json.dump(info, open(f'{HERE}/out/{n}.parts.json', 'w')); open(f'{HERE}/out/{n}.parts.bin', 'wb').write(b''.join(blob_)); print(n, 'l', info['l'], 'w', info['wide'], 'h', info['h'], {k: v['nt'] for k, v in idx.items()})
