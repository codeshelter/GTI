import pyarrow.parquet as pq, json, math, hashlib, collections
from shapely import wkb
from shapely.geometry import box, Polygon, LineString
S, W, N, E = -6.1810, 106.8215, -6.1680, 106.8345
lat0, lon0 = (S+N)/2, (W+E)/2
kx, kz = math.cos(math.radians(lat0))*111320, 110574
def P(lon, lat): return ((lon-lon0)*kx, -(lat-lat0)*kz)
def proj(g):
    from shapely.ops import transform
    return transform(lambda x, y, z=None: ((x-lon0)*kx, -(y-lat0)*kz), g)
HX, HZ = (E-lon0)*kx, (N-lat0)*kz
clip = box(-HX, -HZ, HX, HZ)
q = lambda cs: [int(round(v*10)) for c in cs for v in c[:2]]
def rows(n): return pq.read_table(f'osm/{n}.parquet').to_pylist()
nm = lambda r: (r.get('names') or {}).get('primary') or 0
def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    if g.geom_type in ('MultiLineString','GeometryCollection'): return [x for y in g.geoms for x in lines(y)]
    return []
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if g.geom_type in ('MultiPolygon','GeometryCollection'): return [x for y in g.geoms for x in polys(y)]
    return []
out = {'src': 'Overture Maps 2026-12-16.0 (OpenStreetMap contributors, ODbL)', 'bbox': [S, W, N, E], 'hx': round(HX,1), 'hz': round(HZ,1)}
WID = {'primary': 15, 'secondary': 11, 'tertiary': 9, 'residential': 6.5, 'unclassified': 6.5, 'living_street': 5, 'service': 4, 'pedestrian': 5, 'footway': 2.2, 'path': 2, 'unknown': 4}
roads, rails, south = [], [], []
for r in rows('segment'):
    g = proj(wkb.loads(r['geometry'])); name = nm(r)
    if name and ('MRT' in name or 'Terowongan' in name): continue
    if r['subtype'] == 'rail':
        for l in lines(g.intersection(clip)): rails.append(q(l.simplify(1).coords))
        continue
    if r['subtype'] != 'road' or r['class'] not in WID: continue
    for l in lines(g.intersection(clip)):
        if l.length < 3: continue
        l = l.simplify(0.8); roads.append([r['class'], name, q(l.coords)])
        for c in (l.coords[0], l.coords[-1]):
            if c[1] > HZ - 1.5 and r['class'] in ('primary','secondary','tertiary'): south.append((round(c[0]), r['class'], name))
# merge by class for compactness: [class, [[name, pts]...]]
out['roads'] = roads; out['rails'] = rails
bl = []
for r in rows('building'):
    g = proj(wkb.loads(r['geometry']))
    for p in polys(g):
        if not clip.contains(p) or p.area < 12: continue
        p = p.simplify(0.6)
        if p.geom_type != 'Polygon' or p.area < 12: continue
        hsh = int(hashlib.md5(r['id'].encode()).hexdigest()[:6], 16) / 0xffffff
        a = p.area; name = nm(r)
        if r['height']: h = r['height']
        elif r['num_floors']: h = r['num_floors'] * 3.6 + 1
        elif r['class'] == 'roof' : h = 3.6
        elif a < 60: h = 3.4 + hsh * 1.6
        elif a < 300: h = 4 + hsh * 5
        elif a < 1500: h = 7 + hsh * 9
        else: h = 11 + hsh * 13
        if name and not r['height'] and not r['num_floors'] and a > 400: h = max(h, 14)
        if name:
            for key, hv in (('Halte', 4.5), ('Monumen Nasional', 17), ('Masjid Istiqlal', 30), ('Katedral Jakarta', 32), ('Pompa', 4), ('Gardu', 4)):
                if key in name: h = hv
        kind = {'religious': 1, 'civic': 2, 'military': 2, 'commercial': 3, 'transportation': 4, 'education': 2}.get(r['subtype'], 0)
        if r['class'] == 'roof': kind = 5
        c = list(p.exterior.coords)[:-1]
        if Polygon(c).exterior.is_ccw: c = c[::-1]
        bl.append([round(h, 1), kind, name, q(c)])
out['bld'] = bl
gr = []
GK = {'grass': 0, 'park': 0, 'garden': 0, 'pitch': 1, 'playground': 1, 'pedestrian': 2}
for r in rows('land_use'):
    k = GK.get(r['class'])
    if k is None: continue
    for p in polys(proj(wkb.loads(r['geometry'])).intersection(clip)):
        p = p.simplify(1.0)
        if p.geom_type == 'Polygon' and p.area > 25: gr.append([k, nm(r), q(list(p.exterior.coords)[:-1])])
gr.sort(key=lambda g: g[0] != 0 or -Polygon(list(zip(g[2][::2], g[2][1::2]))).area)
out['green'] = gr
wp, wl = [], []
for r in rows('water'):
    g = proj(wkb.loads(r['geometry'])).intersection(clip)
    for p in polys(g):
        p = p.simplify(1.0)
        if p.geom_type == 'Polygon' and p.area > 20: wp.append(q(list(p.exterior.coords)[:-1]))
    for l in lines(g):
        if l.length > 10: wl.append([12 if r['class'] == 'river' else 7, q(l.simplify(1).coords)])
out['water'] = wp; out['rivers'] = wl
open('/home/user/GTI/src/jakarta.js', 'w').write('// Real map data for the Jakarta Pusat district: Monas, Istiqlal, Gambir and the streets around Medan Merdeka.\n// Source: Overture Maps Foundation release 2026-12-16.0, built on OpenStreetMap. (c) OpenStreetMap contributors, ODbL 1.0;\n// some building footprints from Google Open Buildings (CC BY 4.0) and Microsoft ML Buildings (ODbL). Coordinates are decimetres east / south of the centre.\nexport default ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n')
import os; print('bytes', os.path.getsize('/home/user/GTI/src/jakarta.js'), 'half', HX, HZ)
print('roads', len(roads), 'rails', len(rails), 'bld', len(bl), 'green', len(gr), 'water', len(wp), 'rivers', len(wl))
print('south exits', sorted(set(south), key=str))
print('monas?', [(b[2], b[0], b[3][:2]) for b in bl if b[2] and ('Monumen' in b[2] or 'Monas' in b[2] or 'Istiqlal' in b[2] or 'Katedral' in b[2] or 'Istana' in b[2] or 'Stasiun' in b[2])])
print('all names', sorted(set(b[2] for b in bl if b[2]))[60:])
print('tallest', sorted([(b[0], str(b[2])) for b in bl], reverse=True)[:8])
