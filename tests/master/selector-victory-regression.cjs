'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'web-demo/choose-opponent/dist'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const data=read('data.js'),sel=read('select.js');
let captured=[];const gl=new Proxy({bufferData:(target,arr)=>{if(ArrayBuffer.isView(arr))captured.push(arr)},getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))},rctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console,createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(data+';window.roster=ROSTER;',rctx);vm.runInContext(read('rigs.js'),rctx);

(async()=>{
 const view=win.JAYORigs.lineup(host());rctx.view=view;
 const a=sel.indexOf(' const STAND='),b=sel.indexOf(' let arena=',a);vm.runInContext("const HAALAND='men-soccer-erling-haaland',VIRAT='men-cricket-virat-kohli';"+sel.slice(a,b)+';window.STAND=STAND;',rctx);
 const start=sel.indexOf(' const EASE='),end=sel.indexOf('\n\n function paint',start);assert(start>=0&&end>start);vm.runInContext(sel.slice(start,end)+';window.standing=standing;',rctx);
 const reaches={};for(const athlete of win.roster){
  captured=[];const m=await view.load(athlete.id);const id=athlete.id,spec=win.JAYOSportMotion.win(athlete),name=spec&&m.clips[spec.name]?spec.name:'Victory',clip=m.clips[name];assert(clip&&clip.duration>0,id);
  const {az,feet,reach}=win.STAND[id],c=Math.cos(az),s=Math.sin(az),el=.085,ce=Math.cos(el),se=Math.sin(el);
  const geom=m.primitives.map(prim=>{let n=prim.vertexCount;return {pos:captured.find(a=>a instanceof Float32Array&&a.length===n*3),j:captured.find(a=>a instanceof Uint8Array&&a.length===n*4),w:captured.find(a=>(a instanceof Uint16Array||a instanceof Float32Array)&&a.length===n*4),n,tri:captured.find(a=>a instanceof Uint32Array&&a.length===prim.count)}});
  let bounds=[0,0,0],maxEdge=0,changing=false;
  const b0=view.skeleton(m,win.standing(m,id,0,null));
  for(let f=0;f<=12;f++){
   const t=clip.duration*f/12,B=view.skeleton(m,win.standing(m,id,0,{clip:name,time:t,w:1}));assert(B.every(Number.isFinite),id+' nonfinite '+t);if(f>0&&Array.from(B).some((v,i)=>Math.abs(v-b0[i])>.025))changing=true;
   for(const {pos,j,w,n,tri} of geom){assert(pos&&j&&w,id+' missing GPU data');const div=w instanceof Uint16Array?65535:1;const P=new Float32Array(n*3);
    for(let i=0;i<n;i++){let x=0,y=0,z=0;for(let k=0;k<4;k++){const q=w[i*4+k]/div;if(!q)continue;const o=j[i*4+k]*16,a=pos[i*3],b=pos[i*3+1],c=pos[i*3+2];x+=q*(B[o]*a+B[o+4]*b+B[o+8]*c+B[o+12]);y+=q*(B[o+1]*a+B[o+5]*b+B[o+9]*c+B[o+13]);z+=q*(B[o+2]*a+B[o+6]*b+B[o+10]*c+B[o+14]);}
     P.set([x,y,z],i*3);x-=feet[0];z-=feet[2];y-=feet[1];const cx=c*x-s*z,cz=s*x+c*z,cy=ce*y-se*cz,depth=se*y+ce*cz,scale=15/(15-depth);bounds[0]=Math.max(bounds[0],-cx*scale);bounds[1]=Math.max(bounds[1],cx*scale);bounds[2]=Math.max(bounds[2],cy*scale);
    }
    if(tri)for(let k=0;k<tri.length;k+=3){let i=tri[k]*3,j=tri[k+1]*3;const old=Math.hypot(pos[i]-pos[j],pos[i+1]-pos[j+1],pos[i+2]-pos[j+2]);const now=Math.hypot(P[i]-P[j],P[i+1]-P[j+1],P[i+2]-P[j+2]);if(old>.001)maxEdge=Math.max(maxEdge,now-old);}
   }
  }
  assert(changing,id+' victory does not animate');
  reaches[id]=bounds.map((v,i)=>Math.ceil((Math.max(v,reach[i])+.12)*100)/100);
  console.log(id,name,clip.duration,'reach',reaches[id],'edge extension',maxEdge.toFixed(4));view.drop(id);
 }
 console.log('PASS all victory clips animate and all sampled skinned vertices finite.');
})().catch(e=>{console.error(e);process.exitCode=1});

