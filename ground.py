# 写真モザイク・標高・水面マスク
import sys,json,glob,math,os
import numpy as np
from PIL import Image,ImageDraw
sys.path.insert(0,sys.argv[3]);D,O=sys.argv[1:3]
LON0,LAT0=139.7985,35.6880
a=6378137.0;f=1/298.257222101;e2=f*(2-f);s=math.sin(math.radians(LAT0));KX=math.radians(1)*a/math.sqrt(1-e2*s*s)*math.cos(math.radians(LAT0));KY=math.radians(1)*a*(1-e2)/(1-e2*s*s)**1.5
def ll(z,x,y):
    n=2**z;return x/n*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n))))
def loc(lo,la):return (lo-LON0)*KX,-(la-LAT0)*KY
def mos(l,z,e):
    fs={tuple(map(int,os.path.basename(q)[:-4].split('_'))):q for q in glob.glob(f'{D}/gsi/{l}/{z}/*.{e}')}
    X=[k[0] for k in fs];Y=[k[1] for k in fs];x0,x1,y0,y1=min(X),max(X)+1,min(Y),max(Y)+1
    im=Image.new('RGB',((x1-x0)*256,(y1-y0)*256),(128,0,0))
    for (x,y),q in fs.items():
      if open(q,'rb').read(4)[:2] in(b'\x89P',b'\xff\xd8'):im.paste(Image.open(q).convert('RGB'),((x-x0)*256,(y-y0)*256))
    A=loc(*ll(z,x0,y0));B=loc(*ll(z,x1,y1));print(l,z,im.size,A,B);return im,[*A,*B]
meta={}
n,meta['near']=mos('seamlessphoto',18,'jpg');n.save(O+'/near.jpg',quality=92)
md,meta['mid']=mos('seamlessphoto',17,'jpg');md.save(O+'/mid.jpg',quality=92)
w,meta['far']=mos('seamlessphoto',15,'jpg');w.save(O+'/far.jpg',quality=92)
d,meta['dem']=mos('dem5a_png',15,'png');d=np.asarray(d).astype(int);v=d[...,0]*65536+d[...,1]*256+d[...,2]
h=np.where(v<2**23,v,v-2**24)*.01;h[v==2**23]=np.nan
print('nan',np.isnan(h).mean(),np.nanpercentile(h,[0,5,50,95,100]))
idx={i['name']:i['n'] for i in json.load(open(O+'/index.json'))}
def bs(k):
    n=idx[k];b=np.memmap(f'{O}/{k}.bin',np.uint8);P=b[:12*n].view('f4').reshape(-1,3);H=b[16*n:28*n].view('f4').reshape(-1,3);return P[::3],H[::3]
X0,Z0,X1,Z1=meta['dem'];HH,WW=h.shape
P,H=bs('13107_bldg_lod2');u=((P[:,0]-X0)/(X1-X0)*WW).astype(int);q=((P[:,2]-Z0)/(Z1-Z0)*HH).astype(int)
df=H[:,0]-h[q,u];N=np.nanmedian(df);print('geoid N',N,np.nanpercentile(df,[5,25,75,95]))
meta['N']=float(N)
# water masks
for nm,ex,sz in(('near',meta['near'],(n.width//2,n.height//2)),('mid',meta['mid'],md.size),('far',meta['far'],(w.width,w.height))):
    m=Image.new('L',sz);dr=ImageDraw.Draw(m)
    for k in idx:
        if 'wtr' not in k:continue
        T=np.fromfile(f'{O}/{k}.bin','f4',idx[k]*3).reshape(-1,3,3)
        A=np.stack([(T[...,0]-ex[0])/(ex[2]-ex[0])*sz[0],(T[...,2]-ex[1])/(ex[3]-ex[1])*sz[1]],-1)
        ok=(A[...,0].max(1)>0)&(A[...,0].min(1)<sz[0])&(A[...,1].max(1)>0)&(A[...,1].min(1)<sz[1])
        for t in A[ok]:dr.polygon([tuple(p) for p in t],fill=255)
    m.save(f'{O}/water_{nm}.png')
    if nm=='far':wm=np.asarray(m.resize((WW,HH)))
h[(wm>127)]=np.minimum(np.nan_to_num(h[wm>127],nan=0),0);h=np.nan_to_num(h,nan=0.0)
h=np.clip(h,-3,40);h.astype('f4').tofile(O+'/dem.f32');meta['demsize']=[WW,HH];json.dump(meta,open(O+'/meta.json','w'));print(meta)
