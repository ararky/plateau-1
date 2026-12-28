// 屋根の形と高さから、壁つきの建物を組み立てる（画面を止めないよう別スレッドで動く）
const HC=250;
const build=buf=>{const [nb,V,T]=new Uint32Array(buf,0,3);let o=12;const u16=n=>{const a=new Uint16Array(buf,o,n);o+=n*2;return a};
 const nv=u16(nb),nt=u16(nb),ba=new Int16Array(buf,o,nb);o+=nb*2;const he=u16(nb),sd=u16(nb),vx=u16(V),vz=u16(V),ix=u16(T*3),pt=u16(nb),k=2100/65535;
 const P=new Float32Array(V*6),RG=[],B=new Int16Array(V*8),X=[],top=new Uint16Array(HC*HC),bas=new Int16Array(HC*HC);let v0=0,t0=0;const E=new Map();
 for(let b=0;b<nb;b++){const n=nv[b],y=ba[b]/10,h=he[b]/10;for(let i=0;i<n;i++){const s=v0+i,x=vx[s]*k-300,z=vz[s]*k-300;for(const [w,yy] of[[s*2,y+h],[s*2+1,y]]){P[w*3]=x;P[w*3+1]=yy;P[w*3+2]=z;B[w*4]=ba[b];B[w*4+1]=he[b];B[w*4+2]=sd[b];B[w*4+3]=pt[b]}}
  E.clear();const x0=X.length;for(let t=t0;t<t0+nt[b];t++){const a=[ix[t*3],ix[t*3+1],ix[t*3+2]].map(i=>v0+i);X.push(a[0]*2,a[1]*2,a[2]*2);
   for(let e=0;e<3;e++){const i=a[e]-v0,j=a[(e+1)%3]-v0,r=j*65536+i;if(E.has(r))E.delete(r);else E.set(i*65536+j,1)}
   const x=a.map(i=>P[i*6]/6),z=a.map(i=>P[i*6+2]/6),ar=(x[1]-x[0])*(z[2]-z[0])-(x[2]-x[0])*(z[1]-z[0]);if(ar)for(let j=Math.max(0,Math.floor(Math.min(...z)));j<=Math.min(HC-1,Math.max(...z));j++)for(let i=Math.max(0,Math.floor(Math.min(...x)));i<=Math.min(HC-1,Math.max(...x));i++){
    const p=i+.5,q=j+.5,w0=((x[1]-p)*(z[2]-q)-(x[2]-p)*(z[1]-q))/ar,w1=((x[2]-p)*(z[0]-q)-(x[0]-p)*(z[2]-q))/ar;if(w0>=-.02&&w1>=-.02&&w0+w1<=1.02&&he[b]>top[j*HC+i]){top[j*HC+i]=he[b];bas[j*HC+i]=ba[b]}}}
  for(const r of E.keys()){const j=v0+r%65536,i=v0+Math.floor(r/65536);X.push(i*2,i*2+1,j*2,j*2,i*2+1,j*2+1)}const mx=P[v0*6],mz=P[v0*6+2],q=v=>Math.min(2,Math.max(0,Math.floor(v/500)));RG.push([q(mz)*3+q(mx),h,x0,X.length]);v0+=n;t0+=nt[b]}
 // 500m四方×9に分け、高い建物から順に並べる。見えない区画と、遠くの低い建物を描かずに済む
 RG.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);const O=new Uint32Array(X.length),sub=[];let o2=0;
 for(const [c,h,a,b] of RG){let g=sub[sub.length-1];if(!g||g.c!==c)sub.push(g={c,s:o2,n:0,t:0,y:0});for(let i=a;i<b;i++)O[o2++]=X[i];g.n+=b-a;if(h>=9)g.t=g.n;g.y=Math.max(g.y,h)}
 // 1頂点24バイト→16バイト
 const Q=new Uint16Array(V*8),k1=65535/2100;for(let i=0;i<V*2;i++){Q[i*4]=Math.round((P[i*3]+300)*k1);Q[i*4+1]=Math.round((P[i*3+1]+100)*20);Q[i*4+2]=Math.round((P[i*3+2]+300)*k1)}
 return {Q,B,X:O,sub,top,bas}};
onmessage=async({data:{id,u}})=>{try{const r=await fetch(u);if(!r.ok)throw Error(r.status);const o=build(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());postMessage({id,o},[o.Q.buffer,o.B.buffer,o.X.buffer,o.top.buffer,o.bas.buffer])}catch(e){postMessage({id,e:String(e)})}};
