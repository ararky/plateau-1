# オリジナルBGM：80BPM・24小節=72秒。ウクレレ／エレピ／ベース／口笛／シェイカー
import numpy as np, wave
SR=44100;BPM=80;B=60/BPM;L=72;N=SR*(L+3);rg=np.random.default_rng(7)
mix={k:np.zeros((N,2)) for k in('uke','ep','bass','mel','perc','drum','scr')}
f=lambda m:440*2**((m-69)/12)
def add(tr,t,x,pan=0,g=1):
    i=int(max(t,0)*SR);x=x[:N-i];mix[tr][i:i+len(x),0]+=x*g*np.cos((pan+1)*np.pi/4);mix[tr][i:i+len(x),1]+=x*g*np.sin((pan+1)*np.pi/4)
def pluck(m,d,br=.5):   # Karplus-Strong
    n=int(d*SR);p=SR/f(m);P=int(p-.5);b=rg.uniform(-1,1,P);
    for _ in range(3):b=br*b+(1-br)*np.roll(b,1)
    b-=b.mean();o=np.zeros(n+P+1);o[:P]=b
    for s in range(P,n,P):   # ブロック単位の遅延＋平均
        e=min(s+P,n);prev=o[s-P-1:e-P] if s-P-1>=0 else np.concatenate([[0],o[0:e-P]])
        o[s:e]=.9965*(.5*prev[1:]+.5*prev[:-1])
    o=o[:n];return o*np.minimum(1,np.arange(n)[::-1]/(SR*.05))*np.exp(-np.arange(n)/SR*1.6)
def ep(m,d):
    t=np.arange(int((d+.5)*SR))/SR;w=2*np.pi*f(m);x=np.sin(w*t+1.1*np.exp(-t*3)*np.sin(w*t)+.25*np.exp(-t*14)*np.sin(w*7*t))
    return x*np.exp(-t*.9)*np.minimum(1,t/.008)*np.clip((d+.5-t)/.45,0,1)*(1+.14*np.sin(2*np.pi*4.6*t))
def bass(m,d):
    t=np.arange(int(d*SR))/SR;w=2*np.pi*f(m);return (np.sin(w*t)+.28*np.sin(2*w*t)*np.exp(-t*5))*np.minimum(1,t/.012)*np.exp(-t*1.1)*np.clip((d-t)/.08,0,1)
def whistle(m0,m,d):
    n=int((d+.12)*SR);t=np.arange(n)/SR;gl=m0+(m-m0)*np.clip(t/.07,0,1);vib=.16*np.clip((t-.22)/.3,0,1)*np.sin(2*np.pi*5.2*t)
    ph=2*np.pi*np.cumsum(f(gl+vib))/SR;br=rg.normal(0,1,n);br=np.convolve(br,np.ones(5)/5,'same')*.035
    return (np.sin(ph)+.09*np.sin(2*ph)+br)*np.minimum(1,t/.05)*np.clip((d+.12-t)/.12,0,1)
def noise(d,k,hp=True):
    n=int(d*SR);x=rg.normal(0,1,n);x=np.diff(x,prepend=0) if hp else np.convolve(x,np.ones(9)/9,'same');return x*np.exp(-np.arange(n)/SR*k)
# F調。のんびりした循環。 (和音, ベース)
C={'F':([60,65,69,74],41),'Dm':([65,69,72,74],38),'Gm':([65,67,70,74],43),'C':([64,67,70,74],36),'Bb':([65,69,70,74],46),'Am':([64,67,69,72],45),'D7':([66,69,72,74],38),'Bbm':([65,68,70,73],46)}
A=['F','Dm','Gm','C'];Bq=['Bb','Am','Gm','C'];
seq='F F F Dm Gm C F Dm Bb C Bb Am Gm C Bb Bbm Am D7 Gm C F Dm F F'.split();assert len(seq)==24
sw16=lambda b:b+(.055 if round(b*4)%2 else (.04 if round(b*2)%2 else 0))
sw=lambda b:b if abs(b*2-round(b*2))>1e-6 or round(b*2)%2==0 else b+.09   # 裏拍を少し遅らせる
H=lambda:rg.normal(0,.008)
for i,c in enumerate(seq):
    v,b=C[c];t0=i*4*B;last=i==23;ins=i>=2
    if last:
        for k,m in enumerate([53,60,65,69,72,79]):add('uke',t0+k*.09,pluck(m,3,.5),-.25,.5)
        for m in v:add('ep',t0,ep(m,3.4),.2,.11)
        add('bass',t0,bass(b,2.8),0,.42);continue
    for bt,dn,g in((0,1,1),(1,1,.75),(1.5,0,.5),(2.5,0,.62),(3,1,.8),(3.5,0,.48)):
        if i<1 and bt>2.9 and False:continue
        ns=v if dn else v[::-1][:3]
        for k,m in enumerate(ns):add('uke',t0+sw(bt)*B+k*.014+H(),pluck(m,.85 if bt!=1 else .4,.45),-.3,.40*g)
    if ins:
        for m in v:add('ep',t0+H(),ep(m-0,2*B*1.0),.28,.085);add('ep',t0+sw(2.5)*B+H(),ep(m,1.3*B),.28,.06)
        add('bass',t0+H(),bass(b,1.35*B),0,.42);add('bass',t0+sw(1.5)*B,bass(b+7 if b<43 else b-5,.45*B),0,.26);add('bass',t0+2*B+H(),bass(b,1.4*B),0,.36);add('bass',t0+sw(3.5)*B,bass(b+(7 if b<43 else -5),.4*B),0,.24)
    # ドラム: 18秒(6小節目)で入り、庭園(16-19小節)は薄く
    full=6<=i<16 or 20<=i<23;thin=16<=i<20
    def hit(kind,b,g=1):
        tt=t0+sw16(b)*B+rg.normal(0,.004)
        if kind=='k':
            t=np.arange(int(.32*SR))/SR;x=np.sin(2*np.pi*(50*t+4.2*(1-np.exp(-t*32))))*np.exp(-t*9)+.15*noise(.32,160)
            add('drum',tt,np.tanh(x*1.6),0,.62*g)
        elif kind=='s':
            t=np.arange(int(.26*SR))/SR;x=.55*np.sin(2*np.pi*(185*t+1.1*(1-np.exp(-t*40))))*np.exp(-t*19)+.42*noise(.26,17)+.5*noise(.26,24,False)
            add('drum',tt,np.tanh(x*1.4),.05,.42*g)
        else:add('drum',tt,noise(.05 if kind=='h' else .22,75 if kind=='h' else 16),.3,(.085 if kind=='h' else .075)*g)
    if full:
        for b,g in ((0,1),(.75,.55),(2.5,.95))+(((1.75,.5),) if i%2 else ()):hit('k',b,g)
        for b,g in ((1,1),(3,1),(1.75,.20),(2.25,.24),(3.75,.18 if i%4!=3 else .6)):hit('s',b,g)
        for q in range(8):hit('h',q/2,1 if q%2==0 else .7)
        hit('o',3.5,.9 if i%2 else 0)
        if i%4==1:
            for b in(3.25,3.5,3.75):hit('s',b,.4)
    if thin or 2<=i<6:
        hit('k',0,.6)
        if thin:hit('k',2.5,.5);hit('s',3,.45);hit('s',1,.45)
        for q in range(8):hit('h',q/2,.8 if q%2==0 else .5)
    if i in(5,8,12,15,19,21):   # 場面の変わり目にスクラッチ
        for b,d,u in((2.5,.16,1),(2.75,.14,-1),(3,.16,1),(3.25,.10,-1),(3.5,.2,1)):
            n=int(d*SR);tt=np.linspace(0,1,n);fr=(420+1500*np.sin(np.pi*tt)**1.0)*(1.12 if u>0 else .9);ph=2*np.pi*np.cumsum(fr)/SR
            x=(np.sign(np.sin(ph))*.25+.55*rg.normal(0,1,n)*(.5+.5*np.sin(ph)))*np.sin(np.pi*tt)**.6
            add('scr',t0+b*B,np.convolve(x,np.hanning(9)/4.5,'same'),-.35,.13)
# 口笛 (小節, 拍, 長さ, 音)
M=[(2,0,1,72),(2,1.5,.5,69),(2,2,1.5,77),(3,0,.5,74),(3,.5,.5,76),(3,1,2,74),(4,0,1,70),(4,1.5,.5,72),(4,2,1.5,74),(5,.5,.5,72),(5,1,.5,70),(5,1.5,1.8,67),
(6,0,1,69),(6,1.5,.5,72),(6,2,1.5,77),(7,0,.5,79),(7,.5,.5,77),(7,1,2,74),(8,0,1,70),(8,1.5,.5,74),(8,2,1,77),(8,3,.8,74),(9,0,.5,72),(9,.5,.5,74),(9,1,2.3,76),
(10,0,1.5,77),(10,1.5,.5,79),(10,2,1.5,81),(11,0,1,79),(11,1.5,2,76),(12,0,1,77),(12,1.5,.5,74),(12,2,1.5,70),(13,.5,.5,72),(13,1,.5,74),(13,1.5,2,72),
(14,0,1.5,77),(14,2,1.5,74),(15,0,1.5,77),(15,2,1.5,73),(16,0,1,76),(16,1,1,79),(16,2.5,1,76),(17,0,3,78),
(18,0,1,79),(18,1.5,.5,77),(18,2,1.5,74),(19,0,1,76),(19,1.5,2,72),(20,0,1,72),(20,1.5,.5,69),(20,2,1.5,77),(21,0,.5,74),(21,.5,.5,76),(21,1,2,74),(22,0,1,70),(22,1.5,.5,74),(22,2,1,72)]
M=[m for m in M if m[0]!=22]+[(22,0,.5,69),(22,.5,.5,72),(22,1,2.6,77)]
# 20-23小節の和音に合わせる: 20 F? は seq で確認済み
pm=72
for b,q,d,m in M:add('mel',(b*4+sw(q))*B+.012,whistle(pm if abs(pm-m)<8 else m-1,m,d*B*.94),.08,.17);pm=m
def lp(x,k):
    kern=np.hanning(k);kern/=kern.sum();return np.stack([np.convolve(x[:,c],kern,'same') for c in(0,1)],1)
mix['uke']=lp(mix['uke'],9);mix['mel']=lp(mix['mel'],5);mix['ep']=lp(mix['ep'],13)
d=mix['drum'];d=lp(d,7)*.75+d*.25;st=1/90;mix['drum']=np.round(d/st)*st   # ざらついたサンプラー風
cr=np.zeros((N,2));k=rg.integers(0,N,900);cr[k,rg.integers(0,2,900)]=rg.exponential(.035,900)*rg.choice([-1,1],900);hs=lp(rg.normal(0,1,(N,2)),25)*.006
mix['perc']+=lp(cr,3)*1.6+hs
dry=sum(mix.values());send=mix['mel']*.55+mix['uke']*.28+mix['ep']*.4+mix['drum']*.10+mix['scr']*.35
n=int(1.7*SR);ir=rg.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*3.6)[:,None];ir=lp(ir,15);ir/=np.sqrt((ir**2).sum(0))
sz=2**int(np.ceil(np.log2(N+n)));wet=np.fft.irfft(np.fft.rfft(send,sz,axis=0)*np.fft.rfft(ir,sz,axis=0),sz,axis=0)[:N]
o=dry+wet*.42;o=o[:SR*L];o/=np.percentile(abs(o),99.95)/.75;o=np.tanh(o);e=np.ones(len(o));k=int(1.2*SR);e[-k:]=np.linspace(1,0,k);o*=e[:,None]
w=wave.open('bgm.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((o*.86*32767).astype('<i2').tobytes());w.close()
# 検査: 旋律の強拍と和音の不協和
for b,q,d,m in M:
    if d>=1.5:
        pcs={x%12 for x in C[seq[b]][0]}|{C[seq[b]][1]%12}
        if any((m-p)%12 in(1,) for p in pcs) or (m%12 not in pcs and (m-60)%12 not in pcs):print('要確認',b,seq[b],q,m%12,sorted(pcs))
print({k:round(float(np.sqrt((v**2).mean())),4) for k,v in mix.items()})
