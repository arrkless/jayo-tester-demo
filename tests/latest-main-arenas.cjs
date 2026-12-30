'use strict';
// The choose screen: a slider with any number of fighters, sport tabs, and two boxes that never hold the same fighter.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main')),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T='men-golf-tiger-woods',H='men-soccer-erling-haaland',V='men-cricket-virat-kohli',D='men-soccer-virgil-van-dijk',G='men-soccer-gianluigi-donnarumma';
function game(width,ids=null,calm=false,decodeMode='immediate'){
 let timers=[],W=width<=760?width:width-40,docs={},layoutHidden=false,onResize=null;const got=[],played=[];
 const el=(tag,over={})=>{const e=Object.assign({tag,q:{},children:[],dataset:{},attrs:{},style:{setProperty(){}},on:{},cls:new Set(),textContent:'',hidden:false,
  classList:{contains:c=>e.cls.has(c),add:c=>e.cls.add(c),remove:c=>e.cls.delete(c),toggle:(c,v)=>v?e.cls.add(c):e.cls.delete(c)},setAttribute(k,v){e.attrs[k]=String(v);},getAttribute:k=>e.attrs[k]??null,insertAdjacentHTML(){},
  addEventListener(t,f){e.on[t]=f;},prepend(...x){for(const c of x){c.parentElement=e;e.children.unshift(c);}},append(...x){for(const c of x){c.parentElement&&(c.parentElement.children=c.parentElement.children.filter(q=>q!==c));c.parentElement=e;e.children.push(c);}},focus(){},getBoundingClientRect:()=>({left:0,right:W,width:W,top:0,bottom:100}),
  querySelector:k=>k==='.sel-pedestal'?e.children.find(x=>x.className==='sel-pedestal')||null:(e.q??={})[k]??=el(k),querySelectorAll:()=>[],get childElementCount(){return e.children.length;},get firstElementChild(){return e.children[0]||(e.append(el('b'),el('small')),e.children[0]);},get lastElementChild(){return e.children.at(-1);},set innerHTML(v){e.children=[];for(const _ of v.matchAll(/<i>/g))e.append(el('i'));}},over);return e;};
 const html=read('index.html');ids??=[...html.matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
 const row=el('row',{clientWidth:W,scrollLeft:0,scrollWidth:100000,stuck:0,stuckAll:0,scrollTo({left,behavior}){if(this.stuckAll>0){this.stuckAll--;return;}if(this.stuck>0&&behavior==='smooth'){this.stuck--;return;}this.scrollLeft=left;}}),stage=el('stage');stage.append(row);
 const wide=W*(width<=760?.5:.26);
 const cards=ids.map(id=>{const c=el('card',{getBoundingClientRect:()=>({left:0,right:layoutHidden?0:wide,width:layoutHidden?0:wide,top:0,bottom:100})});c.dataset.id=id;c.querySelector('.sel-name b').textContent=id.split('-').pop();row.append(c);return c;});
 const boxes=['me','foe'].map(s=>{const b=el('box');b.dataset.slot=s;return b;}),rootEl=el('root'),q=rootEl.querySelector;
 rootEl.querySelector=k=>k==='.sel-row'?row:k==='.sel-stage'?stage:q(k);rootEl.querySelectorAll=k=>k==='.sel-card'?cards:k==='.vs-box'?boxes:[];
 const decodes=[],pending=[];const document={documentElement:el('html'),getElementById:id=>id==='opponentSelect'?rootEl:docs[id]??=el(id,{children:[el('span')]}),createElement:t=>el(t,t==='img'?{decode(){decodes.push(this.src);if(decodeMode==='controlled')return new Promise(resolve=>pending.push(resolve));if(decodeMode==='fallback'&&this.src.includes('/previews/'))return Promise.reject(Error('test: baked image unavailable'));return Promise.resolve();}}:{})};
 const previews=[],prepared=[],warmed=[];let previewStatus={ready:false,id:null};const win={JAYOArena3D:{preview:(host,id)=>previews.push(id),status:()=>previewStatus,stopPreview(){},warm:id=>warmed.push(id),prepare:id=>prepared.push(id),prepareBattle:async id=>prepared.push(id)},JAYORigs:{set:(s,id)=>played.push(s+' '+id),preload:async()=>{},keepOnly:k=>played.push('keep '+k.length),lineup:()=>({gl:{},free(){},drop:id=>{got.splice(got.indexOf(id),1);},load:async id=>(got.push(id),{athlete:{id}})})}};
 const ctx=vm.createContext({window:win,document,matchMedia:()=>({matches:calm}),innerWidth:width,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:f=>timers.push(f),clearTimeout(){timers=[];},console,setMap(){},map:{id:'jade'},rivals:[V],defaultIds:[H],Image:function(){return el('img');},ResizeObserver:class{constructor(fn){onResize=fn;}observe(){}}});
 let src=read('select.js');if(ids.some(i=>i.startsWith('x')))src=src.replace('const STAND={','const STAND={...window.X,');
 vm.runInContext(read('data.js')+';for(let i=0;i<20;i++)ROSTER.push({id:"x"+i,name:"X "+i,role:"Guard",sport:i%2?"nba":"nfl"});'+src,ctx);
 const S=win.JAYOSelect;let out;const open=first=>{out=S.open(first);};
 return {S,row,cards:row.children,boxes,tabs:q('.sel-tabs').children,start:docs.selStart,back:docs.selBack,got,played,open,get out(){return out;},w:wide,previews,prepared,warmed,decodes,pending,arenaCards:q('.arena-row').children,arenaHost:docs.arenaPreview,arenaName:docs.arenaPreviewName,stage,arrows:stage.children.filter(c=>c.cls.size||/arrow/.test(c.className||'')),
  resizeHidden(hidden){layoutHidden=hidden;onResize?.();},
  tick(){const t=timers;timers=[];t.forEach(f=>f());return t.length;},
  swipe(dx){const evt={button:0,isPrimary:true,pointerId:1,clientX:200,clientY:100,target:{closest:()=>null},cancelable:true,preventDefault(){}};stage.on.pointerdown(evt);stage.on.pointermove({...evt,clientX:200+dx});stage.on.pointerup({...evt,clientX:200+dx});this.tick();}};
}
const both=g=>[g.S.state.warrior,g.S.state.opponent];
(async()=>{
 const ids=['sunstone','future','coliseum','jade','paradise'];
 const manifest=JSON.parse(read('runtime-manifest.json')),availability=manifest.arenaAvailability;
 const baked=manifest.arenaSelectorPreviews;
 assert.equal(baked.version,'arena-preview-6','map fixes: intentional preview revisions must update the cache contract');
 assert.deepEqual(baked.size,[1280,720]);assert.deepEqual(baked.assets.map(a=>a.id),ids);
 assert(read('index.html').includes('select.js?v='+manifest.selectionMobile.version+'"'),'stale arena selector JavaScript cache key');
 assert(read('index.html').includes('select.css?v='+manifest.selectionMobile.version+'"'),'stale arena selector CSS cache key');
 // The partial root dist staging HTML is also copied into choose-opponent by release syncs.
 const rootIndex=process.env.JAYO_ROOT_INDEX||path.join(root,'index.html');
 if(fs.existsSync(rootIndex)){const staged=fs.readFileSync(rootIndex,'utf8');assert(staged.includes('select.js?v='+manifest.selectionMobile.version+'"')&&staged.includes('select.css?v='+manifest.selectionMobile.version+'"'),'staging dist/index.html cache keys must match the protected map picker release');}
 assert(/\.arena-big\s+\.arena-render\[hidden\]\s*\{[^}]*display\s*:\s*none\s*!important/.test(read('select.css')),'inactive frames must be hidden');
 assert(!/JAYOArena3D\?\.preview\(/.test(read('select.js')),'do not restore the picker image-to-WebGL handoff');
 // Map fixes: the 12-second cinematic pan is a compositor transform on the selected
 // decoded hero and five independently clipped thumbnails, without new GLB/canvas requests.
 const motion=baked.motion,css=read('select.css');
 assert.deepEqual(motion,{type:'compositor-only selected-frame pan',durationMs:12000,direction:'alternate',translatePercent:7.5,overscanScale:1.17,initialDelayMs:-6000,responsiveGeometry:'natural 16:9 cover overflow with 1% edge guard',reducedMotion:'static',thumbnails:{"type":"compositor-only clipped thumbnail pan","count":5,"durationMs":10000,"direction":"alternate","translatePercent":5.8,"overscanScale":1.13,"reducedMotion":"static","active":"arena picker only","additionalAssets":0,"additionalWebGLContexts":0,"initialDelayMs":-1500,"promotion":"visible picker only"}});
 const heroSelector='#opponentSelect[data-step="arena"]:not([hidden]) .arena-big .arena-render:not([hidden])';
 const heroRules=css.split(heroSelector).slice(1).map(x=>x.slice(x.indexOf('{')+1,x.indexOf('}')));
 assert.equal(heroRules.length,2,'fallback and responsive pan target only the visible selected hero');
 assert(/animation:\s*arenaPreviewPan 12s ease-in-out infinite alternate,arenaPreviewReveal 220ms ease-out both;animation-delay:-6s,0s;/.test(heroRules[0]),'centered-on-entry 12-second fallback pan');
 assert(/will-change:\s*transform/.test(heroRules[0]),'selected hero promoted to compositor');
 assert(/@keyframes arenaPreviewPan\s*\{\s*from\{transform:translate3d\(-7\.5%,0,0\) scale\(1\.17\)\}\s*to\{transform:translate3d\(7\.5%,0,0\) scale\(1\.17\)\}/.test(css),'fallback pan endpoints and overscan');
 assert(motion.translatePercent<(motion.overscanScale-1)*50,'overscan covers travel without unpainted edges');
 assert(/animation:\s*arenaResponsivePan 12s ease-in-out infinite alternate,arenaPreviewReveal 220ms ease-out both;animation-delay:-6s,0s;/.test(heroRules[1]),'responsive panorama starts centered');
 assert(css.includes('width:max(117cqw,177.778cqh);height:max(100cqh,65.8125cqw)'),'use natural wide image overflow on tall displays');
 assert(css.includes('from{transform:translate3d(calc(-100% + 51cqw),-50%,0)}')&&css.includes('to{transform:translate3d(-51cqw,-50%,0)}'),'responsive edge guards');
 assert(/@media\s*\(prefers-reduced-motion:reduce\)\s*\{\s*#opponentSelect\[data-step="arena"\] \.arena-big \.arena-render:not\(\[hidden\]\)\s*\{[^}]*animation:none!important;transform:none!important;will-change:auto/.test(css),'fallback reduced motion');
 assert(css.includes('animation:none!important;transform:translate3d(-50%,-50%,0)!important;will-change:auto'),'responsive reduced motion centers the static frame');
 assert(!/\.arena-card\[aria-checked="true"\]::after/.test(css),'no selection checkmark');
 assert(css.includes('.arena-card[aria-checked="true"] b{color:var(--lime)'),'selected name uses lime alongside the outline');
 const thumbSelector='#opponentSelect[data-step="arena"]:not([hidden]) .arena-card .arena-thumb img';
 const thumbRules=css.split(thumbSelector).slice(1).map(x=>x.slice(x.indexOf('{')+1,x.indexOf('}')));
 assert.equal(thumbRules.length,2,'thumbnail motion must be limited to visible arena picker and reduced-motion override');
 assert(/animation:\s*arenaThumbnailPan 10s ease-in-out infinite alternate;/.test(thumbRules[0]),'all 5 thumbnails must pan immediately, independent of selection');
 assert(/animation-delay:-1\.5s;/.test(thumbRules[0]),'first thumbnail begins mid-pan, not at a stationary turnaround');
 assert(/will-change:transform/.test(thumbRules[0])&&!/background-image|filter:/.test(thumbRules[0]),'only visible small thumbnail transforms are composited, with no extra file or filter work');
 assert(/@keyframes arenaThumbnailPan\s*\{\s*from\{transform:translate3d\(-5\.8%,0,0\) scale\(1\.13\)\}\s*to\{transform:translate3d\(5\.8%,0,0\) scale\(1\.13\)\}/.test(css),'thumbnail pan endpoints');
 assert(motion.thumbnails.translatePercent<(motion.thumbnails.overscanScale-1)*50,'thumbnail overscan prevents exposed edges');
 assert(/\.arena-card \.arena-thumb\{[^}]*overflow:hidden;contain:paint/.test(css),'moving pixels must stay inside static thumbnail window');
 assert(/\.arena-card \.arena-thumb img\{[^}]*position:absolute;inset:0;[^}]*width:100%;height:100%/.test(css),'pan cannot move labels or resize cards');
 assert(/@media \(prefers-reduced-motion:reduce\)\{\s*#opponentSelect\[data-step="arena"\]:not\(\[hidden\]\) \.arena-card \.arena-thumb img\{\s*animation:none!important;transform:none!important;will-change:auto/.test(css),'reduced motion disables all five thumbnails');
 // Map fixes baseline: a deliberate arena GLB edit must regenerate its preview and update this fingerprint.
 const sourceGlbSha256={"sunstone":"a1e523e6d5b3096443c32d4e2777de176826a6ffddaabeff7b47c7c9d0022acf","future":"b3dd0a5b65569db744061e4d0af00f7b5ea6530d4cc1a6f3f8d91a08012dc9b9","coliseum":"3381815f2cd2f4aa25262225bcd98ed238a02eab808761d285af7108b5bab2c9","jade":"8226c9f023dadf5baf9db28a76d4c1e632d057347fa915b9b74a851e80290aa9","paradise":"0f1cafabf37f7eb34a1fcf50fe8453ace2e9e96ef65153c87d03c80262540fb9"};
 let bytes=0;for(const a of baked.assets){const file=fs.readFileSync(path.join(root,a.file));assert.equal(file.length,a.bytes);assert.equal(file.toString('ascii',0,4),'RIFF');assert.equal(file.toString('ascii',8,12),'WEBP');assert.equal(require('node:crypto').createHash('sha256').update(file).digest('hex'),a.sha256);bytes+=file.length;
 const glb=fs.readFileSync(path.join(root,'assets/arenas/'+a.id+'.glb'));
 assert.equal(require('node:crypto').createHash('sha256').update(glb).digest('hex'),sourceGlbSha256[a.id],'arena GLB changed: rebake preview and update provenance for '+a.id);}
 assert(bytes<650000,'all five mobile preview assets within 650 KB budget');
 assert.equal(availability.selectionEnabled,true);assert.deepEqual(availability.available.map(a=>a.id),ids);assert.deepEqual(availability.comingSoon,[]);
 let orderedPairs=0;for(const width of [320,390,430,768,844,1440]){
  const g=game(width);g.open(true);
  const on=()=>[...g.tabs].findIndex(b=>b.cls.has('on'));
  assert.deepEqual(both(g),[H,V]);assert.equal(on(),1);assert(g.cards.every(c=>!c.hidden));assert(g.arrows.every(b=>!b.hidden));
  const golf=g.tabs.find(b=>b.textContent==='Golf');assert(golf&&!golf.disabled);golf.onclick();assert.equal(g.S.state.picked,T);assert.deepEqual(both(g),[H,T]);assert(g.cards.every(c=>!c.hidden));
  g.tabs[0].onclick();assert.equal(on(),0);assert(g.S.state.picked.includes('-soccer-'));assert.notEqual(...both(g));
  const d=g.cards.find(c=>c.dataset.id===D);d.onclick();while(g.tick());assert.equal(g.S.state.picked,D);assert.equal(g.row.scrollLeft,g.cards.indexOf(d)*g.w);
  // Full-length swipes continue across sport boundaries.
  g.swipe(-g.w*3.1);assert.equal(g.S.state.picked,g.cards[Math.min(g.cards.indexOf(d)+3,g.cards.length-1)].dataset.id);
  g.swipe(g.w*2.1);assert.equal(g.S.state.picked,g.cards[Math.max(0,Math.min(g.cards.indexOf(d)+3,g.cards.length-1)-2)].dataset.id);
  golf.onclick();g.boxes[0].onclick();assert.equal(on(),0);assert.deepEqual(both(g),[H,T]);g.tabs[1].onclick();assert.deepEqual(both(g),[V,T]);
  g.boxes[1].onclick();assert.equal(on(),7);assert.deepEqual(both(g),[V,T]);
  g.start.onclick();assert.equal(g.S.state.step,'opponent');assert.equal(g.start.disabled,true);await new Promise(r=>setImmediate(r));assert.equal(g.S.state.step,'arena');assert.equal(g.start.disabled,false);assert.equal(g.arenaCards.length,5);assert.equal(g.decodes.length,10);assert.equal(g.arenaHost.dataset.previewMode,'baked');
  assert.deepEqual(g.arenaCards.map(c=>c.dataset.arena),ids);
  const mountedThumbs=g.arenaCards.map(c=>{assert.equal(c.children.length,2);const [media,label]=c.children;assert.equal(media.className,'arena-thumb');assert.equal(media.attrs['aria-hidden'],'true');assert.equal(media.children.length,1);assert.equal(media.children[0].tag,'img');assert.equal(label.tag,'b');assert.equal(label.textContent,c.attrs['aria-label']);assert(media.children[0].src.includes('/previews/'+c.dataset.arena+'.webp'));return media;});
  assert.equal(new Set(mountedThumbs).size,5,'all five clipped moving frames present before any selection');
  const mounted=g.arenaHost.children.filter(x=>x.className==='arena-render');
  assert.equal(mounted.length,5);
  const verify=(c)=>{const id=c.dataset.arena;assert.equal(c.attrs.role,'radio');assert.equal(g.S.state.arena,id);assert.equal(g.previews.length,0,'no preview WebGL canvas requests');assert.equal(g.arenaHost.dataset.renderedArena,id);
   const hero=g.arenaHost.children.filter(x=>x.className==='arena-render'&&!x.hidden);assert.equal(hero.length,1);assert.equal(hero[0],mounted.find(x=>x.dataset.arena===id));assert.equal(hero[0].src,c.children[0].children[0].src);assert(hero[0].src.includes('/previews/'+id+'.webp'));
   assert.equal(g.arenaName.textContent,c.attrs['aria-label']);assert.deepEqual(g.arenaCards.filter(x=>x.attrs['aria-checked']==='true'),[c]);assert.equal(g.arenaHost.dataset.loading,'false');
   assert.deepEqual(g.arenaHost.children.filter(x=>x.className==='arena-render'),mounted,'do not recreate preview DOM on tap');assert.deepEqual(g.arenaCards.map(c=>c.children[0]),mountedThumbs,'do not recreate or restart thumbnail animations on tap');};
  const prewarmCount=g.warmed.length;
  for(const a of g.arenaCards)for(const b of g.arenaCards){a.onclick();verify(a);b.onclick();verify(b);orderedPairs++;}
  assert.equal(g.decodes.length,10,'selection never initiates new decodes');assert.equal(g.warmed.length,prewarmCount,'rapid taps must not prewarm every model');
  g.tick();assert.deepEqual(g.warmed.slice(prewarmCount),['paradise'],'only settled map prewarms battle model');
  assert.equal(g.S.state.arena,'paradise');g.arenaCards[4].onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(g.S.state.arena,'sunstone');
  g.back.onclick();assert.equal(g.S.state.step,'opponent');assert.deepEqual(both(g),[V,T]);assert.equal(g.prepared.at(-1),'jade');
  g.start.onclick();assert.equal(g.S.state.step,'arena');g.arenaCards[4].onclick();const starting=g.start.onclick();assert.equal(g.start.disabled,true);assert.equal(g.S.state.open,true);await starting;
  assert.deepEqual(g.played.slice(-3),['keep 2','p '+V,'e '+T]);assert.equal(g.prepared.at(-1),'paradise');assert.deepEqual({...await g.out},{me:V,foe:T,arena:'paradise'});
  for(const id of ids){g.open(false);g.start.onclick();assert.equal(g.S.state.arena,'jade');g.arenaCards.find(c=>c.dataset.arena===id).onclick();g.start.onclick();assert.equal((await g.out).arena,id);}
  g.open(false);g.start.onclick();g.arenaCards[0].onclick();g.back.onclick();g.back.onclick();assert.equal(await g.out,null);assert.equal(g.prepared.at(-1),'jade');
 }
 assert.equal(orderedPairs,150,'all 25 ordered pairs across 6 widths');
 // Delayed decode: don't expose the picker until ALL ten card/hero decode promises finish.
 const cold=game(390,null,false,'controlled');cold.open(true);cold.start.onclick();
 assert.equal(cold.S.state.step,'opponent');assert.equal(cold.start.disabled,true);assert.equal(cold.pending.length,10);
 cold.pending.slice(0,9).forEach(r=>r());await new Promise(r=>setImmediate(r));assert.equal(cold.S.state.step,'opponent');assert.equal(cold.arenaHost.dataset.loading,'true');
 cold.pending[9]();await new Promise(r=>setImmediate(r));assert.equal(cold.S.state.step,'arena');assert.equal(cold.start.disabled,false);assert.equal(cold.previews.length,0);
 // Back while loading: a late decode MUST NOT reopen a cancelled selector.
 const cancelled=game(390,null,false,'controlled');cancelled.open(false);cancelled.start.onclick();cancelled.back.onclick();
 assert.equal(await cancelled.out,null);cancelled.pending.forEach(r=>r());await new Promise(r=>setImmediate(r));assert.equal(cancelled.S.state.open,false);assert.equal(cancelled.S.state.step,'opponent');
 cancelled.open(false);cancelled.start.onclick();assert.equal(cancelled.S.state.step,'arena');
 // A decode failure stays on one matching legacy still; never swap to a live canvas.
 const fallback=game(390,null,false,'fallback');fallback.open(true);fallback.start.onclick();await new Promise(r=>setImmediate(r));
 assert.equal(fallback.S.state.step,'arena');assert.equal(fallback.decodes.length,20);
 for(const c of fallback.arenaCards){c.onclick();const frame=fallback.arenaHost.children.filter(x=>x.className==='arena-render'&&!x.hidden);assert.equal(frame.length,1);assert.equal(frame[0].src,c.children[0].children[0].src);assert(frame[0].src.includes('/arenas/'+c.dataset.arena+'.webp'));assert.equal(fallback.previews.length,0);}
 // Stale scroll-settling frames and retargeting must not change the chosen athlete.
 for(const width of [390,1440])for(const stuck of [1,2,9]){
  const g=game(width);g.open(true);g.tabs[0].onclick();while(g.tick());
  for(const c of g.cards){g.row.stuck=stuck;c.onclick();for(let k=0;k<12&&g.tick();k++)assert.equal(g.S.state.picked,c.dataset.id);
   assert(Math.abs(g.row.scrollLeft-g.cards.indexOf(c)*g.w)<1);assert.equal(g.S.state.settling,false,'selected rig must not stay gated by a pending carousel target');}
 }
 // A compositor may ignore even the first instant recenter during rotation.
 // The last forced snap must clear the moving state without another scroll event.
 const stalled=game(390);stalled.open(true);while(stalled.tick());
 stalled.row.stuckAll=4;const target=stalled.cards.find(c=>c.dataset.id===D);target.onclick();
 for(let i=0;i<12&&stalled.tick();i++);
 assert.equal(stalled.S.state.picked,D);assert.equal(stalled.row.scrollLeft,stalled.cards.indexOf(target)*stalled.w);
 assert.equal(stalled.S.state.settling,false,'final forced snap must release the 3D render gate');
 stalled.start.onclick();await new Promise(r=>setImmediate(r));
 stalled.resizeHidden(true);assert.equal(stalled.S.state.settling,false,'hidden row resize must not create a fictitious scroll target');
 stalled.resizeHidden(false);stalled.back.onclick();assert.equal(stalled.S.state.picked,D);
 assert.equal(stalled.S.state.settling,false,'return from arena must center immediately');
 for(const n of [4,9,20])for(const w of [390,1440]){
  const ids=[H,V,...Array.from({length:n-2},(_,i)=>'x'+i)],g=game(w,ids);g.open(true);g.tabs[4].onclick();
  assert(g.cards.length===n);assert(g.got.length<n||n<=4);
  for(const c of g.cards){c.onclick();assert.equal(g.S.state.picked,c.dataset.id);assert(Math.abs(g.row.scrollLeft-g.cards.indexOf(c)*g.w)<.01);assert.notEqual(...both(g));}
  while(g.tick());await new Promise(r=>setImmediate(r));assert.equal(new Set(g.got).size,g.got.length);assert(g.got.includes(g.cards.at(-1).dataset.id));assert(g.got.length<=(w<761?7:9));
 }
 assert(!/\b(rare|epic|legendary)\b/i.test(read('index.html').split('id="battle-root"')[0]),'no rarity labels');
 assert(/hudName\(a\.name\)/.test(read('app.js')),'long names are shortened in the health panels');
 // Exercise actual battlefield routing without starting unrelated battle systems.
 let grounded=0;const ctx=vm.createContext({groundArena(){grounded++},$:(id)=>id==='#arenaName'?label:stage});
 const label={textContent:''},stage={dataset:{}};
 vm.runInContext(read('data.js')+';let map=ARENAS[0];'+read('app.js').match(/function setMap\(choice=map\)\{[^\n]+\}/)[0],ctx);
 for(const id of ids){assert.equal(vm.runInContext('setMap("'+id+'").id',ctx),id);assert.equal(stage.dataset.arena,id);assert.equal(vm.runInContext('setMap().id',ctx),id);assert(label.textContent.length);}
 assert.equal(vm.runInContext('setMap("unavailable").id',ctx),'sunstone');assert.equal(grounded,11);
 assert(read('app.js').includes('setMap(pick?.arena||map);newBattle(true)'));
 assert(read('app.js').includes('setMap(pick.arena||map);newBattle()'));
 console.log('MAP FIXES PASS: 150 ordered preview pairs across 6 widths, 30 map-start paths, slow/cancelled/fallback decode, asset/cache provenance, 12-second hero + five 10-second thumbnail pans before selection, safe overscan and reduced motion, preserved fighter choices and battle routing');
})().catch(e=>{console.error(e);process.exit(1)});

