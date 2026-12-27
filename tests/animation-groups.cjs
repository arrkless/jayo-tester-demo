'use strict';
// Every animation of every playable fighter, on the real packed models, belongs to a group: everyone, sport, position or athlete.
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
const M=win.JAYOSportMotion;vm.runInContext(read('animation-groups.js'),ctx);const G=win.JAYOAnimationGroups,roster=vm.runInContext('ROSTER',ctx),app=read('app.js');
const cards=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]),PLAYABLE=cards;
(async()=>{
 for(const a of roster){assert(G.sportOf(a),a.name+': add the sport '+a.sport+' to animation-groups.js');if(Object.keys(G.sportOf(a).positions).length)assert(G.positionOf(a),a.name+': no position in animation-groups.js has the role '+a.role);}
 for(const id of Object.keys(G.athletes))for(const slot of Object.keys(G.athletes[id].own))assert(G.slots[slot]&&!['intro','win','lead'].includes(slot),id+': '+slot+' is not a slot to fill in here');
 // The moves as the battle looks them up.
 const from=app.indexOf('const pilotMoves='),to=app.indexOf('const regionalChoreo='),battleClip=new Function('window','KEEPER','DEFENDER',app.slice(from,to)+'return moveClip;')(win,'men-soccer-gianluigi-donnarumma','men-soccer-virgil-van-dijk');
 for(const id of PLAYABLE){
  const a=roster.find(x=>x.id===id);assert(a,id);await win.JAYORigs.set('e',id);const clips=Object.keys(win.__rig.e.model().clips),{groups,other}=G.sorted(a,clips);
  // Left over means another sport's; anything else has been forgotten.
  const elsewhere=new Set(Object.values(G.sports).filter(s=>s!==G.sportOf(a)).flatMap(s=>s.clips)),lost=other.filter(c=>!elsewhere.has(c));
  assert.equal(lost.length,0,a.name+': not in any group: '+lost.join(', ')+'. Add them to animation-groups.js.');
  for(const l of G.layers(a)){for(const c of l.clips)assert(clips.includes(c),a.name+' has no '+c+', listed under '+l.label);for(const [move,mine] of Object.entries(l.moves||{})){const c=G.moveClip(a,move)||mine; // a fighter's own version of a shared move wins
   assert(l.clips.includes(c)||G.groupOf(a,c),move+' plays '+c+', which is in no group');for(const ultimate of [false,true])assert.equal(battleClip({name:move,type:'Attack',ultimate},a),c,a.name+': '+move+' in battle');}}
  assert.equal(groups.reduce((n,g)=>n+g.clips.length,other.length),clips.length);
  console.log(a.name+(G.isTop(a)?' (top)':''),clips.length+':',groups.map(g=>g.label+' '+g.clips.length).join(', ')+', left over '+other.length);
  const need=G.missing(a);if(need.length)console.log('   still to make: '+need.map(s=>G.slots[s]).join(', '));
 }
 // Sharing: a new goalkeeper gets the goalkeeper moves but nothing of Donnarumma's own; a midfielder gets neither.
 const hampton=roster.find(a=>a.name==='Hannah Hampton'),mid=roster.find(a=>a.role==='Midfielder');
 assert.equal(G.moveClip(hampton,'Power Punt'),'Power_Punt');assert.equal(G.moveClip(hampton,'Golden Glove'),null);assert.equal(G.moveClip(mid,'Power Punt'),null);
 // A tight end is a type of wide receiver.
 const levels=role=>G.layers({id:'x',name:'New',sport:'football',role}).map(l=>l.label);
 assert.deepEqual([...levels('TE')],['Everyone','NFL','Wide receiver','Tight end','New']);assert.deepEqual([...levels('WR')],['Everyone','NFL','Wide receiver','New']);
 const wr=G.sports.football.positions.receiver.clips,te=G.sports.football.positions.tightEnd.clips,test=(list,c,run)=>{list.push(c);try{run();}finally{list.pop();}},who=role=>({id:'x',sport:'football',role});
 test(wr,'T_Catch',()=>{assert(G.groupOf(who('TE'),'T_Catch'));assert(!G.groupOf(who('RB'),'T_Catch'));});test(te,'T_Block',()=>{assert.equal(G.groupOf(who('TE'),'T_Block').label,'Tight end');assert(!G.groupOf(who('WR'),'T_Block'));});
 for(const [sport,roles] of [['basketball',['Guard','Wing','Big Man']],['football',['QB','RB','WR','TE','OL','DL','LB','DB','K']]])for(const role of roles)assert(G.positionOf({sport,role}),sport+' '+role);
 console.log('Animation groups: '+PLAYABLE.length+' fighters, nothing ungrouped; '+roster.length+' athletes have a sport and position');
})().catch(e=>{console.error(e);process.exit(1);});
