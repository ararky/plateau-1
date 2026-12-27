const http=require('http'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
module.exports=(port,saveDir)=>http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
 if(u.startsWith('/save/')){const w=fs.createWriteStream(path.join(saveDir,path.basename(u)));q.pipe(w);w.on('finish',()=>r.end('ok'));return}
 const f=u==='/'?path.join(__dirname,'index.html'):u.startsWith('/out/')?path.join(root,'out',path.basename(u)):path.join(__dirname,path.basename(u));
 if(!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r)}).listen(port);
