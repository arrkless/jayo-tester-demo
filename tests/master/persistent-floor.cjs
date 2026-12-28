'use strict';
// Shared movement and rendered-geometry regression, all 18 athletes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),eps=1e-6;
const f=(a,size)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:8,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
let count=0;
for(const size of [1,3])for(const a of R)for(const gap of [2.5,4,5.8,8,12,16.4]){
 const p=f(a,size),e=f(R.find(v=>v.id!==a.id),size);T.startMovement([p,e],gap);
 const m=p.moves[0],ex=T.trackingExchangeStart(p,e,m),start={...e.arenaPos};
 const shot=T.trackingExchangeShot(ex,p,e,()=>.3,'left');
 // Steer toward the opponent, away, and perpendicular in the same contact.
 const u={x:(p.arenaPos.x-e.arenaPos.x)/gap,y:(p.arenaPos.z-e.arenaPos.z)/gap};
 const n=T.trackingTuning.ticks;
 for(let k=1;k<=n;k++){let v=k<=n*.4?u:k<=n*.8?{x:-u.x,y:-u.y}:{x:-u.y,y:u.x};const before={...shot.position};T.trackingStep(shot,v,shot.profile.contactMs*k/n);
  assert(dist(shot.position,p.arenaPos)>=T.movement.MIN-eps);assert(Math.hypot(shot.position.x,shot.position.z)<=T.movement.R+eps);
  for(let j=0;j<=6;j++){const q={x:before.x+(shot.position.x-before.x)*j/6,z:before.z+(shot.position.z-before.z)*j/6};assert(dist(q,p.arenaPos)>=T.movement.MIN-eps);}
  count++;
 }
 for(let k=1;k<=5;k++){T.trackingLateStep(shot,{x:1,y:0},shot.profile.contactMs+(shot.profile.centerMs-shot.profile.contactMs)*k/5);assert(dist(shot.position,p.arenaPos)>=T.movement.MIN-eps);assert(Math.hypot(shot.position.x,shot.position.z)<=T.movement.R+eps);count++;}
 const contact=T.trackingResolve(shot,null);assert(contact.position);T.trackingExchangeAdvance(ex,contact);assert.deepEqual(ex.positions.target,contact.position);
 assert.deepEqual(e.arenaPos,start,'simulation must not mutate live fighters before apply');
 const result=T.trackingExchangeResult(ex);T.apply(p,e,m,result);assert.deepEqual(e.arenaPos,contact.position);assert(Math.abs(p.gap-dist(p.arenaPos,e.arenaPos))<eps);assert.equal(e.energy,ex.energy.target);count++;
}
// A returned volley starts the next receiver from the settled exchange positions.
const p=f(R[0],1),e=f(R[1],1);T.startMovement([p,e],8);
const m=p.moves[0],ex=T.trackingExchangeStart(p,e,m);
const shot=T.trackingExchangeShot(ex,p,e,()=>.3,'left'),next=T.boundedPosition(e.arenaPos,p.arenaPos,1,0);
T.trackingExchangeAdvance(ex,{position:next,movementCost:1,counterCost:1,returned:true,damage:0,attempted:true,zone:'glancing'});
const reply=T.trackingExchangeShot(ex,p,e,()=>.3,'right');
assert.deepEqual(reply.opponentPos,next);assert.deepEqual(reply.origin,p.arenaPos);
const ranges=read('ranges.js');assert(ranges.includes('4.0*(lockedFrame?.unit??home.unit)*f.scale'));assert(ranges.includes("visual?.settled"));assert(ranges.includes("track(side,pos)"));assert(!read('ranges.css').includes('.stage.ranged[data-team-size="1"]'));
const html=read('index.html');assert(!html.includes('class="lamps"'));assert(html.includes('sbBeam'));assert(html.includes('sbPool'));assert(read('select.js').includes('if(model?.j?.extras?.jayoRetarget)return null'));assert(read('select.js').includes('if(model.j.extras?.jayoRetarget)return model.j.nodes.map'));assert(read('rigs.js').includes('if(legacyArm)for'));
assert(read('app.js').includes('TurnEngine.trackingExchangeAdvance(e,contact)'));assert(read('app.js').includes('state.turn,true,{settled:true}'));assert(read('app.js').includes('trackingOffset(receiver,shot.x,shot.y,base,shot)'));
assert(read('arena3d.js').includes('box&&!preview&&ARENA[box.id]'));
console.log('PASS',count,'swept defensive movement, paid-energy, persistent contact and final positions; all 18 athletes, 1v1 and 3v3, six initial gaps. Neutral selector guard and renderer wiring intact.');

