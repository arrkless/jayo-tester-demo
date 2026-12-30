'use strict';
// Browser mobile emulation on the assembled shipping files. No physical-handset FPS claim.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../dist'));
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.webp':'image/webp','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}const f=fs.existsSync(p)&&fs.statSync(p).isDirectory()?path.join(p,'index.html'):p;const stat=fs.existsSync(f)&&fs.statSync(f);if(!stat||!stat.isFile()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':'public, max-age=3600'});fs.createReadStream(f).pipe(res);});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const motion=require(path.join(root,'sport-motion.js')),skins=JSON.parse(fs.readFileSync(path.join(root,'runtime-manifest.json'),'utf8')).selectionMobile.pedestalSkins;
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
  // Measure real rendered motion. A mobile software renderer can start a CSS
  // animation asynchronously: wait for running animations/frames and measured
  // travel rather than declaring success after a fixed sleep.
  const thumbSample=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.arena-card'),c=>{
   const media=c.querySelector('.arena-thumb'),img=media.querySelector('img'),label=c.querySelector('b');
   const m=media.getBoundingClientRect(),r=img.getBoundingClientRect(),l=label.getBoundingClientRect(),s=getComputedStyle(img);
   const anim=img.getAnimations().find(a=>a.animationName==='arenaThumbnailPan'),matrix=new DOMMatrixReadOnly(s.transform==='none'?undefined:s.transform);
   return {id:c.dataset.arena,asset:img.getAttribute('src'),decoded:img.complete&&img.naturalWidth===1280,
    clip:getComputedStyle(media).overflow==='hidden',covers:m.width>0&&m.height>0&&r.left<=m.left+1&&r.right>=m.right-1&&r.top<=m.top+1&&r.bottom>=m.bottom-1,
    labelClear:l.height>0&&l.top>=m.bottom-1,animation:s.animationName,duration:s.animationDuration,transform:s.transform,
    tx:matrix.m41,scale:matrix.m11,time:anim?.currentTime??null,playState:anim?.playState??null,
    bounds:[m.x,m.y,m.width,m.height,l.x,l.y,l.width,l.height]};
  }));
  const arenaIds=['sunstone','future','coliseum','jade','paradise'];
  const thumbnails=async(width,height)=>{
   if(page.viewportSize().width!==width||page.viewportSize().height!==height)await page.setViewportSize({width,height});
   const active=()=>page.waitForFunction(()=>Array.from(document.querySelectorAll('.arena-card .arena-thumb img')).length===5&&Array.from(document.querySelectorAll('.arena-card .arena-thumb img')).every(img=>img.getAnimations().some(a=>a.animationName==='arenaThumbnailPan'&&a.playState==='running'&&typeof a.currentTime==='number')),{},{timeout:20000,polling:'raf'});
   await active().catch(async e=>{console.error('THUMBNAIL ACTIVE FAILURE',width,height,JSON.stringify(await thumbSample()));throw e;});
   // Commit an actual paint at this viewport (including the headless mobile compositor).
   await page.screenshot({animations:'allow'});
   const a=await thumbSample();
   assert.deepEqual(a.map(x=>x.id),arenaIds);
   const verify=(t,b)=>{assert(t.decoded&&t.clip&&t.covers&&t.labelClear,t.id+' thumbnail crop/label/asset '+width+'x'+height+': '+JSON.stringify(t));assert.equal(t.animation,'arenaThumbnailPan');assert.equal(t.duration,'10s');assert(Math.abs(t.scale-1.13)<.005,t.id+' overscan scale '+t.scale);assert.deepEqual(t.bounds,b.bounds,t.id+' card or label moves');};
   a.forEach(t=>verify(t,t));
   const moved=new Set();let b=a;const deadline=Date.now()+20000;
   while(moved.size<5&&Date.now()<deadline){
    // Await a rendering frame and examine the compositor's actual transforms.
    await page.evaluate(()=>new Promise(resolve=>{const timeout=setTimeout(resolve,750);requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timeout);resolve();}));}));
    await wait(300);
    b=await thumbSample();
    for(let n=0;n<5;n++){verify(b[n],a[n]);if(Math.abs(b[n].tx-a[n].tx)>.12&&b[n].time>a[n].time)moved.add(b[n].id);}
   }
   assert.equal(moved.size,5,'Not all five thumbnails actually moved before the first tap: '+JSON.stringify({width,height,moving:[...moved],initial:a,final:b}));
   assert.equal(await page.locator('.arena-step canvas').count(),0,'no WebGL preview canvas');
   console.log('MAP THUMBNAILS PASS: '+width+'x'+height+' all five panning before first tap, clipped to stable cards and labels, same predecoded WebPs, no preview canvases');
  };
  const verifyArenaThumbnails=async({landscape=true}={})=>{
   assert((await thumbSample()).every(t=>t.animation==='none'),'thumbnail animation must be off on fighter screen');
   await page.getByRole('button',{name:'Choose arena',exact:true}).click({timeout:45000});
   await page.getByRole('heading',{name:'Choose your arena',exact:true}).waitFor({state:'visible',timeout:45000});
   await thumbnails(390,844);
   if(landscape)await thumbnails(844,390);
   for(const id of arenaIds){
    await page.locator('.arena-card[data-arena="'+id+'"]').click();
    assert.equal(await page.locator('.arena-card[aria-checked="true"]').getAttribute('data-arena'),id);
    assert.equal(await page.locator('.arena-big .arena-render:not([hidden])').getAttribute('data-arena'),id);
    const state=await page.locator('.arena-card[aria-checked="true"]').evaluate(c=>({check:getComputedStyle(c,'::after').content,label:getComputedStyle(c.querySelector('b')).color}));
    assert.equal(state.check,'none','selected arena must not have a checkmark');assert.equal(state.label,'rgb(184, 250, 53)','selected name is lime');
    const pan=await page.locator('.arena-big .arena-render:not([hidden])').evaluate(async img=>{
      const anim=img.getAnimations().find(a=>['arenaResponsivePan','arenaPreviewPan'].includes(a.animationName));
      if(!anim)throw Error('hero pan animation missing');
      const {duration}=anim.effect.getTiming(),name=anim.animationName;
      const original=img.getAttribute('style');
      const endpoints=[];
      try{
       // Restart the real CSS animation paused at either boundary. This avoids
       // stale compositor frames from seeking a running software-GPU animation
       // while preserving the actual CSS keyframes, timing and containing block.
       for(const [index,at] of [duration-25,2*duration-25].entries()){
        img.style.animationName='none';void img.offsetWidth;
        img.style.animationPlayState='paused, paused';
        img.style.animationDelay=(-at)+'ms, -220ms';
        img.style.animationName=name+', arenaPreviewReveal';
        void img.offsetWidth;
        const r=img.getBoundingClientRect(),m=img.parentElement.getBoundingClientRect();
        const target=index===0?m.left-m.width*.01:m.right-r.width+m.width*.01;
        endpoints.push({x:r.left,ratio:m.width,target,covered:r.left<=m.left+1&&r.right>=m.right-1&&r.top<=m.top+1&&r.bottom>=m.bottom-1,settled:Math.abs(r.left-target)<2,transform:getComputedStyle(img).transform});
       }
      }finally{if(original===null)img.removeAttribute('style');else img.setAttribute('style',original);}
      return {duration,endpoints};
    });
    assert.equal(pan.duration,12000);assert(pan.endpoints.every(e=>e.covered&&e.settled),'hero image covers both rendered turnarounds '+JSON.stringify({id,pan}));assert(Math.abs(pan.endpoints[1].x-pan.endpoints[0].x)>pan.endpoints[0].ratio*.13,'hero horizontal sweep exceeds 13% of viewport '+JSON.stringify({id,pan}));
    assert((await thumbSample()).every(t=>t.animation==='arenaThumbnailPan'&&t.covers&&t.labelClear),'thumbnail motion or clipping lost after selecting '+id);
   }
   await page.emulateMedia({reducedMotion:'reduce'});
   assert((await thumbSample()).every(t=>t.animation==='none'&&t.transform==='none'),'reduced motion must disable all five thumbnails');
   assert.equal(await page.locator('.arena-big .arena-render:not([hidden])').evaluate(e=>getComputedStyle(e).animationName),'none');
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.setViewportSize({width:390,height:844});
   await page.getByRole('button',{name:'Back to fighters',exact:true}).click();
   assert((await thumbSample()).every(t=>t.animation==='none'),'thumbnails continued animating outside map selection');
   assert.equal(errors.length,0,errors.join('\n'));
  };
  // Run before the long athlete loop as well, to catch map regressions immediately.
  await verifyArenaThumbnails();
  const rows=[],seen=new Set();
  for(let i=0;i<24;i++){
   const id=await page.evaluate(()=>window.JAYOSelect.state.picked);assert(!seen.has(id),'carousel repeated '+id);seen.add(id);
   const started=Date.now();
   await page.waitForFunction(id=>{const s=window.JAYOSelect.state,c=document.querySelector('.sel-card[aria-checked="true"]');return s.picked===id&&s.frame.liveModels===1&&s.lastCelebration?.id===id&&s.lastCelebration.clip&&s.lastCelebration.flash>.05&&c?.classList.contains('is-3d');},id,{timeout:30000}).catch(async e=>{console.error('SELECTOR TIMEOUT',id,await page.evaluate(()=>({state:window.JAYOSelect.state,row:document.querySelector('.sel-row').scrollLeft,card:document.querySelector('.sel-card[aria-checked=true]')?.className})));throw e;});
   await page.locator('.sel-card[aria-checked="true"] .sel-photo').evaluate(e=>e.decode());
   const first=await page.evaluate(()=>{const s=window.JAYOSelect.state,c=document.querySelector('.sel-card[aria-checked="true"]'),p=c.querySelector('.sel-pedestal'),photo=c.querySelector('.sel-photo'),gl=window.JAYOSelect._view().gl;return {frame:s.lastCelebration,fallback:photo.complete&&photo.naturalWidth===512&&photo.naturalHeight===512&&photo.src.includes('posed-idle-6'),pedestalSrc:p.getAttribute('src'),pedestal:p.complete&&p.naturalWidth===768&&p.naturalHeight===256&&p.getBoundingClientRect().width>0,glError:gl.getError(),lost:gl.isContextLost(),loaded:s.loaded.length};});
   assert(first.pedestal,id+' pedestal texture unavailable');assert(skins[id]&&first.pedestalSrc.includes('pedestal-'+skins[id]+'.webp'),id+' pedestal rarity mismatch');assert(first.fallback,id+' posed fallback unavailable');assert.equal(first.glError,0,id+' GL error');assert(!first.lost,id+' context lost');assert(first.frame.dpr<=1.5&&first.frame.dpr>=1,id+' DPR');
   const allowed=motion.celebrationsFor({id},'win').map(x=>x.name);assert(allowed.length&&allowed.every(n=>!/^Victory$|Generic/i.test(n))&&allowed.includes(first.frame.clip),id+' clip '+first.frame.clip);
   const samples=[];for(let j=0;j<5;j++){await wait(55);const s=await page.evaluate(()=>window.JAYOSelect.state.frame);assert(s.liveModels<=1);samples.push(s.ms);}
   rows.push({id,clip:first.frame.clip,pedestal:skins[id],readyMs:Date.now()-started,peakSampleMs:Math.max(...samples),loaded:first.loaded});console.log('MOBILE',JSON.stringify(rows.at(-1)));
   if(i<23)await page.getByRole('button',{name:'Next fighter',exact:true}).click();
  }
  assert.equal(seen.size,24);assert.equal(errors.length,0,errors.join('\n'));
  // Compare visible pedestal + athlete on a representative selection for QA.
  await page.screenshot({path:process.env.JAYO_SCREENSHOT||'selection-mobile-final.png'});
  await verifyArenaThumbnails({landscape:false});
  console.log('MOBILE BROWSER PASS: 24/24 live selected rigs, spotlight + winning clip, textured pedestal; 390x844 DPR3 emulation, adaptive render DPR<=1.5, no context loss/GL error');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
