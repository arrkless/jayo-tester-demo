'use strict';
/* JAYO 3D arenas. Draws a baked, unlit GLB behind the fighters, lined up with the 2D arena art.
   If WebGL or the download fails, a still of the same 3D arena is shown instead. */
window.JAYOArena3D=(()=>{
// Each arena keeps the camera its Blender scene was built for, measured on a 900-wide picture:
// f focal length, h height, d distance, y horizon line. pivot is the turning point between the fighters.
const VERSION='7',WIDTH=900,CX=450;
// Only Future City changes; keep the other arena caches intact.
const assetVersion=id=>id==='future'?'9':id==='coliseum'?'10':id==='jade'?'8':id==='paradise'?'9':VERSION;
const ARENA={
 sunstone:{f:640,h:3.9,d:17.5,y:120,pivot:5.2},
 future:{f:712,h:4.6,d:20.4,y:90,pivot:4.6},
 coliseum:{f:852,h:3.9,d:22.7,y:150,pivot:3.4},
 jade:{f:625,h:5.7,d:21.6,y:90,pivot:4.9},
 paradise:{f:583,h:5.57,d:22.5,y:70,pivot:4.9}
};
// Material names in the GLB that get a live shine on top of the baked light.
const KIND={gold:1,glass:2,water:3};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let canvas,gl,prog,u={},current=null,box=null,yaw=0,up=0,raf=0,lastDraw=0,failed=false;
const status={ready:false,id:null,frames:0,error:null,triangles:0,previewId:null};
 // Opt-in benchmark data on the actual browser canvas. Keep normal rendering
 // free of diagnostic queries, sample buffers and additional RAF callbacks.
 const qaEnabled=typeof location!=='undefined'&&new URLSearchParams(location.search).get('arenaQA')==='1';
 let qa=null,qaLastRAF=0;
 const qaPush=(list,n)=>{if(Number.isFinite(n)&&n>=0){list.push(n);if(list.length>180)list.shift();}};
 const qaSummary=list=>{const a=[...list].sort((x,y)=>x-y),n=a.length;return {n,mean:n?+(a.reduce((x,y)=>x+y,0)/n).toFixed(2):null,p95:n?+a[Math.ceil(n*.95)-1].toFixed(2):null,max:n?+a[n-1].toFixed(2):null};};
 if(qaEnabled){const tick=now=>{if(qa&&qaLastRAF&&now-qaLastRAF<1500)qaPush(qa.raf,now-qaLastRAF);qaLastRAF=now;requestAnimationFrame(tick);};requestAnimationFrame(tick);}
 function qaPaint(start,w,h,dpr,draws,triangles){
  const mode=preview?'preview':'battle',key=[current.id,mode,w,h,dpr].join('|');
  if(qa?.key!==key){qa={key,mode,id:current.id,w,h,dpr,draws,triangles,interval:[],cpu:[],raf:[],last:0,updated:0,frames:0};qaLastRAF=0;}
  if(qa.last&&start-qa.last<1500)qaPush(qa.interval,start-qa.last);
  qa.last=start;qaPush(qa.cpu,performance.now()-start);qa.frames++;qa.draws=Math.max(qa.draws,draws);qa.triangles=Math.max(qa.triangles,triangles);
  if(start-qa.updated>=400||qa.frames===1){qa.updated=start;
   canvas.dataset.qa=JSON.stringify({id:qa.id,mode:qa.mode,w:qa.w,h:qa.h,dpr:qa.dpr,frames:qa.frames,draws:qa.draws,triangles:qa.triangles,intervalMs:qaSummary(qa.interval),cpuSubmitMs:qaSummary(qa.cpu),browserRafMs:qaSummary(qa.raf),glError:gl.getError(),contextLost:gl.isContextLost(),loadMs:status.loadMs??null,cutawayMask:status.cutawayMask});
  }
 }
const VS=`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in vec2 uv;layout(location=3) in vec3 light;
uniform float scale;uniform vec4 cam;uniform vec4 proj;uniform vec2 rot;uniform vec2 orbitCenter;uniform vec2 viewShift;uniform vec2 tip;uniform vec4 pull;out vec2 t;out vec3 n;out vec3 v;out vec3 w;out vec3 col;
void main(){col=mix(light*12.92,1.055*pow(max(light,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,light));vec3 p=pos*scale;t=uv;w=p;
 // turn the world about the point between the fighters, then view straight along -z
 vec3 q=vec3(p.x-orbitCenter.x,p.y,p.z-orbitCenter.y);q=vec3(rot.x*q.x+rot.y*q.z,q.y,-rot.y*q.x+rot.x*q.z);q.xz+=orbitCenter+viewShift;
 n=vec3(rot.x*nor.x+rot.y*nor.z,nor.y,-rot.y*nor.x+rot.x*nor.z);
 // raise the camera around the same point
 q=vec3(q.x,q.y*tip.x-(q.z-cam.z)*tip.y,cam.z+q.y*tip.y+(q.z-cam.z)*tip.x);
 float z=cam.y-q.z;v=vec3(q.x,q.y-cam.x,q.z-cam.y);
 gl_Position=vec4(proj.x*q.x+proj.y*z,proj.z*(q.y-cam.x)+proj.w*z,z-.6,z);
 gl_Position.xy=gl_Position.xy*pull.x+pull.yz*z;}`;
const FS=`#version 300 es
precision mediump float;in vec2 t;in vec3 n;in highp vec3 v;in highp vec3 w;in vec3 col;uniform int points;uniform sampler2D map;uniform int kind;uniform highp float time;out vec4 o;
void main(){vec3 c=points==1?col:texture(map,points==2?t*32.:t).rgb;if(points==2)c*=col;
 if(kind==1){vec3 r=reflect(normalize(v),normalize(n));
  float s=pow(max(dot(r,normalize(vec3(.62,.72,.35))),0.),14.);float band=smoothstep(.05,.45,r.y)*.16;c+=c*band+vec3(1.,.86,.55)*s*.5;}
 else if(kind==2){vec3 r=reflect(normalize(v),normalize(n));
  float s=pow(max(dot(r,normalize(vec3(.5,.6,.62))),0.),20.);c+=vec3(.55,.75,.9)*smoothstep(-.1,.9,r.y)*.22+vec3(1.)*s*.35;}
 else if(kind==3){
  highp float far=length(v);float fade=1./(1.+far*.012);
  if(abs(normalize(n).y)<.8){ // falling water: streaks running down
   highp float x=w.x*5.+w.z*3.;float s=sin(x*2.3+sin(w.y*1.3+time*5.))*.5+sin(x*5.1+w.y*.7+time*7.)*.3+sin(w.y*3.+time*9.+x)*.2;c+=vec3(.9,1.,1.)*s*.16;}
  else{ // flat water: drifting light net
   highp vec2 q=w.xz*.62;q+=vec2(sin(q.y*1.7+time*.7),sin(q.x*1.5-time*.6))*.45;
   float a=1.-abs(sin(q.x*1.9+sin(q.y*1.3+time*.4)));float b=1.-abs(sin(q.y*2.1+sin(q.x*1.6-time*.5)));
   c+=vec3(.55,.95,1.)*(pow(a,5.)+pow(b,5.))*.2*fade;c*=1.+.07*sin(w.x*.35+w.z*.21+time*.3)*fade;}
 }
 else if(kind==4){
  highp float dist=length(v);
  float fade=1./(1.+dist*.018);
  vec3 nn=normalize(n);
  float shimmer=pow(max(dot(reflect(normalize(v),nn),normalize(vec3(.45,.85,.24))),0.),24.);
  highp float glint=sin(w.x*1.45+w.z*.84+time*.85+sin(w.z*.37+time*.28))*.5+.5;
  c+=vec3(.40,.74,.88)*shimmer*.22*fade;
  c+=vec3(.12,.24,.28)*pow(glint,9.)*.20*fade;
 }
 o=vec4(clamp(c,0.,1.),1.);}`;
function init(){
 canvas=document.createElement('canvas');canvas.className='arena-3d';canvas.setAttribute('aria-hidden','true');
 gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL2 unavailable');
 const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 for(const k of ['scale','cam','proj','rot','orbitCenter','viewShift','kind','points','map','time','tip','pull'])u[k]=gl.getUniformLocation(prog,k);
 canvas.addEventListener('webglcontextlost',()=>{failed=true;if(wanted)failStill(wanted);status.ready=false;canvas.remove();cancelAnimationFrame(raf);raf=0;});
 document.querySelector('.arena-bg').append(canvas);
}
// Downloads are kept, so changing arena only has to decode. A dropped connection is tried again.
const files=new Map();
function download(id){
 if(!files.has(id))files.set(id,(async()=>{
  for(let n=0;;n++)try{const r=await fetch('assets/arenas/'+id+'.glb?v='+assetVersion(id));if(!r.ok)throw Error('Arena '+r.status);return await r.arrayBuffer();}
  catch(e){if(n===3)throw e;await new Promise(r=>setTimeout(r,500*2**n));}
 })().catch(e=>{files.delete(id);throw e;}));
 return files.get(id);
}
// Get ready before the arena screen: this one into graphics memory, the others onto the device.
function warm(id='sunstone'){return download(id).catch(()=>null);}
function prepare(id){warm(id);if(!wanted||wanted!==id)show(id);}
 // Selection remains visible until the exact chosen arena has finished its
 // GPU upload. A download alone is not enough to enter the battlefield.
 async function prepareBattle(id,timeout=30000){
  if(!ARENA[id])throw Error('Unknown arena '+id);
  if(failed)throw Error('3D arena renderer unavailable');
  prepare(id);
  const until=performance.now()+timeout;
  while(true){
   if(failed||status.error)throw Error(status.error||'3D arena renderer unavailable');
   if(status.ready&&status.id===id&&current?.id===id)return;
   if(wanted!==id)throw Error('Arena selection changed');
   if(performance.now()>=until)throw Error('Arena loading timed out');
   await new Promise(resolve=>setTimeout(resolve,60));
  }
 }
async function load(id){
 const buf=await download(id),dv=new DataView(buf);
 if(dv.getUint32(0,true)!==0x46546C67)throw Error('Not a GLB');
 const jl=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bin=28+jl;
 const bytes=i=>{const b=g.bufferViews[i];return new Uint8Array(buf,bin+(b.byteOffset||0),b.byteLength);};
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const tex=await Promise.all(g.textures.map(async t=>{
  const im=g.images[t.extensions?.EXT_texture_webp?.source??t.source],bmp=await createImageBitmap(new Blob([bytes(im.bufferView)],{type:im.mimeType}));
  const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bmp);bmp.close?.();gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,g.samplers?.[t.sampler]?.wrapS??gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,g.samplers?.[t.sampler]?.wrapT??gl.CLAMP_TO_EDGE);
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return x;}));
 const draws=[],vbo={},buffers=[];let tris=0,cutBounds=[];
 for(const node of g.nodes){
  const cut=JAYOCutaway.enabled(id,node)?JAYOCutaway.partition(node,g,buf,bin,id,id==='sunstone'||id==='paradise'?16:8):null;
  if(cut)cutBounds.push(...cut.bounds);
  for(const p of g.meshes[node.mesh].primitives){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  [['POSITION',3],['NORMAL',3],['TEXCOORD_0',2],['COLOR_0',3]].forEach(([k,n],loc)=>{if(p.attributes[k]===undefined)return;const a=g.accessors[p.attributes[k]],bv=g.bufferViews[a.bufferView];
   if(!vbo[a.bufferView]){buffers.push(vbo[a.bufferView]=gl.createBuffer());gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.bufferData(gl.ARRAY_BUFFER,bytes(a.bufferView),gl.STATIC_DRAW);}
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,a.componentType,!!a.normalized,bv.byteStride||0,a.byteOffset||0);});
  const ia=g.accessors[p.indices];const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const split=cut?JAYOCutaway.split(g,buf,bin,p,cut.groups):null;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,split?split.indices:bytes(ia.bufferView),gl.STATIC_DRAW);
  const m=g.materials[p.material];tris+=ia.count/3;
  for(const section of split?.sections||[{count:ia.count,offset:ia.byteOffset||0,cutGroup:0}])draws.push({vao,...section,type:ia.componentType,scale:node.scale?.[0]??1,tex:tex[m.pbrMetallicRoughness.baseColorTexture?.index]||null,kind:m.name==='ParadisePremiumWater'?4:KIND[m.name]||0,vertexTexture:m.name==='ColiseumPremiumSurfaceV2'||m.name==='ParadisePremiumWater'});
 }}
 gl.bindVertexArray(null);return {id,draws,tris,tex,buffers,cutBounds};
}
// Only the arena on screen stays in graphics memory, so phones never hold all five.
function free(s){if(!s||!gl)return;new Set(s.draws.map(d=>d.vao)).forEach(vao=>gl.deleteVertexArray(vao));s.buffers.forEach(b=>gl.deleteBuffer(b));s.tex.forEach(x=>gl.deleteTexture(x));}
// Overhead camera (Meteor Punt). It backs off a little and slides the picture so both fighters fit: far and near are where they stand on the floor.
let frameOffset={zoom:1,x:0,y:0,yaw:0,center:null},defensePan=0;
const TILT=1.10;let fit={s:.6,y:.56};
function frameFor(far,near){
 const {A,k,top}=view(),cy=top+k*(A.y+A.f*A.h/(A.d-A.pivot)),c=Math.cos(TILT),s=Math.sin(TILT),at=z=>top+k*(A.y+A.f*(A.h+(z-A.pivot)*s)/(A.d-A.pivot-(z-A.pivot)*c))-cy,a=at(far),b=at(near);
 const size=Math.min(.64,.50*box.h/Math.max(1,b-a));fit={s:size,y:(.30*box.h-size*a+.80*box.h-size*b)/2/box.h};
}
function pull(l){const {A,k,left,top,CX:principal=CX}=preview?{A:ARENA[current.id],k:box.iw/WIDTH,left:(box.w-box.iw)/2,top:box.top,CX}:view(),cx=left+k*principal,cy=top+k*(A.y+A.f*A.h/(A.d-A.pivot)),s=1-(1-fit.s)*l;return {s,cx,cy,x:cx,y:cy+(box.h*fit.y-cy)*l};}
const view=(raw=false)=>box&&!preview&&ARENA[box.id]?(!raw&&ranged()&&frameOffset.follow?frameOffset.follow:{A:ARENA[box.id],k:box.iw/WIDTH*(raw?1:frameOffset.zoom),left:(box.w-box.iw)/2*(raw?1:frameOffset.zoom)+(raw?0:frameOffset.x),top:box.top*(raw?1:frameOffset.zoom)+(raw?0:frameOffset.y),CX}):null;
function ranged(){return !!document.querySelector('#stage')?.classList.contains('ranged');}
function framing(next){frameOffset=next;if(current&&box&&!preview&&!failed){if(ranged())yaw=next.yaw||0;lastDraw=performance.now();if(paint(lastDraw))canvas.classList.add('on');}}
// Render-only optical shift: view() remains the unpanned combat projection.
function panHorizontal(x){defensePan=Number.isFinite(x)?x:0;if(current&&box&&!preview&&!failed&&!up){lastDraw=performance.now();paint(lastDraw);}}
function lift(l){if(l===up)return;up=l;if(current&&box&&!preview&&!failed){lastDraw=performance.now();if(!ranged())yaw*=1-l;paint(lastDraw);}}
function paint(now=0){
 // Don't paint mismatched assets even if a camera/framing callback runs while
 // another arena is downloading or the preview canvas is being reparented.
 if(!current||!box||!box.w||!box.h||failed||(!preview&&document.documentElement?.classList?.contains('sel-open'))||(preview?current.id!==preview.id:current.id!==box.id))return false;
 const qaStart=qaEnabled?performance.now():0;let drawCount=0,triCount=0;
 const w=box.w,h=box.h,phone=matchMedia('(max-width:760px)').matches,dpr=Math.min(devicePixelRatio||1,phone?1.5:2,1920/Math.max(w,h)),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
 const projected=preview?{A:ARENA[current.id],k:box.iw/WIDTH,left:(w-box.iw)/2,top:box.top,CX}:view();if(!projected)return;const {A,k,left,top}=projected,cx=projected.CX??CX;
 gl.viewport(0,0,cw,ch);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.55,.73,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);
 gl.uniform1f(u.time,(now/1000)%3600);gl.uniform4f(u.cam,A.h,A.d,A.pivot,0);gl.uniform2f(u.rot,Math.cos(yaw),Math.sin(yaw));const pivot=!preview&&ranged()?frameOffset.center:null;gl.uniform2f(u.orbitCenter,pivot?.x??0,pivot?.z??A.pivot);const shift=!preview&&ranged()?frameOffset.follow?.shift:null;gl.uniform2f(u.viewShift,shift?.x??0,shift?.z??0);
 gl.uniform4f(u.proj,2*k*A.f/w,2*(left+k*cx+(!preview&&ranged()&&!up?defensePan:0))/w-1,2*k*A.f/h,1-2*(top+k*A.y)/h);gl.uniform1i(u.map,0);gl.activeTexture(gl.TEXTURE0);
 {const m=pull(up),x=2*m.cx/w-1,y=1-2*m.cy/h;gl.uniform2f(u.tip,Math.cos(TILT*up),Math.sin(TILT*up));gl.uniform4f(u.pull,m.s,2*m.x/w-1-m.s*x,1-2*m.y/h-m.s*y,0);}
 const follow=frameOffset.follow;
 const cutFrame=follow&&defensePan&&!up?{...follow,left:follow.left+defensePan}:follow;
 const hidden=!preview&&frameOffset.cutaway?JAYOCutaway.mask(cutFrame,yaw,frameOffset.fighters,current.cutBounds):0;
 status.cutawayMask=hidden;
 JAYOCutaway.visibleRuns(current.draws,hidden,(d,count)=>{gl.bindVertexArray(d.vao);if(d.tex)gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.uniform1i(u.points,d.vertexTexture?2:d.tex?0:1);gl.uniform1f(u.scale,d.scale);gl.uniform1i(u.kind,d.kind);gl.drawElements(gl.TRIANGLES,count,d.type,d.offset);if(qaEnabled){drawCount++;triCount+=count/3;}});
 gl.bindVertexArray(null);status.frames++;
 if(canvas.dataset.arenaFrame!==current.id)canvas.dataset.arenaFrame=current.id;
 if(qaEnabled)qaPaint(qaStart,w,h,dpr,drawCount,triCount);return true;
}
// Slow drift at rest; swings a few degrees with each attack so the depth is visible. 30 frames a second is enough at rest; laptops get 60 during the swing.
function aim(now){if(ranged())return frameOffset.yaw||0;const cine=document.querySelector('#stage')?.dataset.cine;const drift=Math.sin(now/5200)*.03;return cine==='windup'?-.085:cine==='release'?-.03:cine==='impact'?.075:drift;}
// Arena screen: the same canvas moves into the big preview and the camera pans slowly across the arena.
// It starts at one side each time an arena is picked, crosses over about 11 seconds, then drifts back.
const PAN=.085,PAN_MS=11000;let preview=null,stash=null;
function previewFrame(now){
 const w=preview.host.clientWidth,h=preview.host.clientHeight;if(!w||!h||current?.id!==preview.id)return;
 preview.began??=now;const k=reduced.matches?.5:(1-Math.cos((now-preview.began)/PAN_MS*Math.PI))/2;
 yaw=reduced.matches?0:PAN*(2*k-1);
 const iw=Math.max(w,h/preview.shape)*(1.10-.05*k),top=(h-iw*preview.shape)*preview.focus;box={id:preview.id,w,h,iw,top};if(paint(now)){canvas.classList.add('on');status.previewId=preview.id;if(preview.host.dataset.loading!=='false')preview.host.dataset.loading='false';}
}
function startPreview(host,id,{shape=9/16,focus=.5}={}){
 // Make the old frame invisible synchronously, even when the same map is
 // selected again or when the browser has not yet scheduled its next paint.
 host.dataset.loading='true';status.previewId=null;
 try{if(!gl&&!failed)init();}catch(e){failed=true;}
 if(failed){failStillIn(host,id);return;}
 if(!preview)stash=box;
 preview={host,id,shape,focus,began:null};canvas.classList.remove('on');
 if(canvas.parentElement!==host)host.prepend(canvas);
 show(id);run();
}
function stopPreview(){
 if(!preview)return;
 preview.host.dataset.loading='true';status.previewId=null;preview=null;box=stash;stash=null;
 canvas.classList.remove('on');yaw=ranged()?frameOffset.yaw||0:0;
 const host=document.querySelector('.arena-bg');host.prepend(canvas);
 if(box?.id){failStillIn(host,box.id);if(current?.id===box.id&&!failed&&paint(performance.now()))canvas.classList.add('on');}
}
function frame(now){raf=0;if(!current||!(box||preview)||failed)return;
 if(preview){if(!document.hidden&&now-lastDraw>=(window.JAYOKeys?.on?14:31)){lastDraw=now;previewFrame(now);}raf=requestAnimationFrame(frame);return;}
 const stage=document.querySelector('#stage');
 if(!up&&!document.hidden&&canvas.offsetParent!==null&&stage?.dataset.cine!=='portrait'&&now-lastDraw>=(window.JAYOKeys?.on&&stage?.dataset.cine?14:31)){const dt=Math.min(100,now-lastDraw);lastDraw=now;yaw=ranged()?aim(now):yaw+(aim(now)-yaw)*(1-Math.exp(-dt/220));paint(now);}
 raf=requestAnimationFrame(frame);}
function run(){if(!current||!(box||preview)||failed)return;if(preview){if(!raf)raf=requestAnimationFrame(frame);return;}if(reduced.matches){yaw=ranged()?frameOffset.yaw||0:0;paint();}else if(!raf)raf=requestAnimationFrame(frame);}
reduced.addEventListener?.('change',()=>{cancelAnimationFrame(raf);raf=0;run();});
let wanted=null,loading=false;
function show(id){
 if(!ARENA[id])return;
 wanted=id;status.error=null;
 if(failed){failStill(id);return;}
 if(current?.id===id){
  status.ready=true;status.id=id;
  if(!preview&&box?.id===id&&paint(performance.now()))canvas.classList.add('on');
  run();return;
 }
 // In both preview and battlefield never display a stale 3D arena. Keep the
 // selected still visible and permit only one GPU decode/upload at a time.
 status.ready=false;canvas?.classList.remove('on');
 if(!preview){const host=document.querySelector('.arena-bg');if(host)failStillIn(host,id);}
 if(!loading)loadWanted();
}
async function loadWanted(){
 loading=true;
 try{
  if(!gl)init();
  while(wanted&&!failed&&current?.id!==wanted){
   const id=wanted,start=performance.now();
   try{
    // Download first; discard obsolete requests without decoding or uploading.
    await download(id);if(wanted!==id||failed)continue;
    const s=await load(id);
    if(wanted!==id||failed){free(s);continue;}
    const old=current;current=s;free(old);
    status.ready=true;status.id=id;status.triangles=s.tris;status.loadMs=+(performance.now()-start).toFixed(1);status.error=null;
    if(preview?.id===id){preview.began=null;lastDraw=0;}
    if(!preview&&box?.id===id){window.JAYORanges?.layout();if(paint(performance.now()))canvas.classList.add('on');}
    run();
   }catch(e){if(wanted===id){wanted=null;failStill(id);status.error=String(e);console.warn('3D arena unavailable, using a still',e);}}
  }
 }catch(e){failed=true;if(wanted)failStill(wanted);status.error=String(e);}
 finally{loading=false;}
}
// Only when the 3D arena can't be shown at all.
const failStillIn=(host,id)=>{host.style.background='#101a24 url("assets/arenas/'+id+'.webp?v='+assetVersion(id)+'") center/cover';};
function failStill(id){status.ready=false;status.previewId=null;canvas?.classList.remove('on');if(preview?.id===id){preview.host.dataset.loading='true';failStillIn(preview.host,id);}const host=document.querySelector('.arena-bg');if(host&&(!preview||box?.id===id))failStillIn(host,id);}
function layout(b){if(preview){stash=b;return;}box=b;if(current?.id!==b.id){canvas?.classList.remove('on');const host=document.querySelector('.arena-bg');if(host)failStillIn(host,b.id);}if(b.id!==wanted)show(b.id);else if(current?.id===b.id&&!failed&&paint(performance.now())){canvas.classList.add('on');run();}}
return {framing,panHorizontal,layout,view,frameFor,pull,lift,warm,prepare,prepareBattle,preview:startPreview,stopPreview,status:()=>({...status}),test:a=>{cancelAnimationFrame(raf);raf=0;yaw=a;paint();}};
})();




