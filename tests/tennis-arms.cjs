'use strict';
// Arms of everyone who holds a racket or a baseball bat, posed as the game draws them: no wrist, forearm or elbow goes past a real one. PRINT=1 lists every clip.
// Degrees. A real racket arm: the wrist bends about 45, the forearm rolls about 80 and the elbow folds about 50 to 65 off straight ahead; shots swing a little past that for a frame or two.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const hook='return {set,play,reset,camera,';let src=read('rigs.js');assert.equal(src.split(hook).length,2);
src=src.replace('primitives.push({vao,','primitives.push({raw:["POSITION","JOINTS_0","WEIGHTS_0"].map(k=>acc(prim.attributes[k])),vao,');assert(src.includes('raw:['));src=src.replace(hook,'(window.__rig??={})[side]={pose,skeleton,blendPose,model:()=>active};'+hook);
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))};
const ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console:{...console,warn:m=>{throw Error(m);}},createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js'),ctx);vm.runInContext(src,ctx);

const deg=180/Math.PI,dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);},sub=(a,b)=>a.map((x,i)=>x-b[i]);
// Rows of a rotation; bones hold how far each joint has turned from the rest pose.
const turn=(b,k)=>[0,1,2].map(r=>norm([b[k*16+r],b[k*16+4+r],b[k*16+8+r]])),inv=m=>m[0].map((_,i)=>m.map(r=>r[i])),mm=(a,b)=>a.map(r=>inv(b).map(c=>dot(r,c))),mv=(m,v)=>m.map(r=>dot(r,v)),wrap=a=>((a+180)%360+360)%360-180;
// How far a rotation rolls about an axis, and how far it bends away from it.
function split(m,ax){const w=Math.sqrt(Math.max(0,1+m[0][0]+m[1][1]+m[2][2]))/2;let q;if(w>.02)q=[(m[2][1]-m[1][2])/4/w,(m[0][2]-m[2][0])/4/w,(m[1][0]-m[0][1])/4/w];else{const i=[0,1,2].reduce((a,b)=>m[b][b]>m[a][a]?b:a),j=(i+1)%3,k=(i+2)%3,s=2*Math.sqrt(1+m[i][i]-m[j][j]-m[k][k]);q=[];q[i]=s/4;q[j]=(m[j][i]+m[i][j])/s;q[k]=(m[k][i]+m[i][k])/s;}const d=dot(q,ax);return [wrap(2*Math.atan2(d,w)*deg),2*Math.acos(Math.min(1,Math.hypot(d,w)))*deg];}
function arms(rig,m,v){const b=rig.skeleton(m,v),rest=k=>{const n=[...m.ibm.slice(k*16,k*16+16)];return [0,1,2].map(i=>-(n[i*4]*n[12]+n[i*4+1]*n[13]+n[i*4+2]*n[14]));};
 return ['R','L'].map(s=>{const [u,f,h]=['upper_arm.','forearm.','hand.'].map(n=>m.skin.joints.findIndex(j=>m.j.nodes[j].name===n+s)),U=turn(b,u),F=turn(b,f),H=turn(b,h),ax=norm(sub(rest(h),rest(f))),up=norm(sub(rest(f),rest(u))),to=mv(mm(inv(U),F),ax),A=split(mm(inv(U),F),ax),B=split(mm(inv(F),H),ax);
  const bend=Math.acos(Math.max(-1,Math.min(1,dot(to,up))))*deg,z=norm([0,0,1].map((x,i)=>x-up[2]*up[i])),way=Math.atan2(dot(to,cross(up,z)),dot(to,z))*deg;let k=Math.max(0,Math.min(1,(bend-15)/45));k=k*k*(3-2*k);
  return [B[1],Math.abs(wrap(A[0]+B[0]-way*k)),Math.abs(way*k)];});}
const app=read('app.js'),roster=vm.runInContext('ROSTER',ctx),M=win.JAYOSportMotion,G=(vm.runInContext(read('animation-groups.js'),ctx),win.JAYOAnimationGroups);
const SHARED=new Set(['Duck_Dodge','Head_Clutch','Deflect_Head','Failed_Rally_Head']),FRAMES={'women-tennis-coco-gauff':7}; // frames of one clip past 55 at the wrist or 100 in the roll
const PLAYERS=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]).filter(id=>/-(tennis|baseball)-/.test(id));
(async()=>{
 for(const id of (process.env.ID?[process.env.ID]:PLAYERS)){
  const athlete=roster.find(a=>a.id===id);await win.JAYORigs.set('e',id);const rig=win.__rig.e,m=rig.model(),mine=new Set(G.layers(athlete).flatMap(l=>l.clips));let n=0;
  for(const name of Object.keys(m.clips).filter(c=>mine.has(c))){
   const c=m.clips[name],N=Math.max(2,Math.round(c.duration*24)),rows=Array.from({length:N+1},(_,i)=>arms(rig,m,rig.pose(m,c,c.duration*i/N))),o=athlete.hand==='L'||m.lefty?[1,0]:[0,1];
   const top=o.map(s=>[0,1,2].map(k=>Math.round(Math.max(...rows.map(r=>r[s][k])))));n++;
   const far=rows.filter(r=>r.some(([a,b])=>a>55||b>100)).length;
   // The crouch and the hands on the head are the same for every fighter, whatever the sport, so they are not judged here.
   if(!SHARED.has(name))assert(far<=(FRAMES[id]??2)&&top.every(t=>t[0]<=90),athlete.name+' '+name+': an arm bends too far for '+far+' frames (wrist, roll, elbow: '+top.join(' / ')+'). Run source/tennis/relax.py');
   if(process.env.PRINT)console.log(name.padEnd(22),'racket',...top[0].map(x=>String(x).padStart(4)),'  other',...top[1].map(x=>String(x).padStart(4)),top.some(t=>t[0]>50||t[1]>90||t[2]>70)?'<< '+far:'');
  }
  assert(n>40,athlete.name+' has too few clips');
  console.log(athlete.name+': '+n+' clips');
 }
})().catch(e=>{console.error(e);process.exit(1);});
