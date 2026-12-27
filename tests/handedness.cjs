'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),S=require(path.join(root,'sport-motion.js'));
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
assert.equal(new Set(R.map(a=>a.id)).size,R.length);
const soccer=R.filter(a=>a.sport==='soccer'),cricket=R.filter(a=>a.sport==='cricket'),HAND={tennis:'playingHand',basketball:'shootingHand',nfl:'strongHand',baseball:'throwingHand'};
for(const a of R)assert(['soccer','cricket'].includes(a.sport)||HAND[a.sport],a.sport+' has no handedness check');
// data.js gives no source for these hands. Each was looked up on 2026-12-27; once one turns up, put it in data.js and take the line off here.
const UNSOURCED=new Map([
 ['men-gridiron-saquon-barkley',['right',null]], // no source found
 ['men-gridiron-tom-brady',['right','https://aws.pro-football-reference.com/players/B/BradTo00/fantasy/2008']],
 ['men-baseball-shohei-ohtani',['right','https://www.baseball-reference.com/bullpen/Shohei_Ohtani']], // bats left, throws right
]);
for(const [id,[hand]] of UNSOURCED){const a=R.find(x=>x.id===id);if(a)assert.equal(a[HAND[a.sport]],hand,a.name+' uses the wrong hand');}
assert.equal(R.find(a=>a.id==='men-baseball-shohei-ohtani')?.battingHand,'left');
assert.equal(soccer.length,22);assert.equal(cricket.length,20);
const count=(rows,key,value)=>rows.filter(a=>a[key]===value).length;
assert.deepEqual(['left','right','both'].map(v=>count(soccer,'dominantFoot',v)),[3,18,1]);
assert.deepEqual(['left','right'].map(v=>count(cricket,'battingHand',v)),[5,15]);
assert.deepEqual(['left','right','unknown'].map(v=>count(cricket,'bowlingArm',v)),[3,16,1]);
let modes=0;
const {dominantFoot,footSource,battingHand,bowlingArm,battingSource,bowlingSource,handednessVerifiedOn}=R[0];
for(const a of R){
 if(!UNSOURCED.has(a.id))assert.match(a.handednessVerifiedOn,/^\d{4}-\d{2}-\d{2}$/);
 for(const k of a.sport==='soccer'?['footSource']:HAND[a.sport]?(UNSOURCED.has(a.id)?[]:['handSource']):['battingSource','bowlingSource'])assert.match(a[k],/^https:\/\//);
 if(a.sport==='soccer'){assert(['left','right','both','unknown'].includes(a.dominantFoot));assert(!('battingHand' in a));}
 else if(HAND[a.sport])assert(['left','right'].includes(a[HAND[a.sport]])&&!('dominantFoot' in a)&&(a.sport==='baseball'?['left','right'].includes(a.battingHand):!('battingHand' in a)));
 else{assert(['left','right','unknown'].includes(a.battingHand)&&['left','right','unknown'].includes(a.bowlingArm));assert(!('dominantFoot' in a));}
 const base={...a};for(const k of ['dominantFoot','footSource','battingHand','bowlingArm','battingSource','bowlingSource','handednessVerifiedOn','playingHand','shootingHand','strongHand','throwingHand','backhand','slice','handSource'])delete base[k];
 for(const [size,rules] of [[1,'rotation'],[3,'elimination'],[3,'rotation']]){
  const profile=x=>T.profileAthlete({...x,rating:8,battleSize:size,battleRules:rules,depth:'mid'});
  const before=profile(base),after=profile(a);assert.deepEqual(T.buildMoves(after,M),T.buildMoves(before,M));
  for(const k of ['rating','attack','agility','block','volley','catching'])assert.equal(after[k],before[k]);
  modes++;
 }
}
const who=name=>R.find(a=>a.name===name);
assert.equal(S.preferredSide(who('Erling Haaland')),'left');assert.equal(S.preferredSide(who('Khadija Shaw')),null);
assert.equal(S.preferredSide(who('Virat Kohli')),'right');
assert.equal(S.preferredSide(who('Deepti Sharma')),'left');assert.equal(S.preferredSide(who('Deepti Sharma'),'bowl'),'right');
assert.equal(S.preferredSide(who('Sophie Ecclestone')),'right');assert.equal(S.preferredSide(who('Sophie Ecclestone'),'bowl'),'left');
assert.equal(S.preferredSide(who('Jos Buttler'),'bowl'),null);
for(const a of R)for(const name of S.library(a.sport).map(s=>s.name))assert.equal(S.mirrorSoccer(a,name),a.sport==='soccer'&&a.dominantFoot==='left'&&S.footMotion(name));
for(const name of ['Idle','Limp','Arm_Grab','Rocket_Header','Soccer_Header_Windup','Knockdown','Sidestep_Dodge','Head_Clutch'])assert.equal(S.mirrorSoccer(who('Erling Haaland'),name),false);
const nodes=[{name:'pelvis'},{name:'foot.L'},{name:'foot.R'}],v=[{translation:[.0,1,0],rotation:[0,0,0,1],scale:[1,1,1]},{translation:[.2,.3,.4],rotation:[.1,.2,.3,.9],scale:[1,1,1]},{translation:[-.3,.8,1.4],rotation:[.2,.4,.1,.8],scale:[1,1,1]}];
const mirrored=S.mirrorPose(nodes,v);assert.deepEqual(mirrored[1].translation,[.3,.8,1.4]);assert.deepEqual(mirrored[1].rotation,[.2,-.4,-.1,.8]);
const r=read('rigs.js'),h=read('index.html');
assert(h.indexOf('data.js?v=')>0&&h.indexOf('data.js?v=')<h.indexOf('rigs.js?v='));
assert(r.includes("item=['foot.L',[-item[1][0],item[1][1],item[1][2]]]"));
assert(r.includes('if(mirrorClip(model,clip)&&model.mirrorMap)'));assert(read('app.js').includes('JAYOSportMotion?.label(a)'));
console.log('PASS handedness: '+R.filter(a=>!UNSOURCED.has(a.id)).length+' sourced athletes, '+R.filter(a=>UNSOURCED.has(a.id)).length+' without a source in the data, '+modes+' mode/profile parity checks, separate batting/bowling hands, correct side mapping and contact anchor, injury actions excluded.');
