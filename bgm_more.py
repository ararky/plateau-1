# 飛ぶページの選べるBGM: ぶらり（歌）、川風（アンビエント）、夕暮れ（ピアノ）、夜ふけ（ジャズ）。「いつもの」は bgm.py
# 48秒の輪にする（余韻は頭へ回り込ませるので、つなぎ目がない）。できるファイルは 3秒の前置き + 48秒 + 1秒。3〜51秒をくり返す
# 使い方: python3 bgm_more.py 出力先 [曲名…]   歌だけ pip install pyopenjtalk-plus pyworld-prebuilt が要る
# 歌声: HTS Voice "Mei"（MMDAgent Project Team、名古屋工業大学、CC BY 3.0）を加工
import numpy as np, wave, sys, os
SR=44100;B=.75;N=SR*48;out=sys.argv[1] if len(sys.argv)>1 else '.'
f=lambda m:440*2**((m-69)/12)
class Mix:
    def __init__(s,seed):s.t={};s.rg=np.random.default_rng(seed)
    def add(s,k,beat,x,pan=0,g=1,hum=.007):
        a=s.t.setdefault(k,np.zeros((N,2)));i=int(round((beat*B+s.rg.normal(0,hum))*SR));ix=(i+np.arange(len(x)))%N
        a[ix,0]+=x*g*np.cos((pan+1)*np.pi/4);a[ix,1]+=x*g*np.sin((pan+1)*np.pi/4)
def T(d):return np.arange(int(d*SR))/SR
def env(t,d,a,r):return np.minimum(1,t/a)*np.clip((d-t)/r,0,1)
def guitar(rg,m,d,br=.35):      # 指で弾くナイロン弦（Karplus-Strong）
    n=int(d*SR);w=SR/f(m);P=int(w-.5);fr=w-.5-P;b=rg.uniform(-1,1,P)
    for _ in range(5):b=br*b+(1-br)*np.roll(b,1)
    b-=b.mean();b/=np.abs(b).max();o=np.zeros(n+P+2);o[:P]=b
    for s in range(P,n,P-1):
        e=min(s+P-1,n);i=np.arange(s,e)-P;z=lambda j:np.where(j>=0,o[np.maximum(j,0)],0);o[s:e]=.9975*((1-fr)*.5*(z(i)+z(i-1))+fr*.5*(z(i-1)+z(i-2)))
    t=T(d)[:n];return o[:len(t)]*np.exp(-t*1.5)*np.clip((d-t)/.06,0,1)
def ep(m,d):
    t=T(d+.5);w=2*np.pi*f(m);return np.sin(w*t+.9*np.exp(-t*3)*np.sin(w*t)+.16*np.exp(-t*14)*np.sin(w*7*t))*np.exp(-t*.8)*env(t,d+.5,.01,.45)*(1+.16*np.sin(2*np.pi*4*t))
def bass(m,d):
    t=T(d);w=2*np.pi*f(m);return (np.sin(w*t)+.3*np.sin(2*w*t)*np.exp(-t*5)+.08*np.sin(3*w*t)*np.exp(-t*9))*np.exp(-t*1.0)*env(t,d,.012,.08)
def flute(rg,m,d,m0=None):
    t=T(d+.14);gl=m+((m0 or m)-m)*np.exp(-t/.025);vib=.13*np.clip((t-.25)/.4,0,1)*np.sin(2*np.pi*4.8*t);ph=2*np.pi*np.cumsum(f(gl+vib))/SR
    br=np.convolve(rg.normal(0,1,len(t)),np.ones(7)/7,'same')*.05;return (np.sin(ph)+.22*np.sin(2*ph)+.07*np.sin(3*ph)+br)*env(t,d+.14,.07,.14)*(.86+.14*np.exp(-t*2))
def vibes(m,d):
    t=T(d+1.6);w=2*np.pi*f(m);return (np.sin(w*t)+.22*np.sin(4*w*t)*np.exp(-t*7)+.05*np.sin(10*w*t)*np.exp(-t*25))*np.exp(-t*1.3)*env(t,d+1.6,.004,.5)*(1+.22*np.sin(2*np.pi*3.4*t))
def box(m,d=2.4):
    t=T(d);w=2*np.pi*f(m);return (np.sin(w*t)+.30*np.sin(2*w*t)*np.exp(-t*4)+.10*np.sin(5.4*w*t)*np.exp(-t*16))*np.exp(-t*2.0)*env(t,d,.003,.4)
def kal(m,d=1.6):
    t=T(d);w=2*np.pi*f(m);return (np.sin(w*t)+.12*np.sin(3*w*t)*np.exp(-t*12))*np.exp(-t*2.8)*env(t,d,.005,.3)
def noise(rg,d,k,soft=1):
    n=int(d*SR);x=np.diff(rg.normal(0,1,n),prepend=0);x=np.convolve(x,np.hanning(soft+2)[1:-1],'same') if soft>1 else x;t=np.arange(n)/SR;return x*np.exp(-t*k)*np.minimum(1,t/.004)
def kick(d=.3):
    t=T(d);return np.tanh(1.4*np.sin(2*np.pi*(48*t+3.6*(1-np.exp(-t*32))))*np.exp(-t*10))
def rim():
    t=T(.07);return (np.sin(2*np.pi*1720*t)+.5*np.sin(2*np.pi*930*t))*np.exp(-t*85)
def snare(rg):
    t=T(.24);return .5*np.sin(2*np.pi*(180*t+(1-np.exp(-t*40))))*np.exp(-t*20)+.33*noise(rg,.24,19,5)[:len(t)]
def filt(x,lo=None,hi=None):     # 輪のまま周波数でけずる
    F=np.fft.rfft(x,axis=0);q=np.fft.rfftfreq(N,1/SR);g=np.ones_like(q)
    if lo:g/=np.sqrt(1+(q/lo)**4)
    if hi:g*=(q/hi)**2/np.sqrt(1+(q/hi)**4)
    return np.fft.irfft(F*g[:,None],N,axis=0)
def room(x,sec,wet,seed=3):
    rg=np.random.default_rng(seed);n=int(sec*2*SR);ir=np.zeros((N,2));ir[:n]=rg.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*6.9/sec)[:,None];ir[:int(.012*SR)]=0;ir=filt(ir,3800,220);ir/=np.sqrt((ir**2).sum(0))
    return x+wet*np.fft.irfft(np.fft.rfft(x,axis=0)*np.fft.rfft(ir,axis=0),N,axis=0)
def save(name,x,db):
    x=filt(x,hi=32);x*=10**(db/20)/np.sqrt((x**2).mean());x=np.tanh(x*1.05)/1.05
    y=np.concatenate([x[-3*SR:],x,x[:SR]]);w=wave.open(os.path.join(out,name+'.wav'),'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close()
    print(name,'実効',round(20*np.log10(np.sqrt((x**2).mean())),1),'最大',round(np.abs(x).max(),2),'つなぎ目の段差',round(float(np.abs(x[0]-x[-1]).max()),4),'ふだんの段差',round(float(np.percentile(np.abs(np.diff(x,axis=0)),99)),4))
def upright(rg,m,d):              # ウッドベース。小さいスピーカーでも聞こえるよう、倍音をはっきり出す
    t=T(d);w=2*np.pi*f(m);x=sum(a*np.sin(k*w*t*(1+.00012*k*k)+k)*np.exp(-t*(1.1+.75*k)) for k,a in((1,1),(2,.75),(3,.5),(4,.33),(5,.2),(6,.12),(8,.06)))
    c=noise(rg,.03,130,5);x[:len(c)]+=.35*c;return np.tanh(x*.8)*env(t,d,.004,.07)
def piano(rg,m,d,v=.7):           # 鍵盤が離れるまでd秒。弦の硬さで倍音が少し上ずる
    L=d+.45;t=T(L);f0=f(m);x=np.zeros(len(t));iB=.00022*2**((m-60)/14)
    for k in range(1,15):
        q=k*f0*np.sqrt(1+iB*k*k)
        if q>9000:break
        a=np.exp(-(k-1)*(.62-.22*v+max(m-60,0)*.012))*(1 if k%7 else .3);dc=(.55+.05*k*k**.5)*2**((m-60)/20)
        for dt in(-.35,.4):x+=.5*a*np.sin(2*np.pi*q*2**(dt/1200)*t+k)*(.7*np.exp(-t*dc*1.9)+.3*np.exp(-t*dc*.45))
    h=noise(rg,.05,85,9);x[:len(h)]+=.05*v*h;return x*np.minimum(1,t/.0035)*np.clip((L-t)/.45,0,1)**1.5
def ride(rg,d=.7,g=1):
    t=T(d);x=sum(np.sin(2*np.pi*q*t+q) for q in(3170,4230,5410,6630,7850))*.05*np.exp(-t*6)+.2*noise(rg,d,9)[:len(t)];return x*g*np.minimum(1,t/.002)
def bend(m0,m1,d):return m0+(m1-m0)*np.clip(T(d)/.09,0,1)

def kawakaze():                   # 川べりの気配。水、風、遠い街のうなり。その上に、ごく小さい純音と、正確にならぶ短い信号
    x=Mix(41);rg=x.rg;q=np.arange(N)/N*2*np.pi;t=np.arange(N)/SR
    def bed(lo,hi,seed):
        r=np.random.default_rng(seed);F=np.fft.rfft(r.normal(0,1,(N,2)),axis=0);fq=np.fft.rfftfreq(N,1/SR);g=(fq/hi)**2/(1+(fq/hi)**4)**.5/np.sqrt(1+(fq/lo)**4)/np.sqrt(np.maximum(fq,20)/300);y=np.fft.irfft(F*g[:,None],N,axis=0);return y/np.sqrt((y**2).mean())
    x.t['wind']=bed(420,90,1)*(.6+.25*np.sin(2*q+1)+.15*np.sin(5*q))[:,None]*.024
    x.t['water']=bed(1500,350,2)*(.6+.25*np.sin(3*q)+.15*np.sin(7*q+2))[:,None]*.012
    for i in rg.uniform(0,64,70):  # 水の粒
        d=rg.uniform(.03,.09);a=T(d);p=rg.uniform(380,900);x.add('drop',i,np.sin(2*np.pi*(p*a+p*rg.uniform(.6,1.6)*a*a/d/2))*np.sin(np.pi*a/d)**2,rg.uniform(-.9,.9),rg.uniform(.010,.034))
    hz=lambda v:round(v*48)/48     # 48秒でちょうど一周する高さにして、つなぎ目をなくす
    for v,g,sd,k,p in((55,.050,0,1,0),(110,.020,.0625,2,1),(220,.020,-.0834,3,2),(330,.011,.125,2,4)):
        e=(.55+.45*np.sin(k*q+p));x.t['sine%d'%v]=np.stack([np.sin(2*np.pi*hz(v)*t),np.sin(2*np.pi*hz(v+sd)*t)],1)*e[:,None]*g
    # 信号: 16分の格子にのる1〜4ミリ秒の点。鳴る区間と、何もない区間がある
    def tick(p,n):a=np.arange(int(n*SR))/SR;return np.sin(2*np.pi*p*a)*np.hanning(len(a))
    pat={0:'x.......x.......x...x...x.......',2:'x...x...x...x...x...x.x.x...x...',4:'x.......x.......x.......x.xxx...',5:'x...............x...............',7:'x..x..x..x..x..x..x..x..x..x..x.'}
    for b,pp in pat.items():
        for k,c in enumerate(pp):
            if c=='x':x.add('tick',b*8+k*.25,tick(1000 if k%8 else 2000,.0035),-.7 if k%2 else .7*(1 if k%16<8 else -1),.13,0)
    for b,p in((12,660),(29,440),(46,660),(58,440)):a=T(.75*2);x.add('tone',b,np.sin(2*np.pi*p*a)*env(a,1.5,.02,.02),0,.017,0)
    s=x.t;return filt(s['wind']+s['water'],2600)+room(s['drop'],1.8,.5)+sum(v for k,v in s.items() if k.startswith('sine'))+s['tick']+s['tone']

def yofuke():                     # 160のスイング。ピアノトリオ、AABAの32小節=48秒
    x=Mix(53);rg=x.rg;u=.5;sg=lambda b:b+.13 if abs(b%1-.5)<1e-6 else b   # 1拍=.375秒。裏拍は後ろへ
    C={'Cm':([58,62,63,67],36,[0,3,7,10]),'Ab7':([60,63,66,70],44,[0,4,7,10]),'G7':([59,63,65,68],43,[0,4,7,10]),'F7':([57,62,63,67],41,[0,4,7,10]),'Dh':([60,62,65,68],38,[0,3,6,10]),'C6':([57,62,63,67],36,[0,3,7,9]),'Fm':([56,60,63,67],41,[0,3,7,10]),'Bb7':([56,60,62,67],46,[0,4,7,10]),'Eb':([55,58,62,65],39,[0,4,7,11])}
    A='Cm Cm Ab7 G7 Cm F7 Dh/G7 C6'.split();Bs='Fm Bb7 Eb Eb Dh G7 Ab7 G7'.split();seq=[c.split('/') for c in A+A+Bs+A];assert len(seq)==32
    at=lambda b:(lambda c:c[-1] if b%4>=2 else c[0])(seq[int(b//4)%32])
    # ベース: 1拍目は根音、4拍目は次の根音へ半音で寄る
    W=[];
    for b in range(128):
        c=at(b);r=C[c][1];iv=C[c][2];new=b%4==0 or at(b)!=at(b-1);nr=C[at(b+1)][1];nx=(b+1)%4==0 or at(b+1)!=c
        near=lambda p,pc:min((m for m in range(33,54) if m%12==pc%12),key=lambda m:(abs(m-p),m))
        if new:m=near(W[-1] if W else r,r)
        elif nx:n=near(W[-1],nr);m=n+(1 if W[-1]>=n else -1);m=m if m!=W[-1] else n+(2 if W[-1]>n else -2)
        else:
            o=[m for m in range(33,54) if (m-r)%12 in iv and m!=W[-1] and abs(m-W[-1])<=5];up=W[-1]<43 if b%4==1 else W[-1]<=W[-2]+1;o2=[m for m in o if (m>W[-1])==up] or o;m=o2[int(rg.integers(len(o2)))]
        W.append(m)
    for b,m in enumerate(W):
        x.add('ba',b*u,upright(rg,m,.40),0,.50*(1.05 if b%2 else 1),.004)
        if b%8==5 or b%16==11:x.add('ba',sg(b+.5)*u,upright(rg,m,.13),0,.22,.004)
    # ドラム: ライドのチーン・チッキ、2拍4拍の足のハイハット、ときどきスネアの合いの手
    for b in range(128):
        x.add('dr',b*u,ride(rg,.8),.35,.17 if b%2 else .14,.003)
        if b%2:x.add('dr',sg(b+.5)*u,ride(rg,.5),.35,.10,.003);x.add('dr',b*u,noise(rg,.045,75,3),-.25,.13,.003)
        x.add('dr',b*u,kick(.18),0,.055,.003)
        if rg.random()<.20:x.add('dr',sg(b+.5)*u,snare(rg),.05,.055+.04*rg.random(),.004)
        if b%32 in(29,30,31):
            for h in((0,.5) if b%2 else (.5,)):x.add('dr',sg(b+h)*u,snare(rg),.05,.13,.004)
        if b%32==0:x.add('dr',b*u,ride(rg,2.2),-.3,.20,0)
    head=[(.5,.5,67),(1,.5,72),(1.5,1,75),(2.5,.5,74),(3,.5,72),(3.5,1,70),(4.5,.5,67),(5,.5,70),(5.5,1.4,72),(8,.5,75),(8.5,.5,72),(9,.5,68),(9.5,.5,72),(10,.5,78),(10.5,1,75),(11.5,.5,73),(12,.5,74),(12.5,.5,71),(13,.5,67),(13.5,.5,68),(14,.5,71),(14.5,1.2,65),
        (16.5,.5,67),(17,.5,72),(17.5,1,75),(18.5,.5,74),(19,.5,72),(19.5,1.3,79),(21,.5,77),(21.5,.5,74),(22,.5,72),(22.5,.5,69),(23,.5,75),(23.5,.5,74),(24,.5,72),(24.5,.5,68),(25,.5,65),(25.5,.5,62),(26,.5,71),(26.5,.5,74),(27,.5,68),(27.5,.5,65),(28,.5,63),(28.5,1.6,67)]
    solo=[(0,.5,72),(.5,.5,74),(1,.5,75),(1.5,.5,79),(2,.5,82),(2.5,.5,79),(3,.5,78),(3.5,.5,77),(4,.5,75),(4.5,.5,72),(5,.5,74),(5.5,.5,70),(6,1,67),(8.5,.5,68),(9,.5,72),(9.5,.5,75),(10,.5,78),(10.5,.5,80),(11,.5,78),(11.5,.5,76),(12,.5,77),(12.5,.5,74),(13,.5,71),(13.5,.5,68),(14,.5,67),(14.5,.5,65),(15,1,62),
        (17,.33,63),(17.33,.33,67),(17.67,.33,70),(18,1,74),(19,.5,72),(19.5,.5,70),(20,.5,69),(20.5,.5,72),(21,.5,75),(21.5,.5,79),(22,.5,77),(22.5,.5,74),(23,.5,73),(23.5,.5,72),(24,.5,74),(24.5,.5,77),(25,.5,80),(25.5,.5,77),(26,.5,79),(26.5,.5,77),(27,.5,74),(27.5,.5,71),(28,1.5,72),(30.5,.5,67),(31,.5,69),(31.5,.5,70)]
    brg=[(0,1.5,79),(1.5,.5,77),(2,.5,75),(2.5,1.4,72),(4,.5,74),(4.5,.5,72),(5,.5,70),(5.5,.5,68),(6,1.5,67),(7.5,.5,65),(8,.5,67),(8.5,.5,70),(9,.5,74),(9.5,1.5,77),(13,.5,75),(13.5,.5,74),(14,.5,70),(14.5,1,67),(16,1.5,77),(17.5,.5,75),(18,.5,74),(18.5,1.3,68),(20,.5,71),(20.5,.5,74),(21,.5,77),(21.5,.5,80),(22,1.5,79),(24,.5,78),(24.5,.5,77),(25,.5,75),(25.5,.5,72),(26,.5,68),(26.5,1,70),(28,.5,71),(28.5,.5,68),(29,.5,67),(29.5,.5,65),(30,1.6,62)]
    M=[(b+o,d,m) for o,L in((0,head),(32,solo),(64,brg),(96,head)) for b,d,m in L]
    for b,d,m in M:
        off=abs(b%1-.5)<1e-6;x.add('me',sg(b)*u,piano(rg,m,max(d*.375*(.9 if d>=1 else .8),.12),.78 if off else .62),.12,.25 if off else .21,.005)
        if (b<32 or b>=96) and d>=1:x.add('me',sg(b)*u,piano(rg,m-12,d*.33,.5),.05,.10,.005)
    # 左手の和音: 毎小節リズムを変え、次の和音を先取りすることもある
    for i in range(32):
        for b,d in(((0,.5),(1.5,.3)),((1.5,.3),(3.5,.45)),((.5,.25),(2.5,.6)),((1,.3),(3.5,.5)))[int(rg.integers(4))]:
            v=C[at((i*4+b+(.6 if b==3.5 else 0))%128)][0]
            for k,m in enumerate(v):x.add('pi',sg(i*4+b)*u+k*.003,piano(rg,m,d,.5),-.25,.085,.004)
    s=x.t;return room(s['me']+s['pi'],.9,.16)+room(s['ba'],.5,.05)+filt(s['dr'],8500)*2.9

def yugure():                     # ピアノだけ。明るい長調で、西日の中を歩くくらいの気分
    x=Mix(67);rg=x.rg;C=[(38,50,57,62,66),(43,50,55,62,66),(38,50,57,62,66),(45,52,57,61,64),(43,50,59,62,66),(42,50,57,62,66),(40,52,55,59,64),(45,52,57,61,67),(38,50,57,62,66),(43,50,55,62,66),(42,50,57,62,66),(47,54,57,62,66),(43,50,55,59,62),(45,52,57,61,64),(38,50,57,62,66),(38,50,55,59,62)]
    M=[(0,0,1,69),(0,1,1,74),(0,2,1.5,78),(0,3.5,.5,76),(1,0,2,74),(1,2,1,71),(1,3,1,74),(2,0,1,76),(2,1,.5,78),(2,1.5,1.5,81),(2,3,1,78),(3,0,3,76),(4,0,1,79),(4,1,1,78),(4,2,1.5,74),(4,3.5,.5,71),(5,0,1,74),(5,1,1,78),(5,2,2,81),(6,0,1.5,79),(6,1.5,.5,78),(6,2,1,76),(6,3,1,74),(7,0,2.5,76),(7,3,.5,73),(7,3.5,.5,76),
       (8,0,1,78),(8,1,1,81),(8,2,1.5,86),(8,3.5,.5,85),(9,0,2,83),(9,2,1,79),(9,3,1,83),(10,0,1.5,81),(10,1.5,.5,78),(10,2,2,74),(11,0,1,76),(11,1,1,78),(11,2,2,81),(12,0,1.5,79),(12,1.5,.5,78),(12,2,1,76),(12,3,1,74),(13,0,1.5,76),(13,1.5,.5,78),(13,2,2,73),(14,0,3.2,74),(15,2,1,66),(15,3,1,67)]
    for i,v in enumerate(C):
        for q,k in enumerate((0,1,2,3,4,3,2,3)):x.add('p',i*4+q*.5,piano(rg,v[k],(4-q*.5)*B if k==0 else 1.2*B,.42),-.25+.1*k,(.19 if q==0 else .105),.008)
    for b,q,d,m in M:
        x.add('p',b*4+q,piano(rg,m,d*B+.1,.70),.15,.26,.008)
        if d>=1.5 and b>=8:x.add('p',b*4+q,piano(rg,m-(4 if (m-4)%12 in(1,2,4,6,7,9,11) else 3),d*B,.45),.05,.10,.008)
    return filt(room(x.t['p'],1.7,.20),9500)

# ---- 歌。1行まるごと読ませた合成音声を、WORLDで譜面の長さと高さに合わせて伸び縮みさせる
# 1音ずつ作ってつなぐと、何を言っているか分からなくなる（音声認識で2割）。行ごとなら聞き取れる
def sing(lines,beat):             # lines: (読ませる文, [(拍, 長さ, 音)…])  音の数＝かなの拍の数
    import re,pyopenjtalk,pyworld as pw
    from pyopenjtalk.htsengine import HTSEngine
    SV=48000;P=5.;nf=int(48/.005);hts=HTSEngine(pyopenjtalk.DEFAULT_HTS_VOICE if isinstance(pyopenjtalk.DEFAULT_HTS_VOICE,bytes) else str(pyopenjtalk.DEFAULT_HTS_VOICE).encode());out=np.zeros(48*SV+SV)
    for text,nt in lines:
        lab=[re.sub(r'^[^/]*?(?=@|/)',lambda m:re.sub(r'(?<=[\^\-+=])[AIUEO](?=[\-+=]|$)',lambda v:v[0].lower(),m[0]),l) for l in pyopenjtalk.extract_fullcontext(text)]   # 声にならない「す」「ひ」も、歌では声にする
        ph=[re.search(r'-(.+?)\+',l)[1] for l in lab];hts.set_speed(1.);cum=[0]+[len(hts.synthesize(lab[:k])) for k in range(1,len(lab)+1)]   # 頭からk個だけ読ませた長さの差＝各音の長さ
        y=np.asarray(hts.synthesize(lab),float)/32768;q=lambda v:int(round(v/SV/.005));mo=[];c=None
        for k,p in enumerate(ph):
            if p in('sil','pau'):c=None;continue
            if p in('a','i','u','e','o','N'):mo.append((q(cum[k]) if c is None else c,q(cum[k]),q(cum[k+1])));c=None
            elif c is None:c=q(cum[k])
        assert len(mo)==len(nt),(text,len(mo),len(nt),ph)
        f0,t=pw.harvest(y,SV,f0_floor=100,f0_ceil=500,frame_period=P);lsp=np.log(pw.cheaptrick(y,f0,t,SV));ap=pw.d4c(y,f0,t,SV);ix=[];pit=[];voi=[];amp=[];base=int(nt[0][0]*beat/.005)-60;pm=None
        for n,((b,d,m),(c0,v0,v1)) in enumerate(zip(nt,mo)):
            on=int(round(b*beat/.005))-base;cl=v0-c0;nx=nt[n+1] if n+1<len(nt) else None;tie=nx and abs(nx[0]-b-d)<.3
            while len(ix)<on-cl:ix.append(c0);pit.append(m);voi.append(0);amp.append(0.)          # 休み
            st=len(ix);cut=max(st-(on-cl),0)
            for k in range(c0+min(cut,cl),v0):ix.append(k);pit.append(pm if pm else m-1.);voi.append(-1);amp.append(1.)
            end=on+int(round(d*beat/.005))-(min(mo[n+1][1]-mo[n+1][0],20) if tie else 0)
            if tie:end=int(round(nx[0]*beat/.005))-base-min(mo[n+1][1]-mo[n+1][0],22)
            L=max(end-len(ix),6);V=v1-v0;e=int(V*.35);z=np.arange(L)
            src=np.interp(z,[0,e,L-e,L],[v0,v0+e,v1-e,v1]) if L>V and 2*e<L else v0+z*V/L
            g=np.ones(L)
            if not tie:r=min(18,L//2);g[-r:]=np.linspace(1,0,r)
            tt=z*.005;vib=.20*np.clip((tt-.35)/.25,0,1)*np.sin(2*np.pi*5.5*tt)*(d*beat>.6);fr=pm if pm else m-1.
            ix+=list(np.clip(src,v0,v1-1));pit+=list(m+(fr-m)*np.exp(-tt/.02)+vib);voi+=[1]*L;amp+=list(g);pm=m if tie else None
        ix=np.array(ix);a=np.minimum(ix.astype(int),len(f0)-2);w=(ix-a)[:,None];SP=np.exp((1-w)*lsp[a]+w*lsp[a+1]);AP=((1-w)*ap[a]+w*ap[a+1]);voi=np.array(voi);v=(voi==1)|((voi==-1)&(f0[a]>0));AP=np.where((voi==1)[:,None],np.minimum(AP,.35+.6*np.linspace(0,1,AP.shape[1])**.7),AP)
        z=pw.synthesize(np.where(v,f(np.array(pit)),0.),SP.copy(order='C'),AP.clip(1e-6,1).copy(order='C'),SV,P);g=np.convolve(np.repeat(np.array(amp),240),np.ones(480)/480,'same')[:len(z)];z=z[:len(g)]*g
        o=base*240;z/=np.sqrt((z[np.abs(z)>np.abs(z).max()*.05]**2).mean());out[o:o+len(z)]+=z[:len(out)-o]
    # 音ごとの大きさをそろえる
    lv=np.sqrt(np.convolve(out**2,np.hanning(9600)/4800,'same'));out*=np.where(lv>.02,(.8/np.maximum(lv,.02))**.5,1)
    out=out[:48*SV];k=np.fft.rfft(out);return np.fft.irfft(k[:N//2+1]*(N/len(out)),N)   # 48kHz→44.1kHz
def soft(x,db=-6,q=3300,w=.75):   # 耳に刺さる3kHzまわりをへこませる
    F=np.fft.rfft(x,axis=0);k=np.fft.rfftfreq(N,1/SR);return np.fft.irfft(F*(10**(db/20*np.exp(-(np.log2(np.maximum(k,1)/q)/w)**2)))[:,None],N,axis=0)
def burari():                        # 160で跳ねる32小節。あわてない鳥の歌
    x=Mix(71);rg=x.rg;u=.5;K=0;KV=-12    # 1拍=.375秒。歌は、話し声と同じ低めの高さ
    C={'G':([59,62,67],43),'D':([57,62,66],38),'Em':([59,64,67],40),'Bm':([59,62,66],47),'C':([60,64,67],36),'Am':([60,64,69],45)}
    V='G D Em Bm C G Am D'.split();H='C D Bm Em C D G G'.split();seq='G C D G'.split()+V+V+H+'C D Em D'.split();assert len(seq)==32
    va=[(0,1,71),(1,.5,71),(1.5,.5,71),(2,1,74),(3,1,71),(4,1,69),(5,2,69),(8,1,67),(9,1,67),(10,1,69),(11,1,71),(12,3,66)]
    v2=[(0,1,67),(1,.5,67),(1.5,.5,67),(2,1,72),(3,1,71),(4,1,71),(5,2,71),(8,1,69),(9,1,69),(10,1,71),(11,1,72),(12,3,69)]
    ch=[(0,1,67),(1,1,72),(2,1.8,76),(4,1,74),(5,1,74),(6,1,74),(7,1,69),(8,1,71),(9,1,71),(10,1,71),(11,1,74),(12,1,76),(13,2,71),
        (16,1,67),(17,1,72),(18,1.8,76),(20,1,78),(21,1,76),(22,1,74),(23,1,69),(24,1,71),(25,1,71),(26,1,69),(27,1,71),(28,1,74),(29,2,67)]
    nt=[(t,[(bar*4+b,d*(.94 if d>=1.8 else 1),m+KV) for b,d,m in mel]) for bar,mel,t in((4,va,'きょうはどこまでいこうかな'),(8,v2,'かわのにおいがするほうへ'),(12,va,'しんごうまちのひとのうえ'),(16,v2,'すいとひとりでとおりこす'),(20,ch[:13],'ぶらりぶらりんぶらりんどり'),(20,ch[13:],'いそぐりゆうがみつからない'))]
    y=sing(nt,.375);y/=np.sqrt((y[np.abs(y)>1e-4]**2).mean());vo=np.stack([y,y],1)*.15;x.t['vo']=soft(filt(vo,5500,110))
    for i,c in enumerate(seq):
        v,r=C[c];t=i*4;ho=20<=i<28;br=i in(11,19)
        for b in(.5,1.5,2.5,3.5):
            for m in v:x.add('gt',(t+b)*u,guitar(rg,m+K,.22,.5),-.35,.20)
        for b,m in((0,r),(2,r+7 if r<43 else r-5))+(((3,r),(3.5,r)) if ho else ()):x.add('ba',(t+b)*u,bass(m+K+(12 if m+K<34 else 0),.3),0,.42)
        for b in((0,2) if not ho else (0,1.5,2)):x.add('dr',(t+b)*u,kick(.2),0,.34)
        for b in((1,3) if not br else (1,2.5,3,3.5)):x.add('dr',(t+b)*u,snare(rg),.05,.15)
        for q in range(8):x.add('dr',(t+q/2)*u,noise(rg,.04,85,2),.3,.026 if q%2 else .016)
        if ho:
            for k,b in enumerate((0,.5,1,1.5,2,2.5,3,3.5)):x.add('pl',(t+b)*u,kal(v[k%3]+12+K,.6),.35,.07)
    hook=[(0,.5,74),(.5,.5,71),(1,1,74),(2,1.6,79),(4,.5,76),(4.5,.5,79),(5,1,76),(6,1.6,72),(8,.5,78),(8.5,.5,76),(9,1,74),(10,1.6,69),(12,.5,71),(12.5,.5,69),(13,2,67)]
    tail=[(0,.5,76),(.5,.5,79),(1,1,76),(2,1.6,72),(4,.5,78),(4.5,.5,76),(5,1,74),(6,1.6,69),(8,.5,79),(8.5,.5,78),(9,1,76),(10,1.6,71),(12,1,74),(13,1,72),(14,1.6,69)]
    fill=[(7,0,.4,79),(7,.5,.4,78),(7,1,.8,74),(11,2,.4,74),(11,2.5,.4,76),(11,3,.8,78),(15,0,.4,79),(15,.5,.4,78),(15,1,.8,74)]
    for b,d,m in hook+[(112+b,d,m) for b,d,m in tail]+[(a*4+2*0+b,d,m) for a,b,d,m in fill if a==11]:x.add('rc',b*u,flute(rg,m+K-(12 if m>76 else 0)*0,d*.375*.8),.2,.075)
    s=x.t;return room(filt(s['gt'],3500)*.8+s['rc']+s['pl'],.8,.14)+room(s['vo'],.7,.10)+s['ba']+filt(s['dr'],6000)*1.5
if __name__=='__main__':
    A=sys.argv[2:]
    for n,fn,db in(('burari',burari,-18.5),('kawakaze',kawakaze,-27),('yugure',yugure,-19),('yofuke',yofuke,-17)):
        if not A or n in A:save(n,fn(),db)
