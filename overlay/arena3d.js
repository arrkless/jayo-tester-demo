'use strict';
/* JAYO 3D arenas. Draws a baked, unlit GLB behind the fighters, lined up with the 2D arena art.
   If WebGL or the download fails, the original picture stays in place. */
window.JAYOArena3D=(()=>{
const FILES={sunstone:'assets/arenas/sunstone.glb?v=v99-sunstone-3d'};
// Camera the arena was modelled for, in a 900-wide picture: focal length, height, distance, horizon line, turning point between the fighters.
const CAM={f:640,h:3.9,d:17.5,horizon:120,cx:450,pivot:5.2,width:900};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let canvas,gl,prog,u={},scenes={},current=null,box=null,yaw=0,raf=0,lastDraw=0,failed=false;
const status={ready:false,id:null,frames:0,error:null,triangles:0};
const VS=`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in vec2 uv;
uniform float scale;uniform vec4 cam;uniform vec4 proj;uniform vec2 rot;out vec2 t;out vec3 n;out vec3 v;
void main(){vec3 p=pos*scale;t=uv;
 // turn the world about the point between the fighters, then view straight along -z
 vec3 q=vec3(p.x,p.y,p.z-cam.z);q=vec3(rot.x*q.x+rot.y*q.z,q.y,-rot.y*q.x+rot.x*q.z);q.z+=cam.z;
 n=vec3(rot.x*nor.x+rot.y*nor.z,nor.y,-rot.y*nor.x+rot.x*nor.z);
 float z=cam.y-q.z;v=vec3(q.x,q.y-cam.x,q.z-cam.y);
 gl_Position=vec4(proj.x*q.x+proj.y*z,proj.z*(q.y-cam.x)+proj.w*z,1.001*z-.6,z);}`;
const FS=`#version 300 es
precision mediump float;in vec2 t;in vec3 n;in highp vec3 v;uniform sampler2D map;uniform bool gold;out vec4 o;
void main(){vec3 c=texture(map,t).rgb;if(gold){vec3 r=reflect(normalize(v),normalize(n));
 float s=pow(max(dot(r,normalize(vec3(.62,.72,.35))),0.),14.);float band=smoothstep(.05,.45,r.y)*.16;c+=c*band+vec3(1.,.86,.55)*s*.5;}
 o=vec4(c,1.);}`;
function init(){
 canvas=document.createElement('canvas');canvas.className='arena-3d';canvas.setAttribute('aria-hidden','true');
 gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL2 unavailable');
 const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 for(const k of ['scale','cam','proj','rot','gold','map'])u[k]=gl.getUniformLocation(prog,k);
 canvas.addEventListener('webglcontextlost',()=>{failed=true;status.ready=false;status.error='WebGL context lost';current=null;canvas.remove();cancelAnimationFrame(raf);raf=0;});
 document.querySelector('.arena-bg').append(canvas);
}
async function bitmap(bytes,mimeType){
 const blob=new Blob([bytes],{type:mimeType});
 if(typeof createImageBitmap==='function'){try{return await createImageBitmap(blob);}catch(e){/* decode via image below */}}
 const url=URL.createObjectURL(blob);
 try{return await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Arena texture decode failed'));image.src=url;});}
 finally{URL.revokeObjectURL(url);}
}
async function load(id){
 const r=await fetch(FILES[id]);if(!r.ok)throw Error('Arena '+r.status);const buf=await r.arrayBuffer(),dv=new DataView(buf);
 if(dv.getUint32(0,true)!==0x46546C67)throw Error('Not a GLB');
 const jl=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bin=28+jl;
 const bytes=i=>{const b=g.bufferViews[i];return new Uint8Array(buf,bin+(b.byteOffset||0),b.byteLength);};
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const tex=await Promise.all(g.textures.map(async t=>{
  const im=g.images[t.extensions?.EXT_texture_webp?.source??t.source],bmp=await bitmap(bytes(im.bufferView),im.mimeType);
  const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bmp);bmp.close?.();gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return x;}));
 const draws=[],vbo={};let tris=0;
 for(const node of g.nodes)for(const p of g.meshes[node.mesh].primitives){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  [['POSITION',3],['NORMAL',3],['TEXCOORD_0',2]].forEach(([k,n],loc)=>{const a=g.accessors[p.attributes[k]],bv=g.bufferViews[a.bufferView];
   if(!vbo[a.bufferView]){vbo[a.bufferView]=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.bufferData(gl.ARRAY_BUFFER,bytes(a.bufferView),gl.STATIC_DRAW);}
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,a.componentType,!!a.normalized,bv.byteStride||0,a.byteOffset||0);});
  const ia=g.accessors[p.indices];gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bytes(ia.bufferView),gl.STATIC_DRAW);
  const m=g.materials[p.material];tris+=ia.count/3;draws.push({vao,count:ia.count,type:ia.componentType,scale:node.scale?.[0]??1,tex:tex[m.pbrMetallicRoughness.baseColorTexture.index],gold:m.name==='gold'});
 }
 gl.bindVertexArray(null);return {draws,tris};
}
function paint(){
 const w=box.w,h=box.h,phone=matchMedia('(max-width:760px)').matches,dpr=Math.min(devicePixelRatio||1,phone?1.5:2,1920/Math.max(w,h)),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
 const k=box.iw/CAM.width,left=(w-box.iw)/2;
 gl.viewport(0,0,cw,ch);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.55,.73,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);
 gl.uniform4f(u.cam,CAM.h,CAM.d,CAM.pivot,0);gl.uniform2f(u.rot,Math.cos(yaw),Math.sin(yaw));
 gl.uniform4f(u.proj,2*k*CAM.f/w,2*(left+k*CAM.cx)/w-1,2*k*CAM.f/h,1-2*(box.top+k*CAM.horizon)/h);gl.uniform1i(u.map,0);gl.activeTexture(gl.TEXTURE0);
 for(const d of current.draws){gl.bindVertexArray(d.vao);gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.uniform1f(u.scale,d.scale);gl.uniform1i(u.gold,d.gold?1:0);gl.drawElements(gl.TRIANGLES,d.count,d.type,0);}
 gl.bindVertexArray(null);status.frames++;
}
// Slow drift at rest; swings a few degrees with each attack so the depth is visible. 30 frames a second is enough.
function aim(now){const stage=document.querySelector('#stage');if(stage?.dataset.captureSlow==='true'||document.getElementById('evadeControl')?.dataset.defensePhase==='return-aim')return 0;const cine=stage?.dataset.cine;const drift=Math.sin(now/5200)*.03;return cine==='windup'?-.085:cine==='release'?-.03:cine==='impact'?.075:drift;}
function frame(now){raf=0;if(!current||!box||failed)return;
 const stage=document.querySelector('#stage');
 if(!document.hidden&&canvas.offsetParent!==null&&stage?.dataset.cine!=='portrait'&&now-lastDraw>=31){const dt=Math.min(100,now-lastDraw);lastDraw=now;yaw+=(aim(now)-yaw)*(1-Math.exp(-dt/220));paint();}
 raf=requestAnimationFrame(frame);}
function run(){if(!current||!box||failed)return;if(reduced.matches){yaw=0;paint();}else if(!raf)raf=requestAnimationFrame(frame);}
reduced.addEventListener?.('change',()=>{cancelAnimationFrame(raf);raf=0;run();});
let wanted=null;
async function show(id){
 wanted=id;if(failed)return;
 if(!FILES[id]){current=null;status.ready=false;status.id=null;cancelAnimationFrame(raf);raf=0;if(canvas)canvas.classList.remove('on');return;}
 try{if(!gl){try{init();}catch(e){failed=true;throw e;}}scenes[id]??=load(id);const s=await scenes[id];if(wanted!==id||failed)return;current=s;status.ready=true;status.id=id;status.triangles=s.tris;status.error=null;if(box){paint();canvas.classList.add('on');}run();}
 catch(e){delete scenes[id];if(wanted===id){current=null;status.ready=false;status.id=null;status.error=String(e);cancelAnimationFrame(raf);raf=0;if(canvas)canvas.classList.remove('on');}console.warn('3D arena unavailable, using picture',e);}
}
function layout(b){box=b;if(b.id!==wanted)show(b.id);else if(current&&!failed){paint();canvas.classList.add('on');run();}}
return {layout,status:()=>({...status}),test:a=>{cancelAnimationFrame(raf);raf=0;yaw=a;paint();}};
})();
