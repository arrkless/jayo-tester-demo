'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
let reduced=false;
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))},ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:reduced}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console,createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js')+';window.roster=ROSTER;',ctx);vm.runInContext(read('rigs.js'),ctx);
const difference=(x,y)=>x.reduce((m,v,i)=>Math.max(m,Math.abs(v-y[i])),0);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function joint(model,mat,n){let k=model.skin.joints.findIndex(j=>model.j.nodes[j].name===n),a=model.ibm.slice(k*16,k*16+16),b=mat.slice(k*16,k*16+16);assert(k>=0,n);let p=[0,1,2].map(i=>-(a[i*4]*a[12]+a[i*4+1]*a[13]+a[i*4+2]*a[14]));return [0,1,2].map(i=>b[i]*p[0]+b[4+i]*p[1]+b[8+i]*p[2]+b[12+i]);}
(async()=>{
 const view=win.JAYORigs.lineup(host());let samples=0;
 for(const athlete of win.roster){
  const m=await view.load(athlete.id),c=m.clips.Recover_Energy;assert.equal(c.duration,3.2);const start=view.skeleton(m,view.pose(m,c,0));const f0=['foot.L','foot.R'].map(n=>joint(m,start,n));
  const equipment=['cricket','tennis','baseball','golf'].includes(athlete.sport),free=equipment?[m.lefty?'R':'L']:athlete.id==='men-soccer-cristiano-ronaldo'?['L']:['L','R'];
  const unchanged=JSON.stringify(m.j.nodes);
  let maxFoot=0,maxHand=0,minHand=Infinity,breaths=[];
  for(let i=0;i<=320;i++){
   const t=i/100,p=view.pose(m,c,t),b=view.skeleton(m,p);assert(b.every(Number.isFinite),athlete.id+' invalid matrix '+t);
   maxFoot=Math.max(maxFoot,...['foot.L','foot.R'].map((n,i)=>dist(joint(m,b,n),f0[i])));
   if(i>=45&&i<=275){const head=joint(m,b,'head');for(const side of free){const hand=joint(m,b,'hand.'+side);maxHand=Math.max(maxHand,dist(hand,head));minHand=Math.min(minHand,dist(hand,head));}breaths.push([t,joint(m,b,'head')[1]]);}
   if(i===320)assert(difference(b,start)<1e-6,'neutral endpoint '+athlete.id);
   samples++;
  }
  assert.equal(JSON.stringify(m.j.nodes),unchanged,'Recover must not mutate the model bind skeleton');
  const peaks=breaths.filter((b,i)=>i>0&&i<breaths.length-1&&b[1]>breaths[i-1][1]&&b[1]>breaths[i+1][1]);
  console.log(athlete.id,{maxFoot,maxHand,minHand,peaks:peaks.map(x=>x[0]),equipment});
  assert(maxFoot<.005,'foot drift '+athlete.id);assert(maxHand<.65,'hand cannot reach head '+athlete.id);assert(minHand>.10,'hand intersects head joint '+athlete.id);assert.equal(peaks.length,2,'two breaths '+athlete.id);
  await win.JAYORigs.set('p',athlete.id);win.JAYORigs.health('p',100,'body',0);assert(win.JAYORigs.play('p','Recover_Energy'));assert.equal(win.JAYORigs.recoveryDuration('p'),3.2);win.JAYORigs.health('p',60,'leg',.5);assert.equal(win.JAYORigs.recoveryDuration('p'),0);reduced=true;assert.equal(win.JAYORigs.recoveryDuration('p'),0);reduced=false;
  view.drop(athlete.id);
 }
 assert(read('app.js').includes('await wait(presentationMs)'));assert(read('app.js').includes('TurnEngine.apply(actor,target,move,result)'));
 console.log('PASS',samples,'actual Meshy rig pose samples across',win.roster.length,'athletes; endpoint continuity, foot anchors, two breaths, equipment variant, injury/reduced-motion protection, playback window');
})().catch(e=>{console.error(e);process.exitCode=1;});
