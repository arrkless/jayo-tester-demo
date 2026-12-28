'use strict';
// Exercise the production GLB loader and inspect the actual WebGL attribute
// uploads; no substitute mesh or hand-authored weight fixture.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
let captured=[];
const gl=new Proxy({bufferData:(target,arr)=>{if(ArrayBuffer.isView(arr))captured.push(arr)},getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))};
const ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console,createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js')+';window.roster=ROSTER;',ctx);
vm.runInContext(read('rigs.js'),ctx);
(async()=>{
 const view=win.JAYORigs.lineup(host());
 assert.equal(win.roster.length,18);
 let total=0,seams=0;
 for(const athlete of win.roster){
  captured=[];const m=await view.load(athlete.id);
  assert(m.primitives.every(p=>p.skinRepair),athlete.id+' missing skin repair');
  const n=m.primitives[0].vertexCount;
  const pos=captured.find(a=>a instanceof Float32Array&&a.length===n*3);
  const joints=captured.find(a=>a instanceof Uint8Array&&a.length===n*4);
  const weights=captured.find(a=>a instanceof Uint16Array&&a.length===n*4);
  assert(pos&&joints&&weights,athlete.id+' no repaired GPU attributes');
  const unique=new Set(),seen=new Map();let blended=0;
  for(let i=0;i<n;i++){
   let sum=0;
   for(let k=0;k<4;k++){const j=joints[i*4+k],w=weights[i*4+k];assert(j<m.skin.joints.length);sum+=w;if(w)unique.add(j);}
   assert.equal(sum,65535);
   if(weights[i*4+1]>0)blended++;
   const key=[pos[i*3],pos[i*3+1],pos[i*3+2]].map(v=>Math.round(v*1e5)).join(',');
   const prev=seen.get(key);
   if(prev!==undefined){seams++;for(let k=0;k<4;k++){assert.equal(joints[prev*4+k],joints[i*4+k]);assert.equal(weights[prev*4+k],weights[i*4+k]);}}
   else seen.set(key,i);
  }
  assert(unique.size>=12,athlete.id+' skin lost anatomical regions');
  assert(blended>n*.1,athlete.id+' skin collapsed to rigid weights');
  for(const name of ['Recover_Energy','Duck_Dodge','Jump_Dodge','Forward_Run','Backward_Dodge','Victory']){
   const c=m.clips[name];assert(c);
   const bones=view.skeleton(m,view.pose(m,c,c.duration*.5));assert(Array.from(bones).every(Number.isFinite),athlete.id+' invalid '+name);
  }
  total+=n;view.drop(athlete.id);
  console.log(athlete.id,n,'vertices,',unique.size,'active joints,',blended,'blended vertices');
 }
 console.log('RIG PIXEL QA: 18 athletes;',total,'vertices;',seams,'welded split vertices; animation poses finite.');
})().catch(e=>{console.error(e);process.exitCode=1});
