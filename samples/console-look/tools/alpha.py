# Joins each leaf cut-out mask to its picture, which the web format needs.
import json,glob,os,urllib.request,io
from PIL import Image,ImageFilter
import numpy as np
get=lambda u: urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-browser'}),timeout=40).read()
for g in sorted(glob.glob('raw/m/*/*.gltf')):
    a=os.path.basename(g)[:-5]; j=json.load(open(g)); ch=False
    for mt in j.get('materials',[]):
        if mt.get('alphaMode','OPAQUE')=='OPAQUE': continue
        im=j['images'][j['textures'][mt['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
        if im['uri'].endswith('.png'): continue
        stem=im['uri'].split('/')[-1].replace(a+'_','').replace('diff_1k.jpg',''); key=stem+'alpha'
        f=json.loads(get(f'https://api.polyhaven.com/files/{a}')); k=next((k for k in f if k.lower()==key.lower()),None)
        if not k: print(a,'no mask',key,[x for x in f]); continue
        A=Image.open(io.BytesIO(get(f[k]['1k']['png']['url']))); A=A.convert('L') if A.mode!='I;16' else Image.fromarray((np.array(A)/257).astype('uint8'))
        D=Image.open(os.path.dirname(g)+'/'+im['uri']).convert('RGB').resize(A.size); d=np.array(D).astype(float); w=(np.array(A)>200).astype(float)
        out=d*w[...,None]; have=w.copy()
        for r in (2,5,12,40,160):
            c=np.stack([np.array(Image.fromarray((d[...,q]*w).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) for q in range(3)],-1).astype(float); n=np.array(Image.fromarray((w*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
            m=(have<.5)&(n>.02); out[m]=(c/np.maximum(n,.02)[...,None])[m]; have[m]=1
        o=Image.fromarray(np.clip(out,0,255).astype('uint8')); o.putalpha(A); u=im['uri'].rsplit('.',1)[0]+'_a.png'; o.save(os.path.dirname(g)+'/'+u); im['uri']=u; im['mimeType']='image/png'; ch=True; print(a,k,A.size)
    if ch: json.dump(j,open(g,'w'))
