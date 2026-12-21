import pyarrow.parquet as pq, json, os
from shapely import wkb
from shapely.ops import unary_union
rows = pq.read_table('osm/id_regions.parquet').to_pylist()
by = {}
for r in rows:
    if r['is_land'] is False: continue
    by.setdefault(r['region'], []).append(r)
print(len(rows), len(by))
NAME = {}
out = []
tot = 0
for reg, rs in sorted(by.items()):
    name = (rs[0]['names'] or {}).get('primary') or reg
    g = unary_union([wkb.loads(r['geometry']) for r in rs]).simplify(0.012)
    ps = [p for p in (g.geoms if g.geom_type == 'MultiPolygon' else [g]) if p.area > 0.0016]
    rings = []
    for p in ps:
        c = list(p.exterior.coords)[:-1]
        rings.append([int(round(v * 100)) for xy in c for v in xy[:2]]); tot += len(c)
    out.append([reg, name, rings])
    print(reg, name, len(ps), sum(len(r) // 2 for r in rings), [round(v, 1) for v in g.bounds])
open('/home/user/GTI/src/nusantara.js', 'w').write('// Outlines of Indonesia\'s 38 provinces, simplified. Source: Overture Maps Foundation release 2026-12-16.0 (divisions), built on OpenStreetMap.\n// (c) OpenStreetMap contributors, ODbL 1.0. Each entry: [ISO code, name, [rings]]; a ring is lon,lat pairs in hundredths of a degree.\nexport default ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\n')
print('verts', tot, 'bytes', os.path.getsize('/home/user/GTI/src/nusantara.js'))
