// 場所ごとの動画を書き出す: node film.js 新川 out.mp4 [秒] [開始秒] （docs/fly を http://localhost:$P/fly/ で配っておく。音は後で足す）
const {chromium}=require('playwright'),{spawn}=require('child_process');
(async()=>{const [,,name,out,sec=72]=process.argv,W=+process.env.W||1280,H=W*9/16,FPS=24,N=Math.round(sec*FPS),step=+process.env.EVERY||1;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:W,height:H}});
await p.goto(`http://localhost:${process.env.P||8400}/fly/?fix&rec`);await p.waitForFunction('window.fly&&fly.frame',null,{timeout:60000});
await p.addStyleTag({content:'#title,.g,#say,#cr,#stick,#veil{display:none!important}'});await p.evaluate(async()=>{await fly.placesReady;await document.fonts.load('700 40px "LINE Seed JP"',fly.PL().map(s=>s.n).join(''))});if(!await p.evaluate(()=>document.fonts.check('700 40px "LINE Seed JP"','駅')))throw Error('書体がない');
await p.evaluate(async n=>{document.body.classList.add('fly');await fly.travel(fly.SP.find(s=>s.n===n))},name);if(process.env.TURN)await p.evaluate(()=>document.getElementById('go').click()); // 指定がなければ表題画面と同じ自動の曲がり方
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(FPS/step),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','22','-maxrate','4500k','-bufsize','9000k','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
const t0=Date.now();for(let i=0;i<N;i++){const t=i/FPS;const shot=i%step===0;
 // ゆっくり左右に向きを変えながら進む
 await p.evaluate(([dt,x,s])=>fly.frame(dt,x,0,s),[1/FPS,(+process.env.TURN||.16)*Math.sin(t*2*Math.PI/36),shot]);
 if(shot){const j=await p.screenshot({type:'jpeg',quality:95});if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r))}
 if(i%300===299)console.log(name,i+1,((Date.now()-t0)/(i+1)).toFixed(0)+'ms/コマ')}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close()})().catch(e=>{console.error('失敗',e.message);process.exit(1)});
