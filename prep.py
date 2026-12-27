import json,os,sys,struct,math,io,collections
import numpy as np, DracoPy
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
D,O=sys.argv[1:3];man=json.load(open(D+'/man.json'))
LON0,LAT0=139.7985,35.6880
a=6378137.0;f=1/298.257222101;e2=f*(2-f)
def ecef(lo,la,h):
    lo,la=np.radians(lo),np.radians(la);N=a/np.sqrt(1-e2*np.sin(la)**2)
    return np.stack([(N+h)*np.cos(la)*np.cos(lo),(N+h)*np.cos(la)*np.sin(lo),(N*(1-e2)+h)*np.sin(la)],-1)
def geod(p):
    x,y,z=p.T;r=np.hypot(x,y);la=np.arctan2(z,r*(1-e2))
    for _ in range(5):
        N=a/np.sqrt(1-e2*np.sin(la)**2);h=r/np.cos(la)-N;la=np.arctan2(z,r*(1-e2*N/(N+h)))
    N=a/np.sqrt(1-e2*np.sin(la)**2);return np.degrees(np.arctan2(y,x)),np.degrees(la),r/np.cos(la)-N
s=math.sin(math.radians(LAT0));KX=math.radians(1)*a/math.sqrt(1-e2*s*s)*math.cos(math.radians(LAT0));KY=math.radians(1)*a*(1-e2)/(1-e2*s*s)**1.5
def local(p):  # x east, y up(ellipsoidal h), z south
    lo,la,h=geod(p);return np.stack([(lo-LON0)*KX,h,-(la-LAT0)*KY],-1)
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}
ADR={}
def load(fn):
    b=open(D+'/tiles/'+fn,'rb').read();ids=None
    if b[:4]==b'b3dm':
        h=struct.unpack('<4sIIIIII',b[:28]);o=28+h[3]+h[4];t=b[o:o+h[5]].strip()
        if t:
            jt=json.loads(t);ids=jt.get('gml_id');ADR[fn]=jt.get('bldg:address')
        b=b[28+sum(h[3:7]):]
    n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[20+n+8:]
    rtc=np.array(j.get('extensions',{}).get('CESIUM_RTC',{}).get('center',[0,0,0]))
    bv=lambda i:B[j['bufferViews'][i].get('byteOffset',0):][:j['bufferViews'][i]['byteLength']]
    out=[]
    def nodeM(nd):
        M=np.eye(4)
        if 'matrix' in nd:return np.array(nd['matrix']).reshape(4,4).T
        if 'translation' in nd:M[:3,3]=nd['translation']
        return M
    def walk(i,M):
        nd=j['nodes'][i];M=M@nodeM(nd)
        if 'mesh' in nd: do(j['meshes'][nd['mesh']],M)
        for c in nd.get('children',[]):walk(c,M)
    def do(me,M):
        for pr in me['primitives']:
            A=pr['attributes'];dr=pr.get('extensions',{}).get('KHR_draco_mesh_compression')
            if dr:
                m=DracoPy.decode(bv(dr['bufferView']));A=dr['attributes'];un={x['unique_id']:x['data'] for x in m.attributes}
                get=lambda k:np.asarray(un[A[k]]);F=np.asarray(m.faces).reshape(-1,3).astype(int)
            else:
                def acc(i):
                    ac=j['accessors'][i];v=j['bufferViews'][ac['bufferView']];dt=np.dtype(CT[ac['componentType']]);nc={'SCALAR':1,'VEC2':2,'VEC3':3}[ac['type']]
                    st=v.get('byteStride') or dt.itemsize*nc;o0=v.get('byteOffset',0)+ac.get('byteOffset',0)
                    return np.ndarray((ac['count'],nc),dt,B,o0,(st,dt.itemsize)).copy()
                get=lambda k:acc(A[k]);F=acc(pr['indices']).reshape(-1,3).astype(int)
            P=np.asarray(get('POSITION'),float).reshape(-1,3);P=P@M[:3,:3].T+M[:3,3]
            P=np.stack([P[:,0],-P[:,2],P[:,1]],-1)+rtc
            bk=next((k for k in('_BATCHID','_FEATURE_ID_0') if k in A),None);bid=get(bk).reshape(-1).astype(int) if bk else np.zeros(len(P),int)
            uv=None;img=None;col=(1,1,1)
            mt=j['materials'][pr['material']] if 'material' in pr else {}
            pb=mt.get('pbrMetallicRoughness',{});bt=pb.get('baseColorTexture')
            if bt is not None and 'TEXCOORD_0' in A:
                t=j['textures'][bt['index']];src=t.get('extensions',{}).get('EXT_texture_webp',{}).get('source',t.get('source'))
                img=bv(j['images'][src]['bufferView']);uv=np.asarray(get('TEXCOORD_0'),np.float32).reshape(-1,2)
            out.append((local(P),F,bid,uv,img))
    for r in j['scenes'][j.get('scene',0)]['nodes']:walk(r,np.eye(4))
    return ids,out

MID=True
R=np.array([[-150.,-900],[0,1000]])
def near(c,lim):
    A,B=R[0],R[1]-R[0];t=np.clip(((c-A)@B)/(B@B),0,1);return np.hypot(*(c-A-t[:,None]*B).T)<lim
def job(x):
    k,fn=x
    try:ids,ps=load(fn)
    except Exception as e:print('ERR',fn,repr(e),flush=True);return k,fn,[]
    if not ps:return k,fn,[]
    nb=max(p[2].max() for p in ps)+1
    lo=np.full((nb,3),1e9);hi=-lo
    for P,F,b,uv,img in ps:np.minimum.at(lo,b,P);np.maximum.at(hi,b,P)
    c=((lo+hi)/2)[:,[0,2]];nr=near(c,1050);tall=(hi[:,1]-lo[:,1])>280
    keep=(nr|tall) if 'bldg_lod2' in k else ~(nr|tall) if 'bldg_lod1' in k else np.ones(nb,bool)
    if 'brid_lod1' in k:
        boxy=(hi-lo)[:,1]>12
        if fn.replace('lod1','lod2') in L2F and fn.endswith('glb'):return k,fn,[]
        if ids:keep=np.array([q not in L2B for q in ids])[:nb]
        keep=keep&~boxy
    seed=np.array([int(ids[q][-4:],16)%251 if ids and ids[q] else q%251 for q in range(nb)])
    if k=='13107_bldg_lod2' and ADR.get(fn):
        ad=ADR[fn]
        for q in range(nb):
            x,z=c[q];inr=-78<x-(z+490)*.045<172 and -868<z+(x-50)*.05<-484
            if ad[q]=='東京都墨田区緑一丁目' or (not ad[q] and inr and MID):seed[q]+=1000
    res=[]
    for P,F,b,uv,img in ps:
        F=F[keep[b[F[:,0]]]]
        if not len(F):continue
        T=P[F];nn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);l=np.linalg.norm(nn,axis=1);ok=l>1e-6
        F=F[ok];nn=nn[ok]/l[ok,None];i=F.reshape(-1);bb=b[i]
        n4=np.zeros((len(i),4),'i1');n4[:,:3]=np.repeat(np.round(nn*127),3,0)
        bh=np.stack([lo[bb,1],(hi-lo)[bb,1],seed[bb]],-1).astype('f4')
        res.append((P[i].astype('f4'),n4,bh,None if uv is None else uv[i].astype('f4'),img))
    return k,fn,res
L2F={l['f'] for k in man if 'brid_lod2' in k for l in man[k]}
L2B=set()
for q in L2F:
    if q.endswith('b3dm'):
        L2B|=set(load(q)[0] or [])
if __name__=='__main__':
    from multiprocessing import get_context
    J=[(k,l['f']) for k,L in man.items() for l in L]
    G=collections.defaultdict(list);idx=[]
    def put(name,parts,img=None,uv=None):
        a=[np.concatenate([q[i] for q in parts]) for i in range(3)]
        if uv is not None:a.append(uv)
        open(f'{O}/{name}.bin','wb').write(b''.join(x.tobytes() for x in a))
        if img:open(f'{O}/{name}.webp','wb').write(img)
        idx.append(dict(name=name,n=len(a[0]),tex=bool(img)))
    with get_context('fork').Pool(4) as pool:
        t=0
        for k,fn,res in pool.imap(job,J,4):
            for r in res:
                if r[4]:
                    t+=1;print(k,'tex',len(r[0])//3,Image.open(io.BytesIO(r[4])).size);put(f'{k}_t{t}',[r],r[4],r[3])
                elif 'bldg_lod1' in k:
                    m=r[0].reshape(-1,3,3).mean(1);cell=np.floor(m[:,[0,2]]/1500).astype(int)
                    for cc in np.unique(cell,axis=0):
                        s=np.repeat((cell==cc).all(1),3);G[f'bldg_lod1_{cc[0]}_{cc[1]}'].append((r[0][s],r[1][s],r[2][s],None,None))
                else:G[k].append(r)
    for k,v in G.items():
        put(k,v)
        if 'bldg_lod1' not in k:print(k,idx[-1]['n']//3,'tri','y',np.percentile(np.concatenate([q[0][:,1] for q in v]),[0,5,50,95,100]).round(1))
    json.dump(idx,open(O+'/index.json','w'))
    print('total',sum(i['n'] for i in idx)//3)
