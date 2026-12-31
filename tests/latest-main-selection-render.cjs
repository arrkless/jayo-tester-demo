'use strict';
// Real packed models, actual selector pose and renderer pipeline; GL command
// recorder, not physical GPU or handset. Complements the browser smoke test.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main')),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const ids=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,26);
const motion=require(path.join(root,'sport-motion.js'));
const gl=new Proxy({NO_ERROR:0,isContextLost:()=>false,getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({clientWidth:390,clientHeight:844,dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}});
const document={querySelector:()=>host(),getElementById:()=>null,createElement:()=>({clientWidth:390,clientHeight:844,setAttribute(){},getContext:()=>gl,style:{},remove(){},toDataURL:()=>''})};
const win={JAYOSportMotion:motion},warnings=[];
const ctx=vm.createContext({window:win,document,performance,requestAnimationFrame(){},devicePixelRatio:3,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console:{...console,warn:(...m)=>warnings.push(m.map(String).join(' '))},createImageBitmap:async()=>({close(){}}),fetch:async u=>{const p=path.join(root,u.split('?')[0]);return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response('',{status:404});}});
vm.runInContext(read('data.js'),ctx);vm.runInContext(read('rigs.js'),ctx);
const roster=vm.runInContext('ROSTER',ctx);
const view=win.JAYORigs.lineup(host());assert(view);
const select=read('select.js');
const stand=select.slice(select.indexOf(' const TIGER_STAND='),select.indexOf(' function paint('));
const actualStanding=new Function('view',stand+';return standing;')(view);
const percentile=(n,q)=>n.slice().sort((a,b)=>a-b)[Math.min(n.length-1,Math.floor(n.length*q))];
(async()=>{
 const rows=[],requested=process.env.JAYO_TEST_IDS?.split(',')||ids;
 for(const id of requested){
  const athlete=roster.find(a=>a.id===id);assert(athlete,id);
  const start=performance.now();const model=await view.load(id);const loadMs=performance.now()-start;
  const pool=motion.celebrationsFor(athlete,'win').map(c=>c.name);assert(pool.length&&pool.every(n=>!/^Victory$|Generic/i.test(n)),id+' must have a named athlete-specific win');
  let samples=0,drawMs=[];
  for(const name of pool){
   const clip=model.clips[name];assert(clip&&clip.duration>0,id+' '+name+' missing');
   const baseline=actualStanding(model,id,0,{clip:name,time:0,w:1,flash:0});let motionDelta=0;
   for(let f=0;f<=12;f++){
    const time=f*clip.duration/12,mix={clip:name,time,w:f===0||f===12?.2:1,flash:f<5?.8:0};
    const pose=actualStanding(model,id,time,mix);assert(pose.every(p=>[...p.translation,...p.rotation,...p.scale].every(Number.isFinite)),id+' '+name+' pose');
    assert(view.skeleton(model,pose).every(Number.isFinite),id+' '+name+' skeleton');
    motionDelta=Math.max(motionDelta,pose.reduce((total,p,i)=>total+Math.min(Math.hypot(...p.rotation.map((q,j)=>q-baseline[i].rotation[j])),Math.hypot(...p.rotation.map((q,j)=>q+baseline[i].rotation[j])))+Math.hypot(...p.translation.map((q,j)=>q-baseline[i].translation[j])),0));
    const at=performance.now();view.draw([{id,model,on:true,unit:110,x:195,y:650,az:-.28,dim:0,flash:mix.flash,clip:'Idle',clipTime:time,center:[0,0,0],mix,pose:()=>pose}],390,844,1.5);drawMs.push(performance.now()-at);samples++;
   }
   assert(motionDelta>.06,id+' '+name+' has no meaningful animated joint movement');
  }
  view.drop(id);rows.push({id,clips:pool,samples,loadMs:+loadMs.toFixed(2),cpuDrawP95Ms:+percentile(drawMs,.95).toFixed(2)});
  console.log(JSON.stringify(rows.at(-1)));
 }
 assert.equal(rows.length,requested.length);if(!process.env.JAYO_TEST_IDS)assert.equal(rows.length,26);
 console.log('REAL PACKED RIG CELEBRATIONS PASS:',rows.length,'athletes,',rows.reduce((n,r)=>n+r.clips.length,0),'clips,',rows.reduce((n,r)=>n+r.samples,0),'sampled frames; mock GL/no handset FPS');
})().catch(e=>{console.error(e);process.exit(1)});
