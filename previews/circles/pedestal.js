'use strict';
// Exact Meshy textured pedestal. The gold trim in its authored texture is tinted by rarity.
window.JAYOPedestal=(()=>{
 const rarity={common:[.643,.694,.733],uncommon:[.263,.812,.467],rare:[.267,.549,1],epic:[.678,.345,1],legendary:[1,.745,.208]};
 let gl=null,prog=null,u={},parts=null;
 async function load(context){
  reset();const r=await fetch('../latest-main/assets/select/pedestal.glb?v=meshy-skin-1');if(!r.ok)throw Error('Pedestal '+r.status);
  const buf=await r.arrayBuffer(),dv=new DataView(buf),len=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),bin=28+len;
  const bytes=i=>{const v=g.bufferViews[i];return new Uint8Array(buf,bin+(v.byteOffset||0),v.byteLength);};
  const c=context,shader=(t,s)=>{const x=c.createShader(t);c.shaderSource(x,s);c.compileShader(x);if(!c.getShaderParameter(x,c.COMPILE_STATUS))throw Error(c.getShaderInfoLog(x));return x;};
  const p=c.createProgram();
  c.attachShader(p,shader(c.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;layout(location=2) in vec2 uv;uniform mat4 vp;uniform float scale;out vec3 n;out vec3 vPos;out vec2 t;void main(){n=normal;t=uv;vPos=pos;gl_Position=vp*vec4(pos*scale,1.);}`));
  c.attachShader(p,shader(c.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 n;in vec3 vPos;in vec2 t;uniform sampler2D base,mr,nmap;uniform vec3 light;uniform float dim;out vec4 o;
void main(){
 vec3 s=texture(base,t).rgb,N=normalize(n),packedMR=texture(mr,t).rgb;
 vec3 dp1=dFdx(vPos),dp2=dFdy(vPos);vec2 du1=dFdx(t),du2=dFdy(t);
 float det=du1.x*du2.y-du1.y*du2.x;
 if(abs(det)>1e-9){
  vec3 T=normalize((dp1*du2.y-dp2*du1.y)/det);T=normalize(T-N*dot(N,T));
  vec3 B=normalize(cross(N,T))*sign(det);vec3 detail=texture(nmap,t).rgb*2.-1.;
  N=normalize(mix(N,normalize(mat3(T,B,N)*detail),.50));
 }
 vec3 L=normalize(vec3(-.65,.95,.65)),F=normalize(vec3(.8,.35,.35)),V=normalize(vec3(0.,.15,1.));
 float key=max(dot(N,L),0.),fill=max(dot(N,F),0.),metal=packedMR.b,rough=clamp(packedMR.g,.18,1.);
 float spec=pow(max(dot(N,normalize(L+V)),0.),mix(64.,10.,rough));
 float edge=pow(1.-max(dot(N,V),0.),3.);
 // Author's gold paint is a saturated warm accent; leave graphite and neutral specular detail alone.
 float mask=smoothstep(.10,.30,s.r-s.b)*smoothstep(.03,.12,s.g-s.b)*smoothstep(.20,.48,s.r);
 float value=max(s.r,max(s.g,s.b));vec3 accent=light*value;
 vec3 albedo=mix(s,accent,mask);vec3 b=pow(albedo,vec3(2.2));
 vec3 col=b*(.74+key*.72+fill*.30)+vec3(.48,.55,.65)*(spec*(.07+metal*.20)+edge*.015)+pow(light,vec3(2.2))*mask*.14;
 o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2))*(1.-dim*.8),1.);
}`));
  c.linkProgram(p);if(!c.getProgramParameter(p,c.LINK_STATUS))throw Error(c.getProgramInfoLog(p));
  const tex=await Promise.all(g.textures.map(async x=>{const im=g.images[x.source],bmp=await createImageBitmap(new Blob([bytes(im.bufferView)],{type:im.mimeType})),h=c.createTexture();c.bindTexture(c.TEXTURE_2D,h);c.texImage2D(c.TEXTURE_2D,0,c.RGBA,c.RGBA,c.UNSIGNED_BYTE,bmp);bmp.close?.();c.generateMipmap(c.TEXTURE_2D);for(const k of [c.TEXTURE_WRAP_S,c.TEXTURE_WRAP_T])c.texParameteri(c.TEXTURE_2D,k,c.CLAMP_TO_EDGE);c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR_MIPMAP_LINEAR);return h;}));
  const list=[];
  for(const node of g.nodes){if(node.mesh===undefined)continue;for(const q of g.meshes[node.mesh].primitives){
   const vao=c.createVertexArray();c.bindVertexArray(vao);
   for(const [k,loc,size] of [['POSITION',0,3],['NORMAL',1,3],['TEXCOORD_0',2,2]]){const a=g.accessors[q.attributes[k]],b=c.createBuffer();c.bindBuffer(c.ARRAY_BUFFER,b);c.bufferData(c.ARRAY_BUFFER,bytes(a.bufferView),c.STATIC_DRAW);c.enableVertexAttribArray(loc);c.vertexAttribPointer(loc,size,c.FLOAT,false,0,a.byteOffset||0);}
   const a=g.accessors[q.indices],ib=c.createBuffer(),m=g.materials[q.material],pbr=m.pbrMetallicRoughness;c.bindBuffer(c.ELEMENT_ARRAY_BUFFER,ib);c.bufferData(c.ELEMENT_ARRAY_BUFFER,bytes(a.bufferView),c.STATIC_DRAW);
   list.push({vao,count:a.count,type:a.componentType,offset:a.byteOffset||0,base:tex[pbr.baseColorTexture.index],mr:tex[pbr.metallicRoughnessTexture.index],nmap:tex[m.normalTexture.index]});
  }}
  c.bindVertexArray(null);for(const k of ['vp','scale','base','mr','nmap','light','dim'])u[k]=c.getUniformLocation(p,k);gl=c;prog=p;parts=list;
 }
 function draw(c,item,vp){
  if(!parts||c!==gl)return;gl.useProgram(prog);gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform1f(u.scale,item.ped/3.4);gl.uniform3fv(u.light,rarity[String(item.rarity||'rare').toLowerCase()]||rarity.rare);gl.uniform1f(u.dim,item.dim||0);
  gl.uniform1i(u.base,0);gl.uniform1i(u.mr,1);gl.uniform1i(u.nmap,2);
  for(const p of parts){gl.bindVertexArray(p.vao);for(const [i,k] of ['base','mr','nmap'].entries()){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,p[k]);}gl.drawElements(gl.TRIANGLES,p.count,p.type,p.offset);}
  // Preserve the shared fighter renderer's expected active texture unit.
  gl.activeTexture(gl.TEXTURE0);
 }
 function reset(){parts=null;gl=null;}
 return {load,draw,reset};
})();
