"""Surfaces: fetches CC0 photo textures from Poly Haven and packs them into two pictures for the game.
  python surfaces.py <folder for downloads> ../../nyata
nyata/warna.webp   8 x 4 squares of colour (contact shadow already mixed in)
nyata/relief.webp  8 x 4 squares: red, green = slope of the surface, blue = roughness
nyata/bahan.json   mean colour of every square, so the game can tint it"""
import sys, os, json, urllib.request, concurrent.futures as F
import numpy as np
from PIL import Image
# name, share of contact shadow, contrast
LAYERS = [('plaster', 'painted_plaster_wall', 1, 1), ('lapuk', 'worn_mossy_plasterwall', 1, 0.8), ('beton', 'concrete_wall_007', 1, 1), ('paving', 'pavement_03', 1, 1),
          ('aspal', 'asphalt_04', 1, 1), ('genteng', 'roof_tiles_14', 1, 1), ('seng', 'corrugated_iron_02', 1, 1), ('karat', 'worn_corrugated_iron', 1, 1),
          ('rumbia', 'thatch_roof_angled', 1, 1), ('papan', 'weathered_planks', 1, 1), ('lambung', 'weathered_brown_planks', 1, 1), ('kayu', 'rough_wood', 1, 1),
          ('anyaman', 'bamboo_wall_02', 1, 1), ('kulit', 'bark_brown_02', 1, 1), ('palem', 'palm_tree_bark', 1, 0.8), ('rumput', 'leafy_grass', 1, 1),
          ('hutan', 'brown_mud_leaves_01', 1, 1), ('serasah', 'mud_forest', 1, 1), ('tanah', 'brown_mud_dry', 1, 1), ('laterit', 'red_laterite_soil_stones', 1, 1),
          ('pasir', 'sand_01', 1, 1), ('retak', 'mud_cracked_dry_03', 1, 1), ('kerikil', 'gravel_floor_02', 1, 1), ('batu', 'rock_face_03', 1, 1),
          ('tebing', 'cliff_side', 1, 1), ('hangus', 'burned_ground_01', 1, 1), ('cat', 'green_metal_rust', 1, 0.8), ('baja', 'metal_plate_02', 1, 1),
          ('goni', 'hessian_230', 1, 1), ('bata', 'red_brick_03', 1, 1), ('ubin', 'square_tiles', 1, 1), ('puing', 'rubble', 1, 1)]
def get(d, n, m):
    f = f'{d}/{n}_{m}.jpg'
    if not os.path.exists(f):
        u = f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{n}/{n}_{m}_1k.jpg'
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'asset-fetch'}), timeout=60).read())
    return f
def main(dl, out, N=512):
    os.makedirs(dl, exist_ok=True); os.makedirs(out, exist_ok=True)
    with F.ThreadPoolExecutor(8) as p: list(p.map(lambda a: get(dl, *a), [(l[1], m) for l in LAYERS for m in ('diff', 'nor_gl', 'arm')]))
    A = np.zeros((N * 4, N * 8, 3)); B = np.zeros((N * 4, N * 8, 3)); info = []
    load = lambda f: np.asarray(Image.open(f).convert('RGB').resize((N, N), Image.LANCZOS)) / 255.
    for i, (key, n, ao, con) in enumerate(LAYERS):
        c, nr, arm = [load(get(dl, n, m)) for m in ('diff', 'nor_gl', 'arm')]; y, x = i // 8 * N, i % 8 * N
        lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) * (1 - ao * 0.75 * (1 - arm[..., :1])); mean = lin.mean((0, 1)); lin = np.clip(mean * (lin / mean) ** con, 0, 1)
        mean = lin.mean((0, 1)); info.append([key] + [round(float(v), 4) for v in mean])
        A[y:y + N, x:x + N] = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055); B[y:y + N, x:x + N] = np.dstack([nr[..., 0], nr[..., 1], arm[..., 1]])
    im = lambda a: Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255 + 0.5))
    im(A).save(f'{out}/warna.webp', quality=82, method=6); im(B).save(f'{out}/relief.webp', quality=86, method=6, exact=True)
    json.dump({'n': N, 'cols': 8, 'layers': info}, open(f'{out}/bahan.json', 'w'), separators=(',', ':'))
main(sys.argv[1], sys.argv[2])
