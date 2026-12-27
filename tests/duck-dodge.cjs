'use strict';
// The V116 duck on the real packed fighters: both feet stay planted, the head goes well under the ball, the hips move to the chosen side,
// Kohli's bat stays off the floor, and it starts and ends exactly in the idle pose. All five fighters, both sides of the arena, both directions.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const hook='return {set,play,reset,camera,';let src=read('rigs.js');assert.equal(src.split(hook).length,2);
src=src.replace(hook,'(window.__rig??={})[side]={evadePose,model:()=>active};'+hook);
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))};
const ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console:{...console,warn:m=>{throw Error(m);}},createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js'),ctx);vm.runInContext(src,ctx);
const mul=(a,b)=>Array.from({length:16},(_,i)=>[0,1,2,3].reduce((s,l)=>s+a[l*4+i%4]*b[(i>>2)*4+l],0));
const trs=({translation:t,rotation:[x,y,z,w],scale:[a,b,c]})=>[(1-2*y*y-2*z*z)*a,(2*x*y+2*w*z)*a,(2*x*z-2*w*y)*a,0,(2*x*y-2*w*z)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*w*x)*b,0,(2*x*z+2*w*y)*c,(2*y*z-2*w*x)*c,(1-2*x*x-2*y*y)*c,0,...t,1];
const names=['foot.L','foot.R','pelvis','head','hand.R'],FIGHTERS=['men-soccer-erling-haaland','men-cricket-virat-kohli','men-soccer-virgil-van-dijk','men-soccer-gianluigi-donnarumma','men-tennis-carlos-alcaraz','men-tennis-rafael-nadal','men-soccer-cristiano-ronaldo','women-tennis-coco-gauff','men-basketball-lebron-james','women-basketball-aja-wilson'];
(async()=>{let n=0;
 for(const id of FIGHTERS)for(const side of ['p','e']){
  await win.JAYORigs.set(side,id);const rig=win.__rig[side],m=rig.model();assert(m,'loaded '+id);
  const parent=new Map();m.j.nodes.forEach((x,i)=>(x.children||[]).forEach(k=>parent.set(k,i)));
  const world=(v,name)=>{let i=m.j.nodes.findIndex(x=>x.name===name),out=null;assert(i>=0,name);for(;i!==undefined;i=parent.get(i))out=out?mul(trs(v[i]),out):trs(v[i]);return out;};
  // Kohli's bat tip, fixed to his right hand (V116's own measuring point).
  const tipIn=(()=>{if(!m.hasBat)return null;const v=rig.evadePose(m,'Duck_Dodge',0),h=world(v,'hand.R'),d=(m.racket?[-.5607,1.3963,1.2513]:[-.38159606,.19295758,.53507179]).map((x,i)=>x-h[12+i]),s=h[0]**2+h[1]**2+h[2]**2;return [0,4,8].map(c=>(h[c]*d[0]+h[c+1]*d[1]+h[c+2]*d[2])/s);})();
  for(const dir of [-1,1]){m.evadeDir=dir;const at=t=>{const v=rig.evadePose(m,'Duck_Dodge',t);return Object.fromEntries(names.map(k=>[k,world(v,k)]));},idle=at(0);let drop=0,shift=0,feet=0,bat=9;
   for(let i=0;i<=48;i++){const t=i/48,q=at(t);n++;
    for(const f of ['foot.L','foot.R']){const off=Math.hypot(...[12,13,14].map(k=>q[f][k]-idle[f][k]));feet=Math.max(feet,off);for(let k=0;k<12;k++)assert(Math.abs(q[f][k]-idle[f][k])<.001,id+' boot turned');}
    const down=idle.head[13]-q.head[13];if(t>=.30&&t<=.60)assert(down>.80,id+' head only '+down.toFixed(2)+' down at '+t.toFixed(2));
    if(i===24){drop=down;shift=q.pelvis[12]-idle.pelvis[12];}
    if(tipIn){const h=q['hand.R'],y=h[1]*tipIn[0]+h[5]*tipIn[1]+h[9]*tipIn[2]+h[13];bat=Math.min(bat,y);}
    if(i===48)for(const k of names)assert(q[k].every((x,j)=>Math.abs(x-idle[k][j])<1e-4),'back to idle');}
   console.log(id.split('-').pop().padEnd(11),side,dir>0?'right':'left ','head down',drop.toFixed(2),'hips across',shift.toFixed(2),'feet moved',feet.toFixed(4),tipIn?'lowest bat tip '+bat.toFixed(2):'');
   assert(feet<.003,id+' feet moved '+feet);assert(Math.sign(shift)===dir&&Math.abs(shift)>.25,'moves to the chosen side');if(tipIn)assert(bat>.15,'bat in the floor');
  }}
 console.log('Duck: '+n+' poses on all five fighters, feet planted, head under the ball');
})().catch(e=>{console.error(e);process.exit(1);});
