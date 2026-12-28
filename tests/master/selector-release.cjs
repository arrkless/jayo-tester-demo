'use strict';
// Behavioral equivalent of the old "no incompatible retargeted idle/intro"
// check, updated for the approved, once-per-selection winning animation.
// The test executes the selector's actual functions rather than matching source
// strings that used to prohibit *all* animation on retargeted meshes.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const plain=v=>JSON.parse(JSON.stringify(v));
module.exports=function selectorRelease(root){
 const src=fs.readFileSync(path.join(root,'select.js'),'utf8');
 const start=src.indexOf(' const EASE='),end=src.indexOf('\n\n function paint',start);
 assert(start>=0&&end>start,'selector animation functions missing');
 const id='men-soccer-erling-haaland',other='men-soccer-lionel-messi',tiger='men-golf-tiger-woods';
 const clone=n=>({translation:[...(n.translation||[0,0,0])],rotation:[...(n.rotation||[0,0,0,1])],scale:[...(n.scale||[1,1,1])]});
 const nodes=[{name:'upper_arm.L',translation:[1,2,3],rotation:[0,0,0,1]}, {name:'golf_club',translation:[4,5,6],rotation:[0,0,0,1]}];
 const model={athlete:{id},j:{extras:{jayoRetarget:true},nodes},clips:{Idle:{name:'Idle',duration:1},Victory:{name:'Victory',duration:1.2},OwnWin:{name:'OwnWin',duration:1.2}}};
 const calls=[],blends=[],ctx=vm.createContext({greeted:null,picked:id,lift:{[id]:0,[other]:1,[tiger]:1},calm:{matches:false},window:{JAYOSportMotion:{win:()=>({name:'OwnWin'})}},view:{
  pose(m,clip,t){assert(clip,'unknown clip');calls.push([clip.name,t]);return m.j.nodes.map(n=>{const p=clone(n);p.translation[0]+=t;return p;});},
  blendPose(a,b,w){blends.push({a:plain(a),b:plain(b),w});return b;}
 }});
 vm.runInContext(src.slice(start,end)+';globalThis.api={greet,introNow,standing,winClip};',ctx);
 const {greet,introNow,standing,winClip}=ctx.api,rest=nodes.map(clone);
 assert.deepEqual(plain(standing(model,id,0.5,null)),rest,'retargeted idle must preserve the bind pose');
 assert.equal(calls.length,0,'retargeted neutral must not use incompatible procedural idle');
 const idle=standing(model,id,0.5,null);idle[0].translation[0]=99;assert.equal(nodes[0].translation[0],1,'selector must not mutate the rig');
 assert.equal(winClip(model),'OwnWin');delete model.clips.OwnWin;assert.equal(winClip(model),'Victory');model.clips.OwnWin={name:'OwnWin',duration:1.2};
 greet(id);assert.equal(introNow(id,model,0),null,'wait until the card settles');ctx.lift[id]=1;introNow(id,model,100);
 const mix=introNow(id,model,200);assert(mix&&mix.clip==='OwnWin'&&mix.w>0&&mix.flash>0,'selected athlete must animate and flash');
 standing(model,id,.5,mix);assert.deepEqual(blends.at(-1).a,rest);assert.equal(calls.at(-1)[0],'OwnWin');assert.equal(blends.at(-1).w,mix.w);
 for(let t=300;t<=2000;t+=100)introNow(id,model,t);
 assert.equal(introNow(id,model,2100),null,'one-shot celebration must settle to neutral');assert.equal(introNow(id,model,5000),null,'must not automatically replay');
 ctx.calm.matches=true;greet(other);assert.equal(introNow(other,model,5100),null,'reduced motion skips celebration');ctx.calm.matches=false;
 ctx.picked=id;greet(other);assert.equal(introNow(other,model,5200),null,'discard queued celebration for deselected card');ctx.picked=other;assert.equal(introNow(other,model,5300),null,'cancelled card must not replay a stale queued animation');
 if(src.includes('const TIGER_STAND=')){
  const golf={...model,athlete:{id:tiger},j:{extras:{jayoGolf:true,jayoRetarget:true},nodes}};
  const neutral=standing(golf,tiger,.5,null);assert.notDeepEqual(plain(neutral[0].rotation),rest[0].rotation,'Tiger uses upright selection pose');
  assert.deepEqual(plain(neutral[1]),rest[1],'Tiger club retains its attachment');
  const moving=standing(golf,tiger,.5,{clip:'OwnWin',time:.5,w:1});
  assert.deepEqual(plain(moving[1]),rest[1],'club attachment remains unchanged during celebration');
  assert(moving[0].rotation.every(Number.isFinite));
 }
 console.log('PASS neutral retarget pose, selection victory/fallback, spotlight, one-shot, cancellation, reduced-motion'+(src.includes('const TIGER_STAND=')?', Tiger upright pose/club':''));
};
if(require.main===module)module.exports(path.resolve(process.argv[2]));
