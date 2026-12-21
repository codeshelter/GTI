import os, sys, json, time
import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as pafs
px = os.environ['HTTPS_PROXY']
os.environ.setdefault('AWS_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
fs = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=px, request_timeout=60, connect_timeout=30)
S, W, N, E = -6.1810, 106.8215, -6.1680, 106.8345
flt = (pc.field('bbox','xmin') < E) & (pc.field('bbox','xmax') > W) & (pc.field('bbox','ymin') < N) & (pc.field('bbox','ymax') > S)
rel = 'overturemaps-us-west-2/release/2026-12-16.0/'
for theme, typ, cols in [('transportation','segment',['id','geometry','subtype','class','names','road_surface']), ('buildings','building',['id','geometry','names','height','num_floors','class','subtype','sources']), ('base','land_use',['id','geometry','subtype','class','names']), ('base','water',['id','geometry','subtype','class','names'])]:
    t0 = time.time()
    d = ds.dataset(rel + f'theme={theme}/type={typ}/', filesystem=fs, format='parquet')
    cols = [c for c in cols if c in d.schema.names]
    t = d.to_table(columns=cols, filter=flt)
    import pyarrow.parquet as pq
    pq.write_table(t, f'osm/{typ}.parquet')
    print(typ, t.num_rows, 'files', len(d.files), round(time.time()-t0), 's', flush=True)
