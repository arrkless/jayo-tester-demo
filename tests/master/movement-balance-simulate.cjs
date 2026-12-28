const fs=require('fs'),path=require('path');
const root=process.env.RUNTIME||'previews/golf';
const {T,R,M,P,B}=Function(['data.js','turn.js','probability.js'].map(n=>fs.readFileSync(path.join(root,n),'utf8')).join('\n')+';return {T:TurnEngine,R:ROSTER,M:MOVES,P:JAYOProbability,B:JAYO_MOVEMENT_BALANCE}')();
const f=(a,rating=8)=>{let athlete=T.profileAthlete({...a,rating,battleSize:1,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:6,momentum:T.startingMomentum(1),moves:T.buildMoves(athlete,M),guard:null};};
function sim(x,y,seed,rating=8,gap=8){const a=f(R[x],rating),b=f(R[y],rating);T.startMovement([a,b],gap);const rng=P.rng(seed),order=T.initiative(a.athlete,b.athlete,rng)===0?['p','e']:['e','p'];return P.rollout({p:[a],e:[b],pi:0,ei:0,round:1,order,step:0,turn:order[0],lastSwitch:{p:-Infinity,e:-Infinity},mode:1,freeMovement:true,rules:'rotation'},rng);}
function rate(i,j,n,start,rating=8){let w=0;for(let k=0;k<n;k++){let seed=(start+Math.imul(k+1,0x9e3779b9))>>>0;w+=sim(i,j,seed,rating)+1-sim(j,i,seed,rating);}return w/(2*n);}
if(require.main===module){const shard=+process.argv[2]||0,count=+process.argv[3]||1,n=+process.argv[4]||500,seed=+process.argv[5]||8131153,rating=+process.argv[6]||8;let k=0;for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){if(k++%count!==shard)continue;console.log(JSON.stringify({i,j,rating,n:n*2,seed,rate:rate(i,j,n,seed,rating)}));}}
module.exports={T,R,M,P,B,f,rate,sim};
