'use strict';
// Every cricketer's signature is six burning balls. Runs the app's own shot animation (animateTrackingContact in app.js) with the real engine,
// burst drawing and fire drawing, on a stand-in page with its own clock, and looks at what is drawn. Run: node tests/cricket-signature.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.resolve(process.argv[2]||'site',f),'utf8'),app=read('app.js'),W=376,H=338;
const engine=vm.createContext({});vm.runInContext(['data.js','turn.js'].map(read).join('')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',engine);
const {T,R,M}=engine;let seed=7;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const make=id=>{const a=T.profileAthlete({...R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:8,momentum:100,moves:T.buildMoves(a,M)};};
// One top-level piece of app.js, from its first word to its matching bracket.
function piece(start){const i=app.indexOf(start);assert(i>=0&&app.indexOf(start,i+1)<0,start);let n=0,j=app.indexOf('{',start.startsWith('function')?app.indexOf(')',i):i);for(;;j++){if(app[j]==='{')n++;if(app[j]==='}'&&!--n)return app.slice(i,j+1);}}
const known=name=>RegExp('(?:function|const|let)\\s+'+name.replace('$','\\$')+'\\b|[,;]\\s*'+name.replace('$','\\$')+'\\s*=').test(app);

function stagePage(){
 let now=0,frames=[];const fires=[];
 class El{constructor(){this.style={setProperty(k,v){this[k]=v;}};this.dataset={};this.kids=[];this.className='';this.parent=null;const c=this;this.classList={add:n=>{c.className+=' '+n;},remove(){},toggle(){},contains:n=>c.className.split(' ').includes(n)};}
  setAttribute(){}removeAttribute(){}
  get isConnected(){return this===stage||!!this.parent?.isConnected;}get clientWidth(){return W;}get clientHeight(){return H;}get offsetWidth(){return 29;}getBoundingClientRect(){return {left:0,top:0,width:W,height:H,bottom:H,right:W};}
  append(x){x.parent=this;this.kids.push(x);}appendChild(x){this.append(x);}remove(){if(this.parent)this.parent.kids=this.parent.kids.filter(k=>k!==this);this.parent=null;}
  cloneNode(){const n=new El();n.className=this.className;Object.assign(n.dataset,this.dataset);Object.assign(n.style,this.style);return n;}querySelector(q){return q==='#fx'?fx:null;}
  // Every fire halo: where it is, how big, and its colours.
  getContext(){let shape=null;const none=()=>{},fire=this.className==='signature-energy-canvas';return new Proxy({createRadialGradient:(x,y,a,b,c,r)=>({x,y,r,stops:[],addColorStop(_,c){this.stops.push(c);}}),beginPath(){shape=null;},arc(x,y,r){shape={x,y,r};},clearRect(){if(fire)fires.push({now,halos:[],flames:0});},fill(){const f=fires.at(-1);if(!fire)return;if(shape&&this.fillStyle?.stops)f.halos.push({...shape,stops:this.fillStyle.stops});else if(!shape)f.flames++;}},{get:(o,k)=>k in o?o[k]:none,set:(o,k,v)=>(o[k]=v,true)});}}
 const stage=new El(),fx=new El();fx.parent=stage;const other=new El();
 return {stage,fx,fires,El,$:q=>q==='#stage'?stage:q==='#fx'?fx:other,now:()=>now,raf:f=>frames.push(f),
  async run(done,each){for(let i=0;i<4000&&!done();i++){now+=1000/60;const f=frames;frames=[];for(const x of f)x(now);each?.();await null;await null;}assert(done(),'animation finished');},
  async rest(ms,each){for(const end=now+ms;now<end;){now+=1000/60;const f=frames;frames=[];for(const x of f)x(now);each?.();await null;}}};
}
const balls=page=>page.fx.kids.filter(k=>k.classList.contains('projectile')).map(k=>({x:parseFloat(k.style.left),y:parseFloat(k.style.top),w:parseFloat(k.style.width),state:k.dataset.burst,el:k}));

// Plays one signature at Haaland. He ends far enough from the aim to be clear of all but `keep` balls, then volleys them.
async function play(cricketer,keep,angle=0,run=false){
 const page=stagePage(),h=make('men-soccer-erling-haaland'),move=cricketer.moves.find(m=>m.ultimate),said=[];let shot=null,moved=false;
 const win={devicePixelRatio:1,JAYOBall:{draw(){},detach(){}},JAYORigs:{play:()=>true,status:()=>({duration:1})},
  JAYOAnimeCues:{contact(){},attackTiming:()=>[],returnTiming:()=>[]},
  JAYOCombatAssist:{enabled:false,ballScale:()=>1,clock:()=>({at:x=>x,slowed:()=>false})},JAYOCounter:{beginVolley(){},setOpportunity(){},update(){},returnLane:()=>null,end:()=>0},
  JAYOEvade:{trackingBegin(){},trackingEnd(){},trackingStatus(){},trackingVector(){if(run==='cut'){const go=shot.t>shot.profile.windupMs+250,k=shot.t>=shot.profile.lockMs?-1:1;moved=shot.t>=shot.profile.lockMs;return go?{x:k*Math.cos(angle),y:k*Math.sin(angle)}:{x:0,y:0};}if(run){moved=shot.t>=shot.profile.lockMs*run;return moved?{x:Math.cos(angle),y:Math.sin(angle)}:{x:0,y:0};}return {x:0,y:0};}}};
 const document={createElement:()=>new page.El()},base={window:win,document,performance:{now:page.now},requestAnimationFrame:page.raf,matchMedia:()=>({matches:false}),Math,Number,String,Object,Array,parseFloat,setTimeout:()=>0,console};
 const ctx=vm.createContext(base);for(const f of ['trajectory-ui.js','burst.js','signature-vfx.js'])vm.runInContext(read(f),ctx);
 const at={p:{x:160,y:190},e:{x:265,y:120}},
  // He is put in his place in the same step the shot locks.
  Rules={...T,trackingStep(...a){const r=T.trackingStep(...a);if(!run&&!moved&&shot.t>=shot.profile.lockMs-1e-6){moved=true;let g=0;while(T.burstHits(shot.profile,g)!==keep)g+=.002;shot.x=shot.aimX+g*Math.cos(angle);shot.y=shot.aimY+g*Math.sin(angle);}return r;}},mine={...base,TurnEngine:Rules,$:page.$,p:()=>h,e:()=>cricketer,reduced:()=>false,turnToken:1,volleyFrom:{},CONTACT:.625,CLIP_END:1,HEADER:{},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),pos:s=>({...at[s]}),launchOrigin:s=>({...at[s]}),trackingRadius:()=>70,isDefender:()=>false,banner:t=>said.push(t),bannerText(){},effect:()=>new page.El()};
 // Anything else the shot calls must really exist in app.js; here it does nothing.
 const scope=new Proxy(mine,{has:(o,k)=>typeof k==='string'&&(k in o||!(k in globalThis)),get:(o,k)=>{if(k===Symbol.unscopables)return;if(k in o)return o[k];assert(known(k),'app.js uses '+k+', which does not exist');return ()=>undefined;}});
 const own=['function trajectory(m)','const combatProfiles=','function combatProfile(','function fxElement(','function lensKick(','function animateTrackingContact('].map(piece).join('\n').replace('const combatProfiles=','var combatProfiles=');
 const animate=Function('scope','with(scope){'+own+'\nreturn animateTrackingContact;}')(scope);
 const e=T.trackingExchangeStart(cricketer,h,move);shot=T.trackingExchangeShot(e,cricketer,h,random);let contact=null;const seen=[];
 animate(shot,'e','p',1,{}).then(c=>{contact=c;});
 await page.run(()=>contact,()=>seen.push({t:(page.now()-shot.profile.windupMs)/shot.profile.flightMs,locked:shot.t>=shot.profile.lockMs,moved,now:page.now(),balls:balls(page)}));
 const past=balls(page),fires=page.fires.slice(),after=[],note=()=>after.push(balls(page));await page.rest(120,note);const flying=balls(page);await page.rest(2500,note);
 T.trackingExchangeAdvance(e,contact);
 // The volley back.
 let back=null,sent=0;if(contact.returned){const next=T.trackingExchangeShot(e,h,cricketer,random);back=next.move;let over=null;moved=true;animate(next,'p','e',1,{input:()=>({x:0,y:0}),timing:()=>NaN}).then(c=>{over=c||true;});await page.run(()=>over,()=>{sent=Math.max(sent,balls(page).length);});await page.rest(2500);}
 return {shot,contact,seen,after,fires,past,flying,back,sent,left:balls(page).length,said,aim:at.p};
}
// The closest two balls get, in ball widths.
const closest=list=>{let m=9;for(let i=0;i<list.length;i++)for(let j=0;j<i;j++)m=Math.min(m,Math.hypot(list[i].x-list[j].x,list[i].y-list[j].y)/list[i].w);return m;};
const burning=(fire,b)=>fire.halos.some(h=>Math.hypot(h.x-b.x,h.y-b.y)<1&&h.r>b.w*.5&&h.stops.some(c=>c.startsWith('#ff743d'))&&h.stops.some(c=>c.startsWith('#ffcf52')));
(async()=>{
 const cricketers=R.filter(a=>a.sport==='cricket');assert(cricketers.length>=20);
 // Virat 30 times: every shot drifts its own way, and the balls must never bunch up.
 for(const a of [...cricketers,...Array(30).fill(cricketers.find(a=>a.id==='men-cricket-virat-kohli'))]){
  const k=make(a.id),move=k.moves.find(m=>m.ultimate),who=a.name||a.id;assert(T.sixVolley(move),who+': '+move.name+' is six balls');
  const r=await play(k,2);
  // Six separate small balls.
  const flight=r.seen.filter(s=>s.t>.2&&!s.moved);assert(flight.length>10);
  for(const s of flight){assert.equal(s.balls.length,6,who+': six balls in the air');for(let i=0;i<6;i++)for(let j=0;j<i;j++)assert(Math.hypot(s.balls[i].x-s.balls[j].x,s.balls[i].y-s.balls[j].y)>s.balls[i].w,who+': balls overlap');}
  // All six on fire until some are dodged, then exactly the ones still coming.
  let six=0,two=0;
  r.seen.forEach((s,i)=>{const f=r.fires.find(x=>x.now===s.now),was=r.seen[i-1];if(!f||!was||s.t<.05||!was.balls.length||r.contact&&i===r.seen.length-1)return;
   const lit=[was,s].map(q=>q.balls.filter(b=>burning(f,b)).length),n=Math.max(...lit);
   if(!s.locked){assert.equal(n,6,who+': all six on fire at '+s.t.toFixed(2));assert(f.flames>=6*20,who+': flames, not just a glow');six++;}
   else if(was.moved&&was.balls.filter(b=>b.state==='dodged').length===4){assert.equal(n,2,who+': only the two still coming burn');assert(f.flames>=2*20);two++;}});
  assert(six>5&&two>1,who+': fire was drawn '+six+'/'+two);
  // Four fly past him, two go back.
  assert(r.contact.returned,who+': volleyed');assert.deepEqual({...r.contact.burst},{dodged:4,incoming:2,returned:2});assert(r.said.includes('VOLLEYED 2 OF 6'));
  assert.equal(r.past.length,4,who+': the four dodged balls carry on');assert.equal(r.flying.length,4);
  for(const b of r.flying){const from=r.past.find(q=>q.el===b.el);assert(Math.hypot(b.x-from.x,b.y-from.y)>8,who+': dodged balls keep flying');}
  assert.equal(r.back.balls,2);assert.equal(T.sixVolley(r.back),false,'the return is not another six');assert.equal(r.sent,2,who+': two balls volleyed back');assert.equal(r.left,0,'nothing left on screen');
 }
 // Dodging in any direction, whatever number is left: the balls stay apart all the way in, as the dodged ones peel off, and as they fly past.
 const virat=make('men-cricket-virat-kohli');let tight=9,where='';
 for(let d=0;d<16;d++)for(const keep of [1,2,3,4,5]){const r=await play(virat,keep,d*Math.PI/8);
  for(const list of [...r.seen.filter(s=>s.t>.2).map(s=>s.balls),...r.after]){const m=closest(list);if(m<tight){tight=m;where='dodging at '+d*22.5+' degrees with '+keep+' still coming';}}}
 for(let d=0;d<16;d++)for(const when of ['cut',.8,.95,1.02,1.15]){const r=await play(virat,0,d*Math.PI/8,when);
  for(const list of [...r.seen.filter(s=>s.t>.2).map(s=>s.balls),...r.after]){const m=closest(list);if(m<tight){tight=m;where='running at '+d*22.5+' degrees, '+(when==='cut'?'then cutting back':'from '+when+' of the lock');}}}
 assert(tight>1.05,'balls '+tight.toFixed(2)+' widths apart, '+where);
 // Nobody else's signature changes.
 for(const id of ['men-soccer-erling-haaland','men-soccer-virgil-van-dijk','men-soccer-gianluigi-donnarumma'])assert(!T.sixVolley(make(id).moves.find(m=>m.ultimate)));
 console.log('Cricket signatures: '+cricketers.length+' cricketers, six burning balls each, four dodged fly past, two go back, never closer than '+tight.toFixed(2)+' ball widths');
})().catch(e=>{console.error(e);process.exit(1);});
