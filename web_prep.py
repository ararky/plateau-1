# 自分で飛べるページ用のデータを作る: python3 -I web_prep.py data out docs/fly/d
# prep.py と ground.py の後に実行。建物はLOD1の屋根の形と高さだけにし、壁はブラウザ側で立てる
import sys,os,json,gzip,collections
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
D,O,W=sys.argv[1:4];os.makedirs(W,exist_ok=True)
import prep as P
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
meta=json.load(open(O+'/meta.json'));N=meta['N'];CELL=1500
def gz(fn,*a):
    b=gzip.compress(b''.join(np.ascontiguousarray(x).tobytes() for x in a),9,mtime=0);open(f'{W}/{fn}','wb').write(b);return len(b)
PT=json.load(open(O+'/phototile.json')) if os.path.exists(O+'/phototile.json') else {}
CV=np.load(O+'/photocover.npy') if os.path.exists(O+'/photocover.npy') else None
def cover(u,i):  # 屋根の中の点が写真つき建物の屋根に6割以上重なれば、その区画の番号
    T=u[i];w=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4]])/np.array([[3],[6],[6],[6]]);p=np.einsum('kj,tjc->tkc',w,T).reshape(-1,2);x=(p[:,0]+2100).astype(int);z=(p[:,1]+4700).astype(int);ok=(x>=0)&(z>=0)&(x<CV.shape[1])&(z<CV.shape[0])
    if not ok.all():return 0
    v=CV[z,x];ar=np.repeat(abs((T[:,1,0]-T[:,0,0])*(T[:,2,1]-T[:,0,1])-(T[:,1,1]-T[:,0,1])*(T[:,2,0]-T[:,0,0])),4);h=v>0
    return int(np.bincount(v[h],ar[h]).argmax()) if ar[h].sum()>.6*ar.sum() else 0
def ptile(q):  # 同じ場所・大きさの写真タイルの番号
    lo,hi=q.min(0),q.max(0)
    if hi[1]>500 and TI:return int(np.argmax([t[5] for t in TI]))+1  # スカイツリー
    c=[(lo[0]+hi[0])/2,(lo[2]+hi[2])/2,np.hypot(hi[0]-lo[0],hi[2]-lo[2])/2];d=[abs(np.array(t[:3])-c).max() for t in TI];return int(np.argmin(d))+1 if d and min(d)<3 else 0
def lod1(x):
    k,fn=x
    try:ids,ps=P.load(fn)
    except Exception as e:print('ERR',fn,e);return []
    ad=P.ADR.get(fn) or [];out=[]
    for V,F,b,uv,img in ps:
        T=V[F];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);l=np.linalg.norm(n,axis=1);ok=l>1e-6
        F=F[ok];n=n[ok]/l[ok,None];fb=b[F[:,0]];up=n[:,1]>.5
        o=np.argsort(fb,kind='stable');cut=np.searchsorted(fb[o],np.arange(fb.max()+2)) if len(fb) else [0]
        for q in range(len(cut)-1):
            s=o[cut[q]:cut[q+1]]
            if not len(s):continue
            y=V[F[s]][...,1];lo,hi=y.min(),y.max()
            r=s[up[s]];r=r[V[F[r]][...,1].min(1)>hi-.3]
            if not len(r) or hi-lo<1.5:continue
            xz=np.round(V[F[r]].reshape(-1,3)[:,[0,2]],2);u,i=np.unique(xz,axis=0,return_inverse=True);i=i.reshape(-1,3)
            i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]
            if not len(i):continue
            c=(u.min(0)+u.max(0))/2;pt=PT.get(ids[q],0) if ids and q<len(ids) else 0
            if not pt and CV is not None and k.startswith('13106'):pt=cover(u,i)
            seed=int(ids[q][-4:],16)%251 if ids and q<len(ids) and ids[q] else q%251
            a=ad[q] if q<len(ad) else None;inr=-78<c[0]-(c[1]+490)*.045<172 and -868<c[1]+(c[0]-50)*.05<-484
            mid=k.startswith('13107') and (a=='東京都墨田区緑一丁目' or (not a and inr))
            out.append((c,lo-N,hi-lo,seed,mid,u,i,pt))
    return out
if __name__=='__main__':
    from multiprocessing import get_context
    ONLY=len(sys.argv)>4   # 4つ目に何か書くと、中央区側の地面だけ作り直す
    J=[] if ONLY else [(k,l['f']) for k,L in P.man.items() if 'bldg_lod1' in k for l in L];C=collections.defaultdict(list);seen=set()
    with get_context('fork').Pool(4) as p:
        for r in p.imap(lod1,J,4):
            for b in r:
                key=(round(b[0][0],1),round(b[0][1],1),round(b[2],1))
                if key in seen or b[2]>280:continue
                seen.add(key);C[tuple(np.floor(b[0]/CELL).astype(int).tolist())].append(b)
    A=[-6300,-5800,4800,8800];MB=[-3700,-450,-1380,2000]
    def mid():mask(O+'/mid.jpg',meta['mid'],O+'/water_mid.png',MB,2,'mid.webp')
    idx=[];tot=0
    for (cx,cz),L in sorted(C.items()):
        nv=np.array([len(b[5]) for b in L],'<u2');nt=np.array([len(b[6]) for b in L],'<u2')
        v=np.concatenate([b[5] for b in L])-np.array([cx,cz])*CELL+300
        v=np.clip(np.round(v/2100*65535),0,65535).astype('<u2')
        s=gz(f'b_{cx}_{cz}.gz',np.array([len(L),len(v),nt.sum()],'<u4'),nv,nt,np.array([round(b[1]*10) for b in L],'<i2'),np.array([round(b[2]*10) for b in L],'<u2'),
             np.array([b[3] for b in L],'<u2')+np.array([b[4]*1000 for b in L],'<u2'),v[:,0],v[:,1],np.concatenate([b[6] for b in L]).astype('<u2'),np.array([b[7] for b in L],'<u2'))
        idx.append([cx,cz,len(L)]);tot+=s
    print('写真つき',sum(b[7]>0 for L in C.values() for b in L));print('棟数',sum(i[2] for i in idx),'緑一丁目',sum(b[4] for L in C.values() for b in L),'MB',tot/1e6)
    if not ONLY:
        # 橋と、とても高い建物はそのままの形で
        G=[]
        TI=json.load(open(W+'/p/index.json')) if os.path.exists(W+'/p/index.json') else []
        for i in json.load(open(O+'/index.json')):
            k,n=i['name'],i['n']
            if 'brid' not in k and 'bldg_lod2' not in k:continue
            b=np.memmap(f'{O}/{k}.bin',np.uint8);p=b[:12*n].view('<f4').reshape(-1,3);h=b[16*n:28*n].view('<f4').reshape(-1,3)
            s=np.ones(n,bool) if 'brid' in k else h[:,1]>280
            if s.any():
                q=p[s].copy();q[:,1]-=N;g=h[s].copy();g[:,0]-=N;g[:,2]%=1000
                if 'brid' in k:g[:,1]=0
                G.append(np.concatenate([q,g,np.full((len(q),1),ptile(q) if '_t' in k else 0)],1));print(k,s.sum()//3,ptile(q) if '_t' in k else 0)
        G=np.concatenate(G).astype('<f4');print('写真つきの橋など',sorted(set(G[:,6])));G[:,:3]=np.round(G[:,:3],2);u,i=np.unique(G,axis=0,return_inverse=True)
        print('橋ほか',len(i)//3,gz('m2.gz',np.array([len(u),len(i)],'<u4'),u.T.astype('<f4'),i.astype('<u4').ravel()))
    # 地面: R水 G緑 B明るさ
    def lin(a):a=a/255.;return np.where(a<.04045,a/12.92,((a+.055)/1.055)**2.4)
    def mask(src,ext,wat,box,m,fn):
        im=Image.open(src);sx=im.width/(ext[2]-ext[0]);sz=im.height/(ext[3]-ext[1]);cr=[(box[0]-ext[0])*sx,(box[1]-ext[1])*sz,(box[2]-ext[0])*sx,(box[3]-ext[1])*sz]
        S=(round((box[2]-box[0])/m),round((box[3]-box[1])/m));im=im.resize(S,Image.LANCZOS,box=cr).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1))
        w=Image.open(wat);fx=w.width/im0(src);w=w.resize(S,Image.BILINEAR,box=[c*fx for c in cr]);w=np.asarray(w)/255.
        a=lin(np.asarray(im).astype(float));lum=a@[.3,.6,.1];gq=a[...,1]/np.maximum((a[...,0]+a[...,2])/2,.01)
        ss=lambda p,q,x:(lambda t:t*t*(3-2*t))(np.clip((x-p)/(q-p),0,1))
        wa=w*np.maximum(1-ss(.13,.24,lum),ss(1.14,1.24,gq));gn=ss(1.08,1.24,gq)*(1-wa)
        Image.fromarray((np.stack([wa,gn,lum**.6],-1)*255).astype('u1')).save(f'{W}/{fn}',quality=72,method=6)
        o=Image.open(f'{W}/{fn}');o.resize((o.width//2,o.height//2),Image.BOX).save(f'{W}/'+fn.replace('.','_s.'),quality=78,method=6);print(fn,S,os.path.getsize(f'{W}/{fn}')/1e6)
    im0=lambda s:Image.open(s).width
    mid()
    if ONLY:sys.exit()
    n=meta['near'];nb=[-1380,-1900,1460,1900]
    mask(O+'/near.jpg',n,O+'/water_near.png',nb,1,'near.webp');mask(O+'/far.jpg',meta['far'],O+'/water_far.png',A,4,'far.webp')
    # 標高 30m
    d=np.fromfile(O+'/dem.f32','<f4').reshape(meta['demsize'][1],meta['demsize'][0]);e=meta['dem'];st=30
    gx=np.arange(A[0],A[2]+1,st);gz_=np.arange(A[1],A[3]+1,st)
    ii=((gz_-e[1])/(e[3]-e[1])*d.shape[0]).astype(int);jj=((gx-e[0])/(e[2]-e[0])*d.shape[1]).astype(int)
    from numpy.lib.stride_tricks import sliding_window_view as sw
    k=np.pad(d,3,'edge');h=sw(k,(7,7))[ii][:,jj].mean((-1,-2));print('標高',h.shape,h.min(),h.max(),gz('h.gz',np.round(h*20).astype('<i2')))
    json.dump(dict(cell=CELL,area=A,near=nb,mid=MB,step=st,hs=[len(gx),len(gz_)],chunks=idx),open(W+'/index.json','w'))
