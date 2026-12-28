'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8'),O=require(path.join(root,'orbit.js'));
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const rig=read('rigs.js'),C=Function(rig.slice(rig.indexOf('const manifest='),rig.indexOf('// Tips of what a fighter'))+';return {manifest,frontal,battleBase,neutralAngle,neutralOffset,neutralPitch}')();
assert.equal(R.length,18);assert.equal(Object.keys(C.manifest).length,18);
const f=(a,size)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:0,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
const step=(p,e,x,y,pressure=1)=>{const d=O.movementInput(x,y);return T.freeMove(p,e,d.dx,d.dy,pressure,1/60);};
let samples=0;
for(const a of R)for(const size of [1,3])for(const side of ['p','e']){
 assert(C.frontal(a.id));const az=C.battleBase(side,a.id)+C.neutralOffset(side,a.id);near(az,C.neutralAngle(side));assert(Math.abs(az)>.65&&Math.abs(az)<1.2);assert(C.neutralPitch>.28);
 const p=f(a,size),e=f(R.find(b=>b.id!==a.id),size);
 T.startMovement([p,e],8);for(let i=0;i<30;i++)step(p,e,0,-1);assert(p.gap<8);
 const before=p.gap,start=O.bearing(p.arenaPos,e.arenaPos);for(let i=0;i<60;i++)step(p,e,1,0);near(p.gap,before,.00001);assert(O.delta(start,O.bearing(p.arenaPos,e.arenaPos))<0);
 for(let i=0;i<60;i++)step(p,e,-1,0);near(p.gap,before,.00001);near(O.delta(start,O.bearing(p.arenaPos,e.arenaPos)),0,.00001);
 for(let i=0;i<20;i++)step(p,e,0,1);assert(p.gap>before);assert.equal(p.energy,0);assert.equal(e.energy,0);
 for(let i=0;i<300;i++)step(p,e,1,1);assert(p.gap>=T.movement.MIN-1e-6);assert(Math.hypot(p.arenaPos.x,p.arenaPos.z)<=T.movement.R+1e-6);
 let yaw=0;for(let i=0;i<=360;i++){const t=i*Math.PI/180,pp={x:0,z:0},ee={x:5*Math.cos(t),z:5*Math.sin(t)};yaw=O.heading(pp,ee,yaw,O.DUEL_ANGLE);near(yaw,t+O.DUEL_ANGLE);const rel=O.rotate(ee,yaw);near(rel.x,5*Math.cos(O.DUEL_ANGLE));near(rel.z,-5*Math.sin(O.DUEL_ANGLE));const w=O.worldInput({x:.6,y:-.8},yaw),back=O.rotate({x:w.x,z:w.y},yaw);near(back.x,.6);near(back.z,-.8);samples++;}
}
assert(read('app.js').includes('screenVector(v)'));assert(rig.includes('vp[k*4+1]+=dy*vp[k*4+3]'));assert(rig.includes('goal.pitch=phase===\'idle\'?neutralPitch:0'));
console.log('PASS',samples,'three-quarter heading and defense-axis samples; all 18 front-facing rigs, both sides/team sizes, approach, retreat, reverse orbit, diagonal and free movement.');
