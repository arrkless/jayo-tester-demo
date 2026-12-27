// Six-ball bursts: dodge some, volley the rest. The dodged balls can neither hit nor be sent back.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const dist=path.resolve(process.argv[2]||'site'),c=vm.createContext({});
vm.runInContext(['data.js','turn.js'].map(f=>fs.readFileSync(path.join(dist,f),'utf8')).join('')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);
const {T,R,M}=c;let seed=5;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const make=id=>{const a=T.profileAthlete({...R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:6,momentum:100,moves:T.buildMoves(a,M)};};
const h=make('men-soccer-erling-haaland'),k=make('men-cricket-virat-kohli'),six=k.moves.find(m=>m.name==='Six Smash');
assert(six&&T.sixVolley(k.moves.find(m=>m.ultimate)));
// Put the athlete a set distance from the aim point at contact, then answer with a given timing error.
function burst(balls,error){
 const e=T.trackingExchangeStart(k,h,six),shot=T.trackingExchangeShot(e,k,h,random),p=shot.profile;
 for(let g=0;g<.6;g+=.002)if(T.burstHits(p,g)===balls&&(balls||g<p.interceptRadius)){shot.x=shot.aimX+g;shot.y=shot.aimY;shot.aimY=shot.y;break;}
 shot.t=p.lockMs;const gap=Math.hypot(shot.aimX-shot.x,shot.aimY-shot.y);
 // Classify without further movement or tracking.
 T.trackingStep(shot,{x:0,y:0},p.contactMs);
 assert.equal(shot.contact.hitBalls,T.burstHits(p,gap));
 const contact=T.trackingResolve(shot,error);T.trackingExchangeAdvance(e,contact);return {e,contact,shot};
}
const base=six.damage,hit=h.athlete.strikeAt[2]; // how hard Haaland hits at 8.0
for(const balls of [1,2,3,4,5]){
 const miss=burst(balls,null).contact;
 assert.equal(miss.hitBalls,balls);assert(Math.abs(miss.damage-base*balls/6)<1e-9);assert.deepEqual({...miss.burst},{dodged:6-balls,incoming:balls,returned:0});
 const late=burst(balls,5000).contact;assert.equal(late.hitBalls,balls,'a mistimed volley never brings dodged balls back');assert(Math.abs(late.damage-base*Math.min(1,balls/6*late.risk))<1e-9&&late.risk>1,'but the ones that land hurt a little more');
 const {e,contact}=burst(balls,0);assert(contact.returned&&contact.damage===0);assert.equal(contact.burst.returned,balls);
 const back=T.trackingExchangeShot(e,k,h,random);assert.equal(back.move.balls,balls);
 assert(Math.abs(back.move.damage-base*T.trackingTuning.returnFraction*balls*T.trackingTuning.burstBallReturn*hit)<1e-9);
 const amber=burst(balls,140).contact;if(amber.deflected)assert(amber.hitBalls<=balls);
}
assert.equal(burst(6,0).contact.returned,false,'standing in the middle: all six hit, no volley');assert.equal(burst(6,null).contact.hitBalls,6);
const reach=burst(0,0);assert(reach.contact.returned);assert.equal(reach.contact.burst.returned,1,'a reach catches one ball');assert.equal(burst(0,null).contact.damage,0);
// Ordinary single-ball shots are untouched.
const drive=k.moves.find(m=>m.name==='Cover Drive'),s=T.trackingExchangeShot(T.trackingExchangeStart(k,h,drive),k,h,random);T.trackingStep(s,{x:0,y:0},s.profile.contactMs);assert.equal(T.trackingResolve(s).burst,null);
// The computer meets the same rule, and its rallies carry the right number of balls.
const seen={};for(let i=0;i<6000;i++){const r=T.modeledExchange(k,h,six,random),f=r.tracking.history[0];if(f.returned){seen[f.burst.returned]=(seen[f.burst.returned]||0)+1;assert.equal(r.tracking.balls,f.burst.returned);}else assert(f.hitBalls<=f.burst.incoming);}
assert(seen[2]>0&&seen[4]>0,JSON.stringify(seen));
console.log('Six-ball volley: dodged balls stay dodged, the rest can be volleyed',JSON.stringify(seen));
