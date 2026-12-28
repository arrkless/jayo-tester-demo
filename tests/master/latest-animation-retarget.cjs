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
 const clips=['Backward_Dodge','Duck_Dodge','Jump_Dodge','Capture_Ready','Capture_Control','Failed_Rally','Light_Fatigue','Arena_Entrance','Switch_Out','Switch_In','Victory','Defeat','Recover_Energy'];
 for(const athlete of win.roster){
  const m=await view.load(athlete.id),idle=view.skeleton(m,view.pose(m,m.clips.Idle,0)),before=JSON.stringify(m.j.nodes);
  const startFeet=['foot.L','foot.R'].map(n=>joint(m,idle,n));let maxStep=0,errs=[];
  for(const name of clips){
   const c=m.clips[name];assert(c,name);let previous=null;
   for(const dir of /Dodge/.test(name)?[-1,1]:[1]){
    m.evadeDir=dir;
    for(let i=0;i<=50;i++){
     const t=c.duration*i/50,p=view.pose(m,c,t),b=view.skeleton(m,p);
     assert(b.every(Number.isFinite),athlete.id+' '+name+' '+t);
     for(const v of p)assert(Math.abs(Math.hypot(...v.rotation)-1)<.001,athlete.id+' '+name+' quaternion');
     if(i===50&&['Backward_Dodge','Duck_Dodge','Jump_Dodge','Failed_Rally','Arena_Entrance','Switch_In','Recover_Energy'].includes(name)&&difference(b,idle)>.001)errs.push(name+':endpoint:'+difference(b,idle).toFixed(3));
     if(['Victory','Defeat'].includes(name)&&Math.max(...['foot.L','foot.R'].map((n,k)=>dist(joint(m,b,n),startFeet[k])))>.12)errs.push(name+':foot');
     if(previous&&i>0){let step=Math.max(...p.map((v,k)=>2*Math.acos(Math.min(1,Math.abs(v.rotation.reduce((a,x,j)=>a+x*previous[k].rotation[j],0))))));maxStep=Math.max(maxStep,step);}
     previous=p;samples++;
    }
   }
   reduced=true;const q=view.skeleton(m,view.pose(m,c,c.duration*.5));assert(q.every(Number.isFinite));reduced=false;
  }
  for(let i=0;i<=100;i++){const f=view.severeFatiguePose(m,view.pose(m,m.clips.Idle,0),40,i*20,false);const b=view.skeleton(m,f.values);assert(b.every(Number.isFinite));samples++;if(Math.max(...['foot.L','foot.R'].map((n,k)=>dist(joint(m,b,n),startFeet[k])))>.12)errs.push('severe fatigue foot');}
  assert.equal(JSON.stringify(m.j.nodes),before,'bind mutation '+athlete.id);
  assert.equal(errs.length,0,athlete.id+' foot-contact / endpoint: '+Array.from(new Set(errs)));
  assert(maxStep<.90,athlete.id+' discontinuous joint step '+maxStep);
  await win.JAYORigs.set('p',athlete.id);win.JAYORigs.health('p',100,'body',0);
  assert.equal(win.JAYORigs.presentationDuration('p','Arena_Entrance'),2.55);assert.equal(win.JAYORigs.presentationDuration('p','Switch_Out'),1.20);assert.equal(win.JAYORigs.presentationDuration('p','Switch_In'),1.55);
  win.JAYORigs.health('p',60,'leg',.5);assert(win.JAYORigs.presentationDuration('p','Switch_Out')<=1.2);
  const f=view.severeFatiguePose(m,view.pose(m,m.clips.Idle,0),40,1000,false,{amount:1,phase:0});const g=view.fatiguePose(m,view.pose(m,m.clips.Idle,0),'body',40,1000,false,0,{amount:1,phase:0});assert.equal(JSON.stringify(f.values),JSON.stringify(g.values),'moving fatigue fallback');
  reduced=true;assert(win.JAYORigs.presentationDuration('p','Switch_In')<=1.55);reduced=false;
  console.log(athlete.id,'max rotation step',maxStep.toFixed(3),'flags',Array.from(new Set(errs)));
  view.drop(athlete.id);
 }
 console.log('PASS finite + normalized + immutable bind:',samples,'samples,',win.roster.length,'athletes');
})().catch(e=>{console.error(e);process.exitCode=1;});
