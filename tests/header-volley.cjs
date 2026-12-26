// Haaland heads a volley when the ball arrives at head height. Where the ball is decides it, never a roll.
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib'),assert=require('assert/strict');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),c=vm.createContext({});
vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const {T,R,M}=c,H=T.headerTuning;
let seed=5;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const make=id=>{const a=T.profileAthlete({...R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:8,momentum:100,moves:T.buildMoves(a,M)};};
const h=make(H.athlete),k=make('men-cricket-virat-kohli'),v=make('men-soccer-virgil-van-dijk'),g=make('men-soccer-gianluigi-donnarumma'),move=(f,n)=>f.moves.find(m=>m.name===n);
// Put the receiver so the ball arrives `up` above and `side` beside his chest, then answer with a given timing error.
function volley(from,m,up,side,error=0,to=h){
 const e=T.trackingExchangeStart(from,to,m),shot=T.trackingExchangeShot(e,from,to,random),p=shot.profile;
 shot.t=p.lockMs;shot.x=shot.aimX-side;shot.y=shot.aimY+up/.75;T.trackingStep(shot,{x:0,y:0},p.contactMs);
 const contact=T.trackingResolve(shot,error);T.trackingExchangeAdvance(e,contact);return {e,contact};
}
const drive=move(k,'Cover Drive'),head=volley(k,drive,.22,.05);
assert(head.contact.returned&&head.contact.header);
for(let i=0;i<200;i++)assert(volley(k,drive,.22,.05).contact.header,'same place, same answer');
assert(!volley(k,drive,-.22,.05).contact.header,'at his feet');assert(!volley(k,drive,0,.25).contact.header,'chest high, off to the side');
assert(!volley(k,move(k,'Sweep Strike'),.22,.05).contact.header,'a skimming ball stays down');assert(volley(g,move(g,'Drop Kick'),.02,.25).contact.header,'a lob drops onto his head');
assert(!volley(k,drive,.22,.05,5000).contact.header,'mistimed');assert(!volley(k,drive,.22,.05,0,v).contact.header,'only Haaland');
assert(!volley(k,move(k,'Six Smash'),.22,.05).contact.header,'several balls at once are not headed');
// The return: low, sooner, same damage, and it hurts the legs.
const back=T.trackingExchangeShot(head.e,k,h,random),foot=T.trackingExchangeShot(volley(k,drive,-.22,.05).e,k,h,random);
assert(back.move.header&&back.move.tag==='ground'&&!foot.move.header&&foot.move.tag==='power');assert.equal(back.move.damage,foot.move.damage);assert(back.profile.flightMs<foot.profile.flightMs*.75);
back.t=back.profile.lockMs;back.x=back.aimX;back.y=back.aimY;T.trackingStep(back,{x:0,y:0},back.profile.contactMs);assert.equal(T.trackingResolve(back).injuryRegion,'leg');
// The clip is in his model and the page plays it.
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Erling_Haaland.glb.pack')));assert(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).animations.some(a=>a.name==='JAYO_Header_Volley'));assert.match(read('app.js'),/clip:'Header_Volley'/);
for(const [n,f] of [['Kohli',k],['Van Dijk',v],['Donnarumma',g]]){let a=0,b=0;for(let i=0;i<9000;i++){const m=f.moves.filter(m=>m.type==='Attack')[i%4];for(const q of T.modeledExchange(f,h,m,random).tracking.history)if(q.receiver==='target'&&q.returned){a++;b+=q.header;}}console.log('Headed volleys against '+n+':',(100*b/a).toFixed(0)+'%');assert(b/a>.08&&b/a<.6);}
