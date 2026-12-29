'use strict';
// Deterministic renderer handoff test, with controlled downloads and RAF. Not a physical GPU benchmark.
// Executes the shipped JS loader, frame/mask/draw, texture routing and cleanup
// against a strict recording context. Checks draw index/layout bounds.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const dist=path.resolve(path.join(process.argv[2]||'site','latest-main'));
const constants={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,FLOAT:5126,BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,TRIANGLES:4,COMPILE_STATUS:35713,LINK_STATUS:35714};
class MockGL {
 constructor(){Object.assign(this,constants);this.live={buffers:new Set,vaos:new Set,textures:new Set};this.draws=0;this.triangles=0;this.cache=new Map;this.currentVAO=null;this.array=null;this.element=null;this.errors=[];}
 createBuffer(){const b={};this.live.buffers.add(b);return b}
 bindBuffer(t,b){assert(this.live.buffers.has(b),'unknown buffer');if(t===this.ARRAY_BUFFER)this.array=b;else if(t===this.ELEMENT_ARRAY_BUFFER){this.element=b;if(this.currentVAO)this.currentVAO.element=b;}}
 bufferData(t,v){const b=t===this.ARRAY_BUFFER?this.array:this.element;assert(b&&ArrayBuffer.isView(v));b.bytes=Buffer.from(v.buffer,v.byteOffset,v.byteLength)}
 createVertexArray(){const v={attribs:new Map,element:null};this.live.vaos.add(v);return v}
 bindVertexArray(v){assert(!v||this.live.vaos.has(v));this.currentVAO=v;this.element=v?.element||null}
 enableVertexAttribArray(loc){assert(this.currentVAO)}
 vertexAttribPointer(loc,n,type,norm,stride,offset){assert(this.currentVAO&&this.array?.bytes);const bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[type];assert(bytes&&n>=2&&n<=3&&stride>=n*bytes);this.currentVAO.attribs.set(loc,{buffer:this.array,n,bytes,stride,offset});}
 createTexture(){const t={};this.live.textures.add(t);return t}
 bindTexture(_t,t){assert(this.live.textures.has(t));this.texture=t}
 texImage2D(...a){assert(this.texture&&a.at(-1).valid)}
 deleteBuffer(b){assert(this.live.buffers.delete(b),'double delete buffer')}
 deleteVertexArray(v){assert(this.live.vaos.delete(v),'double delete VAO')}
 deleteTexture(t){assert(this.live.textures.delete(t),'double delete texture')}
 drawElements(mode,count,type,off){
  assert.equal(mode,4);assert(count>0&&count%3===0);const v=this.currentVAO,b=v?.element?.bytes,w=type===5125?4:type===5123?2:type===5121?1:0;assert(b&&w&&off%w===0&&off+count*w<=b.length,'index range overflow');
  let cache=v.cache??=new Map,k=off+':'+count,max=cache.get(k);
  if(max===undefined){max=0;for(let i=off;i<off+count*w;i+=w){const n=w===4?b.readUInt32LE(i):w===2?b.readUInt16LE(i):b.readUInt8(i);max=Math.max(max,n)}cache.set(k,max)}
  assert(v.attribs.has(0),'position required');for(const a of v.attribs.values())assert(max*a.stride+a.offset+a.n*a.bytes<=a.buffer.bytes.length,'attribute range overflow');
  if(this.points===2){assert(v.attribs.has(2)&&v.attribs.has(3),'marble UV and baked color both required');this.marbleDraws=(this.marbleDraws||0)+1;}this.draws++;this.triangles+=count/3;
 }
 createShader(){return {}} shaderSource(){} compileShader(){} getShaderParameter(){return true} getShaderInfoLog(){return ''} createProgram(){return {}} attachShader(){} linkProgram(){} getProgramParameter(){return true} getProgramInfoLog(){return ''} getUniformLocation(_program,name){return name} getExtension(){return null} generateMipmap(){} texParameteri(){} texParameterf(){} useProgram(){} uniform1f(){} uniform1i(name,val){if(name==="points")this.points=val;} uniform2f(){} uniform4f(){} activeTexture(){} viewport(){} enable(){} disable(){} clearColor(){} clear(){}
}

const gl=new MockGL(),activeClass=new Set(),canvas={dataset:{},classList:{add:k=>activeClass.add(k),remove:k=>activeClass.delete(k)},getContext:()=>gl,setAttribute(){},addEventListener(){},remove(){},offsetParent:{},width:0,height:0};
const makeHost=()=>({style:{},dataset:{},clientWidth:390,clientHeight:590,append(c){c.parentElement=this},prepend(c){c.parentElement=this}});
const battle=makeHost(),preview=makeHost(),stage={classList:{contains:()=>true},dataset:{}};
let seq=0,now=1000,frames=new Map(),warn=[],wantedDownloads=[],downloads=new Map(),pause=new Set(),decodeGate=null,decodeCalls=0;
const fetcher=async url=>{
 const match=String(url).match(/^assets\/arenas\/([a-z]+)\.glb\?v=(\d+)$/);assert(match);const id=match[1];wantedDownloads.push(id);
 if(pause.has(id))await new Promise(res=>downloads.set(id,res));
 const b=fs.readFileSync(path.join(dist,'assets/arenas',id+'.glb'));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
};
const context=vm.createContext({console:{warn:(...v)=>warn.push(v.join(' ')),log:console.log},performance,Blob,TextDecoder,Uint8Array,Float32Array,ArrayBuffer,DataView,Set,Map,devicePixelRatio:2.5,matchMedia:q=>({matches:q.includes('max-width'),addEventListener(){}}),requestAnimationFrame:cb=>{frames.set(++seq,cb);return seq;},cancelAnimationFrame:n=>frames.delete(n),setTimeout,clearTimeout,
 document:{querySelector:q=>q==='#stage'?stage:q==='.arena-bg'?battle:null,createElement:()=>canvas},fetch:fetcher,
 createImageBitmap:async blob=>{decodeCalls++;if(decodeGate)await decodeGate;const b=Buffer.from(await blob.arrayBuffer());assert(b.length>16);return {valid:true,close(){}}}});
context.window=context;
for(const n of ['orbit.js','arena-cutaway.js','arena3d.js'])vm.runInContext(fs.readFileSync(path.join(dist,n),'utf8'),context,{filename:n});
const A=context.JAYOArena3D;
const tick=()=>{now+=50;const q=[...frames];frames.clear();q.forEach(([,fn])=>fn(now));};
async function wait(p,label){for(let i=0;i<1000;i++){if(p())return;await new Promise(r=>setTimeout(r,5));}throw Error('timed out '+label)}
const ids=['sunstone','future','coliseum','jade','paradise'];
const assertHidden=()=>{assert.equal(preview.dataset.loading,'true');assert(!activeClass.has('on'));assert.equal(A.status().previewId,null);};
const assertPreview=id=>{assert.equal(preview.dataset.loading,'false');assert(activeClass.has('on'));assert.equal(canvas.dataset.arenaFrame,id);assert.equal(A.status().previewId,id);assert.equal(canvas.parentElement,preview);};
async function run(){
 A.layout({id:'sunstone',w:390,h:590,iw:390,top:0});await wait(()=>A.status().ready&&A.status().id==='sunstone','initial sunstone');assert.equal(canvas.dataset.arenaFrame,'sunstone');
 pause.add('future');pause.add('paradise');A.preview(preview,'future');assertHidden();await wait(()=>downloads.has('future'),'slow future fetch');tick();assertHidden();
 const before=decodeCalls;
 A.preview(preview,'coliseum');assertHidden();A.preview(preview,'jade');assertHidden();A.preview(preview,'paradise');assertHidden();tick();assertHidden();
 assert.deepEqual(wantedDownloads,['sunstone','future']);downloads.get('future')();await wait(()=>downloads.has('paradise'),'newest paradise fetch');
 assert.equal(decodeCalls,before,'superseded future downloaded but never decoded');assert.deepEqual(wantedDownloads,['sunstone','future','paradise']);tick();assertHidden();
 downloads.get('paradise')();await wait(()=>A.status().ready&&A.status().id==='paradise','paradise loaded');
 assertHidden();assert.equal(canvas.dataset.arenaFrame,'sunstone','no paint during GPU upload');
 tick();assertPreview('paradise');
 // Obsolete requests during decoding must not paint even when they finish.
 let unblock;decodeGate=new Promise(r=>unblock=r);A.preview(preview,'coliseum');const oldCalls=decodeCalls;await wait(()=>decodeCalls>oldCalls,'blocked coliseum decode');
 A.preview(preview,'jade');assertHidden();tick();assertHidden();decodeGate=null;unblock();await wait(()=>A.status().ready&&A.status().id==='jade','jade wins decode race');assertHidden();tick();assertPreview('jade');
 // Every ordered pair, including a repeated tap, must reveal only its own
 // first painted frame. Test at a tall phone viewport and iterate cached GLBs.
 let pairs=0;
 for(const from of ids){A.preview(preview,from);await wait(()=>A.status().ready&&A.status().id===from,'from '+from);assertHidden();tick();assertPreview(from);
  for(const to of ids){A.preview(preview,to);assertHidden();await wait(()=>A.status().ready&&A.status().id===to,'to '+to);assertHidden();tick();assertPreview(to);pairs++;
   A.preview(preview,from);await wait(()=>A.status().ready&&A.status().id===from,'return '+from);tick();assertPreview(from);
  }
 }
 // Back/Start cannot flash the preceding map on the battlefield.
 A.preview(preview,'future');await wait(()=>A.status().ready&&A.status().id==='future','future loaded');tick();assertPreview('future');
 A.stopPreview();assert.equal(preview.dataset.loading,'true');assert.equal(canvas.parentElement,battle);assert(!activeClass.has('on'));assert(battle.style.background.includes('sunstone.webp'));
 A.layout({id:'future',w:420,h:644,iw:420,top:0});await wait(()=>A.status().ready&&A.status().id==='future','battle future');assert.equal(canvas.dataset.arenaFrame,'future');assert(activeClass.has('on'));
 assert.equal(A.status().previewId,null);assert(!warn.length,warn.join('\n'));console.log('PASS: '+pairs+' ordered preview pairs, slow-fetch rapid taps, obsolete decode, first-frame visibility, and preview-to-battle transition');
}
run().catch(e=>{console.error(e);process.exitCode=1});
