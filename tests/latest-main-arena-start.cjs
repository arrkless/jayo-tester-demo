const {readFileSync}=require('node:fs'), assert=require('node:assert/strict'),vm=require('node:vm');
const path=require('node:path'),dist=path.resolve(process.argv[2]||'site','latest-main');
const src=f=>readFileSync(path.join(dist,f),'utf8');
const maps=['sunstone','future','coliseum','jade','paradise'];
const source=src('arena3d.js');
const gate=source.slice(source.indexOf('async function prepareBattle('),source.indexOf('async function load(id)'));
const selection=src('select.js').split(' start.onclick=async()=>{')[1].split('\n back.onclick=')[0];
function makeGate(id,behavior){
 let now=0,ticks=0;
 const ctx={ARENA:Object.fromEntries(maps.map(m=>[m,{}])),failed:false,status:{ready:true,id:'sunstone',error:null},current:{id:'sunstone'},wanted:'sunstone',performance:{now:()=>now},prepare:m=>{ctx.wanted=m;},setTimeout:f=>{now+=60;ticks++;behavior(ctx,ticks);f();}};
 vm.createContext(ctx); const fn=vm.runInContext(gate+'\nprepareBattle',ctx);
 return {invoke:()=>fn(id,180),ticks:()=>ticks,ctx};
}
(async()=>{
 for(const map of maps){
  const g=makeGate(map,(c,t)=>{if(t===2){c.current={id:map};c.status={ready:true,id:map,error:null}}});
  await g.invoke();assert.equal(g.ticks(),map==='sunstone'?0:2); 
 }
 const stall=makeGate('jade',()=>{});await assert.rejects(stall.invoke(),/timed out/);
 const failure=makeGate('future',(c)=>{c.status.error='GPU upload failed'});await assert.rejects(failure.invoke(),/GPU upload failed/);
 const stale=makeGate('paradise',(c)=>{c.wanted='coliseum'});await assert.rejects(stale.invoke(),/selection changed/);
 const orbit=require(path.join(dist,'orbit.js')), p={x:-4,z:0},e={x:4,z:0},yaw=orbit.heading(p,e,0,orbit.DUEL_ANGLE);
 for(const [w,h] of [[390,460],[430,510],[1100,700]]){
  const positions=maps.map(map=>{const unit=orbit.floorUnit(map),f=orbit.lockedFrame(p,yaw,w,h,unit);return [p,e].flatMap(q=>{const t=orbit.lockedFlat(q,yaw,f);return [t.x,t.y,t.scale*unit]})});
  for(const row of positions)row.forEach((v,i)=>assert.ok(Math.abs(v-positions[0][i])<1e-8));
 }
 for(const fail of [false,true]){
  let release,done=0,sets=[],calls=0;const waiting=new Promise(r=>release=r);
  const ctx={starting:false,start:{disabled:false,firstElementChild:{}},back:{},arenaCards:[{},{}],step:'arena',holds:x=>x,arena:'jade',editionSelect:null,window:{JAYOArena3D:{prepareBattle:async id=>{assert.equal(id,'jade');calls++;if(calls===1){await waiting;if(fail)throw Error('bad');}}},JAYORigs:{keepOnly(){},set:(side,id)=>{sets.push([side,id]);}}},done:()=>done++,console:{warn(){}},setTimeout,clearTimeout};
  vm.createContext(ctx);
  const handler=vm.runInContext('(async()=>{'+selection.slice(0,selection.lastIndexOf(' };'))+'})',ctx);
  const start=handler();assert.equal(done,0);assert.equal(ctx.start.disabled,true);assert.equal(sets.length,0);
  await handler();assert.equal(calls,1);release();await start;assert.equal(ctx.start.disabled,false);
  assert.equal(done,fail?0:1);assert.equal(sets.length,fail?0:2);if(fail)assert.equal(ctx.start.firstElementChild.textContent,'Retry loading arena');
 }
 console.log('PASS: 5 chosen-map readiness gates, wrong-map/timeout/GPU failure, 5-map camera parity at 3 viewport sizes, selector hold/retry and double-click protection.');
})().catch(e=>{console.error(e);process.exitCode=1});
