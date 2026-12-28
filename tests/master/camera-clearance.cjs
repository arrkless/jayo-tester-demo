'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(process.argv[2]||'web-demo/choose-opponent/dist'),O=require(path.join(root,'orbit.js')),C=require(path.join(root,'arena-cutaway.js'));const unit=O.floorUnit('sunstone');
const b=fs.readFileSync(path.join(root,'assets/arenas/sunstone.glb')),buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),jl=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+jl)),bin=28+jl,props=g.nodes.find(n=>n.name==='props');
const cut=C.partition(props,g,buf,bin);let triangles=0;const codes=new Set();
for(const p of g.meshes[props.mesh].primitives){
 const {indices,sections}=C.split(g,buf,bin,p,cut.groups),a=g.accessors[p.indices],v=g.bufferViews[a.bufferView],start=bin+(v.byteOffset||0)+(a.byteOffset||0),size=a.componentType===5125?4:2,read=(i)=>size===4?b.readUInt32LE(start+i*size):b.readUInt16LE(start+i*size);
 assert.equal(indices.length,a.count);assert.equal(sections.reduce((sum,x)=>sum+x.count,0),a.count);
 const keys=new Map();for(let i=0;i<a.count;i+=3){const k=[read(i),read(i+1),read(i+2)].join(',');keys.set(k,(keys.get(k)||0)+1);}
 for(let i=0;i<indices.length;i+=3){const k=Array.from(indices.subarray(i,i+3)).join(',');assert(keys.get(k)>0);keys.set(k,keys.get(k)-1);}
 assert([...keys.values()].every(x=>x===0),'each original triangle still present');
 for(const s of sections){codes.add(s.cutGroup);for(let i=s.offset/indices.BYTES_PER_ELEMENT;i<(s.offset/indices.BYTES_PER_ELEMENT)+s.count;i++)assert.equal(cut.groups[indices[i]],s.cutGroup);}
 triangles+=a.count/3;
}
assert.deepEqual([...codes].sort((a,b)=>a-b),[0,1,2,4,8,16,32,64,128]);assert(cut.bounds.length>100);
assert(!('clearancePitch' in O),'camera lift must be removed');
let cases=0,hidden=0,clear=0,seen=0,hist=Array(256).fill(0);const near=(a,b)=>assert(Math.abs(a-b)<1e-6);
for(const r of [0,2,4,6,8.2])for(let k=0;k<36;k++){
 const a=k*Math.PI/18,p={x:r*Math.cos(a),z:r*Math.sin(a)};
 for(let j=0;j<36;j++)for(const d of [2.5,4,7.5,10,14]){
  const z=j*Math.PI/18,e={x:p.x+d*Math.cos(z),z:p.z+d*Math.sin(z)};if(Math.hypot(e.x,e.z)>8.2001)continue;
  const yaw=z+O.DUEL_ANGLE,f=O.lockedFrame(p,yaw,390,338,unit),mask=C.mask(f,yaw,{p,e},cut.bounds);
  assert(mask>=0&&mask<=255);hist[mask]++;seen|=mask;if(mask)hidden++;else clear++;cases++;
  near(f.A.h,4.8*unit);near(f.A.d,12.2*unit);const P=O.lockedFlat(p,yaw,f);near(P.x,390*.24);near(P.y,338*.85);
  for(const bound of cut.bounds)if(C.foreground(f,yaw,bound))assert(mask&bound.group,"foreground geometry at screen edge must be omitted");
  const c=Math.cos(yaw),s=Math.sin(yaw),x=-f.shift.x,t=f.A.d-f.shift.z,eye=[c*x-s*t,f.A.h,s*x+c*t];
  for(const q of [p,e])for(const h of [.15,1.6,3.6])for(const bound of cut.bounds){
    if(C.intersects(eye,[q.x*unit,h*unit,q.z*unit],bound))assert(mask&bound.group,'obstructing building must be omitted');
  }
 }
}
assert.equal(seen,255);assert(hidden>100);assert(hist[255]===0,"at least one backdrop sector must remain");;
assert.equal(C.mask(null,0,null,cut.bounds),0);
assert.equal(C.foreground(O.lockedFrame({x:0,z:0},0,390,338,unit),0,{min:[100,0,0],max:[102,3,1]}),false);
console.log('PASS',triangles,'unaltered architectural triangles;',cut.bounds.length,'connected building pieces;',cases,'ring positions;',hidden,'cutaway /',clear,'clear; all eight sectors; fixed camera projection.');
