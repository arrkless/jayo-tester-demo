'use strict';
// LIVE 2v2 rules: everyone moves and attacks at the same time. No drawing here, so Node can play it too.
// Damage, accuracy and energy prices are the game's own (TurnEngine). Everything in `live` is new to this mode and a first guess.
const JAYOLive=(()=>{
 const live={
  R:8.2,                                  // today's arena radius; the map setting multiplies it
  energyMax:8,energyStart:8,              // no refill over time: you have to Recover (Christopher, 2027-01-02)
  recover:{time:2.5,settle:.3,grace:.45,low:1}, // seconds for the game's full Recover, before the first energy arrives, and in which a stick still held does not stop it; the computer rests below `low`
  speed:[3.6,1.5],                        // slowest, and what full agility adds (units a second)
  windupMove:.4,                          // how fast you can still walk while winding up
  cooldown:{1:2,2:3.2,3:4,4:5},     // seconds, by energy price
  afterShot:.4,                           // no second attack this soon after one leaves
  lockAt:.42,                             // share of the flight in which a shot still follows its target
  blast:1.05,blastUltimate:1.45,          // red circle on the floor
  charge:{deal:20,take:8,dodge:12},       // ultimate charge
  foeGap:2.5,mateGap:1.7,                 // no-pass zone: nobody gets closer to an opponent, as in the game; teammates only don't overlap
  autoHold:.35,                           // the automatic pick can't change more often than this
  targetGrace:2,                          // a target you tapped is kept this long after leaving your reach
  clock:180
 };
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function create({T,MOVES,ROSTER,names=()=>m=>m,profile=()=>({windup:440,flight:650}),random=Math.random},{teams,scale=1.8,human=true}){
  const R=live.R*scale,all=[];
  function fighter(id,side,slot){
   const base=ROSTER.find(a=>a.id===id);if(!base)throw Error('Unknown fighter '+id);
   const athlete=T.profileAthlete({...base,rating:8,battleSize:1,battleRules:'rotation',depth:'mid'}),s=side==='us'?1:-1;
   const list=T.buildMoves(athlete,MOVES);
   const f={id,key:side+slot,side,slot,athlete,name:base.name,hp:100,energy:live.energyStart,momentum:0,arenaPos:null,
    all:list,index:list.map((m,i)=>m.type==='Attack'?i:-1).filter(i=>i>=0),moves:list.filter(m=>m.type==='Attack').map(names(athlete)),
    x:(slot?1:-1)*Math.min(3.2,R*.28)*s,z:R*.5*s,vx:0,vz:0,face:side==='us'?Math.PI:0,
    speed:live.speed[0]+live.speed[1]*clamp((athlete.agility-60)/40,0,1),
    cool:[0,0,0,0],busy:0,act:null,rec:null,stun:0,pick:{target:null,move:0,inRange:false,ready:false},hold:0,
    manualMove:null,manualTarget:null,lost:0,human:human&&side==='us'&&slot===0,
    brain:{wait:.5+random(),strafe:random()<.5?-1:1,turn:1+random()*2,dodge:new Map(),rest:null},stats:{recovers:0,shots:0,hits:0,dealt:0,dodged:0}};
   return f;
  }
  teams.us.forEach((id,i)=>all.push(fighter(id,'us',i)));teams.them.forEach((id,i)=>all.push(fighter(id,'them',i)));
  const alive=f=>f.hp>0,foes=f=>all.filter(o=>o.side!==f.side&&alive(o));
  // The circles: an athlete's overall ones, or one attack's own.
  const circles=(f,i=null)=>T.circlesOf(f,i===null?null:f.index[i]);
  const zone=(f,d,i=null)=>{const z=circles(f,i).findIndex(r=>d<=r+1e-6);return z<0?3:z;};
  // The game's own damage and accuracy at this distance: it places the distance inside the athlete's circles itself.
  // arenaPos and momentum are left out: the game's own movement rules must not run on live positions.
  const table=new Map();
  function at(f,i,d){
   const step=Math.round(clamp(d,2.5,16.4)*20),key=f.id+i+':'+step;let v=table.get(key);
   if(!v){const m=T.movesAtGap({athlete:f.athlete,hp:100,energy:8,momentum:100,moves:f.all},step/20)[f.index[i]];table.set(key,v={damage:m.damage,acc:m.acc});}
   return v;
  }
  const reach=(f,i)=>circles(f,i)[2],charged=(f,i)=>!f.moves[i].ultimate||f.momentum>=100;
  const ready=(f,i)=>charged(f,i)&&f.energy>=f.moves[i].cost&&f.cool[i]<=0;
  const worth=(f,i,d)=>{const m=at(f,i,d);return m.damage*m.acc/100;};
  // Hardest expected hit that reaches this distance. Ready attacks come first, so the pick is always something you can use.
  function bestMove(f,d){
   const list=f.moves.map((_,i)=>i).filter(i=>charged(f,i)&&d<=reach(f,i));if(!list.length)return null;
   const now=list.filter(i=>ready(f,i)),wait=i=>f.energy<f.moves[i].cost?100+f.moves[i].cost:f.cool[i],soon=Math.min(...list.map(wait));
   // Nothing ready: the one that will be ready first, then the cheapest to recover for.
   const from=now.length?now:list.filter(i=>wait(i)<=soon+.05);
   return from.reduce((a,b)=>worth(f,b,d)>worth(f,a,d)?b:a);
  }
  // Semi-lock (Christopher, 2027-01-01): "semi lock on the athlete's best in the farthest range available".
  // Farthest circle with an opponent in it, then the best attack for that distance. Tapped choices win over both.
  function farthest(f,only=null){
   const list=foes(f).map(o=>({o,d:dist(f,o)})).filter(({d})=>only!==null?d<=reach(f,only):bestMove(f,d)!==null).map(x=>({...x,z:Math.min(2,zone(f,x.d,only))}));
   if(!list.length)return null;
   const top=Math.max(...list.map(x=>x.z)),same=list.filter(x=>x.z===top);
   return (same.find(x=>x.o===f.pick.target)||same.reduce((a,b)=>b.d<a.d?b:a)).o;
  }
  function choose(f,dt){
   f.hold-=dt;const rivals=foes(f);
   if(!rivals.length){f.pick={...f.pick,target:null,inRange:false,ready:false};return;}
   const far=Math.max(...f.moves.map((_,i)=>charged(f,i)?reach(f,i):0));
   if(f.manualTarget){
    f.lost=dist(f,f.manualTarget)>far?f.lost+dt:0;
    if(!alive(f.manualTarget)||f.lost>live.targetGrace){f.manualTarget=null;f.lost=0;f.hold=0;}
   }
   if(f.manualMove!==null&&!charged(f,f.manualMove))f.manualMove=null;
   const nearest=rivals.reduce((a,b)=>dist(f,b)<dist(f,a)?b:a),old=f.pick;
   let target=f.manualTarget;
   if(!target){
    const keep=f.hold>0&&old.target&&alive(old.target)&&dist(f,old.target)<=(f.manualMove===null?far:reach(f,f.manualMove));
    target=keep?old.target:farthest(f,f.manualMove)||nearest;
   }
   if(target!==old.target)f.hold=live.autoHold;
   const d=dist(f,target);let move=f.manualMove;
   if(move===null){const b=bestMove(f,d);move=b===null?f.moves.map((_,i)=>i).filter(i=>charged(f,i)).reduce((a,c)=>reach(f,c)>reach(f,a)?c:a):b;}
   f.pick={target,move,d,inRange:d<=reach(f,move),ready:ready(f,move)};
  }
  const shots=[],events=[];let time=0,over=null,serial=0;
  const canFire=f=>!over&&alive(f)&&f.stun<=0&&f.busy<=0&&!f.act&&!f.rec&&f.pick.target&&f.pick.inRange&&f.pick.ready;
  function fire(f){
   if(!canFire(f))return false;
   const i=f.pick.move,m=f.moves[i],p=profile(m,f.athlete),windup=clamp(p.windup/1000*.8,.28,.75);
   f.energy-=m.cost;f.cool[i]=live.cooldown[m.cost]||3;if(m.ultimate)f.momentum=0;
   f.act={i,target:f.pick.target,t:0,windup,m,p};f.busy=windup+live.afterShot;f.stats.shots++;f.manualMove=null;
   events.push({type:'windup',f,m,i});return true;
  }
  // Recover, as in the game: the same energy back, no guard. You stand still and can't attack; moving or being hit stops it, and you keep what you got.
  const spent=f=>f.energy<Math.min(...f.moves.map(m=>m.cost));
  const canRecover=f=>!over&&alive(f)&&!f.rec&&!f.act&&f.busy<=0&&f.stun<=0&&f.energy<live.energyMax-.01;
  function recover(f){
   if(!canRecover(f))return false;
   f.rec={t:0,got:0,goal:Math.min(T.tuning.recoverEnergy,live.energyMax-f.energy),free:false};f.stats.recovers++;events.push({type:'recover',f});return true;
  }
  function stopRecover(f,why){const r=f.rec;if(!r)return;f.rec=null;events.push({type:'recovered',f,got:r.got,why});}
  function release(f){
   const {i,target,m,p}=f.act,d=dist(f,target),v=at(f,i,Math.min(d,reach(f,i))),flight=clamp((.55+d*.06)*Math.sqrt(p.flight/650),.7,1.6);
   // Less accurate attacks lead a runner less well and land a little off. Nothing else is rolled.
   const miss=(1-v.acc/100)*1.9*Math.sqrt(random()),a=random()*2*Math.PI;
   shots.push({id:++serial,f,target,m,i,p,from:{x:f.x,z:f.z},t:0,flight,damage:v.damage,acc:v.acc/100,off:{x:Math.cos(a)*miss,z:Math.sin(a)*miss},spot:{x:target.x,z:target.z},r:m.ultimate?live.blastUltimate:live.blast,locked:false});
   f.act=null;events.push({type:'release',f,m});
  }
  function inside(p){const d=Math.hypot(p.x,p.z),r=R-.45;if(d>r){p.x*=r/d;p.z*=r/d;}}
  // No-pass zone. Each step ends outside everyone's zone, or it isn't taken: you slide around the edge, and nobody is pushed.
  const room=(a,b)=>a.side===b.side?live.mateGap:live.foeGap;
  function walk(f,dt){
   const p={x:f.x+f.vx*dt,z:f.z+f.vz*dt},near=all.filter(o=>o!==f&&alive(o));inside(p);
   const clear=()=>near.every(o=>dist(p,o)>=Math.min(room(f,o),dist(f,o))-1e-9);
   for(let i=0;i<6&&!clear();i++){
    for(const o of near){const d=dist(p,o),r=room(f,o)+1e-6;if(d<r){let x=p.x-o.x,z=p.z-o.z;if(d<1e-6){x=f.x-o.x||1;z=f.z-o.z;}const n=Math.hypot(x,z);p.x=o.x+x/n*r;p.z=o.z+z/n*r;
     // Walking straight at the middle of a zone: pick a side instead of stopping dead.
     const q=Math.hypot(f.vx,f.vz);if(q>.5&&(f.vx*-x+f.vz*-z)/(n*q)>.97){const k=q*dt*.5*(o.slot?1:-1);p.x+=-z/n*k;p.z+=x/n*k;}}}
    inside(p);
   }
   if(clear()){f.x=p.x;f.z=p.z;}else f.vx=f.vz=0;
  }
  function land(s){
   const hit=foes(s.f).filter(o=>dist(o,s.spot)<=s.r);
   for(const o of hit){
    const dealt=Math.min(o.hp,s.damage);o.hp=Math.max(0,o.hp-s.damage);if(o.hp<.05)o.hp=0;
    s.f.stats.dealt+=dealt;s.f.momentum=clamp(s.f.momentum+live.charge.deal,0,100);o.momentum=clamp(o.momentum+live.charge.take,0,100);o.stun=.28;stopRecover(o,'hit');
    if(!o.hp){o.act=null;o.vx=o.vz=0;}
    events.push({type:o.hp?'hit':'ko',f:o,by:s.f,damage:s.damage,m:s.m});
   }
   if(hit.length)s.f.stats.hits++;
   else{if(alive(s.target)){s.target.momentum=clamp(s.target.momentum+live.charge.dodge,0,100);s.target.stats.dodged++;}events.push({type:'miss',f:s.target,by:s.f,spot:s.spot});}
  }
  // Where an athlete hits hardest for their accuracy, averaged over their ordinary attacks.
  const home=new Map();
  function homeGap(f){if(!home.has(f.id)){const [c,m,r]=circles(f),spots=[c*.85,(c+m)/2,m+(r-m)*.6],v=spots.map(d=>f.moves.reduce((s,mv,i)=>s+(mv.ultimate||d>reach(f,i)?0:worth(f,i,d)),0));home.set(f.id,Math.max(3,spots[v.indexOf(Math.max(...v))]));}return home.get(f.id);}
  function think(f,dt){
   const b=f.brain,t=f.pick.target;b.wait-=dt;b.turn-=dt;if(b.turn<0){b.turn=1+random()*2.2;if(random()<.6)b.strafe*=-1;}
   if(!t)return {x:0,z:0};
   // Step out of a red circle, after a human-like delay, and not every time.
   for(const s of shots)if(s.locked&&s.f.side!==f.side&&dist(f,s.spot)<s.r+.25){
    if(!b.dodge.has(s.id))b.dodge.set(s.id,random()<.7?time+.1+random()*.2:Infinity);
    if(time>=b.dodge.get(s.id)){let x=f.x-s.spot.x,z=f.z-s.spot.z,n=Math.hypot(x,z);if(n<.05){x=-(t.z-f.z)*b.strafe;z=(t.x-f.x)*b.strafe;n=Math.hypot(x,z)||1;}x/=n;z/=n;if(Math.hypot(f.x+x*1.5,f.z+z*1.5)>R-.5){const q=x;x=-z*b.strafe;z=q*b.strafe;}return {x,z};}
   }
   if(f.rec)return {x:0,z:0};
   // Out of energy: recover. Running low: recover in a quiet moment. Never start with a shot on the way.
   if(canRecover(f)&&!shots.some(s=>s.f.side!==f.side&&(s.target===f||dist(f,s.spot)<s.r+1))){
    const low=spent(f)||f.energy<live.recover.low&&!(canFire(f)&&b.wait<.3);
    if(low){b.rest??=time+.25+random()*(spent(f)?.5:1.4);if(time>=b.rest){b.rest=null;recover(f);return {x:0,z:0};}}else b.rest=null;
   }
   if(b.wait<=0&&canFire(f)){fire(f);b.wait=.35+random()*.9;}
   const d=dist(f,t)||1,ux=(t.x-f.x)/d,uz=(t.z-f.z)/d,gap=Math.min(homeGap(f),reach(f,f.pick.move)*.95),k=clamp((d-gap)/1.2,-1,1);
   let x=ux*k-uz*b.strafe*.6,z=uz*k+ux*b.strafe*.6;
   const edge=Math.hypot(f.x,f.z)/R;if(edge>.8){const q=(edge-.8)*5;x-=f.x/R*q*1.4;z-=f.z/R*q*1.4;if(edge>.93)b.strafe*=-1;}
   const n=Math.hypot(x,z);return n>.15?{x:x/Math.max(1,n),z:z/Math.max(1,n)}:{x:0,z:0};
  }
  const input={x:0,z:0};
  function step(dt){
   if(over)return;time+=dt;
   for(const f of all){
    if(!alive(f))continue;
    f.cool=f.cool.map(c=>Math.max(0,c-dt));f.busy=Math.max(0,f.busy-dt);f.stun=Math.max(0,f.stun-dt);
    choose(f,dt);
    const go=f.human?{...input}:think(f,dt),n=Math.hypot(go.x,go.z);if(n>1){go.x/=n;go.z/=n;}
    if(f.rec){
     const r=f.rec;r.t+=dt;if(n<.05)r.free=true;
     if(n>.25&&(r.free||r.t>live.recover.grace))stopRecover(f,'move');
     else{
      go.x=go.z=0;const add=Math.min(r.goal-r.got,r.t>live.recover.settle?T.tuning.recoverEnergy/(live.recover.time-live.recover.settle)*dt:0);r.got+=add;f.energy=Math.min(live.energyMax,f.energy+add);
      if(r.got>=r.goal-1e-6)stopRecover(f,'done');
     }
    }
    const speed=f.speed*(f.act?live.windupMove:1)*(f.stun>0?.35:1),ease=1-Math.exp(-dt*14);
    f.vx+=(go.x*speed-f.vx)*ease;f.vz+=(go.z*speed-f.vz)*ease;walk(f,dt);
    if(f.act){f.act.t+=dt;if(!alive(f.act.target)){f.act=null;f.busy=.1;}else if(f.act.t>=f.act.windup)release(f);}
   }
   for(const s of shots){
    s.t+=dt;
    if(!s.locked){
     if(alive(s.target)){const left=s.flight-s.t;s.spot={x:s.target.x+s.target.vx*left*s.acc+s.off.x,z:s.target.z+s.target.vz*left*s.acc+s.off.z};inside(s.spot);}
     if(s.t>=s.flight*live.lockAt){s.locked=true;events.push({type:'lock',s});}
    }
    if(s.t>=s.flight){s.done=true;land(s);}
   }
   for(let i=shots.length-1;i>=0;i--)if(shots[i].done)shots.splice(i,1);
   const hp=side=>all.filter(f=>f.side===side).reduce((n,f)=>n+f.hp,0),us=hp('us'),them=hp('them');
   if(!us||!them||time>=live.clock){over={winner:us===them?null:us>them?'us':'them',time,byClock:us>0&&them>0};events.push({type:'over',...over});}
  }
  const me=all.find(f=>f.human)||null;
  // Tap an attack to aim it; tap the lit one to fire. Returns what happened.
  function tapMove(i){if(!me||!alive(me)||!charged(me,i))return 'no';if(me.pick.move===i){return fire(me)?'fired':'wait';}me.manualMove=i;choose(me,0);return 'aimed';}
  function tapTarget(o){if(!me||!alive(me))return;me.manualTarget=!o||me.manualTarget===o||!alive(o)?null:o;me.lost=0;me.hold=0;choose(me,0);}
  return {R,all,me,shots,input,step,fire,canFire,recover,canRecover,spent,tapMove,tapTarget,circles,zone,at,reach,ready,charged,alive,foes,dist,homeGap,farthest,bestMove,choose,get time(){return time;},get over(){return over;},events:()=>events.splice(0)};
 }
 return {live,create};
})();
if(typeof module==='object'&&module.exports)module.exports=JAYOLive;
