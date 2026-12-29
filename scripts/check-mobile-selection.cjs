'use strict';
// Browser mobile emulation on the assembled shipping files. No physical-handset FPS claim.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../dist'));
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.webp':'image/webp','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}const f=fs.existsSync(p)&&fs.statSync(p).isDirectory()?path.join(p,'index.html'):p;const stat=fs.existsSync(f)&&fs.statSync(f);if(!stat||!stat.isFile()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'public, max-age=3600'});fs.createReadStream(f).pipe(res);});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const motion=require(path.join(root,'sport-motion.js'));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,...(process.env.JAYO_CHROMIUM?{executablePath:process.env.JAYO_CHROMIUM}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.warn(m.text());});page.on('response',r=>{if(r.status()>=400)console.warn('HTTP',r.status(),r.url());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  // Use the same entry widgets as the public demo.
  await page.getByRole('button',{name:'Open Box',exact:true}).click({timeout:45000});
  await page.getByRole('button',{name:'Enter Fight',exact:true}).click({timeout:45000});
  await page.locator('#opponentSelect').waitFor({state:'visible'});
  const ids=await page.locator('.sel-card').evaluateAll(cs=>cs.map(c=>c.dataset.id));assert.equal(ids.length,24);
  const rows=[],seen=new Set();
  for(let i=0;i<24;i++){
   const id=await page.evaluate(()=>window.JAYOSelect.state.picked);assert(!seen.has(id),'carousel repeated '+id);seen.add(id);
   const started=Date.now();
   await page.waitForFunction(id=>{const s=window.JAYOSelect.state,c=document.querySelector('.sel-card[aria-checked="true"]');return s.picked===id&&s.frame.liveModels===1&&s.lastCelebration?.id===id&&s.lastCelebration.clip&&s.lastCelebration.flash>.05&&c?.classList.contains('is-3d');},id,{timeout:30000}).catch(async e=>{console.error('SELECTOR TIMEOUT',id,await page.evaluate(()=>({state:window.JAYOSelect.state,row:document.querySelector('.sel-row').scrollLeft,card:document.querySelector('.sel-card[aria-checked=true]')?.className})));throw e;});
   await page.locator('.sel-card[aria-checked="true"] .sel-photo').evaluate(e=>e.decode());
   const first=await page.evaluate(()=>{const s=window.JAYOSelect.state,c=document.querySelector('.sel-card[aria-checked="true"]'),p=c.querySelector('.sel-pedestal'),photo=c.querySelector('.sel-photo'),gl=window.JAYOSelect._view().gl;return {frame:s.lastCelebration,fallback:photo.complete&&photo.naturalWidth===512&&photo.naturalHeight===512&&photo.src.includes('posed-idle-4'),pedestal:p.complete&&p.naturalWidth===768&&p.naturalHeight===256&&p.getBoundingClientRect().width>0,glError:gl.getError(),lost:gl.isContextLost(),loaded:s.loaded.length};});
   assert(first.pedestal,id+' pedestal texture unavailable');assert(first.fallback,id+' posed fallback unavailable');assert.equal(first.glError,0,id+' GL error');assert(!first.lost,id+' context lost');assert(first.frame.dpr<=1.5&&first.frame.dpr>=1,id+' DPR');
   const allowed=motion.celebrationsFor({id},'win').map(x=>x.name);assert((allowed.length?allowed:['Victory']).includes(first.frame.clip),id+' clip '+first.frame.clip);
   const samples=[];for(let j=0;j<5;j++){await wait(55);const s=await page.evaluate(()=>window.JAYOSelect.state.frame);assert(s.liveModels<=1);samples.push(s.ms);}
   rows.push({id,clip:first.frame.clip,readyMs:Date.now()-started,peakSampleMs:Math.max(...samples),loaded:first.loaded});console.log('MOBILE',JSON.stringify(rows.at(-1)));
   if(i<23)await page.getByRole('button',{name:'Next fighter',exact:true}).click();
  }
  assert.equal(seen.size,24);assert.equal(errors.length,0,errors.join('\n'));
  // Compare visible pedestal + athlete on a representative selection for QA.
  await page.screenshot({path:process.env.JAYO_SCREENSHOT||'selection-mobile-final.png'});
  console.log('MOBILE BROWSER PASS: 24/24 live selected rigs, spotlight + winning clip, textured pedestal; 390x844 DPR3 emulation, adaptive render DPR<=1.5, no context loss/GL error');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
