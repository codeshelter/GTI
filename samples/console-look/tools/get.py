# Downloads the scanned models, materials and skies (all CC0) from Poly Haven into raw/.
import json,os,sys,urllib.request,concurrent.futures as cf
UA={'User-Agent':'asset-browser'}
def get(u,p=None):
    if p and os.path.exists(p) and os.path.getsize(p): return
    d=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
    if p: os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(d)
    else: return d
def model(a):
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}')); g=f['gltf']['1k']['gltf']; r=[(g['url'],f'raw/m/{a}/{a}.gltf')]+[(v['url'],f'raw/m/{a}/{k}') for k,v in g['include'].items()]
    for u,p in r:
        assert '..' not in p; get(u,p)
    return a, g['size']+sum(v['size'] for v in g['include'].values())
def tex(a):
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}'))
    for k,n in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm'),('Rough','rough'),('Displacement','disp')):
        if k in f: get(f[k]['1k' if k!='Diffuse' else '2k']['jpg']['url'],f'raw/t/{a}_{n}.jpg')
    return a,0
def sky(a):
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}')); get(f['hdri']['1k']['hdr']['url'],f'raw/h/{a}.hdr')
    if 'tonemapped' in f: get(f['tonemapped']['url'],f'raw/h/{a}.jpg')
    return a,0
M='CoffeeCart_01 WoodenTable_01 bananas caged_hanging_light calathea_orbifolia_01 cardboard_box_01 concrete_cat_statue covered_car exterior_aircon_unit fern_02 jacaranda_tree metal_trash_can modular_electricity_poles old_tyre pachira_aquatica_01 painted_wooden_bench planter_box_02 planter_pot_clay plastic_bottle_gallon plastic_broom plastic_crate_01 plastic_crate_03 plastic_jerrycan plastic_monobloc_chair_01 plastic_thermos potted_plant_01 potted_plant_02 potted_plant_04 power_box_01 rollershutter_door small_lpg_tank small_wooden_table_01 street_lamp_02 trashbag utility_box_02 vintage_electric_kettle water_manhole_cover weed_plant_02 wicker_basket_01 wooden_crate_02'.split()
T='yellow_plaster blue_plaster_weathered worn_plaster_wall white_plaster_rough_01 painted_plaster_wall beige_wall_001 worn_mossy_plasterwall concrete_wall_004 corrugated_iron_02 painted_metal_shutter clay_roof_tiles_02 concrete_pavers_02 square_tiles asphalt_02'.split()
H='qwantani_late_afternoon_puresky qwantani_dusk_2_puresky qwantani_night_puresky'.split()
with cf.ThreadPoolExecutor(12) as ex:
    fs={ex.submit(f,a):a for f,l in ((model,M),(tex,T),(sky,H)) for a in l}
    for q in cf.as_completed(fs):
        try:
            a,s=q.result()
            if s: print(f'{a}:{s/1e6:.1f}',end=' ')
        except Exception as e: print('\nFAIL',fs[q],repr(e)[:90])
