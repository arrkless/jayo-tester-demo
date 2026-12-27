'use strict';
// The choose screen: a slider with any number of fighters, sport tabs, and two boxes that never hold the same fighter.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const H='men-soccer-erling-haaland',V='men-cricket-virat-kohli',D='men-soccer-virgil-van-dijk',G='men-soccer-gianluigi-donnarumma';
function game(width,ids=null,calm=false){
 let timers=[],W=width<=760?width:width-40,docs={};const got=[],played=[];
 const el=(tag,over={})=>{const e=Object.assign({tag,q:{},children:[],dataset:{},attrs:{},style:{setProperty(){}},on:{},cls:new Set(),textContent:'',hidden:false,
  classList:{add:c=>e.cls.add(c),remove:c=>e.cls.delete(c),toggle:(c,v)=>v?e.cls.add(c):e.cls.delete(c)},setAttribute(k,v){e.attrs[k]=String(v);},getAttribute:k=>e.attrs[k]??null,insertAdjacentHTML(){},
  addEventListener(t,f){e.on[t]=f;},append(...x){for(const c of x){c.parentElement&&(c.parentElement.children=c.parentElement.children.filter(q=>q!==c));c.parentElement=e;e.children.push(c);}},focus(){},getBoundingClientRect:()=>({left:0,right:W,width:W,top:0,bottom:100}),
  querySelector:k=>(e.q??={})[k]??=el(k),querySelectorAll:()=>[],get childElementCount(){return e.children.length;},get firstElementChild(){return e.children[0]||(e.append(el('b'),el('small')),e.children[0]);},get lastElementChild(){return e.children.at(-1);},set innerHTML(v){e.children=[];for(const _ of v.matchAll(/<i>/g))e.append(el('i'));}},over);return e;};
 const html=read('index.html');ids??=[...html.matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
 const row=el('row',{clientWidth:W,scrollLeft:0,stuck:0,scrollTo({left,behavior}){if(this.stuck>0&&behavior==='smooth'){this.stuck--;return;}this.scrollLeft=left;}}),stage=el('stage');stage.append(row);
 const wide=W*(width<=760?.5:.26);
 const cards=ids.map(id=>{const c=el('card',{getBoundingClientRect:()=>({left:0,right:wide,width:wide,top:0,bottom:100})});c.dataset.id=id;c.querySelector('.sel-name b').textContent=id.split('-').pop();row.append(c);return c;});
 const boxes=['me','foe'].map(s=>{const b=el('box');b.dataset.slot=s;return b;}),rootEl=el('root'),q=rootEl.querySelector;
 rootEl.querySelector=k=>k==='.sel-row'?row:k==='.sel-stage'?stage:q(k);rootEl.querySelectorAll=k=>k==='.sel-card'?cards:k==='.vs-box'?boxes:[];
 const document={documentElement:el('html'),getElementById:id=>id==='opponentSelect'?rootEl:docs[id]??=el(id,{children:[el('span')]}),createElement:t=>el(t)};
 const win={JAYORigs:{set:(s,id)=>played.push(s+' '+id),keepOnly:k=>played.push('keep '+k.length),lineup:()=>({gl:{},free(){},drop:id=>{got.splice(got.indexOf(id),1);},load:async id=>(got.push(id),{athlete:{id}})})}};
 const ctx=vm.createContext({window:win,document,matchMedia:()=>({matches:calm}),innerWidth:width,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:f=>timers.push(f),clearTimeout(){timers=[];},console,setMap(){},map:{id:'jade'},rivals:[V],defaultIds:[H],Image:function(){return el('img');}});
 let src=read('select.js');if(ids.some(i=>i.startsWith('x')))src=src.replace('const STAND={','const STAND={...window.X,');
 vm.runInContext(read('data.js')+';for(let i=0;i<20;i++)ROSTER.push({id:"x"+i,name:"X "+i,role:"Guard",sport:i%2?"nba":"nfl"});'+src,ctx);
 const S=win.JAYOSelect;let out;const open=first=>{out=S.open(first);};
 return {S,row,cards:row.children,boxes,tabs:q('.sel-tabs').children,start:docs.selStart,back:docs.selBack,got,played,open,get out(){return out;},w:wide,arrows:stage.children.filter(c=>c.cls.size||/arrow/.test(c.className||'')),
  tick(){const t=timers;timers=[];t.forEach(f=>f());return t.length;},
  swipe(x){row.on.touchstart({touches:[1]});row.scrollLeft=x;row.on.scroll();row.on.touchend({touches:[]});this.tick();}};
}
const both=g=>[g.S.state.warrior,g.S.state.opponent];
(async()=>{
 {const g=game(390);g.open(true);
  assert.deepEqual(both(g),[H,V],'Haaland against Virat to start with');assert.equal(g.S.state.active,'foe');
  assert.deepEqual([...g.cards].map(c=>c.dataset.id).slice(0,4).sort(),[H,D,G].concat([...g.cards].map(c=>c.dataset.id).slice(3,4)).sort(),'football first');
  // Sliding across your own warrior swaps, and moving on puts both back.
  const i=id=>[...g.cards].findIndex(c=>c.dataset.id===id);
  g.swipe(i(D)*g.w+9);assert.deepEqual(both(g),[H,D]);assert.equal(g.row.scrollLeft,i(D)*g.w,'it settles in the middle');
  g.swipe(i(H)*g.w);assert.deepEqual(both(g),[V,H]);g.swipe(i(G)*g.w);assert.deepEqual(both(g),[H,G]);
  // Your warrior is picked the same way.
  g.boxes[0].onclick();assert.equal(g.S.state.active,'me');assert.equal(g.S.state.picked,H);g.swipe(i(V)*g.w);assert.deepEqual(both(g),[V,G]);
  g.boxes[1].onclick();assert.deepEqual(both(g),[V,G]);assert.equal(g.S.state.picked,G);
  g.start.onclick();assert.equal(g.S.state.step,'arena');assert(g.played.includes('p '+V)&&g.played.includes('e '+G),'both load for the battle');
  g.back.onclick();assert.equal(g.S.state.step,'opponent');assert.deepEqual(both(g),[V,G]);g.start.onclick();g.start.onclick();assert.deepEqual({...await g.out},{me:V,foe:G});
  // A swap that was never moved on from is kept as it looks.
  g.open(true);g.boxes[1].onclick();g.swipe(i(V)*g.w);const shown=both(g);assert.notEqual(...shown);g.boxes[0].onclick();assert.deepEqual(both(g),shown);}
 {const g=game(390);assert.equal(g.S.first().length,3,'only the fighters in view are fetched ahead');g.open(true);const on=()=>[...g.tabs].findIndex(b=>b.cls.has('on'));
  assert.equal(on(),1);const last=g.tabs.length-1;
  for(const [k,b] of [...g.tabs].entries())if(!b.disabled){b.onclick();assert.equal(on(),k,'tab '+k);assert.notEqual(...both(g));}
  assert.equal(g.S.state.warrior,H,'a tab does not take your warrior when there is someone else');
  assert([...g.tabs].some(b=>b.disabled)||last===5);}
 // A page that stutters: the row has not moved when it is checked. The pick stands, and the row is sent there again.
 for(const w of [390,1440])for(const stuck of [1,2,9]){const g=game(w);g.open(true);while(g.tick());g.row.stuck=stuck;
  for(const c of [...g.cards]){g.row.stuck=stuck;const id=c.dataset.id;c.onclick();for(let k=0;k<12&&g.tick();k++)assert.equal(g.S.state.picked,id,'the pick holds while the page stutters');
   assert.equal(g.S.state.picked,id);assert(Math.abs(g.row.scrollLeft-[...g.cards].indexOf(c)*g.w)<1,'and the row gets there');}
  assert.equal(g.tick(),0,'nothing keeps running once the row is still');}
 // A finger resting on the row is never fought, and what it lets go of is picked.
 {const g=game(390);g.open(true);while(g.tick());const x=3*g.w;g.row.on.touchstart({touches:[1]});g.row.scrollLeft=x+40;g.row.on.scroll();g.tick();assert.equal(g.row.scrollLeft,x+40,'the row stays under the finger');g.row.on.touchend({touches:[]});while(g.tick());assert.equal(g.row.scrollLeft,x);assert.equal(g.S.state.picked,g.cards[3].dataset.id);}
 for(const n of [4,9,20])for(const w of [390,1440]){const ids=[H,V,...Array.from({length:n-2},(_,i)=>'x'+i)],g=game(w,ids);g.open(true);
  assert([...g.tabs][4].disabled===false,'the NBA tab opens once it has a fighter');
  assert(g.got.length<n||n<=4,'far fighters are not downloaded yet');
  [...g.cards].forEach((c,i)=>{c.onclick();assert.equal(g.S.state.picked,c.dataset.id);assert(Math.abs(g.row.scrollLeft-i*g.w)<.01,'in the middle');assert.notEqual(...both(g));});
  await new Promise(r=>setImmediate(r));assert.equal(new Set(g.got).size,g.got.length,'nobody is held twice');assert(g.got.includes(ids.at(-1))||n<5,'the one in the middle is loaded');assert(g.got.length<=(w<761?7:9),'far fighters are let go');}
 assert(!/\b(rare|epic|legendary)\b/i.test(read('index.html').split('id="battle-root"')[0]),'no rarity labels');
 assert(/hudName\(a\.name\)/.test(read('app.js')),'long names are shortened in the health panels');
 for(const id of read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g))assert(fs.existsSync(path.join(root,'assets/faces',id[1]+'.webp')),'run source/faces.py for '+id[1]);
 console.log('Choose screen: '+game(390).cards.length+' fighters, swipes, tabs, both boxes');
})().catch(e=>{console.error(e);process.exit(1);});
