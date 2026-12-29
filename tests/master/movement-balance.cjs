'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M,P,B}=Function(['data.js','turn.js','probability.js'].map(read).join('\n')+';return {T:TurnEngine,R:ROSTER,M:MOVES,P:JAYOProbability,B:JAYO_MOVEMENT_BALANCE}')();
const f=(a,size=1)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:6,momentum:T.startingMomentum(size),moves:T.buildMoves(athlete,M),guard:null};};
assert.equal(Object.keys(B.neutral).length,R.length);
assert.equal(Object.keys(B.pairs).length,R.length*(R.length-1)/2);
let count=0;
for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){
 const a=f(R[i]),b=f(R[j]);T.startMovement([a,b]);
 const ids=[a.athlete.id,b.athlete.id].sort(),tariffs=B.pairs[ids.join('|')];
 assert(tariffs&&tariffs.length===2&&tariffs.every(x=>Number.isFinite(x)&&x>0&&x<=1.05));
 assert.equal(T.reactionUnits(a),tariffs[ids.indexOf(a.athlete.id)]);
 assert.equal(T.reactionUnits(b),tariffs[ids.indexOf(b.athlete.id)]);
 const aa=f(R[i]),bb=f(R[j]);T.startMovement([bb,aa]);
 assert.equal(T.reactionUnits(a),T.reactionUnits(aa));assert.equal(T.reactionUnits(b),T.reactionUnits(bb));
 assert.equal(T.neutralUnits(a),B.neutral[a.athlete.id]);
 assert.equal(T.neutralUnits(b),B.neutral[b.athlete.id]);
 for(const [p,q] of [[a,b],[b,a]])for(const energy of [0,1,3,6,8]){
  p.energy=energy;
  const move=q.moves.find(m=>m.type==='Attack');
  const shot=T.trackingStart(move,p,{random:P.rng(521),opponentPos:q.arenaPos});
  const n=T.trackingTuning.ticks;for(let k=1;k<=n;k++)T.trackingStep(shot,{x:1,y:0},shot.profile.contactMs*k/n);
  const cost=shot.contact.movementCost;
  assert(cost>=0&&cost<=energy);assert(shot.travel<=energy*T.reactionUnits(p)+1e-6);
  if(shot.travel>=T.trackingTuning.travelCostThreshold)assert.equal(cost,Math.min(energy,Math.ceil((shot.travel-1e-8)/T.reactionUnits(p))));
  else assert.equal(cost,0);
  assert(Math.hypot(shot.position.x,shot.position.z)<=T.movement.R+1e-6);
  count++;
 }
 const t=f(R[i],3),u=f(R[j],3);T.startMovement([t,u]);assert.equal(T.neutralUnits(t),2);assert.equal(T.reactionUnits(t),1.05);
}
assert(read('ranges.js').includes('TurnEngine.neutralUnits(info.actor)'));
assert(read('app.js').includes('TurnEngine.trackingMovementPrice(shot)'));
const reportPath=path.join(__dirname,'movement-balance-results.json');
if(R.length===19&&fs.existsSync(reportPath)){
 const report=JSON.parse(fs.readFileSync(reportPath,'utf8')),crypto=require('node:crypto');
 assert.equal(report.matchups.length,171);assert.equal(new Set(report.matchups.map(r=>[r.athleteA,r.athleteB].sort().join('|'))).size,171);
 for(const r of report.matchups){assert(r.winShareA>=.45&&r.winShareA<=.55);assert(r.matches>=1200);assert.equal(r.rating,8);}
 // The historic certificate covers numeric combat data. The tennis display-only
 // patch reserialized integral JSON numbers and added exactly these three labels.
 // Preserve the original report and require the byte-for-byte original hash OR
 // its verified canonical form; all other runtime files retain exact hashes.
 const sha256=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
 const styles={'men-tennis-carlos-alcaraz':'All-Court Player','women-tennis-coco-gauff':'Counterpuncher','men-tennis-rafael-nadal':'Topspin Baseliner'};
 const certifiedRaw='1a113849cbeab1d6ab78d1aa545cc0157bc6be8a68a05505c9f222e373237ca7';
 const certifiedCanonical='7d935aabe8cfb05353a37cdd30bf00d760892f11652f127a06aa9f51665d09db';
 for(const [file,hash] of Object.entries(report.runtimeHashes)){
  const bytes=fs.readFileSync(path.join(root,file)),actual=sha256(bytes);
  if(file==='data.js'&&hash===certifiedRaw&&actual!==hash){
   const canonical=bytes.toString('utf8').replace(/^const ROSTER=(\[[^\n]+\]);/m,(_m,json)=>'const ROSTER='+JSON.stringify(JSON.parse(json).map(a=>{
    if(Object.hasOwn(a,'playstyle')){assert.equal(a.playstyle,styles[a.id],'unreviewed display label');assert(Object.hasOwn(styles,a.id));delete a.playstyle;}return a;
   }))+';');
   assert.equal(sha256(canonical),certifiedCanonical,'Certified combat data changed');
   assert(!/\.playstyle|\[["']playstyle["']\]/.test(read('turn.js')+read('probability.js')),'Combat engine uses display label');
  }else assert.equal(actual,hash,'Validation report is for a different runtime: '+file);
 }
}
console.log('PASS',count,'defensive tariff, energy cap, pair symmetry, neutral cost and unchanged team-mode checks');
