'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8'),O=require(path.join(root,'orbit.js'));
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const f=(a,size)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:8,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,`${a} ≠ ${b}`);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const duration=p=>Math.round(Math.max(440,Math.min(920,(p.step===2?590:390)+p.travel*75+(p.mode==='retreat'?60:0))));
let count=0;
for(const size of [1,3])for(const a of R)for(const side of ['p','e'])for(const dir of [-1,1]){
 const p=f(a,size),e=f(R.find(v=>v.id!==a.id),size);T.startMovement([p,e],8);
 const actor=side==='p'?p:e,target=side==='p'?e:p,start={...actor.arenaPos},other={...target.arenaPos},initial=O.bearing(p.arenaPos,e.arenaPos);
 const plans=[1,2].map(n=>T.moveCandidate(actor,target,dir,0,n));assert(plans.every(Boolean));
 const rates=plans.map(plan=>{
  let angle=initial,old=initial,peak=0;for(let j=0;j<=60;j++){
   const pos=mix(start,plan.pos,O.progress(j/60)),pp=side==='p'?pos:other,ee=side==='p'?other:pos;
   angle=O.heading(pp,ee,angle);
   const rel=O.rotate({x:ee.x-pp.x,z:ee.z-pp.z},angle);
   near(rel.z,0);near(rel.x,Math.hypot(ee.x-pp.x,ee.z-pp.z));assert(Math.abs(angle-old)<.15);peak=Math.max(peak,Math.abs(angle-old)*60/duration(plan));old=angle;count++;
  }
  assert(Math.sign(O.delta(initial,angle))===-dir,'correct opponent-relative orbit direction');
  return peak;
 });
 assert(rates[1]>rates[0],'Sprint rotates faster than step at equal spacing');
 T.commitMovement(actor,target,plans[1]);assert.deepEqual(actor.arenaPos,plans[1].pos);assert.deepEqual(target.arenaPos,other);
}
let yaw=0;for(let i=0;i<=720;i++){const a=i*Math.PI/180,p={x:0,z:0},e={x:5*Math.cos(a),z:5*Math.sin(a)};yaw=O.heading(p,e,yaw);near(yaw,a);count++;}
for(const a of R){const p=f(a,1),e=f(R.find(v=>v.id!==a.id),1);T.startMovement([p,e],8);const healthy=T.moveCandidate(p,e,1,0,1);T.applyInjury(p,'leg',30);const injured=T.moveCandidate(p,e,1,0,1);assert(injured.travel<healthy.travel);assert(!T.moveCandidate(p,e,1,0,2));count++;}
const wall=f(R[0],1),rival=f(R[1],1);T.startMovement([wall,rival],16.4);assert(!T.moveCandidate(wall,rival,0,1,2));near(O.heading(wall.arenaPos,rival.arenaPos,O.bearing(wall.arenaPos,rival.arenaPos)),O.bearing(wall.arenaPos,rival.arenaPos));
// Drive the actual renderer with mock DOM and real perspective math/frame clock.
class El{
 constructor(w=390,h=530){this.clientWidth=w;this.clientHeight=h;this.dataset={};this.style={setProperty:(k,v)=>this.style[k]=v,backgroundSize:'920px 530px',backgroundPosition:'50% 0px'};this.children=[];this.offsetLeft=0;this.offsetTop=0;this.classList={add(){},remove(){},contains(){return true;}};}
 append(el){this.children.push(el);el.parentNode=this;}prepend(el){this.append(el);}after(el){this.parentNode.append(el);}setAttribute(){}addEventListener(){}getContext(){return new Proxy({},{get:(t,k)=>t[k]??(()=>{})});}
}
const stage=new El(),bg=new El(),vignette=new El(),control=new El(),stick=new El(),status=new El(),pEl=new El(),eEl=new El();pEl.offsetLeft=52;pEl.offsetTop=260;eEl.offsetLeft=242;eEl.offsetTop=220;stage.append(vignette);stage.append(control);control.append(stick);control.append(status);control.dataset.defensePhase='idle';
const map={'#stage':stage,'.arena-bg':bg,'.vignette':vignette,'#evadeControl':control,'#evadeStick':stick,'#evadeStatus':status,'#pFighter':pEl,'#eFighter':eEl};
let time=100,callbacks=[],frame=null,pan=0,ready=true,reduced=false;
const window=new El();window.JAYOArena3D={status:()=>({ready}),framing:f=>{frame=f;},panHorizontal:x=>{pan=x;},view:()=>({A:{f:640,h:3.9,d:17.5,y:120,pivot:5.2},k:920/900,left:(390-920)/2,top:0,CX:450})};window.JAYORigs={clearMotion(){},positionMove(){}};const context={window,document:{createElement:()=>new El(),querySelector:s=>map[s]||null},TurnEngine:T,performance:{now:()=>time},requestAnimationFrame:cb=>{callbacks.push(cb);return callbacks.length;},getComputedStyle:()=>({width:'95',height:'170'}),matchMedia:()=>({matches:reduced}),devicePixelRatio:1,Path2D:class{moveTo(){}lineTo(){}closePath(){}}};
vm.runInNewContext(['orbit.js','rings3d.js','ranges.js'].map(read).join('\n'),context);
const v=window.JAYORanges,advance=dt=>{time+=dt;const q=callbacks;callbacks=[];for(const cb of q)cb(time);};
const p=f(R[0],1),e=f(R[1],1);T.startMovement([p,e]);v.sync(p,e,'p',true);advance(16);near(v.camera.yaw,O.bearing(p.arenaPos,e.arenaPos)+O.DUEL_ANGLE);assert(v.camera.locked);near(v.project(p.arenaPos).x,stage.clientWidth*.24);near(v.project(p.arenaPos).y,stage.clientHeight*.85);assert(v.project(p.arenaPos).y>v.project(e.arenaPos).y);assert(v.project(p.arenaPos).x<v.project(e.arenaPos).x);
const startYaw=v.camera.yaw,plan=T.moveCandidate(p,e,1,0,2);T.commitMovement(p,e,plan);v.sync(p,e,'p',false,{side:'p',plan});const ms=v.duration();assert(ms>0);advance(ms/2);assert(Math.abs(v.camera.yaw-startYaw)>.02);near(frame.yaw,v.camera.yaw);advance(ms/2);near(v.camera.yaw,O.bearing(p.arenaPos,e.arenaPos)+O.DUEL_ANGLE);assert(v.camera.locked);near(v.project(p.arenaPos).x,stage.clientWidth*.24);near(v.project(p.arenaPos).y,stage.clientHeight*.85);assert(v.project(p.arenaPos).y>v.project(e.arenaPos).y);assert(v.project(p.arenaPos).x<v.project(e.arenaPos).x);
const held=v.camera.yaw;advance(1000);near(v.camera.yaw,held);assert.deepEqual(p.arenaPos,plan.pos);
v.lockOrbit(12);stage.dataset.cine='windup';const def=T.moveCandidate(e,p,1,0,1);T.commitMovement(e,p,def);v.sync(p,e,'p',true,{settled:true});advance(20);near(v.camera.yaw,held);stage.dataset.cine='';v.sync(p,e,'p');advance(30);near(v.camera.yaw,held);v.lockOrbit(13,false);advance(30);near(v.camera.yaw,held);v.lockOrbit(12,false);for(let j=0;j<70;j++)advance(16);near(v.camera.yaw,O.bearing(p.arenaPos,e.arenaPos)+O.DUEL_ANGLE,.001);
// Reactive dodge: the lens, FX and floor slide horizontally without changing
// the locked world projection or gameplay coordinates. Enemy movement never trucks.
v.lockOrbit(42);const orig={...p.arenaPos},projection=v.project(orig),lockedYaw=v.camera.yaw;
const right=O.rotate({x:1.6,z:0},-lockedYaw),left=O.rotate({x:-1.6,z:0},-lockedYaw);
const move=q=>({x:orig.x+q.x,z:orig.z+q.z});
v.track('p',move(right));for(let j=0;j<40;j++)advance(16);assert(pan< -1);near(v.dodgePan,pan);near(v.project(orig).x,projection.x);near(v.project(orig).y,projection.y);near(v.camera.yaw,lockedYaw);assert.deepEqual(p.arenaPos,orig);assert.equal(stage.style['--dodge-pan'],pan.toFixed(3)+'px');
v.track('p',move(left));for(let j=0;j<40;j++)advance(16);assert(pan>1);near(v.camera.yaw,lockedYaw);
v.track('p',move(O.rotate({x:0,z:1.2},-lockedYaw)));for(let j=0;j<40;j++)advance(16);near(pan,0);
v.track('e',move(right));for(let j=0;j<40;j++)advance(16);near(pan,0);
v.track('p',move(right));for(let j=0;j<40;j++)advance(16);assert(pan< -1);v.track('p',null);v.lockOrbit(42,false);for(let j=0;j<60;j++)advance(16);near(pan,0);
const button=stage.children.find(x=>x.id==='rangeCamera');button.onclick();const fixed=v.camera.yaw;const another=T.moveCandidate(p,e,-1,0,1);T.commitMovement(p,e,another);v.sync(p,e,'p',false,{side:'p',plan:another});advance(v.duration()+20);near(v.camera.yaw,fixed);assert(!v.camera.locked);
ready=false;button.onclick();advance(16);near(v.camera.yaw,0);
assert(read('app.js').includes('finally{window.JAYORanges?.lockOrbit(token,false);}'));assert(read('arena3d.js').includes('gl.uniform2f(u.orbitCenter,pivot?.x??0,pivot?.z??A.pivot)'));assert(read('arena3d.js').includes('yaw=ranged()?aim(now)'));assert(read('index.html').indexOf('orbit.js?v=dodge-pan-1')<read('index.html').indexOf('ranges.js?v='));
console.log('PASS',count,'camera orbit samples, 18 athletes, both sides + team sizes, sprint speed, injury, full 360, persisted positions; live projection, camera lock and fallback.');
