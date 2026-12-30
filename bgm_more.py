# 飛ぶページの選べるBGM。どれも80BPM・16小節=48秒の輪（余韻は頭へ回り込ませるので、つなぎ目がない）
# 使い方: python3 bgm_more.py 出力先   できるファイルは 3秒の前置き + 48秒 + 1秒。3〜51秒をくり返す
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
def check(name,seq,C,M):         # 長い音が、和音とも1度・5度ともぶつかる半音になっていないか
    for b,q,d,m in M:
        v,r=C[seq[b]];pc={x%12 for x in v+[r]}
        if d>=1 and m%12 not in pc:print('  和音の外',name,b,seq[b],q,m%12,sorted(pc))
        if d>=1 and (m-1)%12 in pc and m%12 not in pc:print('  半音でぶつかる',name,b,seq[b],q,m)
sw=lambda b,a:b+(a if round(b*2)%2 and abs(b*2-round(b*2))<1e-6 else 0)

def kawakaze():
    x=Mix(11);rg=x.rg;C={'C':([64,67,71,74],48),'Am':([60,64,67,71],45),'Dm':([60,64,65,69],50),'G':([59,64,65,69],43),'Em':([62,64,67,71],52),'A7':([61,64,67,70],45),'F':([60,64,65,69],41),'Fm':([60,62,65,68],41)}
    seq='C Am Dm G Em A7 Dm G F Fm Em A7 Dm G C G'.split()
    M=[(0,0,1.5,76),(0,1.5,.5,79),(0,2,2,74),(1,0,1.5,72),(1,1.5,.5,76),(1,2,2,71),(2,0,1,69),(2,1,.5,72),(2,1.5,1,76),(2,2.5,1.4,77),(3,0,2,76),(3,2.5,.5,74),(3,3,1,71),(4,0,1.5,74),(4,1.5,.5,71),(4,2,2,67),(5,0,1,69),(5,1,1,73),(5,2,2,76),(6,0,1.5,77),(6,1.5,.5,76),(6,2,2,72),(7,0,1,71),(7,1.5,.5,74),(7,2,1.6,76),
       (8,0,1.5,81),(8,1.5,.5,79),(8,2,2,76),(9,0,1.5,80),(9,1.5,.5,77),(9,2,2,74),(10,0,1.5,79),(10,1.5,.5,76),(10,2,2,74),(11,0,1,73),(11,1,1,76),(11,2,1.6,79),(12,0,1.5,77),(12,1.5,.5,76),(12,2,2,69),(13,0,1,71),(13,1,1,74),(13,2,1,77),(13,3,1,76),(14,0,.5,74),(14,.5,2.6,76),(15,2.5,.5,67),(15,3,.5,71),(15,3.5,.5,74)]
    check('川風',seq,C,M)
    for i,c in enumerate(seq):
        v,r=C[c];t=i*4;fifth=r+7 if r<46 else r-5
        for b,g in (((0,1),(1,.7),(1.5,.85),(2.5,.9),(3.5,.75)) if i%2==0 else ((.5,.85),(1.5,.9),(2,.65),(3,.9))):
            for k,m in enumerate(v):x.add('gt',t+b+k*.012,guitar(rg,m,.95),-.28,.34*g)
        for b,m,d,g in((0,r,1.4,1),(1.5,fifth,.45,.6),(2,fifth,1.4,.85),(3.5,r,.45,.55)):x.add('ba',t+b,bass(m,d*B),0,.44*g)
        for q in range(16):x.add('sh',t+q/4+(.02 if q%2 else 0),noise(rg,.06,58,3),.34,(.055,.022,.038,.026)[q%4])
        for b in((0,1.5,3) if i%2==0 else (1,2.5)):x.add('rim',t+b,rim(),-.12,.085)
        for b,g in((0,1),(1.5,.45),(2,.8),(3.5,.45)):x.add('kick',t+b,kick(.24),0,.20*g)
    p=None
    for b,q,d,m in M:x.add('fl',b*4+q,flute(rg,m,d*B*.95,p),.1,.17);p=m
    s=x.t;return room(s['gt']+s['fl']*1.1+s['rim'],1.1,.22)+s['ba']+s['sh']+s['kick']
def yugure():
    x=Mix(23);rg=x.rg;C={'Eb':([62,65,67,70],39),'Dm':([60,62,65,69],38),'Gm':([58,62,65,69],43),'Cm':([58,62,63,67],36),'F7':([57,62,63,67],41),'Bb':([60,62,65,69],46),'D7':([60,62,66,69],38),'Fs':([58,60,63,67],41)}
    seq='Eb Dm Gm Gm Cm F7 Bb D7 Eb Dm Gm Gm Cm F7 Bb Fs'.split()
    M=[(0,.5,.5,67),(0,1,.5,70),(0,1.5,2,74),(1,.5,.5,72),(1,1,.5,69),(1,1.5,2,65),(2,.5,.5,69),(2,1,1,70),(2,2,2,74),(3,2,.5,72),(3,2.5,.5,70),(3,3,1,67),(4,0,1,70),(4,1,.5,74),(4,1.5,1.5,75),(4,3,1,74),(5,0,1.5,72),(5,1.5,.5,69),(5,2,2,67),(6,0,.5,65),(6,.5,.5,69),(6,1,.5,72),(6,1.5,2.4,74),(7,2,1,69),(7,3,1,66),
       (8,.5,.5,67),(8,1,.5,70),(8,1.5,2,77),(9,0,1.5,74),(9,1.5,.5,72),(9,2,2,69),(10,.5,.5,70),(10,1,.5,74),(10,1.5,2,79),(11,0,1,77),(11,1,1,74),(11,2,2,70),(12,0,1.5,75),(12,1.5,.5,74),(12,2,2,72),(13,0,1,69),(13,1,1,72),(13,2,2,75),(14,0,3,74),(15,2,1,70),(15,3,1,72)]
    check('夕暮れ',seq,C,M);S=.12
    for i,c in enumerate(seq):
        v,r=C[c];t=i*4
        for m in v:x.add('ep',t,ep(m,1.5*B),-.18,.12);x.add('ep',t+sw(1.5,S),ep(m,2.2*B),-.18,.10)
        for b,m,d,g in((0,r,1.6,1),(2.5,r,.5,.6),(3,r+7 if r<44 else r-5,.9,.7)):x.add('ba',t+sw(b,S),bass(m,d*B),0,.46*g)
        for b,g in((0,1),(2.5,.8))+(((1.5,.4),) if i%2 else ()):x.add('dr',t+sw(b,S)+.015,kick(),0,.42*g)
        for b in(1,3):x.add('dr',t+b+.035,snare(rg),.04,.34)
        for q in range(8):x.add('dr',t+sw(q/2,S),noise(rg,.05,70,2),.3,.04 if q%2==0 else .026)
    for b,q,d,m in M:x.add('vb',b*4+sw(q,S)+.02,vibes(m,d*B),.24,.20)
    crackle=np.zeros((N,2))
    for i in rg.integers(0,N-40,260):crackle[i:i+30]+=(rg.normal(0,1)*np.exp(-np.arange(30)/6))[:,None]*.012
    s=x.t;return filt(room(s['ep']+s['vb'],1.6,.25)+s['dr']+s['ba'],5200)+filt(crackle,6000,900)
def yofuke():
    x=Mix(37);rg=x.rg;C={'G':([59,62,66,69],43),'Em':([59,62,66,67],40),'C':([59,60,64,67],36),'Ds':([60,64,67,69],38),'Bm':([57,59,62,66],35),'Am':([59,60,64,67],45),'D7':([60,62,64,66],38),'Cm':([60,63,67,69],36),'E7':([59,62,64,68],40)}
    seq='G Em C Ds Bm Em Am D7 C Cm Bm E7 Am D7 G G'.split()
    M=[(0,0,1,71),(0,1,1,74),(0,2,2,81),(1,0,1.5,79),(1,1.5,.5,78),(1,2,2,74),(2,0,1,76),(2,1,1,79),(2,2,2,83),(3,0,1.5,81),(3,1.5,.5,79),(3,2,2,76),(4,0,1,74),(4,1,1,78),(4,2,2,81),(5,0,2,79),(5,2,2,78),(6,0,1.5,76),(6,1.5,.5,72),(6,2,2,71),(7,0,1,69),(7,1,1,72),(7,2,2,78),
       (8,0,1.5,79),(8,1.5,.5,76),(8,2,2,71),(9,0,1,69),(9,1,1,72),(9,2,2,75),(10,0,3,74),(11,0,1,71),(11,1,1,74),(11,2,2,80),(12,0,1.5,81),(12,1.5,.5,79),(12,2,2,76),(13,0,1,78),(13,1,1,76),(13,2,2,72),(14,0,3,71)]
    check('夜ふけ',seq,C,M)
    for i,c in enumerate(seq):
        v,r=C[c];t=i*4
        for m in v:x.add('ep',t,ep(m,3.6*B),-.1,.085)
        x.add('ba',t,bass(r+12 if r<38 else r,3.2*B),0,.30);x.add('ba',t+3,bass(r+12 if r<38 else r,.8*B),0,.14)
        for q,k in enumerate((0,2,1,3,2,1,3,2)):x.add('ka',t+q/2,kal(v[k]),.32 if q%2 else -.32,(.12 if q%4==0 else .085),.010)
    for b,q,d,m in M:x.add('bx',b*4+q,box(m),.05,.21)
    s=x.t;return filt(room(s['bx']+s['ka']+s['ep']*.8,2.4,.38)+s['ba'],7500)
for n,fn,db in(('kawakaze',kawakaze,-17),('yugure',yugure,-17),('yofuke',yofuke,-19.5)):save(n,fn(),db)
