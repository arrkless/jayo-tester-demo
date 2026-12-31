'use strict';
// Deterministic renderer handoff test, with controlled downloads and RAF. Not a physical GPU benchmark.
// Executes the shipped JS loader, frame/mask/draw, texture routing and cleanup
// against a strict recording context. Checks draw index/layout bounds.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const dist=path.resolve(path.join(process.argv[2]||'site','latest-main'));
const C=require(path.join(dist,'arena-cutaway.js')),O=require(path.join(dist,'orbit.js'));
const constants={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,FLOAT:5126,BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,TRIANGLES:4,COMPILE_STATUS:35713,LINK_STATUS:35714};
class MockGL {
 constructor(){Object.assign(this,constants);this.live={buffers:new Set,vaos:new Set,textures:new Set};this.draws=0;this.triangles=0;this.cache=new Map;this.currentVAO=null;this.array=null;this.element=null;this.errors=[];this.vaoSequence=0;this.frameDraws=[];this.transforms=new Map;}
 createBuffer(){const b={};this.live.buffers.add(b);return b}
 bindBuffer(t,b){assert(this.live.buffers.has(b),'unknown buffer');if(t===this.ARRAY_BUFFER)this.array=b;else if(t===this.ELEMENT_ARRAY_BUFFER){this.element=b;if(this.currentVAO)this.currentVAO.element=b;}}
 bufferData(t,v){const b=t===this.ARRAY_BUFFER?this.array:this.element;assert(b&&(ArrayBuffer.isView(v)||Number.isInteger(v)));b.bytes=Number.isInteger(v)?Buffer.alloc(v):Buffer.from(v.buffer,v.byteOffset,v.byteLength)}
 bufferSubData(t,offset,v){const b=t===this.ARRAY_BUFFER?this.array:this.element;Buffer.from(v.buffer,v.byteOffset,v.byteLength).copy(b.bytes,offset)}
 disableVertexAttribArray(){} vertexAttrib3f(){} vertexAttrib2f(){} depthMask(){} blendFunc(){} drawArrays(mode,first,count){assert.equal(mode,4);assert(count>0&&count%3===0);}
 createVertexArray(){const v={attribs:new Map,element:null,id:++this.vaoSequence};this.live.vaos.add(v);return v}
 bindVertexArray(v){assert(!v||this.live.vaos.has(v));this.currentVAO=v;this.element=v?.element||null}
 enableVertexAttribArray(loc){assert(this.currentVAO)}
 vertexAttribPointer(loc,n,type,norm,stride,offset){assert(this.currentVAO&&this.array?.bytes);const bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[type];stride=stride||n*bytes;assert(bytes&&n>=1&&n<=3&&stride>=n*bytes);this.currentVAO.attribs.set(loc,{buffer:this.array,n,bytes,stride,offset});}
 createTexture(){const t={};this.live.textures.add(t);return t}
 bindTexture(_t,t){assert(this.live.textures.has(t));this.texture=t}
 texImage2D(...a){assert(this.texture&&(a.at(-1).valid||ArrayBuffer.isView(a.at(-1))))}
 deleteBuffer(b){assert(this.live.buffers.delete(b),'double delete buffer')}
 deleteVertexArray(v){assert(this.live.vaos.delete(v),'double delete VAO')}
 deleteTexture(t){assert(this.live.textures.delete(t),'double delete texture')}
 drawElements(mode,count,type,off){
  assert.equal(mode,4);assert(count>0&&count%3===0);const v=this.currentVAO,b=v?.element?.bytes,w=type===5125?4:type===5123?2:type===5121?1:0;assert(b&&w&&off%w===0&&off+count*w<=b.length,'index range overflow');
  let cache=v.cache??=new Map,k=off+':'+count,max=cache.get(k);
  if(max===undefined){max=0;for(let i=off;i<off+count*w;i+=w){const n=w===4?b.readUInt32LE(i):w===2?b.readUInt16LE(i):b.readUInt8(i);max=Math.max(max,n)}cache.set(k,max)}
  assert(v.attribs.has(0),'position required');for(const a of v.attribs.values())assert(max*a.stride+a.offset+a.n*a.bytes<=a.buffer.bytes.length,'attribute range overflow');
  if(this.points===2){assert(v.attribs.has(2)&&v.attribs.has(3),'marble UV and baked color both required');this.marbleDraws=(this.marbleDraws||0)+1;}this.draws++;this.triangles+=count/3;this.frameDraws.push({vao:v.id,count,type,off});if(this.objectOffset)this.transforms.set(v.id,{offset:this.objectOffset,rot:this.objectRot});
 }
 createShader(){return {}} shaderSource(){} compileShader(){} getShaderParameter(){return true} getShaderInfoLog(){return ''} createProgram(){return {}} attachShader(){} linkProgram(){} getProgramParameter(){return true} getProgramInfoLog(){return ''} getUniformLocation(_program,name){return name} getExtension(){return null} getParameter(){return 4096} generateMipmap(){} texParameteri(){} texParameterf(){} useProgram(){} uniform1f(){} uniform1i(name,val){if(name==="points")this.points=val;} uniform2f(name,c,s){if(name==="objectRot")this.objectRot=[c,s]} uniform3f(name,...v){if(name==="objectOffset")this.objectOffset=v} uniform4f(){} activeTexture(){} viewport(){} enable(){} disable(){} clearColor(){} clear(){this.frameDraws=[];this.transforms=new Map;}
}

const gl=new MockGL(),activeClass=new Set(),canvas={dataset:{},classList:{add:k=>activeClass.add(k),remove:k=>activeClass.delete(k)},getContext:()=>gl,setAttribute(){},addEventListener(){},remove(){},offsetParent:{},width:0,height:0};
const makeHost=()=>({style:{},dataset:{},clientWidth:390,clientHeight:590,append(c){c.parentElement=this},prepend(c){c.parentElement=this}});
const battle=makeHost(),preview=makeHost(),stage={classList:{contains:()=>true},dataset:{}};
let seq=0,now=1000,frames=new Map(),warn=[],wantedDownloads=[],downloads=new Map(),pause=new Set(),decodeGate=null,decodeCalls=0;
const fetcher=async url=>{
 const name=String(url).split('?')[0];assert(name.startsWith('assets/arenas/'));
 const match=name.match(/([a-z]+)\.glb/),id=match?.[1];if(id){wantedDownloads.push(id);if(pause.has(id))await new Promise(res=>downloads.set(id,res));}
 const b=fs.readFileSync(path.join(dist,name));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
};
const context=vm.createContext({console:{warn:(...v)=>warn.push(v.join(' ')),log:console.log},performance,Blob,TextDecoder,DecompressionStream,Response,Uint8Array,Float32Array,ArrayBuffer,DataView,Set,Map,devicePixelRatio:2.5,matchMedia:q=>({matches:q.includes('max-width'),addEventListener(){}}),requestAnimationFrame:cb=>{frames.set(++seq,cb);return seq;},cancelAnimationFrame:n=>frames.delete(n),setTimeout,clearTimeout,
 document:{querySelector:q=>q==='#stage'?stage:q==='.arena-bg'?battle:null,createElement:()=>canvas},fetch:fetcher,
 createImageBitmap:async blob=>{decodeCalls++;if(decodeGate)await decodeGate;const b=Buffer.from(await blob.arrayBuffer());assert(b.length>16);return {valid:true,width:512,height:512,close(){}}}});
context.window=context;
for(const n of ['orbit.js','arena-cutaway.js','arena3d.js']){let src=fs.readFileSync(path.join(dist,n),'utf8');if(n==='arena3d.js')src=src.replace('return {framing,panHorizontal','window.__recordedArena=()=>current;return {framing,panHorizontal');vm.runInContext(src,context,{filename:n});}
const A=context.JAYOArena3D;
const tick=()=>{now=Math.max(now+50,performance.now()+50);const q=[...frames];frames.clear();q.forEach(([,fn])=>fn(now));};
async function wait(p,label){for(let i=0;i<1000;i++){if(p())return;await new Promise(r=>setTimeout(r,5));}throw Error('timed out '+label)}
const ids=['sunstone','future','coliseum','jade','paradise'];
const assertHidden=()=>{assert.equal(preview.dataset.loading,'true');assert(!activeClass.has('on'));assert.equal(A.status().previewId,null);};
const assertPreview=id=>{assert.equal(preview.dataset.loading,'false');assert(activeClass.has('on'));assert.equal(canvas.dataset.arenaFrame,id);assert.equal(A.status().previewId,id);assert.equal(canvas.parentElement,preview);};
// Exercise the shipped battle renderer, not only the pure camera/mask functions.
 // Decode the actual GLB independently and compare each submitted index range
 // against the allowed sections. A renderer passing hidden=0, or failing to
 // restore previous sectors, must fail even if the standalone math is correct.
 function scene(id){
  const raw=fs.readFileSync(path.join(dist,'assets/arenas',id+'.glb')),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
  const jl=raw.readUInt32LE(12),g=JSON.parse(raw.subarray(20,20+jl)),bin=28+jl;
  const sectors=id==='sunstone'||id==='paradise'?16:8,bounds=[],primitives=[];
  for(const node of g.nodes){
   const cut=C.enabled(id,node)?C.partition(node,g,buf,bin,id,sectors):null;
   if(cut)bounds.push(...cut.bounds);
   for(const p of g.meshes[node.mesh].primitives){
    const a=g.accessors[p.indices],split=cut?C.split(g,buf,bin,p,cut.groups):null;
    primitives.push({node:node.name,count:a.count,type:a.componentType,offset:split?0:(a.byteOffset||0),sections:split?.sections||[{count:a.count,offset:a.byteOffset||0,cutGroup:0}]});
   }
  }
  assert(bounds.length>0,id+' missing cutaway architecture');
  return {bounds,primitives,allMask:(1<<sectors)-1};
 }
 function expectedDraws(primitives,full,mask){
  const out=[];
  for(let i=0;i<primitives.length;i++){
   const p=primitives[i],vao=full[i].vao,size={5121:1,5123:2,5125:4}[p.type];
   for(const sec of p.sections){
    if(sec.cutGroup&mask)continue;
    const prev=out.at(-1);
    if(prev?.vao===vao&&prev.off+prev.count*size===sec.offset)prev.count+=sec.count;
    else out.push({vao,count:sec.count,type:p.type,off:sec.offset});
   }
  }
  return out;
 }
 async function verifyBattleCutaways(){
  let cases=0,pans=0;
  for(const id of ids){
   if(id==='future'){
    const raw=fs.readFileSync(path.join(dist,'assets/arenas/future.glb')),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),jl=raw.readUInt32LE(12),g=JSON.parse(raw.subarray(20,20+jl)),nodes=g.nodes.filter(n=>n.extras?.layer!==1).sort((a,b)=>(a.extras?.layer??2)-(b.extras?.layer??2)),unit=O.floorUnit(id);
    let hiddenCount=0,visibleFlagship=0,hiddenFlagship=0,arenaCases=0,arenaPans=0;
    const tower=C.aboveFloorBounds(nodes.find(n=>n.name==='flagship'),g,buf,28+jl);
    for(const [w,h] of [[376,509],[613,304]]){
      A.panHorizontal(0); A.layout({id,w,h,iw:w,top:0}); await wait(()=>A.status().ready&&A.status().id===id,'future V15 battle');
      const base={zoom:1,x:0,y:0,center:{x:0,z:0},yaw:0,follow:O.overviewFrame(w,h,unit),cutaway:false,fighters:{p:{x:0,z:0},e:{x:4,z:0}}};
      A.framing(base); const full=gl.frameDraws.map(d=>({...d}));assert.equal(full.length,nodes.length,'V15 intact overview');
      const mappings=nodes.map((n,i)=>({n,draw:full[i]}));const floor=mappings.find(x=>x.n.name==='floor').draw.vao,panorama=mappings.find(x=>x.n.extras?.layer===0).draw.vao;
      function verify(state,pan=0){
        const frame={...state.follow,left:state.follow.left+pan},drawn=new Set(gl.frameDraws.map(d=>d.vao));
        assert(drawn.has(floor)&&drawn.has(panorama),'V15 floor or panorama cut');
        for(const {n,draw} of mappings){
          if(n.extras?.train!==undefined){if(drawn.has(draw.vao))assert(gl.transforms.has(draw.vao),'train transform missing');continue;}
          const cut=!!(state.cutaway&&n.extras?.cut&&(n.name==='flagship'?C.flagshipOccludes(frame,state.yaw,state.fighters,tower):C.mask(frame,state.yaw,state.fighters,[n.extras.bounds])));
          assert.equal(drawn.has(draw.vao),!cut,n.name+' V15 cutaway mismatch');
          if(n.name==='flagship'){cut?hiddenFlagship++:visibleFlagship++;}
          if(cut)hiddenCount++;
          if(drawn.has(draw.vao))assert.deepEqual(gl.frameDraws.find(d=>d.vao===draw.vao),draw,'V15 indexed geometry changed');
        }
        assert(gl.frameDraws.length<=40,'V15 draw-call limit');
      }
      let example;
      for(let k=0;k<24;k++)for(const [r,er] of [[0,5],[7.6,3.5]]){
        const a=k*Math.PI/12,p={x:r*Math.cos(a),z:r*Math.sin(a)},e={x:er*Math.cos(a),z:er*Math.sin(a)},yaw=O.bearing(p,e)+O.DUEL_ANGLE,follow=O.lockedFrame(p,yaw,w,h,unit),state={...base,yaw,follow,cutaway:true,fighters:{p,e}};
        A.framing(state);verify(state);example=state;arenaCases++;cases++;
        if(k%6===0){const shift=(k%12===0?1:-1)*w*.10;A.panHorizontal(shift);verify(state,shift);A.panHorizontal(0);verify(state);arenaPans++;pans++;}
      }
      A.preview(preview,id);await wait(()=>A.status().ready&&A.status().id===id,'future full preview');tick();assertPreview(id);assert.equal(gl.frameDraws.length,full.length);A.stopPreview();verify(example);A.framing(base);assert.equal(gl.frameDraws.length,full.length);
    }
    assert(hiddenCount&&hiddenFlagship&&visibleFlagship,'V15 tower must be visible and cut when blocking fighters');
    console.log('CUTAWAY RENDERER future: '+arenaCases+' fixed camera states, '+arenaPans+' dodge-pan shifts, '+hiddenCount+' V15 node cutouts; preview and overview intact; battle cutouts restored');continue;
   }
   const sectors=id==='sunstone'||id==='paradise'?16:8,allMask=(1<<sectors)-1,unit=O.floorUnit(id),masks=new Set();
   let masked=0,arenaCases=0,arenaPans=0;
   for(const [w,h] of [[376,509],[613,304]]){
    A.panHorizontal(0);
    A.layout({id,w,h,iw:w,top:0});
    await wait(()=>A.status().ready&&A.status().id===id,'battle cutaway '+id);
    const overview=O.overviewFrame(w,h,unit),base={zoom:1,x:0,y:0,center:{x:0,z:0},yaw:0,follow:overview,cutaway:false,fighters:{p:{x:0,z:0},e:{x:4,z:0}}};
    A.framing(base);
    assert.equal(A.status().cutawayMask,0,id+' overview must be intact');
    const scene=context.__recordedArena(),bounds=scene.cutBounds,sections=scene.draws.filter(d=>!(id==='sunstone'&&d.name==='sky'));
    assert(bounds.length>0);assert(sections.some(d=>d.name.toLowerCase()==='floor'&&d.cutGroup===0));
    const expected=mask=>{const out=[];for(const d of sections){if(d.cutGroup&mask)continue;const prev=out.at(-1),size={5121:1,5123:2,5125:4}[d.type];if(prev?.vao===d.vao.id&&prev.off+prev.count*size===d.offset)prev.count+=d.count;else out.push({vao:d.vao.id,count:d.count,type:d.type,off:d.offset});}return out;};
    const full=gl.frameDraws.map(d=>({...d}));assert.deepEqual(full,expected(0),id+' overview lost geometry');
    const total=full.reduce((n,d)=>n+d.count,0);
    let example=null;
    function verify(mask,label){
     assert.equal(A.status().cutawayMask,mask,label+' renderer mask');
     assert(mask>=0&&mask<allMask,label+' whole arena cut');
     assert.deepEqual(gl.frameDraws,expected(mask),label+' drawn index ranges');
     assert(gl.frameDraws.length<=40,label+' mobile draw-call budget');
     if(mask)assert(gl.frameDraws.reduce((n,d)=>n+d.count,0)<total,label+' cutout did not remove geometry');
    }
    for(let k=0;k<24;k++){
     const a=k*Math.PI/12,point=r=>({x:r*Math.cos(a),z:r*Math.sin(a)});
     for(const [r,er] of [[0,5],[7.6,3.5]]){
      const p=point(r),e=point(er),yaw=O.bearing(p,e)+O.DUEL_ANGLE,follow=O.lockedFrame(p,yaw,w,h,unit);
      const state={...base,yaw,follow,cutaway:true,fighters:{p,e}},mask=C.mask(follow,yaw,state.fighters,bounds,sectors);
      A.framing(state);verify(mask,id+' '+w+'x'+h+' orbit '+k+' radius '+r);
      masks.add(mask);if(mask){masked++;example??={state,mask};}cases++;arenaCases++;
      // Render-only dodge camera truck changes the foreground sightline.
      // Verify the shifted mask and the recentered draw set.
      if(k%6===0){
       const shift=(k%12===0?1:-1)*w*.10,shifted=C.mask({...follow,left:follow.left+shift},yaw,state.fighters,bounds,sectors);
       A.panHorizontal(shift);verify(shifted,id+' dodge pan '+k+' radius '+r);
       A.panHorizontal(0);verify(mask,id+' dodge reset '+k+' radius '+r);
       pans++;arenaPans++;
      }
     }
    }
    assert(example,id+' '+w+'x'+h+' no active cutout in battle');
    A.framing(example.state);verify(example.mask,id+' pre-preview cutout');
    // Even from a clipped battle camera, the preview must be complete. On
    // return, the same cutouts must resume; overview restores every range.
    A.preview(preview,id);await wait(()=>A.status().ready&&A.status().id===id,'cutaway preview '+id);tick();assertPreview(id);
    verify(0,id+' preview full geometry');
    A.stopPreview();verify(example.mask,id+' restored battle cutouts');
    A.framing(base);verify(0,id+' restored full overview');
   }
   assert(masked>0&&masks.size>1,id+' no moving cutout coverage');
   console.log('CUTAWAY RENDERER '+id+': '+arenaCases+' fixed camera states, '+arenaPans+' dodge-pan shifts, '+masked+' masked states; preview and overview intact; battle cutouts restored');
  }
  assert.equal(cases,480);assert.equal(pans,80);
  console.log('CUTAWAY RENDERER PASS: all 5 arenas, 480 fixed camera states, 80 dodge-pan shifts, exact visible index ranges, protected geometry, full preview/overview and restored battle cutouts');
 }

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
 assert.equal(A.status().previewId,null);assert(!warn.length,warn.join('\n'));await verifyBattleCutaways();assert(!warn.length,warn.join('\n'));console.log('PASS: '+pairs+' ordered preview pairs, slow-fetch rapid taps, obsolete decode, first-frame visibility, and preview-to-battle transition');
}
run().catch(e=>{console.error(e);process.exitCode=1});

