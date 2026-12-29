'use strict';
// Mobile-browser emulation using actual WebGL drawing, not a mocked renderer.
// Usage: node scripts/check-mobile-head.cjs site/latest-main [artifact directory]
const {chromium,devices}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site/latest-main'),out=path.resolve(process.argv[3]||'mobile-head-results');
fs.mkdirSync(out,{recursive:true});
const html='<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"><title>JAYO mobile rig QA</title><style>html,body{margin:0;background:#182438;color:#fff;overflow:hidden}#stage{position:relative;width:100vw;height:68vh;max-height:560px;overflow:hidden}#pFighter,#eFighter{position:absolute;top:5%;width:48%;height:90%;}#pFighter{left:0}#eFighter{right:0}canvas{width:100%;height:100%}</style><div id="stage"><div id="pFighter"></div><div id="eFighter"></div></div><script src="data.js"></script><script src="sport-motion.js"></script><script src="rigs.js"></script>';
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname==='/__mobile_qa'){res.setHeader('Content-Type','text/html');return res.end(html);}
 const f=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('not found');}
 if(f.endsWith('.js'))res.setHeader('Content-Type','application/javascript');else if(f.endsWith('.webp'))res.setHeader('Content-Type','image/webp');else if(f.endsWith('.png'))res.setHeader('Content-Type','image/png');else res.setHeader('Content-Type','application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/__mobile_qa';
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 const results=[];
 try{
 for(const profile of ['iPhone 13','Pixel 7']){
  const {defaultBrowserType,...device}=devices[profile];const ctx=await browser.newContext({...device,reducedMotion:'no-preference'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);await page.waitForFunction(()=>typeof JAYORigs!=='undefined'&&typeof ROSTER!=='undefined');
  const roster=await page.evaluate(()=>ROSTER.map(a=>({id:a.id,name:a.name})));assert.equal(roster.length,24);
  const info=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,mobile:matchMedia('(pointer: coarse)').matches}));
  const rows=[];
  for(const a of roster){
   const row=await page.evaluate(async a=>{
    const start=performance.now();JAYORigs.keepOnly([a.id]);await JAYORigs.set('e',a.id);
    const status=JAYORigs.status('e');if(!status.ready)throw Error(a.name+' model unavailable');
    JAYORigs.health('e',100,'body',0);
    const clips=['Head_Clutch','Deflect_Head','Failed_Rally_Head'].map(name=>JAYORigs.verifyOne('e',name));
    const played=JAYORigs.play('e','Head_Clutch',true);
    await new Promise(r=>setTimeout(r,220));const playback=JAYORigs.status('e');
    JAYORigs.health('e',55,'head',.65);await new Promise(r=>setTimeout(r,90));
    const sustained=JAYORigs.verifyInjury('e','head'),still=sustained.images?.find(x=>x.label==='Injury')||sustained.images?.at(-1);delete sustained.images;
    let nonblank=false;if(still?.src){const img=new Image();img.src=still.src;await img.decode();const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');g.drawImage(img,0,0,64,64);const data=g.getImageData(0,0,64,64).data;let filled=0,colors=new Set();for(let i=0;i<data.length;i+=4){if(data[i+3]>10){filled++;colors.add((data[i]>>4)+'/'+(data[i+1]>>4)+'/'+(data[i+2]>>4));}}nonblank=filled>10&&colors.size>5;}
    JAYORigs.health('e',100,'body',0);JAYORigs.reset();
    return {id:a.id,name:a.name,clips,sustained,played,playback:{clip:playback.clip,time:playback.time},nonblank,elapsedMs:Math.round(performance.now()-start),ok:status.ready&&clips.every(c=>c.ok&&c.draws>0)&&played&&playback.clip==='Head_Clutch'&&sustained.ok&&sustained.draws>0&&nonblank,image:still?.src};
   },a);
   const {image,...record}=row;rows.push(record);if(image)fs.writeFileSync(path.join(out,profile.replace(/ /g,'-')+'-'+a.id+'.png'),Buffer.from(image.split(',')[1],'base64'));
   console.log(profile,a.name,row.ok?'PASS':'FAIL',row.elapsedMs+'ms');assert.equal(row.ok,true,JSON.stringify(record));
  }
  assert.deepEqual(errors,[]);results.push({profile,info,passed:rows.filter(r=>r.ok).length,rows});fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));await ctx.close();
 }
 console.log('Mobile WebGL head injury QA: 48/48 athlete/device checks passed.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
