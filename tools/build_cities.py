import pyarrow.parquet as pq, json, math, hashlib, os, collections
from shapely import wkb
from shapely.ops import transform
from shapely.geometry import box, Polygon
CITIES = {'medan': (3.5905, 98.6780, 'Medan'), 'semarang': (-6.9665, 110.4275, 'Semarang'), 'samarinda': (-0.5020, 117.1500, 'Samarinda'), 'makassar': (-5.1370, 119.4080, 'Makassar'), 'jayapura': (-2.5370, 140.7060, 'Jayapura'), 'kuta': (-8.7180, 115.1720, 'Kuta, Bali'), 'ambon': (-3.6950, 128.1810, 'Ambon')}
D = 0.0041; U = 5  # units of 0.2 m
WID = {'primary': 14, 'secondary': 11, 'tertiary': 9, 'residential': 6.5, 'unclassified': 6.5, 'living_street': 5, 'service': 4, 'pedestrian': 5, 'footway': 2.2, 'path': 2, 'unknown': 4, 'trunk': 15}
CL = list(WID)
def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    if hasattr(g, 'geoms'): return [x for y in g.geoms for x in lines(y)]
    return []
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if hasattr(g, 'geoms'): return [x for y in g.geoms for x in polys(y)]
    return []
nm = lambda r: (r.get('names') or {}).get('primary') or 0
out = {}
for key, (lat0, lon0, title) in CITIES.items():
    kx, kz = math.cos(math.radians(lat0)) * 111320, 110574
    proj = lambda g: transform(lambda x, y, z=None: ((x - lon0) * kx, -(y - lat0) * kz), g)
    HX, HZ = D * kx, D * kz; clip = box(-HX, -HZ, HX, HZ)
    q = lambda cs: [int(round(v * U)) for c in cs for v in c[:2]]
    rows = lambda n: pq.read_table(f'kota/{key}_{n}.parquet').to_pylist()
    roads = []
    for r in rows('segment'):
        if r['subtype'] != 'road' or r['class'] not in WID: continue
        for l in lines(proj(wkb.loads(r['geometry'])).intersection(clip)):
            if l.length < 4: continue
            roads.append([CL.index(r['class']), nm(r), q(l.simplify(1.0).coords)])
    bl = []; pois = []
    for r in rows('building'):
        for p in polys(proj(wkb.loads(r['geometry']))):
            if not clip.contains(p) or p.area < 22: continue
            p = p.simplify(1.0)
            if p.geom_type != 'Polygon' or p.area < 22: continue
            hsh = int(hashlib.md5(r['id'].encode()).hexdigest()[:6], 16) / 0xffffff; a = p.area; name = nm(r)
            h = r['height'] or (r['num_floors'] * 3.6 + 1 if r['num_floors'] else 3.4 + hsh * 1.6 if a < 60 else 4 + hsh * 5 if a < 300 else 7 + hsh * 9 if a < 1500 else 10 + hsh * 10)
            kind = {'religious': 1, 'civic': 2, 'military': 2, 'commercial': 3, 'transportation': 4, 'education': 2}.get(r['subtype'], 0)
            bl.append([round(min(h, 90), 1), kind, name if name and len(name) > 4 else 0, q(list(p.exterior.coords)[:-1])])
            if name and len(name) > 5 and a > 150: c = p.centroid; pois.append((a, name, round(c.x), round(c.y)))
    gr = []
    for r in rows('land_use'):
        k = {'grass': 0, 'park': 0, 'garden': 0, 'pitch': 1, 'playground': 1, 'pedestrian': 2, 'beach': 3, 'sand': 3}.get(r['class'])
        if k is None: continue
        for p in polys(proj(wkb.loads(r['geometry'])).intersection(clip)):
            p = p.simplify(1.5)
            if p.geom_type == 'Polygon' and p.area > 40: gr.append([k, q(list(p.exterior.coords)[:-1])])
    wp, wl = [], []; wc = collections.Counter()
    for r in rows('water'):
        wc[(r['subtype'], r['class'])] += 1
        g = proj(wkb.loads(r['geometry'])).intersection(clip)
        for p in polys(g):
            p = p.simplify(1.5)
            if p.geom_type == 'Polygon' and p.area > 30: wp.append(q(list(p.exterior.coords)[:-1]))
        for l in lines(g):
            if l.length > 10: wl.append([12 if r['class'] == 'river' else 6, q(l.simplify(1.5).coords)])
    # three mission places: big named buildings, far apart
    pois.sort(reverse=True); pick = []
    for a, n, x, z in pois:
        if all(math.hypot(x - px, z - pz) > 220 for _, px, pz in pick) and all(n != pn for pn, _, _ in pick): pick.append((n, x, z))
        if len(pick) == 4: break
    out[key] = {'title': title, 'lat': lat0, 'lon': lon0, 'hx': round(HX, 1), 'hz': round(HZ, 1), 'roads': roads, 'bld': bl, 'green': gr, 'water': wp, 'rivers': wl, 'pois': pick}
    print(key, 'roads', len(roads), 'bld', len(bl), 'green', len(gr), 'water', len(wp), len(wl), dict(wc), '\n   pois', pick, '\n   streets', sorted(set(r[1] for r in roads if r[1]))[:8])
open('/home/user/GTI/src/kota.js', 'w').write('// Real map data for seven city-centre districts (about 900 m square each, true scale): Medan, Semarang, Samarinda, Makassar, Jayapura, Kuta and Ambon.\n// Source: Overture Maps Foundation release 2026-12-16.0, built on OpenStreetMap. (c) OpenStreetMap contributors, ODbL 1.0; some footprints from Google Open Buildings (CC BY 4.0)\n// and Microsoft ML Buildings (ODbL). Coordinates are in units of 0.2 m east / south of each centre. Road classes: ' + ','.join(CL) + '\nexport default ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n')
print('bytes', os.path.getsize('/home/user/GTI/src/kota.js'))
