'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
const dist=path.resolve(path.join(process.argv[2]||'site','latest-main')),C=require(path.join(dist,'arena-cutaway.js')),O=require(path.join(dist,'orbit.js'));
const ids=['sunstone','future','coliseum','jade','paradise'],results=[];
for(const id of ids){
 const start=performance.now(),raw=fs.readFileSync(path.join(dist,'assets/arenas',id+'.glb')),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),jl=raw.readUInt32LE(12),g=JSON.parse(raw.subarray(20,20+jl)),bin=28+jl;
 if(id==='future'&&g.extras?.floorRawHash){
  const nodes=g.nodes.filter(n=>n.extras?.layer!==1),eligible=nodes.filter(n=>n.extras?.cut&&!('train' in n.extras)),tower=eligible.find(n=>n.name==='flagship'),b=C.aboveFloorBounds(tower,g,buf,bin),unit=O.floorUnit(id);
  const total=nodes.reduce((n,v)=>n+g.meshes[v.mesh].primitives.reduce((m,p)=>m+g.accessors[p.indices].count/3,0),0),originalDraws=nodes.reduce((n,v)=>n+g.meshes[v.mesh].primitives.length,0);
  const dims=[[320,300],[360,500],[376,509],[390,338],[390,590],[430,360],[420,644],[613,304],[844,235]];
  let cases=0,hidden=0,clear=0,visibleTower=0,hiddenTower=0;
  for(const [w,h] of dims)for(const r of [0,2,4,6,8.2])for(let k=0;k<24;k++){
   const a=k*Math.PI/12,p={x:r*Math.cos(a),z:r*Math.sin(a)};
   for(let j=0;j<24;j++)for(const d of [2.5,4,7.5,10,14]){
    const z=j*Math.PI/12,e={x:p.x+d*Math.cos(z),z:p.z+d*Math.sin(z)};if(Math.hypot(e.x,e.z)>8.2001)continue;
    const yaw=z+O.DUEL_ANGLE,f=O.lockedFrame(p,yaw,w,h,unit),P=O.lockedFlat(p,yaw,f);
    assert(Math.abs(P.x-w*.5)<1e-6&&Math.abs(P.y-h*(w<=h*3&&h<400&&w>h*1.5?.88:w<560?.70:.72))<1e-6);
    const occluded=C.flagshipOccludes(f,yaw,{p,e},b);occluded?hiddenTower++:visibleTower++;
    const cut=occluded||eligible.some(n=>n!==tower&&C.mask(f,yaw,{p,e},[n.extras.bounds]));cut?hidden++:clear++;cases++;
   }
  }
  assert(hidden>0&&hiddenTower>0&&visibleTower>0,'tower must cut only for obstructed sightlines');
  assert(nodes.find(n=>n.name==='floor')?.extras?.cut!==true&&nodes.find(n=>n.extras?.layer===0)?.extras?.cut!==true);
  assert(total<=200000&&originalDraws+1<=40);
  const res={id,eligible:eligible.map(n=>n.name),triangles:total,originalDraws,cases,hidden,clear,hiddenTower,visibleTower,peakDraws:originalDraws+1,viewports:dims};results.push(res);console.log(JSON.stringify(res));continue;
 }
 const sectors=id==='sunstone'||id==='paradise'?16:8,allMask=(1<<sectors)-1;const sections=[],bounds=[];let total=0,originalDraws=0;const eligible=[];
 for(const node of g.nodes){
  const cut=C.enabled(id,node)?C.partition(node,g,buf,bin,id,sectors):null;if(cut){bounds.push(...cut.bounds);eligible.push(node.name)}
  if(node.name==='floor'||node.name==='sky')assert.equal(cut,null,'floor and sky/water shell must never be cut');
  for(const p of g.meshes[node.mesh].primitives){
   const a=g.accessors[p.indices],v=g.bufferViews[a.bufferView],off=bin+(v.byteOffset||0)+(a.byteOffset||0),width={5121:1,5123:2,5125:4}[a.componentType];
   const read=i=>width===1?raw.readUInt8(off+i):width===2?raw.readUInt16LE(off+i*2):raw.readUInt32LE(off+i*4);
   const split=cut?C.split(g,buf,bin,p,cut.groups):null;total+=a.count/3;originalDraws++;
   if(!split){sections.push({count:a.count,cutGroup:0,vao:originalDraws,type:a.componentType,offset:a.byteOffset||0});continue;}
   assert.equal(split.indices.length,a.count);assert.equal(split.sections.reduce((a,b)=>a+b.count,0),a.count);
   const k=(a,b,c)=>a+','+b+','+c,counts=new Map();for(let i=0;i<a.count;i+=3){const key=k(read(i),read(i+1),read(i+2));counts.set(key,(counts.get(key)||0)+1);}
   for(let i=0;i<a.count;i+=3){const key=k(...split.indices.subarray(i,i+3));assert(counts.get(key)>0,'triangle changed');counts.set(key,counts.get(key)-1);}
   assert([...counts.values()].every(v=>v===0),'geometry lost');
   for(const sec of split.sections)for(let i=sec.offset/width;i<sec.offset/width+sec.count;i++)assert.equal(cut.groups[split.indices[i]],sec.cutGroup);
   sections.push(...split.sections.map(s=>({...s,vao:originalDraws,type:a.componentType})));
  }
 }
 assert(bounds.length>0);
 let intactDraws=0,intactTriangles=0;C.visibleRuns(sections,0,(_s,count)=>{intactDraws++;intactTriangles+=count/3;});assert.equal(intactDraws,originalDraws);assert.equal(intactTriangles,total);assert.equal(C.mask(null,0,null,bounds),0);const setupMs=performance.now()-start;
 let cases=0,hidden=0,clear=0,seen=0,fullCut=0,peakDraws=0,peakTriangles=0;
 const timings=[],unit=O.floorUnit(id),dims=[[320,300],[360,500],[376,509],[390,338],[390,590],[430,360],[420,644],[613,304],[844,235]],hist=new Array(allMask+1).fill(0);
 for(const [w,h] of dims)for(const r of [0,2,4,6,8.2])for(let k=0;k<24;k++){
  const a=k*Math.PI/12,p={x:r*Math.cos(a),z:r*Math.sin(a)};
  for(let j=0;j<24;j++)for(const d of [2.5,4,7.5,10,14]){
   const z=j*Math.PI/12,e={x:p.x+d*Math.cos(z),z:p.z+d*Math.sin(z)};if(Math.hypot(e.x,e.z)>8.2001)continue;
   const yaw=z+O.DUEL_ANGLE,f=O.lockedFrame(p,yaw,w,h,unit),P=O.lockedFlat(p,yaw,f);
   assert(Math.abs(P.x-w*.5)<1e-6&&Math.abs(P.y-h*(w<=h*3&&h<400&&w>h*1.5?.88:w<560?.70:.72))<1e-6);assert.equal(f.A.h,(w<=h*3&&h<400&&w>h*1.5?4.8:7.6)*unit);assert.equal(f.A.d,14*unit);
   const t=performance.now(),mask=C.mask(f,yaw,{p,e},bounds);timings.push(performance.now()-t);assert(mask>=0&&mask<=allMask);
   hist[mask]++;seen|=mask;mask?hidden++:clear++;if(mask===allMask)fullCut++;cases++;
   // Every candidate in the camera frustum or either fighter's sightline must be cut.
   const c=Math.cos(yaw),s=Math.sin(yaw),x=-f.shift.x,z0=f.A.d-f.shift.z,eye=[c*x-s*z0,f.A.h,s*x+c*z0];
   const targets=[p,e].flatMap(q=>[.15,1.6,3.6].map(h=>[q.x*unit,h*unit,q.z*unit]));
   for(const b of bounds)if(!(mask&b.group)){assert(!C.foreground(f,yaw,b),'foreground component visible');for(const t of targets)assert(!C.intersects(eye,t,b),'fighter occluded');}
   let draws=0,triangles=0;C.visibleRuns(sections,mask,(s,count)=>{draws++;triangles+=count/3;});
   const expectedTriangles=sections.filter(s=>!(s.cutGroup&mask)).reduce((sum,s)=>sum+s.count/3,0);assert.equal(triangles,expectedTriangles);
   peakDraws=Math.max(peakDraws,draws);peakTriangles=Math.max(peakTriangles,triangles);
  }
 }
 assert(hidden>0);assert.equal(fullCut,0,'all cutaway sectors cut simultaneously');assert(peakTriangles<=total);assert(total<=200000,'mobile map triangle budget');assert(peakDraws<=40,'mobile visible draw-call budget');
 timings.sort((a,b)=>a-b);
 const res={id,eligible,triangles:total,originalDraws,partitionedSections:sections.length,bounds:bounds.length,setupAndTriangleAuditMs:+setupMs.toFixed(2),cases,hidden,clear,sectors,activeSectorBits:seen,peakDraws,peakTriangles,p95CutawayMs:+timings[Math.ceil(timings.length*.95)-1].toFixed(3),maxCutawayMs:+timings.at(-1).toFixed(3),viewports:dims};
 results.push(res);console.log(JSON.stringify(res));
}
console.log('PASS: all 5 arenas',results.reduce((a,b)=>a+b.cases,0),'camera states');

