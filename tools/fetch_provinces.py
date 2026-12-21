import os, time
import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as pafs, pyarrow.parquet as pq
fs = pafs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ['HTTPS_PROXY'], request_timeout=120, connect_timeout=30)
os.environ.setdefault('AWS_CA_BUNDLE', '/root/.ccr/ca-bundle.crt')
d = ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=divisions/type=division_area/', filesystem=fs, format='parquet')
print(d.schema.names, len(d.files), flush=True)
t0 = time.time()
t = d.to_table(columns=['id', 'geometry', 'subtype', 'class', 'country', 'region', 'names', 'is_land'], filter=(pc.field('country') == 'ID') & (pc.field('subtype') == 'region'))
pq.write_table(t, 'osm/id_regions.parquet'); print(t.num_rows, t.nbytes, round(time.time() - t0), flush=True)
