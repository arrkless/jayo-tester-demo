'use strict';
// V95 JAYO universal battle ball. Analytic sphere: continuous radial normals,
// procedural seamless curved panels and satin metallic materials, no external GLB.
// Renders once per distinct pose into a shared WebGL2 surface, copies to each
// projectile's own bitmap, preserving multiple simultaneous projectiles.
window.JAYOBall=(()=>{
 const profiles=Object.freeze({
  'STRAIGHT':{axis:[.14,.18,1],turns:3.1},
  'CURVE':{axis:[.15,1,.10],turns:2.2},
  'HIGH ARC':{axis:[.22,.08,-1],turns:1.25},
  BOMB:{axis:[.12,.05,-1],turns:4.5},
  METEOR:{axis:[.12,.05,-1],turns:6.5},
  'LOW SKIM':{axis:[.06,.14,1],turns:3.8}
 });
 function spin(path,t,from){
  const p=profiles[path]||profiles.STRAIGHT,dir=from==='e'?-1:1;
  let turns=p.turns*t*dir,[x,y,z]=p.axis,n=Math.hypot(x,y,z);x/=n;y/=n;z/=n;
  let a=turns*2*Math.PI,c=Math.cos(a),s=Math.sin(a),k=1-c;
  return new Float32Array([c+x*x*k,y*x*k+z*s,z*x*k-y*s,x*y*k-z*s,c+y*y*k,z*y*k+x*s,x*z*k+y*s,y*z*k-x*s,c+z*z*k]);
 }

 const palette=Object.freeze({graphite:'#191c20',silver:'#c9d0d9',lime:'#c8fa1c',seam:'#1bf438'});
 const SIZE=128,MAX=512; let source,gl,program,rotation,failed=false,pending,cacheKey='',owners=new WeakMap(),active=0;
 const vertex=`#version 300 es
 void main(){const vec2 p[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));gl_Position=vec4(p[gl_VertexID],0.,1.);}`;
 const fragment=`#version 300 es
 precision highp float;
 uniform mat3 rotation;uniform float size;uniform float charge;
 out vec4 outColor;
 vec3 cy(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
 vec3 cz(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
 void main(){
  vec2 p=(gl_FragCoord.xy/size*2.-1.)/.965;
  float r=length(p);if(r>1.025){discard;}
  vec3 n=normalize(vec3(p,sqrt(max(0.,1.-dot(p,p)))));
  vec3 obj=transpose(rotation)*n;
  // Six bowed panels: two of each material, meeting in continuous curved seams.
  // A smooth spherical twist (not UV projection) avoids visible pole or wrap seams.
  vec3 q=cz(obj,-.37);
  q=cy(q,1.10*q.y+.12);
  q=cz(q,.42*q.z);
  vec3 a=abs(q);
  float top=max(a.x,max(a.y,a.z));float middle=a.x+a.y+a.z-top-min(a.x,min(a.y,a.z));
  float gap=top-middle;
  vec3 graphite=vec3(.035,.043,.052),titanium=vec3(.66,.70,.76),lime=vec3(.49,.80,.008);
  vec3 base=a.z>=a.x&&a.z>=a.y?graphite:(a.x>=a.y?lime:titanium);
  // Finely brushed direction-dependent satin reflection. No flat triangle faces.
  vec3 light=normalize(vec3(-.48,.65,1.)),fill=normalize(vec3(.75,-.12,.65)),v=vec3(0,0,1.);
  float lambert=max(dot(n,light),0.),fillAmt=max(dot(n,fill),0.);
  vec3 refl=reflect(-v,n);
  float stripe=exp(-pow((refl.x+.33)/.55,2.0)-pow((refl.y-.45)/.19,2.0));
  float stripe2=exp(-pow((refl.x-.55)/.29,2.0)-pow((refl.y+.14)/.55,2.0));
  float gloss=.16*pow(max(dot(n,normalize(light+v)),0.),42.);
  float grain=1.+.012*sin(dot(obj,vec3(77.,151.,13.)));
  vec3 color=base*(.28+.65*lambert+.25*fillAmt)*grain+(stripe*.22+stripe2*.075+gloss)*(vec3(.62,.66,.69)+base*.30);
  color+=vec3(.035,.045,.055)*pow(1.-max(n.z,0.),3.);
  // Dark precision joints flank the narrower luminous green inlay.
  float aa=max(fwidth(gap),.009);
  float joint=1.-smoothstep(.028-aa,.028+aa,gap);
  float green=1.-smoothstep(.009-aa*.65,.009+aa*.65,gap);
  color=mix(color,vec3(.011,.017,.014),joint*.93);
  color=mix(color,vec3(.025,.85,.065)*(1.+charge*.5),green*.9);
  float alpha=1.-smoothstep(.986,1.015,r);
  outColor=vec4(pow(clamp(color,0.,1.),vec3(.4545)),alpha);
 }`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 function setup(){
  source=document.createElement('canvas');source.width=source.height=MAX;
  gl=source.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL2 unavailable');
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);rotation=gl.getUniformLocation(program,'rotation');
  return true;
 }
 function ready(){if(!pending)pending=Promise.resolve().then(setup).catch(e=>{failed=true;console.warn('JAYO ball uses styled fallback:',e);return false;});return pending;}
 function draw(el,path,t,from,boost=0,px=SIZE){
  if(failed||!gl||!program){detach(el);return false;}
  if(gl.isContextLost?.()){failed=true;detach(el);return false;}
  try{
   let item=owners.get(el);
   if(!item){const canvas=document.createElement('canvas');canvas.className='projectile-mesh';canvas.width=canvas.height=px;canvas.setAttribute('aria-hidden','true');const ctx=canvas.getContext('2d');if(!ctx)return false;item={canvas,ctx};owners.set(el,item);el.append(canvas);el.classList.add('has-3d-ball');active++;}
   const key=[path,t,from,boost,px].join('|');
   if(key!==cacheKey){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.viewport(0,0,px,px);gl.uniform1f(gl.getUniformLocation(program,'size'),px);gl.uniformMatrix3fv(rotation,false,spin(path,t,from));gl.uniform1f(gl.getUniformLocation(program,'charge'),Math.max(0,Math.min(1,boost)));gl.drawArrays(gl.TRIANGLES,0,3);cacheKey=key;}
   item.ctx.clearRect(0,0,px,px);item.ctx.drawImage(source,0,MAX-px,px,px,0,0,px,px);return true;
  }catch(e){detach(el);console.warn('JAYO ball draw:',e);return false;}
 }
 function detach(el){const item=owners.get(el);if(item){item.canvas.remove();owners.delete(el);active--;}el.classList.remove('has-3d-ball');}
 async function verify(){
  if(!await ready())throw Error('3D ball unavailable');if(active)throw Error('Wait for the current shot to finish');
  const el=document.createElement('div'),other=document.createElement('div');let passes=0;const hashes=[];
  try{
   for(const path of Object.keys(profiles)){const seen=[];for(const t of [.13,.37,.63]){
    if(!draw(el,path,t,'p'))throw Error('Ball draw failed');if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw error');
    const frame=owners.get(el).ctx.getImageData(0,0,SIZE,SIZE).data;let opaque=0,h=2166136261;for(let i=0;i<frame.length;i+=4){if(frame[i+3]>0)opaque++;h=Math.imul(h^frame[i],16777619);h=Math.imul(h^frame[i+1],16777619);}
    if(opaque<SIZE*SIZE*.6||opaque>SIZE*SIZE*.9)throw Error('Invalid sphere silhouette');seen.push(h>>>0);
   }if(new Set(seen).size!==3)throw Error(path+' did not visibly rotate');hashes.push(seen.join(','));passes++;}
   if(new Set(hashes).size!==passes)throw Error('Spin profiles indistinguishable');
   if(!draw(other,'CURVE',.37,'e')||!el.querySelector('canvas')||!other.querySelector('canvas'))throw Error('Concurrent balls failed');
   return{passes,frames:passes*3,concurrent:true};
  }finally{detach(el);detach(other);}
 }
 ready();
 return {ready,draw,detach,spin,profiles,palette,verify};
})();
