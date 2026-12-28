'use strict';
// The baked Sunstone props mesh joins many architectural pieces. Weld identical
// positions across materials, partition whole connected pieces into eight sectors,
// and never cut the arena floor, sky or distant terrain.
const JAYOCutaway=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function reader(g,buf,bin,index){
  const a=g.accessors[index],v=g.bufferViews[a.bufferView],dv=new DataView(buf),size={5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType],width=a.type==='VEC3'?3:1;
  const get={5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType],start=bin+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*width;
  return {count:a.count,type:a.componentType,at:(i,k=0)=>dv[get](start+i*stride+k*size,true),normalized:!!a.normalized};
 }
 function partition(node,g,buf,bin){
  const ps=g.meshes[node.mesh].primitives,accessor=ps[0].attributes.POSITION;
  if(ps.some(p=>p.attributes.POSITION!==accessor))throw Error('Sunstone architecture position layout changed');
  const pos=reader(g,buf,bin,accessor),n=pos.count,parent=Int32Array.from({length:n},(_,i)=>i),seen=new Map(),scale=node.scale?.[0]??1;
  const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
  const union=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[b]=a;};
  for(let i=0;i<n;i++){const key=pos.at(i,0)+','+pos.at(i,1)+','+pos.at(i,2);if(seen.has(key))union(seen.get(key),i);else seen.set(key,i);}
  for(const p of ps){const ix=reader(g,buf,bin,p.indices);for(let i=0;i<ix.count;i+=3){const a=ix.at(i);union(a,ix.at(i+1));union(a,ix.at(i+2));}}
  const components=new Map(),value=(i,k)=>scale*(pos.normalized&&pos.type===5122?Math.max(-1,pos.at(i,k)/32767):pos.at(i,k));
  for(let i=0;i<n;i++){const r=root(i);let b=components.get(r);if(!b)components.set(r,b={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],group:0});for(let k=0;k<3;k++){let v=value(i,k);b.min[k]=Math.min(b.min[k],v);b.max[k]=Math.max(b.max[k],v);}}
  const bounds=[];
  for(const b of components.values()){const [x,y,z]=b.min.map((v,i)=>(v+b.max[i])/2),sx=b.max[0]-b.min[0],sz=b.max[2]-b.min[2];
   if(Math.hypot(x,z)<8.5||b.max[1]<.3||(sx>17&&sz>17))continue;
   b.group=1<<((Math.round(Math.atan2(z,x)/(Math.PI/4))+8)%8);bounds.push(b);
  }
  const groups=Uint8Array.from({length:n},(_,i)=>components.get(root(i)).group);
  return {groups,bounds};
 }
 function split(g,buf,bin,primitive,groups){
  const ix=reader(g,buf,bin,primitive.indices),codes=[0,...Array.from({length:8},(_,i)=>1<<i)],buckets=codes.map(()=>[]);
  for(let i=0;i<ix.count;i+=3){const a=ix.at(i),b=ix.at(i+1),c=ix.at(i+2),group=groups[a];if(groups[b]!==group||groups[c]!==group)throw Error('Architecture triangle split');buckets[codes.indexOf(group)].push(a,b,c);}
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
  const planes=[false,false,false,false,false,false],marginX=width*.035,marginY=height*.035;
  // Test each plane against all corners; unlike a projected AABB this
  // does not falsely fill the entire screen when one corner nears the lens.
  for(const x of [b.min[0]-pad,b.max[0]+pad])for(const y of [b.min[1]-pad,b.max[1]+pad])for(const z of [b.min[2]-pad,b.max[2]+pad]){
   const u=c*x+s*z+shift.x,d=A.d-(-s*x+c*z+shift.z),h=A.h-y;
   planes[0]||=d>=.08;planes[1]||=d<=A.d+.30;
   planes[2]||=A.f*u+(left+marginX)*d>=0;
   planes[3]||=(width+marginX-left)*d-A.f*u>=0;
   planes[4]||=A.f*h+(top+marginY)*d>=0;
   planes[5]||=(height+marginY-top)*d-A.f*h>=0;
  }
  return planes.every(Boolean);
 }
 function mask(frame,yaw,fighters,bounds){
  if(!frame||!fighters||!bounds?.length)return 0;
  const {A,shift,unit}=frame,c=Math.cos(yaw),s=Math.sin(yaw),x=-shift.x,z=A.d-shift.z,eye=[c*x-s*z,A.h,s*x+c*z];
  const p=fighters.p,e=fighters.e,targets=[];
  // Cover both silhouettes and the play space between them, not buildings behind them.
  for(const q of [p,e,{x:(p.x+e.x)/2,z:(p.z+e.z)/2}]){
   for(const h of [.15,1.6,3.6])targets.push([q.x*unit,h*unit,q.z*unit]);
   for(const dx of [-1.1,1.1])targets.push([q.x*unit+c*dx,1.7*unit,q.z*unit+s*dx]);
  }
  let result=0;for(const b of bounds){if(result&b.group)continue;if(foreground(frame,yaw,b)){result|=b.group;continue;}for(const t of targets)if(intersects(eye,t,b)){result|=b.group;break;}}
  return result;
 }
 return {partition,split,intersects,foreground,mask};
})();
if(typeof module==='object'&&module.exports)module.exports=JAYOCutaway;
