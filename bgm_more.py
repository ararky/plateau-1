# 飛ぶページの選べるBGM: ぶらり、川風、夕暮れ、夜ふけ。
# 楽器は「いつもの」（bgm.py）の関数をそのまま読み込んで使う。変えるのはテンポ、調、旋律、編成だけ
# 輪にする: 終わりをはみ出した音は頭に足す。ファイルは 3秒の前置き + 1周 + 1秒
# 使い方: python3 bgm_more.py 出力先 [曲名…]
import numpy as np, wave, sys, os
SRC=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bgm.py')).read().split('# F調')[0]
SR=44100
def song(out,name,bpm,seq,C,M,uke,drum,seed,epm=(),scale=1,crack=.6,calm=False):
    # calm: 太鼓もレコードの雑音もなく、和音をゆっくりほどいて、長く響かせる
    # M: 口笛 / epm: エレピの旋律 {小節:[(拍,長さ,音)]}   uke(i)・drum(i): その小節の弾き方
    g={};exec(SRC,g);rg=g['rg']=np.random.default_rng(seed);B=60/bpm;N=round(len(seq)*4*B*SR)
    mix={k:np.zeros((N,2)) for k in('uke','ep','bass','mel','epm','drum')}
    def add(tr,t,x,pan=0,v=1):
        i=(int(t*SR)+np.arange(len(x)))%N;mix[tr][i,0]+=x*v*np.cos((pan+1)*np.pi/4);mix[tr][i,1]+=x*v*np.sin((pan+1)*np.pi/4)
    pluck,ep,bass,whistle,noise=(g[k] for k in('pluck','ep','bass','whistle','noise'));H=lambda:rg.normal(0,.008)
    sw=lambda b:b if abs(b*2-round(b*2))>1e-6 or round(b*2)%2==0 else b+.09
    sw16=lambda b:b+(.055 if round(b*4)%2 else (.04 if round(b*2)%2 else 0))
    def hit(kind,t0,b,v=1):                        # bgm.py の hit と同じ音
        tt=t0+sw16(b)*B+rg.normal(0,.004)
        if kind=='k':t=np.arange(int(.32*SR))/SR;add('drum',tt,np.tanh((np.sin(2*np.pi*(50*t+4.2*(1-np.exp(-t*32))))*np.exp(-t*9)+.15*noise(.32,160))*1.6),0,.62*v)
        elif kind=='s':t=np.arange(int(.26*SR))/SR;add('drum',tt,np.tanh((.55*np.sin(2*np.pi*(185*t+1.1*(1-np.exp(-t*40))))*np.exp(-t*19)+.42*noise(.26,17)+.5*noise(.26,24,False))*1.4),.05,.42*v)
        else:add('drum',tt,noise(.05,75),.3,.085*v)
    for i,c in enumerate(seq):
        v,b=C[c];t0=i*4*B
        if uke(i)=='jaka':                          # じゃかじゃか弾く
            for bt,dn,a in((0,1,1),(1,1,.75),(1.5,0,.5),(2.5,0,.62),(3,1,.8),(3.5,0,.48)):
                for k,m in enumerate(v if dn else v[::-1][:3]):add('uke',t0+sw(bt)*B+k*.014+abs(H()),pluck(m,.85 if bt!=1 else .4,.45),-.3,.40*a)
        elif uke(i)=='poro':                        # 1本ずつ爪弾く
            for q,k in enumerate((0,2,1,3,2,1,3,2)):add('uke',t0+sw(q/2)*B+abs(H()),pluck(v[k],1.5,.4),-.3,.62 if q==0 else .5)
        elif uke(i)=='pon':                         # 頭でぽろんと一度だけ
            for k,m in enumerate(v):add('uke',t0+k*.05,pluck(m,2.2,.4),-.3,.45)
            add('uke',t0+sw(2.5)*B,pluck(v[3],1.2,.4),-.3,.34);add('uke',t0+3*B,pluck(v[2],1.2,.4),-.3,.34)
        if calm:                                    # 下から1音ずつ、ふわっと重ねる
            for k,m in enumerate(v):x=ep(m,(4-k*.5)*B+1.2);x=x*np.minimum(1,np.arange(len(x))/SR/.12);add('ep',t0+k*.5*B+abs(H()),x,.28-.18*k,.10)
            t=np.arange(int((4*B+.6)*SR))/SR;w=2*np.pi*g['f'](b)*t;add('bass',t0,(np.sin(w)+.12*np.sin(2*w))*np.minimum(1,t/.25)*np.exp(-t*.35)*np.clip((4*B+.6-t)/.6,0,1),0,.24);continue
        for m in v:add('ep',t0+abs(H()),ep(m,2*B),.28,.085);add('ep',t0+sw(2.5)*B,ep(m,1.3*B),.28,.06)
        up=b+7 if b<43 else b-5;add('bass',t0+abs(H()),bass(b,1.35*B),0,.42);add('bass',t0+sw(1.5)*B,bass(up,.45*B),0,.24);add('bass',t0+2*B,bass(b,1.4*B),0,.36);add('bass',t0+sw(3.5)*B,bass(up,.4*B),0,.2)
        for kind,b2,a in drum(i):hit(kind,t0,b2,a)
    for src,tr in((M,'mel'),(dict(epm),'epm')):
        p=None
        for bar in sorted(src):
            for q,d,m in src[bar]:
                t=(bar*4+sw(q))*B+.012
                if tr=='mel':add(tr,t,whistle(p if p and abs(p-m)<8 else m-1,m,d*B*.94),.08,.10 if calm else .17)
                else:x=ep(m,d*B*(1.15 if calm else .95));add(tr,t,x*np.minimum(1,np.arange(len(x))/SR/.07) if calm else x,-.05,.22 if calm else .30)
                p=m;pc={x%12 for x in C[seq[bar]][0]}|{C[seq[bar]][1]%12}
                if d>=1 and m%12 not in pc and any((m-x)%12==1 for x in pc):print('  確かめる',name,bar,seq[bar],q,m)
    def lp(x,k):
        kern=np.hanning(k);kern/=kern.sum();h=k//2;x=np.concatenate([x[-h:],x,x[:h]]);return np.stack([np.convolve(x[:,c],kern,'valid') for c in(0,1)],1)
    for k,n in(('uke',9),('mel',5),('ep',13),('epm',13)):mix[k]=lp(mix[k],n)
    d=lp(mix['drum'],7)*.75+mix['drum']*.25;mix['drum']=np.round(d*90)/90
    cr=np.zeros((N,2));j=int(12*N/SR);cr[rg.integers(0,N,j),rg.integers(0,2,j)]=rg.exponential(.035,j)*rg.choice([-1,1],j);perc=(lp(cr,3)*1.6+lp(rg.normal(0,1,(N,2)),25)*.006)*crack
    n=int((4.5 if calm else 1.7)*SR);ir=rg.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*(1.5 if calm else 3.6))[:,None];ir=lp(ir,31 if calm else 15);ir/=np.sqrt((ir**2).sum(0));z=np.zeros((N,2));z[:n]=ir
    send=mix['mel']*.55+mix['uke']*.28+mix['ep']*.4+mix['epm']*.45+mix['drum']*.10
    o=sum(mix.values())+perc+np.fft.irfft(np.fft.rfft(send,axis=0)*np.fft.rfft(z,axis=0),N,axis=0)*(.8 if calm else .42)
    o/=np.percentile(abs(o),99.95)/.75;o=np.tanh(o)*.86*scale;y=np.concatenate([o[-3*SR:],o,o[:SR]])
    w=wave.open(os.path.join(out,name+'.wav'),'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype('<i2').tobytes());w.close()
    print(name,'終わり',round(3+N/SR,6),'旋律の頭',round(3+16*B,4),'最大',round(float(abs(o).max()),2),'つなぎ目',round(float(abs(o[0]-o[-1]).max()),4),'ふだん',round(float(np.percentile(abs(np.diff(o,axis=0)),99)),4),{k:round(float(20*np.log10(np.sqrt((v**2).mean())+1e-9)),1) for k,v in mix.items()})
HAT=lambda a:[('h',q/2,a if q%2==0 else a*.65) for q in range(8)]
def burari(out):                                   # 昼の散歩。78、ト長調。ウクレレをじゃかじゃか、口笛
    C={'G':([62,67,71,74],43),'Em':([62,67,71,76],40),'C':([60,64,67,74],36),'D':([62,66,69,72],38),'Am':([60,64,67,69],45),'Bm':([62,66,69,71],47)}
    M={4:[(0,1,71),(1.5,.5,69),(2,1.5,67)],5:[(0,.5,67),(.5,.5,69),(1,2,71)],6:[(0,1,72),(1.5,.5,71),(2,1.5,69)],7:[(.5,.5,69),(1,.5,71),(1.5,1.8,69)],8:[(0,1,71),(1.5,.5,72),(2,1.5,74)],9:[(0,.5,76),(.5,.5,74),(1,2,71)],10:[(0,1,72),(1.5,.5,71),(2,1.5,67)],11:[(.5,.5,67),(1,.5,69),(1.5,2,66)],
       12:[(0,1.5,76),(2,1.5,74)],13:[(0,1.5,74),(2,1.5,71)],14:[(0,1,67),(1,1,71),(2.5,1,71)],15:[(0,2.5,67)],16:[(0,1,69),(1.5,.5,71),(2,1.5,72)],17:[(0,1,72),(1.5,2,69)],18:[(0,.5,71),(.5,.5,69),(1,2.6,67)]}
    dr=lambda i:[('k',0,.7),('k',2.5,.6),('s',1,.4),('s',3,.45)]+HAT(.8) if i>=4 else HAT(.5)
    song(out,'burari',78,'G Em C D G Em Am D G Em C D C Bm Em Em Am D G G C D G D'.split(),C,M,lambda i:'jaka',dr,5)
def kawakaze(out):                                 # 川べりの午後。72、ニ長調。爪弾きと、長くのばす口笛。スネアなし
    C={'D':([62,66,69,76],38),'G':([62,67,71,74],43),'Bm':([62,66,69,71],47),'A':([61,64,69,76],45),'Em':([62,67,71,76],40),'F#m':([61,64,69,73],42)}
    M={4:[(0,2,69),(2.5,1,71)],5:[(0,3,74)],6:[(0,2,71),(2.5,1,69)],7:[(0,3,69)],8:[(0,1.5,67),(2,1.5,71)],9:[(0,3,69)],10:[(0,1.5,67),(2,1.5,71)],11:[(0,3,64)],12:[(0,2,69),(2.5,1,74)],13:[(0,3,71)],14:[(0,1.5,74),(2,1.5,71)],15:[(0,3,69)],16:[(0,2,71),(2.5,1,67)],17:[(0,2,69),(2.5,1,64)],18:[(0,3.2,66)]}
    song(out,'kawakaze',72,'D G D G D G Bm A G F#m Em A D G Bm A G A D D'.split(),C,M,lambda i:'poro',lambda i:[('k',0,.4)]+HAT(.4) if i>=8 else [],7,scale=.86)
def yugure(out):                                   # 夕焼けをながめる。58、変ロ長調。エレピの長い音に、遠くの口笛
    C={'Bb':([58,65,69,74],46),'Eb':([58,63,67,74],39),'Gm':([58,62,65,70],43),'F':([57,60,65,72],41),'Cm':([58,63,67,70],36),'Dm':([57,62,65,72],38)}
    E={2:[(0,3,74)],3:[(1,1,72),(2,2,70)],4:[(0,3,70)],5:[(1,3,69)],6:[(0,3,74)],7:[(1,1,70),(2,2,67)],14:[(0,3,74)],15:[(1,1,72),(2,2,69)]}
    M={8:[(0,3.5,70)],9:[(0,2,72),(2,1.8,69)],10:[(0,3.5,70)],11:[(1,2.8,67)],12:[(0,2,67),(2,1.8,70)],13:[(0,3.6,72)]}
    song(out,'yugure',58,'Bb Eb Bb Eb Gm F Bb Eb Gm Dm Eb Eb Cm F Bb F'.split(),C,M,lambda i:'pon' if i%2==0 else '',lambda i:[],9,E,scale=.76,crack=0,calm=True)
def yofuke(out):                                   # 眠る前。52、ヘ長調。口笛もなし。エレピの短いことばと、長い余韻
    C={'F':([57,60,64,67],41),'Bb':([58,62,65,69],46),'Dm':([57,60,65,69],38),'C':([55,60,64,67],36),'Gm':([58,62,65,69],43)}
    E={2:[(0,1,69),(1,3,72)],3:[(2,2,69)],4:[(0,1,65),(1,3,69)],5:[(2,2,65)],6:[(0,1,67),(1,3,65)],7:[(1,3,67)],8:[(0,1,69),(1,3,72)],9:[(1,1,69),(2,2,65)],10:[(0,1,67),(1,3,69)],11:[(1,3,67)]}
    song(out,'yofuke',52,'F Bb F Bb Dm Bb Gm C F Dm Bb C F Bb'.split(),C,{},lambda i:'pon' if i%4==1 else '',lambda i:[],13,E,scale=.68,crack=0,calm=True)
if __name__=='__main__':
    o=sys.argv[1] if len(sys.argv)>1 else '.'
    for fn in(burari,kawakaze,yugure,yofuke):
        if len(sys.argv)<3 or fn.__name__ in sys.argv[2:]:fn(o)
