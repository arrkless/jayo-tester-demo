'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const radius=T.movement.R,min=T.movement.MIN,dt=1/60;
const f=(a,size)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:0,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const near=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,`${a} != ${b}`);
const set=(p,e,t,r=radius)=>{p.arenaPos={x:r*Math.cos(t),z:r*Math.sin(t)};T.syncDistance([p,e]);};
let checks=0;
for(const size of [1,3])for(const a of R){
 const p=f(a,size),e=f(R.find(b=>b.id!==a.id),size);T.startMovement([p,e]);
 // Off-center opponent: side-to-side must remain responsive at EVERY rim angle.
 e.arenaPos={x:3.1,z:-2.4};const enemy={...e.arenaPos};
 const speed=T.freeMotionTuning.speed*Math.max(.8,Math.min(1.2,1+.008*(p.athlete.agility-75)));
 for(const hand of [-1,1])for(const t of [0,1,2,3,4,5]){
  set(p,e,t);let total=0;
  for(let j=0;j<180;j++){
   const old={...p.arenaPos},m=T.freeMove(p,e,hand,0,1,dt);
   assert(m&&m.travel>=speed*dt*.99,'full-speed lateral movement at rim');
   assert((old.x*p.arenaPos.z-old.z*p.arenaPos.x)*hand<0,'correct left/right');
   near(Math.hypot(p.arenaPos.x,p.arenaPos.z),radius);
   assert(p.gap>=min-1e-6);assert.equal(p.energy,0);assert.deepEqual(e.arenaPos,enemy);
   total+=m.travel;checks++;
  }
  assert(total>=180*speed*dt*.99);
 }
 // Lower joystick pressure, reverse on demand, diagonal retreat, retreat only,
 // then advance freely off the rail.
 set(p,e,Math.atan2(-enemy.z,-enemy.x));
 const origin={...p.arenaPos},slow=T.freeMove(p,e,1,0,.4,dt);
 const back=T.freeMove(p,e,-1,0,.4,dt);near(gap(p.arenaPos,origin),0);near(slow.travel,back.travel);
 const diag=T.freeMove(p,e,1,1,1,dt);assert(diag.travel>speed*dt*.65);near(Math.hypot(p.arenaPos.x,p.arenaPos.z),radius);
 set(p,e,Math.atan2(-enemy.z,-enemy.x));assert.equal(T.freeMove(p,e,0,1,1,dt),null);
 assert(T.freeMove(p,e,0,-1,1,dt));assert(Math.hypot(p.arenaPos.x,p.arenaPos.z)<radius-.04);
 set(p,e,0);const fast=T.freeMove(p,e,1,0,1,dt);set(p,e,0);T.applyInjury(p,'leg',30);
 const limp=T.freeMove(p,e,1,0,1,dt);assert(limp.travel<fast.travel*.7);assert(limp.travel>0);
 // Rim opponent exclusion: block a strafe that would cross the legal gap.
 const theta=2*Math.asin(min/(2*radius));e.arenaPos={x:radius*Math.cos(-theta),z:radius*Math.sin(-theta)};set(p,e,0);
 const old={...p.arenaPos};T.freeMove(p,e,1,0,1,dt);assert(gap(p.arenaPos,old)<1e-6);assert(p.gap>=min-1e-6);
 assert(T.freeMove(p,e,-1,0,1,dt));assert(p.gap>min);
}
assert(read('index.html').includes('turn.js?v=rim-strafe-1'));
console.log('PASS',checks,'rim-stride checks across 18 athletes, 1v1/3v3, both directions, pressure, injury, reversal, diagonal retreat, wall exit, collision, no energy cost.');
