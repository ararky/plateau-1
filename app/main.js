import * as THREE from 'three';
const W=+(new URLSearchParams(location.search).get('w')||1920),H=Math.round(W*9/16);
const meta=await (await fetch('/out/meta.json')).json(),idx=await (await fetch('/out/index.json')).json(),N=meta.N;
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.toneMappingExposure=1.08;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,W/H,4,30000);
const SKY=new THREE.Color(0xbfd3e2);S.fog=new THREE.FogExp2(0xb4defa,0.000135);
const az=THREE.MathUtils.degToRad(272),el=THREE.MathUtils.degToRad(31);
const sunD=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
const sun=new THREE.DirectionalLight(0xffe0b8,4.0);sun.castShadow=true;sun.shadow.mapSize.set(8192,8192);
const SR=1550;Object.assign(sun.shadow.camera,{left:-SR,right:SR,top:SR,bottom:-SR,near:10,far:6000});sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.6;
S.add(sun,sun.target,new THREE.HemisphereLight(0xd3dbe4,0x958c7e,1.75));
// sky
const PK=['ink','paper','b','c','sh','green','water','road','hi','sky','sky2','sun'];
const PALS=[ // 開始秒, 色
[0, '#1d1a24','#f7ecd2','#e9582f','#2f9a93','#6f86a8','#7ea63a','#1c8794','#e0cfa8','#ffb81c','#f3b52f','#f9db8c','#e8432c'],
[18, '#241722','#f9edd3','#f6c23a','#2d7c97','#a0688c','#8aa638','#1b7c93','#e6cda6','#ffb81c','#e84f38','#f79a68','#f9d64e'],
[27, '#14142b','#f5dfae','#ee6a3a','#3f8f9f','#4b4f92','#3f8a62','#1c4f8c','#b9a58f','#ff9d1c','#27306b','#4a4f9a','#fbe9b4'],
[39, '#1d1a24','#f7ecd2','#e9582f','#2f9a93','#6f86a8','#7ea63a','#1c8794','#e0cfa8','#ffb81c','#f3b52f','#f9db8c','#e8432c'],
[48, '#1a2320','#f8edcf','#f08a24','#d8452f','#6b8f9c','#5fa045','#1480a0','#e2d0a4','#ffb81c','#f6cf4a','#fbe7a0','#e8432c'],
[60, '#1b1a2c','#f9eed4','#ee5a30','#23958f','#8c86b4','#86ad48','#1b7f9c','#ecd8ac','#ffb81c','#ef6a4a','#fbd3a0','#fff0b8']];
// 描き方 1:刷られる街 2:跳ねる街 3:柄の街 4:竪川と小名木川で3つに分ける。la→lb を円で切り替える
const lkU={la:{value:1},lb:{value:1},wr:{value:0},pr:{value:0},rf:{value:520},gz:{value:new THREE.Vector2()},bt:{value:0}};
const LG=`uniform float la,lb,wr,pr,rf,bt;uniform vec2 gz;
float look(vec2 p){float s=distance(p,gz)+14.*sin(p.x*.05)+9.*sin(p.y*.07)<wr?lb:la;if(s>3.5)s=p.y<-465.-.055*p.x?1.:p.y<471.-.068*p.x?2.:3.;return s;}
float ring(vec2 p){float d=distance(p,gz),f=fract(bt/1.5-d/420.);return exp(-pow((f-.5)/.13,2.))*(1.-smoothstep(rf,rf+240.,d));}
`;
const pal={};PK.forEach(k=>pal[k]={value:new THREE.Color()});let PC={};
const setPal=T=>{let p=PALS[0];for(const q of PALS)if(T>=q[0]-1e-6)p=q;PK.forEach((k,i)=>{pal[k].value.set(p[i+1]);PC[k]=p[i+1]});S.fog.color.copy(pal.sky2.value)};
const PU='uniform vec3 '+PK.map(k=>'p_'+k).join(',')+';uniform float hs1;\n'+LG+`float dots(float c,float s,float ang){vec2 p=gl_FragCoord.xy/hs1/s;float a=cos(ang),b=sin(ang);p=mat2(a,-b,b,a)*p;vec2 f=fract(p)-.5;float r=sqrt(clamp(c,0.,1.))*.72;return 1.-smoothstep(r-.09,r+.09,length(f));}
float aas(float e,float x){float w=max(fwidth(x),.0001);return smoothstep(e-w,e+w,x);}
float komon(vec2 p,float k){ // 0..1: 江戸の柄を大きく
 vec2 q=p/7.;if(k<1.){vec2 c=step(.5,fract(q*.5));return abs(c.x-c.y);} // 市松
 if(k<2.)return aas(.5,abs(fract(q.x+q.y)-.5)*2.); // 縞
 if(k<3.){vec2 f=fract(q*.9)-.5;return 1.-aas(.30,length(f));} // 豆絞り
 vec2 f=q;float row=floor(f.y*1.4);f.x+=.5*mod(row,2.);vec2 g=vec2(fract(f.x)-.5,fract(f.y*1.4));return aas(.5,fract(length(g*vec2(1.,.72))*3.4));} // 波
float gr(vec3 q){return dot(q,vec3(.3,.6,.1));}
`;
const addPal=s=>{PK.forEach(k=>s.uniforms['p_'+k]=pal[k]);s.uniforms.hs1={value:W/1920};Object.assign(s.uniforms,lkU)};
const skyT={value:0};const sky=new THREE.Mesh(new THREE.SphereGeometry(25000,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms:{s:{value:sunD},tm:skyT,...Object.fromEntries(PK.map(k=>['p_'+k,pal[k]])),hs1:{value:W/1920},...lkU},
vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:PU+`varying vec3 d;uniform vec3 s;uniform float tm;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*ns(p);p=p*2.03+7.1;a*=.5;}return v;}
float n3(vec3 p){float k=floor(p.y),f=p.y-k;f=f*f*(3.-2.*f);return mix(ns(p.xz+k*vec2(37.1,17.7)),ns(p.xz+(k+1.)*vec2(37.1,17.7)),f);}
float bil3(vec3 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*(1.-abs(n3(p)*2.-1.));p=p*2.07+3.7;a*=.5;}return v;}
float bil(vec2 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*(1.-abs(ns(p)*2.-1.));p=p*2.1+3.7;a*=.5;}return v;}
void main(){vec3 n=normalize(d);float h=max(n.y,0.);
 float px=0.;vec3 c=mix(p_sky,p_sky2,dots(smoothstep(.34,.0,h)*.95,13.,.5));
 // 太陽と光の帯（南の正面と、スカイツリーの背後）
 for(int i=0;i<2;i++){vec3 q=i==0?normalize(vec3(.10,.115,1.)):normalize(vec3(.47,.20,-1.));vec3 e1=normalize(cross(q,vec3(0,1,0))),e2=cross(e1,q);float d0=dot(n,q);if(d0>0.){vec2 v=vec2(dot(n,e1),dot(n,e2))/d0;float rr=length(v),an=atan(v.y,v.x)+tm*.02;
  float ray=step(.5,fract(an/6.2832*18.));c=mix(c,mix(c,p_sky2,.55),ray*step(.17,rr)*(1.-smoothstep(.75,.8,rr)));
  c=mix(c,p_sun,1.-smoothstep(.150,.152,rr));c=mix(c,p_sky2,(1.-smoothstep(.003,.005,abs(rr-.172))));}}
 float az=atan(n.x,-n.z),el=atan(n.y,length(n.xz));
 for(int i=0;i<13;i++){float f=float(i),r1=h2(vec2(f,3.1)),r2=h2(vec2(f,7.7)),r3=h2(vec2(f,1.3));float ca=f*.4833+r1*.22+tm*.0016;float da=mod(az-ca+3.14159,6.28318)-3.14159;
  float s=.036+.034*r2;vec2 v=(vec2(da*cos(el),el-(.035+.115*r3)))/s;if(abs(v.x)>2.8||abs(v.y)>2.)continue;
  float d=min(min(length(v-vec2(-1.05,.18))-.52,length(v-vec2(-.28,.52+.15*r1))-.78),min(length(v-vec2(.62,.34))-.62,length(v-vec2(1.32,.10))-.42));d=max(d,-v.y-.22);
  float d2=min(min(length(v-vec2(-1.15,.32))-.52,length(v-vec2(-.38,.70+.15*r1))-.78),min(length(v-vec2(.52,.50))-.62,length(v-vec2(1.24,.24))-.42));
  float aa=.0012/s;vec3 cc=mix(mix(p_paper,p_sh,.42),p_paper,1.-smoothstep(-aa,aa,d2));cc=mix(cc,p_ink,smoothstep(-.0042/s-aa,-.0042/s+aa,d));c=mix(c,cc,1.-smoothstep(-aa,aa,d));}
 float lk=lb;if(lk==1.){float hd=dot(n,normalize(vec3(.10,.115,1.)));c=mix(p_paper,p_b,step(.9885,hd)*dots(.62,10.,.5));}
 if(lk==2.)c=mix(p_sky,p_sky2,step(h,.0))*1.;
 if(lk==2.){vec3 q=normalize(vec3(.10,.115,1.));c=mix(p_sky,p_sun,step(.985,dot(n,q)));}
 gl_FragColor=vec4(c,1.);
}`}));S.add(sky);
// ground textures
const TL=new THREE.TextureLoader(),tex=async(u,srgb=true)=>{const t=await TL.loadAsync(u);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.flipY=false;return t};
const [tn,tf,wn,wf]=await Promise.all([tex('/out/near.jpg'),tex('/out/far.jpg'),tex('/out/water_near.png',false),tex('/out/water_far.png',false)]);
const dem=new Float32Array(await (await fetch('/out/dem.f32')).arrayBuffer()),[dw,dh]=meta.demsize,D=meta.dem;
const ground=(x,z)=>{let u=(x-D[0])/(D[2]-D[0])*dw-.5,v=(z-D[1])/(D[3]-D[1])*dh-.5;u=Math.min(Math.max(u,0),dw-2);v=Math.min(Math.max(v,0),dh-2);const i=u|0,j=v|0,a=u-i,b=v-j,g=(p,q)=>dem[q*dw+p];return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b};
window.ground=ground;
const time={value:0};
function gmesh(e,step,t,w,sink){const nx=Math.ceil((e[2]-e[0])/step),nz=Math.ceil((e[3]-e[1])/step),P=new Float32Array((nx+1)*(nz+1)*3),U=new Float32Array((nx+1)*(nz+1)*2),I=new Uint32Array(nx*nz*6);let k=0,m=0;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++,k++){const x=e[0]+(e[2]-e[0])*i/nx,z=e[1]+(e[3]-e[1])*j/nz;let y=ground(x,z);const q=meta.near;if(sink&&x>q[0]-5&&x<q[2]+5&&z>q[1]-5&&z<q[3]+5)y-=8;P.set([x,y,z],k*3);U.set([i/nx,j/nz],k*2);
 if(i<nx&&j<nz){I.set([k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2],m);m+=6}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();
 const M=new THREE.MeshLambertMaterial({map:t});
 M.onBeforeCompile=s=>{s.uniforms.wm={value:w};s.uniforms.tm=time;s.uniforms.sd={value:sunD};
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;');
  addPal(s);s.fragmentShader=PU+'varying vec3 wp;uniform sampler2D wm;uniform float tm;uniform vec3 sd;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec3 ph=diffuseColor.rgb;float lum=dot(ph,vec3(.3,.6,.1));float gq=ph.g/max((ph.r+ph.b)*.5,.01);float wat=texture2D(wm,vMapUv).r*max(1.-smoothstep(.13,.24,lum),smoothstep(1.14,1.24,gq));
  {float l=pow(lum,.6);float gn=smoothstep(1.12,1.20,gq);vec3 a=mix(p_road,p_paper,step(.66,l));a=mix(mix(a,p_ink,.42),a,step(.36,l));vec3 g=mix(p_green*.62,p_green,step(.44,l));g=mix(g,mix(p_green,p_paper,.35),step(.60,l));a=mix(a,g,step(.5,gn));diffuseColor.rgb=a;}`)
  .replace('#include <opaque_fragment>',`float lv=dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333))*1.27,.0005);float cs=smoothstep(.17,.21,lv);
  vec3 cb=diffuseColor.rgb;vec3 shd=cb*(p_sh*.88+.16); outgoingLight=mix(shd,cb,cs);
  if(wat>.01){vec3 V=normalize(wp-cameraPosition);float dd=length(wp-cameraPosition);float am=.045/(1.+dd*dd*.0000045);
  vec2 p=wp.xz;vec3 nn=normalize(vec3(am*(sin(p.x*.32+p.y*.21+tm*1.3+2.*sin(p.y*.031))+sin(p.x*-.17+p.y*.45+tm*1.7+2.*sin(p.x*.043))+.6*sin(p.x*.9-p.y*.7+tm*2.6)),1.,am*(sin(p.y*.38-p.x*.12+tm*1.1)+sin(p.x*.41+p.y*.2-tm*1.5)+.6*sin(p.y*1.1+p.x*.5+tm*2.2))));
  vec3 r=reflect(V,nn);float fr=.04+.96*pow(1.-max(dot(-V,nn),0.),4.);vec3 sk=mix(vec3(.62,.88,.99),vec3(.10,.42,.82),smoothstep(0.,.6,max(r.y,0.)));
  float wv=sin(p.x*.32+p.y*.21+tm*1.3+2.*sin(p.y*.031))+sin(p.x*-.17+p.y*.45+tm*1.7+2.*sin(p.x*.043));
  vec3 c=p_water;c=mix(c,mix(p_water,p_paper,.30),step(.75,wv)*step(wv,1.15)*step(dd,900.));c=mix(c,p_paper,step(1.72,wv)*step(dd,1100.));c=mix(c,mix(p_water,p_sky2,.6),dots(smoothstep(500.,2600.,dd)*.8,11.,.5));outgoingLight=mix(outgoingLight,c*mix(vec3(1.),p_sh*1.2,(1.-cs)*.6),step(.5,wat));}
  #include <opaque_fragment>`).replace('#include <fog_fragment>',`float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);ff=floor(ff*5.+.35)/5.;gl_FragColor.rgb=mix(gl_FragColor.rgb,p_sky2,min(ff,.8));
float lk=look(wp.xz);vec3 far=lb==2.?p_sky:p_sky2;if(lk==1.){float e=distance(wp.xz,vec2(45.,-660.))+18.*sin(wp.x*.03)+9.*sin(wp.z*.09+1.);float ca=1.-smoothstep(pr-60.,pr+60.,e),cb2=1.-smoothstep(pr-190.,pr-60.,e),a=dots(ca*1.9,10.,.5)*step(.004,ca),b=dots(cb2*1.9,10.,1.1)*step(.004,cb2);
 vec3 flt=mix(cb,p_water,step(.5,wat));gl_FragColor.rgb=mix(mix(p_paper,flt,a),gl_FragColor.rgb,b);}
if(lk==2.){vec3 q=mix(p_ink,p_sh,.18);q=mix(q,p_ink,step(.5,wat));gl_FragColor.rgb=mix(q,far,min(ff,.8)*.7);}
if(lk==3.){vec3 q=mix(p_paper,p_road,.55);q=mix(q,mix(p_green,p_paper,.15),step(1.16,gq)*step(wat,.5));if(wat>.5)q=mix(p_water,p_paper,komon(wp.xz*.32+vec2(0.,bt*1.2),3.5)*(1.-smoothstep(300.,1500.,length(wp-cameraPosition))));gl_FragColor.rgb=mix(q,p_sky2,min(ff,.8));}
`)};
 const o=new THREE.Mesh(g,M);o.receiveShadow=true;S.add(o)}
gmesh(meta.near,4,tn,wn,false);gmesh(meta.far,40,tf,wf,true);
// models
const hiU={value:0};const stats={tri:0};
async function model(i){const k=i.name;if(k.includes('wtr'))return;
 const b=await (await fetch('/out/'+k+'.bin')).arrayBuffer(),n=i.n,g=new THREE.BufferGeometry(),P=new Float32Array(b,0,n*3);for(let q=1;q<P.length;q+=3)P[q]-=N;
 const BH=new Float32Array(b,n*16,n*3);for(let q=0;q<BH.length;q+=3)BH[q]-=N;
 g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,n*12,n*4),4,true));g.setAttribute('bh',new THREE.BufferAttribute(BH,3));
 let map=null;if(i.tex){g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b,n*28,n*2),2));
  const bl=await (await fetch('/out/'+k+'.webp')).blob();let im=await createImageBitmap(bl);const mx=/1310[236]/.test(k)?1024:4096,sc=Math.min(1,mx/Math.max(im.width,im.height));if(sc<1)im=await createImageBitmap(bl,{resizeWidth:im.width*sc,resizeHeight:im.height*sc,resizeQuality:'high'});
  map=new THREE.Texture(im);map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true}
 const kind=k.includes('brid')?1:k.includes('tran')?2:0;
 const M=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide});
 M.onBeforeCompile=s=>{s.uniforms.ph={value:tn};s.uniforms.hi=hiU;s.uniforms.pf={value:tf};s.uniforms.en={value:new THREE.Vector4(...meta.near)};s.uniforms.ef={value:new THREE.Vector4(...meta.far)};
  s.vertexShader='attribute vec3 bh;varying vec3 wp,vb,vn;\n'+LG+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;vb=bh;vn=normal.xyz;' +(kind==0?`if(bh.y>2.&&look(position.xz)==2.){float k=ring(position.xz);float j=fract(sin(floor(bh.z+.5)*12.9898)*43758.5453);float u=clamp((position.y-bh.x)/bh.y,0.,1.2);transformed.y=bh.x+u*(bh.y*.62+k*(.35+j)*42.*clamp(bh.y/14.,.35,1.));}`:'')+'');
  addPal(s);s.fragmentShader=PU+`varying vec3 wp,vb,vn;uniform sampler2D ph,pf;uniform float hi;uniform vec4 en,ef;float hs(float a){return fract(sin(a*12.9898)*43758.5453);}
`+s.fragmentShader.replace('#include <map_fragment>',`
  vec2 u1=(wp.xz-en.xy)/(en.zw-en.xy),u2=(wp.xz-ef.xy)/(ef.zw-ef.xy);bool inn=all(greaterThan(u1,vec2(.002)))&&all(lessThan(u1,vec2(.998)));
  float up=abs(vn.y);float top=smoothstep(.35,.6,up);
  float sd0=floor(vb.z+.5);float mk=step(999.,sd0);sd0-=mk*1000.;float r=hs(sd0),r2=hs(sd0+3.1);float gnd=mix(.62,1.,smoothstep(0.,14.,wp.y-vb.x));
  vec3 wall=r<.52?p_paper:r<.66?mix(p_paper,p_road,.8):r<.80?p_b:r<.91?p_c:p_sun;
  ${kind?'wall=p_b;':`float h=wp.y-vb.x,dist=length(wp-cameraPosition);float fl=fract(h/3.1),aa=clamp(1.-dist/1000.,0.,1.);
  if(vb.y>5.){float w=smoothstep(.28,.34,fl)*(1.-smoothstep(.74,.80,fl));wall=mix(wall,wall*mix(vec3(1.),p_sh,.75),step(.5,w)*step(.22,aa)*step(1.,h)*step(h,vb.y-.8));}`}
  vec3 roof=inn?texture2D(ph,u1).rgb:texture2D(pf,u2).rgb;float rl=dot(roof,vec3(.3,.6,.1));{float l=pow(rl,.6);roof=mix(p_road,p_paper,step(.60,l));roof=mix(mix(p_road,p_sh,.75),roof,step(.40,l));if(r>.80)roof=mix(roof,wall,.0);}
  ${map?`#include <map_fragment>
  {float l=pow(gr(diffuseColor.rgb),.45);vec3 b0=r<.62?p_paper:r<.80?mix(p_paper,p_road,.9):r<.92?p_b:p_c;vec3 q=mix(mix(p_ink,p_sh,.35),b0,step(.21,l));q=mix(b0*p_sh,q,step(l,.21)+step(.33,l));diffuseColor.rgb=mix(q,mix(p_sh,p_paper,step(.42,l)),top);}`:'diffuseColor.rgb=mix(wall,roof,top);'}
  diffuseColor.rgb=mix(diffuseColor.rgb,p_hi*mix(.55,1.,smoothstep(.15,.35,gr(diffuseColor.rgb))),mk*step(.02+.96*r2,hi));`).replace('#include <opaque_fragment>',`float lv=dot(reflectedLight.directDiffuse,vec3(.333))/max(dot(diffuseColor.rgb,vec3(.333))*1.27,.0005);float cs=smoothstep(.17,.21,lv);
  vec3 cb=diffuseColor.rgb;vec3 shd=cb*(p_sh*.88+.16);if(abs(vn.y)<.5)shd=mix(shd,shd*p_sh,dots((1.-smoothstep(0.,26.,wp.y-vb.x))*.8,8.5,.45)); outgoingLight=mix(shd,cb,cs);
  #include <opaque_fragment>`).replace('#include <fog_fragment>',`float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);ff=floor(ff*5.+.35)/5.;gl_FragColor.rgb=mix(gl_FragColor.rgb,p_sky2,min(ff,.8));
float lk=look(wp.xz);vec3 far=lb==2.?p_sky:p_sky2;if(lk==1.){float e=distance(wp.xz,vec2(45.,-660.))+18.*sin(wp.x*.03)+9.*sin(wp.z*.09+1.);float ca=1.-smoothstep(pr-60.,pr+60.,e),cb2=1.-smoothstep(pr-190.,pr-60.,e),a=dots(ca*1.9,10.,.5)*step(.004,ca),b=dots(cb2*1.9,10.,1.1)*step(.004,cb2);
 vec3 flt=cb;if(vb.y>300.){a=1.;b=0.;flt=mix(p_b,p_b*p_sh,step(.5,vn.x*.5+.5));}gl_FragColor.rgb=mix(mix(p_paper,flt,a),gl_FragColor.rgb,b);}
float sidel=vn.x*.5+.5;
if(lk==2.){float k=ring(wp.xz);vec3 q=mix(p_paper,p_paper*mix(vec3(1.),p_sh,.8),step(.5,sidel));q=mix(q,p_paper,top);float on=step(.30,k*(.6+.8*r2));vec3 hot=r<.4?p_b:r<.7?p_sun:r<.85?p_c:p_hi;q=mix(q,mix(hot*mix(vec3(1.),p_sh,.6*step(.5,sidel)),hot,top),on);
 float hh=wp.y-vb.x;q=mix(q,p_ink,(1.-on)*(1.-top)*step(.62,fract(hh/6.2))*step(1.,hh)*(1.-smoothstep(250.,900.,length(wp-cameraPosition)))*.85);gl_FragColor.rgb=mix(q,far,min(ff,.8)*.7);}
if(lk==3.){float dd=length(wp-cameraPosition);float ch=floor(bt/3.-distance(wp.xz,gz)/700.+r2*.25);float r3=hs(sd0+ch*7.7+1.),r4=hs(sd0+ch*3.3+9.);vec3 c1=r3<.3?p_b:r3<.55?p_c:r3<.78?p_hi:p_sun;float m=komon(wp.xz,floor(r4*4.)+.5);m=mix(m,.4,smoothstep(500.,1400.,dd));vec3 q=mix(c1,p_paper,m*step(.12,fract(r4*17.)));vec3 wl=mix(c1,c1*p_sh,.85*step(.5,sidel));if(r4<.35)wl=mix(p_paper,p_road,step(.5,sidel));q=mix(wl,q,top);gl_FragColor.rgb=mix(q,p_sky2,min(ff,.8));}
`)};
 M.customProgramCacheKey=()=>kind+'_'+!!map;
 const o=new THREE.Mesh(g,M);g.computeBoundingSphere();o.name=k;o.castShadow=!/bldg_lod1/.test(k);o.receiveShadow=true;S.add(o);stats.tri+=n/3}
for(const i of idx)await model(i);
// ---- ink
const rt=new THREE.WebGLRenderTarget(W,H,{samples:4,type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)});
const inkC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),inkS=new THREE.Scene(),inkM=new THREE.ShaderMaterial({toneMapped:false,depthTest:false,uniforms:{c:{value:rt.texture},z:{value:rt.depthTexture},px:{value:new THREE.Vector2(1/W,1/H)},nf:{value:new THREE.Vector2()},tn:{value:new THREE.Vector2()},bs:{value:0},ink:pal.ink,pap:pal.paper},
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`varying vec2 u;uniform sampler2D c,z;uniform vec2 px,nf,tn;uniform float bs;uniform vec3 ink,pap;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float iz(vec2 p){float d=texture2D(z,p).r;return (nf.y-d*(nf.y-nf.x))/(nf.x*nf.y);} // 1/view-z：平面上で画面に線形
void main(){vec2 q=u/px/%W%;float sd=mod(bs,3.)*19.3;
 vec2 wb=vec2(ns(q/46.+sd)+.5*ns(q/17.+sd),ns(q/46.+sd+71.)+.5*ns(q/17.+sd+33.))-.75;
 vec2 u0=u;vec2 uu=u+wb*px*%W%*5.6;vec2 uc=u+wb.yx*px*%W%*2.2+vec2(-3.2,2.4)*px*%W%;
 vec3 k=texture2D(c,uc).rgb;uu=(floor(uu/px)+.5)*px;float o=iz(uu),e=0.;vec2 w=px*max(1.,floor(%W%*1.7+.5));
 float l=iz(uu-vec2(w.x,0)),r=iz(uu+vec2(w.x,0)),t=iz(uu+vec2(0,w.y)),b=iz(uu-vec2(0,w.y));
 float f=max(abs(l+r-2.*o),abs(t+b-2.*o))/o;float dist=1./o;
 e=smoothstep(.0028,.0075,f)*(1.-smoothstep(260.,1500.,dist)*.97);if(texture2D(z,uu).r>.999999)e=0.;e*=.55+.6*smoothstep(.25,.6,ns(q/38.+sd+5.));e=min(e,1.);
 k=mix(k,ink,smoothstep(.25,.6,e));
 float pp=ns(q/1.6)*.6+ns(q/6.+9.)*.4;k=mix(k,pap,smoothstep(.80,.92,pp)*.30);k*=.97+.05*ns(q/90.);
 gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}`.replace('%W%',(W/1920).toFixed(3)).replaceAll('%W%',(W/1920).toFixed(3))});inkS.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),inkM));
// ---- output
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c2=cv.getContext('2d');
await Promise.all(['40px Zen','700 40px Zc'].map(f=>document.fonts.load(f,'3D都市モデル：国土交通省 PLATEAU（2025年度）を加工　写真・標高：地理院スカイツリー東墨田江区緑一丁目二之橋森下駅高橋清澄白河庭園竪川小名木')));
window.S=S;window.THREE=THREE;
const RL=[[-900,-905],[-480,-865],[-326,-848],[-237,-852],[-91,-871],[39,-882],[380,-903],[623,-919],[1061,-947],[1400,-965]];
const flat=c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});
const mkTrain=()=>{const g=[];for(let i=0;i<10;i++){const q=new THREE.Group();const add=(w,h,l,y,c)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),flat(c));o.position.y=y;q.add(o)};
 add(3,2.7,19.2,2.5,0xe9eef4);add(3.08,.55,19.2,1.55,0xffc400);add(3.08,.28,19.2,3.75,0xffc400);add(3.06,.95,17.6,2.75,0x2b3d5c);add(2.4,.5,17,4.1,0x9fb0c6);q.scale.setScalar(1.12);S.add(q);g.push(q)}return g};
const trA=mkTrain(),trB=mkTrain();const rc=[0];for(let i=1;i<RL.length;i++)rc.push(rc[i-1]+Math.hypot(RL[i][0]-RL[i-1][0],RL[i][1]-RL[i-1][1]));
const rail=(s,off)=>{let i=0;while(i<RL.length-2&&s>rc[i+1])i++;const u=(s-rc[i])/(rc[i+1]-rc[i]),dx=RL[i+1][0]-RL[i][0],dz=RL[i+1][1]-RL[i][1],l=Math.hypot(dx,dz),x=RL[i][0]+dx*u-dz/l*off,z=RL[i][1]+dz*u+dx/l*off;return [x,Math.max(ground(x,z),0)+1,z,dx,dz]};
const put=(tr,head,dir,off)=>tr.forEach((q,i)=>{const s=head-dir*i*22.4;q.visible=s>5&&s<rc[rc.length-1]-5;if(!q.visible)return;const a=rail(s,off);q.position.set(a[0],a[1],a[2]);q.rotation.y=Math.atan2(a[3],a[4])});
const birds=[];for(let i=0;i<9;i++){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));g.setIndex([0,1,2,0,2,3]);const o=new THREE.Mesh(g,flat(0xffffff));o.frustumCulled=false;S.add(o);birds.push(o)}
const life=t=>{put(trA,780+t*22,1,-4);put(trB,1090-t*24,-1,5);
 birds.forEach((o,i)=>{const row=Math.ceil(i/2),sd=i%2?1:-1,tt=t-22,on=false;o.visible=on;if(!on)return;
  const x=62-tt*9.5+row*3.4+Math.sin(t*.7+i)*1.3,z=-60+tt*37+sd*row*3.1-row*2,y=70+tt*2.0+Math.sin(t*1.1+i*2.)*1.2,f=Math.sin(t*9+i*1.7)*1.05;
  const p=o.geometry.attributes.position;p.setXYZ(0,x,y,z-1.1);p.setXYZ(1,x-2.3,y+f,z-.7);p.setXYZ(2,x,y,z+1.1);p.setXYZ(3,x+2.3,y+f,z-.7);p.needsUpdate=true})};
window.frame=async(p,l,o={})=>{cam.fov=o.fov||42;cam.updateProjectionMatrix();cam.position.set(...p);cam.lookAt(...l);cam.updateMatrixWorld();time.value=o.t||0;skyT.value=o.t||0;life(o.t||0);setPal(o.pt??o.r??0);{const T=o.r||0,U=lkU,q=T<27?0:T<39?1:T<48?2:3,st=[0,27,39,48][q];U.bt.value=T;U.la.value=q||1;U.lb.value=q+1;const w=T-st;U.wr.value=q?w*w*620+w*160:0;if(w>4)U.wr.value=1e6;U.rf.value=q==3?1250:520;
  const v=new THREE.Vector3();cam.getWorldDirection(v);const l=Math.hypot(v.x,v.z);if(q==3)U.gz.value.set(-70,860);else U.gz.value.set(p[0]+v.x/l*230,p[2]+v.z/l*230);
  U.pr.value=q==3?1e5:Math.max(-90+300*ss(1.2,7,T)+60*ss(7,20,T),T>18?p[2]+960:-1e3)}hiU.value=o.hi||0;
 sky.position.copy(cam.position);
 if(!window.shd){window.shd=1;sun.target.position.set(0,0,150);sun.position.copy(sun.target.position).addScaledVector(sunD,3000);R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true}
 R.setRenderTarget(rt);R.render(S,cam);R.setRenderTarget(null);inkM.uniforms.bs.value=Math.floor((o.r||0)*6);inkM.uniforms.nf.value.set(cam.near,cam.far);inkM.uniforms.tn.value.set(Math.tan(cam.fov*Math.PI/360)*W/H,Math.tan(cam.fov*Math.PI/360));R.render(inkS,inkC);R.getContext().finish();c2.globalAlpha=1;c2.drawImage(R.domElement,0,0);
 if(window.overlay)overlay(c2,cam,W,H,o,THREE);
 const bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',o.q||.95));return bl};
window.shot=async(n,...a)=>{const b=await frame(...a);await fetch('/save/'+n,{method:'POST',body:b})};

const CR=(K,t)=>{ // time-keyed cubic hermite
 let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[i+1],h=b[0]-a[0],u=Math.min(Math.max((t-a[0])/h,0),1);
 const m=(j,k)=>j<=0||j>=K.length-1?0:(K[j+1][k]-K[j-1][k])/(K[j+1][0]-K[j-1][0]);
 const u2=u*u,u3=u2*u;return a.slice(1).map((_,q)=>{const k=q+1;return (2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*h*m(i,k)+(-2*u3+3*u2)*b[k]+(u3-u2)*h*m(i+1,k)})};
const ss=(a,b,x)=>{x=Math.min(Math.max((x-a)/(b-a),0),1);return x*x*(3-2*x)};
const DUR=52;
// t, camera xyz, target xyz
const K=[
[0,-270,205,-70, 110,120,-840],
[4,-430,225,-300, 60,62,-740],
[8,-470,235,-690, 45,30,-660],
[12,-290,215,-1040, 10,15,-600],
[16,-90,140,-960, -52,10,-480],
[20,-64,78,-720, -42,-2,-330],
[24,-42,66,-400, -20,-6,-60],
[28,-18,72,-80, 0,-6,250],
[32,10,98,210, 12,-2,560],
[36,120,160,520, -20,4,800],
[40,240,205,850, -65,2,820],
[44,160,300,1190, -55,5,680],
[48,0,470,1370, -15,15,260],
[52,-40,510,1420, -5,20,190]];
const RT=[[48,-652],[-60,-646],[-50,-458],[-24,4],[10,477],[25,655]];const cum=[0];for(let i=1;i<RT.length;i++)cum.push(cum[i-1]+Math.hypot(RT[i][0]-RT[i-1][0],RT[i][1]-RT[i-1][1]));
const at=s=>{let i=0;while(i<RT.length-2&&s>cum[i+1])i++;const u=Math.min((s-cum[i])/(cum[i+1]-cum[i]),1);const x=RT[i][0]+(RT[i+1][0]-RT[i][0])*u,z=RT[i][1]+(RT[i+1][1]-RT[i][1])*u;return new THREE.Vector3(x,Math.max(ground(x,z),0)+3,z)};
const Lb=[ // name, sub, x,z, pole height, in, out, finale
['緑一丁目','墨田区',45,-660,95,1,13.5,1],['東京スカイツリー','',1104,-2452,655,.8,5.5,0],
['竪川・二之橋','',-53,-466,58,15,21.3,0],['森下駅','江東区',-25,8,62,20.5,26.3,1],
['小名木川・高橋','',7,455,58,26.2,32.6,0],['清澄白河駅','江東区',25,655,66,32.4,51.9,1],['清澄庭園','',-70,860,55,35,51.9,1]];

const rnd=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)-.5};
// 手描きっぽい線：点列を少し揺らして結ぶ
const wob=(c,P,close,sd,am)=>{const Q=P.map((p,i)=>[p[0]+rnd(i,sd)*am,p[1]+rnd(i+50,sd)*am]);c.beginPath();const n=Q.length;if(close){const m=(i,j)=>[(Q[i][0]+Q[j][0])/2,(Q[i][1]+Q[j][1])/2];let s=m(n-1,0);c.moveTo(...s);for(let i=0;i<n;i++){const e=m(i,(i+1)%n);c.quadraticCurveTo(Q[i][0],Q[i][1],e[0],e[1])}c.closePath()}else{c.moveTo(...Q[0]);for(let i=1;i<n-1;i++){const e=[(Q[i][0]+Q[i+1][0])/2,(Q[i][1]+Q[i+1][1])/2];c.quadraticCurveTo(...Q[i],...e)}c.lineTo(...Q[n-1])}};
const ell=(cx,cy,a,b,n=14,rot=0)=>Array.from({length:n},(_,i)=>{const u=i/n*2*Math.PI,x=Math.cos(u)*a*1.04,y=Math.sin(u)*b*1.04;return [cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)]});
let BR='#1d1a24',HL=false;
const shape=(c,P,fill,sd,am=2.6,lw=6)=>{wob(c,P,true,sd,am);if(HL){c.strokeStyle=PC.paper;c.lineWidth=lw+22;c.stroke();return}if(fill){c.fillStyle=fill;c.fill()}if(lw){c.strokeStyle=BR;c.lineWidth=lw;c.stroke()}};
function gull(c,x,y,s,pose,sq,flap,rot,T,perch){const sd=Math.floor(T*6)%3+1;c.save();c.translate(x,y);c.rotate(rot+(perch?Math.sin(T*Math.PI/.75)*.05:0));c.scale(s*sq,s*(perch?1-.035*Math.exp(-((T%.75)/.75)*6):1));c.lineJoin=c.lineCap='round';
 if(pose==='side'){
  if(perch){c.strokeStyle='#e8604c';c.lineWidth=5;for(const q of[-9,9]){c.beginPath();c.moveTo(q,38);c.lineTo(q+1,56);c.lineTo(q+9,57);c.stroke()}}
  if(!perch){const a=-flap*.9-.15;c.save();c.translate(-2,-16);c.rotate(a);shape(c,[[-14,2],[-20,-26],[-34,-58],[-44,-82],[-20,-74],[8,-48],[16,-14],[10,6]],'#b9c6d8',sd+4);c.restore()}
  shape(c,[[-48,2],[-80,-10],[-84,2],[-74,12],[-46,20]],'#ffffff',sd+7);
  shape(c,[[-50,8],[-44,-22],[-14,-36],[10,-52],[38,-50],[54,-28],[52,2],[44,28],[16,44],[-22,42],[-44,28]],'#fffdf8',sd);
  shape(c,[[4,-46],[24,-56],[44,-50],[56,-30],[53,-8],[34,-2],[14,-10],[2,-26]],BR,sd+1,1.5,2);
  c.fillStyle='#fffdf8';c.beginPath();c.ellipse(37,-29,9.5,9,0,0,7);c.fill();
  shape(c,[[52,-27],[76,-19],[52,-11]],'#f0644e',sd+9,1,3.6);
  const bl=(T%3.7)<.16;c.strokeStyle=c.fillStyle='#3b2a2a';if(bl){c.lineWidth=3.6;c.beginPath();c.moveTo(29,-28);c.lineTo(45,-28);c.stroke()}else{c.beginPath();c.arc(39,-28,4.8,0,7);c.fill()}
  c.strokeStyle=PC.b;c.lineWidth=8;c.beginPath();c.arc(17,-32,27,-2.75,-.95);c.stroke();shape(c,ell(13,-24,12,15,12),PC.b,sd+8,1.2,5);c.fillStyle=PC.paper;c.beginPath();c.arc(13,-24,4.5,0,7);c.fill();
  if(perch)shape(c,[[-58,6],[-40,-14],[-10,-16],[8,2],[0,20],[-26,24],[-50,18]],'#b9c6d8',sd+3);
  else{const a=flap*1.0;c.save();c.translate(-8,0);c.rotate(-.2);c.scale(1,-a);shape(c,[[14,0],[10,30],[-8,66],[-34,98],[-46,84],[-40,44],[-26,4],[-6,-8]],'#cdd8e6',sd+3);c.restore()}
 }else{ // うしろ姿
  for(const d of[-1,1]){c.save();c.scale(d,1);c.translate(28,-6);c.rotate(-flap*.62);shape(c,[[-8,-12],[34,-26],[76,-20],[122,4],[92,14],[48,16],[-6,18]],'#cdd8e6',sd+3+d);wob(c,[[96,-9],[108,2],[122,4]],false,sd,1);c.strokeStyle='#4a4550';c.lineWidth=9;c.stroke();c.restore()}
  shape(c,ell(0,0,43,41,14),'#fffdf8',sd);
  shape(c,ell(0,-36,25,22,12),BR,sd+2);c.strokeStyle=PC.b;c.lineWidth=8;c.beginPath();c.arc(0,-36,28,-2.9,-.24);c.stroke();shape(c,ell(-28,-33,8,14,10),PC.b,sd+1,1,5);shape(c,ell(28,-33,8,14,10),PC.b,sd+2,1,5);
  shape(c,[[-13,24],[-22,56],[0,62],[22,56],[13,24],[0,18]],'#ffffff',sd+6);
 }c.restore()}
const LP={};
window.overlay=(c,cam,W,H,o)=>{const t=o.t,T=o.r,k=H/1080;if(t==null)return;BR=PC.ink;const beat0=Math.exp(-((T%(.75))/.75)*7);const sd=Math.floor(T*6)%3+1;
 const pr=v=>{const q=v.clone().project(cam);return [(q.x+1)/2*W,(1-q.y)/2*H,q.z]};
 const ra=ss(43.5,48.5,t);if(ra>0){c.save();c.lineJoin=c.lineCap='round';const L=cum[cum.length-1]*(1-ra);const P=[];for(let s=cum[cum.length-1];s>=L-.01;s-=26)P.push(pr(at(Math.max(s,0))));P.push(pr(at(Math.max(L,0))));
  if(P.length>2){wob(c,P,false,sd,3*k);c.strokeStyle=PC.ink;c.lineWidth=17*k;c.stroke();c.strokeStyle=PC.hi;c.lineWidth=8.5*k;c.setLineDash([17*k,14*k]);c.stroke()}c.restore()}
 const it=[];for(const [n,s,x,z,h,a,b,f] of Lb){let al=ss(a,a+.7,t)*(1-ss(b-.6,b,t));if(f&&b<50)al=Math.max(al,ss(46.8,47.8,t));if(t>50)al=f?1:0;
  const g=Math.max(ground(x,z),0),B=new THREE.Vector3(x,g,z),V=new THREE.Vector3(x,g+h,z);if(V.clone().applyMatrix4(cam.matrixWorldInverse).z>-30)continue;const p=pr(V),q=pr(B),sky=n.includes('スカイ');
  const fs=(sky?32:46)*k,f2=25*k;c.font=`${fs}px Zen`;const w1=c.measureText(n).width;c.font=`${f2}px Zen`;const w2=s?c.measureText(s).width+13*k:0;
  const pw=w1+w2+44*k,ph=fs*1.62,y=Math.min(p[1],q[1]-50*k),X=(sky?p[0]:q[0])-pw/2,Y=Math.max((sky?p[1]-10*k:y)-ph,14*k);LP[n]=[X+pw/2,Y,pw];it.push({n,s,al,q,X,Y,pw,ph,fs,f2,w1,sky,a})}
 // 緑一丁目は最初から位置を持つ
 for(const {n,s,al,q,X,Y,pw,ph,fs,f2,w1,sky,a} of it){if(al<=0)continue;c.save();
  const u=Math.min(Math.max((t-a)/.7,0),1),pop=(t<46&&u<1)?1+.18*Math.sin(u*Math.PI)*(1-u)*2-(1-u)*.5:1;c.globalAlpha=Math.min(al*1.5,1);
  c.lineCap=c.lineJoin='round';if(!sky){wob(c,[[X+pw/2,Y+ph-4*k],[X+pw/2+2*k,(Y+ph+q[1])/2],[q[0],q[1]]],false,sd,3*k);c.strokeStyle=PC.paper;c.lineWidth=12*k;c.stroke();c.strokeStyle=BR;c.lineWidth=6*k;c.stroke();c.fillStyle=PC.b;wob(c,ell(q[0],q[1],8*k,8*k,8),true,sd,2*k);c.fill();c.stroke()}
  c.translate(X+pw/2,Y+ph/2);c.rotate((rnd(n.length,3)*.05)+Math.sin(T*1.3+n.length)*.012);c.scale(pop*(1+.02*beat0),pop*(1+.02*beat0));const A=pw/2,b=ph/2;
  wob(c,[[-A,-b],[-A,-b],[-A*.4,-b-2*k],[A*.4,-b+2*k],[A,-b],[A,-b],[A+2*k,0],[A,b],[A,b],[A*.3,b+2*k],[-A*.4,b-1*k],[-A,b],[-A,b],[-A-2*k,0]],true,sd,3.4*k);c.save();c.translate(8*k,8*k);c.fillStyle=PC.b;c.fill();c.restore();c.fillStyle=BR;c.fill();
  c.textBaseline='middle';c.fillStyle=PC.paper;c.font=`${fs}px Zen`;c.fillText(n,-A+22*k,2*k);if(s){c.font=`${f2}px Zen`;c.fillStyle=PC.hi;c.fillText(s,-A+22*k+w1+13*k,5*k)}c.restore()}
 // ユリカモメ
 const mix=(a,b,u)=>a+(b-a)*u,A=LP['緑一丁目'],Z=LP['清澄庭園'];
 const F=[W*.40+Math.sin(T*.55)*70*k+ss(18,30,t)*W*.0,H*.70+Math.sin(T*.9)*24*k];const s0=.98*k,pH=56*s0;
 let x,y,pose='side',sq=1,rot=0,perch=false,fl;const beat=Math.max(0,Math.sin(T*.62+.6))>.25;const cyc=Math.sin(T*8.2);fl=beat?cyc*.75+.15:.30+Math.sin(T*2)*.06;
 const land=ss(36.2,40.2,t),up=ss(9.2,12.6,t);
 if(t<9.2&&A){x=A[0]-A[2]*.18;y=A[1]-pH+3*k;perch=true;y-=Math.abs(Math.sin(Math.min(Math.max((t-7.9)/1.1,0),1)*Math.PI*2))*16*k}
 else if(t<14){x=mix(A?A[0]-A[2]*.18:F[0],F[0],up);y=mix(A?A[1]-pH:F[1],F[1],up)-Math.sin(up*Math.PI)*90*k;fl=cyc*.8+.1;rot=-.12*Math.sin(up*Math.PI)}
 else if(t<36.2){[x,y]=F;const f1=(t-14)/.8,f2=(t-33.6)/.8;pose=f1>.5&&f2<.5?'back':'side';if(f1<1)sq=Math.abs(Math.cos(f1*Math.PI));if(f2>0&&f2<1)sq=Math.abs(Math.cos(f2*Math.PI));sq=Math.max(sq,.06);rot=pose==='back'?Math.cos(T*.55)*.13:Math.cos(T*.9)*.05}
 else{const X=Z[0]-Z[2]*.30,Y=Z[1]-pH+3*k;x=mix(F[0],X,land);y=mix(F[1],Y,land)-Math.sin(land*Math.PI)*110*k;perch=land>=1;fl=cyc*.8+.1}
 if(t<.95)c.globalAlpha=0;const big=perch?1:mix(1,1.28,t<14?up:1-land);if(t>=.95||t<0){if(T>=27){HL=true;gull(c,x,y,s0*big*(t<1.6?ss(.95,1.6,t):1),pose,sq,fl,rot,T,perch);HL=false}gull(c,x,y,s0*big*(t<1.6?ss(.95,1.6,t):1),pose,sq,fl,rot,T,perch)};c.globalAlpha=1;
 c.save();c.font=`700 ${19*k}px Zc`;c.textAlign='right';c.textBaseline='alphabetic';c.lineJoin='round';c.strokeStyle=PC.paper;c.lineWidth=6*k;const cr='3D都市モデル：国土交通省 PLATEAU（2025年度）を加工　写真・標高：国土地理院';c.strokeText(cr,W-26*k,H-22*k);c.fillStyle=BR;c.fillText(cr,W-26*k,H-22*k);c.restore();
 const fd=Math.max(1-ss(0,.7,t),ss(51.35,51.95,t));if(fd>0){c.fillStyle=`rgba(247,236,210,${fd})`;c.fillRect(0,0,W,H)}};
window.at=(T,n,q)=>{const t=T*52/72;const v=CR(K,t),b2=ss(25,28.5,T)*(1-ss(37.5,41,T)),c2=ss(37.5,41,T)*(1-ss(46,52,T));const mn=Math.max(ground(v[0],v[2]),0)+20;v[1]=Math.max(v[1],mn)+25*b2+95*c2;v[3]+=(v[0]-v[3])*.45*c2;v[4]*=1-c2;v[5]+=(v[2]-v[5])*.38*c2;return shot(n,v.slice(0,3),v.slice(3),{t,q,r:T,fov:42+7*ss(44,50.5,t),hi:ss(1,2.2,t)*(1-ss(12,15,t))+ss(46.5,48,t)*1.2})};
window.DUR=72;window.ready=stats;
