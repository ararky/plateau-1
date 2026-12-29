# 写真の色で見るモードのデータ: python3 -I photo_prep.py data out docs/fly/d
# 壁の写真があるPLATEAUの建物・橋と、航空写真。web_prep.py より先に実行（建物→写真タイルの対応表 out/phototile.json を渡す）
import sys,os,io,json,gzip,collections
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
D,O,W=sys.argv[1:4];os.makedirs(W+'/p',exist_ok=True)
import prep as P
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
meta=json.load(open(O+'/meta.json'));N=meta['N']
RT=np.array([[-250,-2000],[-150,-900],[0,1000],[-990,1298],[-1462,1287],[-2003,1384],[-1753,1000],[-2182,433],[-2560,850],[-3120,750]],float)
SP=np.array([[-471,-987],[-163,-2974],[1104,-2452],[-2842,754],[-3032,1809]],float) # 両国 浅草 スカイツリー 東京駅 銀座
def dist(c):
    d=np.hypot(*(SP-c).T).min()-250
    for a,b in zip(RT[:-1],RT[1:]):
        t=np.clip(((c-a)@(b-a))/((b-a)@(b-a)),0,1);d=min(d,np.hypot(*(c-a-t*(b-a))))
    return d
# 通り道の外で、永代橋から川の先に見える分（中央区の佃・月島・晴海、江東区の豊洲側）。遠くからしか見ないので細かい版は作らない
def more(k,c):return k[:5] in('13102','13108') and c[1]>900 and np.hypot(*(np.array([[-815,1227],[-990,1500],[-1100,1800]],float)-c).T).min()<2400
def tile(x):
    k,fn=x
    try:ids,ps=P.load(fn)
    except Exception as e:return k,fn,[]
    out=[]
    for V,F,b,uv,img in ps:
        if img is None or uv is None:continue
        T=V[F];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);l=np.linalg.norm(n,axis=1);ok=(l>1e-5)&(n[:,1]>-.9*l)
        F=F[ok];
        if not len(F):continue
        lo,hi=V[F].reshape(-1,3).min(0),V[F].reshape(-1,3).max(0);c=((lo+hi)/2)[[0,2]]
        ex=dist(c)>650
        if ex and not more(k,c):continue
        im=Image.open(io.BytesIO(img)).convert('RGB');w,h=im.size;HI=b'';hz=0
        if max(w,h)>1024 and not ex:  # 近くで見る用。長辺2048まで
            s=min(1,2048/max(w,h));hm=im.resize((round(w*s),round(h*s)),Image.LANCZOS) if s<1 else im;HB=io.BytesIO();hm.save(HB,'WEBP',quality=55,method=4);HI=HB.getvalue();hz=round(hm.width*hm.height/1e6,2)
        s=max(min(1024/max(w,h),1),.25) if max(w,h)<=4096 else 1024/max(w,h)
        s=min(s,.5) if max(w,h)>1024 else s
        im=im.resize((max(8,round(w*s)),max(8,round(h*s))),Image.BOX);B=io.BytesIO();im.save(B,'WEBP',quality=62,method=4);HB=io.BytesIO();im.resize((max(4,im.width//2),max(4,im.height//2)),Image.BOX).save(HB,'WEBP',quality=68,method=4)
        r=V-[0,N,0];r=np.round(r,2);q=np.concatenate([r,np.nan_to_num(uv)],1)[F.reshape(-1)];u,i=np.unique(np.round(q,5),axis=0,return_inverse=True)
        a=u[:,:3].min(0);z=np.maximum(u[:,:3].max(0)-a,.01);p=np.round((u[:,:3]-a)/z*65535).astype('<u2');ua=np.floor(u[:,3:].min(0)*64)/64;uz=np.maximum(np.ceil(u[:,3:].max(0)*64)/64-ua,1/64);t=np.round((u[:,3:]-ua)/uz*65535).astype('<u2')
        i=i.ravel().astype('<u2' if len(u)<65536 else '<u4')
        g=gzip.compress(np.array([len(u),len(i)],'<u4').tobytes()+np.concatenate([a,z,ua,uz]).astype('<f4').tobytes()+p.T.tobytes()+t.T.tobytes()+i.tobytes(),9,mtime=0)
        bb=np.unique(b[F]);out.append((g,(B.getvalue(),HB.getvalue(),HI,hz),im.size,[ids[q] for q in bb if ids and q<len(ids)],lo.round(1).tolist(),hi.round(1).tolist(),float((abs(uv-.5)>.501).mean()),None if ids else V[F][n[ok][:,1]>.3*l[ok]][...,[0,2]].astype('f4'),ex))
    return k,fn,out
if __name__=='__main__':
    from multiprocessing import get_context
    J=[(k,l['f']) for k,L in P.man.items() if 'bldg_lod2' in k or 'brid_lod2' in k for l in L if P.near(np.array([[((l['r'][0]+l['r'][2])/2-P.LON0)*P.KX,-((l['r'][1]+l['r'][3])/2-P.LAT0)*P.KY]]),6000)[0]]
    from PIL import ImageDraw
    C=Image.new('I',(3600,4200),0);dc=ImageDraw.Draw(C)  # 番号のない台東区は、屋根の位置(1m格子)で対応づける
    I=[];M={};s=[0,0,0,0]
    with get_context('fork').Pool(4) as p:
        def order():  # 足した分の番号は最後にまとめる
            X=[]
            for k,fn,o in p.imap(tile,J,2):
                yield fn,[t for t in o if not t[8]];X.append((fn,[t for t in o if t[8]]))
            yield from X
        for fn,o in order():
            for g,w,sz,ids,lo,hi,ov,rf,_ in o:
                n=len(I)+1;open(f'{W}/p/{n}.gz','wb').write(g);open(f'{W}/p/{n}.webp','wb').write(w[0]);open(f'{W}/p/{n}_s.webp','wb').write(w[1])
                if w[2]:open(f'{W}/p/{n}_h.webp','wb').write(w[2])
                I.append([round((lo[0]+hi[0])/2),round((lo[2]+hi[2])/2),round(np.hypot(hi[0]-lo[0],hi[2]-lo[2])/2),round(sz[0]*sz[1]/1e6,2),round(lo[1]-N),round(hi[1]-N),w[3]])
                for q in ids:M[q]=n
                if rf is not None:
                    for t in rf:dc.polygon([(x+2100,z+4700) for x,z in t.tolist()],fill=n)
                M[fn]=n;s[0]+=len(g);s[1]+=len(w[0]);s[2]+=sz[0]*sz[1];s[3]=max(s[3],ov)
    np.save(O+'/photocover.npy',np.asarray(C).astype('<u2'))
    json.dump(I,open(W+'/p/index.json','w'),separators=(',',':'));json.dump(M,open(O+'/phototile.json','w'))
    print('タイル',len(I),'建物',len(M),'形MB',s[0]/1e6,'写真MB',s[1]/1e6,'MP',s[2]/1e6,'uvはみ出し',s[3])
    A=json.load(open(W+'/index.json'))
    for n,box,m in(('near',A['near'],1),('mid',A['mid'],1),('far',A['area'],4)):
        im=Image.open(f'{O}/{n}.jpg');e=meta[n];sx=im.width/(e[2]-e[0]);sz=im.height/(e[3]-e[1])
        for sf,mm in(('p',m),('ps',m*2)):
            z=(round((box[2]-box[0])/mm),round((box[3]-box[1])/mm));q=im.resize(z,Image.LANCZOS,box=[(box[0]-e[0])*sx,(box[1]-e[1])*sz,(box[2]-e[0])*sx,(box[3]-e[1])*sz]);f=f'{W}/{n}_{sf}.webp';q.save(f,quality=70,method=5);print(f,z,os.path.getsize(f)/1e6)
