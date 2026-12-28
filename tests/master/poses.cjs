'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path'),zlib=require('zlib');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const source=read('rigs.js').replace('requestAnimationFrame(frame);return {set,play,reset,camera,status','window.__check??={};window.__check[side]={model:()=>active,pose,skeleton,sampleCorrectives};requestAnimationFrame(frame);return {set,play,reset,camera,status');
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))};
const ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,Int32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console,createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js')+'\nwindow.__roster=ROSTER;window.__moves=MOVES;',ctx);vm.runInContext(source,ctx);
function glb(name){let b=zlib.gunzipSync(fs.readFileSync(path.join(root,'assets/rigs',name))),n=b.readUInt32LE(12);return {j:JSON.parse(b.subarray(20,20+n)),b:b.subarray(28+n)};}
function acc(glb,i){let a=glb.j.accessors[i],v=glb.j.bufferViews[a.bufferView],off=(v.byteOffset||0)+(a.byteOffset||0);return glb.b.subarray(off,off+v.byteLength);}
const testnames=['Idle','Forward_Run','Backpedal','Pivot_Plant','Brake_Stop','Sidestep_Dodge','Backward_Dodge','Duck_Dodge','Jump_Dodge','Head_Clutch','Arm_Grab','Limp','Body_Recoil','Recover_Energy','Rally_Return','Ultimate_Attack','Victory','Defeat'];
(async()=>{const rows=[],manifest=JSON.parse(fs.readFileSync(path.join(root,'runtime-manifest.json'))).rigs;
for(const a of win.__roster){let r=manifest.find(r=>r.runtimeID===a.id);assert(r);let g=glb(r.file);let at=g.j.meshes[0].primitives[0].attributes;const w=acc(g,at.WEIGHTS_0),j=acc(g,at.JOINTS_0);for(let k=0;k<w.length;k+=4){assert(w[k]+w[k+1]+w[k+2]+w[k+3]===255);for(let z=0;z<4;z++)assert(j[k+z]<20);}
await win.JAYORigs.set('p',a.id);const h=win.__check.p,m=h.model();assert(m&&m.athlete.id===a.id);assert(m.j.extras.jayoRetarget);assert(!m.corrections);assert(m.painted);
const rest=m.j.nodes.map(n=>({translation:n.translation||[0,0,0],rotation:n.rotation||[0,0,0,1],scale:n.scale||[1,1,1]}));let mat=h.skeleton(m,rest);let err=0;for(let k=0;k<20*16;k++)err=Math.max(err,Math.abs(mat[k]-(k%16===0||k%16===5||k%16===10||k%16===15?1:0)));assert(err<.003,'bind matrix mismatch: '+err);
const check=[];for(const n of testnames)assert(m.clips[n],a.name+' missing '+n);let samples=0;for(const [n,c] of Object.entries(m.clips)){if(!c||!Number.isFinite(c.duration)){check.push(n+' invalid duration');continue;}for(let k=0;k<=12;k++){try{const p=h.pose(m,c,c.duration*k/12);const mat=h.skeleton(m,p);if(!mat.every(Number.isFinite))throw Error('nonfinite');samples++;}catch(e){check.push(n+': '+e.message);break;}}}
const snapshots={};for(const n of ['Idle','Forward_Run','Backpedal','Brake_Stop','Sidestep_Dodge','Ultimate_Attack'])snapshots[n]=Array.from(h.skeleton(m,h.pose(m,m.clips[n],m.clips[n].duration*.45)));
rows.push({name:a.name,id:a.id,clips:Object.keys(m.clips).length,samples,bindError:err,errors:check});console.log(a.name,rows.at(-1));}
assert(rows.length===18&&rows.every(r=>r.errors.length===0));console.log('PASS',rows.reduce((n,r)=>n+r.samples,0),'pose samples across 18 athletes');
})().catch(e=>{console.error(e);process.exitCode=1});
