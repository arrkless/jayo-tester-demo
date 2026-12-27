'use strict';
// Low on health, every fighter stands on one leg, hops, breathes hard and sways, wherever they were hit, on the real packed models.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const hook='return {set,play,reset,camera,';let src=read('rigs.js');assert.equal(src.split(hook).length,2);
src=src.replace('primitives.push({vao,','primitives.push({raw:["POSITION","JOINTS_0","WEIGHTS_0"].map(k=>acc(prim.attributes[k])),vao,');assert(src.includes('raw:['));src=src.replace(hook,'(window.__rig??={})[side]={pose,fatiguePose,limpOf,model:()=>active};'+hook);
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))};
const ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console:{...console,warn:m=>{throw Error(m);}},createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js'),ctx);vm.runInContext(src,ctx);
const mul=(a,b)=>Array.from({length:16},(_,i)=>[0,1,2,3].reduce((s,l)=>s+a[l*4+i%4]*b[(i>>2)*4+l],0));
const trs=({translation:t,rotation:[x,y,z,w],scale:[a,b,c]})=>[(1-2*y*y-2*z*z)*a,(2*x*y+2*w*z)*a,(2*x*z-2*w*y)*a,0,(2*x*y-2*w*z)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*w*x)*b,0,(2*x*z+2*w*y)*c,(2*y*z-2*w*x)*c,(1-2*x*x-2*y*y)*c,0,...t,1];
const cards=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]),PLAYABLE=['men-soccer-erling-haaland',...cards];
(async()=>{
 assert(cards.length>=3,'fighters found');
 for(const id of PLAYABLE){
  await win.JAYORigs.set('e',id);const rig=win.__rig.e,m=rig.model(),nodes=m.j.nodes,parent=new Map();nodes.forEach((x,i)=>(x.children||[]).forEach(k=>parent.set(k,i)));
  const world=(v,n)=>{let i=nodes.findIndex(x=>x.name===n),o=null;assert(i>=0,n);for(;i!==undefined;i=parent.get(i))o=o?mul(trs(v[i]),o):trs(v[i]);return o;},at=(v,n)=>world(v,n).slice(12,15),idle=rig.pose(m,m.clips.Idle,0);
  const tipIn=m.hasBat&&(()=>{const h=world(idle,'hand.R'),d=(m.racket?[-.5607,1.3963,1.2513]:[-.38159606,.19295758,.53507179]).map((x,i)=>x-h[12+i]),s=h[0]**2+h[1]**2+h[2]**2;return [0,4,8].map(c=>(h[c]*d[0]+h[c+1]*d[1]+h[c+2]*d[2])/s);})();
  const tip=v=>{const h=world(v,'hand.R');return [0,1,2].map(i=>h[i]*tipIn[0]+h[4+i]*tipIn[1]+h[8+i]*tipIn[2]+h[12+i]);};
  const ground=at(idle,'foot.L')[1],lifted=v=>at(v,'foot.R')[1]-at(v,'foot.L')[1],hurt=(region,hp,now,calm=false,floor=0,gait=null)=>rig.fatiguePose(m,idle,region,hp,now,calm,floor,gait).values;
  let least=9,top=0,bat=9;
  for(const region of ['body','arm','head','leg'])for(const hp of [30,20,8,1]){
   let high=0,down=0,last=null;
   for(let now=0;now<2500;now+=25){
    const v=hurt(region,hp,now),L=at(v,'foot.L'),up=lifted(v);assert(v.every(x=>x.rotation.every(Number.isFinite)));
    least=Math.min(least,up);assert(up>.35,`${id}, ${region} hit, ${hp} health: the hurt foot is only ${up.toFixed(2)} up`);
    assert(L[1]>ground-.005,'the standing foot sinks');high=Math.max(high,L[1]-ground);if(L[1]-ground<.01)down++;
    const hips=at(v,'pelvis');assert(Math.hypot(hips[0]-L[0],hips[2]-L[2])<.42,id+' balances over the standing foot: '+Math.hypot(hips[0]-L[0],hips[2]-L[2]).toFixed(2));
    if(last)assert(Math.max(...last.map((x,k)=>Math.abs(x-L[k])))<.06,'the hop has no jumps in it');last=L;
    if(m.hasBat){const a=at(v,'hand.R'),b=tip(v),knee=at(v,'shin.R'),foot=at(v,'foot.R');for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)bat=Math.min(bat,Math.hypot(...a.map((x,k)=>x+(b[k]-x)*i/10-knee[k]-(foot[k]-knee[k])*j/10)));}
   }
   assert(high>.12&&down>20,`${id} hops and lands: ${high.toFixed(2)}, ${down}`);top=Math.max(top,high);
   // Moving, the hops come faster and the foot still never comes down. Reduce Motion holds the pose without hopping.
   let hops=0,was=false;for(let now=0;now<1000;now+=16){const v=hurt(region,hp,now,false,0,{amount:1,phase:now*.019}),air=at(v,'foot.L')[1]-ground>.15;if(air&&!was)hops++;was=air;assert(lifted(v)>.35);}
   assert(hops>=2&&hops<=4,id+' hops '+hops+' times a second when moving');
   const a=hurt(region,hp,300,true),b=hurt(region,hp,900,true);assert(lifted(a)>.35&&Math.abs(at(a,'foot.L')[1]-ground)<.005&&Math.abs(at(b,'foot.L')[1]-ground)<.005,'Reduce Motion stands still on one leg');
  }
  // Breathing: chest and head heave slowly, the body sways, more as health falls. The head stays between the hands holding it.
  const span=(region,hp,calm,n,axis)=>{let lo=9,hi=-9,was=null,step=0;for(let now=0;now<11700;now+=30){const v=hurt(region,hp,now,calm),f=at(v,'foot.L'),x=at(v,n)[axis]-f[axis];lo=Math.min(lo,x);hi=Math.max(hi,x);if(was!==null)step=Math.max(step,Math.abs(x-was));was=x;}assert(step<.05,'no jerks: '+step.toFixed(3));return hi-lo;};
  const heave=[];
  for(const region of ['body','arm','head','leg']){
   const [low,mid]=[15,50].map(hp=>span(region,hp,false,'head',2)),sway=span(region,15,false,'head',0);heave.push(low);
   assert(low>.25,`${id}, ${region}: the head only goes ${low.toFixed(2)} back and forth`);assert(sway>(m.hasBat?.12:.2),`${id}, ${region}: sways ${sway.toFixed(2)}`);
   assert(mid>.06&&mid<low*.8,`${id}, ${region}: heavier as health falls, ${mid.toFixed(2)} then ${low.toFixed(2)}`);
   assert(span(region,15,true,'head',2)<.001&&span(region,15,true,'head',0)<.001,'Reduce Motion does not heave');
  }
  {const gap=v=>Math.hypot(...at(v,'head').map((x,k)=>x-at(v,'hand.L')[k])),all=[];for(let now=0;now<11700;now+=60)all.push(gap(hurt('head',15,now)));if(process.env.PRINT)console.log(id,'hand to head',Math.min(...all).toFixed(2),Math.max(...all).toFixed(2));assert(Math.max(...all)<.3,'his hand stays on his head: '+Math.max(...all).toFixed(2));}
  // Healthy fighters are untouched by other hits; a leg injury shows early, and more as health drops.
  for(const region of ['body','arm','head'])assert.equal(rig.limpOf(region,60,0),0);
  const early=lifted(hurt('leg',55,0,true,.3))-lifted(idle),late=lifted(hurt('leg',25,0,true,.3))-lifted(idle);assert(early>.03&&late>early*2,'a leg injury builds up');
  let was=0;for(let hp=100;hp>0;hp--)for(const region of ['arm']){const l=rig.limpOf(region,hp,0);assert(l>=was&&l-was<.1);was=l;}assert.equal(was,1);assert.equal(rig.limpOf('leg',0,.8),0,'not once they are out');
  if(m.hasBat)assert(bat>.12,'the bat goes through his leg: '+bat.toFixed(2));
  console.log(id.padEnd(34),'head heaves',Math.min(...heave).toFixed(2)+'+','hurt foot at least',least.toFixed(2),'up, hops',top.toFixed(2),m.hasBat?'bat clear of leg by '+bat.toFixed(2):'');
 }
 console.log('Limp: '+PLAYABLE.length+' fighters, 4 kinds of hit');
})().catch(e=>{console.error(e);process.exit(1);});
