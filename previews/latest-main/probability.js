'use strict';
// Same rules and policy as exhibition play. No animation state or future RNG.
const JAYOProbability=(()=>{
 const other=s=>s==='p'?'e':'p';
 const copy=s=>{const battleRules=s.mode===3?(s.rules||'rotation'):'rotation';const fighter=f=>({...f,arenaPos:f.arenaPos?{...f.arenaPos}:undefined,athlete:{...f.athlete,battleRules}});return {...s,p:s.p.map(fighter),e:s.e.map(fighter),order:[...s.order],lastSwitch:{...s.lastSwitch}};};
 const snapshot=(s,mode)=>copy({p:s.p,e:s.e,pi:s.pi,ei:s.ei,round:s.round,order:s.order,step:s.step,turn:s.turn,lastSwitch:s.lastSwitch,mode,freeMovement:!!s.freeMovement,rules:s.rules||'rotation'});
 const rng=seed=>()=>{seed=(seed+0x6d2b79f5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
 const hp=TurnEngine.remainingHP;
 function outcome(s){if(s.pi<0||s.ei<0)return s.pi<0?(s.ei<0?.5:0):1;return null;}
 function next(s,cont,r){s.step++;if(!cont||s.step>=2){if(s.round>=TurnEngine.roundLimit(s.mode)){const p=hp(s.p),e=hp(s.e);return p>e?1:p<e?0:.5;}s.round++;s.order=TurnEngine.initiative(s.p[s.pi].athlete,s.e[s.ei].athlete,r)===0?['p','e']:['e','p'];s.step=0;}s.turn=s.order[s.step];return null;}
 function legal(s){const side=s.turn,team=s[side],i=s[side+'i'],a=team?.[i],b=s[other(side)]?.[s[other(side)+'i']];if(!a)return [];
  const actions=[];for(const plan of !s.freeMovement&&TurnEngine.ranged(a)?TurnEngine.positionCandidates(a,b,false,false):[{cost:0}]){const f=TurnEngine.previewMovement(a,plan);
   for(let j=0;j<f.moves.length;j++){const m=f.moves[j];if((!plan.cost||m.type==='Attack')&&TurnEngine.canUse(f,m))actions.push({kind:'move',index:j,plan:plan.cost?plan:null,name:m.name+(plan.cost?' · '+plan.mode+' '+plan.cost+'⚡':'')});}
   if(plan.cost)actions.push({kind:'position',plan,name:'Reposition · '+plan.mode+' '+plan.cost+'⚡'});
  }
  return [...actions,...team.flatMap((f,j)=>TurnEngine.canSwitch(team,i,j,s.round,s.lastSwitch[side],s.rules)?[{kind:'switch',to:j,name:(s.rules==='elimination'?'Withdraw & switch · ':'Switch · ')+f.athlete.name}]:[])];
 }
 function rollout(source,r,after=null,forced=null){
  const s=copy(source);let value=outcome(s);if(value!==null)return value;
  if(after!==null){value=next(s,after,r);if(value!==null)return value;}
  for(let n=0;n<TurnEngine.roundLimit(s.mode)*2+2;n++){
   const side=s.turn,opp=other(side),idx=side+'i',oid=opp+'i',team=s[side],actor=team[s[idx]],target=s[opp][s[oid]];
   const action=forced?forced:TurnEngine.chooseAction(team,s[idx],target,s.round,s.lastSwitch[side],r,s.rules,!!s.freeMovement);forced=null;
   let cont=true;
   if(action.kind==='switch'){s[idx]=TurnEngine.switchFighter(team,s[idx],action.to,s.round,s.lastSwitch[side],s.rules);s.lastSwitch[side]=s.round;if(actor.arenaPos)TurnEngine.placeFighter(team[s[idx]],actor,target);}
   else if(action.kind==='position'){TurnEngine.moveOnly(actor,target,action.plan);}
   else if(action.kind==='move'){
    (s.freeMovement?TurnEngine.commitFreePlan:TurnEngine.commitMovement)(actor,target,action.plan);const m=action.index!==undefined?actor.moves[action.index]:action.move;
    if(!TurnEngine.canUse(actor,m))throw Error('No legal move selected for '+actor.athlete.name);
    const res=TurnEngine.modeledExchange(actor,target,m,r,undefined,s.evadeEnabled!==false);if(source.observe)source.observe(m,res,actor,target);TurnEngine.apply(actor,target,m,res);
    if(target.hp<=0||actor.hp<=0){if(target.hp<=0)s[oid]=TurnEngine.replacement(s[opp],s[oid]);if(actor.hp<=0)s[idx]=TurnEngine.replacement(team,s[idx]);value=outcome(s);if(value!==null)return value;if(target.hp<=0&&target.arenaPos)TurnEngine.placeFighter(s[opp][s[oid]],target,team[s[idx]]);if(actor.hp<=0&&actor.arenaPos)TurnEngine.placeFighter(team[s[idx]],actor,s[opp][s[oid]]);cont=false;}
   }
   else throw Error('No legal move selected for '+actor.athlete.name);
   value=next(s,cont,r);if(value!==null)return value;
  }
  throw Error('Simulation exceeded battle round limit');
 }
 function estimate(s,trials=160,seed=111,after=null,forced=null){let wins=0,draws=0;for(let i=0;i<trials;i++){const v=rollout(s,rng((seed+Math.imul(i+1,0x9e3779b9))>>>0),after,forced);wins+=v===1?1:0;draws+=v===.5?1:0;}return {percent:100*(wins+.5*draws)/trials,wins,draws,trials};}
 // Round each displayed estimate once, then subtract the displayed played estimate.
 // Ties at displayed precision are equally ranked; the actual move is preferred in the summary.
 function summarizeReview(results,playedAction){
  const same=(a,b)=>a.kind===b.kind&&(a.kind==='switch'?a.to===b.to:a.index===b.index&&(!a.plan&&!b.plan||a.plan&&b.plan&&a.plan.dx===b.plan.dx&&a.plan.dy===b.plan.dy&&a.plan.step===b.plan.step));
  const rows=results.map(r=>({...r,display:Math.round(r.percent),played:same(r.action,playedAction)}));
  const played=rows.find(r=>r.played);if(!played||!rows.length)throw Error('Played action missing from legal comparison');
  const top=Math.max(...rows.map(r=>r.display));
  for(const r of rows){r.best=r.display===top;r.delta=r.display-played.display;}
  rows.sort((a,b)=>b.display-a.display||Number(b.played)-Number(a.played)||b.percent-a.percent);
  return {rows,played,best:rows[0],gap:top-played.display,topCount:rows.filter(r=>r.best).length};
 }
 return {snapshot,legal,rollout,estimate,rng,summarizeReview};
})();


