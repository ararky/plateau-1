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

def kawakaze():                       # 12秒ごとに和音がゆっくり入れかわる。拍はない
    x=Mix(41);rg=x.rg;ch=[[38,57,62,66,69,73,76],[35,54,62,66,69,73,74],[43,55,59,62,66,69,74],[45,55,59,62,64,71,74]]
    for i,v in enumerate(ch):
        for j,m in enumerate(v):
            d=17.5;t=T(d);e=np.sin(np.pi*np.clip(t/d,0,1))**1.4
            for s in range(4):
                dt=rg.uniform(-7,7)/100;ph=2*np.pi*f(m+dt)*t+rg.uniform(0,7)+.8*np.sin(2*np.pi*rg.uniform(.05,.11)*t);y=np.sin(ph)+.28*np.sin(2*ph)*(.5+.5*np.sin(2*np.pi*.07*t+j))+.10*np.sin(3*ph)
                x.add('pad',i*16-3.6,y*e*(.8+.2*np.sin(2*np.pi*rg.uniform(.08,.2)*t+s)),rg.uniform(-.9,.9),.05*(1.5 if j==0 else 1))
    pent=[74,76,78,81,83,86,88]
    for b,k in((2,3),(5.5,1),(7,4),(12,5),(18,2),(20.5,4),(27,6),(29,3),(35,5),(37.5,3),(39,1),(45,4),(50,0),(53.5,3),(55,2),(60,5)):
        x.add('bell',b+rg.uniform(-.2,.2),box(pent[k],4)*np.minimum(1,T(4)/.02),rg.uniform(-.7,.7),.11)
    w=np.cumsum(rg.normal(0,1,(N,2)),0);w-=np.linspace(0,1,N)[:,None]*(w[-1]-w[0]);w=filt(w,900,250);w/=np.abs(w).max();q=np.arange(N)/N*2*np.pi;x.t['wind']=w*(.55+.45*np.sin(3*q)*np.sin(2*q+1))[:,None]*.07
    s=x.t;return filt(room(s['pad']+s['bell'],4.5,.65),5000)+s['wind']

def yofuke():                       # 120のゆるい4ビート。F のブルースを2周（24小節=48秒）。主役はベース
    x=Mix(53);rg=x.rg;u=2/3   # 1拍=.5秒
    C={'F7':[57,60,63,67],'Bb7':[56,60,62,65],'Cm':[58,60,63,67],'Bd':[56,59,62,65],'D7':[54,60,63,66],'Gm':[58,60,62,65],'C7':[58,62,64,69]}
    seq=[('F7',),('Bb7',),('F7',),('Cm','F7'),('Bb7',),('Bd',),('F7',),('D7',),('Gm',),('C7',),('F7','D7'),('Gm','C7')]*2
    W=[41,45,48,50,46,48,50,52,53,51,48,45,48,51,41,45,46,50,53,56,47,50,53,56,48,45,41,43,50,48,45,42,43,46,50,53,48,46,43,40,41,45,50,54,43,46,48,40,
       41,43,44,45,46,44,50,52,53,48,51,45,48,43,41,47,46,41,44,46,47,53,50,47,48,53,51,48,50,42,45,50,43,45,46,47,48,52,46,43,41,48,50,45,43,50,48,40]
    assert len(W)==96
    for i,m in enumerate(W):
        x.add('ba',i*u,upright(rg,m,.5),0,.50*(1.08 if i%4 in(0,2) else .95),.006)
        if i%8 in(3,6) or i>=48 and i%4==1:x.add('ba',(i+.67)*u,upright(rg,W[(i+1)%96] if i%8==6 else m,.17),0,.24)
    for i in range(96):
        x.add('dr',i*u,ride(rg),.35,.17 if i%2 else .13)
        if i%2:x.add('dr',(i+.67)*u,ride(rg,.4),.35,.085);x.add('dr',i*u,noise(rg,.06,60,3),-.2,.14)
        t=T(.42);y=np.convolve(rg.normal(0,1,len(t)),np.hanning(7)/3.5,'same')*np.sin(np.pi*t/.42)**2;x.add('dr',i*u,y,-.1,.020)
        if i%8==0:x.add('dr',i*u,kick(.22),0,.15)
    for i,cs in enumerate(seq):   # ピアノは合いの手だけ
        for b,d in(((1.67,.3),) if i%2 else ((.67,.25),(3,.5))):
            c=cs[1] if len(cs)>1 and b>=2 else cs[0]
            for k,m in enumerate(C[c]):x.add('pi',(i*4+b)*u+k*.004,piano(rg,m,d,.55),-.3,.075)
    M=[(0,2.67,.3,72),(0,3,.6,75),(0,3.67,.3,77),(1,0,1.2,80),(1,1.67,.3,77),(1,2,1,75),(2,2.67,.3,72),(2,3,.6,75),(2,3.67,.3,77),(3,0,1.4,75),(3,2,1,72),(4,.67,.3,74),(4,1,.6,77),(4,1.67,1.5,80),(5,1,.6,77),(5,1.67,1.4,74),(6,2.67,.3,72),(6,3,.5,69),(6,3.67,.3,72),(7,0,1.5,69),(7,2,1.2,66),(8,.67,.3,70),(8,1,.6,74),(8,1.67,1.6,77),(9,0,.6,76),(9,.67,.3,74),(9,1,1.6,72),(10,0,2,69),
       (14,2.67,.3,72),(14,3,.6,75),(14,3.67,1.2,77),(16,1,.6,77),(16,1.67,1.4,74),(18,3,.6,72),(18,3.67,1,69),(20,.67,.3,70),(20,1,.6,74),(20,1.67,1.6,77),(21,1,.6,76),(21,1.67,1.2,72),(22,0,2.2,69)]
    for b,q,d,m in M:x.add('vb',(b*4+q)*u,vibes(m,d*.5),.25,.125)
    s=x.t;return room(s['pi']+s['vb'],1.0,.20)+room(s['ba'],.5,.06)+filt(s['dr'],9000)

def yugure():                     # ピアノだけ。左手はゆっくり広がる分散和音
    x=Mix(67);rg=x.rg;C=[(43,50,54,59),(45,49,52,57),(42,49,52,57),(47,50,54,57),(40,47,50,55),(45,49,55,57),(38,45,49,54),(38,45,48,54),(43,50,54,57),(43,46,50,52),(42,49,52,57),(47,51,54,57),(40,47,50,55),(45,50,55,57),(38,45,50,54),(38,45,52,54)]
    M=[(0,0,2,78),(0,2,1,74),(0,3,1,71),(1,0,2.5,76),(1,2.5,.5,78),(1,3,1,76),(2,0,2,73),(2,2,1,69),(2,3,1,73),(3,0,3,74),(3,3,1,78),(4,0,2,79),(4,2,.5,78),(4,2.5,.5,76),(4,3,1,71),(5,0,1.5,73),(5,1.5,.5,76),(5,2,2,79),(6,0,3,78),(6,3,1,81),(7,0,1.5,78),(7,1.5,.5,76),(7,2,2,74),
       (8,0,2,83),(8,2,1,81),(8,3,1,78),(9,0,2,82),(9,2,1,79),(9,3,1,76),(10,0,1.5,81),(10,1.5,.5,76),(10,2,2,73),(11,0,1,75),(11,1,1,78),(11,2,2,81),(12,0,1.5,79),(12,1.5,.5,78),(12,2,2,74),(13,0,2,74),(13,2,2,73),(14,0,1,74),(14,1,1,78),(14,2,2,81),(15,0,3.4,76)]
    for i,v in enumerate(C):
        for q,k in enumerate((0,1,2,3,2,1)):
            b=q*.5 if q<4 else 2+(q-4)*1;x.add('p',i*4+b+.02*q,piano(rg,v[k],(4-b)*B,.35),-.22+.1*k,(.21 if q==0 else .13),.012)
    for b,q,d,m in M:
        g=.27*(1+.10*np.sin((b+q/4)/16*2*np.pi*2-1));x.add('p',b*4+q+.02,piano(rg,m,d*B+.12,.62),.15,g,.010)
        if d>=2 and b in(6,8,9,14):x.add('p',b*4+q,piano(rg,m-12,d*B,.4),.05,.10,.010)
    return filt(room(x.t['p'],2.6,.30),8500)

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
def burari():                        # 160で跳ねる32小節。あわてない鳥の歌
    x=Mix(71);rg=x.rg;u=.5;K=-3    # 1拍=.375秒。Gで書いて、3つ下げて鳴らす
    C={'G':([59,62,67],43),'D':([57,62,66],38),'Em':([59,64,67],40),'Bm':([59,62,66],47),'C':([60,64,67],36),'Am':([60,64,69],45)}
    V='G D Em Bm C G Am D'.split();H='C D Bm Em C D G G'.split();seq='G C D G'.split()+V+V+H+'C D Em D'.split();assert len(seq)==32
    va=[(0,1,71),(1,.5,71),(1.5,.5,71),(2,1,74),(3,1,71),(4,1,69),(5,2,69),(8,1,67),(9,1,67),(10,1,69),(11,1,71),(12,3,66)]
    v2=[(0,1,67),(1,.5,67),(1.5,.5,67),(2,1,72),(3,1,71),(4,1,71),(5,2,71),(8,1,69),(9,1,69),(10,1,71),(11,1,72),(12,3,69)]
    ch=[(0,1,67),(1,1,72),(2,1.8,76),(4,1,74),(5,1,74),(6,1,74),(7,1,69),(8,1,71),(9,1,71),(10,1,71),(11,1,74),(12,1,76),(13,2,71),
        (16,1,67),(17,1,72),(18,1.8,76),(20,1,78),(21,1,76),(22,1,74),(23,1,69),(24,1,71),(25,1,71),(26,1,69),(27,1,71),(28,1,74),(29,2,67)]
    nt=[(t,[(bar*4+b,d*(.94 if d>=1.8 else 1),m+K) for b,d,m in mel]) for bar,mel,t in((4,va,'きょうはどこまでいこうかな'),(8,v2,'かわのにおいがするほうへ'),(12,va,'しんごうまちのひとのうえ'),(16,v2,'すいとひとりでとおりこす'),(20,ch[:13],'ぶらりぶらりんぶらりんどり'),(20,ch[13:],'いそぐりゆうがみつからない'))]
    y=sing(nt,.375);y/=np.sqrt((y[np.abs(y)>1e-4]**2).mean());vo=np.stack([y,y],1)*.15;x.t['vo']=filt(vo,9000,180)
    for i,c in enumerate(seq):
        v,r=C[c];t=i*4;ho=20<=i<28;br=i in(11,19)
        for b in(.5,1.5,2.5,3.5):
            for m in v:x.add('gt',(t+b)*u,guitar(rg,m+K,.22,.5),-.35,.20)
        for b,m in((0,r),(2,r+7 if r<43 else r-5))+(((3,r),(3.5,r)) if ho else ()):x.add('ba',(t+b)*u,bass(m+K+(12 if m+K<34 else 0),.3),0,.42)
        for b in((0,2) if not ho else (0,1.5,2)):x.add('dr',(t+b)*u,kick(.2),0,.34)
        for b in((1,3) if not br else (1,2.5,3,3.5)):x.add('dr',(t+b)*u,snare(rg),.05,.24)
        for q in range(8):x.add('dr',(t+q/2)*u,noise(rg,.04,85,2),.3,.05 if q%2 else .03)
        if ho:
            for k,b in enumerate((0,.5,1,1.5,2,2.5,3,3.5)):x.add('pl',(t+b)*u,kal(v[k%3]+12+K,.6),.35,.07)
    hook=[(0,.5,74),(.5,.5,71),(1,1,74),(2,1.6,79),(4,.5,76),(4.5,.5,79),(5,1,76),(6,1.6,72),(8,.5,78),(8.5,.5,76),(9,1,74),(10,1.6,69),(12,.5,71),(12.5,.5,69),(13,2,67)]
    tail=[(0,.5,76),(.5,.5,79),(1,1,76),(2,1.6,72),(4,.5,78),(4.5,.5,76),(5,1,74),(6,1.6,69),(8,.5,79),(8.5,.5,78),(9,1,76),(10,1.6,71),(12,1,74),(13,1,72),(14,1.6,69)]
    fill=[(7,0,.4,79),(7,.5,.4,78),(7,1,.8,74),(11,2,.4,74),(11,2.5,.4,76),(11,3,.8,78),(15,0,.4,79),(15,.5,.4,78),(15,1,.8,74)]
    for b,d,m in hook+[(112+b,d,m) for b,d,m in tail]+[(a*4+2*0+b,d,m) for a,b,d,m in fill if a==11]:x.add('rc',b*u,flute(rg,m+12+K,d*.375*.8),.2,.085)
    s=x.t;return room(s['gt']+s['rc']+s['pl'],.8,.16)+room(s['vo'],.9,.13)+s['ba']+s['dr']
if __name__=='__main__':
    A=sys.argv[2:]
    for n,fn,db in(('burari',burari,-17),('kawakaze',kawakaze,-20),('yugure',yugure,-19),('yofuke',yofuke,-17)):
        if not A or n in A:save(n,fn(),db)
