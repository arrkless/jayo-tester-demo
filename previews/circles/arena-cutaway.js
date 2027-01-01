'use strict';
// The baked arena meshes join many architectural pieces. Weld identical positions
// across materials, then partition whole connected pieces into eight camera-facing
// sectors. Protect the playing floor, sky/water shell and distant scenery.
const JAYOCutaway=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function reader(g,buf,bin,index){
  const a=g.accessors[index],v=g.bufferViews[a.bufferView],dv=new DataView(buf),size={5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType],width=a.type==='VEC3'?3:1;
  const get={5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType],start=bin+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*width;
  return {count:a.count,type:a.componentType,at:(i,k=0)=>dv[get](start+i*stride+k*size,true),normalized:!!a.normalized};
 }
 // Sunstone keeps its approved classification. Other arenas use their measured
 // floor radius and the maximum reachable fixed-lens camera distance.
 const profiles=Object.freeze({future:10.1,coliseum:10,jade:12.2,paradise:12});
 function enabled(id,node){return id==='sunstone'?node.name==='props'||node.name==='exterior_ruins':Object.hasOwn(profiles,id)&&(['props','PropsFine','back','BackFine'].includes(node.name)||(id==='future'&&node.name==='FutureCityExterior')||(id==='coliseum'&&['ColiseumPremiumExterior','ColiseumPremiumLandscape','ColiseumPremiumSkyline'].includes(node.name))||(id==='jade'&&['JadePremiumExterior','JadePremiumLandscape','JadePremiumSkyline'].includes(node.name))||(id==='paradise'&&['ParadisePremiumExterior','ParadisePremiumLandscape','ParadisePremiumSkyline'].includes(node.name)));}
 function partition(node,g,buf,bin,id='sunstone',sectors=8){
  if(sectors!==8&&sectors!==16)throw Error("Unsupported arena cutaway sector count");
  const ps=g.meshes[node.mesh].primitives,accessor=ps[0].attributes.POSITION;
  if(ps.some(p=>p.attributes.POSITION!==accessor))throw Error('Arena architecture position layout changed');
  const pos=reader(g,buf,bin,accessor),n=pos.count,parent=Int32Array.from({length:n},(_,i)=>i),seen=new Map(),scale=node.scale?.[0]??1;
  const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
  const union=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[b]=a;};
  for(let i=0;i<n;i++){const key=pos.at(i,0)+','+pos.at(i,1)+','+pos.at(i,2);if(seen.has(key))union(seen.get(key),i);else seen.set(key,i);}
  for(const p of ps){const ix=reader(g,buf,bin,p.indices);for(let i=0;i<ix.count;i+=3){const a=ix.at(i);union(a,ix.at(i+1));union(a,ix.at(i+2));}}
  const components=new Map(),value=(i,k)=>scale*(pos.normalized&&pos.type===5122?Math.max(-1,pos.at(i,k)/32767):pos.at(i,k));
  for(let i=0;i<n;i++){const r=root(i);let b=components.get(r);if(!b)components.set(r,b={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],group:0});for(let k=0;k<3;k++){let v=value(i,k);b.min[k]=Math.min(b.min[k],v);b.max[k]=Math.max(b.max[k],v);}}
  // Jade's trees and ornamental structures contain intersecting but unwelded
  // lobes, poles and beams. Combine physically overlapping small components
  // before classification. The floor/large ground slabs remain independent.
  if((id==='jade'&&['PropsFine','JadePremiumExterior'].includes(node.name))||(id==='paradise'&&['PropsFine','ParadisePremiumExterior'].includes(node.name))){
   const pieces=[...components].filter(([,b])=>b.max[1]>-.95&&(b.max[0]-b.min[0])<9.8&&(b.max[2]-b.min[2])<9.8).sort((a,b)=>a[1].min[0]-b[1].min[0]);
   const merged=new Map(pieces.map(([i,b])=>[i,{min:[...b.min],max:[...b.max]}]));
   for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){
    const [ai,a]=pieces[i],[bi,b]=pieces[j];if(b.min[0]>a.max[0]+.14)break;
    if([0,1,2].some(k=>a.max[k]+.14<b.min[k]||b.max[k]+.14<a.min[k]))continue;
    const ra=root(ai),rb=root(bi);if(ra===rb)continue;
    const aa=merged.get(ra),bb=merged.get(rb);if(!aa||!bb)continue;
    const mn=aa.min.map((v,k)=>Math.min(v,bb.min[k])),mx=aa.max.map((v,k)=>Math.max(v,bb.max[k]));
    if(mx[0]-mn[0]>10.4||mx[2]-mn[2]>10.4||mx[1]-mn[1]>15.2)continue;
    union(ra,rb);merged.set(root(ra),{min:mn,max:mx});
   }
   const grouped=new Map();
   for(const [i,b] of components){const r=root(i);let v=grouped.get(r);if(!v)grouped.set(r,v={min:[...b.min],max:[...b.max],group:0});else for(let k=0;k<3;k++){v.min[k]=Math.min(v.min[k],b.min[k]);v.max[k]=Math.max(v.max[k],b.max[k]);}}
   components.clear();for(const [i,b] of grouped)components.set(i,b);
  }
  const bounds=[];
  for(const b of components.values()){const [x,y,z]=b.min.map((v,i)=>(v+b.max[i])/2),sx=b.max[0]-b.min[0],sz=b.max[2]-b.min[2];
   if(id==='sunstone'){
    if(Math.hypot(x,z)<8.5||b.max[1]<.3||(sx>17&&sz>17))continue;
   }else{
    const radius=profiles[id];if(!radius)continue;
    // Camera never leaves this envelope. Keep far skyline, mountain and island scenery.
    const nearest=Math.hypot(Math.max(0,b.min[0],-b.max[0]),Math.max(0,b.min[2],-b.max[2]));
    const reach=(radius-.45)*20.4/8.2+3;
    // Central foundations, low ground/cloud platforms and the broad ring deck stay.
    if(b.max[1]<(((id==="jade"&&node.name==="JadePremiumExterior")||(id==="paradise"&&node.name==="ParadisePremiumExterior"))?-.95:.35)||Math.hypot(x,z)<radius*.72||nearest>reach||
       (sx>radius*1.45&&sz>radius*1.45&&nearest<radius*.5))continue;
   }
   b.group=1<<((Math.round(Math.atan2(z,x)/(2*Math.PI/sectors))+sectors)%sectors);bounds.push(b);
  }
  const groups=(sectors===16?Uint16Array:Uint8Array).from({length:n},(_,i)=>components.get(root(i)).group);
  return {groups,bounds};
 }
 function split(g,buf,bin,primitive,groups,skip=null){
  const ix=reader(g,buf,bin,primitive.indices),codes=[0,...Array.from({length:groups.BYTES_PER_ELEMENT===2?16:8},(_,i)=>1<<i)],buckets=codes.map(()=>[]);
  for(let i=0;i<ix.count;i+=3){if(skip&&skip(i/3))continue;const a=ix.at(i),b=ix.at(i+1),c=ix.at(i+2),group=groups[a];if(groups[b]!==group||groups[c]!==group)throw Error('Architecture triangle split');buckets[codes.indexOf(group)].push(a,b,c);}
  const Type=ix.type===5125?Uint32Array:ix.type===5121?Uint8Array:Uint16Array,indices=new Type(ix.count),sections=[];let at=0;
  buckets.forEach((b,i)=>{if(!b.length)return;indices.set(b,at);sections.push({count:b.length,offset:at*Type.BYTES_PER_ELEMENT,cutGroup:codes[i]});at+=b.length;});
  return {indices,sections};
 }
 // Segment-AABB intersection, including when the eye starts inside a structure.
 // Use a small buffer so walls disappear just before touching the view.
 function intersects(eye,target,b,pad=.35){
  let lo=0,hi=1;
  for(let k=0;k<3;k++){const d=target[k]-eye[k],a=b.min[k]-pad,c=b.max[k]+pad;
   if(Math.abs(d)<1e-8){if(eye[k]<a||eye[k]>c)return false;continue;}
   const t=(a-eye[k])/d,u=(c-eye[k])/d;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(lo>hi)return false;
  }return true;
 }
 // Conservative intersection of a building's rotated bounds with the entire
 // foreground viewing frustum. This catches walls entering from either edge
 // even if they miss the central fighter sightlines.
 function foreground(frame,yaw,b,pad=.50){
  if(!frame.width||!frame.height)return false;
  const {A,shift,left,top,width,height}=frame,c=Math.cos(yaw),s=Math.sin(yaw);
  // Each plane needs just its maximum over the AABB, not eight corner loops.
  // This is algebraically equivalent to testing every expanded corner.
  const mx=(b.min[0]+b.max[0])/2,my=(b.min[1]+b.max[1])/2,mz=(b.min[2]+b.max[2])/2,
   hx=(b.max[0]-b.min[0])/2+pad,hy=(b.max[1]-b.min[1])/2+pad,hz=(b.max[2]-b.min[2])/2+pad;
  const u=c*mx+s*mz+shift.x,d=A.d+s*mx-c*mz-shift.z,h=A.h-my,
   de=Math.abs(s)*hx+Math.abs(c)*hz,X=width*.035,Y=height*.035,F=A.f;
  if(d+de<.08||d-de>A.d+.30)return false;
  const side=(a,k)=>a*u+k*d+Math.abs(a*c+k*s)*hx+Math.abs(a*s-k*c)*hz;
  return side(F,left+X)>=0&&side(-F,width+X-left)>=0&&
   F*h+(top+Y)*d+F*hy+Math.abs(top+Y)*de>=0&&
   -F*h+(height+Y-top)*d+F*hy+Math.abs(height+Y-top)*de>=0;
 }
 function mask(frame,yaw,fighters,bounds,scenerySectors=0){
  if(!frame||!fighters||!bounds?.length)return 0;
  const {A,shift,unit}=frame,c=Math.cos(yaw),s=Math.sin(yaw),x=-shift.x,z=A.d-shift.z,eye=[c*x-s*z,A.h,s*x+c*z];
  const p=fighters.p,e=fighters.e,targets=[];
  // Cover both silhouettes and the play space between them, not buildings behind them.
  for(const q of [p,e,{x:(p.x+e.x)/2,z:(p.z+e.z)/2}]){
   for(const h of [.15,1.6,3.6])targets.push([q.x*unit,h*unit,q.z*unit]);
   for(const dx of [-1.1,1.1])targets.push([q.x*unit+c*dx,1.7*unit,q.z*unit+s*dx]);
  }
  // Large arena structures can span several angles. Their broad
  // AABBs intersect the frustum even when the actual sector is behind fighters.
  // Only use the aggressive screen-frustum rule on the near-side ring sectors.
  // Finite fighter sightlines still take precedence at ANY angle, including rim play.
  const sectors=scenerySectors===true?16:scenerySectors;
  let nearSide=0xffff;
  if(sectors){
   nearSide=0;const eyeAngle=Math.atan2(eye[2],eye[0]);
   for(let i=0;i<sectors;i++)if(Math.cos(i*2*Math.PI/sectors-eyeAngle)>.22)nearSide|=1<<i;
  }
  const lo=eye.slice(),hi=eye.slice();
  if(sectors){for(const t of targets)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],t[k]);hi[k]=Math.max(hi[k],t[k]);}}
  let result=0;
  for(const b of bounds){
   if(result&b.group)continue;
   if((nearSide&b.group)&&foreground(frame,yaw,b)){result|=b.group;continue;}
   // Conservative broad phase: no finite ray can intersect outside this envelope.
   if(sectors&&(b.max[0]+.35<lo[0]||b.min[0]-.35>hi[0]||b.max[1]+.35<lo[1]||b.min[1]-.35>hi[1]||b.max[2]+.35<lo[2]||b.min[2]-.35>hi[2]))continue;
   for(const t of targets)if(intersects(eye,t,b)){result|=b.group;break;}
  }
  return result;
 }
 // Future City flagship: the original aggregate bounds include its giant
 // under-deck cantilever, which falsely covers the middle of the arena.
 // Measure only the visible tower above the deck, then use finite sightlines.
 function aboveFloorBounds(node,g,buf,bin){
  const scale=node.scale?.[0]??1,min=[Infinity,0,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const prim of g.meshes[node.mesh].primitives){
   const p=reader(g,buf,bin,prim.attributes.POSITION),factor=scale*(p.normalized&&p.type===5122?1/32767:1);
   for(let i=0;i<p.count;i++){
    const y=p.at(i,1)*factor;if(y<-.075)continue; // include footing tolerance, never the buried bridge
    const x=p.at(i,0)*factor,z=p.at(i,2)*factor;
    min[0]=Math.min(min[0],x);min[2]=Math.min(min[2],z);max[0]=Math.max(max[0],x);max[1]=Math.max(max[1],y);max[2]=Math.max(max[2],z);
   }
  }
  if(!min.every(Number.isFinite)||!max.every(Number.isFinite))throw Error('Missing flagship tower envelope');
  return {min,max,group:1};
 }
 function flagshipOccludes(frame,yaw,fighters,b){
  if(!frame||!fighters||!b)return false;
  const {A,shift,unit}=frame,c=Math.cos(yaw),s=Math.sin(yaw),x=-shift.x,z=A.d-shift.z,eye=[c*x-s*z,A.h,s*x+c*z];
  const {p,e}=fighters;
  // Test finite rays to the actual fighter silhouettes and center play area.
  // A building behind those targets cannot intersect these rays.
  for(const q of [p,e,{x:(p.x+e.x)/2,z:(p.z+e.z)/2}]){
   for(const height of [.12,1.15,2.35,3.65,4.0]){
    for(const dx of [-.86,0,.86]){
     if(intersects(eye,[q.x*unit+c*dx*unit,height*unit,q.z*unit+s*dx*unit],b,.20))return true;
    }
   }
  }
  return false;
 }
 // Skip hidden index ranges, merging adjacent visible ranges on the same VAO.
 // Rendering an uncut mesh uses its original single draw call.
 function visibleRuns(draws,hidden,draw){
  for(let i=0;i<draws.length;i++){
   const d=draws[i];if(d.cutGroup&hidden)continue;
   const size=d.type===5125?4:d.type===5121?1:2;let count=d.count;
   while(i+1<draws.length){
    const n=draws[i+1];
    if(n.vao!==d.vao||(n.cutGroup&hidden)||n.offset!==d.offset+count*size)break;
    count+=n.count;i++;
   }
   draw(d,count);
  }
 }
 return {enabled,partition,split,intersects,foreground,mask,aboveFloorBounds,flagshipOccludes,visibleRuns};
})();
if(typeof module==='object'&&module.exports)module.exports=JAYOCutaway;

