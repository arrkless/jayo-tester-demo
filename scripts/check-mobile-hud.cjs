'use strict';
// Isolated mobile browser QA of production DOM/CSS and actual rendering helpers.
// No WebGL/rig dependency: this tests the HUD, not 3D combat or handset FPS.
// Run: JAYO_CHROMIUM=/usr/bin/chromium node qa/master-build/tests/battle-hud-browser.cjs
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../previews/latest-main'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const app=read('app.js'), html=read('index.html');
const mime={'.css':'text/css','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.json':'application/json'};
const stripped=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end(stripped);}
 const p=path.resolve(root,'.'+pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,...(process.env.JAYO_CHROMIUM?{executablePath:process.env.JAYO_CHROMIUM}:{}),args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{
   const root=document.querySelector('#battle-root');root.hidden=false;root.inert=false;
   for(const el of document.body.children)if(el!==root&&!['SCRIPT','LINK'].includes(el.tagName))el.hidden=true;
   const camera=document.createElement('button');camera.id='rangeCamera';document.querySelector('#stage').append(camera);
   document.querySelector('.arena-shell').classList.add('four-attacks');
   const control=document.querySelector('#evadeControl');control.dataset.positioning='true';control.dataset.defensePhase='idle';
   window.JAYOBoosts={label:()=>''};window.JAYOKeys={say:s=>s};window.JAYOProbability={snapshot:()=>({})};
   window.Worker=class{constructor(){window.testWorker=this;}terminate(){}postMessage(m){this.id=m.id;}};
  });
  for(const file of ['data.js','turn.js','timing-ui.js','momentum-ui.js'])await page.addScriptTag({url:'/'+file});
  const code=[
    app.slice(app.indexOf('const faceAsset='),app.indexOf('const STARTER=')),
    app.slice(app.indexOf('function pips('),app.indexOf('function teamHtml(')),
    'const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;let state={};',
    'const sample=i=>({athlete:TurnEngine.profileAthlete(ROSTER[i]),hp:100,energy:6,momentum:75,moves:[]});',
    'window.HUDTest={roster:ROSTER,paint(i,j,team=1){const p=sample(i),e=sample(j),stage=document.querySelector("#stage");stage.dataset.teamSize=String(team);document.querySelector(".arena-shell").classList.toggle("team-battle",team===3);paintBattleHud(document.querySelector("#pHud"),p,"YOU",e);paintBattleHud(document.querySelector("#eHud"),e,"OPPONENT",p);},timing(i){const f=sample(i),p=TurnEngine.attackTimingProfile(f);JAYOTimingHUD.attackFrame(p.centerMs,0,p,TurnEngine.attackTiming(0,0,f).quality,0);return p;},damage(i,j){const p=sample(i),e=sample(j);p.hp=83;p.energy=4;p.momentum=100;paintBattleHud(document.querySelector("#pHud"),p,"YOU",e);},reset(){state={};}};',
  ].join('\n');await page.addScriptTag({content:code});
  const roster=await page.evaluate(()=>HUDTest.roster.map(a=>({id:a.id,name:a.name})));assert.equal(roster.length,24);
  let samples=0;const clipping=[];
  for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[844,390],[1024,768]]){
   await page.setViewportSize({width,height});
   for(const team of [1,3]){
    for(let i=0;i<roster.length;i++){
     const j=(i+1)%roster.length;
     const result=await page.evaluate(async({i,j,team})=>{
      HUDTest.paint(i,j,team);
      const cards=[...document.querySelectorAll('#pHud,#eHud')];
      await Promise.all(cards.map(c=>c.querySelector('img').decode()));
      return cards.map(c=>{
       const box=c.getBoundingClientRect(),name=c.querySelector('h3'),face=c.querySelector('img'),energy=c.querySelector('.energy'),ult=c.querySelector('.momentum-row'),hp=c.querySelector('.hp-row');
       const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
       const side=c.querySelector('.hud-side-label');
       return {name:name.title,nameRect:rect(name),side:rect(side),src:face.getAttribute('src'),decoded:face.naturalWidth>0,face:rect(face),card:rect(c),hp:rect(hp),energy:rect(energy),ult:rect(ult),nameWidth:name.clientWidth,nameScroll:name.scrollWidth,energyScroll:energy.scrollWidth,energyWidth:energy.clientWidth,ultScroll:ult.scrollWidth,ultWidth:ult.clientWidth,display:getComputedStyle(face).display};
      });
     },{i,j,team});
     result.forEach((card,index)=>{
      assert(card.decoded&&card.display!=='none'&&card.face.width>0,JSON.stringify({width,team,card}));
      assert(card.src.includes(roster[index===0?i:j].id),card.src);
      assert(card.card.left>=0&&card.card.right<=width+1,JSON.stringify({width,team,card}));
      assert(card.hp.right<=card.card.right+1&&card.energy.right<=card.card.right+1&&card.ult.right<=card.card.right+1,JSON.stringify({width,team,card}));
      if(team===1&&width<height){
       const intersects=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
       assert(card.face.left>=card.card.left-1&&card.face.right<=card.card.right+1,JSON.stringify({width,card}));
       for(const field of ['nameRect','hp','energy','ult'])assert(!intersects(card.face,card[field]),'portrait overlaps '+field+' '+JSON.stringify({width,card}));
       if(card.side.width>0&&card.side.height>0)assert(!intersects(card.side,card.nameRect),'YOU badge overlaps name '+JSON.stringify({width,card}));
      }
      if(team===1&&(card.nameScroll>card.nameWidth+2||card.energyScroll>card.energyWidth+2||card.ultScroll>card.ultWidth+2))clipping.push({width,team,name:card.name,n:[card.nameWidth,card.nameScroll],e:[card.energyWidth,card.energyScroll],u:[card.ultWidth,card.ultScroll]});
      samples++;
     });
    }
   }
  }
  console.log('Portrait samples:',samples,'clipping:',JSON.stringify(clipping));
  assert.equal(clipping.length,0,'1v1 compact name/energy/ultimate clipping');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{HUDTest.paint(0,1);JAYOMomentum.reset(1);JAYOMomentum.initial({},1);testWorker.onmessage({data:{type:'estimate',id:testWorker.id,percent:46,trials:256}});});
  const mom=await page.evaluate(()=>{
   const c=document.querySelector('#momentumGraph'),ctx=c.getContext('2d'),pix=x=>[...ctx.getImageData(Math.floor(c.width*x),Math.floor(c.height/2),1,1).data];
   return {p:document.querySelector('#probPlayer').textContent,e:document.querySelector('#probOpponent').textContent,left:pix(.2),right:pix(.8),height:c.getBoundingClientRect().height};
  });
  assert.equal(mom.p,'46%');assert.equal(mom.e,'54%');assert(mom.left[1]>mom.left[0]&&mom.right[0]>mom.right[1]);assert.equal(mom.height,12);
  await page.locator('#probExpand').tap();assert.equal(await page.locator('#probExpand').getAttribute('aria-expanded'),'true');await page.locator('#probExpand').tap();
  for(let i=0;i<24;i++){
   const {profile,band}=await page.evaluate(i=>{const profile=HUDTest.timing(i),panel=document.querySelector('#timingPanel'),track=panel.querySelector('.timing-track'),green=panel.querySelector('.timing-green');return {profile,band:{left:parseFloat(panel.style.getPropertyValue('--timing-green-left')),width:parseFloat(panel.style.getPropertyValue('--timing-green-width')),marker:parseFloat(panel.style.getPropertyValue('--timing-progress')),height:track.getBoundingClientRect().height,radius:getComputedStyle(green).borderRadius,status:document.querySelector('#timingStatus').textContent}};},i);
   const end=profile.centerMs+profile.earlyLateRadiusMs+80;
   assert(Math.abs(band.left-(profile.centerMs-profile.perfectRadiusMs)/end*100)<1e-6);
   assert(Math.abs(band.width-2*profile.perfectRadiusMs/end*100)<1e-6);
   assert(Math.abs(band.marker-profile.centerMs/end*100)<1e-6);
   assert.equal(band.height,18);assert.equal(band.radius,'3px');assert.equal(band.status,'RELEASE NOW!');
  }
  await page.evaluate(()=>{HUDTest.paint(0,1);HUDTest.damage(0,1)});
  assert.equal(await page.locator('#pHud').getAttribute('data-ultimate-ready'),'true');
  assert.equal(await page.locator('#pHud .hp-row>span').textContent(),'83/100');
  assert.equal(await page.locator('#rangeCamera').evaluate(el=>getComputedStyle(el).display),'none');
  assert.deepEqual(errors,[]);
  console.log('HUD QA: '+samples+' actual portrait renders; 24 timing window equality checks; momentum 46:54 and expand/collapse; damage/energy/ultimate update; camera label hidden.');
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);server.close();process.exitCode=1;});
