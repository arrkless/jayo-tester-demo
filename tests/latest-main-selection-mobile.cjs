'use strict';
// The choose screen: a slider with any number of fighters, sport tabs, and two boxes that never hold the same fighter.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main')),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const T='men-golf-tiger-woods',H='men-soccer-erling-haaland',V='men-cricket-virat-kohli',D='men-soccer-virgil-van-dijk',G='men-soccer-gianluigi-donnarumma';
function game(width,ids=null,calm=false,decodeMode='immediate'){
 let timers=[],W=width<=760?width:width-40,docs={};const got=[],played=[],preloaded=[];
 const el=(tag,over={})=>{const e=Object.assign({tag,q:{},children:[],dataset:{},attrs:{},style:{setProperty(){}},on:{},cls:new Set(),textContent:'',hidden:false,
  classList:{contains:c=>e.cls.has(c),add:c=>e.cls.add(c),remove:c=>e.cls.delete(c),toggle:(c,v)=>v?e.cls.add(c):e.cls.delete(c)},setAttribute(k,v){e.attrs[k]=String(v);},getAttribute:k=>e.attrs[k]??e[k]??null,insertAdjacentHTML(){},
  addEventListener(t,f){e.on[t]=f;},prepend(...x){for(const c of x){c.parentElement=e;e.children.unshift(c);}},append(...x){for(const c of x){c.parentElement&&(c.parentElement.children=c.parentElement.children.filter(q=>q!==c));c.parentElement=e;e.children.push(c);}},focus(){},getBoundingClientRect:()=>({left:0,right:W,width:W,top:0,bottom:100}),
  querySelector:k=>k==='.sel-pedestal'?e.children.find(x=>x.className==='sel-pedestal')||null:(e.q??={})[k]??=el(k),querySelectorAll:()=>[],get childElementCount(){return e.children.length;},get firstElementChild(){return e.children[0]||(e.append(el('b'),el('small')),e.children[0]);},get lastElementChild(){return e.children.at(-1);},set innerHTML(v){e.children=[];for(const _ of v.matchAll(/<i>/g))e.append(el('i'));}},over);return e;};
 const html=read('index.html');ids??=[...html.matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
 const row=el('row',{clientWidth:W,scrollLeft:0,scrollWidth:100000,stuck:0,scrollTo({left,behavior}){if(this.stuck>0&&behavior==='smooth'){this.stuck--;return;}this.scrollLeft=left;}}),stage=el('stage');stage.append(row);
 const wide=W*(width<=760?.5:.26);
 const cards=ids.map(id=>{const c=el('card',{getBoundingClientRect:()=>({left:0,right:wide,width:wide,top:0,bottom:100})});c.dataset.id=id;c.querySelector('.sel-name b').textContent=id.split('-').pop();row.append(c);return c;});
 const boxes=['me','foe'].map(s=>{const b=el('box');b.dataset.slot=s;return b;}),rootEl=el('root'),q=rootEl.querySelector;
 rootEl.querySelector=k=>k==='.sel-row'?row:k==='.sel-stage'?stage:q(k);rootEl.querySelectorAll=k=>k==='.sel-card'?cards:k==='.vs-box'?boxes:[];
 const decodes=[],pending=[];const document={documentElement:el('html'),getElementById:id=>id==='opponentSelect'?rootEl:docs[id]??=el(id,{children:[el('span')]}),createElement:t=>el(t,t==='img'?{decode(){decodes.push(this.src);if(decodeMode==='controlled')return new Promise(resolve=>pending.push(resolve));if(decodeMode==='fallback'&&this.src.includes('/previews/'))return Promise.reject(Error('test: baked image unavailable'));return Promise.resolve();}}:{})};
 const previews=[],prepared=[],warmed=[];let previewStatus={ready:false,id:null};const win={JAYOArena3D:{preview:(host,id)=>previews.push(id),status:()=>previewStatus,stopPreview(){},warm:id=>warmed.push(id),prepare:id=>prepared.push(id)},JAYORigs:{set:(s,id)=>played.push(s+' '+id),preload:async(ids,options)=>{preloaded.push({ids:[...ids],priority:options?.priority});},keepOnly:k=>played.push('keep '+k.length),lineup:()=>({gl:{},free(){},drop:id=>{got.splice(got.indexOf(id),1);},load:async id=>(got.push(id),{athlete:{id}})})}};
 const ctx=vm.createContext({window:win,document,matchMedia:()=>({matches:calm}),innerWidth:width,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:f=>timers.push(f),clearTimeout(){timers=[];},console,setMap(){},map:{id:'jade'},rivals:[V],defaultIds:[H],Image:function(){return el('img');}});
 let src=read('select.js');if(ids.some(i=>i.startsWith('x')))src=src.replace('const STAND={','const STAND={...window.X,');
 vm.runInContext(read('data.js')+';for(let i=0;i<20;i++)ROSTER.push({id:"x"+i,name:"X "+i,role:"Guard",sport:i%2?"nba":"nfl"});'+src,ctx);
 const S=win.JAYOSelect;let out;const open=first=>{out=S.open(first);};
 return {S,row,cards:row.children,boxes,tabs:q('.sel-tabs').children,start:docs.selStart,back:docs.selBack,got,played,preloaded,open,get out(){return out;},w:wide,previews,prepared,warmed,decodes,pending,arenaCards:q('.arena-row').children,arenaHost:docs.arenaPreview,arenaName:docs.arenaPreviewName,stage,arrows:stage.children.filter(c=>c.cls.size||/arrow/.test(c.className||'')),
  tick(){const t=timers;timers=[];t.forEach(f=>f());return t.length;},
  swipe(dx){const evt={button:0,isPrimary:true,pointerId:1,clientX:200,clientY:100,target:{closest:()=>null},cancelable:true,preventDefault(){}};stage.on.pointerdown(evt);stage.on.pointermove({...evt,clientX:200+dx});stage.on.pointerup({...evt,clientX:200+dx});this.tick();}};
}

const M=require(path.join(root,'sport-motion.js')),sel=read('select.js');
const idList=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
const winSrc=sel.slice(sel.indexOf(' const winClip='),sel.indexOf(' function greet('));
const context=vm.createContext({window:{JAYOSportMotion:M},Math,lastWin:{}});
vm.runInContext(winSrc+';globalThis.pickWin=winClip',context);
assert.equal(idList.length,26);
const skins=JSON.parse(read('runtime-manifest.json')).selectionMobile.pedestalSkins;
assert.deepEqual(Object.keys(skins).sort(),idList.slice().sort(),'every roster athlete must have an explicit rarity');
assert.deepEqual(new Set(Object.values(skins)),new Set(['legendary','epic','rare']));
for(const skin of new Set(Object.values(skins))){
 const b=fs.readFileSync(path.join(root,'assets/select/pedestal-'+skin+'.webp'));
 assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.length<25000);
}
for(const id of idList){const athlete={id},allowed=M.celebrationsFor(athlete,'win').map(c=>c.name);assert(allowed.length&&allowed.every(n=>!/^Victory$|Generic/i.test(n)),id+' lacks an athlete-specific named celebration');const clips=Object.fromEntries([...allowed,'Victory'].map(k=>[k,{duration:2}]));let last=null;const seen=new Set();
 for(let i=0;i<200;i++){const next=context.pickWin({athlete,clips});assert((allowed.length?allowed:['Victory']).includes(next));if(allowed.length>1)assert.notEqual(next,last);last=next;seen.add(next);}
 assert.equal(seen.size,Math.max(1,allowed.length),id);
}
assert.equal(context.pickWin({athlete:{id:'unknown'},clips:{}}),null);
assert.equal(context.pickWin({athlete:{id:'men-basketball-stephen-curry'},clips:{Curry_Sleep:{duration:3}}}),'Curry_Sleep');
// A stalled compositor frame must not skip the entire spotlight or victory.
const introSrc=sel.slice(sel.indexOf(' function greet('),sel.indexOf(' // Golf'));
const lag=vm.createContext({intro:{},greeted:null,lastCelebration:null,calm:{matches:false},held:false,going:null,lift:{athlete:1},picked:'athlete',cardOf:()=>({classList:{contains:()=>true}}),winClip:()=> 'Victory',EASE:190});
vm.runInContext(introSrc+';globalThis.trigger=greet;globalThis.sample=introNow',lag);
lag.trigger('athlete');const stallModel={clips:{Victory:{duration:2}}};
lag.sample('athlete',stallModel,100);
const afterStall=lag.sample('athlete',stallModel,2100);assert(afterStall&&afterStall.flash>.05&&afterStall.time<=.1,'spotlight survives a two-second frame stall');
assert(lag.sample('athlete',stallModel,2200).w>0);
const pedestal=fs.readFileSync(path.join(root,'assets/select/pedestal-rare.webp'));assert.equal(pedestal.toString('ascii',8,12),'WEBP');assert(pedestal.length<25000);
(async()=>{
 for(const width of [320,390,430]){
 const g=game(width);g.open(true);while(g.tick());await new Promise(r=>setImmediate(r));
 assert.equal(g.got.length,1,'only selected rig should be uploaded initially');
 assert.equal(g.got[0],V);
 for(const next of g.cards){
 next.onclick();while(g.tick());await new Promise(r=>setImmediate(r));assert(g.got.includes(next.dataset.id),next.dataset.id);
 assert(g.S.state.loaded.length<=3,'bounded mobile GPU models');
 assert.equal(g.S.state.picked,next.dataset.id);
 }
 assert(g.cards.every(c=>c.querySelector('.sel-fig').children.some(x=>x.className==='sel-pedestal')));
 const skin=id=>g.cards.find(c=>c.dataset.id===id).querySelector('.sel-fig').children.find(x=>x.className==='sel-pedestal').src;
 for(const id of idList)assert(skin(id).includes('pedestal-'+skins[id]+'.webp'),id+' wrong pedestal skin');
 assert.equal(skins['men-soccer-erling-haaland'],'legendary');assert.equal(skins['men-cricket-virat-kohli'],'legendary');assert.equal(skins['men-soccer-virgil-van-dijk'],'epic');assert.equal(skins['men-soccer-gianluigi-donnarumma'],'rare');
 g.start.onclick();await new Promise(r=>setImmediate(r));assert.equal(g.S.state.step,'arena');
 assert.equal(g.arenaCards.length,5);assert.equal(g.previews.length,0);
 }
 console.log('PASS: 26-athlete celebration pool, nonrepeat randomization, fallback, 78 mobile athlete selections across 3 widths, one initial full rig, baked 15 KB pedestal, arena handoff');
})().catch(e=>{console.error(e);process.exit(1)});

