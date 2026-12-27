(async()=>{const [,,ts,pre,w]=process.argv,L=process.env.LOOK;const o=await require('./open')(+(w||960),8300+ +L*10+ +(process.env.P||0),__dirname+'/../shots');const t0=Date.now();const a=ts.split(',');
for(const [i,t] of a.entries())await o.p.evaluate(([t,n])=>lab(+t,n),[t,`${pre}${String(i).padStart(3,'0')}.jpg`]);console.log((Date.now()-t0)/a.length,'ms/f');await o.close()})()
