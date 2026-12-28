import json,os,sys,math,urllib.request,concurrent.futures as cf,struct
D=sys.argv[1]
ds=json.load(open(D+'/ds.json'))['datasets']
U={x['id']:x['url'] for x in ds if x['format']=='3D Tiles'}
near=(139.7845,35.6715,139.8135,35.7045); mid=(139.765,35.645,139.835,35.725); wide=(139.735,35.615,139.850,35.735)
jobs={}
for w in('13107','13108'):
    for k in('bldg_lod2','bldg_lod1','brid_lod2','brid_lod1','frn_lod3','tran_lod3','veg_SolitaryVegetationObject_lod1','veg_SolitaryVegetationObject_lod2','veg_SolitaryVegetationObject_lod3','veg_PlantCover_lod1','veg_PlantCover_lod2','wtr_lod1'):
        i=w+'_'+k
        if i in U: jobs[i]=wide if k in('bldg_lod1','brid_lod1','wtr_lod1') else mid if k=='bldg_lod2' else near
for w in('13101','13102','13103','13106'):
    for k in('bldg_lod1','brid_lod1','wtr_lod1','bldg_lod2'):
        i=w+'_'+k
        if i in U: jobs[i]=((139.754,)+mid[1:] if w=='13101' else mid) if k.endswith('lod2') else wide
        else: print('none',i)
def get(u,p):
    if os.path.exists(p): return
    for t in range(4):
        try: b=urllib.request.urlopen(u,timeout=60).read();break
        except Exception as e:
            if t==3: print('fail',u,e);return
    os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(b)
todo=[];man={}
for i,bb in jobs.items():
    base=U[i].rsplit('/',1)[0]
    t=json.loads(urllib.request.urlopen(U[i],timeout=60).read())
    L=[]
    def w(n):
        r=[math.degrees(v) for v in n['boundingVolume']['region'][:4]]
        if r[2]<bb[0] or r[0]>bb[2] or r[3]<bb[1] or r[1]>bb[3]: return
        c=n.get('content');ch=n.get('children') or []
        if ch: [w(k) for k in ch]
        elif c:
            uri=c.get('uri') or c['url']; L.append(dict(f=i+'/'+uri,r=r)); todo.append((base+'/'+uri,D+'/tiles/'+i+'/'+uri))
    w(t['root']);man[i]=L
json.dump(man,open(D+'/man.json','w'))
with cf.ThreadPoolExecutor(12) as ex: list(ex.map(lambda a:get(*a),todo))
for i,L in man.items(): print(i,len(L),round(sum(os.path.getsize(D+'/tiles/'+l['f']) for l in L if os.path.exists(D+'/tiles/'+l['f']))/1e6,1),'MB')
b=open(D+'/tiles/'+man['13107_bldg_lod2'][0]['f'],'rb').read()
h=struct.unpack('<4sIIIIII',b[:28]);print(h);print(b[28:28+h[3]])
g=b[28+sum(h[3:7]):];n=struct.unpack('<I',g[12:16])[0];j=json.loads(g[20:20+n]);print({k:(v if len(str(v))<400 else str(v)[:400]) for k,v in j.items()})
