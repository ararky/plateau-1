// 屋根の形と高さから、壁つきの建物を組み立てる（画面を止めないよう別スレッドで動く）
const HC=250;
const build=buf=>{const [nb,V,T]=new Uint32Array(buf,0,3);let o=12;const u16=n=>{const a=new Uint16Array(buf,o,n);o+=n*2;return a};
 const nv=u16(nb),nt=u16(nb),ba=new Int16Array(buf,o,nb);o+=nb*2;const he=u16(nb),sd=u16(nb),vx=u16(V),vz=u16(V),ix=u16(T*3),k=2100/65535;
 const P=new Float32Array(V*6),B=new Int16Array(V*8),X=[],top=new Float32Array(HC*HC),bas=new Float32Array(HC*HC);let v0=0,t0=0;const E=new Map();
 for(let b=0;b<nb;b++){const n=nv[b],y=ba[b]/10,h=he[b]/10;for(let i=0;i<n;i++){const s=v0+i,x=vx[s]*k-300,z=vz[s]*k-300;for(const [w,yy] of[[s*2,y+h],[s*2+1,y]]){P[w*3]=x;P[w*3+1]=yy;P[w*3+2]=z;B[w*4]=ba[b];B[w*4+1]=he[b];B[w*4+2]=sd[b]}}
  E.clear();for(let t=t0;t<t0+nt[b];t++){const a=[ix[t*3],ix[t*3+1],ix[t*3+2]].map(i=>v0+i);X.push(a[0]*2,a[1]*2,a[2]*2);
   for(let e=0;e<3;e++){const i=a[e],j=a[(e+1)%3],r=j*65536+i;if(E.has(r))E.delete(r);else E.set(i*65536+j,1)}
   const x=a.map(i=>P[i*6]/6),z=a.map(i=>P[i*6+2]/6),ar=(x[1]-x[0])*(z[2]-z[0])-(x[2]-x[0])*(z[1]-z[0]);if(ar)for(let j=Math.max(0,Math.floor(Math.min(...z)));j<=Math.min(HC-1,Math.max(...z));j++)for(let i=Math.max(0,Math.floor(Math.min(...x)));i<=Math.min(HC-1,Math.max(...x));i++){
    const p=i+.5,q=j+.5,w0=((x[1]-p)*(z[2]-q)-(x[2]-p)*(z[1]-q))/ar,w1=((x[2]-p)*(z[0]-q)-(x[0]-p)*(z[2]-q))/ar;if(w0>=-.02&&w1>=-.02&&w0+w1<=1.02&&h>top[j*HC+i]){top[j*HC+i]=h;bas[j*HC+i]=y}}}
  for(const r of E.keys()){const j=r%65536,i=(r-j)/65536;X.push(i*2,i*2+1,j*2,j*2,i*2+1,j*2+1)}v0+=n;t0+=nt[b]}
 const bh=new Float32Array(V*6);for(let i=0;i<V*2;i++){bh[i*3]=B[i*4]/10;bh[i*3+1]=(B[i*4+1]&65535)/10;bh[i*3+2]=B[i*4+2]}
 return {P,bh,X:new Uint32Array(X),top,bas}};
onmessage=async({data:{id,u}})=>{try{const r=await fetch(u);if(!r.ok)throw Error(r.status);const o=build(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());postMessage({id,o},[o.P.buffer,o.bh.buffer,o.X.buffer,o.top.buffer,o.bas.buffer])}catch(e){postMessage({id,e:String(e)})}};
