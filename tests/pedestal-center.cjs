'use strict';
// Opponent screen: every fighter's boots are centered on the pedestal and stay there through the idle loop and the slow turn.
// Measured on the visible boots, not the ankles: Kohli's left boot points outward.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const hook='return {set,play,reset,camera,';let src=read('rigs.js');assert.equal(src.split(hook).length,2);
src=src.replace('primitives.push({vao,','primitives.push({raw:["POSITION","JOINTS_0","WEIGHTS_0"].map(k=>acc(prim.attributes[k])),vao,');assert(src.includes('raw:['));src=src.replace(hook,'(window.__rig??={})[side]={pose,skeleton,model:()=>active};'+hook);
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0},{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
const host=()=>({dataset:{},append(){},querySelector:()=>null,getAttribute:()=>'',classList:{add(){},remove(){},contains:()=>false},style:{setProperty(){}}}),hosts={p:host(),e:host()};
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,getElementById:()=>null,createElement:()=>({clientWidth:260,clientHeight:360,setAttribute(){},getContext:()=>gl,style:{},toDataURL:()=>''})};
const win={JAYOSportMotion:require(path.join(root,'sport-motion.js'))};
const ctx=vm.createContext({window:win,document,performance:{now:()=>0},requestAnimationFrame(){},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,Uint16Array,Int8Array,Int16Array,Uint32Array,Float32Array,ArrayBuffer,Response,DecompressionStream,setTimeout,console:{...console,warn:m=>{throw Error(m);}},createImageBitmap:async()=>({close(){}}),fetch:async u=>new Response(fs.readFileSync(path.join(root,u.split('?')[0])))});
vm.runInContext(read('data.js'),ctx);vm.runInContext(src,ctx);
// Every fighter on the opponent screen, with the stance select.js gives them.
const sel=read('select.js'),VIRAT='men-cricket-virat-kohli',STAND=vm.runInNewContext('('+sel.match(/const STAND=(\{[\s\S]*?\n \});/)[1]+')',{VIRAT,HAALAND:'men-soccer-erling-haaland'}),cards=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
assert(sel.includes('center:model?STAND[id].feet:null'),'the screen uses the stance');
(async()=>{assert(cards.length>=3,'cards found');
 for(const id of cards){const {az,feet}=STAND[id]||{};assert(feet,id+' has no place on the pedestal');
  await win.JAYORigs.set('e',id);const r=win.__rig.e,m=r.model(),names=m.skin.joints.map(j=>m.j.nodes[j].name);let worst=0,reach=0;
  for(let f=0;f<8;f++){const B=r.skeleton(m,r.pose(m,m.clips.Idle,f/8*m.clips.Idle.duration)),boots=[];
   for(const {raw:[P,J,W]} of m.primitives)for(let k=0;k<P[0].length/3;k++){let x=0,z=0,s=0,best=0,bone=0;
    for(let c=0;c<4;c++){const w=W[0][k*4+c],j=J[0][k*4+c],b=j*16,q=k*3;if(!w)continue;if(w>best){best=w;bone=j;}s+=w;x+=w*(B[b]*P[0][q]+B[b+4]*P[0][q+1]+B[b+8]*P[0][q+2]+B[b+12]);z+=w*(B[b+2]*P[0][q]+B[b+6]*P[0][q+1]+B[b+10]*P[0][q+2]+B[b+14]);}
    if(/^foot/.test(names[bone]))boots.push([x/s-feet[0],z/s-feet[2]]);}
   assert(boots.length>100,'boots found');
   const mid=(a,g)=>{let lo=9,hi=-9;for(const p of boots){const v=g(p,Math.cos(a),Math.sin(a));lo=Math.min(lo,v);hi=Math.max(hi,v);}return (lo+hi)/2;};
   const raw=[mid(az,([x,z],c,s)=>x*c-z*s),mid(az,([x,z],c,s)=>x*s+z*c)];
   if(!f&&process.env.PRINT)console.log(id,'feet',(feet[0]+raw[0]*Math.cos(az)+raw[1]*Math.sin(az)).toFixed(3),(feet[2]-raw[0]*Math.sin(az)+raw[1]*Math.cos(az)).toFixed(3));
   for(const a of [az-.05,az,az+.05])worst=Math.max(worst,Math.abs(mid(a,([x,z],c,s)=>x*c-z*s)));worst=Math.max(worst,Math.abs(raw[1]));
   for(const p of boots)reach=Math.max(reach,Math.hypot(...p));}
  console.log(id.split('-').pop().padEnd(11),'boots off center by at most',worst.toFixed(3),'· furthest point of a boot',reach.toFixed(2));
  assert(worst<.03,id+' is '+worst.toFixed(2)+' off the middle of the pedestal');}
 console.log('Pedestals: '+cards.length+' fighters centered');
})().catch(e=>{console.error(e);process.exit(1);});
