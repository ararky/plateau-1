// ぶらりん鳥の絵（main.js と同じもの。自分で飛べるページで使う）
export const rnd=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)-.5};
// 手描きっぽい線：点列を少し揺らして結ぶ
export const wob=(c,P,close,sd,am)=>{const Q=P.map((p,i)=>[p[0]+rnd(i,sd)*am,p[1]+rnd(i+50,sd)*am]);c.beginPath();const n=Q.length;if(close){const m=(i,j)=>[(Q[i][0]+Q[j][0])/2,(Q[i][1]+Q[j][1])/2];let s=m(n-1,0);c.moveTo(...s);for(let i=0;i<n;i++){const e=m(i,(i+1)%n);c.quadraticCurveTo(Q[i][0],Q[i][1],e[0],e[1])}c.closePath()}else{c.moveTo(...Q[0]);for(let i=1;i<n-1;i++){const e=[(Q[i][0]+Q[i+1][0])/2,(Q[i][1]+Q[i+1][1])/2];c.quadraticCurveTo(...Q[i],...e)}c.lineTo(...Q[n-1])}};
export const ell=(cx,cy,a,b,n=14,rot=0)=>Array.from({length:n},(_,i)=>{const u=i/n*2*Math.PI,x=Math.cos(u)*a*1.04,y=Math.sin(u)*b*1.04;return [cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)]});
export const setInk=(pc,h)=>{PC=pc;BR=pc.ink;HL=h};
let PC={};let BR='#1d1a24',HL=false;
const shape=(c,P,fill,sd,am=2.6,lw=6)=>{wob(c,P,true,sd,am);if(HL){c.strokeStyle=PC.paper;c.lineWidth=lw+22;c.stroke();return}if(fill){c.fillStyle=fill;c.fill()}if(lw){c.strokeStyle=BR;c.lineWidth=lw;c.stroke()}};
export function gull(c,x,y,s,pose,sq,flap,rot,T,perch){const sd=Math.floor(T*6)%3+1;c.save();c.translate(x,y);c.rotate(rot+(perch?Math.sin(T*Math.PI/.75)*.05:0));c.scale(s*sq,s*(perch?1-.035*Math.exp(-((T%.75)/.75)*6):1));c.lineJoin=c.lineCap='round';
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
