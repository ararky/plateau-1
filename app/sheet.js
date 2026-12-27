(async()=>{const dir=__dirname+'/../shots';const o=await require('./open')(1920,8103,dir);const T=Date.now();const ts=(process.argv[2]||'1.5,4,8,12,15,18,21,24,27,30,33,36,40,44,48,51.9').split(',');
for(let i=0;i<ts.length;i++)await o.p.evaluate(([t,n])=>at(+t,n),[ts[i],'s'+String(i).padStart(2,'0')+'.jpg']);console.log((Date.now()-T)/ts.length,'ms/f');await o.close()})()
