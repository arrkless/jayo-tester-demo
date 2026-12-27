'use strict';
// Draws the 3D pedestal in the opponent screen's picture. Light colour follows the tier: Rare is blue.
window.JAYOPedestal=(()=>{
 const RARE=[0,.35,1];
 let gl=null,prog=null,u={},parts=null;
 async function load(context){
  reset();const r=await fetch('../assets/select/pedestal.glb?v=3');if(!r.ok)throw Error('Pedestal '+r.status);
  const buf=await r.arrayBuffer(),dv=new DataView(buf),len=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),bin=28+len;
  const bytes=i=>{const v=g.bufferViews[i];return new Uint8Array(buf,bin+(v.byteOffset||0),v.byteLength);};
  const c=context,shader=(t,s)=>{const x=c.createShader(t);c.shaderSource(x,s);c.compileShader(x);if(!c.getShaderParameter(x,c.COMPILE_STATUS))throw Error(c.getShaderInfoLog(x));return x;};
  const p=c.createProgram();
  c.attachShader(p,shader(c.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec3 pos;layout(location=2) in vec2 uv;uniform mat4 vp;uniform float scale;out vec2 t;void main(){t=uv;gl_Position=vp*vec4(pos*scale,1.);}`));
  c.attachShader(p,shader(c.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec2 t;uniform sampler2D base,emit;uniform vec3 light;uniform float dim;uniform bool strip;out vec4 o;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){vec3 b=lin(texture(base,t).rgb);float e=lin(texture(emit,t).rgb).r;
 if(strip){float l=max(b.r,max(b.g,b.b));b=light*l*.8+vec3(l*.10);}
 vec3 c=b+light*e*2.6+vec3(1.)*pow(e,3.)*.16;o=vec4(pow(c,vec3(1./2.2))*(1.-dim*.8),1.);}`));
  c.linkProgram(p);if(!c.getProgramParameter(p,c.LINK_STATUS))throw Error(c.getProgramInfoLog(p));
  const tex=await Promise.all(g.textures.map(async x=>{const im=g.images[x.source],bmp=await createImageBitmap(new Blob([bytes(im.bufferView)],{type:im.mimeType})),h=c.createTexture();c.bindTexture(c.TEXTURE_2D,h);c.texImage2D(c.TEXTURE_2D,0,c.RGBA,c.RGBA,c.UNSIGNED_BYTE,bmp);c.generateMipmap(c.TEXTURE_2D);for(const k of [c.TEXTURE_WRAP_S,c.TEXTURE_WRAP_T])c.texParameteri(c.TEXTURE_2D,k,c.CLAMP_TO_EDGE);c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR_MIPMAP_LINEAR);return h;}));
  const list=[];
  for(const node of g.nodes){if(node.mesh===undefined)continue;for(const q of g.meshes[node.mesh].primitives){
   const vao=c.createVertexArray();c.bindVertexArray(vao);
   for(const [k,loc] of [['POSITION',0],['TEXCOORD_0',2]]){const a=g.accessors[q.attributes[k]],b=c.createBuffer();c.bindBuffer(c.ARRAY_BUFFER,b);c.bufferData(c.ARRAY_BUFFER,bytes(a.bufferView),c.STATIC_DRAW);c.enableVertexAttribArray(loc);c.vertexAttribPointer(loc,loc?2:3,c.FLOAT,false,0,a.byteOffset||0);}
   const a=g.accessors[q.indices],ib=c.createBuffer(),m=g.materials[q.material];c.bindBuffer(c.ELEMENT_ARRAY_BUFFER,ib);c.bufferData(c.ELEMENT_ARRAY_BUFFER,bytes(a.bufferView),c.STATIC_DRAW);
   list.push({vao,count:a.count,type:a.componentType,offset:a.byteOffset||0,base:tex[m.pbrMetallicRoughness.baseColorTexture.index],emit:tex[m.emissiveTexture.index],strip:m.name==='glow'});
  }}
  c.bindVertexArray(null);for(const k of ['vp','scale','base','emit','light','dim','strip'])u[k]=c.getUniformLocation(p,k);gl=c;prog=p;parts=list;
 }
 function draw(c,item,vp){
  if(!parts||c!==gl)return;gl.useProgram(prog);gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform1f(u.scale,item.ped/3.4);gl.uniform1i(u.base,0);gl.uniform1i(u.emit,1);gl.uniform3fv(u.light,RARE);gl.uniform1f(u.dim,item.dim||0);
  for(const p of parts){gl.bindVertexArray(p.vao);gl.uniform1i(u.strip,p.strip?1:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.base);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.emit);gl.drawElements(gl.TRIANGLES,p.count,p.type,p.offset);}
 }
 function reset(){parts=null;gl=null;}
 return {load,draw,reset};
})();
