'use strict';
// The three celebration moments: before a signature attack on perfect timing, after it when it lands, and after a win.
// One is picked at random from the fighter's own. The ones before and after the same signature are never the same.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main')),read=f=>fs.readFileSync(path.join(root,f),'utf8'),app=read('app.js');
const M=require(path.join(root,'sport-motion.js')),ids=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
const names=(a,m)=>M.celebrationsFor(a,m).map(c=>c.name);
// A repeatable random.
const seeded=s=>()=>(s=Math.imul(s^s>>>15,0x2c1b3c6d)+0x9e3779b9|0,(s>>>0)/2**32);
const seen=new Map();
for(const id of ids){const a={id};
 for(const m of M.MOMENTS){assert(names(a,m).length,id+' has nothing for the moment '+m);assert(M.celebration(a,m),id+' '+m);}
 assert(names(a,'win').includes(M.win(a).name),id+' keeps the win celebration they had');
 for(const c of M.allCelebrations(a)){assert(!seen.has(c.name),c.name+' belongs to '+seen.get(c.name)+' already');seen.set(c.name,id);assert(!c.moments||c.moments.every(m=>M.MOMENTS.includes(m)),c.name+' moments');assert(!M.isIntro(c.name),c.name+' is an intro, and those stay separate');}
 const random=seeded(7),got={before:new Set(),after:new Set(),win:new Set()};let last=null,both=0;
 for(let i=0;i<400;i++){
  const before=M.celebration(a,'before',{last,random}),after=M.celebration(a,'after',{not:before.name,last:before.name,random}),win=M.celebration(a,'win',{last:(after||before).name,random});
  assert.notEqual(after?.name,before.name,id+' repeats itself around one signature');got.before.add(before.name);if(after){both++;got.after.add(after.name);}got.win.add(win.name);
  if(names(a,'win').length>1)assert.notEqual(win.name,(after||before).name,id+' has another for the win');last=win.name;}
 const few=M.allCelebrations(a).length<2;assert.equal(both,few?0:400,id+(few?' has one, so it plays in one of the two moments':' always has a different one for after'));
 console.log(id.split('-').pop().padEnd(12),M.MOMENTS.map(m=>m+': '+[...got[m]].join(', ')||'-').join(' | '));
}
{// With three to choose from, all of them turn up everywhere and never twice in a row.
 const a={id:ids[0]},list=M.allCelebrations,three=['A','B','C'];
 const src=read('sport-motion.js').replace(" const celebrations={"," const celebrations={'"+ids[0]+"':["+['B','C'].map(n=>"{name:'"+n+"',duration:3,loop:1}").join()+"],"),box={exports:{}};new Function('module','window',src)(box,undefined);const X=box.exports;
 assert.equal(X.allCelebrations(a).length,3);const random=seeded(3);
 for(const m of X.MOMENTS){const n={};let last=null;for(let i=0;i<3000;i++){const c=X.celebration(a,m,{last,random}).name;assert.notEqual(c,last,'twice in a row');n[c]=(n[c]||0)+1;last=c;}assert.equal(Object.keys(n).length,3);for(const v of Object.values(n))assert(v>850&&v<1150,'evenly: '+JSON.stringify(n));}}
// The battle's own code, with a stand-in clock.
const i=app.indexOf('const lastCelebration='),j=app.indexOf('// He coils and the blade glints');assert(i>0&&j>i);
const battle=(id,{calm=false,ready=true}={})=>{const log=[],f=()=>({athlete:{id}});return {log,...new Function('reduced','window','p','e','playCosmetic','wait','turnToken',app.slice(i,j)+';return {celebrateBefore,celebrateAfter,lastCelebration};')(()=>calm,{JAYOSportMotion:M},f,f,(s,n)=>ready&&(log.push(s+' '+n),true),async ms=>{log.push(ms);},1)};};
const shot=(over={})=>({tracking:{history:[{damage:12,returned:false,caught:false,deflected:false,zone:'direct',...over}]}}),ult={ultimate:true};
(async()=>{
 const played=g=>g.log.filter(x=>typeof x==='string');
 for(const id of ids)for(const side of ['p','e']){
  let g=battle(id);assert.equal(await g.celebrateBefore(side,ult,{quality:'perfect'},1),true);assert.equal(played(g).length,1,'perfect timing celebrates');assert(played(g)[0].startsWith(side+' ')&&played(g)[0].endsWith('_Short'));
  assert.equal(await g.celebrateAfter(side,ult,shot(),1),true);const two=played(g);assert.equal(new Set(two).size,two.length,'before and after differ');assert.equal(two.length,M.allCelebrations({id}).length<2?1:2);
  for(const quality of ['good','poor','early','late',undefined]){g=battle(id);await g.celebrateBefore(side,ult,{quality},1);assert.deepEqual(g.log,[],'only perfect timing');await g.celebrateAfter(side,ult,shot(),1);assert.equal(played(g).length,1,'it landed, so there is one after it');}
  for(const miss of [{damage:0,zone:'miss'},{returned:true},{caught:true,damage:0},{deflected:true}]){g=battle(id);await g.celebrateAfter(side,ult,shot(miss),1);assert.deepEqual(g.log,[],'nobody celebrates '+JSON.stringify(miss));}
 }
 let g=battle(ids[0]);await g.celebrateBefore('p',{},{quality:'perfect'},1);await g.celebrateAfter('p',{},shot(),1);assert.deepEqual(g.log,[],'only signature attacks');
 for(const opts of [{calm:true},{ready:false}]){g=battle(ids[0],opts);await g.celebrateBefore('p',ult,{quality:'perfect'},1);assert.deepEqual(g.log,[],'no waiting for nothing: '+JSON.stringify(opts));}
 g=battle(ids[0]);assert.equal(await g.celebrateBefore('p',ult,{quality:'perfect'},2),false,'a battle that was left stops here');assert.equal(await g.celebrateAfter('p',ult,shot(),2),false);
 // The one played before a signature does not carry over to the next one.
 g=battle(ids[0]);await g.celebrateBefore('p',ult,{quality:'perfect'},1);await g.celebrateBefore('p',ult,{quality:'good'},1);await g.celebrateAfter('p',ult,shot(),1);assert.equal(played(g).length,2);
 // It is over before the engine's clock starts, comes before the other lead-ins, and a knockout goes straight to the win.
 const at=s=>{const k=app.indexOf(s);assert(k>0,s);return k;},ex=at('async function animateTrackingExchange(');
 assert(at('await celebrateBefore(')>ex&&at('await celebrateBefore(')<at('await meteorCamera(')&&at('await celebrateBefore(')<app.indexOf('await animateTrackingContact(shot,sender',ex));
 assert(app.includes("if(target.hp>0&&actor.hp>0&&!await celebrateAfter(side,move,result,token))return false;"));
 assert(app.includes("celebration(fighter.athlete,'win',{last:lastCelebration[side]})"),'win presentation must choose from the same fighter-specific pool');
 console.log('Celebrations: '+ids.length+' fighters, '+seen.size+' celebrations, three moments each');
})().catch(e=>{console.error(e);process.exit(1);});
