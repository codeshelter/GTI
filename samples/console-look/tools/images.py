# Shrinks the wall and road pictures and the skies for the web.
import re, os, shutil
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
os.makedirs('out/t', exist_ok=True); os.makedirs('out/h', exist_ok=True)
for a in re.search(r"WALLS = '([^']+)'", open('src/main.js').read())[1].split():
    for k in ('diff', 'nor', 'arm'): Image.open(f'raw/t/{a}_{k}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'out/t/{a}_{k}.webp', quality=84 if k == 'nor' else 80)
for n, k in (('qwantani_late_afternoon_puresky', 'day'), ('qwantani_dusk_2_puresky', 'dusk'), ('qwantani_night_puresky', 'night')):
    Image.open(f'raw/h/{n}.jpg').convert('RGB').resize((4096, 2048), Image.LANCZOS).crop((0, 0, 4096, 1200)).save(f'out/h/{k}.webp', quality=80 if k == "night" else 82); shutil.copy(f'raw/h/{n}.hdr', f'out/h/{k}.hdr')
