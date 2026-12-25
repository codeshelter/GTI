import os, time
import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as pafs, pyarrow.parquet as pq
fs = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ['HTTPS_PROXY'], request_timeout=120, connect_timeout=30)
os.environ.setdefault('AWS_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
CITIES = {'medan': (3.5905, 98.6780), 'semarang': (-6.9665, 110.4275), 'samarinda': (-0.5020, 117.1500), 'makassar': (-5.1370, 119.4080), 'jayapura': (-2.5370, 140.7060), 'kuta': (-8.7180, 115.1720), 'ambon': (-3.6950, 128.1810)}
D = 0.0045
rel = 'overturemaps-us-west-2/release/2026-12-16.0/'
for theme, typ, cols in [('transportation','segment',['id','geometry','subtype','class','names']), ('buildings','building',['id','geometry','names','height','num_floors','class','subtype']), ('base','land_use',['id','geometry','subtype','class','names']), ('base','water',['id','geometry','subtype','class','names'])]:
    d = ds.dataset(rel + f'theme={theme}/type={typ}/', filesystem=fs, format='parquet')
    for name, (lat, lon) in CITIES.items():
        if os.path.exists(f'kota/{name}_{typ}.parquet'): continue
        t0 = time.time(); S, N, W, E = lat - D, lat + D, lon - D, lon + D
        flt = (pc.field('bbox','xmin') < E) & (pc.field('bbox','xmax') > W) & (pc.field('bbox','ymin') < N) & (pc.field('bbox','ymax') > S)
        t = d.to_table(columns=cols, filter=flt); pq.write_table(t, f'kota/{name}_{typ}.parquet'); print(name, typ, t.num_rows, round(time.time() - t0), flush=True)
