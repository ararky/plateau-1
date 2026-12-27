// node render.js offset stride port : 途中再開可
const fs=require('fs');(async()=>{const [off,st,port]=process.argv.slice(2).map(Number),FPS=24,N=72*FPS,dir=__dirname+'/../frames';const o=await require('./open')(1920,port,dir);
for(let i=off;i<N;i+=st){const n='f'+String(i).padStart(5,'0')+'.jpg';if(fs.existsSync(dir+'/'+n)&&fs.statSync(dir+'/'+n).size>50000)continue;await o.p.evaluate(([t,n])=>at(t,n,.96),[i/FPS,n])}
await o.close();console.log('done')})()
