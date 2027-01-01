'use strict';
/* Rigid glTF 2.0 renderer for the tabletop collectible boxes. Battle skinning is unchanged. */
(()=>{
// Inventory is required by the first-time reveal even when the dev box is hidden.
const entries=[
 {key:'Haaland',id:'men-soccer-erling-haaland',name:'Erling Haaland',sport:'Football · Forward',rarity:'Legendary',color:'#ffc65a'}
];
const owned=new Set();try{JSON.parse(localStorage.getItem('jayo-pilot-collection')||'[]').forEach(x=>owned.add(x));}catch{}
window.JAYOCollection={
 has:id=>owned.has(id),
 claim:id=>{if(!entries.some(e=>e.id===id))return false;owned.add(id);try{localStorage.setItem('jayo-pilot-collection',JSON.stringify([...owned]));}catch{}if(devMode)updateCollection();return true;}
};
// Only developer mode initializes the secondary 3D box renderer.
if(!devMode)return;
const modal=document.getElementById('boxDialog'), canvas=document.getElementById('boxCanvas');
const status=document.getElementById('boxStatus'), reveal=document.getElementById('boxReveal'), openBtn=document.getElementById('openBox'), battleBtn=document.getElementById('boxBattle'), retry=document.getElementById('boxReplay'), fallback=document.getElementById('boxFallback'), portrait=document.getElementById('boxPortrait');
let idx=0,serial=0,active=null,start=null,t=0,phase='idle',az=.35,drag=null;
const cache=new Map();
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false});
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const mul=(a,b)=>{let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c;};
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function trs(t,q,s){let [x,y,z,w]=q,[a,b,c]=s;return new Float32Array([(1-2*y*y-2*z*z)*a,(2*x*y+2*w*z)*a,(2*x*z-2*w*y)*a,0,(2*x*y-2*w*z)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*w*x)*b,0,(2*x*z+2*w*y)*c,(2*y*z-2*w*x)*c,(1-2*x*x-2*y*y)*c,0,...t,1]);}
function look(e,t){let z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
function perspective(f,a,n,far){let s=1/Math.tan(f/2);return new Float32Array([s/a,0,0,0,0,s,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]);}
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
let p, uniforms={},white;
function setup(){
 if(!gl)throw Error('WebGL2 unavailable');
 p=gl.createProgram();
 gl.attachShader(p,shader(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec2 uv;layout(location=3)in vec4 color;
 uniform mat4 vp,model;out vec3 n,vpos;out vec2 tex;out vec4 tint;
 void main(){vec4 w=model*vec4(pos,1.);n=normalize(transpose(inverse(mat3(model)))*normal);vpos=w.xyz;tex=uv;tint=color;gl_Position=vp*w;}`));
 gl.attachShader(p,shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec3 n,vpos;in vec2 tex;in vec4 tint;uniform vec4 base;uniform sampler2D map;uniform float textured, glass, metal;uniform vec3 eye;out vec4 frag;
 void main(){vec3 N=normalize(n),V=normalize(eye-vpos);if(!gl_FrontFacing)N=-N;vec3 L=normalize(vec3(-.6,.9,1.2));vec3 k=base.rgb*tint.rgb;
 if(textured>.5)k*=pow(texture(map,tex).rgb,vec3(2.2));float diffuse=max(dot(N,L),0.);float fill=max(dot(N,normalize(vec3(.8,.5,-.7))),0.);float rim=pow(1.-abs(dot(N,V)),3.);float spec=pow(max(dot(N,normalize(L+V)),0.),24.);
 vec3 col=k*(.62+.68*diffuse+.21*fill)+vec3(.035,.048,.064)*rim+spec*(.04+.12*metal);
 if(glass>.5){frag=vec4(vec3(.69,.82,.94),.075+.35*rim);return;}
 frag=vec4(pow(max(col,vec3(0.)),vec3(.4545)),base.a);}`));
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 for(let n of ['vp','model','base','map','textured','glass','metal','eye'])uniforms[n]=gl.getUniformLocation(p,n);
 gl.uniform1i(uniforms.map,0);gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
}
const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
async function load(entry){
 let res=await fetch('../latest-main/assets/boxes/'+entry.key+'_Boxed.glb?v=box3');if(!res.ok)throw Error('Box model unavailable');
 let buf=await res.arrayBuffer(),dv=new DataView(buf),len=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(buf.slice(20,20+len))),bin=28+len;
 function acc(i){let a=j.accessors[i],v=j.bufferViews[a.bufferView],C=types[a.componentType],n=sizes[a.type],off=bin+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*C.BYTES_PER_ELEMENT;let arr;if(stride===n*C.BYTES_PER_ELEMENT)arr=new C(buf,off,a.count*n);else{arr=new C(a.count*n);for(let k=0;k<a.count;k++)arr.set(new C(buf,off+k*stride,n),k*n);}return [arr,a,n];}
 let textures=await Promise.all((j.images||[]).map(async im=>{
  const bv=j.bufferViews[im.bufferView],blob=new Blob([buf.slice(bin+(bv.byteOffset||0),bin+(bv.byteOffset||0)+bv.byteLength)],{type:im.mimeType});
  let bitmap=await createImageBitmap(blob),tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);bitmap.close();return tx;
 }));
 let meshes=j.meshes.map(m=>m.primitives.map(prim=>{
  let vao=gl.createVertexArray();gl.bindVertexArray(vao);
  for(let [name,loc,def] of [['POSITION',0,[0,0,0,1]],['NORMAL',1,[0,0,1,0]],['TEXCOORD_0',2,[0,0,0,1]],['COLOR_0',3,[1,1,1,1]]]){
   if(prim.attributes[name]===undefined){gl.disableVertexAttribArray(loc);gl.vertexAttrib4fv(loc,def);continue;}
   let [arr,a,n]=acc(prim.attributes[name]),b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,a.componentType,!!a.normalized,0,0);
  }
  let [arr,a]=acc(prim.indices),ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,arr,gl.STATIC_DRAW);
  let m=j.materials[prim.material]||{},b=m.pbrMetallicRoughness||{},tex=b.baseColorTexture,source=tex?j.textures[tex.index].source??j.textures[tex.index].extensions?.EXT_texture_webp?.source:null;
  return{vao,count:a.count,type:a.componentType,base:b.baseColorFactor||[1,1,1,1],metal:b.metallicFactor??0,glass:(m.extensions?.KHR_materials_transmission?.transmissionFactor||0)>.3,tx:source!=null?textures[source]:null};
 }));
 let channels=[],duration=0;for(let a of j.animations||[])for(let c of a.channels){let s=a.samplers[c.sampler],[x]=acc(s.input),[y,_,n]=acc(s.output);duration=Math.max(duration,x.at(-1));channels.push({node:c.target.node,path:c.target.path,x,y,n,kind:s.interpolation});}
 return {j,meshes,channels,duration};
}
function sample(c,t){let {x,y,n}=c,i=0;while(i<x.length-1&&x[i+1]<=t)i++;if(i===x.length-1||c.kind==='STEP')return Array.from(y.slice(i*n,i*n+n));let f=Math.max(0,Math.min(1,(t-x[i])/(x[i+1]-x[i]))),a=Array.from(y.slice(i*n,i*n+n)),b=Array.from(y.slice((i+1)*n,(i+2)*n));if(c.path==='rotation'){if(dot(a,b)<0)b=b.map(v=>-v);return norm(a.map((v,k)=>v+(b[k]-v)*f));}return a.map((v,k)=>v+(b[k]-v)*f);}
function draw(m,time){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 let dpr=Math.min(devicePixelRatio||1,1.5);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);
 let j=m.j,values=j.nodes.map(n=>({translation:n.translation||[0,0,0],rotation:n.rotation||[0,0,0,1],scale:n.scale||[1,1,1]}));
 for(let c of m.channels)values[c.node][c.path]=sample(c,time);
 let opaque=[],glass=[];
 function walk(i,parent){let n=j.nodes[i],v=values[i],mat=mul(parent,n.matrix?new Float32Array(n.matrix):trs(v.translation,v.rotation,v.scale));if(n.mesh!=null)for(let pr of m.meshes[n.mesh])(pr.glass?glass:opaque).push({pr,mat});for(let k of n.children||[])walk(k,mat);}
 for(let root of j.scenes[j.scene||0].nodes)walk(root,I());
 let f=Math.min(1,time/3.4),ar=w/h,dist=(4.1+.7*f)*Math.max(1,.8/ar),target=[-.10*f,1.25,.15*f],eye=[target[0]+dist*Math.sin(az),1.75+f*.17,target[2]+dist*Math.cos(az)],vp=mul(perspective(.72,ar,.05,100),look(eye,target));gl.uniformMatrix4fv(uniforms.vp,false,vp);gl.uniform3fv(uniforms.eye,eye);
 function paint({pr,mat}){gl.bindVertexArray(pr.vao);gl.vertexAttrib4f(2,0,0,0,1);gl.vertexAttrib4f(3,1,1,1,1);gl.uniformMatrix4fv(uniforms.model,false,mat);gl.uniform4fv(uniforms.base,pr.base);gl.uniform1f(uniforms.metal,pr.metal);gl.uniform1f(uniforms.textured,pr.tx?1:0);gl.uniform1f(uniforms.glass,pr.glass?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pr.tx||white);gl.drawElements(gl.TRIANGLES,pr.count,pr.type,0);}
 gl.disable(gl.BLEND);gl.depthMask(true);opaque.forEach(paint);
 gl.enable(gl.BLEND);gl.depthMask(false);glass.sort((a,b)=>Math.hypot(...sub([b.mat[12],b.mat[13],b.mat[14]],eye))-Math.hypot(...sub([a.mat[12],a.mat[13],a.mat[14]],eye))).forEach(paint);gl.depthMask(true);gl.disable(gl.BLEND);
}
let available=true;try{setup();}catch(err){available=false;console.warn(err);}
function setButtons(){document.querySelectorAll('[data-box]').forEach((b,i)=>{b.classList.toggle('chosen',i===idx);b.setAttribute('aria-pressed',i===idx?'true':'false');b.disabled=phase==='opening';b.querySelector('small').textContent=owned.has(entries[i].id)?'Collected':'Sealed';});}
function updateCollection(){document.getElementById('collectionCount').textContent=entries.filter(e=>owned.has(e.id)).length+' / 1 collected';setButtons();}
async function select(i){idx=i;let entry=entries[i],k=++serial;phase='loading';start=null;t=0;az=.35;active=null;reveal.classList.add('hidden');portrait.classList.add('hidden');openBtn.disabled=true;retry.classList.add('hidden');battleBtn.classList.add('hidden');canvas.classList.remove('hidden');fallback.classList.remove('hidden');fallback.src='../latest-main/assets/boxes/box-sealed.png';modal.style.setProperty('--rarity',entry.color);status.textContent='Loading the box…';setButtons();
 try{if(!available)throw Error('WebGL unavailable');if(!cache.has(entry.key))cache.set(entry.key,load(entry).catch(e=>{cache.delete(entry.key);throw e;}));const model=await cache.get(entry.key);if(k!==serial)return;active=model;fallback.classList.add('hidden');}
 catch(e){if(k!==serial)return;console.warn('Box preview fallback',e);canvas.classList.add('hidden');}
 phase='idle';status.textContent=active?'Sealed collectible · drag to rotate':'Sealed collectible · image preview';openBtn.disabled=false;setButtons();
}
function collect(){let entry=entries[idx];phase='done';window.JAYOCollection.claim(entry.id);status.textContent='Added to your demo collection';document.getElementById('boxRarity').textContent=entry.rarity;document.getElementById('boxName').textContent=entry.name;document.getElementById('boxSport').textContent=entry.sport;portrait.src='../latest-main/assets/fighters/'+entry.id+'.png';portrait.alt=entry.name;portrait.classList.remove('hidden');reveal.classList.remove('hidden');openBtn.classList.add('hidden');retry.classList.remove('hidden');battleBtn.classList.remove('hidden');if(!active)fallback.src='../latest-main/assets/boxes/box-open.png';}
function begin(){if(phase!=='idle')return;phase='opening';start=performance.now();t=0;openBtn.disabled=true;status.textContent='Opening…';setButtons();modal.classList.add('box-opening');if(matchMedia('(prefers-reduced-motion: reduce)').matches){t=active?.duration||4;collect();modal.classList.remove('box-opening');}}
let lastDraw=0,lastScene=null,lastTime=-1,lastAz=0,lastSize='';
function frame(now){requestAnimationFrame(frame);if(!modal.open){lastScene=null;return;}if(phase==='opening'){t=Math.min(active?.duration||4,(now-start)/1000);az=.35-.65*Math.min(1,t/3.4);if(t>=(active?.duration||4)){collect();modal.classList.remove('box-opening');}}
 let size=canvas.clientWidth+'x'+canvas.clientHeight;if(active&&now-lastDraw>32&&(lastScene!==active||lastTime!==t||lastAz!==az||lastSize!==size)){draw(active,t);lastScene=active;lastTime=t;lastAz=az;lastSize=size;lastDraw=now;}
}
canvas.addEventListener('pointerdown',e=>{if(phase==='opening')return;drag=e.clientX;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(drag===null)return;az+=(e.clientX-drag)*.009;drag=e.clientX;});
canvas.addEventListener('pointerup',()=>{drag=null;});canvas.addEventListener('pointercancel',()=>{drag=null;});
canvas.addEventListener('keydown',e=>{if(phase==='opening')return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();az+=(e.key==='ArrowLeft'?-.2:.2);}});
document.querySelectorAll('[data-box]').forEach((b,i)=>b.onclick=()=>{if(phase==='opening')return;openBtn.classList.remove('hidden');select(i);});
document.getElementById('boxBtn').onclick=()=>{if(busy)return;modal.showModal();openBtn.classList.remove('hidden');select(idx);updateCollection();};
openBtn.onclick=begin;retry.onclick=()=>{openBtn.classList.remove('hidden');select(idx);};battleBtn.onclick=()=>{if(phase!=='done')return;modal.close();mode=1;selected=[defaultIds[0]];newBattle();log(entries[idx].name+' entered the arena from your collection.');};
modal.addEventListener('close',()=>{serial++;phase='idle';active=null;modal.classList.remove('box-opening');});
requestAnimationFrame(frame);
})();
