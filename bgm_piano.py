# 飛ぶページの選べるBGMのうち、ピアノ独奏の「夕暮れ」「夜ふけ」。「いつもの」は bgm.py、「ぶらり」「川風」は bgm_band.py
# ピアノの音: Salamander Grand Piano V3（Alexander Holm、CC BY 3.0）。強さ1〜10の録音を、弾く強さで使い分ける
#   用意: for v in $(seq 10); do npm pack @audio-samples/piano-velocity$v; mkdir -p 音源/v$v; tar xzf audio-samples-piano-velocity$v-*.tgz -C 音源/v$v; done
# 輪にする: 終わりをはみ出した余韻は頭に足す。ファイルは 3秒の前置き + 1周 + 1秒
# 使い方: python3 bgm_piano.py 音源 出力先 [曲名…]
import numpy as np, wave, sys, os, subprocess
SR=44100;NAME={0:'C',3:'D#',6:'F#',9:'A'};memo={}
def sample(src,m,v):                               # いちばん近い録音を、半音以内だけずらして使う
    if (m,v) in memo:return memo[m,v]
    r=min((x for x in range(21,109) if x%12 in NAME),key=lambda x:abs(x-m))
    b=subprocess.run(['ffmpeg','-v','error','-i',f'{src}/v{v}/package/audio/{NAME[r%12]}{r//12-1}v{v}.ogg','-ar',str(SR),'-ac','2','-t','14','-f','f32le','-'],capture_output=True,check=True).stdout
    x=np.frombuffer(b,'<f4').reshape(-1,2).astype(float);a=np.abs(x).max(1);x=x[max(0,int(np.argmax(a>a.max()*.02))-60):]
    t=np.arange(int(len(x)/2**((m-r)/12))-2)*2**((m-r)/12);x=np.stack([np.interp(t,np.arange(len(x)),x[:,c]) for c in(0,1)],1);memo[m,v]=x;return x
def play(out,src,name,bpm,seq,left,mel,seed,db):
    # seq: 和音の名前 / left(i,名前): 左手 [(拍,音,強さ)] / mel: 右手 {小節:[(拍,長さ,音)]}。強さは録音の段階
    rg=np.random.default_rng(seed);nb=len(seq)*4;du=np.ones(nb)*60/bpm
    for b in range(nb):                            # 4小節をひと息に。真ん中で少し進み、終わりでためる
        p=b%16;du[b]*=1-.035*np.sin(np.pi*p/15)+(.07 if p==14 else .15 if p==15 else 0)+rg.normal(0,.008)
    T=np.concatenate([[0],np.cumsum(du)]);N=round(T[-1]*SR);at=lambda b:float(np.interp(b,np.arange(nb+1),T))
    dry=np.zeros((N,2))
    def note(t,m,v,end,g=1):
        v=int(np.clip(v,1,10));x=sample(src,m,v);n=min(len(x),int((end-t+.9)*SR));x=x[:n]*g;s=np.arange(n)/SR
        x=x*np.where(s>end-t,np.exp(-np.maximum(s-(end-t),0)/.13),1)[:,None]*np.minimum(1,(n-np.arange(n))/600)[:,None]
        np.add.at(dry,(int(t*SR)+np.arange(n))%N,x)
    ped=lambda i:at(i*4+4)+.10 if i<len(seq)-1 else T[-1]+.10      # 次の和音を弾いてからペダルを踏みかえる
    for i,c in enumerate(seq):
        for b,m,v in left(i,c):note(at(i*4+b)+abs(rg.normal(0,.007)),m,v+rg.integers(0,2),ped(i),.55 if m<48 else .5)
        L=mel.get(i,[]);top=max([m for _,_,m in L] or [0])
        for b,d,m in L:note(at(i*4+b)+.022+rg.normal(0,.006),m,(7 if d>=1.5 else 6)+(1 if m==top and m>=74 else 0)-(1 if i%4==3 else 0),max(ped(i) if d>=2 else at(i*4+b+d)+.06,at(i*4+b+d)),1.25)
    F=lambda x,lo,hi:np.fft.irfft(np.fft.rfft(x,axis=0)*((lambda q:(q/hi)**2/np.sqrt(1+(q/hi)**4)/np.sqrt(1+(q/lo)**4))(np.fft.rfftfreq(N,1/SR)))[:,None],N,axis=0)
    n=int(4*SR);t=np.arange(n)/SR;ir=np.zeros((N,2));ir[:n]=rg.normal(0,1,(n,2))*(np.exp(-t*2.6)*np.minimum(1,t/.03))[:,None];ir=F(ir,2400,200);ir/=np.sqrt((ir**2).sum(0))
    x=F(dry,9000,45);x=x+np.fft.irfft(np.fft.rfft(x,axis=0)*np.fft.rfft(ir,axis=0),N,axis=0)*.30
    x*=10**(db/20)/np.sqrt((x**2).mean());pk=np.abs(x).max();x=np.tanh(x/.9)*.9 if pk>.7 else x
    y=np.concatenate([x[-3*SR:],x,x[:SR]]);w=wave.open(os.path.join(out,name+'.wav'),'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close()
    e=np.sqrt((x[:N//4410*4410].reshape(-1,4410,2)**2).mean((1,2)));D=lambda v:round(float(20*np.log10(v+1e-9)),1)
    print(name,'終わり',round(3+N/SR,6),'最大',round(float(pk),2),'つなぎ目',round(float(np.abs(x[0]-x[-1]).max()),4),'静かな所',D(np.percentile(e,5)),'大きい所',D(np.percentile(e,99)))
def yugure(out,src):                               # 63、ニ長調。広く開いた分散和音と、間の多い旋律。途中で一度だけ、よその調の色がさす
    C={'D':(38,45,52,54,57),'G':(43,50,57,59,62),'F#m':(42,49,52,57,61),'Bm':(35,42,50,57,61),'Em':(40,47,54,55,62),'A':(33,40,50,52,57),'Bb':(34,41,50,57,64),'C':(36,43,52,59,62),'Gm':(43,50,52,58,62)}
    M={2:[(0,2,69),(2,1,66),(3,1,64)],3:[(0,3.5,66)],4:[(0,2,69),(2,1,71),(3,1,73)],5:[(0,3.5,74)],6:[(0,1.5,71),(1.5,.5,69),(2,2,67)],7:[(0,3.5,64)],8:[(0,2,69),(2,1,66),(3,1,64)],9:[(0,3.5,69)],10:[(0,2,74),(2,1,73),(3,1,69)],11:[(0,3.5,71)],
       12:[(0,2,74),(2,1,72),(3,1,69)],13:[(0,3.5,71)],14:[(0,3.5,69)],15:[(2,1,66),(3,1,69)],16:[(0,2,74),(2,1,73),(3,1,71)],17:[(0,3.5,66)],18:[(0,1.5,67),(1.5,.5,69),(2,2,71)],19:[(0,2,70),(2,1.5,67)],20:[(0,3.5,66)],21:[(2,2,62)]}
    def left(i,c):
        a=C[c];return [(0,a[0],4),(.5,a[1],3),(1,a[2],3),(1.5,a[3],3)]+([(2.5,a[4],2)] if i%2==0 or i<2 else [(3,a[4],2)])
    play(out,src,'yugure',63,'D G D G Bm G Em A D F#m Bm G Bb C D D G Bm Em Gm D A'.split(),left,M,9,-21.5)
def yofuke(out,src):                               # 56、変ホ長調。低音をひとつ置いてから、根音を抜いた和音をそっと重ねる
    C={'Eb':(39,(55,58,62,65)),'Cm':(36,(51,55,58,62)),'Fm':(41,(51,56,60,63)),'Bb':(34,(56,60,63,67)),'Gm':(43,(53,58,62,65)),'C7':(36,(52,58,61,67)),'Db':(37,(53,59,63,67)),'Ab':(44,(55,58,60,63)),'Abm':(44,(53,59,63)),'Eb/Bb':(46,(55,58,62,65))}
    M={0:[(1,.5,70),(1.5,.5,72),(2,2,74)],1:[(0,1,72),(1,.5,70),(1.5,2.5,67)],2:[(1,.5,67),(1.5,.5,68),(2,1,72),(3,1,70)],3:[(0,2.5,67),(3,1,65)],4:[(0,1.5,70),(1.5,.5,69),(2,2,65)],5:[(0,1,67),(1,.5,70),(1.5,2.5,73)],6:[(0,2,72),(2,.5,70),(2.5,1.5,68)],7:[(0,3.5,67)],
       8:[(1,.5,70),(1.5,.5,72),(2,2,77)],9:[(0,1,75),(1,.5,74),(1.5,2.5,70)],10:[(0,1,69),(1,1,70),(2,2,74)],11:[(0,1.5,73),(1.5,.5,70),(2,2,67)],12:[(.5,.5,68),(1,.5,70),(1.5,.5,72),(2,2,75)],13:[(0,2,75),(2,1,73),(3,1,71)],14:[(0,3,70)],15:[(1,.5,70),(1.5,.5,73),(2,2,67)],
       16:[(0,1,68),(1,1,67),(2,2,72)],17:[(0,2,70),(2,1.5,65)],18:[(0,3.5,67)]}
    def left(i,c):
        r,v=C[c];h=.5 if i%2 else 1;L=[(0,r,4)]+[(h+k*.03,m,3) for k,m in enumerate(v)]
        if c=='Bb':L+=[(2+k*.03,m,2) for k,m in enumerate((56,59,62))]     # 内側の2音が半音さがる
        elif i%4 in(0,2):L+=[(3,v[1],2),(3.03,v[2],2)]
        return L
    play(out,src,'yofuke',56,'Eb Cm Fm Bb Gm C7 Fm Db Eb Ab Gm C7 Fm Abm Eb/Bb C7 Fm Bb Eb Bb'.split(),left,M,13,-21.5)
if __name__=='__main__':
    src,o=sys.argv[1:3]
    for fn in(yugure,yofuke):
        if len(sys.argv)<4 or fn.__name__ in sys.argv[3:]:fn(o,src)
