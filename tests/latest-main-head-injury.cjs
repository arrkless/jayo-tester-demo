'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2],'latest-main'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M,P}=Function(['data.js','turn.js','probability.js'].map(read).join('\n')+';return {T:TurnEngine,R:ROSTER,M:MOVES,P:JAYOProbability}')();
const I=require(path.join(root,'injury-ui.js')),C=require(path.join(root,'combat-assist.js'));
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const make=(a,size=1)=>{let athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:8,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
const pair=(a,b,size=1)=>{const f=make(a,size),g=make(b,size);T.startMovement([f,g]);return [f,g];};
let checks=0;
for(const a of R){
 const [f,g]=pair(a,R.find(x=>x!==a)),original=JSON.stringify(a),moves=f.moves.map(m=>({...m})),move=f.moves.find(m=>m.type==='Attack'),ultimate=f.moves.find(m=>m.ultimate),base=T.attackContext(f,g,move).m.acc,ult=T.attackContext(f,g,ultimate).m.acc;
 near(T.injuryPenalties(f).accuracy,0);
 for(const [damage,penalty] of [[10,5],[10,10],[20,20],[50,20]]){
  T.applyInjury(f,'head',damage);near(T.injuryPenalties(f).accuracy,penalty);
  near(T.attackContext(f,g,move).m.acc,base*(1-penalty/100));
  near(T.attackContext(f,g,ultimate).m.acc,ult*(1-penalty/100));
  near(T.trackingExchangeStart(f,g,move).original.acc,base*(1-penalty/100));
  near(T.attackContext(g,f,g.moves[0]).m.acc,g.moves[0].acc);
  assert.equal(C.poseFor(f,T.injuryPenalties(f)).region,'head');
  assert(C.poseFor(f,T.injuryPenalties(f)).severity>0);
 }
 assert.deepEqual(f.moves,moves);assert.equal(JSON.stringify(a),original);
 // Copies, switch and recover must preserve own injury; no damage/other stats change.
 const agi=f.athlete.agility,vol=f.athlete.volley;
 T.applyInjury(f,'arm',20);T.applyInjury(f,'leg',20);
 near(f.athlete.agility,agi-6);near(f.athlete.volley,vol-6);near(T.injuryPenalties(f).accuracy,20);assert.equal(C.poseFor(f,T.injuryPenalties(f)).region,'leg');
 T.applyInjury(f,'body',10);T.applyInjury(f,'head',0);near(T.injuryPenalties(f).accuracy,20);
 T.apply(f,g,f.moves.find(m=>m.kind==='recover'),{recovered:true});near(T.injuryPenalties(f).accuracy,20);
 near(T.injuryPenalties(make(a)).accuracy,0);
 // Return from head-injured athlete uses their own reduced accuracy exactly once.
 const x=T.trackingExchangeStart(g,f,g.moves[0]);x.depth=1;x.receiver='actor';
 const shot=T.trackingExchangeShot(x,g,f,P.rng(123),'left');
 const raw=f.moves.filter(m=>m.type==='Attack'&&!m.ultimate);
 near(shot.move.acc,Math.max(0,Math.min(99,raw.reduce((s,m)=>s+m.acc,0)/raw.length-3+T.trackingTuning.returnAccuracyBonus))*.8);
 checks++;
}
assert.equal(I.clipForRegion('head'),'Head_Clutch');assert(read('animation-groups.js').includes("'Head_Clutch'"));assert(read('rigs.js').includes("region==='head'?'Head_Clutch'"));assert(read('app.js').includes('HEAD HIT · ACC ↓'));assert(read('app.js').includes('ACC −'));
// Actual hit geometry, no false penalty for misses, catches or returns.
const geom={aimX:0,aimY:-.22,x:0,y:0,profile:{directRadius:.12,outerRadius:.41}};
assert.equal(T.impactRegion(geom,{damage:6,zone:'glancing'}),'head');
for(const c of [{damage:0,zone:'glancing'},{damage:6,zone:'miss'},{damage:6,zone:'glancing',returned:true},{damage:6,zone:'glancing',caught:true}])assert.equal(T.impactRegion(geom,c),null);
// Actual engine application for both initial attack and returned shot.
for(const side of ['actor','target']){
 const [f,g]=pair(R[0],R[1],3),m=f.moves[0],x=T.trackingExchangeStart(f,g,m);
 x.history=[{receiver:side,injuryRegion:'head'}];x.terminal={side,damage:10,reason:'glancing'};
 T.apply(f,g,m,{tracking:x,damage:side==='target'?10:0,counterDamage:side==='actor'?10:0});
 near(T.injuryPenalties(f).accuracy,side==='actor'?5:0);near(T.injuryPenalties(g).accuracy,side==='target'?5:0);
}
// Momentum snapshot is isolated; 3v3 rotation keeps injury with original athlete.
const team=R.slice(0,3).map(a=>make(a,3));T.applyInjury(team[0],'head',20);
assert.equal(T.switchFighter(team,0,1,3,-Infinity,'rotation'),1);near(T.injuryPenalties(team[1]).accuracy,0);near(T.injuryPenalties(team[0]).accuracy,10);
const state={p:team,e:R.slice(3,6).map(a=>make(a,3)),pi:0,ei:0,round:1,order:['p','e'],step:0,turn:'p',lastSwitch:{p:-Infinity,e:-Infinity},rules:'rotation',freeMovement:true};
const snap=P.snapshot(state,3);const prior=JSON.stringify(state);T.applyInjury(snap.p[0],'head',20);assert.equal(JSON.stringify(state),prior);near(T.injuryPenalties(snap.p[0]).accuracy,20);
console.log('PASS: '+checks+' athletes; all move/ultimate/return accuracy, damage cap, arm/leg coexistence, reset, recover, head reaction mapping, actual contact application, rotation and snapshot isolation.');
