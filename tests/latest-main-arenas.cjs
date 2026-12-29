'use strict';
// The choose screen: a slider with any number of fighters, sport tabs, and two boxes that never hold the same fighter.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main')),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T='men-golf-tiger-woods',H='men-soccer-erling-haaland',V='men-cricket-virat-kohli',D='men-soccer-virgil-van-dijk',G='men-soccer-gianluigi-donnarumma';
function game(width,ids=null,calm=false){
 let timers=[],W=width<=760?width:width-40,docs={};const got=[],played=[];
 const el=(tag,over={})=>{const e=Object.assign({tag,q:{},children:[],dataset:{},attrs:{},style:{setProperty(){}},on:{},cls:new Set(),textContent:'',hidden:false,
  classList:{add:c=>e.cls.add(c),remove:c=>e.cls.delete(c),toggle:(c,v)=>v?e.cls.add(c):e.cls.delete(c)},setAttribute(k,v){e.attrs[k]=String(v);},getAttribute:k=>e.attrs[k]??null,insertAdjacentHTML(){},
  addEventListener(t,f){e.on[t]=f;},append(...x){for(const c of x){c.parentElement&&(c.parentElement.children=c.parentElement.children.filter(q=>q!==c));c.parentElement=e;e.children.push(c);}},focus(){},getBoundingClientRect:()=>({left:0,right:W,width:W,top:0,bottom:100}),
  querySelector:k=>(e.q??={})[k]??=el(k),querySelectorAll:()=>[],get childElementCount(){return e.children.length;},get firstElementChild(){return e.children[0]||(e.append(el('b'),el('small')),e.children[0]);},get lastElementChild(){return e.children.at(-1);},set innerHTML(v){e.children=[];for(const _ of v.matchAll(/<i>/g))e.append(el('i'));}},over);return e;};
 const html=read('index.html');ids??=[...html.matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
 const row=el('row',{clientWidth:W,scrollLeft:0,scrollWidth:100000,stuck:0,scrollTo({left,behavior}){if(this.stuck>0&&behavior==='smooth'){this.stuck--;return;}this.scrollLeft=left;}}),stage=el('stage');stage.append(row);
 const wide=W*(width<=760?.5:.26);
 const cards=ids.map(id=>{const c=el('card',{getBoundingClientRect:()=>({left:0,right:wide,width:wide,top:0,bottom:100})});c.dataset.id=id;c.querySelector('.sel-name b').textContent=id.split('-').pop();row.append(c);return c;});
 const boxes=['me','foe'].map(s=>{const b=el('box');b.dataset.slot=s;return b;}),rootEl=el('root'),q=rootEl.querySelector;
 rootEl.querySelector=k=>k==='.sel-row'?row:k==='.sel-stage'?stage:q(k);rootEl.querySelectorAll=k=>k==='.sel-card'?cards:k==='.vs-box'?boxes:[];
 const decodes=[];const document={documentElement:el('html'),getElementById:id=>id==='opponentSelect'?rootEl:docs[id]??=el(id,{children:[el('span')]}),createElement:t=>el(t,t==='img'?{decode(){decodes.push(this.src);return Promise.resolve();}}:{})};
 const previews=[],prepared=[],warmed=[];let previewStatus={ready:false,id:null};const win={JAYOArena3D:{preview:(host,id)=>previews.push(id),status:()=>previewStatus,stopPreview(){},warm:id=>warmed.push(id),prepare:id=>prepared.push(id)},JAYORigs:{set:(s,id)=>played.push(s+' '+id),preload:async()=>{},keepOnly:k=>played.push('keep '+k.length),lineup:()=>({gl:{},free(){},drop:id=>{got.splice(got.indexOf(id),1);},load:async id=>(got.push(id),{athlete:{id}})})}};
 const ctx=vm.createContext({window:win,document,matchMedia:()=>({matches:calm}),innerWidth:width,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:f=>timers.push(f),clearTimeout(){timers=[];},console,setMap(){},map:{id:'jade'},rivals:[V],defaultIds:[H],Image:function(){return el('img');}});
 let src=read('select.js');if(ids.some(i=>i.startsWith('x')))src=src.replace('const STAND={','const STAND={...window.X,');
 vm.runInContext(read('data.js')+';for(let i=0;i<20;i++)ROSTER.push({id:"x"+i,name:"X "+i,role:"Guard",sport:i%2?"nba":"nfl"});'+src,ctx);
 const S=win.JAYOSelect;let out;const open=first=>{out=S.open(first);};
 return {S,row,cards:row.children,boxes,tabs:q('.sel-tabs').children,start:docs.selStart,back:docs.selBack,got,played,open,get out(){return out;},w:wide,previews,prepared,warmed,decodes,arenaCards:q('.arena-row').children,arenaHost:docs.arenaPreview,arenaName:docs.arenaPreviewName,stage,arrows:stage.children.filter(c=>c.cls.size||/arrow/.test(c.className||'')),
  tick(){const t=timers;timers=[];t.forEach(f=>f());return t.length;},
  swipe(dx){const evt={button:0,isPrimary:true,pointerId:1,clientX:200,clientY:100,target:{closest:()=>null},cancelable:true,preventDefault(){}};stage.on.pointerdown(evt);stage.on.pointermove({...evt,clientX:200+dx});stage.on.pointerup({...evt,clientX:200+dx});this.tick();}};
}
const both=g=>[g.S.state.warrior,g.S.state.opponent];
(async()=>{
 const ids=['sunstone','future','coliseum','jade','paradise'];
 const manifest=JSON.parse(read('runtime-manifest.json')),availability=manifest.arenaAvailability;
 const baked=manifest.arenaSelectorPreviews;
 assert.equal(baked.version,'arena-preview-3');assert.deepEqual(baked.assets.map(a=>a.id),ids);
 let bytes=0;for(const a of baked.assets){const file=fs.readFileSync(path.join(root,a.file));assert.equal(file.length,a.bytes);assert.equal(file.toString('ascii',0,4),'RIFF');assert.equal(file.toString('ascii',8,12),'WEBP');assert.equal(require('node:crypto').createHash('sha256').update(file).digest('hex'),a.sha256);bytes+=file.length;}
 assert(bytes<650000,'all five mobile preview assets within 650 KB budget');
 assert.equal(availability.selectionEnabled,true);assert.deepEqual(availability.available.map(a=>a.id),ids);assert.deepEqual(availability.comingSoon,[]);
 for(const width of [320,390,430,768,1440]){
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
  for(const c of g.arenaCards){assert.equal(c.attrs.role,'radio');c.onclick();assert.equal(g.S.state.arena,c.dataset.arena);assert.equal(g.previews.length,0);assert.equal(g.arenaHost.dataset.renderedArena,c.dataset.arena);const hero=g.arenaHost.children.filter(x=>x.className==='arena-render'&&!x.hidden);assert.equal(hero.length,1);assert.equal(hero[0].dataset.arena,c.dataset.arena);assert.equal(hero[0].src,c.children[0].src);assert(hero[0].src.includes('/previews/'+c.dataset.arena+'.webp'));assert.equal(g.arenaCards.filter(c=>c.attrs['aria-checked']==='true').length,1);}
  assert.equal(g.S.state.arena,'paradise');g.arenaCards[4].onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(g.S.state.arena,'sunstone');
  g.back.onclick();assert.equal(g.S.state.step,'opponent');assert.deepEqual(both(g),[V,T]);assert.equal(g.prepared.at(-1),'jade');
  g.start.onclick();assert.equal(g.S.state.step,'arena');g.arenaCards[4].onclick();g.start.onclick();
  assert(g.played.includes('p '+V)&&g.played.includes('e '+T));assert.equal(g.played.at(-1),'keep 2');assert.deepEqual({...await g.out},{me:V,foe:T,arena:'paradise'});
  for(const id of ids){g.open(false);g.start.onclick();assert.equal(g.S.state.arena,'jade');g.arenaCards.find(c=>c.dataset.arena===id).onclick();g.start.onclick();assert.equal((await g.out).arena,id);}
  g.open(false);g.start.onclick();g.arenaCards[0].onclick();g.back.onclick();g.back.onclick();assert.equal(await g.out,null);assert.equal(g.prepared.at(-1),'jade');
 }
 // Stale scroll-settling frames and retargeting must not change the chosen athlete.
 for(const width of [390,1440])for(const stuck of [1,2,9]){
  const g=game(width);g.open(true);g.tabs[0].onclick();while(g.tick());
  for(const c of g.cards){g.row.stuck=stuck;c.onclick();for(let k=0;k<12&&g.tick();k++)assert.equal(g.S.state.picked,c.dataset.id);
   assert(Math.abs(g.row.scrollLeft-g.cards.indexOf(c)*g.w)<1);}
 }
 for(const n of [4,9,20])for(const w of [390,1440]){
  const ids=[H,V,...Array.from({length:n-2},(_,i)=>'x'+i)],g=game(w,ids);g.open(true);g.tabs[4].onclick();
  assert(g.cards.length===n);assert(g.got.length<n||n<=4);
  for(const c of g.cards){c.onclick();assert.equal(g.S.state.picked,c.dataset.id);assert(Math.abs(g.row.scrollLeft-g.cards.indexOf(c)*g.w)<.01);assert.notEqual(...both(g));}
  await new Promise(r=>setImmediate(r));assert.equal(new Set(g.got).size,g.got.length);assert(g.got.includes(g.cards.at(-1).dataset.id));assert(g.got.length<=(w<761?7:9));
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
 console.log('Predecoded arena selection: 5 widths, all 5 maps, 25 map-start paths, back/cancel, keyboard navigation, preserved fighter choices, continuous swipes, actual battle routing PASS');
})().catch(e=>{console.error(e);process.exit(1)});
