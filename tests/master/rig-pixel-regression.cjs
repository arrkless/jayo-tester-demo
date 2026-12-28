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
 const expected=win.roster.filter(a=>a.sport!=='golf');assert.equal(expected.length,18);
 const manifestPath=path.join(root,'runtime-manifest.json');
 if(fs.existsSync(manifestPath)){
  const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8')),files=manifest.rigSurfaceRepair?.supplements;
  assert.equal(files?.length,18);
  for(const r of files){const b=fs.readFileSync(path.join(root,'assets','rigs',r.file));assert.equal(b.length,r.bytes);assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),r.sha256);}
 }

 let total=0,seams=0;
 for(const athlete of expected){
  captured=[];const m=await view.load(athlete.id);
  assert(m.primitives.every(p=>p.surfaceRepair),athlete.id+' missing V3 surface supplement');assert.equal(m.primitives[0].topologyRepair,/rafael-nadal|shohei-ohtani/.test(athlete.id));
  const n=m.primitives[0].vertexCount;
  const pos=captured.find(a=>a instanceof Float32Array&&a.length===n*3);
  const joints=captured.find(a=>a instanceof Uint8Array&&a.length===n*4);
  const weights=captured.find(a=>a instanceof Uint16Array&&a.length===n*4);
  assert(pos&&joints&&weights,athlete.id+' no repaired GPU attributes');
  const indices=captured.find(a=>a instanceof Uint32Array&&a.length===m.primitives[0].count);assert(indices&&indices.every(i=>i<n),athlete.id+' invalid repaired triangles');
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
  if(athlete.id==='men-soccer-cristiano-ronaldo'){
   assert(m.j.extras.jayoShoulderAnchorRepair);
   const bind=k=>{const b=m.ibm.slice(k*16,k*16+16);return [0,1,2].map(i=>-(b[4*i]*b[12]+b[4*i+1]*b[13]+b[4*i+2]*b[14]));};
   assert(Math.abs(bind(6)[1]-bind(10)[1])<.001,'Ronaldo shoulder height');
   assert(Math.hypot(...bind(11).map((v,i)=>v-bind(10)[i]))<.6,'Ronaldo arm length');
  }
  let maxStretch=0;
  for(const name of ['Recover_Energy','Duck_Dodge','Jump_Dodge','Forward_Run','Backward_Dodge','Victory','Head_Clutch']){
   const c=m.clips[name];assert(c);
   const bones=view.skeleton(m,view.pose(m,c,c.duration*.5));assert(Array.from(bones).every(Number.isFinite),athlete.id+' invalid '+name);
   const deformed=new Float32Array(pos.length);
   for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let px=0,py=0,pz=0;
    for(let k=0;k<4;k++){const o=joints[i*4+k]*16,w=weights[i*4+k]/65535;px+=w*(bones[o]*x+bones[o+4]*y+bones[o+8]*z+bones[o+12]);py+=w*(bones[o+1]*x+bones[o+5]*y+bones[o+9]*z+bones[o+13]);pz+=w*(bones[o+2]*x+bones[o+6]*y+bones[o+10]*z+bones[o+14]);}
    deformed[i*3]=px;deformed[i*3+1]=py;deformed[i*3+2]=pz;
   }
   for(let f=0;f<indices.length;f+=3)for(let k=0;k<3;k++){const a=3*indices[f+k],b=3*indices[f+(k+1)%3];const rest=Math.hypot(pos[a]-pos[b],pos[a+1]-pos[b+1],pos[a+2]-pos[b+2]),posed=Math.hypot(deformed[a]-deformed[b],deformed[a+1]-deformed[b+1],deformed[a+2]-deformed[b+2]);if(rest>1e-4&&posed>rest*4)maxStretch=Math.max(maxStretch,posed-rest);}
  
  }
  assert(maxStretch<.16,athlete.id+" remaining stretched strip "+maxStretch);
  total+=n;view.drop(athlete.id);
  console.log(athlete.id,n,'vertices,',unique.size,'active joints,',blended,'blended vertices, max extension',maxStretch.toFixed(4));
 }
 console.log('RIG SURFACE QA: 18 athletes;',total,'vertices;',seams,'welded split vertices; animation poses finite.');
})().catch(e=>{console.error(e);process.exitCode=1});
