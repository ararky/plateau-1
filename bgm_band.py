# 飛ぶページの選べるBGMのうち「ぶらり」「川風」「夕暮れ」。「いつもの」は bgm.py、「夜ふけ」は bgm_piano.py
# 楽器は MuseScore_General（MITライセンス。元は Frank Wen の FluidR3）。要るもの: apt install fluidsynth musescore-general-soundfont
# 輪にする: 2周ぶん鳴らして2周目だけを切り出すので、つなぎ目に余韻が残る。ファイルは 3秒の前置き + 1周 + 1秒
# 使い方: python3 bgm_band.py 出力先 [曲名…]
import numpy as np, wave, sys, os, struct, subprocess, tempfile
SR=44100;SF='/usr/share/sounds/sf3/MuseScore_General.sf3'
STEEL,JAZZ,CLEAN,EP,VIB,FBASS,SBASS,STR,PAD,FLUTE=25,26,27,4,11,33,39,49,89,73
def vl(n):
    b=[n&127];n>>=7
    while n:b.append(n&127|128);n>>=7
    return bytes(b[::-1])
class Song:
    def __init__(s,bpm,bars,seed):s.bpm=bpm;s.beats=bars*4;s.sec=s.beats*60/bpm;s.N=int(round(s.sec*SR));s.rg=np.random.default_rng(seed);s.st={};s.x={}
    def part(s,k,prog,drum=False,cc=()):s.st[k]=(prog,drum,cc,[]);return s
    def n(s,k,b,d,m,v=70,hum=.006,vh=5):
        h=s.rg.normal(0,hum)*s.bpm/60;s.st[k][3].append((b+h,d,m,int(np.clip(v+s.rg.normal(0,vh),12,118))))
    def render(s,k):
        prog,drum,cc,L=s.st[k];ch=9 if drum else 0;Q=960;ev=[(0,0,bytes([0xC0|ch,prog]))]+[(0,0,bytes([0xB0|ch,c,v])) for c,v in cc]
        for r in(0,1,2):
            for b,d,m,v in L:
                a=max(int((b+r*s.beats)*Q),1);ev+=[(a,2,bytes([0x90|ch,m,v])),(max(int((b+d+r*s.beats)*Q),a+20),1,bytes([0x80|ch,m,0]))]
        ev.sort(key=lambda e:e[:2]);t=0;tr=b'\0\xff\x51\x03'+struct.pack('>I',int(6e7/s.bpm))[1:]
        for a,_,m in ev:tr+=vl(a-t)+m;t=a
        tr+=b'\0\xff\x2f\0'
        with tempfile.TemporaryDirectory() as d:
            open(d+'/a.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,Q)+b'MTrk'+struct.pack('>I',len(tr))+tr)
            subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','0.5','-r',str(SR),'-F',d+'/a.wav',SF,d+'/a.mid'],check=True,stdout=-3,stderr=-3)
            w=wave.open(d+'/a.wav');y=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768
        y=np.pad(y,((0,max(0,2*s.N+4410-len(y))),(0,0)));z=y[s.N:2*s.N].copy();w=np.linspace(0,1,1764)[:,None];z[:1764]=z[:1764]*w+y[2*s.N:2*s.N+1764]*(1-w);return z   # 頭の40ミリ秒は、2周目の終わりの続きからなめらかに移る
    def filt(s,x,lo=None,hi=None,dip=None):
        F=np.fft.rfft(x,axis=0);q=np.fft.rfftfreq(len(x),1/SR);g=np.ones_like(q)
        if lo:g/=np.sqrt(1+(q/lo)**4)
        if hi:g*=(q/hi)**2/np.sqrt(1+(q/hi)**4)
        if dip:g*=10**(dip[1]/20*np.exp(-(np.log2(np.maximum(q,1)/dip[0])/.8)**2))
        return np.fft.irfft(F*g[:,None],len(x),axis=0)
    def room(s,x,sec):
        rg=np.random.default_rng(3);n=int(sec*1.6*SR);ir=np.zeros((s.N,2));t=np.arange(n)/SR;ir[:n]=rg.normal(0,1,(n,2))*(np.exp(-t*6.9/sec)*np.minimum(1,t/.02))[:,None];ir=s.filt(ir,2600,180);ir/=np.sqrt((ir**2).sum(0))
        return np.fft.irfft(np.fft.rfft(x,axis=0)*np.fft.rfft(ir,axis=0),s.N,axis=0)
    def chorus(s,x,ms=9,dep=1.6,cyc=.55):
        c=round(cyc*s.sec);t=np.arange(s.N);o=np.zeros_like(x)
        for ch,p in((0,0),(1,np.pi/2)):
            d=(ms+dep*np.sin(2*np.pi*c*t/s.N+p))*SR/1000;i=t-d;a=np.floor(i).astype(int);w=i-a;o[:,ch]=x[a%s.N,ch]*(1-w)+x[(a+1)%s.N,ch]*w
        return .75*x+.55*o
    def mix(s,name,P,db,top=7000,out='.'):     # P: 楽器 → (大きさdB, 左右, 上の帯域, 下の帯域, 響き, コーラス)
        dry=np.zeros((s.N,2));wet=np.zeros((s.N,2));info={}
        for k,(lv,pan,lo,hi,rv,cho) in P.items():
            y=s.filt(s.render(k),lo,hi);y=s.chorus(y) if cho else y;m=y.mean(1);y=.35*y+.65*np.stack([m,m],1)*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*2**.5
            e=np.sqrt((y**2).mean(1)[:s.N//4410*4410].reshape(-1,4410).mean(1));y*=10**(lv/20)/np.percentile(e[e>e.max()*.03],75);dry+=y;wet+=y*rv;info[k]=round(float(20*np.log10(np.sqrt((s.filt(y,hi=250)**2).mean()))),1)
        x=dry+s.room(wet,1.9);x=s.filt(x,top,32,(3200,-2.5));x*=10**(db/20)/np.sqrt((x**2).mean());x=np.tanh(x*1.1)/1.1
        y=np.concatenate([x[-3*SR:],x,x[:SR]]);w=wave.open(os.path.join(out,name+'.wav'),'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close()
        print(name,'1周',round(s.sec,3),'最大',round(float(np.abs(x).max()),2),'つなぎ目',round(float(np.abs(x[0]-x[-1]).max()),4),'ふだん',round(float(np.percentile(np.abs(np.diff(x,axis=0)),99)),4),info)
def mel(s,k,bar,L,v=78,leg=.96,**a):
    for b,d,m in L:s.n(k,bar*4+b,d*leg,m,v+(4 if b%4<1 else 0),**a)
def clash(name,seq,pc,M):                        # 1拍以上の音が、和音と半音でぶつかっていないか
    for bar,L in M:
        for b,d,m in L:
            c=seq[int(bar+b//4)];p=pc[c]
            if d>=1 and m%12 not in p and any((m-q)%12==1 for q in p):print('  確かめる',name,int(bar+b//4),c,b%4,m)

def burari(out):                                 # 80。澄んだ電気ギターの分散和音と、やさしい8ビート
    s=Song(80,24,5);G={'D':(50,57,62,66,69),'A':(45,52,57,61,64),'A/C#':(49,52,57,61,64),'Bm':(47,54,57,62,66),'G':(43,50,55,59,62),'F#m':(42,49,54,57,61),'Em':(40,47,52,55,62),'Dadd':(50,57,62,64,69)}
    seq='D A/C# Bm G D F#m G A Bm F#m G A G A F#m Bm Em A D Dadd G A/C# Bm A'.split();assert len(seq)==24
    s.part('arp',CLEAN).part('ac',STEEL).part('ba',FBASS).part('dr',0,True).part('ld',JAZZ).part('st',STR)
    M=[(4,[(.5,.5,69),(1,.5,69),(1.5,.5,66),(2,1.5,69),(3.5,.5,71),(4,1,69),(5,1,66),(6,1.6,64),(8.5,.5,67),(9,.5,67),(9.5,.5,66),(10,1.5,67),(11.5,.5,69),(12,1.5,64),(13.5,.5,66),(14,1.8,64)]),
       (8,[(.5,.5,66),(1,.5,69),(1.5,.5,71),(2,1.5,74),(3.5,.5,73),(4,1,73),(5,1,69),(6,1.8,66),(8.5,.5,71),(9,.5,71),(9.5,.5,69),(10,1,67),(11,1,66),(12,3,64)]),
       (12,[(0,1.5,71),(1.5,.5,74),(2,1,74),(3,1,71),(4,1.5,73),(5.5,.5,71),(6,1.8,69),(8,1.5,69),(9.5,.5,73),(10,1,73),(11,1,69),(12,1.5,71),(13.5,.5,69),(14,1.8,66),(16,1.5,67),(17.5,.5,71),(18,1,71),(19,1,69),(20,1,69),(21,1,67),(22,1,64),(23,1,66),(24,1.5,66),(25.5,.5,64),(26,3,62)])]
    clash('ぶらり',seq,{k:{x%12 for x in v} for k,v in G.items()},M)
    for bar,L in M:mel(s,'ld',bar,L,76)
    for i,c in enumerate(seq):
        g=G[c];t=i*4
        for q,k in enumerate((0,2,3,4,3,2,4,3)):s.n('arp',t+q*.5,1.4,g[k],62 if q%4==0 else 52)
        if i>=4:
            for b,v in((0,54),(1,44),(1.5,36),(2.5,46),(3,42),(3.5,36)):
                for j,m in enumerate(g):s.n('ac',t+b+(j if b%1==0 else 4-j)*.018,.45,m,v,.003)
            r=g[0] if g[0]<48 else g[0]-12
            for b,d,m in((0,1.4,r),(1.5,.45,r),(2,1.3,r),(3.5,.45,r+7 if r<43 else r-5)):s.n('ba',t+b,d,m,78)
            for b in((0,1.5,2) if i%2 else (0,2.5)):s.n('dr',t+b,.2,36,72)
            for b in(1,3):s.n('dr',t+b,.2,38 if i>=12 else 37,58 if i>=12 else 62)
            for q in range(8):s.n('dr',t+q/2,.2,42,44 if q%2==0 else 32)
        if i in(11,19):
            for b,m in((3,38),(3.5,45)):s.n('dr',t+b,.2,m,56)
        if i>=12:
            for m in(g[2],g[3],g[4]):s.n('st',t,3.9,m,50)
    s.mix('burari',dict(arp=(-25,-.35,1900,120,.22,1),ac=(-28,.45,3600,180,.12,0),ba=(-22,0,1800,None,0,0),dr=(-18,0,5000,None,.10,0),ld=(-22,.12,2300,150,.28,1),st=(-32,.2,2600,200,.4,0)),-19,4500,out)
def kawakaze(out):                               # 77。空港のラウンジ。長7度の和音、丸いベース、ゆるいブレイク
    s=Song(76.8,24,7);E={'Eb':(51,[58,62,65,67]),'Dm':(50,[57,60,64,65]),'Cm':(48,[58,62,63,67]),'Bb':(46,[57,60,62,65]),'Ab':(44,[55,58,60,63]),'Gm':(43,[58,62,65,69]),'Fm':(41,[55,56,60,63]),'Bs':(46,[56,60,63,65])}
    seq='Eb Dm Cm Bb Eb Dm Cm Bb Eb Dm Cm Bb Ab Gm Fm Bs Ab Gm Fm Bs Eb Dm Cm Bb'.split();s.part('ep',EP).part('ba',SBASS).part('dr',8,True).part('ld',VIB).part('st',STR).part('sy',FLUTE)
    M=[(4,[(0,1,65),(1.5,.5,67),(2,2,70),(4,1,69),(5.5,.5,67),(6,1.8,65),(8,1,63),(9.5,.5,65),(10,2,67),(12,3,65)]),(8,[(0,1,65),(1.5,.5,67),(2,2,70),(4,1,72),(5.5,.5,69),(6,1.8,65),(8,1,67),(9.5,.5,65),(10,2,62),(12,3,65)]),
       (12,[(0,2,67),(2,1.5,72),(3.5,.5,70),(4,3,70),(8,2,67),(10,1.5,72),(11.5,.5,70),(12,3,72)]),(16,[(0,2,67),(2,1.5,72),(3.5,.5,74),(4,3,70),(8,1.5,68),(9.5,.5,67),(10,2,63),(12,3,65)])]
    clash('川風',seq,{k:{x%12 for x in v[1]+[v[0]]} for k,v in E.items()},M)
    for bar,L in M:mel(s,'ld' if bar<12 else 'sy',bar,L,66)
    for i,c in enumerate(seq):
        r,v=E[c];t=i*4;r=r-12 if r>=46 else r
        for b,d,g in((0,1.4,56),(1.75,.5,42),(2.5,1.4,50)):
            for m in v:s.n('ep',t+b,d,m,g,.004)
        if i>=2:
            for b,d,m in((0,.9,r),(1.75,.25,r),(2.5,.7,r),(3.25,.6,r+7 if r<41 else r-5)):s.n('ba',t+b,d,m,80,.003)
        if i>=4:
            for b in((0,1.75,2.5) if i%2==0 else (0,2.25,2.5)):s.n('dr',t+b,.2,36,74)
            for b in(1,3):s.n('dr',t+b+.01,.2,38,56)
            for q in range(8):s.n('dr',t+q/2+(.03 if q%2 else 0),.2,42,42 if q%2==0 else 30)
            if i%4==3:s.n('dr',t+3.75,.2,38,28)
        if i>=8:
            for m in v[1:]:s.n('st',t,3.9,m,44)
    s.mix('kawakaze',dict(ep=(-23,-.2,3800,130,.18,1),ba=(-21,0,1400,None,0,0),dr=(-17,0,5000,None,.07,0),ld=(-23,.25,4200,180,.32,0),st=(-32,.1,2800,200,.4,0),sy=(-23,.15,2600,200,.35,0)),-18,6500,out)
def yugure(out):                                 # 84。電子音の粒と、左右に返るやまびこ、逆再生でふくらむ音。和音は浮いたまま
    s=Song(84,28,21);N=s.N;bt=60/84*SR
    E={'E':(40,(56,59,63,66,71)),'G#m':(44,(54,59,63,66,68)),'A':(33,(56,59,61,64,68)),'F#m':(42,(57,61,64,68,71)),'C#m':(37,(56,59,63,64,68)),'B':(35,(54,59,61,64,66)),'Am':(33,(57,60,64,66,71))}
    seq='E G#m A F#m E G#m A F#m E G#m A F#m C#m B A A C#m B A Am E G#m A F#m E G#m A B'.split();assert len(seq)==28
    M=[(4,[(0,1,71),(1.5,.5,68),(2.5,1.4,66),(5,.5,68),(5.5,2,66),(8,1,64),(9.5,.5,66),(10.5,1.4,68),(13,2,64)]),(8,[(0,1,71),(1.5,.5,73),(2.5,1.4,75),(5,2,71),(8,1,73),(9.5,.5,71),(10.5,1.4,68),(13,2,66)]),
       (12,[(0,1.5,68),(2,1.5,71),(4,3,66),(8,1.5,64),(10,1.5,68),(12,3,71),(16,1.5,75),(18,1.5,73),(20,3,71),(24,1.5,68),(26,1.5,71),(28,3,71)]),(20,[(0,1,71),(1.5,.5,68),(2.5,1.4,66),(5,.5,68),(5.5,2,66),(10.5,1.4,68),(13,2,64)])]
    clash('夕暮れ',seq,{k:{x%12 for x in v[1]+(v[0],)} for k,v in E.items()},M)
    s.part('pz',12).part('py',45).part('ep',EP).part('ld',EP).part('rv',EP).part('pd',PAD).part('ba',39).part('dr',25,True)
    for bar,L in M:mel(s,'ld',bar,L,64)
    st=0
    for i,c in enumerate(seq):
        r,v=E[c];t=i*4
        for q in range(16):                        # 粒: 5つでひと回りの並びを16分に流すので、小節ごとに表情がずれる
            a=.5+.5*np.sin(2*np.pi*(i*16+q)/(28*16)*5)
            if q%16 in((0,3,6,8,11,14) if i%2 else (0,3,5,8,10,14)):
                m=v[(0,2,4,1,3)[st%5]];st+=1;s.n('pz' if st%3 else 'py',t+q/4,.22,m,46+26*a,.002,6)
        for b in((0,2.5) if i%2 else (0,1.5)):
            for m in v[:4]:s.n('ep',t+b,.55,m,44,.003)
        for m in v[:3]:s.n('pd',t,3.9,m,48)
        if i%2:                                    # 次の小節の頭へ向かってふくらむ（時間を裏返した曲に書いておき、鳴らしてから戻す）
            w=E[seq[(i+1)%28]][1]
            for m in(w[1],w[3]):s.n('rv',s.beats-(t+4)%s.beats if (t+4)%s.beats else 0,1.8,m,60,0)
        if i>=4:
            for b,d,m in((0,.8,r),(1.75,.3,r+12 if r<37 else r),(2.5,.9,r)):s.n('ba',t+b,d,m,74,.002)
        if i>=8:
            for b in((0,2.5) if i%2 else (0,1.75,2.5)):s.n('dr',t+b,.2,36,60,.002)
            for b in(1,3):s.n('dr',t+b,.1,37,34,.002)
            for q in(2,6,7,10,14):s.n('dr',t+q/4,.1,42,30 if q!=7 else 20,.002)
    lp=lambda x,lo,hi=None:s.filt(x,lo,hi)
    def echo(x,beat,fb,n=6):                       # 左右交互に返り、返るたびに暗くなる
        o=np.zeros((N,2));m=x.mean(1)[:,None]
        for k in range(1,n+1):m=lp(m,4800);o[:,k%2]+=np.roll(m[:,0],round(k*beat*bt))*fb**k
        return o
    def sweep(x,a,b,c):w=(.5-.5*np.cos(2*np.pi*c*np.arange(N)/N))[:,None];return lp(x,a)*(1-w)+lp(x,b)*w
    def wob(x,cyc,cent):                           # テープのような、ゆっくりした音程のゆれ
        t=np.arange(N);d=(2**(cent/1200)-1)*N/(2*np.pi*cyc);i=t+d*np.sin(2*np.pi*cyc*t/N);a=np.floor(i).astype(int);w=(i-a)[:,None];return x[a%N]*(1-w)+x[(a+1)%N]*w
    R={k:s.render(k) for k in s.st};R['rv']=R['rv'][::-1]
    lev=lambda y,db:y*10**(db/20)/np.sqrt((y**2).mean())
    pan=lambda y,p:np.stack([y.mean(1)*np.cos((p+1)*np.pi/4),y.mean(1)*np.sin((p+1)*np.pi/4)],1)*2**.5
    pz=lev(pan(sweep(R['pz'],1500,6000,3),-.25),-22.5);py=lev(pan(sweep(R['py'],1600,6500,2),.35),-26);ep=lev(wob(sweep(R['ep'],900,3000,4),20,7),-27);ld=lev(wob(pan(lp(R['ld'],3600,170),.08),24,6),-26);rv=lev(pan(lp(R['rv'],2200,160),-.3),-31);pd=lev(lp(R['pd'],1500,180),-33);ba=lev(lp(R['ba'],900),-24);dr=lev(lp(R['dr'],6000),-23)
    x=pz+py+ep+ld+rv+pd+ba+dr+echo(pz,.75,.62)+echo(py,.75,.66)+echo(ld,.75,.42,4)+.5*echo(ep,1.5,.45,3)
    x=x+s.room(pz*.15+ld*.25+rv*.5+ep*.12,1.7);x=lp(x,8000,35);x*=10**(-18.5/20)/np.sqrt((x**2).mean());pk=np.abs(x).max();x=np.tanh(x*1.1)/1.1
    y=np.concatenate([x[-3*SR:],x,x[:SR]]);w=wave.open(os.path.join(out,'yugure.wav'),'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close()
    D=lambda y:round(float(20*np.log10(np.sqrt((lp(y,18000,250)**2).mean()))),1);print('yugure 終わり',3+N/SR,'最大',round(float(pk),2),'つなぎ目',round(float(np.abs(x[0]-x[-1]).max()),4),dict(粒=D(pz+py),返り=D(echo(pz,.75,.62)+echo(py,.75,.66)),和音=D(ep),旋律=D(ld),逆=D(rv),敷き=D(pd),低音=D(ba),太鼓=D(dr)))
if __name__=='__main__':
    o=sys.argv[1] if len(sys.argv)>1 else '.'
    for fn in(burari,kawakaze,yugure):
        if len(sys.argv)<3 or fn.__name__ in sys.argv[2:]:fn(o)
