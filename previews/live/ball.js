'use strict';
// V115 JAYO universal battle ball. Analytic sphere: continuous radial normals,
// procedural brushed titanium, deep graphite and recessed seam normals; matching portable GLB.
// Renders once per distinct pose into a shared WebGL2 surface, copies to each
// projectile's own bitmap, preserving multiple simultaneous projectiles.
window.JAYOBall=(()=>{
 const profiles=Object.freeze({
  'STRAIGHT':{axis:[.14,.18,1],turns:3.1},
  'CURVE':{axis:[.15,1,.10],turns:2.2},
  'TOPSPIN':{axis:[.10,.12,1],turns:6},
  'HIGH ARC':{axis:[.22,.08,-1],turns:1.25},
  BOMB:{axis:[.12,.05,-1],turns:4.5},
  QUAKE:{axis:[.12,.05,-1],turns:5},
  METEOR:{axis:[.12,.05,-1],turns:6.5},
  'LOW SKIM':{axis:[.06,.14,1],turns:3.8},
  // A tight spiral turns about the line it flies on.
  BOUNCE:{axis:[.12,.08,1],turns:5.2},
  SPIRAL:{axis:[1,.04,.06],turns:9},
  DRIVEN:{axis:[1,.05,.08],turns:4.2}
 });
 function spin(path,t,from){
  const p=profiles[path]||profiles.STRAIGHT,dir=from==='e'?-1:1;
  let turns=p.turns*t*dir,[x,y,z]=p.axis,n=Math.hypot(x,y,z);x/=n;y/=n;z/=n;
  let a=turns*2*Math.PI,c=Math.cos(a),s=Math.sin(a),k=1-c;
  return new Float32Array([c+x*x*k,y*x*k+z*s,z*x*k-y*s,x*y*k-z*s,c+y*y*k,z*y*k+x*s,x*z*k+y*s,y*z*k-x*s,c+z*z*k]);
 }

 const palette=Object.freeze({graphite:'#343b45',silver:'#dae1e8',lime:'#b7e51b',seam:'#35cc25'});
 const SIZE=128,MAX=512; let source,gl,program,rotation,failed=false,pending,cacheKey='',owners=new WeakMap(),active=0;
 const vertex=`#version 300 es
 void main(){const vec2 p[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));gl_Position=vec4(p[gl_VertexID],0.,1.);}`;
 const fragment=`#version 300 es
 precision highp float;
 uniform mat3 rotation;uniform float size;uniform float charge;
 out vec4 outColor;
 vec3 cy(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
 vec3 cz(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
 vec3 panelField(vec3 obj){vec3 z=cz(obj,-.37);z=cy(z,1.10*z.y+.12);z=cz(z,.42*z.z);return abs(z);}
 float gapAt(vec3 obj){vec3 a=panelField(obj);float top=max(a.x,max(a.y,a.z));return top-(a.x+a.y+a.z-top-min(a.x,min(a.y,a.z)));}
 float seamDepth(vec3 obj){return -.01*(1.-smoothstep(.006,.047,gapAt(obj)));}
 void main(){
  vec2 p=(gl_FragCoord.xy/size*2.-1.)/.965;
  float r=length(p);if(r>1.025){discard;}
  vec3 n=normalize(vec3(p,sqrt(max(0.,1.-dot(p,p)))));
  vec3 obj=transpose(rotation)*n;
  vec3 a=panelField(obj);float gap=gapAt(obj);
  // Physically inspired 1.1 mm recessed channel on a 0.11 m radius. Only
  // evaluate the radial groove gradient close to the beveled seam.
  if(gap<.055){
   vec3 t=normalize(cross(abs(obj.y)<.9?vec3(0,1,0):vec3(1,0,0),obj)),b=cross(obj,t);
   float e=.0008;
   float dt=(seamDepth(normalize(obj+t*e))-seamDepth(normalize(obj-t*e)))/(2.*e);
   float db=(seamDepth(normalize(obj+b*e))-seamDepth(normalize(obj-b*e)))/(2.*e);
   n=rotation*normalize(obj-t*dt-b*db);
  }
  bool black=a.z>=a.x&&a.z>=a.y;
  vec3 base=black?vec3(.012,.017,.024):(a.x>=a.y?vec3(.48,.82,.009):vec3(.70,.75,.82));
  vec3 light=normalize(vec3(-.48,.65,1.)),fill=normalize(vec3(.75,-.12,.65)),v=vec3(0,0,1.);
  vec3 refl=reflect(-v,n);
  float key=exp(-pow((refl.x+.33)/.56,2.)-pow((refl.y-.47)/.19,2.));
  float rim=exp(-pow((refl.x-.64)/.24,2.)-pow((refl.y+.12)/.72,2.));
  float broad=exp(-pow((refl.x+.05)/.88,2.)-pow((refl.y+.52)/.55,2.));
  float spec=pow(max(dot(n,normalize(light+v)),0.),30.);
  float phase=270.*obj.y+21.*obj.x+7.*obj.z+1.4*sin(44.*obj.x-24.*obj.z);
  float grain=.5+.34*sin(phase)+.16*sin(phase*1.82+11.*obj.x);
  float tint=black?.30:.32;
  vec3 color=base*(.04+.4*max(dot(n,light),0.)+.16*max(dot(n,fill),0.)+.29*key+.18*rim+.09*broad)*(.97+.06*grain)+(.009+.35*key+.18*rim+.045*broad+.07*spec)*(vec3(.84,.90,1.)*tint+base*(1.-tint))*(.93+.14*grain)+.012*pow(1.-max(n.z,0.),2.);
  float aa=max(fwidth(gap),.006);float joint=1.-smoothstep(.036-aa,.036+aa,gap),green=1.-smoothstep(.007-aa*.60,.007+aa*.60,gap);
  color=mix(color,vec3(.003,.006,.008),joint*.95);
  color=mix(color,vec3(.027,.48,.012)*(1.+charge*.5),green*.96);
  float alpha=1.-smoothstep(.986,1.015,r);
  vec3 linear=clamp(color,0.,1.);
  vec3 srgb=mix(12.92*linear,1.055*pow(linear,vec3(1./2.4))-.055,step(vec3(.0031308),linear));
  outColor=vec4(srgb,alpha);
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
