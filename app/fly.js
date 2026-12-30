// 自分で飛べるページ。データは web_prep.py が docs/fly/d に作る
import * as THREE from 'three';
import {gull,wob,ell,rnd,setInk} from './gull.js';
const $=i=>document.getElementById(i),q=new URLSearchParams(location.search);
const phone=(q.has('phone')||matchMedia('(pointer:coarse)').matches),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// スマホ: 場所と状態を端末の中にだけ書いておく。途中で落ちたら、何も聞かずに一段軽くして同じ場所から続ける
const rec=(k,v)=>{try{if(v===undefined)return localStorage.getItem('fly14-'+k);localStorage.setItem('fly14-'+k,v)}catch{return null}};
const died=phone&&rec('on')==='1',safe=phone?(q.has('safe')?+q.get('safe'):Math.min(2,(+rec('lv')||0)+(died?1:0))):0;
let lost=false,back=null,stage='準備',note=()=>'',where3=()=>null;const mark=s=>{if(s)stage=s;if(!phone)return;rec('at',`${stage} ${Math.round(performance.now()/1000)}秒 段階${safe} ${note()}`);const w=where3();if(w)rec('pos',JSON.stringify(w))};
if(phone){if(died){rec('log',((rec('log')||'')+'\n'+(rec('at')||'なし')).slice(-900));try{const b=JSON.parse(rec('pos'));if(b&&Date.now()-b.t<9e4)back=b}catch{}}
 rec('pos','null');rec('lv',safe);rec('on','1');addEventListener('pagehide',()=>rec('on',lost?'1':'0'));document.addEventListener('visibilitychange',()=>rec('on',document.hidden&&!lost?'0':'1'));addEventListener('pageshow',e=>e.persisted&&rec('on','1'));setInterval(()=>document.hidden||mark(),1000);mark('起動')}
const gz=async u=>{const r=await fetch('d/'+u+(/^b_/.test(u)?'?v=5':''));if(!r.ok)throw Error(u+' '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const clamp=(x,a,b)=>Math.min(Math.max(x,a),b),mix=(a,b,u)=>a+(b-a)*u,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

// ---- 色
const PK=['ink','paper','b','c','sh','green','water','road','hi','sky','sky2','sun'];
const PAL={1:['#1d1a24','#f7ecd2','#e9582f','#2f9a93','#6f86a8','#7ea63a','#1c8794','#e0cfa8','#ffb81c','#f3b52f','#f9db8c','#e8432c'],
2:['#15202c','#f7f0dc','#f2703a','#f4bd3c','#5a8bb5','#74a842','#0f7fa8','#d9cfb4','#ffb81c','#f4b8b4','#fae0cf','#ec5438'],
3:['#1b1a26','#f8eed6','#e9582f','#f3a52b','#5d7fa6','#86ab3c','#1c8794','#dccba6','#ffb81c','#23a49d','#8fd0bf','#f8e3a4'],
4:['#1f2328','#ffffff','#e9582f','#8fa3b3','#7d8a96','#7ea63a','#4b7288','#c9c9c4','#ffd34d','#5c9bd6','#dbe8ef','#ffffff']};
// 既定はPLATEAUの元の色。?print で版画から始める
let style=back?.s||(q.has('print')?1:4);const pal={},PC={};PK.forEach((k,i)=>{pal['p_'+k]={value:new THREE.Color(PAL[style][i])};PC[k]=PAL[style][i]});
const U={...pal,hs1:{value:1},la:{value:1},lb:{value:1},wr:{value:1e6},gz:{value:new THREE.Vector2()},bt:{value:0},tm:{value:0},fd:{value:.0003},
 tl:{value:null},pN:{value:null},pM:{value:null},pF:{value:null},near:{value:null},mid:{value:null},eM:{value:new THREE.Vector4()},far:{value:null},pm:{value:null},eN:{value:new THREE.Vector4()},eF:{value:new THREE.Vector4()}};
const G=`precision highp float;
uniform vec3 ${PK.map(k=>'p_'+k).join(',')};uniform float hs1,la,lb,wr,bt,tm,fd;uniform vec2 gz;uniform sampler2D near,mid,far,pm;uniform vec4 eN,eM,eF;
float look(vec2 p){return distance(p,gz)+14.*sin(p.x*.05)+9.*sin(p.y*.07)<wr?lb:la;}
float ring(vec2 p){float d=distance(p,gz),f=fract(bt/1.5-d/420.);return exp(-pow((f-.5)/.13,2.))*(1.-smoothstep(620.,900.,d));}`;
const F=G+`
float hs(float a){return fract(sin(a*12.9898)*43758.5453);}
float dots(float c,float s,float ang){vec2 p=gl_FragCoord.xy/hs1/s;float a=cos(ang),b=sin(ang);p=mat2(a,-b,b,a)*p;vec2 f=fract(p)-.5;float r=sqrt(clamp(c,0.,1.))*.72;return (1.-smoothstep(r-.09,r+.09,length(f)))*step(.004,c);}
float aas(float e,float x){float w=max(fwidth(x),.0001);return smoothstep(e-w,e+w,x);}
float komon(vec2 p,float k){vec2 q=p/7.;if(k<1.){vec2 c=step(.5,fract(q*.5));return abs(c.x-c.y);}
 if(k<2.)return aas(.5,abs(fract(q.x+q.y)-.5)*2.);if(k<3.){vec2 f=fract(q*.9)-.5;return 1.-aas(.30,length(f));}
 vec2 f=q;float row=floor(f.y*1.4);f.x+=.5*mod(row,2.);vec2 g=vec2(fract(f.x)-.5,fract(f.y*1.4));return aas(.5,fract(length(g*vec2(1.,.72))*3.4));}
vec3 gmask(vec2 p){vec2 a=(p-eN.xy)/(eN.zw-eN.xy);if(all(greaterThan(a,vec2(.002)))&&all(lessThan(a,vec2(.998))))return texture2D(near,a).rgb;
 a=(p-eM.xy)/(eM.zw-eM.xy);if(all(greaterThan(a,vec2(.002)))&&all(lessThan(a,vec2(.998))))return texture2D(mid,a).rgb;return texture2D(far,(p-eF.xy)/(eF.zw-eF.xy)).rgb;}
float printed(vec2 p){return texture2D(pm,(p-eF.xy)/(eF.zw-eF.xy)).r;}
vec3 finish(vec3 col,vec3 flt,vec2 p,float d){float ff=1.-exp(-fd*fd*d*d);ff=floor(ff*5.+.35)/5.;float v=printed(p);
 float a=dots(smoothstep(.04,.42,v)*1.9,10.,.5),b=dots(smoothstep(.34,.80,v)*1.9,10.,1.1);
 col=mix(col,p_sky2,min(ff,.85));flt=mix(flt,p_sky2,min(ff,.85));return mix(mix(mix(p_paper,p_sky2,min(ff,.85)*.55),flt,a),col,b);}
`;
const SH='(p_sh*.88+.16)';
const mat=(vs,fs,o={})=>new THREE.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs,toneMapped:false,...o});

// ---- 舞台
const cv=$('gl'),R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:phone?'default':'high-performance'});R.toneMapping=THREE.NoToneMapping;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,3,16000);
const I=await(await fetch('d/index.json?v=3')).json(),A=I.area;U.eF.value.set(...A);U.eN.value.set(...I.near);
// 画像はGPUへ送ったらすぐ手元から捨てる（iPhoneはメモリを使いすぎるとページごと落とされる）
let base=null;const tex=async(u,keep,photo)=>{const r=await fetch('d/'+u);if(!r.ok)throw Error(u);const m=await createImageBitmap(await r.blob());const t=new THREE.Texture(m);t.flipY=false;t.colorSpace=photo?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=phone?(photo?2:1):4;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;R.initTexture(t);if(keep)keep(m);m.close();return t};
const half=phone?'_s':'';const toMap=m=>{const w=Math.round((A[2]-A[0])/20),h=Math.round((A[3]-A[1])/20);base=document.createElement('canvas');base.width=w;base.height=h;const x=base.getContext('2d');x.drawImage(m,0,0,w,h);const d=x.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){const c=a[i]>105?[28,135,148]:a[i+1]>115?[126,166,58]:a[i+2]>165?[247,236,210]:[224,207,168];a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2]}x.putImageData(d,0,0)};
const masks=async keep=>{const f=await tex(`far${half}.webp`,keep);U.far.value=f;U.near.value=safe>1?f:await tex(`near${half}.webp`);U.mid.value=safe?f:await tex('mid.webp')};
const free=(...k)=>{for(const t of new Set(k.map(n=>U[n].value)))t?.dispose();for(const n of k)U[n].value=null};
mark('地面の画像');if(style<4)await masks(toMap);mark('標高');const hb=await gz('h.gz');if(safe>1)U.eN.value.set(...A);U.eM.value.set(...(safe?A:I.mid));
const HG=new Int16Array(hb),[hw,hh]=I.hs;
const ground=(x,z)=>{const u=clamp((x-A[0])/I.step,0,hw-1.001),v=clamp((z-A[1])/I.step,0,hh-1.001),i=u|0,j=v|0,a=u-i,b=v-j,g=(p,r)=>HG[r*hw+p]/20;return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b};

// 刷った場所の記録
const PW=Math.round((A[2]-A[0])/20),PH=Math.round((A[3]-A[1])/20),pm=new Uint8Array(PW*PH);
const pt=new THREE.DataTexture(pm,PW,PH,THREE.RedFormat);pt.minFilter=pt.magFilter=THREE.LinearFilter;U.pm.value=pt;
const print=(x,z,r)=>{const u=(x-A[0])/20-.5,v=(z-A[1])/20-.5,s=r/20;let ch=false;for(let j=Math.max(0,Math.ceil(v-s));j<=Math.min(PH-1,v+s);j++)for(let i=Math.max(0,Math.ceil(u-s));i<=Math.min(PW-1,u+s);i++){const a=clamp((1-Math.hypot(i-u,j-v)/s)/.45,0,1),k=j*PW+i,n=255-(255-pm[k])*(1-a);if(n>pm[k]+1||(a===1&&pm[k]<255)){pm[k]=a===1?255:n;ch=true}}if(ch&&!photo)pt.needsUpdate=true};

// 空
const sky=new THREE.Mesh(new THREE.SphereGeometry(12000,32,16),mat('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
F+`varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(p_sky,p_sky2,dots(smoothstep(.34,.0,h)*.95,13.,.5));
 vec3 s=normalize(vec3(.10,.17,1.));c=mix(c,p_sun,aas(.9889,dot(n,s)));vec3 s2=normalize(vec3(-.35,.24,-1.));c=mix(c,p_sun,aas(.9935,dot(n,s2)));gl_FragColor=vec4(c,1.);}`,{side:THREE.BackSide,depthWrite:false}));const skM=sky.material;sky.frustumCulled=false;sky.renderOrder=1;S.add(sky);

// 地面
const gb=[];let gm;{const P=new Float32Array(hw*hh*3);for(let j=0,k=0;j<hh;j++)for(let i=0;i<hw;i++,k++){P[k*3]=A[0]+i*I.step;P[k*3+1]=HG[k]/20;P[k*3+2]=A[1]+j*I.step}
const pa=new THREE.BufferAttribute(P,3),BL=32,idx=(i0,j0,st)=>{const X=[],i1=Math.min(i0+BL,hw-1),j1=Math.min(j0+BL,hh-1);for(let j=j0;j<j1;j+=st)for(let i=i0;i<i1;i+=st){const a=Math.min(i+st,i1),b=Math.min(j+st,j1);X.push(j*hw+i,b*hw+i,j*hw+a,j*hw+a,b*hw+i,b*hw+a)}return new THREE.BufferAttribute(new Uint32Array(X),1)};
gm=mat('varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',F+`varying vec3 wp;
void main(){vec3 m=gmask(wp.xz);float d=distance(wp,cameraPosition),lk=look(wp.xz),l=m.b,w=aas(.42,m.r),gn=aas(.45,m.g);vec3 c;
 vec3 a=mix(p_road,p_paper,aas(.66,l));a=mix(mix(a,p_ink,.36),a,aas(.36,l));vec3 g=mix(p_green*.70,p_green,aas(.40,l));g=mix(g,mix(p_green,p_paper,.35),aas(.60,l));a=mix(a,g,gn);
 vec2 p=wp.xz;float wv=sin(p.x*.32+p.y*.21+tm*1.3+2.*sin(p.y*.031))+sin(p.x*-.17+p.y*.45+tm*1.7+2.*sin(p.x*.043));
 vec3 wc=mix(p_water,mix(p_water,p_paper,.30),step(.75,wv)*step(wv,1.15)*step(d,900.));wc=mix(wc,p_paper,step(1.72,wv)*step(d,1100.));wc=mix(wc,mix(p_water,p_sky2,.5),dots(smoothstep(600.,3200.,d)*.8,11.,.5));
 c=mix(a,wc,w);vec3 flt=mix(a,p_water,w);
 if(lk>1.5&&lk<2.5){c=mix(p_sh*mix(p_sh,vec3(1.),.12)*.62,p_water,w);c=mix(c,p_green*p_sh,gn*(1.-w)*.85);flt=c;}
 if(lk>2.5){c=mix(p_paper,p_road,.55);c=mix(c,mix(p_green,p_paper,.15),gn);c=mix(c,mix(p_water,p_paper,komon(p*.32+vec2(0.,bt*1.2),3.5)*(1.-smoothstep(300.,1500.,d))),w);flt=c;}
 gl_FragColor=vec4(finish(c,flt,p,d),1.);}`);
for(let j=0;j<hh-1;j+=BL)for(let i=0;i<hw-1;i+=BL){const x=A[0]+(i+BL/2)*I.step,z=A[1]+(j+BL/2)*I.step,sp=new THREE.Sphere(new THREE.Vector3(x,10,z),690),mk=st=>{const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setIndex(idx(i,j,st));g.boundingSphere=sp;return g};const o=new THREE.Mesh(mk(1),gm);o.matrixAutoUpdate=false;S.add(o);gb.push({o,x,z,a:o.geometry,b:mk(8)})}}

// 建物
const jump=`float jit(float s){return fract(sin(floor(s+.5)*12.9898)*43758.5453);}
float lift(vec3 w,vec3 bh){if(bh.y<2.||bh.y>280.)return w.y;float lk=look(w.xz);if(lk<1.5||lk>2.5)return w.y;float u=clamp((w.y-bh.x)/bh.y,0.,1.2);return bh.x+u*(bh.y*.62+ring(w.xz)*(.35+jit(bh.z))*42.*clamp(bh.y/14.,.35,1.));}`;
const bm=mat(G+jump+`attribute vec3 bh;varying vec3 wp,vb;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vb=bh*vec3(.1,.1,1.);w.y=lift(w.xyz,vb);gl_Position=projectionMatrix*viewMatrix*w;}`,F+`varying vec3 wp,vb;
void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(n,cameraPosition-wp)<0.)n=-n;float top=smoothstep(.35,.6,abs(n.y)),d=distance(wp,cameraPosition),lk=look(wp.xz);
 float s=floor(vb.z+.5),mk=0.;s-=step(999.,s)*1000.;float r=hs(s),r2=hs(s+3.1),lit=step(.02,dot(n,vec3(-.857,.515,-.03))),dk=(1.-lit)*(1.-top),h=wp.y-vb.x;
 vec3 c,flt;float l=gmask(wp.xz).b;
 if(vb.y<=0.){c=mix(p_paper,p_road,.5)*mix(vec3(1.),${SH},dk);flt=c;}
 else if(vb.y>280.){flt=mix(p_sh,p_paper,.25);c=mix(flt,flt*p_sh,dk);flt=c;}
 else if(lk<1.5){vec3 w=r<.52?p_paper:r<.66?mix(p_paper,p_road,.8):r<.80?p_b:r<.91?p_c:p_sun;float fl=fract(h/3.1),aa=clamp(1.-d/1000.,0.,1.);
  if(vb.y>5.){float k=smoothstep(.28,.34,fl)*(1.-smoothstep(.74,.80,fl));w=mix(w,w*mix(vec3(1.),p_sh,.75),step(.5,k)*step(.22,aa)*step(1.,h)*step(h,vb.y-.8));}
  vec3 rf=mix(p_road,p_paper,aas(.60,l));rf=mix(mix(p_road,p_sh,.75),rf,aas(.40,l));if(r>.80)rf=mix(rf,w,.35);c=mix(w,rf,top);c=mix(c,p_hi*mix(.72,1.,top),mk);flt=c;
  vec3 sd=c*${SH};sd=mix(sd,sd*p_sh,dots((1.-smoothstep(0.,26.,h))*.8,8.5,.45));c=mix(c,sd,dk);}
 else if(lk<2.5){float on=step(.30,ring(wp.xz)*(.6+.8*r2));vec3 hot=mk>.5?p_hi:r<.38?p_b:r<.56?p_sun:r<.74?p_c:r<.90?p_water:p_paper;vec3 w=mk>.5?mix(p_paper,p_hi,.55):p_paper;
  c=mix(mix(w,w*${SH},dk),mix(hot,hot*${SH},dk),on);c=mix(c,c*p_sh*1.25,(1.-on)*(1.-top)*step(.62,fract(h/6.2))*step(1.,h)*(1.-smoothstep(250.,900.,d))*.8);flt=w;}
 else{float ch=floor(bt/3.-distance(wp.xz,gz)/700.+r2*.25),r3=hs(s+ch*7.7+1.),r4=hs(s+ch*3.3+9.);vec3 k=mk>.5?p_hi:r3<.30?p_b:r3<.62?p_c:r3<.84?p_water:p_hi;
  float m=mix(komon(wp.xz,floor(r4*4.)+.5),.4,smoothstep(500.,1400.,d));vec3 w=mk<.5&&fract(r4*7.)<.68?p_paper:k;w=mix(w,w*${SH},dk);c=mix(w,mix(k,p_paper,m*step(.12,fract(r4*17.))),top);flt=c;}
 gl_FragColor=vec4(finish(c,flt,wp.xz,d),1.);}`,{side:THREE.DoubleSide});
// ---- 写真の色のまま見る。地面と屋根は航空写真、壁はPLATEAUの写真（ある建物だけ）
let photo=false,bridge=null,PI=null;const tiles=new Map(),tl=new Uint8Array(1024),tt=new THREE.DataTexture(tl,1024,1,THREE.RedFormat);tt.needsUpdate=true;U.tl.value=tt;
// いまの空。昼(altの高い値)がこれまでの明るさ。skT天頂 skH地平 lgt街の明るさ glo日の沈む側の赤み ngt窓の明かり
Object.assign(U,{skT:{value:new THREE.Vector3(.13,.34,.66)},skH:{value:new THREE.Vector3(.71,.80,.86)},lgt:{value:new THREE.Vector3(1,1,1)},glo:{value:new THREE.Vector3()},sdir:{value:new THREE.Vector2(0,1)},ngt:{value:0}});
const PF=`precision highp float;uniform vec3 skH,lgt;uniform float ngt;uniform sampler2D pN,pM,pF;uniform vec4 eN,eM,eF;uniform float fd;varying vec3 wp;
vec3 ph(vec2 p,float b){vec2 a=(p-eN.xy)/(eN.zw-eN.xy);if(all(greaterThan(a,vec2(.002)))&&all(lessThan(a,vec2(.998))))return texture2D(pN,a,b).rgb;a=(p-eM.xy)/(eM.zw-eM.xy);if(all(greaterThan(a,vec2(.002)))&&all(lessThan(a,vec2(.998))))return texture2D(pM,a,b).rgb;return texture2D(pF,(p-eF.xy)/(eF.zw-eF.xy),b).rgb;}
vec4 air(vec3 c){float d=distance(wp,cameraPosition);return vec4(mix(c,skH,.92*smoothstep(.45,1.02,d*fd/1.18)),1.);}
float hs(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
// 夜の窓。どの窓がつくかは演出
vec3 win(){vec3 n=abs(normalize(cross(dFdx(wp),dFdy(wp))));vec2 g=vec2(n.x>n.z?wp.z:wp.x,wp.y)/vec2(2.6,3.2);if(n.y>.35)return vec3(0.);vec2 c=floor(g),f=abs(fract(g)-.5),q=fwidth(g);float side=n.x>n.z?71.:13.,on=step(.66,hs(c+side)),r=step(f.x,.30)*step(f.y,.26),k=smoothstep(.35,.9,max(q.x,q.y));vec3 col=mix(vec3(1.,.72,.38),vec3(.95,.92,.80),hs(c+side+7.));return mix(col*on*r*(.35+.5*hs(c+side+3.)),vec3(1.,.76,.45)*.055,k);}
`;
const gp=mat('varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',PF+'void main(){gl_FragColor=air(ph(wp.xz,0.)*lgt);\n#include <colorspace_fragment>\n}');
const bp=mat('attribute vec4 bh;uniform sampler2D tl;varying vec3 wp,vb;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vb=bh.xyz*vec3(.1,.1,1.);gl_Position=projectionMatrix*viewMatrix*w;if(bh.w>.5&&texelFetch(tl,ivec2(int(bh.w+.5),0),0).r>.5)gl_Position=vec4(2.,2.,2.,1.);}',
PF+`varying vec3 vb;void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(n,cameraPosition-wp)<0.)n=-n;float top=smoothstep(.35,.6,abs(n.y));
 // 元データに壁の写真がない建物。屋根は航空写真、壁はその場所の航空写真の色を薄めたものに、階の境目をうっすら入れる
 vec3 a=ph(wp.xz,4.);float g=dot(a,vec3(.3,.6,.1)),s=fract(vb.z*.137);vec3 w=mix(vec3(g),a,.5);w=mix(w*(.30/max(g,.05)),vec3(.52,.51,.48),.6)*(.72+.6*s);
 float y=(wp.y-vb.x)/3.2,q=fwidth(y),fl=smoothstep(.12-q,.12+q,abs(fract(y)-.5));w*=1.-.24*(1.-fl)*(1.-smoothstep(.25,.7,q));
 w*=.66+.34*dot(n,vec3(.5,0.,.86));w=mix(w,ph(wp.xz,0.),top)*lgt;if(ngt>0.)w+=win()*ngt*step(1.,vb.y);gl_FragColor=air(w);
#include <colorspace_fragment>
}`,{side:THREE.DoubleSide});
const skP=mat('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}','uniform vec3 skT,skH,glo;uniform vec2 sdir;varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.),s=max(dot(normalize(n.xz+1e-5),sdir),0.);gl_FragColor=vec4(mix(skH,skT,1.-exp(-h*3.2))+glo*pow(s,3.)*exp(-h*5.),1.);\n#include <colorspace_fragment>\n}',{side:THREE.BackSide,depthWrite:false});
const tv='attribute vec2 st;uniform vec4 ut;varying vec3 wp;varying vec2 v;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;v=ut.xy+st*ut.zw;gl_Position=projectionMatrix*viewMatrix*w;}',tg=PF+'uniform sampler2D map;varying vec2 v;void main(){vec3 c=texture2D(map,v).rgb*lgt;if(ngt>0.)c+=win()*ngt;gl_FragColor=air(c);\n#include <colorspace_fragment>\n}';
const BUD=phone?[22,7,1.5][safe]:q.has('rec')?220:90,PD=phone?700:1700;let pb=0;
const pic=async(n,hf)=>{const r=await fetch(`d/p/${n}${hf<0?'_h':hf?'_s':''}.webp`);if(!r.ok)throw Error('p/'+n);const m=await createImageBitmap(await r.blob()),t=new THREE.Texture(m);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=phone?2:8;t.needsUpdate=true;R.initTexture(t);m.close();return t};
const untile=n=>{const e=tiles.get(n);tiles.delete(n);tl[n]=0;tt.needsUpdate=true;if(e.o){S.remove(e.o);e.o.geometry.dispose();e.o.material.uniforms.map.value.dispose();e.o.material.dispose()}};
const getTile=async(n,hf)=>{const e=tiles.get(n)||{};tiles.set(n,e);const nw=!e.o;e.hf=hf;pb++;try{const [t,b]=await Promise.all([pic(n,hf),nw?gz(`p/${n}.gz`):0]);if(tiles.get(n)!==e||!photo){t.dispose();return}
 if(!nw){const u=e.o.material.uniforms.map;u.value.dispose();u.value=t;return}
 const [V,X]=new Uint32Array(b,0,2),f=new Float32Array(b,8,10);let o=48;const p=new Uint16Array(b,o,V*3);o+=V*6;const q2=new Uint16Array(b,o,V*2);o+=V*4;const ix=V<65536?new Uint16Array(b,o,X):new Uint32Array(b.slice(o,o+X*4)),Q=new Uint16Array(V*4),st=new Uint16Array(V*2);for(let i=0;i<V;i++){Q[i*4]=p[i];Q[i*4+1]=p[V+i];Q[i*4+2]=p[2*V+i];st[i*2]=q2[i];st[i*2+1]=q2[V+i]}
 if(!e.seen){e.seen=true;roofs(n,(i,o)=>{o[0]=f[0]+p[i]/65535*f[3];o[1]=f[1]+p[V+i]/65535*f[4];o[2]=f[2]+p[2*V+i]/65535*f[5]},ix)}
 const g=new THREE.BufferGeometry(),A1=[new THREE.BufferAttribute(Q,4),new THREE.BufferAttribute(st,2,true),new THREE.BufferAttribute(new ix.constructor(ix),1)];g.setAttribute('position',A1[0]);g.setAttribute('st',A1[1]);g.setIndex(A1[2]);for(const a of A1)a.onUpload(function(){this.array=null});g.boundingSphere=new THREE.Sphere(new THREE.Vector3(32767,32767,32767),1e6);
 const m=new THREE.ShaderMaterial({uniforms:{...U,map:{value:t},ut:{value:new THREE.Vector4(f[6],f[7],f[8],f[9])}},vertexShader:tv,fragmentShader:tg,side:THREE.DoubleSide,toneMapped:false}),k=1/65535;
 e.o=new THREE.Mesh(g,m);e.o.position.set(f[0],f[1],f[2]);e.o.scale.set(f[3]*k,f[4]*k,f[5]*k);e.o.updateMatrix();e.o.matrixAutoUpdate=false;const cs=new THREE.Vector3(f[0]+f[3]/2,f[1]+f[4]/2,f[2]+f[5]/2),cr=Math.hypot(f[3],f[4],f[5])/2;e.o.frustumCulled=false;e.o.onBeforeRender=()=>{};e.sp=new THREE.Sphere(cs,cr);S.add(e.o);tl[n]=255;tt.needsUpdate=true}catch(x){if(tiles.get(n)===e&&!e.o)setTimeout(()=>tiles.get(n)===e&&tiles.delete(n),4000)}finally{pb--;if(live)walls()}};
// 近い順に、使ってよいメモリの分だけ壁の写真を読む。足りない分だけ数を返す
const LV=d=>phone?(safe?(d<20?0:1):d<20?-1:d<130?0:1):d<(q.has('rec')?220:60)?-1:d<(q.has('rec')?800:500)?0:1;
const walls=()=>{if(!photo||!PI||!BUD)return 0;const fx=Math.sin(yaw)*50,fz=-Math.cos(yaw)*50,L=PI.map((t,i)=>[Math.max(0,Math.hypot(t[0]-pos.x-fx,t[1]-pos.z-fz)-t[2]),i+1,t[3],t[6],Math.hypot(t[0]-pos.x-fx,t[1]-pos.z-fz)]).filter(a=>a[0]<PD).sort((a,b)=>a[0]-b[0]||a[4]-b[4]),want=new Map(),mpx=(m,h,v)=>v<0?h:m/4**v;let mp=0;
 for(const [d,n,m] of L){const c=m/4;if(mp+c>BUD*(d>0?.4:.6))break;mp+=c;want.set(n,[1,d])}
 // 細かくするのは、目の前にあるものから
 for(const [d,n,m,h] of L.map(a=>{const t=PI[a[1]-1],x=t[0]-camP.x,z=t[1]-camP.z,f=x*Math.sin(yaw)-z*Math.cos(yaw);return [a[0]+(f<-t[2]*.5?400:0),a[1],a[2],a[3],a[4]]}).sort((a,b)=>a[0]-b[0]||a[4]-b[4])){const w=want.get(n);if(!w)continue;const h1=tiles.get(n)?.hf;let v=LV(d);if(h1!==undefined&&h1<v&&h1>=LV(d/1.3))v=h1;if(v<0&&!h)v=0;for(;v<1;v++){const c=mpx(m,h,v)-m/4;if(mp+c<=BUD){mp+=c;w[0]=v;break}}}
 for(const n of [...tiles.keys()])if(!want.has(n))untile(n);let lack=0;const max=phone?3:6;for(const [n,[,d]] of want){const e=tiles.get(n);if(!e?.o&&d<350)lack++;if(!e&&pb<max)getTile(n,1)}
 for(const [n,[hf]] of want){const e=tiles.get(n);if(pb<max&&e?.o&&e.hf!==hf&&!e.up){e.up=true;getTile(n,hf).finally(()=>e.up=false)}}return lack};
const fr=new THREE.Frustum(),fm=new THREE.Matrix4();const cullTiles=()=>{if(!tiles.size)return;fr.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const e of tiles.values())if(e.o)e.o.visible=fr.intersectsSphere(e.sp)};
let skyC='#95b3d9';const dress=()=>{for(const e of [document.documentElement,document.querySelector('meta[name=theme-color]')])e.style?.setProperty('--sky',photo?skyC:PC.sky),e.content!==undefined&&(e.content=photo?skyC:PC.sky);document.body.classList.toggle('dark',photo&&U.ngt.value>.5);for(const b of gb)b.o.material=photo?gp:gm;for(const c of chunks.values())if(c.m)for(const p of c.m.parts)p.o.material=photo?bp:bm;if(bridge)bridge.material=photo?bp:bm;sky.material=photo?skP:skM;im.uniforms.raw.value=photo?1:0;if(phone&&photo)rt.dispose();if(!photo)pt.needsUpdate=true};
const usePhoto=async on=>{mark(on?'写真へ切り替え':'版画へ切り替え');if(on){PI=PI||await(await fetch('d/p/index.json?v=15')).json();free('near','mid','far');const s=phone?'_ps':'_p',s1=phone&&safe?'_ps':'_p';try{const f=await tex(`far${s}.webp`,null,1);U.pF.value=f;U.pN.value=safe>1?f:await tex(`near${s1}.webp`,null,1);U.pM.value=safe?f:await tex(`mid${s1}.webp`,null,1)}catch(e){free('pN','pM','pF');await masks();throw e}photo=true;dress()}
 else{photo=false;for(const n of [...tiles.keys()])untile(n);free('pN','pM','pF');dress();try{await masks()}catch(e){photo=true;throw e}}};
const HW=Math.ceil((A[2]-A[0])/6),tall=new Map(),raise=(x,y,z)=>{const k=Math.floor((x-A[0])/6)+HW*Math.floor((z-A[1])/6);if(!(tall.get(k)>=y))tall.set(k,y)};
const roofs=(n,P,ix)=>{const a=[0,0,0],b=[0,0,0],c=[0,0,0];for(let t=0;t<ix.length;t+=3){P(ix[t],a);P(ix[t+1],b);P(ix[t+2],c);const ar=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);if(Math.abs(ar)<.5){continue}
 const f=v=>Math.floor(v/6),x0=f(Math.min(a[0],b[0],c[0])-A[0]),x1=f(Math.max(a[0],b[0],c[0])-A[0]),z0=f(Math.min(a[2],b[2],c[2])-A[1]),z1=f(Math.max(a[2],b[2],c[2])-A[1]);if((x1-x0)*(z1-z0)>4e4)continue;
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=A[0]+(i+.5)*6,z=A[1]+(j+.5)*6,u=((b[0]-x)*(c[2]-z)-(c[0]-x)*(b[2]-z))/ar,v=((c[0]-x)*(a[2]-z)-(a[0]-x)*(c[2]-z))/ar;if(u>=-.01&&v>=-.01&&u+v<=1.01)raise(x,u*a[1]+v*b[1]+(1-u-v)*c[1],z)}}};
const HC=250,chunks=new Map();// 屋根の高さ(6m格子)は、ぶつからずに乗り越えるために使う
const wk=new Worker('chunk.js?v=8'),wait=new Map();let wid=0;wk.onmessage=({data:{id,o,e}})=>{const w=wait.get(id);wait.delete(id);e?w[1](Error(e)):w[0](o)};
const getChunk=(cx,cz)=>new Promise((a,b)=>{wait.set(++wid,[a,b]);wk.postMessage({id:wid,u:new URL(`d/b_${cx}_${cz}.gz?v=9`,location.href).href})});
const mkChunk=(cx,cz,{Q,B,X,sub,top,bas})=>{const pa=new THREE.BufferAttribute(Q,4),ba=new THREE.BufferAttribute(B,4),ia=new THREE.BufferAttribute(X,1),k=2100/65535,_=[pa,ba,ia].forEach(a=>a.onUpload(function(){this.array=null})),m=new THREE.Group(),ox=cx*I.cell-300,oz=cz*I.cell-300;
 m.parts=sub.map(u=>{const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('bh',ba);g.setIndex(ia);g.setDrawRange(u.s,u.n);const x=(u.c%3+.5)*500,z=((u.c/3|0)+.5)*500,y=u.y/2;g.boundingSphere=new THREE.Sphere(new THREE.Vector3((x+300)/k,(y+100)/.05,(z+300)/k),(Math.hypot(400,y+50)+20)/.05);
  const o=new THREE.Mesh(g,photo?bp:bm);o.position.set(ox,-100,oz);o.scale.set(k,.05,k);o.updateMatrix();o.matrixAutoUpdate=false;m.add(o);return {o,u,x:cx*I.cell+x,z:cz*I.cell+z}});S.add(m);return {m,top,bas}};
const drop=c=>{S.remove(c.m);for(const p of c.m.parts)p.o.geometry.dispose()};
// 毎回、遠さに応じて描く量を決める
const lod=()=>{for(const c of chunks.values())if(c.m)for(const p of c.m.parts){const d=Math.hypot(p.x-camP.x,p.z-camP.z)-350;p.o.visible=d<far;p.o.geometry.drawRange.count=d>far*.42?p.u.t:p.u.n}
 for(const b of gb){const g=Math.hypot(b.x-camP.x,b.z-camP.z)>2600?b.b:b.a;if(b.o.geometry!==g)b.o.geometry=g}};
const ready=[];let live=false;const settle=()=>{const f=ready.shift();if(f)f()};
mark('橋');gz('m2.gz?v=9').then(b=>{const [n,k]=new Uint32Array(b,0,2),a=new Float32Array(b,8,n*7),P=new Float32Array(n*3),H=new Float32Array(n*4);for(let c=0;c<3;c++)for(let i=0;i<n;i++){P[i*3+c]=a[c*n+i];H[i*4+c]=a[(c+3)*n+i]*(c<2?10:1)}for(let i=0;i<n;i++)H[i*4+3]=a[6*n+i];
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('bh',new THREE.BufferAttribute(H,4));g.setIndex(new THREE.BufferAttribute(new Uint32Array(b,8+n*28,k),1));roofs(0,(i,o)=>{o[0]=P[i*3];o[1]=H[i*4+1]>2800?-99:P[i*3+1];o[2]=P[i*3+2]},g.index.array);bridge=new THREE.Mesh(g,photo?bp:bm);bridge.frustumCulled=false;S.add(bridge)}).catch(e=>console.error(e));
let far=phone?[1000,800,600][safe]:4600,busy=0;const cd=(c,x,z)=>Math.hypot(Math.max(Math.abs((c[0]+.5)*I.cell-x)-750,0),Math.max(Math.abs((c[1]+.5)*I.cell-z)-750,0));
const stream=()=>{for(const [k,c] of chunks)if(c.m&&cd(c.id,pos.x,pos.z)>far+(phone?400:900)){drop(c);chunks.delete(k)}
 const L=I.chunks.filter(c=>!chunks.has(c[0]+','+c[1])&&cd(c,pos.x,pos.z)<far).sort((a,b)=>cd(a,pos.x,pos.z)-cd(b,pos.x,pos.z));
 while(busy<(phone?1:3)&&L.length){const c=L.shift(),k=c[0]+','+c[1],e={id:c};chunks.set(k,e);busy++;getChunk(c[0],c[1]).then(b=>{ready.push(()=>{if(chunks.get(k)===e)Object.assign(e,mkChunk(c[0],c[1],b))});if(!live)settle()}).catch(()=>setTimeout(()=>chunks.delete(k),4000)).finally(()=>{busy--})}
 return walls()+I.chunks.filter(c=>cd(c,pos.x,pos.z)<(phone?700:1000)&&!chunks.get(c[0]+','+c[1])?.m).length};
const surf=(x,z)=>{let y=Math.max(ground(x,z),0);const cx=Math.floor(x/I.cell),cz=Math.floor(z/I.cell),c=chunks.get(cx+','+cz);if(c?.top){const i=Math.floor((x-cx*I.cell)/6)+HC*Math.floor((z-cz*I.cell)/6),h=c.top[i]/10;if(h){let t=h;if(style===2){const d=Math.hypot(x-U.gz.value.x,z-U.gz.value.y),f=((U.bt.value/1.5-d/420)%1+1)%1;t=h*.62+Math.exp(-(((f-.5)/.13)**2))*45*clamp(h/14,.35,1)}y=Math.max(y,c.bas[i]/10+t)}}
 if(style!==2){const t=tall.get(Math.floor((x-A[0])/6)+HW*Math.floor((z-A[1])/6));if(t>y)y=t}
 if(Math.hypot(x-1104,z+2452)<45)y=Math.max(y,y<470?470:y);return y};

// ---- 線
const rt=new THREE.WebGLRenderTarget(4,4,{samples:phone?0:4,type:phone?THREE.UnsignedByteType:THREE.HalfFloatType,colorSpace:phone?THREE.SRGBColorSpace:THREE.NoColorSpace,generateMipmaps:false,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});
const nd=new Uint8Array(256*256*4);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*256;const nt=new THREE.DataTexture(nd,256,256);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.minFilter=nt.magFilter=THREE.LinearFilter;nt.needsUpdate=true;
const qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qs=new THREE.Scene(),im=new THREE.ShaderMaterial({toneMapped:false,depthTest:false,uniforms:{raw:{value:0},nz:{value:nt},c:{value:rt.texture},z:{value:rt.depthTexture},px:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2(cam.near,cam.far)},k0:U.hs1,bs:{value:0},ink:pal.p_ink,pap:pal.p_paper},
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 u;uniform sampler2D c,nz;uniform highp sampler2D z;uniform vec2 px,nf;uniform float bs,k0,raw;uniform vec3 ink,pap;
vec4 ns(vec2 p){vec2 i=floor(p),f=fract(p);return texture2D(nz,(i+f*f*(3.-2.*f)+.5)/256.);}
float iz(vec2 p){float d=texture2D(z,p).r;return (nf.y-d*(nf.y-nf.x))/(nf.x*nf.y);}
void main(){if(raw>.5){gl_FragColor=vec4(texture2D(c,u).rgb,1.);
#include <colorspace_fragment>
return;}vec2 q=u/px/k0;float sd=bs*19.3;vec2 wb=ns(q/46.+sd).rg+.5*ns(q/17.+sd).ba-.75;
 vec2 uu=(floor((u+wb*px*k0*5.6)/px)+.5)*px,uc=u+wb.yx*px*k0*2.2+vec2(-3.2,2.4)*px*k0;vec3 k=texture2D(c,uc).rgb;vec2 w=px*max(1.,floor(k0*1.7+.5));
 float o=iz(uu),l=iz(uu-vec2(w.x,0)),r=iz(uu+vec2(w.x,0)),t=iz(uu+vec2(0,w.y)),b=iz(uu-vec2(0,w.y)),f=max(abs(l+r-2.*o),abs(t+b-2.*o))/o,dist=1./o;
 float e=smoothstep(.0028,.0075,f)*(1.-smoothstep(300.,1900.,dist)*.97);if(dist>nf.y*.99)e=0.;e*=.55+.6*smoothstep(.25,.6,ns(q/38.+sd+5.).r);
 k=mix(k,ink,smoothstep(.25,.6,min(e,1.)));k=mix(k,pap,smoothstep(.80,.92,ns(q/1.6).g*.6+ns(q/6.+9.).b*.4)*.30);gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}`});qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),im));
const ov=$('ov'),c2=ov.getContext('2d');let W=1,H=1,qual=phone?[.8,.62,.55][safe]:1,dpr=1;
// 縦長の画面で一覧を開いている間は、上に見えている範囲だけに街を描く
// iPhoneのSafariは、下の操作欄の後ろにもページの続きを見せる。そこまで街を描く
const under=()=>/iPhone/.test(navigator.userAgent)&&!navigator.standalone&&innerWidth<innerHeight?130:0;addEventListener('scroll',()=>{if(!document.body.classList.contains('kb')&&(scrollX||scrollY))scrollTo(0,0)});
const viewH=()=>document.body.classList.contains('sheet')&&innerWidth<=640?Math.round(innerHeight*.46):innerHeight;
const size=()=>{const w=innerWidth,see=viewH(),h=see+(see<innerHeight?34:under());document.body.style.setProperty('--see',see+'px');document.body.style.setProperty('--h',h+'px');dpr=Math.min(devicePixelRatio||1,phone?1.5:1.75);const s=dpr*qual;R.setPixelRatio(1);W=Math.max(2,Math.round(w*s));H=Math.max(2,Math.round(h*s));R.setSize(W,H,false);rt.setSize(W,H);im.uniforms.px.value.set(1/W,1/H);U.hs1.value=clamp(Math.max(W/1920,H/1080),.45,2);
 const od=Math.min(devicePixelRatio||1,2);ov.width=Math.round(w*od);ov.height=Math.round(h*od);cam.aspect=w/h;cam.updateProjectionMatrix()};

// ---- 行き先（名前・区・経度・緯度・手前に出る距離・高さ・向き(度,北0東90)・看板の高さ）
const KX=90516.6,KZ=110956.6;
const SP=[['永代橋','隅田川',-990,1298,480,80,200],['両国国技館','墨田区',139.7933,35.6969,420,110,20],['東京スカイツリー','墨田区',139.8107,35.7101,900,260,20],['緑一丁目','墨田区',45,-660,330,120,172],['錦糸町駅','墨田区',139.8140,35.6967,450,120,80],['浅草寺','台東区',139.7967,35.7148,420,110,0],['森下駅','江東区',-25,8,380,60,177],['清澄白河駅','江東区',25,655,380,70,175],['清澄庭園','江東区',-70,860,330,110,190],['門前仲町駅','江東区',139.7959,35.6719,380,90,180],['新川','中央区',-1462,1287,380,80,262],['茅場町','中央区',-1753,1000,380,90,290],['八丁堀','中央区',-2003,1384,400,90,240],['日本橋','中央区',-2182,433,380,95,310],['八重洲','中央区',-2560,850,380,120,205],['丸の内','千代田区',-3250,900,422,170,20],['木場公園','江東区',139.8080,35.6750,450,130,180],['豊洲駅','江東区',139.7961,35.6550,600,150,200],['東京駅','千代田区',139.7671,35.6812,520,140,265],['銀座四丁目','中央区',139.7650,35.6717,420,110,220]]
.map(([n,w,x,z,d,y,h,f])=>{if(x>100){const lo=x,la=z;x=(lo-139.7985)*KX;z=-(la-35.6880)*KZ}const k=/スカイ|東京駅|豊洲/.test(n)?.8:.45;return {n,w,x,z,d:d*k,y:k>.5?y*k:16,h}});
// 出発地: 永代橋を川上から見る
const DUP={東京スカイツリー:1,浅草寺:1,両国国技館:1,清澄庭園:1,日本橋:1,永代橋:1,東京駅丸の内駅舎:1};for(const s of SP){s.t=s.n.endsWith('駅')?'駅':'おすすめ';s.p=s.t==='駅'?.5:.6;s.far=2600}
let PL=SP.slice();const placesReady=fetch('d/places.json?v=16').then(r=>r.json()).then(j=>{for(const [n,o,x,z,l] of j.st){const s=SP.find(s=>s.n===n),w=o.split('・').length>2?o.split('・').slice(0,2).join('・')+'ほか':o;if(s){s.op=o;s.w=w}else PL.push({n,w,op:o,x,z,t:'駅',p:.7-Math.min(l,4)*.05,far:1300+l*150})}for(const [n,w,x,z,k,t] of j.lm)if(!DUP[n])PL.push({n,w,x,z,t,p:[0,1.5,1.15,.8][k],far:[0,450,800,1500][k]});for(const [n,w,x,z,k] of j.sg)PL.push({n,w,x,z,t:'交差点',p:1,far:[0,240,320,420][k]});for(const [n,w,x,z,k] of j.bs)PL.push({n,w,op:w,x,z,t:'バス停',p:1.35,far:[0,190,260][k]});list()}).catch(e=>console.warn('一覧',e));
const START={x:-990,z:1298,d:230,y:30,h:200};

// ---- 飛ぶ
const pos=new THREE.Vector3(),vel=new THREE.Vector3();let yaw=0,pitch=0,roll=0,spd=6,mode='title',perch=0,orb=0,flap=0,last=0,T=0,shy=0,moved=0,px0=0,pz0=0,near0=null,printedR=0,seen=new Set();
const camP=new THREE.Vector3(),camL=new THREE.Vector3(),K={},stick={on:false,x:0,y:0,X:0,Y:0};let boost=false;
const fwd=()=>new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
const placeCam=()=>{const f=fwd();camP.copy(pos).addScaledVector(f,-15);camP.y+=4.6;camL.copy(pos).addScaledVector(f,60);camL.y-=6};
const goto=(x,z,d,y,h)=>{yaw=h*Math.PI/180;pos.set(clamp(x-Math.sin(yaw)*d,A[0]+150,A[2]-150),0,clamp(z+Math.cos(yaw)*d,A[1]+150,A[3]-150));pos.y=Math.max(ground(pos.x,pos.z),0)+y;pitch=-.06;roll=0;spd=6;perch=0;way=null;aim=aimT=0;print(pos.x,pos.z,1000);print(x,z,900);px0=pos.x;pz0=pos.z;placeCam()};
let heading=null;const travel=async(s)=>{if(mode==='move')return;heading=s.n&&!s.pt?s:null;const back=mode;mode='move';$('veil').classList.add('on');$('veil').firstElementChild.textContent=s.v||(s.n?`${s.n}へ`:'地図の場所へ');await new Promise(r=>setTimeout(r,calm?0:380));if(s.on)s.on();goto(s.x,s.z,s.d||0,s.y||16,s.h??yaw*180/Math.PI);
 const t0=performance.now();while(stream()>0&&performance.now()-t0<12000)await new Promise(r=>setTimeout(r,80));cruise=s.y||16;if(cruise<30)s.n&&!s.pt&&s.h===undefined?faceTo(s):settleAt(s);else pos.y=Math.max(pos.y,surf(pos.x,pos.z)+12);if(photo)for(let i=0;i<40&&walls()>0;i++)await new Promise(r=>setTimeout(r,80));placeCam();mode=back==='title'?'title':'fly';$('veil').classList.remove('on')};
const input=()=>{let x=(K.ArrowRight||K.KeyD?1:0)-(K.ArrowLeft||K.KeyA?1:0),y=(K.ArrowUp||K.KeyW?1:0)-(K.ArrowDown||K.KeyS?1:0);if(stick.on){x+=stick.x;y+=stick.y}return [clamp(x,-1,1),clamp(y,-1,1),boost||K.ShiftLeft||K.ShiftRight]};
let sx=0,sy=0,cruise=16,d0=90,aim=0,aimT=0,way=null,wi=0,idle=0;
// 前方のすいている向きを探す。戻り値は曲がる角度と、その先で何mすいているか
const open=(x,z,h,y,wide,len)=>{let best=-1e9,o=[0,0];for(let k=-wide;k<=wide;k++){const a=k*.12,sn=Math.sin(h+a),cs=-Math.cos(h+a);let d=6;for(;d<len;d+=6)if(surf(x+sn*d,z+cs*d)>y-2.5||surf(x+sn*d+cs*3,z+cs*d-sn*3)>y-2.5||surf(x+sn*d-cs*3,z+cs*d+sn*3)>y-2.5)break;const v=d-Math.abs(a)*26;if(v>best){best=v;o=[a,d]}}return o};
// 高さyで通れる道筋を、まわり260mの中から探す（6m格子）。壁から離れたところを選び、だだっ広い所は避ける
const PN=87,PG=6,plan=(y,to)=>{const N=PN,h=N>>1,B=new Uint8Array(N*N),D=new Float32Array(N*N),X=i=>pos.x+(i%N-h)*PG,Z=i=>pos.z+((i/N|0)-h)*PG;for(let i=0;i<N*N;i++){const x=X(i),z=Z(i);B[i]=surf(x,z)>y-4||x<A[0]+260||x>A[2]-260||z<A[1]+260||z>A[3]-260?1:0;D[i]=B[i]?0:99}
 for(let p=0;p<2;p++)for(let k=0;k<N*N;k++){const i=p?N*N-1-k:k,x=i%N,z=i/N|0,g=p?1:-1;for(const [a,b,c] of [[g,0,1],[0,g,1],[g,g,1.41],[-g,g,1.41]]){const u=x+a,v=z+b;if(u>=0&&v>=0&&u<N&&v<N)D[i]=Math.min(D[i],D[v*N+u]+c)}}
 const C=new Float64Array(N*N).fill(1e9),V=new Uint8Array(N*N),L=new Float32Array(N*N),F=new Int32Array(N*N).fill(-1),Q=[],s=h*N+h,sn=Math.sin(yaw),cs=-Math.cos(yaw);C[s]=0;
 const up=(c,i)=>{let k=Q.length;Q.push([c,i]);while(k){const p=(k-1)>>1;if(Q[p][0]<=Q[k][0])break;[Q[p],Q[k]]=[Q[k],Q[p]];k=p}},dn=()=>{const t=Q[0],e=Q.pop();if(Q.length){Q[0]=e;let k=0;for(;;){let m=k,l=2*k+1;if(l<Q.length&&Q[l][0]<Q[m][0])m=l;if(l+1<Q.length&&Q[l+1][0]<Q[m][0])m=l+1;if(m===k)break;[Q[m],Q[k]]=[Q[k],Q[m]];k=m}}return t};
 up(0,s);let best=-1e9,b=-1;while(Q.length){const [c,i]=dn();if(V[i])continue;V[i]=1;const x=i%N,z=i/N|0,ex=(x-h)*PG,ez=(z-h)*PG,r=Math.hypot(ex,ez),v=to?-Math.hypot(pos.x+ex-to.x,pos.z+ez-to.z)-L[i]*.15-(c-L[i])*.06:r*.7+(ex*sn+ez*cs)*.3-L[i]*.2-(c-L[i])*.06;if(v>best&&(D[i]>1.9||i===s)){best=v;b=i}
  for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){const u=x+p,w=z+q,j=w*N+u;if(!p&&!q||u<0||w<0||u>=N||w>=N||B[j])continue;const l=Math.hypot(p,q)*PG,d=D[j],beh=r<30?Math.max(0,-(p*sn+q*cs))*2.5:0,n=c+l*(1+(d<1.9?8:d<2.9?2:0)+(d>7?.5:0)+beh);if(n<C[j]){C[j]=n;L[j]=L[i]+l;F[j]=i;up(n,j)}}}
 if(b<0||L[b]<(to?12:40))return null;const P=[],free=(x,z)=>{for(const [a,b] of [[0,0],[5,0],[-5,0],[0,5],[0,-5]])if(surf(x+a,z+b)>y-4)return false;return true};for(let i=b;i>=0;i=F[i])P.push([X(i),Z(i)]);P.reverse();for(let k=0;k<4;k++)for(let i=1;i<P.length-1;i++){const u=(P[i-1][0]+P[i][0]*2+P[i+1][0])/4,v=(P[i-1][1]+P[i][1]*2+P[i+1][1])/4;if(free(u,v))P[i]=[u,v]}return P};
// 着く場所: 近くの、いちばん先まで見通せる通りの上
const settleAt=s=>{let best=-1e9,b=null;const g=Math.max(ground(pos.x,pos.z),0)+cruise;for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const x=pos.x+i*8,z=pos.z+j*8;if(surf(x,z)>g-6)continue;const h=s.n?Math.atan2(s.x-x,-(s.z-z)):yaw,[a,d]=open(x,z,h,g,5,150),v=d-Math.abs(a)*40-Math.hypot(i,j)*3;if(v>best){best=v;b=[x,z,h+a]}}if(b){pos.x=b[0];pos.z=b[1];yaw=b[2]}pos.y=Math.max(Math.max(ground(pos.x,pos.z),0)+cruise,surf(pos.x,pos.z)+5);print(pos.x,pos.z,900)};
const faceTo=s=>{let best=-1e9,b=null;const g=Math.max(ground(s.x,s.z),0)+cruise;for(let r=50;r<=210;r+=10)for(let i=0;i<40;i++){const h=i*Math.PI/20,x=s.x-Math.sin(h)*r,z=s.z+Math.cos(h)*r;if(x<A[0]+270||x>A[2]-270||z<A[1]+270||z>A[3]-270||[[0,0],[7,0],[-7,0],[0,7],[0,-7]].some(o=>surf(x+o[0],z+o[1])>g-6))continue;let d=6;while(d<r&&surf(x+Math.sin(h)*d,z-Math.cos(h)*d)<g-3)d+=6;const v=-Math.max(0,r-d-(s.p>=1&&/交差点|バス停|自分の表/.test(s.t)?8:45))*1.5-Math.abs(r-(/交差点|バス停|自分の表/.test(s.t)?70:110))*.4;if(v>best){best=v;b=[x,z,h]}}if(b){pos.x=b[0];pos.z=b[1];yaw=b[2]}pos.y=Math.max(Math.max(ground(pos.x,pos.z),0)+cruise,surf(pos.x,pos.z)+5);print(pos.x,pos.z,900)};
const follow=dt=>{const g=fwd(),full=14.5+spd*.12;let D=5;while(D<full&&surf(pos.x-g.x*(D+2),pos.z-g.z*(D+2))<pos.y+2.5)D+=.5; // うしろにビルがあれば、カメラを寄せる
 const t=pos.clone().addScaledVector(g,-Math.min(D,full));t.y+=4.5;const k=1-Math.exp(-dt*5.5);camP.lerp(t,k);const cy=surf(camP.x,camP.z)+3;if(camP.y<cy)camP.y+=(cy-camP.y)*Math.min(1,dt*10);camL.lerp(pos.clone().addScaledVector(g,60).add(new THREE.Vector3(0,-4,0)),1-Math.exp(-dt*7));};
// 近い場所へは、幕で切り替えず、通りを飛んで向かう。自分で向きを変えたらやめる
// 通りで行き止まりになったら(over)、屋根の上まで上がってまっすぐ向かう
let going=null,gD=0,gT=0,over=false;const goTo=s=>{if(perch===1||mode!=='fly')return;going=s;over=false;gD=1e9;gT=0;way=null;aimT=0;if(cruise>40)cruise=16};
const step=dt=>{let [ix,iy,bo]=input();
 if(going&&mode==='fly'){const d=Math.hypot(going.x-pos.x,going.z-pos.z);if(d<gD-8){gD=d;gT=0}else gT+=dt;const e=way&&way[way.length-1],ahead=e&&Math.hypot(going.x-e[0],going.z-e[1])<d-20;if(d>=160&&!over&&gT>(ahead?25:5)){over=true;gT=-20;way=null;let h=0;for(let i=0;i<=d;i+=8)h=Math.max(h,surf(pos.x+(going.x-pos.x)*i/d,pos.z+(going.z-pos.z)*i/d));cruise=clamp(h-Math.max(ground(pos.x,pos.z),0)+9,26,140)}if(Math.abs(ix)>.3||perch||d<(over?70:85)||d<160&&gT>5){const s=going;going=null;way=null;if(over){over=false;cruise=16}if(d<160)arrive(s);dock()}else if(over&&gT>14){const s=going;going=null;travel(s).then(()=>arrive(s))}}
if(mode==='title'){ix=.04*Math.sin(T*.25);iy=0;bo=false}
 sx+=(ix-sx)*Math.min(1,dt*4);sy+=(iy-sy)*Math.min(1,dt*4);
 if(perch===2){orb+=dt*.12+sx*dt*1.2;const r=21,a=yaw+orb;const t=new THREE.Vector3(pos.x-Math.sin(a)*r,pos.y+6.5+sy*8,pos.z+Math.cos(a)*r);t.y=Math.max(t.y,surf(t.x,t.z)+4);const k=1-Math.exp(-dt*2.5);camP.lerp(t,k);camL.lerp(pos.clone().setY(pos.y+5.5),k);const s=surf(pos.x,pos.z);pos.y+=(s+1.5-pos.y)*Math.min(1,dt*12);return}
 const out=Math.max(A[0]+250-pos.x,pos.x-(A[2]-250),A[1]+250-pos.z,pos.z-(A[3]-250));
 if(out>0){const want=Math.atan2((A[0]+A[2])/2-pos.x,-((A[1]+A[3])/2-pos.z));let d=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));sx=clamp(d*2,-1,1);say('この先は街のデータがないので、引き返します')}
 if(perch===1){ro.u=Math.min(1,ro.u+dt/ro.t);const u=ro.u,e=u*(2-u),w=Math.atan2(ro.x-pos.x,-(ro.z-pos.z)),ty=surf(ro.x,ro.z)+1.5;if(u<.9)yaw+=Math.atan2(Math.sin(w-yaw),Math.cos(w-yaw))*Math.min(1,dt*4);
  const x=mix(ro.a.x,ro.x,e),z=mix(ro.a.z,ro.z,e);pos.set(x,Math.max(mix(ro.a.y,ty,u*u*(3-2*u))+Math.sin(u*Math.PI)*4,surf(x,z)+1.5),z);roll*=1-Math.min(1,dt*3);pitch+=(-.18-pitch)*Math.min(1,dt*3);spd=mix(8,4,u);
  if(u>=1){perch=2;orb=.9;pos.y=ty;roll=pitch=0;say('ひとやすみ。もう一度押すと飛び立つ')}follow(dt);return}
 const g0=Math.max(ground(pos.x,pos.z),0);if(Math.abs(iy)>.12){cruise=clamp(pos.y-g0,8,1000);idle=0}else idle+=dt;
 if(going&&over&&Math.abs(ix)<=.3){const w=Math.atan2(going.x-pos.x,-(going.z-pos.z))-yaw;way=null;aim=clamp(Math.atan2(Math.sin(w),Math.cos(w))*2,-1,1)}else if(Math.abs(ix)>.05&&mode!=='title'){aim=0;way=null;aimT=1.2}else if((aimT-=dt)<0&&cruise<60&&pos.y-g0<90){const y=g0+cruise;aimT=.1;
  const near=()=>{let m=1e9;for(let i=wi;i<Math.min(way.length,wi+8);i++){const d=Math.hypot(way[i][0]-pos.x,way[i][1]-pos.z);if(d<m){m=d;wi=i}}return m};
  let ok=way&&near()<16&&way.length-wi>(going&&Math.hypot(going.x-pos.x,going.z-pos.z)<130?3:16);if(ok)for(let i=wi;i<Math.min(way.length,wi+10);i++)if(surf(way[i][0],way[i][1])>y-2.5){ok=false;break}
  if(!ok){way=plan(y,going);wi=0;if(!way){const [a]=open(pos.x,pos.z,yaw,y,14,130);aim=clamp(a*1.3,-1,1);aimT=.4}}
  if(way){let i=wi,L=10+spd*.6;while(i<way.length-1&&Math.hypot(way[i][0]-pos.x,way[i][1]-pos.z)<L)i++;const w=Math.atan2(way[i][0]-pos.x,-(way[i][1]-pos.z))-yaw;aim=clamp(Math.atan2(Math.sin(w),Math.cos(w))*2,-1,1)}}else if(cruise>=60){aim=0;way=null}
 if(aim&&(mode==='title'||Math.abs(ix)<=.05))sx+=(aim-sx)*Math.min(1,dt*2.5);
 yaw+=sx*dt*.62;roll+=(-sx*.42-roll)*Math.min(1,dt*3.5);
 pitch+=(sy*.62-pitch)*Math.min(1,dt*2.6);spd+=((bo?20:going?10:6)*(way&&aim?1-Math.min(Math.abs(aim),1)*(bo?.65:.4):1)-pitch*2-spd)*Math.min(1,dt*1.8);
 const f=fwd();pos.addScaledVector(f,spd*dt);pos.y+=f.y*7*dt;if(idle>.8){const e=g0+cruise-pos.y;pos.y+=clamp(e,-3,3)*dt*(e<0?.8:.5)}pos.x=clamp(pos.x,A[0]+60,A[2]-60);pos.z=clamp(pos.z,A[1]+60,A[3]-60);
 const s0=surf(pos.x,pos.z);{let need=s0+5;/* 道筋をたどっているときは、真正面ではなく道筋の先の高さを見る */const w=way&&cruise<60&&(mode==='title'||Math.abs(ix)<=.05);for(let a=8;a<(w?9:150);a+=6)need=Math.max(need,surf(pos.x+f.x*a,pos.z+f.z*a)+5-Math.max(a-14,0)*.8);if(w)for(let i=wi+2;i<Math.min(way.length,wi+22);i++)need=Math.max(need,surf(way[i][0],way[i][1])+5-Math.max((i-wi)*6-14,0)*.8);const lift=need-pos.y;if(lift>0){pos.y+=lift*Math.min(1,dt*(4+spd*.08));if(pos.y<s0+3)pos.y+=(s0+3-pos.y)*Math.min(1,dt*14);pitch=Math.max(pitch,Math.min(.25,lift*.02))}
  if(pos.y>1100)pos.y+=(1100-pos.y)*Math.min(1,dt*2)}
 follow(dt);
 if(Math.hypot(pos.x-px0,pos.z-pz0)>45){px0=pos.x;pz0=pos.z;print(pos.x,pos.z,clamp(420+pos.y*.9,420,900))}};

// ---- 音
// iPhoneのWeb Audioは、そのままだと環境音の扱いで、消音モードで鳴らない。audioSessionをplaybackにすると、動画と同じ扱いになって鳴る
// ただしplaybackだと画面ミラーリングが切れることがあるので、設定の「テレビ用」(tv)では環境音のままにする
// 曲: [ファイル, くり返す頭, 終わり, 最初に始める位置, 曲を替えたとき始める位置]（秒）。作り方は bgm.py と bgm_more.py
const TUNES={a:['bgm.m4a',12,60,0,12],b:['bgm_burari.m4a?5',3,76.846145,15.3,15.3],c:['bgm_kawakaze.m4a?5',3,69.666667,16.33,16.33],d:['bgm_yugure.m4a?5',3,69.206893,3,3],e:['bgm_yofuke.m4a?5',3,67.615374,3,3]};let song='a',cur='',tries=0,again=0;try{const v=localStorage.getItem('flytune');if(TUNES[v])song=v}catch{}
let ac,src,gain,t0a=0,busyA=false,bytes=null,snd='1';try{snd=localStorage.getItem('flysnd')??'1'}catch{}if(!navigator.audioSession&&snd==='tv')snd='1';let sound=!!snd;
const route=()=>{try{if(navigator.audioSession)navigator.audioSession.type=snd==='1'?'playback':'auto'}catch{}};
const bgm=k=>{if(bytes?.k!==k){const o=bytes={k,p:null};o.p=fetch(TUNES[k][0]).then(r=>{if(!r.ok)throw Error('音 '+r.status);return r.arrayBuffer()}).catch(e=>{if(bytes===o)bytes=null;throw e})}return bytes.p};
// 替えるときは、次の曲の用意ができるまで前の曲を流す。読み込めなければ間をあけて自動でやり直し、触ってもやり直す。落ちたことのある端末では、半分の細かさで持つ
const mkAc=()=>{route();const C=window.AudioContext||webkitAudioContext;try{ac=new C(safe>1?{sampleRate:22050}:{})}catch{ac=new C()}gain=ac.createGain();gain.connect(ac.destination);gain.gain.value=sound?.8:0};
const play=(d,k,off)=>{const [,l0,l1]=TUNES[k],n=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime+.05;n.buffer=d;n.loop=true;n.loopStart=l0;n.loopEnd=l1;n.connect(g);g.connect(gain);if(src){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.4);const o=src;o.g.gain.setValueAtTime(1,t);o.g.gain.linearRampToValueAtTime(0,t+.5);o.n.stop(t+.6);o.n.onended=()=>{o.n.disconnect();o.g.disconnect()}}t0a=t;n.start(t,off);src={n,g,d,off};cur=k};
// iPhoneは、裏から戻ると「再生中」のまま無音になることがある。見分けられないので、戻って最初に触ったとき、土台ごと作り直して続きから鳴らす
let stale=false;const renew=()=>{stale=false;if(!ac)return audio();const o=src,k=cur,a=ac;let p=0;if(o){const [,l0,l1]=TUNES[k];p=o.off+Math.max(a.currentTime-t0a,0);if(p>=l1)p=l0+(p-l1)%(l1-l0);try{o.n.stop()}catch{}}src=null;a.close().catch(()=>{});try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch{}mkAc();if(o)play(o.d,k,p);audio()};
const audio=async()=>{clearTimeout(again);if(!ac)mkAc();if(ac.state!=='running')ac.resume().catch(()=>{});if(busyA||cur===song)return;busyA=true;const k=song;let ok=false;try{const b=await bgm(k);bytes=null;const d=await ac.decodeAudioData(b);if(k===song)play(d,k,TUNES[k][src?4:3]);ok=true;tries=0}catch(e){console.warn('音',e.message)}finally{busyA=false}
 if(ok){if(cur!==song)audio()}else{if(tries===2)say('曲を読み込めない。電波のいい所で、画面を触ってみて',5);if(tries<6)again=setTimeout(()=>{if(cur!==song&&mode!=='title'&&!document.hidden)audio()},1500*2**tries++)}};
const songPress=()=>{for(const o of $('song').children)o.setAttribute('aria-pressed',o.dataset.b===song)};
const sndPress=()=>{for(const o of $('snd').children)o.setAttribute('aria-pressed',o.dataset.a===snd)};
const beat=()=>src&&ac.state==='running'?Math.max(ac.currentTime-t0a,0):T;

// ---- 重ねる絵（看板とぶらりん鳥）
const pr=v=>{const p=v.clone().project(cam);return [(p.x+1)/2*ov.width,(1-p.y)/2*ov.height,p.z]};
// 看板の文字は一度だけ絵にして、あとは拡大縮小して貼る。大きさを変えながら毎コマ文字を描くと、Safariはフォントを作り続けて数GB使い、落ちる
// 主役は「場所」。看板、一覧、地図のどれからでも選べて（sel）、選んだ場所の札（#dock）から、できることへ進む。選んでいる間も飛び続ける
let sel=null,came=false,hits=[];
// 寄った場所は、看板が藍色に変わって残る。この端末の中だけに覚えておく
const id=s=>s.t+s.n+Math.round(s.x/20)+','+Math.round(s.z/20),been=new Set();if(!q.has('rec'))try{for(const k of JSON.parse(localStorage.getItem('flybeen')||'[]'))been.add(k)}catch{}
const beenShow=()=>{$('seenn').textContent=`寄った場所 ${been.size}`;$('unseen').disabled=!been.size};
const visit=()=>{if(mode!=='fly'||q.has('rec'))return;let n=been.size;for(const s of PL)if(s.far>0){const d=Math.hypot(s.x-pos.x,s.z-pos.z);if(d<(/交差点|バス停|自分の表/.test(s.t)?45:90)||s===sel&&came&&d<160)been.add(id(s))}if(been.size!==n){beenShow();try{localStorage.setItem('flybeen',JSON.stringify([...been]))}catch{}}};
const MY='自分の表',signs=new Map(),label=(s,k)=>{const F=Math.max(8,Math.round((s.t==='駅'?36:32)*k));if(!s.f){s.f=1;document.fonts.load('700 40px "LINE Seed JP"',s.n).then(()=>s.f=2).catch(()=>{})}const key=[F,s.f].join();let e=signs.get(s.t+s.n);if(e){signs.delete(s.t+s.n);signs.set(s.t+s.n,e)}if(e?.key===key)return e;if(signs.size>40){const [n,o]=signs.entries().next().value;o.c.width=0;signs.delete(n)}const c=e?.c||document.createElement('canvas'),x=c.getContext('2d'),f=`700 ${F}px "LINE Seed JP","Hiragino Sans",sans-serif`;x.font=f;c.width=Math.ceil(x.measureText(s.n).width+2);c.height=Math.ceil(F*1.5);
 x.textBaseline='middle';x.font=f;x.fillStyle='#17181a';x.fillText(s.n,1,c.height/2+F*.04);e={key,c,F};signs.set(s.t+s.n,e);return e};
// 看板の印。種類は色と絵で、寄った場所は紫で見分ける
const SEEN='#7a5bc0',tint=s=>been.has(id(s))?SEEN:s.t==='駅'?'#f4bd3a':s.t==='バス停'?'#4fa585':s.t==='交差点'?'#eef1f4':s.t===MY?'#c94a28':'#76828f';
const icon=(c,s,R)=>{const bn=been.has(id(s)),bg=tint(s),fg=!bn&&s.t==='駅'?'#3d4752':'#fff',e=R/10;c.fillStyle=bg;c.beginPath();c.arc(0,0,R,0,7);c.fill();c.fillStyle=fg;if(s.t==='駅'||s.t==='バス停'){const u=s.t==='バス停';c.fillRect(-4.4*e,-5*e,8.8*e,(u?8:8.4)*e);c.fillStyle=bg;c.fillRect(-3*e,-3.6*e,6*e,3*e);c.fillStyle=c.strokeStyle=fg;c.beginPath();if(u){c.arc(-2.4*e,3.8*e,1.4*e,0,7);c.arc(2.4*e,3.8*e,1.4*e,0,7);c.fill()}else{c.moveTo(-2.8*e,3.8*e);c.lineTo(-4.2*e,6*e);c.moveTo(2.8*e,3.8*e);c.lineTo(4.2*e,6*e);c.lineWidth=1.4*e;c.stroke()}}else if(s.t==='交差点')(bn?['#fff','#fff','#fff']:['#1f9d6b','#f2b01e','#e8432c']).forEach((q,i)=>{c.fillStyle=q;c.beginPath();c.arc((i-1)*5.4*e,0,2.2*e,0,7);c.fill()});else{c.beginPath();c.arc(0,0,3.4*e,0,7);c.fill()}};
const bad={},badge=s=>{const k=s.t+been.has(id(s));if(!bad[k]){const c=document.createElement('canvas');c.width=c.height=108;const x=c.getContext('2d');x.translate(54,54);icon(x,s,54);bad[k]=c.toDataURL()}return bad[k]};
const draw=()=>{const c=c2,w=ov.width,h=ov.height,k=clamp(Math.min(h/1080,w/1100),.34,1.4)*(phone?1.25:1);c.clearRect(0,0,w,h);const sd=Math.floor(T*6)%3+1;setInk(PC,true);
 const L=[];const top=($('say').classList.contains('on')&&innerHeight>480?46*ov.width/innerWidth:0)+(innerHeight>480&&!q.has('rec')?66:14)*ov.width/innerWidth;for(const s of mode==='title'&&!q.has('rec')?[]:sel?.pt?[...PL,sel]:PL){const d=Math.hypot(s.x-camP.x,s.z-camP.z),sky=s.n==='東京スカイツリー';if(s!==sel&&d>(sky?6000:s.far))continue;const g=Math.max(ground(s.x,s.z),0),ht=sky?640:s.t===MY?12+s.up*6:s.t==='交差点'?15:s.t==='バス停'?9:s.t==='おすすめ'||s.t==='駅'?70:55,v=new THREE.Vector3(s.x,g+ht,s.z);if(v.clone().applyMatrix4(cam.matrixWorldInverse).z>-20)continue;L.push([d,s,pr(v),pr(new THREE.Vector3(s.x,g,s.z))])}
 L.sort((a,b)=>(b[1]===sel)-(a[1]===sel)||a[0]*a[1].p-b[0]*b[1].p);const used=[];hits=[];let no=0,st0=false;for(const [d,s,p,b] of L){if(used.length>=(phone?12:26))break;const a=s===sel?1:s.n==='東京スカイツリー'?1-ss(5000,6000,d):1-ss(s.far*.8,s.far,d),z=mix(1,.62,ss(300,2000,d));if(a<=0)continue;const sg=s.t==='交差点',bu=s.t==='バス停',my=s.t===MY,lo=sg||bu||my,H=(s.t==='駅'?36:32)*k*z,on=p[0]>0&&p[0]<w;
  // 開くのは、選んだ場所、近い場所と、見えている中でいちばん手前の駅
  const od=(lo?130:s.t==='駅'?420:s.n==='東京スカイツリー'?6000:330)*(s.op1?1.12:1),want=s===sel||no<(phone?5:12)&&(d<od||s.t==='駅'&&!st0&&on&&d<1300);s.op1=want;s.o=s.o===undefined||calm?+want:s.o+(want-s.o)*.16;const o=s.o<.03?0:s.o>.97?1:s.o,lb=o?label(s,k):null,q1=lb?H/lb.F:0;c.save();c.globalAlpha=a;c.lineCap=c.lineJoin='round';const ph=H*1.75,pw=o?mix(ph,lb.c.width*q1+ph*1.3,o):ph;
  const y=lo&&s!==sel?p[1]:Math.min(Math.max(p[1],ph+top),b[1]-40*k);if(lo&&s!==sel&&y<ph+top||p[0]<-pw||p[0]>w+pw||used.some(o=>Math.abs(o[0]-p[0])<(o[2]+pw)/2+8*k&&Math.abs(o[1]-y+ph/2)<(o[3]+ph)/2+4*k)){c.restore();continue}used.push([p[0],y-ph/2,pw,ph]);if(want)no++;if(s.t==='駅'&&on)st0=true;hits.push([s,p[0],y-ph/2,pw,ph]);if(!sg&&b[1]>y){c.beginPath();c.moveTo(p[0],y);c.lineTo(p[0],b[1]);c.strokeStyle='#ffffffe6';c.lineWidth=2.6*k*z;c.stroke()}
  c.translate(Math.round(p[0]),Math.round(y-ph/2));const X=pw/2,Y=ph/2,pill=g=>{c.beginPath();c.arc(-X+Y,0,Y+g,Math.PI/2,Math.PI*1.5);c.arc(X-Y,0,Y+g,-Math.PI/2,Math.PI/2);c.closePath()};if(s===sel){pill(5*k);c.fillStyle='#1463d6';c.fill()}pill(0);c.fillStyle='#fff';c.fill();
  if(o){c.save();pill(0);c.clip();c.globalAlpha=a*ss(.3,.9,o);c.drawImage(lb.c,-X+ph*.98,-lb.c.height*q1/2,lb.c.width*q1,lb.c.height*q1);c.restore()}c.translate(-X+Y,0);icon(c,s,Y*.82);c.restore()}

 if(now&&photo&&wx.fall&&!calm&&mode!=='title'){const sn=wx.fall===2,n=sn?70:90;c.lineWidth=(sn?0:1.3)*k*1.6;c.strokeStyle='#ffffff55';c.fillStyle='#ffffffb0';c.beginPath();for(let i=0;i<n;i++){const a=(i*.61803)%1,v=sn?.10+.08*a:1.3+.6*a,x=((i*.7548+(sn?Math.sin(T*.7+i)*.02:T*.05))%1)*w,y=((i*.5698+T*v)%1)*h;if(sn){c.moveTo(x,y);c.arc(x,y,(1.5+2*a)*k*1.6,0,7)}else{c.moveTo(x,y);c.lineTo(x+4*k,y+(26+26*a)*k*1.6)}}sn?c.fill():c.stroke()}
 if(mode!=='move'){const p=pr(pos),cyc=Math.sin(flap),gl=boost||K.ShiftLeft||pitch<-.12;const sit=perch===2,fl=gl?.35+.05*Math.sin(T*6):cyc*.75+.12,s=1.12*k,a=[c,p[0],p[1]-(sit?30*k:0),s,sit?'side':'back',1,fl,sit?0:-roll*1.35,T,sit];setInk(PC,true);gull(...a);setInk(PC,false);gull(...a)}};

// ---- 画面の部品
let sayT=0;const say=(s,t=3.2)=>{clearTimeout(sayT);const e=$('say');if(e.textContent!==s)e.textContent=s;e.classList.add('on');sayT=setTimeout(()=>e.classList.remove('on'),t*1000)};
$('unseen').onclick=()=>{been.clear();beenShow();try{localStorage.removeItem('flybeen')}catch{}if(!$('map').hidden)list()};beenShow();
const press=()=>document.querySelectorAll('#st button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s==style));
const setStyle=async n=>{if(mode==='move'||n===style)return;
 if((n===4)!==photo){const back=mode;mode='move';$('veil').classList.add('on');$('veil').firstElementChild.textContent=n===4?'元の色へ':'版画の色へ';await new Promise(r=>setTimeout(r,calm?0:380));try{await usePhoto(n===4);style=n;if(n<4){U.la.value=U.lb.value=n;U.wr.value=1e6}
  const t0=performance.now();while(stream()>0&&performance.now()-t0<9000)await new Promise(r=>setTimeout(r,80))}catch(e){console.warn(e);say('写真を読み込めなかった。もう一度押してみて')}press();mode=back;$('veil').classList.remove('on');return}
 U.la.value=style;U.lb.value=n;U.wr.value=0;style=n;press()};
const cT=PK.map(()=>new THREE.Color());const palStep=dt=>PK.forEach((k,i)=>{cT[i].set(PAL[style][i]);pal['p_'+k].value.lerp(cT[i],1-Math.exp(-dt*5));PC[k]=PAL[style][i]});
const start=quiet=>{if(mode!=='title')return;mark('飛行');mode='fly';document.body.classList.add('fly');$('cr').classList.remove('gl');$('opt').append($('cr'));if(quiet===true)return;audio();say(phone?'指でなぞって向きを変える。看板も押せる':'ドラッグか矢印キーで向きを変える。看板も押せる',5)};
// とまる屋上を選ぶ: 前方の、まわりも平らで高いところ
const cellTop=(i,j)=>{const x=(i+.5)*6,z=(j+.5)*6,cx=Math.floor(x/I.cell),cz=Math.floor(z/I.cell),c=chunks.get(cx+','+cz);return c?.top?c.top[Math.floor((x-cx*I.cell)/6)+HC*Math.floor((z-cz*I.cell)/6)]/10:0};
const roost=()=>{const ax=pos.x+Math.sin(yaw)*55,az=pos.z-Math.cos(yaw)*55,ci=Math.floor(ax/6),cj=Math.floor(az/6);let best=-1e9,b=null;for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){const h=cellTop(ci+i,cj+j);if(!h||h>pos.y+15)continue;let ok=true;for(let n=0;n<9&&ok;n++)ok=Math.abs(cellTop(ci+i+n%3-1,cj+j+(n/3|0)-1)-h)<.5;if(!ok)continue;const v=h-Math.hypot(i,j)*1.2;if(v>best){best=v;b=[(ci+i+.5)*6,(cj+j+.5)*6]}}b=b||[ax,az];const d=Math.hypot(b[0]-pos.x,b[1]-pos.z);return {a:pos.clone(),x:b[0],z:b[1],u:0,t:Math.max(d/13,2)}};let ro=null;
const land=()=>{if(mode!=='fly')return;if(perch===2){perch=0;pitch=.4;spd=6;pos.y+=4;$('land').lastElementChild.textContent='とまる'}else{perch=perch?0:1;if(perch)ro=roost();$('land').lastElementChild.textContent=perch?'飛び立つ':'とまる'}};
const optShow=v=>{if(v&&peek){peek=false;dock()}$('opt').hidden=!v;$('set').setAttribute('aria-expanded',v)};$('set').onclick=()=>optShow($('opt').hidden);ov.addEventListener('pointerdown',()=>optShow(false));$('go').onclick=start;$('land').onclick=land;
document.querySelectorAll('#st button').forEach(b=>b.onclick=()=>setStyle(+b.dataset.s));
$('snd').onclick=e=>{const b=e.target.closest('button');if(!b)return;const was=snd;snd=b.dataset.a;sound=!!snd;try{localStorage.setItem('flysnd',snd)}catch{}if(ac&&was!==snd){route();ac.suspend().then(()=>ac.resume()).catch(()=>{})}if(snd==='tv')say('画面ミラーリング用。消音モードでは鳴らない',5);if(gain)gain.gain.setTargetAtTime(sound?.8:0,ac.currentTime,.05);if(sound&&mode==='fly')audio();sndPress()};$('song').onclick=e=>{const b=e.target.closest('button');if(!b)return;song=b.dataset.b;tries=0;try{localStorage.setItem('flytune',song)}catch{}songPress();if(!sound)$('snd').firstElementChild.click();else audio()};songPress();$('sndtv').hidden=!navigator.audioSession;sndPress();
const bb=$('boost');for(const e of['pointerdown'])bb.addEventListener(e,x=>{boost=true;bb.setPointerCapture(x.pointerId)});for(const e of['pointerup','pointercancel','lostpointercapture'])bb.addEventListener(e,()=>boost=false);
// 看板を押したら、その場所を選ぶ（指で押せるよう、44px四方より小さくしない）
const tap=(x,y)=>{const q=ov.width/innerWidth;let b=null,bd=1e9;for(const [s,X,Y,w,h] of hits){const dx=Math.abs(x-X/q),dy=Math.abs(y-Y/q);if(dx<Math.max(w/q/2,22)+4&&dy<Math.max(h/q/2,22)&&dx+dy*3<bd){bd=dx+dy*3;b=s}}if(b)select(b)};
ov.addEventListener('pointerdown',e=>{if(mode!=='fly')return;Object.assign(stick,{on:true,x:0,y:0,X:e.clientX,Y:e.clientY,id:e.pointerId,t0:performance.now(),mv:0});ov.setPointerCapture(e.pointerId);const k=$('stick');k.style.left=e.clientX+'px';k.style.top=e.clientY+'px';k.classList.add('on')});
ov.addEventListener('pointermove',e=>{if(!stick.on||e.pointerId!==stick.id)return;stick.mv=Math.max(stick.mv,Math.hypot(e.clientX-stick.X,e.clientY-stick.Y));stick.x=clamp((e.clientX-stick.X)/80,-1,1);stick.y=clamp(-(e.clientY-stick.Y)/80,-1,1);$('stick').firstElementChild.style.transform=`translate(${stick.x*34}px,${-stick.y*34}px)`});
for(const e of['pointerup','pointercancel'])ov.addEventListener(e,x=>{if(x.pointerId===stick.id){if(stick.on&&e==='pointerup'&&stick.mv<9&&performance.now()-stick.t0<400)tap(x.clientX,x.clientY);stick.on=false;$('stick').classList.remove('on');$('stick').firstElementChild.style.transform=''}});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.target.tagName==='INPUT'&&e.code!=='Escape')return;if(e.code==='Escape'&&$('opt').hidden){if(!$('map').hidden){panel(false);$('dest').focus()}else if(sel)select(null)}if(e.code==='Escape'&&!$('opt').hidden){optShow(false);$('set').focus()}K[e.code]=true;if(/^Arrow|Space/.test(e.code)&&!(e.code==='Space'&&e.target.tagName==='BUTTON'))e.preventDefault();if(e.repeat)return;if(e.code==='Space'&&e.target.tagName!=='BUTTON')mode==='title'?start():land();if(e.code==='KeyM'&&mode!=='title')openAs(false);if(/^Digit[1234]$/.test(e.code))setStyle([4,1,2,3][e.code[5]-1])});
addEventListener('keyup',e=>K[e.code]=false);addEventListener('blur',()=>{for(const k in K)K[k]=false;boost=false;stick.on=false;$('stick').classList.remove('on')});
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){stale=true;ac.suspend().catch(()=>{})}else if(mode!=='title'){ac.resume().catch(()=>{});setTimeout(()=>{if(stale&&sound&&!document.hidden&&ac.state!=='running')say('画面を触ると、音が戻る',4)},900)}});
// 着信や出力先の切り替えで音が止まったら、次に触ったとき鳴らし直す
addEventListener('pointerup',()=>{if(!sound||mode!=='fly'||!ac)return;if(stale)renew();else if(ac.state!=='running'||cur!==song)audio()},true);
// 地図
const mc=$('mc'),m2=mc.getContext('2d');mc.width=PW;mc.height=PH;
const drawMap=()=>{
 if(base)m2.drawImage(base,0,0);const d=m2.getImageData(0,0,PW,PH),a=d.data;for(let i=0;i<a.length;i+=4)if(pm[i>>2]<90)for(let c=0;c<3;c++)a[i+c]=a[i+c]*.32+[250,249,246][c]*.68;m2.putImageData(d,0,0);
 };
const panel=v=>{if(v&&mode==='title')return;$('map').hidden=!v;$('dest').setAttribute('aria-expanded',v&&kind!=='近く');$('near').setAttribute('aria-expanded',v&&kind==='近く');document.body.classList.toggle('sheet',v);if(innerWidth<=640)size();if(v){list();view(vw)}};
let vw='list',drawn=false;const view=async v=>{vw=v;for(const b of $('vw').children)b.setAttribute('aria-pressed',b.dataset.v===v);$('list').hidden=v==='map';$('mw').hidden=v!=='map';if(v!=='map')return;meAt();if(!drawn){drawn=true;if(!base)try{const m=await createImageBitmap(await(await fetch(`d/far${half}.webp`)).blob());toMap(m);m.close()}catch(e){console.warn(e)}drawMap()}const b=$('bd'),s=sel||pos;b.scrollTop=$('mw').offsetTop-b.offsetTop+(s.z-A[1])/(A[3]-A[1])*mc.clientHeight-b.clientHeight/2};
const meAt=()=>{const e=$('me').style;e.left=(pos.x-A[0])/(A[2]-A[0])*100+'%';e.top=(pos.z-A[1])/(A[3]-A[1])*100+'%';e.transform=`rotate(${yaw}rad)`};
let last0='駅';const openAs=near=>{const on=!$('map').hidden&&near===(kind==='近く');if(on)return panel(false);if(kind!=='近く')last0=kind;kind=near?'近く':last0;$('q').value='';panel(true)};$('dest').onclick=()=>openAs(false);$('near').onclick=()=>openAs(true);$('close').onclick=()=>{panel(false);$('dest').focus()};$('vw').onclick=e=>{const b=e.target.closest('button');if(b)view(b.dataset.v)};
// iPhoneのキーボードが出ている間は、一覧をその上に置く
{const v=window.visualViewport;if(v){const f=()=>{const k=Math.max(0,innerHeight-v.height-v.offsetTop),on=k>100;document.body.classList.toggle('kb',on);document.body.style.setProperty('--kb',(on?k:0)+'px');document.body.style.setProperty('--vh',v.height+'px')};v.addEventListener('resize',f);v.addEventListener('scroll',f)}}
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);const KIND=['近く','駅','バス停','交差点','おすすめ','寺社','公園・水辺','建物','美術館・博物館','店・市場','劇場・競技場'];let kind='駅',shown=[];
const list=()=>{const q=$('q').value.trim();$('mine').hidden=!!q||kind!==MY;const f=(s,c)=>c==='近く'?s.far>0&&Math.hypot(s.x-pos.x,s.z-pos.z)<500:c==='おすすめ'?SP.includes(s):s.t===c;$('kinds').innerHTML=(PL.some(s=>s.t===MY)?[...KIND.slice(0,2),MY,...KIND.slice(2)]:[...KIND,MY]).map(c=>`<button data-k="${c}" aria-pressed="${!q&&c===kind}">${c}</button>`).join('');shown=PL.filter(s=>q?(s.n+s.w).includes(q):f(s,kind)).map(s=>[Math.hypot(s.x-pos.x,s.z-pos.z),s]);const o=s=>q?(s.n.startsWith(q)?0:4)+(s.t==='駅'?0:s.t==='バス停'?2:1):0;shown.sort((a,b)=>o(a[1])-o(b[1])||a[0]-b[0]);const all=shown.length;shown=shown.slice(0,q||kind==='近く'?60:120);
 $('list').innerHTML=shown.map(([d,s],i)=>`<button data-i="${i}" aria-pressed="${s===sel}"><img alt="" src="${badge(s)}"><span><b>${esc(s.n)}</b><small>${been.has(id(s))?'寄った　':''}${(q||kind==='近く')&&s.t!=='駅'&&s.t!=='おすすめ'?s.t+'　':''}${esc(s.op||s.w)}</small></span><i>${d<950?Math.max(10,Math.round(d/10)*10)+'m':(d/1000).toFixed(1)+'km'}</i></button>`).join('')||(kind===MY&&!q?'':kind==='近く'&&!q?'<p>500m以内に場所がない。</p>':'<p>見つからない。別の言葉で探してみて。</p>');
 $('pins').innerHTML=shown.map(([,s])=>`<i${s===sel?' class="on"':''} style="left:${(s.x-A[0])/(A[2]-A[0])*100}%;top:${(s.z-A[1])/(A[3]-A[1])*100}%"></i>`).join('')};
const far2=d=>d<950?Math.max(10,Math.round(d/10)*10)+'m':(d/1000).toFixed(1)+'km';
const mark2=()=>{if($('map').hidden)return;[...$('list').children].forEach((b,i)=>b.dataset.i&&b.setAttribute('aria-pressed',shown[i][1]===sel));const P=$('pins');[...P.children].forEach((e,i)=>e.classList.toggle('on',shown[i]?.[1]===sel));P.querySelector('.pt')?.remove();if(sel&&!shown.some(q=>q[1]===sel)){const e=document.createElement('i');e.className='on pt';e.style.left=(sel.x-A[0])/(A[2]-A[0])*100+'%';e.style.top=(sel.z-A[1])/(A[3]-A[1])*100+'%';P.append(e)}};
const select=s=>{if(going&&going!==s){going=null;way=null}sel=s;came=false;dock();mark2()};
// 場所の札。選んだ場所か、なければ今いる場所
let peek=false;const dock=()=>{if(sel)peek=false;const o=sel||pos,d=sel?Math.hypot(sel.x-pos.x,sel.z-pos.z):0;if(sel&&mode!=='move'){if(d<160)came=true;else if(came&&d>420)return select(null)}const D=$('dock');D.classList.toggle('sel',!!sel||peek);$('nm').setAttribute('aria-expanded',!!sel||peek);document.body.classList.toggle('has',!!sel);const set=(e,t)=>{if($(e).textContent!==t)$(e).textContent=t};set('where',sel?sel.n:where);set('sub',going?'向かっている　あと'+far2(d):sel?[sel.pt?'':sel.t==='おすすめ'?sel.w:sel.t,sel.t==='おすすめ'||sel.pt?'':sel.op||sel.w,d<160?'いまここ':far2(d)].filter(Boolean).join('　'):'いまここ');$('go2').hidden=!sel||d<160&&!going;set('go2',going?'すぐ着く':'行く');$('un').hidden=!sel&&!peek;
 const x=sel?sel.x:pos.x+Math.sin(yaw)*12,z=sel?sel.z:pos.z-Math.cos(yaw)*12;$('sv').href=`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${(35.6880-z/KZ).toFixed(6)},${(139.7985+x/KX).toFixed(6)}&heading=${Math.round(((yaw*180/Math.PI)%360+360)%360)}`;
 $('shop').hidden=!sel?.u;if(sel?.u)$('shop').href=sel.u;let tv=null,td=700;for(const s of SP)if(TV[s.n]){const e=Math.hypot(s.x-o.x,s.z-o.z);if(e<td){td=e;tv=s}}$('tv').hidden=!tv;if(tv){$('tv').href='../?v='+TV[tv.n];$('tv').setAttribute('aria-label',tv.n+'の動画。テレビにも映せる')}};
// 自分の表（CSV）。この端末の中だけに置き、どこへも送らない。列は 店名か名称、緯度、経度。あれば ジャンルかカテゴリ、最寄駅、URL
const csv=t=>{const R=[[]];let c='',q=false;t=t.replace(/^\uFEFF/,'');for(let i=0;i<t.length;i++){const a=t[i];if(q){if(a==='"'){if(t[i+1]==='"'){c+=a;i++}else q=false}else c+=a}else if(a==='"')q=true;else if(a===','){R.at(-1).push(c);c=''}else if(a==='\n'){R.at(-1).push(c.replace(/\r$/,''));c='';R.push([])}else c+=a}R.at(-1).push(c);return R.filter(r=>r.length>1)};
const mine=t=>{const R=csv(t),h=R.shift()||[],at=e=>h.findIndex(k=>e.test(k)),I=[/^(店名|名称|名前|交差点名)/,/緯度/,/経度/,/^(ジャンル|カテゴリ)/,/最寄駅/,/URL/i].map(at);if(I[0]<0||I[1]<0||I[2]<0)return -1;const n=new Map(),L=[];for(const r of R){const [nm,la,lo,g,st,u]=I.map(i=>i<0?'':(r[i]||'').trim()),x=(+lo-139.7985)*KX,z=-(+la-35.6880)*KZ;if(!nm||!la||!lo||!(x>A[0]+200&&x<A[2]-200&&z>A[1]+200&&z<A[3]-200))continue;const k=la+lo,up=n.get(k)||0;n.set(k,up+1);L.push({n:nm.slice(0,40),w:g.slice(0,20),op:[g,st].filter(Boolean).join('　').slice(0,40),x,z,t:MY,p:1.1,far:220,up,u:/^https:\/\//.test(u)?u:''})}
 PL=PL.filter(s=>s.t!==MY);PL.push(...L);$('mydel').hidden=!L.length;return L.length};
placesReady.then(()=>{try{const t=localStorage.getItem('flymy');if(t){mine(t);list()}}catch{}});
$('my').onchange=async e=>{const f=e.target.files[0];if(!f)return;const o=$('mymsg');if(f.size>4e6){o.textContent='ファイルが大きすぎる（4MBまで）。';return}const t=await f.text();e.target.value='';const n=mine(t);if(n<0){o.textContent='「店名」「緯度」「経度」の列が見つからない。';return}if(!n){o.textContent='この街の範囲に入る場所がなかった。';list();return}let ok=true;try{localStorage.setItem('flymy',t)}catch{ok=false}kind=MY;$('q').value='';list();o.textContent=`${n}件を読み込んだ。${ok?'この端末にだけ保存した。':'保存できなかったので、次に開くときは読み込み直して。'}`;say(o.textContent);$('kinds').scrollLeft=0};
$('mydel').onclick=()=>{if(sel?.t===MY)select(null);try{localStorage.removeItem('flymy')}catch{}PL=PL.filter(s=>s.t!==MY);$('mydel').hidden=true;$('mymsg').textContent='この端末から消した。';list()};
$('kinds').onclick=e=>{const b=e.target.closest('button');if(b){kind=b.dataset.k;$('q').value='';list();$('dest').setAttribute('aria-expanded',kind!=='近く');$('near').setAttribute('aria-expanded',kind==='近く');if(vw==='list')$('bd').scrollTop=0}};$('q').oninput=()=>{list();$('bd').scrollTop=0};
$('go2').onclick=()=>{if(!sel||mode==='move')return;perch=0;$('land').lastElementChild.textContent='とまる';if(innerWidth<=640)panel(false);const d=Math.hypot(sel.x-pos.x,sel.z-pos.z);if(!going&&d<650&&!(sel.y>30))goTo(sel);else{going=null;travel(sel)}dock()};$('un').onclick=()=>{peek=false;select(null);dock()};$('nm').onclick=()=>{if(sel||mode==='move')return;peek=!peek;optShow(false);dock()};ov.addEventListener('pointerdown',()=>{if(peek){peek=false;dock()}});
$('list').onclick=e=>{const b=e.target.closest('button');if(b)select(shown[+b.dataset.i][1])};
mc.onclick=e=>{const r=mc.getBoundingClientRect(),x=A[0]+(e.clientX-r.left)/r.width*(A[2]-A[0]),z=A[1]+(e.clientY-r.top)/r.height*(A[3]-A[1]);let b=null,bd=16/r.width*(A[2]-A[0]);for(const [,s] of shown){const d=Math.hypot(s.x-x,s.z-z);if(d<bd){bd=d;b=s}}select(b||{n:'地図の場所',w:'',t:'地点',pt:1,x,z,y:16,p:.1,far:0})};

// ---- 回す
// テレビへ送れる動画がある場所（docs/tv）
// ---- いまの空: 太陽の高さは計算、雲と雨はOpen-Meteo（場所は永代橋のあたりで固定。使う人の位置は送らない）。取れなければ時刻だけ
let now=false,skyAt=0,wx={cloud:0,fall:0,t:''};
const sun=(t=new Date())=>{const r=Math.PI/180,n=t/864e5+2440587.5-2451545,L=280.46+.9856474*n,g=(357.528+.9856003*n)*r,l=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*r,e=23.439*r,de=Math.asin(Math.sin(e)*Math.sin(l)),ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),H=((280.46062+360.98564737*n+139.7985)*r-ra),f=35.688*r;return {alt:Math.asin(Math.sin(f)*Math.sin(de)+Math.cos(f)*Math.cos(de)*Math.cos(H))/r,e:-Math.cos(de)*Math.sin(H),n:Math.sin(de)*Math.cos(f)-Math.cos(de)*Math.cos(H)*Math.sin(f)}};
const SKY=[[-14,[.008,.014,.036],[.035,.045,.085],[.15,.18,.29],[0,0,0],1],[-7,[.02,.04,.11],[.12,.11,.17],[.19,.21,.32],[.20,.07,.03],1],[-2,[.07,.13,.29],[.42,.31,.31],[.36,.34,.42],[.75,.27,.08],.7],[5,[.10,.23,.50],[.72,.62,.54],[.80,.69,.60],[.60,.28,.08],.12],[16,[.13,.34,.66],[.71,.80,.86],[1,1,1],[0,0,0],0]];
const paint=(at)=>{skyAt=performance.now();if(!now){U.skT.value.set(.13,.34,.66);U.skH.value.set(.71,.80,.86);U.lgt.value.set(1,1,1);U.glo.value.set(0,0,0);U.ngt.value=0;skyC='#95b3d9';dress();return}
 const s=sun(at),a=clamp(s.alt,-14,16);let i=0;while(i<3&&a>SKY[i+1][0])i++;const A0=SKY[i],B0=SKY[i+1],t=(a-A0[0])/(B0[0]-A0[0]),m=k=>A0[k].map((v,j)=>mix(v,B0[k][j],t)),[T0,H0,L0,G0]=[1,2,3,4].map(m),c=wx.cloud,lu=v=>v[0]*.25+v[1]*.6+v[2]*.15,gr=(v,q,b)=>{const y=lu(v)*b;return v.map(x=>mix(x,y,q))},hl=Math.hypot(s.e,s.n)||1;
 U.skT.value.set(...gr(T0.map((x,j)=>mix(x,H0[j],c*.75)),c*.8,.95));U.skH.value.set(...gr(H0,c*.8,1-.12*c));U.lgt.value.set(...gr(L0,c*.35,1).map(x=>x*(1-.20*c)));U.glo.value.set(...G0.map(x=>x*(1-.85*c)));U.sdir.value.set(s.e/hl,-s.n/hl);U.ngt.value=mix(A0[5],B0[5],t);
 const e=1-Math.exp(-.3*3.2),v=[0,1,2].map(j=>['x','y','z'].map(k=>mix(U.skH.value[k],U.skT.value[k],e))[j]);skyC='#'+v.map(x=>Math.round(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('');dress()};
const WX=n=>n<=1?'晴れ':n===2?'晴れときどきくもり':n===3?'くもり':n<50?'霧':n<70||n>=80&&n<83||n>=95?'雨':'雪';
const weather=async()=>{try{const j=await(await fetch('https://api.open-meteo.com/v1/forecast?latitude=35.68&longitude=139.79&current=temperature_2m,weather_code,cloud_cover&timezone=Asia%2FTokyo',{signal:AbortSignal.timeout(2500),referrerPolicy:'no-referrer'})).json(),c=j.current,t=WX(c.weather_code);if(c.weather_code===undefined)throw Error('空');wx={cloud:clamp(c.cloud_cover/100,0,1),fall:t==='雨'?1:t==='雪'?2:0,t:`${t}　${Math.round(c.temperature_2m)}℃`}}catch(e){console.info('天気なし',e.message);wx={cloud:0,fall:0,t:''}}};
const nowPress=()=>document.querySelectorAll('#skyb button').forEach(b=>b.setAttribute('aria-pressed',!!b.dataset.n===now));
const setNow=async v=>{now=v;nowPress();paint();if(v){await weather();if(now)paint()}};
const clock=()=>new Date().toLocaleTimeString('ja-JP',{timeZone:'Asia/Tokyo',hour:'numeric',minute:'2-digit'});
document.querySelectorAll('#skyb button').forEach(b=>b.onclick=async()=>{await setNow(!!b.dataset.n);if(now&&!photo)say('空が変わるのは「元の色」のとき');else if(now)say(`いま${clock()}${wx.t?'　'+wx.t:''}`)});
// ---- 今日の一か所: 日付で決まる。まだ寄っていない場所から、最寄り駅との間が歩いて10分までのもの
let day=null,tour=null;const dayPick=()=>{const d=new Date(Date.now()+324e5).toISOString().slice(0,10),St=PL.filter(s=>s.t==='駅'),own=PL.some(s=>s.t===MY),near1=s=>{let b=null,m=1e9;for(const t of St){const e=Math.hypot(t.x-s.x,t.z-s.z);if(e<m){m=e;b=t}}return [b,m]};
 const L=PL.filter(s=>own?s.t===MY:!/^(駅|バス停|交差点|おすすめ)$/.test(s.t)).map(s=>[s,...near1(s)]).filter(a=>a[1]&&a[2]>170&&a[2]<650);if(!L.length)return null;
 const good=([s,t])=>!PI||[s,t].every(o=>PI.some(p=>Math.hypot(p[0]-o.x,p[1]-o.z)-p[2]<60)); // 壁の写真がある街を先に出す
 let old=null;try{old=JSON.parse(localStorage.getItem('flyday'))}catch{}if(old?.d===d&&old.own===own){const a=L.find(a=>id(a[0])===old.id);if(a)return a}
 const F=L.filter(a=>!been.has(id(a[0]))),C=([F.filter(good),F,L.filter(good)].find(l=>l.length)||L).sort((a,b)=>id(a[0])<id(b[0])?-1:1);let h=2166136261;for(const c of d)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;const a=C[(h>>>0)%C.length];try{localStorage.setItem('flyday',JSON.stringify({d,own,id:id(a[0])}))}catch{}return a};
const dayShow=()=>{if(q.has('rec')||safe>1)return;day=dayPick();$('today').hidden=!day;$('go').classList.toggle('sub',!!day);$('go').textContent=day?'自由に飛ぶ':'飛ぶ';if(!day)return;const [s,st,m]=day;$('tn').textContent=s.n;$('ts').textContent=`${s.t===MY?s.w||'自分の表':s.w}　${st.n}から${far2(m)}`;$('goT').textContent=been.has(id(s))?'もう一度見に行く':'見に行く'};
const arrive=s=>{if(tour!==s)return;tour=null;say('着いた。あしたは別の場所が出る',5)};
$('goT').onclick=async()=>{if(mode!=='title'||!day)return;const [s,st]=day,w=setNow(true);now=false;paint();start();tour=s;const go=()=>{now=true;nowPress();paint()};await Promise.race([w,new Promise(r=>setTimeout(r,900))]);
 await travel({n:st.n,x:st.x,z:st.z,d:0,y:16,h:Math.atan2(s.x-st.x,-(s.z-st.z))*180/Math.PI,v:`${st.n}から${s.n}へ`,on:go});heading=null;select(s);if(photo)say(`いま${clock()}${wx.t?'　'+wx.t:''}`,4);goTo(s);dock()};
addEventListener('visibilitychange',()=>{if(!document.hidden&&mode==='title'&&!$('today').hidden)dayShow()});
const TV={新川:'shinkawa',永代橋:'eitaibashi',茅場町:'kayabacho',日本橋:'nihonbashi',八丁堀:'hatchobori',八重洲:'yaesu',丸の内:'marunouchi',浅草寺:'asakusa'};
let ema=16,cnt=0,sum=0,sn=0,prev=0,turn=0,stuck=0,hold=0,lastT=0,where='';
let lift=0;const render=()=>{U.gz.value.set(pos.x,pos.z);U.bt.value=beat();U.tm.value=T;U.fd.value=1.18/far;cam.position.copy(camP);cam.fov=(innerWidth<innerHeight?66:50)+ss(8,22,spd)*8;{/* 下に札が出ているときや、操作欄の後ろまで描くときは、絵を少し上へ寄せて、ぶらりん鳥が隠れないようにする */const tall=innerWidth<innerHeight&&!document.body.classList.contains('sheet'),t=tall?under()*.5+($('dock').classList.contains('sel')||!$('opt').hidden?80:0):0;lift+=(t-lift)*(calm?1:.12);if(Math.abs(t-lift)<.5)lift=t;const vh=viewH()+(viewH()<innerHeight?34:under());if(lift)cam.setViewOffset(innerWidth,vh,0,lift,innerWidth,vh);else if(cam.view)cam.clearViewOffset()}cam.updateProjectionMatrix();cam.lookAt(camL);cam.rotateZ(roll*(calm?0:-.55)*-1);cam.updateMatrixWorld();sky.position.copy(camP);lod();cullTiles();
 if(phone&&photo){R.setRenderTarget(null);R.render(S,cam);draw();return}
 im.uniforms.bs.value=calm?1:Math.floor(T*6)%3;R.setRenderTarget(rt);R.render(S,cam);R.setRenderTarget(null);R.render(qs,qc);draw()};
const LOW=phone?.55:.6,NEAR=phone?Math.min(far,800):1900;
const tune=ms=>{if(q.has('fix')||hold-->0)return;if(ms<(phone?40:20.5)){prev=0;return}
 if(prev&&ms>prev*.93){if(++stuck>=3){qual=Math.min(1,qual/.85**1.5);size();hold=1e9;return}}else stuck=0;
 prev=ms;const big=ms>(phone?55:30)?.78:.87,a=qual>LOW,b=far>NEAR;if(!a&&!b)return;if(a&&(turn++%2===0||!b)){qual=Math.max(LOW,qual*big);size()}else far=Math.max(NEAR,far*big);hold=1};
// スマホは1秒30コマにそろえる
const tick=ts=>{if(phone&&ts-last<30){requestAnimationFrame(tick);return}live=true;const dt=Math.min((ts-last)/1000||.016,.05);const raw=ts-last;last=ts;if(!document.hidden){T+=dt;flap+=dt*(8.2+4*Math.max(pitch,0)*2);if(mode!=='move')step(dt);palStep(dt);if(U.wr.value<1e5){U.wr.value+=dt*(260+U.wr.value*2.2);if(U.wr.value>9000){U.wr.value=1e6;U.la.value=U.lb.value}}
  render();
  settle();if(raw<250&&mode!=='move'){ema+=(raw-ema)*.05;sum+=raw;if(++sn>=45){tune(sum/sn);sum=sn=0}}
  if(ts-lastT>400){lastT=ts;stream();if(now&&ts-skyAt>30000)paint();let x=null,xd=70;for(const s of PL)if(s.t==='交差点'||s.t==='バス停'){const d=Math.hypot(s.x-pos.x,s.z-pos.z)*(s.t==='バス停'?1.4:1);if(d<xd){xd=d;x=s}}let b=null,bd=1e9,bs=1e9;for(const s of PL)if(s.t!=='交差点'&&s.t!=='バス停'&&s.t!==MY){const d=Math.hypot(s.x-pos.x,s.z-pos.z);if(d>250&&s.p>=1)continue;if(d*s.p<bs){bs=d*s.p;bd=d;b=s}}if(heading&&mode!=='move'){const d=Math.hypot(heading.x-pos.x,heading.z-pos.z);if(d<120||d>560)heading=null;else{b=heading;bd=0}}const t=x&&!heading?`${x.n} ${x.t}`:bd<500?(b.t==='駅'?b.n:`${b.w} ${b.n}`):`${b.n}から${(bd/1000).toFixed(1)}km`;where=t;dock();visit();if(!$('map').hidden&&vw==='map')meAt()}}
 if(!gone)requestAnimationFrame(tick)};
addEventListener('resize',size);size();
if(back){goto(back.x,back.z,0,back.y,back.h);cruise=back.y}else{goto(START.x,START.z,START.d,START.y,START.h);cruise=START.y}
if(style===4){try{await usePhoto(true)}catch(e){console.warn(e);style=1}press()}
{const n0=Math.max(stream(),1);let n;const t0=performance.now();while((n=stream())>0&&performance.now()-t0<30000){$('load').textContent=`街を読み込み中 ${n0-n}／${n0}`;await new Promise(r=>setTimeout(r,100))}}
$('load').hidden=true;$('go').hidden=false;await Promise.race([placesReady,new Promise(r=>setTimeout(r,4000))]).catch(()=>{});dayShow();bgm(song).catch(()=>{});
// 描画が落ちたら、すぐ読み直すと落ちる回数が重なってSafariがページごと閉じる。少し待ってから一段軽くして続ける
let gone=false;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!phone||gone)return;gone=true;mark('描画が止まった');const n=(Date.now()-(+rec('lt')||0)<12e4?+rec('ln')||0:0)+1;rec('lt',Date.now());rec('ln',n);mode='move';$('veil').classList.add('on');
 if(n>3){$('veil').firstElementChild.innerHTML='この端末では続けられなかった<br><a class="b" href="../">動画を見る</a>';rec('on','0');return}
 $('veil').firstElementChild.textContent='ちょっと待って';setTimeout(()=>{lost=true;location.reload()},n>1?16000:2500)});
note=()=>`${photo?'元の色':['','刷る','跳ねる','柄'][style]} ${where} 距離${far|0} 画質${qual.toFixed(2)} 街${chunks.size} 壁${tiles.size} ${ema.toFixed(0)}ms`;mark('表題');
where3=()=>mode==='fly'?{now,t:Date.now(),x:pos.x,z:pos.z,y:Math.max(12,pos.y-Math.max(ground(pos.x,pos.z),0)),h:yaw*180/Math.PI,s:style}:null;
if(back){if(back.now)setNow(true);start(true);addEventListener('pointerup',()=>audio(),{once:true,capture:true})}
window.fly={day:()=>day,setNow,paint,sun,wx:o=>{wx=o},tour:()=>tour,over:()=>over,going:()=>going,been,goTo,sel:()=>sel,hits:()=>hits,PL:()=>PL,placesReady,plan,open,tall,cr:()=>cruise,snd:()=>ac?.state+(src?' 再生中':'')+' '+cur+'/'+song,tiles,walls,PI:()=>PI,safe,draw,tune,gb,rt,land,U,chunks,print,pal,pos,goto,step,render,setStyle,travel,SP,surf,stream,R,set:(o)=>{if('yaw'in o)yaw=o.yaw;if('T'in o)T=o.T},get:()=>({x:pos.x,z:pos.z,y:pos.y,yaw,pitch,roll,spd,perch,mode,ema,qual,far,ready:ready.length,s:surf(pos.x,pos.z),n:chunks.size,tri:R.info.render.triangles,cy:camP.y,cs:surf(camP.x,camP.z)}),K};
// ?rec: 動画に書き出すとき用。時計を使わず1コマずつ進める（film.js）
if(q.has('rec')){live=true;let n=0;fly.frame=async(dt,x,y,show=true)=>{if(x!==undefined)Object.assign(stick,{on:true,x,y});T+=dt;flap+=dt*(8.2+4*Math.max(pitch,0)*2);step(dt);if(n++%15===0)for(const t0=performance.now();(stream()>0||pb||busy)&&performance.now()-t0<20000;){settle();await new Promise(r=>setTimeout(r,15))}settle();if(show)render()}}
else requestAnimationFrame(t=>{last=t;tick(t)});
