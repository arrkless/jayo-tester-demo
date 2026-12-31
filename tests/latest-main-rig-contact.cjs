'use strict';
// Record actual production lineup WebGL resource uploads and draw uniforms for
// the Mesa EGL replay. No changes to the shipped renderer.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),{performance}=require('perf_hooks');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main')),read=f=>fs.readFileSync(path.join(root,f),'utf8'),motion=require(path.join(root,'sport-motion.js'));
let buffer,vao,element,unit=0,tex={},uniform={},draws=[],serial=0;
const make=()=>({id:++serial}),bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const gl=new Proxy({NO_ERROR:0,getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(_,k)=>k,getError:()=>0,
 createVertexArray:()=>({...make(),attrs:{},defaults:{}}),bindVertexArray:v=>{vao=v;element=v?.element;},createBuffer:make,bindBuffer:(target,b)=>{if(target==='ARRAY_BUFFER')buffer=b;else{element=b;if(vao)vao.element=b;}},
 bufferData:(target,v)=>{const b=target==='ARRAY_BUFFER'?buffer:element;b.data=typeof v==='number'?Buffer.alloc(v).toString('base64'):bytes(v);},bufferSubData:(_,offset,v)=>{buffer.data=bytes(v);},
 enableVertexAttribArray:i=>{vao.attrs[i]??={};vao.attrs[i].enabled=true;},disableVertexAttribArray:i=>{vao.attrs[i]={enabled:false};},vertexAttribPointer:(i,n,type,norm,stride,off)=>{vao.attrs[i]={enabled:true,n,type,norm,stride,off,buffer};},vertexAttrib4f:(i,...v)=>{vao.defaults[i]=v;},
 createTexture:make,activeTexture:u=>{unit=Number(String(u).replace('TEXTURE',''))||0;},bindTexture:(_,t)=>{tex[unit]=t;},texImage2D:(_,level,internal,fmt,type,bm)=>{tex[unit].image=bm.data;tex[unit].internal=internal;},
 uniformMatrix4fv:(k,_,v)=>{uniform[k]=['mat4',Array.from(v)];},uniform1i:(k,v)=>{uniform[k]=['int',v];},uniform1f:(k,v)=>{uniform[k]=['float',v];},uniform3fv:(k,v)=>{uniform[k]=['vec3',Array.from(v)];},uniform4fv:(k,v)=>{uniform[k]=['vec4',Array.from(v)];},uniform3f:(k,...v)=>{uniform[k]=['vec3',v];},uniform4f:(k,...v)=>{uniform[k]=['vec4',v];},
 drawElements:(mode,count,type,off)=>{draws.push({vao:vao.id,count,type,off,uniform:structuredClone(uniform),textures:[tex[0]?.id||0,tex[1]?.id||0],correction:vao.attrs[6]?.buffer?.data});}
},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return make;return ()=>{};}});
const host=()=>({clientWidth:390,clientHeight:844,dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),document={querySelector:()=>host(),getElementById:()=>null,createElement:()=>({clientWidth:390,clientHeight:844,setAttribute(){},getContext:()=>gl,style:{},remove(){},toDataURL:()=>''})};
const win={JAYOSportMotion:motion};const ctx=vm.createContext({window:win,document,performance,requestAnimationFrame(){},devicePixelRatio:3,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console,createImageBitmap:async b=>({data:Buffer.from(await b.arrayBuffer()).toString('base64'),close(){}}),fetch:async u=>{const p=path.join(root,u.split('?')[0]);return fs.existsSync(p)?new Response(fs.readFileSync(p)):new Response('',{status:404});}});
vm.runInContext(read('data.js'),ctx);vm.runInContext(read('rigs.js'),ctx);const roster=vm.runInContext('ROSTER',ctx),view=win.JAYORigs.lineup(host());


function pt(m,k,p){return [0,1,2].map(i=>m[k*16+i]*p[0]+m[k*16+4+i]*p[1]+m[k*16+8+i]*p[2]+m[k*16+12+i]);}
function bindp(model,k){const b=model.ibm.slice(k*16,k*16+16);return [0,1,2].map(i=>-(b[i*4]*b[12]+b[i*4+1]*b[13]+b[i*4+2]*b[14]));}
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function grip(model,b){let a=pt(b,13,bindp(model,13)),l=pt(b,9,bindp(model,9)),axis=[0,1,2].map(i=>b[13*16+i]*model.ibm[13*16+1]+b[13*16+i+4]*model.ibm[13*16+5]+b[13*16+i+8]*model.ibm[13*16+9]); // overwritten by actual world grip vector below
const r=model.ibm.slice(13*16,14*16);const y=[r[1],r[5],r[9]];axis=[0,1,2].map(i=>b[13*16+i]*y[0]+b[13*16+i+4]*y[1]+b[13*16+i+8]*y[2]);let d=l.map((x,i)=>x-a[i]),along=d.reduce((s,x,i)=>s+x*axis[i],0);return {gap:Math.hypot(...d.map((x,i)=>x-along*axis[i])),spacing:Math.hypot(...d),along};}

const carriers={
 'men-cricket-virat-kohli':['bat','hand.R',.35,.55],
 'men-tennis-carlos-alcaraz':['racket','hand.R',.60,.85],
 'men-tennis-rafael-nadal':['racket','hand.L',.55,.80],
 'women-tennis-coco-gauff':['racket','hand.R',.60,.85],
 'men-baseball-shohei-ohtani':['bat','hand.L',.30,.50]
};
function array(a){const b=Buffer.from(a.buffer.data,'base64'),t=a.type;return t==='FLOAT'||t===5126?new Float32Array(b.buffer,b.byteOffset,b.length/4):t==='UNSIGNED_SHORT'||t===5123?new Uint16Array(b.buffer,b.byteOffset,b.length/2):new Uint8Array(b.buffer,b.byteOffset,b.length);}
(async()=>{let count=0,frames=0,locks=0,anchors=0,maxGap=0,physicalMax=0;for(const a of roster){const m=await view.load(a.id),idle=view.pose(m,m.clips.Idle,.35),ids=m.skin.joints,parents=new Map();m.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));const limb=[];for(let k=0;k<ids.length;k++){const p=ids.indexOf(parents.get(ids[k])),n=m.j.nodes[ids[k]].name;if(p>=0&&/^(forearm|hand|shin|foot)\./.test(n)){const L=dist(bindp(m,p),bindp(m,k));if(L>.03)limb.push([p,k,L,n]);}}
 const featured={'men-cricket-jasprit-bumrah':['Bumrah_Win','Bumrah_Fist_Pump'],'men-gridiron-odell-beckham-jr':['OBJ_Win','OBJ_Flex'],'men-baseball-aaron-judge':['Judge_Win'],'men-baseball-mookie-betts':['Betts_Win']}[a.id];
 if(featured){const seen=[];for(const name of featured){const c=m.clips[name];assert(c?.featuredWin,a.id+' missing deliberate victory choreography');const zero=view.pose(m,c,0),peak=view.pose(m,c,c.duration*.55),diff=peak.reduce((n,p,i)=>n+dist(p.rotation,zero[i].rotation),0);assert(diff>.3,a.id+' static victory');if(m.hasBat)assert(!peak.jayoDualGrip,a.id+' celebration left hand must release bat');seen.push(peak.map(p=>p.rotation));}if(seen.length>1)assert(seen[0].some((p,i)=>dist(p,seen[1][i])>.1),a.id+' duplicate victory pose');}
 const check=carriers[a.id];if(check){const [key,bone,lo,hi]=check,contact=view.meshContact(m,key);assert.equal(contact[0],bone,a.id+' handedness');const j=m.skin.joints.findIndex(i=>m.j.nodes[i].name===bone),p=m.primitives[0].vao.attrs,pos=array(p[0]),joints=array(p[2]),weights=array(p[3]),max=p[3].type===5123||p[3].type==='UNSIGNED_SHORT'?65535:p[3].type===5121||p[3].type==='UNSIGNED_BYTE'?255:1;let mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity],N=0;
 for(let i=0;i<pos.length/3;i++){let w=0;for(let k=0;k<4;k++)if(joints[i*4+k]===j)w+=weights[i*4+k]/max;if(w<.9||pos[i*3+1]<=lo||pos[i*3+1]>=hi)continue;N++;for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],pos[i*3+k]);mx[k]=Math.max(mx[k],pos[i*3+k]);}}
 assert(N>100,a.id+' contact samples');for(let k=0;k<3;k++)assert(Math.abs(contact[1][k]-(mn[k]+mx[k])*.5)<.001,a.id+' contact outside fitted equipment center');anchors++;}
 for(const [name,c] of Object.entries(m.clips)){if(c.part||!c.duration)continue;for(let f=0;f<=8;f++){const v=view.pose(m,c,c.duration*f/8),b=view.skeleton(m,v);assert(b.every(Number.isFinite),a.id+' '+name+' invalid skeleton');frames++;for(const [p,k,L,n] of limb){const q=dist(pt(b,p,bindp(m,p)),pt(b,k,bindp(m,k)))/L;physicalMax=Math.max(physicalMax,q);assert(q<1.025&&q>.975,a.id+' '+name+' '+n+' length '+q);}if(v.jayoDualGrip===true||v.jayoDualGrip===1){for(const w of [0,.25,.5,.75,1]){const mix=view.blendPose(idle,v,w),bb=view.skeleton(m,mix),g=grip(m,bb);assert.equal(Number(mix.jayoDualGrip),1,a.id+' lost dual grip');assert(g.gap<.002,a.id+' '+name+' grip gap '+g.gap);maxGap=Math.max(maxGap,g.gap);locks++;}}}}
 if(m.j.extras?.jayoGripLateralAxes){const release=view.pose(m,m.clips.Head_Clutch,m.clips.Head_Clutch.duration*.5);assert(!release.jayoDualGrip,a.id+' injury hand must be free');const mid=view.blendPose(idle,release,.5);assert(Math.abs(mid.jayoDualGrip-.5)<1e-6,a.id+' smooth one-hand transition');}
 count++;view.drop(a.id);console.log('RIG',a.id,'PASS');}
 assert.equal(count,26);assert.equal(anchors,5);assert(locks>1000);console.log('RIG CONTACT PASS:',count,'athletes;',frames,'animation samples;',locks,'locked transition samples; max lateral grip error',maxGap.toFixed(6),';',anchors,'mesh-fitted equipment points; max physical joint length ratio',physicalMax.toFixed(6));})().catch(e=>{console.error(e);process.exit(1)});
