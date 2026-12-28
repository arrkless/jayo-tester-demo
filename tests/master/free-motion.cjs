'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M,P}=Function(['data.js','turn.js','probability.js'].map(read).join('\n')+';return {T:TurnEngine,R:ROSTER,M:MOVES,P:JAYOProbability}')();
const f=(a,size)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:0,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let count=0;
for(const size of [1,3])for(const a of R)for(const [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0],[1,-1],[-1,1]]){
 const p=f(a,size),e=f(R.find(v=>v.id!==a.id),size);T.startMovement([p,e],8);
 const original={...e.arenaPos};
 for(let j=0;j<180;j++){const old={...p.arenaPos};T.freeMove(p,e,dx,dy,1,1/60);
  assert.equal(p.energy,0);assert.equal(e.energy,0);assert.deepEqual(e.arenaPos,original);assert(Math.hypot(p.arenaPos.x,p.arenaPos.z)<=T.movement.R+1e-6);assert(gap(p.arenaPos,e.arenaPos)>=T.movement.MIN-1e-6);assert(Math.abs(p.gap-gap(p.arenaPos,e.arenaPos))<1e-6);assert.equal(p.gap,e.gap);
  for(let k=0;k<=4;k++){const t=k/4,q={x:old.x+(p.arenaPos.x-old.x)*t,z:old.z+(p.arenaPos.z-old.z)*t};assert(gap(q,e.arenaPos)>=T.movement.MIN-1e-6);}
  count++;
 }
}
for(const a of R){const p=f(a,1),e=f(R.find(v=>v.id!==a.id),1);T.startMovement([p,e],8);const start={...p.arenaPos};const slow=T.freeMove(p,e,1,0,.5,.05);p.arenaPos={...start};T.syncDistance([p,e]);const fast=T.freeMove(p,e,1,0,1,.05);assert(fast.travel>slow.travel*1.9);p.arenaPos={...start};T.syncDistance([p,e]);T.applyInjury(p,'leg',30);const limp=T.freeMove(p,e,1,0,1,.05);assert(limp.travel<fast.travel*.7);
 p.energy=6;e.energy=6;for(let i=0;i<8;i++){const action=T.chooseAction([p],0,e,1,-Infinity,P.rng(i+31),'rotation',true);assert.equal(action.kind,'move');if(action.plan){const en=p.energy;T.commitFreePlan(p,e,action.plan);assert.equal(p.energy,en-action.plan.cost);}assert(T.canUse(p,p.moves[action.index]));count++;}
}
const a=f(R[0],1),b=f(R[1],1);T.startMovement([a,b],2.5);assert.equal(T.freeMove(a,b,0,-1,1,.05),null);T.startMovement([a,b],16.4);assert.equal(T.freeMove(a,b,0,1,1,.05),null);a.energy=b.energy=6;
const state={p:[a],e:[b],pi:0,ei:0,round:1,step:0,mode:1,rules:'rotation',lastSwitch:{p:-Infinity,e:-Infinity},order:['p','e'],turn:'p',freeMovement:true};
const snap=P.snapshot(state,1);assert(snap.freeMovement);const moves=P.legal(snap);assert(moves.length&&moves.every(x=>x.kind==='move'&&!x.plan));assert([0,.5,1].includes(P.rollout(snap,P.rng(64),null,moves[0])));
// Exercise the actual paid pointer/RAF path against the engine.
class El{
 constructor(w=390,h=530){this.clientWidth=w;this.clientHeight=h;this.dataset={};this.style={setProperty:(k,v)=>this.style[k]=v,backgroundSize:'920px 530px',backgroundPosition:'50% 0px'};this.children=[];this.offsetLeft=0;this.offsetTop=0;this.handlers={};this.classList={add(){},remove(){},contains(){return true;}};}
 append(el){this.children.push(el);el.parentNode=this;}prepend(el){this.append(el);}after(el){this.parentNode.append(el);}setAttribute(){}addEventListener(k,f){(this.handlers[k]??=[]).push(f);}getContext(){return new Proxy({},{get:(t,k)=>t[k]??(()=>{})});}getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}setPointerCapture(){}dispatch(k,v={}){const e={type:k,pointerId:1,button:0,clientX:50,clientY:50,target:{tagName:'BUTTON'},preventDefault(){this.defaultPrevented=true;},stopImmediatePropagation(){this.stopped=true;},...v};for(const h of this.handlers[k]||[]){h(e);if(e.stopped)break;}return e;}
}
const stage=new El(),bg=new El(),vignette=new El(),control=new El(),stick=new El(100,100),status=new El(),pEl=new El(),eEl=new El();pEl.offsetLeft=52;pEl.offsetTop=260;eEl.offsetLeft=242;eEl.offsetTop=220;stage.append(vignette);stage.append(control);control.append(stick);control.append(status);control.dataset.defensePhase='idle';
const map={'#stage':stage,'.arena-bg':bg,'.vignette':vignette,'#evadeControl':control,'#evadeStick':stick,'#evadeStatus':status,'#pFighter':pEl,'#eFighter':eEl};
let time=100,callbacks=[],frame=null;
const window=new El();window.JAYOArena3D={status:()=>({ready:true}),framing:f=>{frame=f;},view:()=>({A:{f:640,h:3.9,d:17.5,y:120,pivot:5.2},k:920/900,left:(390-920)/2,top:0,CX:450})};const steps=[],halts=[];window.JAYORigs={clearMotion(){},move(){throw Error("neutral gait must use accepted travel");},freeLocomotion(side,v){steps.push({side,...v});},haltFree(side){halts.push(side);}};
const context={window,document:{createElement:()=>new El(),querySelector:s=>map[s]||null},TurnEngine:T,performance:{now:()=>time},requestAnimationFrame:cb=>{callbacks.push(cb);return callbacks.length;},getComputedStyle:()=>({width:'95',height:'170'}),matchMedia:()=>({matches:false}),devicePixelRatio:1,Path2D:class{moveTo(){}lineTo(){}closePath(){}}};
vm.runInNewContext(['orbit.js','rings3d.js','ranges.js'].map(read).join('\n'),context);
const v=window.JAYORanges,advance=dt=>{time+=dt;const q=callbacks;callbacks=[];for(const cb of q)cb(time);};
const p=f(R[0],1),e=f(R[1],1);T.startMovement([p,e]);p.energy=6;const origin={...p.arenaPos},initialGap=p.gap;v.sync(p,e,'p',true);v.open({actor:p,target:e,continuous:true,step:(...args)=>T.paidNeutralMove(p,e,...args),stop(){}});
assert.equal(control.children.find(x=>x.id==='rangeMoveOnly').hidden,true);assert.equal(control.dataset.positioning,'true');
stick.dispatch('pointerdown',{clientX:50,clientY:50});stick.dispatch('pointermove',{clientX:50,clientY:15});for(let i=0;i<120;i++)advance(1000/60);assert(gap(p.arenaPos,origin)>4);assert.equal(p.energy,3);assert(p.gap<initialGap);assert(steps.length>20&&steps.every(s=>s.side==='p'&&s.travel>0&&s.seconds>0&&s.dy<0));assert(v.project(p.arenaPos).y>v.project(e.arenaPos).y);
stick.dispatch('pointerup',{clientX:50,clientY:15});assert(halts.includes('p'));const end={...p.arenaPos};for(let i=0;i<90;i++)advance(16);assert.deepEqual(p.arenaPos,end);
p.energy=8;p.neutralCredit=0;const beforeOrbit=v.camera.yaw,orbitGap=p.gap;window.dispatch('keydown',{key:'ArrowRight',shiftKey:true});for(let i=0;i<20;i++)advance(16);window.dispatch('keyup',{key:'ArrowRight'});assert(steps.some(s=>s.dx>0&&Math.abs(s.dy)<.001));const endKey={...p.arenaPos};assert(gap(end,endKey)>.1);assert(v.camera.yaw<beforeOrbit);assert(Math.abs(p.gap-orbitGap)<.03);for(let i=0;i<20;i++)advance(16);assert.deepEqual(p.arenaPos,endKey);
p.energy=8;p.neutralCredit=0;const beforeRetreat=p.gap;window.dispatch('keydown',{key:'ArrowDown',shiftKey:true});for(let i=0;i<30;i++)advance(16);window.dispatch('keyup',{key:'ArrowDown'});assert(p.gap>beforeRetreat);window.dispatch('keydown',{key:'ArrowDown',shiftKey:true});for(let i=0;i<360;i++)advance(16);window.dispatch('keyup',{key:'ArrowDown'});assert(Math.abs(Math.hypot(p.arenaPos.x,p.arenaPos.z)-T.movement.R)<1e-6);assert(Math.abs(v.project(p.arenaPos).x-stage.clientWidth*.24)<1e-6);assert(Math.abs(v.project(p.arenaPos).y-stage.clientHeight*.85)<1e-6);
p.energy=8;p.neutralCredit=0;const atRim={...p.arenaPos},rimYaw=v.camera.yaw;
window.dispatch('keydown',{key:'ArrowRight',shiftKey:true});for(let i=0;i<30;i++)advance(16);window.dispatch('keyup',{key:'ArrowRight'});
assert(gap(atRim,p.arenaPos)>1.8);assert(Math.abs(Math.hypot(p.arenaPos.x,p.arenaPos.z)-T.movement.R)<1e-6);assert(v.camera.yaw<rimYaw);assert(p.energy<8);
window.dispatch('keydown',{key:'ArrowLeft',shiftKey:true});for(let i=0;i<30;i++)advance(16);window.dispatch('keyup',{key:'ArrowLeft'});
assert(gap(atRim,p.arenaPos)<.15);assert(Math.abs(v.project(p.arenaPos).x-stage.clientWidth*.24)<1e-6);
p.energy=0;p.neutralCredit=0;const empty={...p.arenaPos};stick.dispatch('pointerdown',{clientX:50,clientY:80});advance(16);advance(16);assert.deepEqual(p.arenaPos,empty);p.energy=6;stick.dispatch('pointerdown',{clientX:50,clientY:80});advance(16);advance(16);v.stopMotion();control.dataset.defensePhase='aim';const aiming={...p.arenaPos};for(let i=0;i<30;i++)advance(16);assert.deepEqual(p.arenaPos,aiming);assert(!stick.dispatch('pointerdown',{clientX:80,clientY:50}).stopped,'Aim receives the shared joystick');
assert(read('app.js').includes('continuous:true,step:freeStep'));assert(read('app.js').includes('TurnEngine.paidNeutralMove(p(),e()'));assert(!read('app.js').includes('TurnEngine.moveOnly('));assert(read('app.js').includes('TurnEngine.commitFreePlan(e(),p(),action.plan)'));
console.log('PASS',count,'continuous movement and AI choices; '+R.length+' athletes, both team sizes, paid live and AI movement, no separate turn use, legal boundaries, injury, faster sprint, joystick hold/release, keyboard, and combat input isolation.');
