# Shared by the aircraft and the boat: tapering hulls, wing sections, lettering that follows a curved skin, the kawung batik motif
from kit import *
def loft(W, T, B, N, s0, s1, r=.03):      # a body whose half width, top, bottom and squareness change along its length
    def f(x, s, z):
        w, t, b, n = W(s), T(s), B(s), N(s); c, h = (t + b) / 2, np.maximum((t - b) / 2, .004); w = np.maximum(w, .004); q = (np.maximum(np.abs(x) / w, 1e-6) ** n + np.maximum(np.abs(z - c) / h, 1e-6) ** n) ** (1 / n); return rmax((q - 1) * np.minimum(w, h), rmax(s - s1, s0 - s, .001), r)
    return f
def side_at(f, s, z, lo=0.0, hi=3.0):      # how far out the skin is at this place
    t = np.linspace(hi, lo, 700); v = f(t, np.full(700, float(s)), np.full(700, float(z))); i = int(np.argmax(v < 0)); return float(t[i] + (t[i - 1] - t[i]) * v[i] / (v[i] - v[i - 1])) if v[i] < 0 and i else float('nan')
def foil(c, t, n=25, camber=.02):      # wing section: (back from the nose, up), closed, starting at the trailing edge
    a = np.linspace(0, 2 * np.pi, n); u = .5 + .5 * np.cos(a); y = t / .2 * (.2969 * np.sqrt(u) - .126 * u - .3516 * u ** 2 + .2843 * u ** 3 - .1036 * u ** 4); return np.c_[u * c, (np.where(a <= np.pi, y, -y * .75) + camber * 4 * u * (1 - u)) * c]
def lettering(name, body, size, m, place, font=None, spacing=1.0, cuts=9):      # place(u, v) puts every point of the letters on the skin
    c = bpy.data.curves.new(name, 'FONT'); c.body = body; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = spacing; c.resolution_u = 3; c.font = bpy.data.fonts.load(font or FONT); o = bpy.data.objects.new('tmp', c); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); V = [v.co[:2] for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(o)
    import bmesh; b = bmesh.new(); b.from_mesh(me); lo, hi = min(v[1] for v in V), max(v[1] for v in V)      # sliced across, so tall letters can bend round the body
    for y in np.linspace(lo, hi, cuts + 2)[1:-1]: bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, y, 0), plane_no=(0, 1, 0))
    b.verts.index_update(); V = [v.co[:2] for v in b.verts]; F = [tuple(v.index for v in p.verts) for p in b.faces]; b.free()
    P = A([place(u, v) for u, v in V]); o = put(name, P, F, m, smooth=False); return o
def kawung(name, m, place, r=.05):      # four petals round a point
    for k in range(4):
        t = k * math.pi / 2 + math.pi / 4; a = np.linspace(0, 2 * np.pi, 15)[:-1]; P = [(r * .56 + r * .44 * math.cos(q), r * .235 * math.sin(q)) for q in a]; put(name, [place(u * math.cos(t) - v * math.sin(t), u * math.sin(t) + v * math.cos(t)) for u, v in P], [tuple(range(14))], m, smooth=False)
def blade(name, m, r0, r1, chord, twist, thick, at, axis, ang, tip=None, tipm=None, n=14, k=13, root=.55):      # one rotor or propeller blade; twist(u) in degrees
    a, up = {'z': (lambda q: A([math.cos(q), math.sin(q), 0]), A([0, 0, 1.0])), 'x': (lambda q: A([0, math.cos(q), math.sin(q)]), A([1.0, 0, 0])), 's': (lambda q: A([math.cos(q), 0, math.sin(q)]), A([0, 1.0, 0]))}[axis]; d = a(ang); e = np.cross(up, d); G = []
    for u in np.linspace(0, 1, n):
        c = chord(u) if callable(chord) else chord; w = math.radians(twist(u)); q = foil(c, thick(u) if callable(thick) else thick, k, .01); q[:, 0] -= c * .28; G.append([A(at) + d * (r0 + (r1 - r0) * u) + e * (-p * math.cos(w) - h * math.sin(w)) + up * (h * math.cos(w) - p * math.sin(w)) for p, h in q])
    j = n if not tip else max(2, int(round(n * (1 - tip)))); sheet(name, G[:j], m); 
    if tip: sheet(name, G[j - 1:], tipm)
    put(name, G[-1], [tuple(range(k - 1))], tipm if tip else m, smooth=False); put(name, G[0], [tuple(range(k - 1))], m, smooth=False)
def section(f, s, z0, z1, n=15, off=.02):      # outline of the body at one place, for walls and floors inside it
    Z = np.linspace(z0, z1, n); X = A([side_at(f, s, z) for z in Z]) - off; ok = np.isfinite(X) & (X > .02); return np.r_[np.c_[X[ok], Z[ok]], np.c_[-X[ok][::-1], Z[ok][::-1]]]
def bulkhead(name, f, s, z0, z1, m, thick=.03, off=.02): P = section(f, s, z0, z1, 15, off); n = len(P); V = [(x, s + d, z) for d in (thick / 2, -thick / 2) for x, z in P]; put(name, V, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], m, smooth=False)
def deck(name, f, s0, s1, z, m, off=.02, n=16, thick=.03): S = np.linspace(s0, s1, n); X = [max(.02, np.nan_to_num(side_at(f, s, z)) - off) for s in S]; sheet(name, [[(-x, s, z), (0, s, z), (x, s, z)] for x, s in zip(X, S)], m, thick)
