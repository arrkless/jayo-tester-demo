'use strict';
// Replaces the obsolete three discrete circle tests; exercises the actual live engine.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {T,R,M,P}=Function(['data.js','turn.js','probability.js'].map(f=>fs.readFileSync(path.resolve(process.argv[2]||'site','distance',f),'utf8')).join('\n')+';return {T:TurnEngine,R:ROSTER,M:MOVES,P:JAYOProbability}')();
const fighter=id=>{const a=T.profileAthlete({...R.find(a=>a.id===id)||R[0],rating:8,battleSize:1,battleRules:'rotation',depth:'mid'});return {athlete:a,hp:100,energy:6,momentum:T.startingMomentum(1),moves:T.buildMoves(a,M)};};
const curry=()=>fighter('men-basketball-stephen-curry'),shaq=()=>fighter('men-basketball-shaquille-oneal');
const pair=(d=6)=>{const x=curry(),y=shaq();T.startMovement([x,y],d);return [x,y];};
const epsilon=1e-7,d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let [a,b]=pair();assert.equal(a.range,1);assert(Math.abs(a.gap-6)<epsilon);assert(Math.abs(Math.hypot(a.arenaPos.x,a.arenaPos.z)-3)<epsilon);
const retreat=T.moveCandidate(a,b,0,1,2),before={...a.arenaPos},foe={...b.arenaPos};
assert(retreat.gap>7.5);const preview=T.previewMovement(a,retreat);assert.equal(a.energy,6);assert.deepEqual(a.arenaPos,before);assert.equal(preview.energy,4);assert.equal(preview.range,2);
assert.equal(T.commitMovement(a,b,retreat),2);assert.equal(a.energy,4);assert.deepEqual(b.arenaPos,foe);assert.equal(a.range,b.range);assert.throws(()=>T.commitMovement(a,b,retreat),/stale|Illegal/);
const pursue=T.moveCandidate(b,a,0,-1,2);assert(pursue.gap<7.5);T.moveOnly(b,a,pursue);assert.equal(b.energy,4);assert.equal(a.range,1);
[a,b]=pair(2.5);assert.equal(T.moveCandidate(a,b,0,-1,2),null);assert(T.moveCandidate(a,b,1,0,1));assert(T.moveCandidate(a,b,0,1,1));assert(T.trackingStart(a.moves[0],b).wall);
[a,b]=pair();let healthy=T.moveCandidate(a,b,0,1,1);T.applyInjury(a,'leg',30);assert.equal(T.maxSteps(a),1);assert.equal(T.moveCandidate(a,b,0,1,2),null);assert(T.moveCandidate(a,b,0,1,1).travel<healthy.travel);const volley=a.athlete.volley,agility=a.athlete.agility;T.applyInjury(a,'arm',25);assert(a.athlete.volley<volley);assert.equal(a.athlete.agility,agility);
[a,b]=pair();a.energy=1;assert(!T.moveCandidate(a,b,0,1,2));const one=T.moveCandidate(a,b,0,1,1),pa=T.previewMovement(a,one);assert.equal(pa.energy,0);assert(!pa.moves.filter(x=>x.type==='Attack').some(m=>T.canUse(pa,m)));
let random=P.rng(62741),checks=0;for(let i=0;i<10000;i++){
 const point=()=>{const t=random()*Math.PI*2,r=Math.sqrt(random())*T.movement.R;return {x:r*Math.cos(t),z:r*Math.sin(t)};};
 const x=point(),y=point();if(d(x,y)<T.movement.MIN)continue;
 a={...a,arenaPos:x,energy:8};b={...b,arenaPos:y,energy:8};
 const plan=T.moveCandidate(a,b,Math.floor(random()*3)-1,Math.floor(random()*3)-1,1+Math.floor(random()*2));if(!plan)continue;
 assert(Math.hypot(plan.pos.x,plan.pos.z)<=T.movement.R+epsilon);
 for(let j=0;j<=40;j++){const t=j/40,q={x:x.x+(plan.pos.x-x.x)*t,z:x.z+(plan.pos.z-x.z)*t};assert(d(q,y)>=T.movement.MIN-epsilon);}
 checks++;
}
for(const athlete of R){
 const f=fighter(athlete.id),o=curry();T.startMovement([f,o]);for(const gap of [2.5,3.999,4.001,6,7.499,7.501,10,16.4])for(const m of T.movesAtGap(f,gap).filter(x=>x.type==='Attack')){assert(m.damage>=0);assert(m.acc>=0&&m.acc<=99);assert(T.trackingProfile(m,o).flightMs>=850);assert.equal(m.range,gap<=4?0:gap<=7.5?1:2);}
}
[a,b]=pair();const s={p:[a],e:[b],pi:0,ei:0,round:1,step:0,mode:1,rules:'rotation',lastSwitch:{p:-Infinity,e:-Infinity},order:['p','e'],turn:'p'};
const actions=P.legal(s),forced=actions.find(v=>v.kind==='position'),combo=actions.find(v=>v.kind==='move'&&v.plan);assert(forced&&combo);
for(const act of [forced,combo,null]){const result=P.rollout(structuredClone(s),P.rng(6161),null,act);assert([0,.5,1].includes(result));assert.deepEqual(s.p[0].arenaPos,a.arenaPos);}
const next=fighter('men-soccer-lionel-messi');T.placeFighter(next,a,b);assert.deepEqual(next.arenaPos,a.arenaPos);assert.equal(next.gap,b.gap);
console.log('Dynamic movement: '+checks+' legal swept paths; '+R.length+' athlete range/flight profiles; preview, energy, stale plans, minimum gap, injured leg and arm, forced position/attack rollouts and replacement passed.');

// Exercise the shared joystick with the preview's actual movement engine.
const joystick=require('node:child_process').spawnSync(process.execPath,[path.join(__dirname,'distance-joystick.cjs'),path.resolve(process.argv[2]||'site','distance')],{stdio:'inherit'});assert.equal(joystick.status,0,'Distance preview joystick regression failed');

// Also exercise the existing real packed-model injury release gate against this preview.
const child=require('node:child_process').spawnSync(process.execPath,[path.join(__dirname,'injury-regression.cjs'),path.resolve(process.argv[2]||'site','distance')],{stdio:'inherit'});assert.equal(child.status,0,'Distance preview injury regression failed');
