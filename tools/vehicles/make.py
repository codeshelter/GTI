# make.py <name>: builds one vehicle and saves out/<name>.blend
import sys, importlib, time, os; from kit import *
t = time.time(); os.makedirs(f'{HERE}/out', exist_ok=True); start(); importlib.import_module(sys.argv[1]).build(); bpy.ops.wm.save_as_mainfile(filepath=f'{HERE}/out/{sys.argv[1]}.blend', compress=False); print(sys.argv[1], 'built', round(time.time() - t, 1), 's', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), 'faces')
