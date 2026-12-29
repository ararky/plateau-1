# 駅とランドマークの一覧を作る: python3 -I places.py data docs/fly/d
# 駅: 国土数値情報 鉄道データ N02-24 の Station.geojson を data/station.geojson に置く
# ランドマーク: 名称・住所・緯度・経度・カテゴリと、ランクの表を data/landmarks.xlsx に置く
# 信号交差点: data/signals.xlsx
import sys,json,gzip,re,collections,math
import numpy as np,openpyxl
D,W=sys.argv[1:3];KX,KZ=90516.6,110956.6;WARD=('港区','千代田区','中央区','台東区','墨田区','江東区')
def xz(lo,la):return round((lo-139.7985)*KX),round(-(la-35.688)*KZ)
I=json.load(open(W+'/index.json'));A=I['area'];cen=[]   # 建物の位置（街のデータがある所だけ載せる）
for cx,cz,_ in I['chunks']:
    b=gzip.open(f'{W}/b_{cx}_{cz}.gz').read();n,v,t=np.frombuffer(b,'<u4',3);nv=np.frombuffer(b,'<u2',n,12);o=12+int(n)*2*5
    x=np.frombuffer(b,'<u2',v,o)/65535*2100-300+cx*1500;z=np.frombuffer(b,'<u2',v,o+int(v)*2)/65535*2100-300+cz*1500;i=np.r_[0,np.cumsum(nv.astype(int))[:-1]];cen.append(np.c_[x[i],z[i]])
cen=np.concatenate(cen);near=lambda x,z:int((np.hypot(*(cen-[x,z]).T)<200).sum())
inside=lambda x,z:A[0]+200<x<A[2]-200 and A[1]+200<z<A[3]-200
OP={'東日本旅客鉄道':'JR','東海旅客鉄道':'JR','東京地下鉄':'東京メトロ','東京都':'都営','東武鉄道':'東武','京成電鉄':'京成','首都圏新都市鉄道':'つくばエクスプレス','東京臨海高速鉄道':'りんかい線','東京モノレール':'モノレール','京浜急行電鉄':'京急'}
G=collections.defaultdict(list)
for f in json.load(open(D+'/station.geojson',encoding='utf-8'))['features']:
    p=f['properties'];c=np.array(f['geometry']['coordinates'])[:,:2];x,z=xz(*c.mean(0))
    if inside(x,z):G[p['N02_005']].append((x,z,p['N02_003'],OP.get(p['N02_004'],p['N02_004']),p.get('N02_005g')))
ST=[];drop=[]
for n,L in G.items():
    C=[]  # 同じ名前でも離れていれば別の駅
    for s in L:
        for c in C:
            if any(s[4]==t[4] or math.hypot(s[0]-t[0],s[1]-t[1])<400 for t in c):c.append(s);break
        else:C.append([s])
    for c in C:
        x,z=(round(float(np.mean([s[i] for s in c]))) for i in(0,1));o=sorted({s[3] for s in c},key=lambda k:['JR','東京メトロ','都営'].index(k) if k in('JR','東京メトロ','都営') else 9);k=near(x,z)
        nm=n+'駅'+(f'（{o[0]}）' if len(C)>1 and c is not max(C,key=len) else '')
        (ST if k>=1 else drop).append([nm,'・'.join(o),x,z,len({(s[2],s[3]) for s in c}),k])
B=openpyxl.load_workbook(D+'/landmarks.xlsx',read_only=True);rk={r[0]:r[1] for r in B['ランクと座標の根拠'].iter_rows(min_row=2,values_only=True)}
CAT={'神社':'寺社','寺院':'寺社','教会・モスク':'寺社','公園・庭園':'公園・水辺','橋・水辺':'公園・水辺','美術館':'美術館・博物館','博物館・記念館':'美術館・博物館','動物園・水族館':'美術館・博物館','商業施設・百貨店':'店・市場','市場・商店街・横丁':'店・市場','スタジアム・アリーナ':'劇場・競技場','劇場・ホール':'劇場・競技場','テーマパーク・娯楽':'劇場・競技場','展示場・会議場':'劇場・競技場'}
NO={'東京タワー','国会議事堂','江戸城天守台','TOYOTA ARENA TOKYO'}   # 建物の形がPLATEAUのデータに入っていない
GR={'皇居','皇居東御苑'}
LM=[];ld=[]
for n,ad,la,lo,c in B['ランドマーク300'].iter_rows(min_row=2,values_only=True):
    w=re.search(r'東京都(.+?区)',ad)[1]
    if w not in WARD or n in NO:continue
    x,z=xz(lo,la);k=near(x,z)
    if c=='駅・交通' and n.endswith('駅'):continue   # 駅は上の一覧にある
    (LM if inside(x,z) else ld).append([n,w,x,z,{'SS':3,'S':2,'A':1}[rk[n]],'公園・水辺' if n in GR else CAT.get(c,'建物'),k])
SG=[];sd=[]   # 信号交差点（交差点名・所在地・緯度・経度・区市町・ランク）
for n,ad,la,lo,w,k,_ in list(openpyxl.load_workbook(D+'/signals.xlsx',read_only=True).worksheets[0].iter_rows(min_row=2,values_only=True)):
    if w not in WARD:continue
    x,z=xz(lo,la);(SG if inside(x,z) and near(x,z)>=1 else sd).append([n,w,x,z,{'SS':3,'S':2,'A':1}[k]])
# バス停: 国土数値情報 P11-22（東京都）の P11-22_13.xml を data/bus.xml に置く。上りと下り、会社ちがいは、同じ名前で近ければ1つにまとめる
import xml.etree.ElementTree as ET,unicodedata
Q=lambda e:e.tag.split('}')[1];R=ET.parse(D+'/bus.xml').getroot();pt={}
for e in R:
    if Q(e)=='Point':pt['#'+next(v for k,v in e.attrib.items() if k.endswith('id'))]=[float(v) for v in e[0].text.split()]
HO={'東京都':'都営バス','京成バス':'京成バス','東武バスセントラル':'東武バス','京浜急行バス':'京急バス','日立自動車交通':'日立自動車','株式会社フジエクスプレス':'フジエクスプレス'}
BG=collections.defaultdict(list);raw=0
for e in R:
    if Q(e)!='BusStop':continue
    v={Q(c):c for c in e};la,lo=pt[next(iter(v['loc'].attrib.values()))];x,z=xz(lo,la)
    if not inside(x,z) or '東京空港交通' in (v['boc'].text or ''):continue   # 空港リムジンの乗り場は除く
    n=re.sub(r'\s+','',unicodedata.normalize('NFKC',v['bsn'].text or ''));n=re.sub(r'\((上り|下り|[A-Z]|\d+番?(のりば)?)\)$','',n)
    if n:raw+=1;BG[n].append((x,z,HO.get(v['boc'].text,v['boc'].text).replace('（株）','').replace('株式会社',''),len([c for c in e if Q(c)=='bri'])))
BS=[]
for n,L in BG.items():
    C=[]
    for q in L:
        hit=[c for c in C if any(math.hypot(q[0]-t[0],q[1]-t[1])<300 for t in c)]
        for c in hit:C.remove(c)
        C.append(sum(hit,[])+[q])
    for c in C:
        x,z=(round(float(np.mean([q[i] for q in c]))) for i in(0,1))
        if near(x,z)<1:continue
        o=collections.Counter(q[2] for q in c).most_common();nm=re.sub(r'(駅)?(前)?$','',n)
        dup=any(math.hypot(x-t[0],z-t[1])<260 and nm==re.sub(r'駅.*$','',t[2]) for t in [(s[2],s[3],s[0]) for s in ST]+[(s[2],s[3],s[0]) for s in SG])
        BS.append([n,'・'.join(k for k,_ in o[:2])+('ほか' if len(o)>2 else ''),x,z,0 if dup else 1+(sum(q[3] for q in c)>4)])
ST.sort(key=lambda s:-s[4]);LM.sort(key=lambda s:-s[4])
json.dump(dict(st=[s[:5] for s in ST],lm=[s[:6] for s in LM],sg=SG,bs=BS),open(W+'/places.json','w'),ensure_ascii=False,separators=(',',':'))
print('駅',len(ST),[(s[0],s[1]) for s in ST[:12]]);print('街のデータがなく外した駅',[(s[0],s[5]) for s in drop]);print('ランドマーク',len(LM),collections.Counter(s[5] for s in LM),'外',ld,'建物が少ない',[(s[0],s[6]) for s in LM if s[6]<8])
print('交差点',len(SG),'外',len(sd),[(a[0],b[0]) for i,a in enumerate(SG) for b in SG[:i] if abs(a[2]-b[2])+abs(a[3]-b[3])<25],[n for n,c in collections.Counter((s[0],s[1]) for s in SG).items() if c>1])
print('バス停',raw,'→',len(BS),'駅や交差点と同名で近く、看板を出さない',sum(b[4]==0 for b in BS),collections.Counter(b[1] for b in BS).most_common(25))
