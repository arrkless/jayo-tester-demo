'use strict';
// Every fighter has an intro of their own, no two alike, on the real packed models. Players without one get their sport's.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const hook='return {set,play,reset,camera,';let src=read('rigs.js');assert.equal(src.split(hook).length,2);
src=src.replace('primitives.push({vao,','primitives.push({raw:["POSITION","JOINTS_0","WEIGHTS_0"].map(k=>acc(prim.attributes[k])),vao,');assert(src.includes('raw:['));src=src.replace(hook,'(window.__rig??={})[side]={pose,skeleton,blendPose,model:()=>active};'+hook);
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))};
const ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console:{...console,warn:m=>{throw Error(m);}},createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js'),ctx);vm.runInContext(src,ctx);
const mul=(a,b)=>Array.from({length:16},(_,i)=>[0,1,2,3].reduce((s,l)=>s+a[l*4+i%4]*b[(i>>2)*4+l],0));
const trs=({translation:t,rotation:[x,y,z,w],scale:[a,b,c]})=>[(1-2*y*y-2*z*z)*a,(2*x*y+2*w*z)*a,(2*x*z-2*w*y)*a,0,(2*x*y-2*w*z)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*w*x)*b,0,(2*x*z+2*w*y)*c,(2*y*z-2*w*x)*c,(1-2*x*x-2*y*y)*c,0,...t,1];
const M=win.JAYOSportMotion,VIRAT='men-cricket-virat-kohli',roster=vm.runInContext('ROSTER',ctx),cards=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
const PLAYABLE=['men-soccer-erling-haaland',...cards],app=read('app.js');
const between=(a,b)=>a.reduce((s,q,i)=>s+Math.acos(Math.min(1,Math.abs(q.rotation.reduce((x,v,k)=>x+v*b[i].rotation[k],0))))*2,0);
(async()=>{
 assert(cards.length>=3,'fighters found');
 for(const a of roster)assert(M.intro(a),a.name+' has no intro, and neither does '+a.sport);
 assert(app.includes("JAYOSportMotion?.intro((side==='p'?p():e()).athlete)?.name"),'the battle plays the intro');
 const names=roster.map(a=>M.playerIntro(a)?.name).filter(Boolean);assert.equal(new Set(names).size,names.length,'two players share an intro');
 const STAND=vm.runInNewContext('('+read('select.js').match(/const STAND=(\{[\s\S]*?\n \});/)[1]+')',{VIRAT,HAALAND:'men-soccer-erling-haaland'});
 const middle={},shape={};// shape: where both arms point, comparable between fighters
 for(const id of PLAYABLE){
  const athlete=roster.find(a=>a.id===id),own=M.playerIntro(athlete);assert(own,id+' falls back to the sport intro');assert.equal(M.intro(athlete),own);
  await win.JAYORigs.set('e',id);const rig=win.__rig.e,m=rig.model(),nodes=m.j.nodes,parent=new Map();nodes.forEach((x,i)=>(x.children||[]).forEach(k=>parent.set(k,i)));
  const world=(v,n)=>{let i=nodes.findIndex(x=>x.name===n),o=null;assert(i>=0,n);for(;i!==undefined;i=parent.get(i))o=o?mul(trs(v[i]),o):trs(v[i]);return o;},at=(v,n)=>world(v,n).slice(12,15),idle=rig.pose(m,m.clips.Idle,0);
  const tipIn=m.hasBat&&(()=>{const h=world(idle,'hand.R'),d=(m.racket?[-.5607,1.3963,1.2513]:[-.38159606,.19295758,.53507179]).map((x,i)=>x-h[12+i]),s=h[0]**2+h[1]**2+h[2]**2;return [0,4,8].map(c=>(h[c]*d[0]+h[c+1]*d[1]+h[c+2]*d[2])/s);})();
  const tip=v=>{const h=world(v,'hand.R');return [0,1,2].map(i=>h[i]*tipIn[0]+h[4+i]*tipIn[1]+h[8+i]*tipIn[2]+h[12+i]);};
  // How close the bat, from the grip to its tip, comes to the middle of the head.
  const clear=v=>{const a=at(v,'hand.R'),b=tip(v),c=at(v,'head').map((x,i)=>x+(i===1?.22:0));let d=9;for(let i=0;i<=20;i++)d=Math.min(d,Math.hypot(...c.map((x,k)=>x-a[k]-(b[k]-a[k])*i/20)));return d;};
  for(const c of [own,M.sportIntro(athlete)].filter(Boolean)){
   const clip=m.clips[c.name];assert(clip,c.name+' is missing');assert(c.duration>=.6&&c.duration<=1.9,c.name+' lasts '+c.duration);assert(Math.abs(clip.duration-c.duration)<.02,c.name+' length');
   assert(!clip.channels.length===!c.authored,c.name+(c.authored?' should come from the model':' is posed'));
   const frames=Array.from({length:49},(_,i)=>rig.pose(m,clip,clip.duration*i/48));let feet=0,near=9,jump=0;
   for(const [k,v] of frames.entries()){assert(v.every(b=>b.rotation.every(Number.isFinite)),c.name+' broke');if(k)jump=Math.max(jump,between(v,frames[k-1]));for(const f of ['foot.L','foot.R'])feet=Math.max(feet,Math.hypot(...at(v,f).map((x,i)=>x-at(idle,f)[i])));if(m.hasBat)near=Math.min(near,clear(v));}
   // Starting and ending in the idle stance means no snap into the battle.
   if(!c.authored){assert(between(frames[0],idle)<.02&&between(frames[48],idle)<.02,c.name+' starts and ends in the idle stance');assert(feet<.01,c.name+' feet slide '+feet.toFixed(3));}
   assert(Math.max(...frames.map(v=>between(v,idle)))>1.5,c.name+' hardly moves');
   if(m.hasBat)assert(near>.32,c.name+': the bat comes within '+near.toFixed(2)+' of his head');
   console.log(c.name.padEnd(24),clip.duration.toFixed(2)+'s','feet moved',feet.toFixed(3),m.hasBat?'bat clear of head by '+near.toFixed(2):'');
   if(c===own){middle[id]=[.35,.5,.65].map(u=>rig.pose(m,clip,clip.duration*u));shape[id]=middle[id].map(v=>['L','R'].flatMap(s=>[['upper_arm','forearm'],['forearm','hand']].map(([a,b])=>{const p=at(v,a+'.'+s),q=at(v,b+'.'+s),d=q.map((x,i)=>x-p[i]),l=Math.hypot(...d);return d.map(x=>x/l);})));}
  }
  // Around a signature attack each celebration is short, moves smoothly, ends in the idle stance and keeps the bat off his face.
  for(const c of M.allCelebrations(athlete)){
   const part=M.shortOf(c),clip=m.clips[part.name];assert(clip&&clip.duration===part.seconds&&part.seconds>=.6&&part.seconds<=1.3,part.name+' lasts '+part.seconds);assert(!clip.win&&!clip.loop,part.name+' ends by itself');assert(!c.authored||m.clips[c.authored],c.name+': '+c.authored+' is not in the model');
   const n=Math.round(part.seconds*60),frames=Array.from({length:n+1},(_,i)=>rig.pose(m,clip,part.seconds*i/n));let near=9;
   for(const [k,v] of frames.entries()){assert(v.every(b=>b.rotation.every(Number.isFinite)&&b.translation.every(Number.isFinite)),part.name+' broke');if(k)assert(between(v,frames[k-1])<3.2,part.name+' jumps at '+(k/60).toFixed(2)+'s: '+between(v,frames[k-1]).toFixed(2));if(m.hasBat)near=Math.min(near,clear(v));}
   assert(between(frames[n],idle)<.02,part.name+' does not end in the idle stance');assert(Math.max(...frames.map(v=>between(v,idle)))>1.5,part.name+' hardly moves');if(m.hasBat)assert(near>.2,part.name+': the bat comes within '+near.toFixed(2)+' of the head');
  }
  // Win celebrations work from the first frame, move smoothly, and end where the loop begins.
  for(const won of M.celebrationsFor(athlete,'win')){const party=m.clips[won.name],count=Math.round(party.duration*60),shots=Array.from({length:count+1},(_,i)=>rig.pose(m,party,party.duration*i/count));
  for(const [k,v] of shots.entries()){assert(v.every(b=>b.rotation.every(Number.isFinite)&&b.translation.every(Number.isFinite)),won.name+' broke');if(k)assert(between(v,shots[k-1])<3.2,won.name+' jumps at '+(k/60).toFixed(2)+'s: '+between(v,shots[k-1]).toFixed(2));}
  assert(between(shots[count],rig.pose(m,party,won.loop))<.05,won.name+' does not loop cleanly');}
  // In the idle stance his palms face his legs, so across the hand is the way they face. Flexing, they face his head.
  if(id.includes('haaland'))for(const s of ['L','R']){const inward=world(middle[id][1],'hand.'+s)[0];assert(inward>.6,'his '+s+' fist faces his head: '+inward.toFixed(2));}
  // The opponent screen leaves room for the whole intro: how far it goes to the side and up, as drawn there.
  const stand=STAND[id];if(stand){const clip=m.clips[own.name],c=Math.cos(stand.az),sn=Math.sin(stand.az);let left=0,right=0,top=0;
   for(let f=0;f<=12;f++){const B=rig.skeleton(m,rig.pose(m,clip,clip.duration*f/12));
    for(const {raw:[P,J,W]} of m.primitives)for(let k=0;k<P[0].length/3;k+=3){let x=0,y=0,z=0,w=0;const a=P[0][k*3],b=P[0][k*3+1],d=P[0][k*3+2];
     for(let n=0;n<4;n++){const e=W[0][k*4+n],t=J[0][k*4+n]*16;if(!e)continue;w+=e;x+=e*(B[t]*a+B[t+4]*b+B[t+8]*d+B[t+12]);y+=e*(B[t+1]*a+B[t+5]*b+B[t+9]*d+B[t+13]);z+=e*(B[t+2]*a+B[t+6]*b+B[t+10]*d+B[t+14]);}
     x=x/w-stand.feet[0];z=z/w-stand.feet[2];const near=15/(15-(x*sn+z*c));const across=(x*c-z*sn)*near;left=Math.max(left,-across);right=Math.max(right,across);top=Math.max(top,y/w*near);}}
   if(process.env.PRINT)console.log(id,'reach',[left,right,top].map(v=>v.toFixed(2)).join(','));
   for(const [is,said,what] of [[left,stand.reach[0],'left'],[right,stand.reach[1],'right'],[top,stand.reach[2],'top']])assert(said>=is-.02&&said<is+.2,own.name+' reaches '+is.toFixed(2)+' to the '+what+', select.js says '+said);}
  // What each one is meant to show, half way through.
  const mid=middle[id][1],head=at(mid,'head')[1];
  if(id.includes('haaland'))for(const s of ['L','R']){assert(at(mid,'hand.'+s)[1]>at(mid,'forearm.'+s)[1]+.2&&at(mid,'forearm.'+s)[1]>at(mid,'chest')[1]-.2,'flexed arm '+s);}
  if(id===VIRAT){const t=tip(mid),h=at(mid,'hand.R');assert(t[1]>head+.4&&h[1]>head,'the bat is above his head');}
  if(id.includes('van-dijk')){const l=at(mid,'hand.L'),r=at(mid,'hand.R');for(const [s,h,x] of [['L',l,1],['R',r,-1]]){const elbow=at(mid,'forearm.'+s);assert((elbow[0]-h[0])*x>.25,'forearm '+s+' lies across him');assert(h[2]>at(mid,'chest')[2]+.2,'in front of his chest');}assert(Math.hypot(...l.map((v,i)=>v-r[i]))<.6,'arms are folded together, hands '+Math.hypot(...l.map((v,i)=>v-r[i])).toFixed(2)+' apart');}
  if(id.includes('alcaraz')){const clip=m.clips[own.name],ear=Math.min(...Array.from({length:24},(_,i)=>{const v=rig.pose(m,clip,clip.duration*i/24),h=at(v,'hand.L'),c=at(v,'head');return Math.hypot(...h.map((x,k)=>x-c[k]));}));assert(ear<.42,'a hand comes to his ear, closest '+ear.toFixed(2));}
  if(id.includes('donnarumma')){const gap=v=>Math.hypot(...at(v,'hand.L').map((x,i)=>x-at(v,'hand.R')[i])),clip=m.clips[own.name];assert(Math.min(...Array.from({length:40},(_,i)=>gap(rig.pose(m,clip,clip.duration*i/40))))<gap(idle)*.65,'the gloves come together');}
 }
 // On average over three moments: two different intros can pass through the same pose for an instant.
 for(const a of PLAYABLE)for(const b of PLAYABLE)if(a<b){const d=shape[a].map((v,i)=>v.reduce((s,q,k)=>s+Math.acos(Math.max(-1,Math.min(1,q.reduce((x,y,n)=>x+y*shape[b][i][k][n],0)))),0)).reduce((x,y)=>x+y/3,0);console.log('arms differ by',d.toFixed(2),a.split('-').pop(),b.split('-').pop());assert(d>1,a+' and '+b+' look alike ('+d.toFixed(2)+')');}
 // Picking a fighter on the pedestals, with the screen's own code and a stand-in clock.
 {const sel=read('select.js'),body=sel.slice(sel.indexOf(' const EASE='),sel.indexOf(' function standing(')),pickSrc=sel.match(/ function pick\(id,focus\)\{[\s\S]*?\n \}/)[0];
  const desk=calm=>new Function('calm','window','performance','cards','root','VIRAT','let picked=VIRAT,pickedAt=0;const choose=id=>{picked=id;},cardOf=()=>null,center=()=>{},loadNear=()=>{};'+body+pickSrc+'return {pick,introNow};')({matches:calm},win,{now:()=>0},[],null,VIRAT);
  const kit=id=>{const a=roster.find(x=>x.id===id),n=M.intro(a);return {athlete:a,clips:{[n.name]:{duration:n.duration}}};},[V,D,K]=['virgil','donnarumma','kohli'].map(k=>cards.find(c=>c.includes(k)));
  const s=desk(false);let now=0;const run=(ms,seen=()=>{})=>{for(const end=now+ms;now<end;now+=16){const o={};for(const id of [V,D,K])o[id]=s.introNow(id,kit(id),now);seen(o,now);}};
  run(100);assert(!s.introNow(K,kit(K),now),'nobody moves before a pick');
  for(const id of [V,D,K]){let on=0,most=0,late=0;s.pick(id);run(3000,(o,t)=>{if(o[id]){on++;most=Math.max(most,o[id].w);assert.equal(o[id].clip,M.intro(roster.find(a=>a.id===id)).name);late=t;}for(const x of [V,D,K])if(x!==id)assert(!o[x],'only the pick plays');});assert(most>.99&&on*16>1600&&on*16<2100,id+' plays once, '+on*16+' ms');assert(now-late>900,'then stands still');}
  // Switching half way: the new one starts at once, the old one settles without a jump.
  s.pick(D);run(700);let w=1,frames=0;s.pick(V);run(500,o=>{if(o[D]){assert(w-o[D].w<.25&&o[D].w<=w,'no snap back');w=o[D].w;frames++;}if(frames===3)assert(o[V],'the new pick is already moving');});assert(!s.introNow(D,kit(D),now)&&s.introNow(V,kit(V),now));
  // Tapping the same one again while they move changes nothing; coming straight back starts from the beginning.
  const before=s.introNow(V,kit(V),now).time;s.pick(V);run(64);assert(s.introNow(V,kit(V),now).time>before,'a second tap does not restart it');
  s.pick(D);run(48);s.pick(V);run(400);const again=s.introNow(V,kit(V),now);assert(again&&again.time<.45,'picked again, it starts again');
  const still=desk(true);still.pick(D);assert(!still.introNow(D,kit(D),10)&&!still.introNow(D,kit(D),300),'Reduce Motion stands still');
  assert(/start\.onclick=\(\)=>\{\n  if\(step==='opponent'\)\{show\('arena'\)/.test(sel),'confirming never waits');}
 console.log('Intros: '+PLAYABLE.length+' fighters, each with their own; '+roster.length+' athletes covered');
})().catch(e=>{console.error(e);process.exit(1);});
