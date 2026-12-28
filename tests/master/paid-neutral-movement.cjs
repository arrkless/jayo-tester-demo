'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M,P}=Function(['data.js','turn.js','probability.js'].map(read).join('\n')+';return {T:TurnEngine,R:ROSTER,M:MOVES,P:JAYOProbability}')();
const f=(a,size,energy=6)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,[a,b].join(' vs '));
let cases=0;
for(const size of [1,3])for(const a of R){
 const p=f(a,size),e=f(R.find(b=>a.id!==b.id),size);
 T.startMovement([p,e],8);let travel=0,cost=0;
 for(let i=0;i<1000;i++){const m=T.paidNeutralMove(p,e,0,-1,1,.016);if(!m)break;travel+=m.travel;cost+=m.cost;}
 near(travel,5.5);near(p.gap,2.5);assert.equal(cost,Math.ceil((travel-1e-7)/T.neutralUnits(p)));assert.equal(p.energy,6-cost);assert.equal(e.energy,6);
 const before=p.energy;assert.equal(T.paidNeutralMove(p,e,0,-1,1,.08),null);assert.equal(p.energy,before);
 // A pause or direction reversal cannot reset distance credit; at zero energy, all prepaid distance is used and no more.
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[1,1]]){T.startMovement([p,e],8);p.energy=1;let actual=0,spent=0;
  for(let k=0;k<1000;k++){const m=T.paidNeutralMove(p,e,dx,dy,1,.016);if(!m)break;actual+=m.travel;spent+=m.cost;}
  near(actual,T.neutralUnits(p));assert.equal(spent,1);assert.equal(p.energy,0);assert.equal(T.paidNeutralMove(p,e,-dx,-dy,1,.05),null);assert(Math.hypot(p.arenaPos.x,p.arenaPos.z)<=T.movement.R+1e-6);assert(p.gap>=T.movement.MIN-1e-6);cases++;
 }
 // In-place movement when no budget is impossible, and movement doesn't consume the action.
 T.startMovement([p,e],8);p.energy=0;assert.equal(T.paidNeutralMove(p,e,0,-1,1,.08),null);
 p.energy=6;const m=T.paidNeutralMove(p,e,0,-1,1,.016);assert(m.cost===1&&p.neutralCredit>1);const recover=p.moves.find(m=>m.kind==='recover');T.apply(p,e,recover,{});assert.equal(p.neutralCredit,0);
 // The same actual traveled distance is paid by both sides; AI previews and execution agree.
 T.startMovement([p,e],8);p.energy=6;e.energy=6;
 for(const plan of T.freePositionCandidates(p,e).filter(v=>v.travel)){const preview=T.previewFreeMovement(p,plan);assert.equal(preview.energy,6-plan.cost);assert.equal(plan.cost,Math.ceil((plan.travel-1e-7)/T.neutralUnits(p)));}
 for(let k=0;k<8;k++){p.energy=6;p.neutralCredit=0;const action=T.chooseAction([p],0,e,1,-Infinity,P.rng(k+503),'rotation',true);assert.equal(action.kind,'move');if(action.plan){const old=p.energy;T.commitFreePlan(p,e,action.plan);assert.equal(p.energy,old-action.plan.cost);}assert(T.canUse(p,p.moves[action.index]));cases++;}
}
assert(read('app.js').includes('TurnEngine.paidNeutralMove(p(),e()'));assert(read('ranges.js').includes('neutralMovementBudget(info.actor)'));
console.log('PASS',cases,'paid neutral movement checks across',R.length,'athletes, both modes, opening close cost, exact athlete-specific budget, no energy, collisions, recovery and AI parity.');
