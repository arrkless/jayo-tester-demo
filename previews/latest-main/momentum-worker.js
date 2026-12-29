'use strict';
importScripts('data.js?v=four-release-1','boosts.js?v=competitive-v9c','turn.js?v=competitive-v9c','probability.js?v=free-motion-1');
onmessage=e=>{
 const q=e.data;
 try{
  if(q.type==='estimate'){const result=JAYOProbability.estimate(q.state,q.trials,q.seed,q.after);postMessage({type:q.type,id:q.id,...result});}
  else if(q.type==='review'){
   const rows=JAYOProbability.legal(q.state).map(action=>({action,...JAYOProbability.estimate(q.state,q.trials,q.seed,null,action)}));
   postMessage({type:q.type,id:q.id,trials:q.trials,rows});
  }
 }catch(err){postMessage({type:'error',id:q.id,message:String(err)});}
};


