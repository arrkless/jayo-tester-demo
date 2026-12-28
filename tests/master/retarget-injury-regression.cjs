'use strict';
// Release gate: exercises the real exported rigs, corrective files, terminal
// combat contact, reaction dispatch and health-to-idle rendering path. The GL
// adapter records bone uniforms and draw calls; no fake animation data.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const A=require(path.join(root,'combat-assist.js')),I=require(path.join(root,'injury-ui.js')),Cues=require(path.join(root,'anime-cues.js')),Sports=require(path.join(root,'sport-motion.js'));
const app=read('app.js'),rigs=read('rigs.js'),css=read('rally.css'),html=read('index.html');
const clips={body:'Body_Recoil',head:'Head_Clutch',arm:'Arm_Grab',leg:'Limp'};
const ids=['men-soccer-erling-haaland','men-cricket-virat-kohli'];
for(const [region,clip] of Object.entries(clips))assert.equal(I.clipForRegion(region),clip);
function extract(begin,end){const a=app.indexOf(begin),b=app.indexOf(end,a+begin.length);assert(a>=0&&b>a,'Production function missing '+begin);return app.slice(a,b);}
const renderSync=extract('function syncFighterVisuals(', 'function render(');
const reactionHelpers=extract('const reactionClip=', '\nconst ');
const timingHelper=extract('const reactionTiming=', '\nconst ');
const presentation=extract('function react(', 'function banner(');
const finish=extract('  function finish(cancelled=false)', '  function offerVolley(');
assert(app.includes('syncFighterVisuals(pf,ef);'),'Live render must sync fighter injury pose');
assert(app.includes('const contact=await animateTrackingContact('),'Actual battle must use tested contact handler');
assert(app.includes('TurnEngine.apply(actor,target,move,result);'),'Live battle must apply terminal damage');
assert(html.includes('injury-ui.js?')&&html.indexOf('injury-ui.js?')<html.indexOf('app.js?'),'Injury mapping must load before app');
for(const [region,key] of [['leg','v96LimpIdle'],['arm','v96ArmIdle']]){
 assert(css.includes('data-impairment="true"][data-injury="'+region+'"]:not(.rig-ready) img{animation:'+key));assert(css.includes('@keyframes '+key));
}
const mk=(id,size,rules)=>{const athlete=T.profileAthlete({...R.find(a=>a.id===id),rating:8,battleSize:size,battleRules:rules,depth:'mid'});return {athlete,hp:100,energy:8,momentum:100,guard:null,withdrawn:false,moves:T.buildMoves(athlete,M)};};
let now=0,raf=[],playCalls=[],pulseCalls=[],uiCalls=[],fxCalls=[],cueCalls=[];
const hosts={},records={},elements={};
function glFor(side){
 const metrics=records[side]={bones:null,draws:0,uploads:0};
 const gl=new Proxy({
  getShaderParameter:()=>true,getProgramParameter:()=>true,getExtension:()=>null,getUniformLocation:(p,k)=>k,getError:()=>0,NO_ERROR:0,
  uniformMatrix4fv:(loc,tr,v)=>{assert(v.every(Number.isFinite),'non-finite GPU matrix');if(loc==='bones[0]'){metrics.bones=Array.from(v);metrics.uploads++;}},
  bufferSubData:(target,off,v)=>{assert(v.every(Number.isFinite),'non-finite corrective vertex');},
  drawElements:(...args)=>{assert(metrics.bones,'draw without skeletal transform');metrics.draws++;}
 },{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&k===k.toUpperCase())return k;if(typeof k==='string'&&k.startsWith('create'))return ()=>({});return ()=>{};}});
 return gl;
}
for(const side of ['p','e']){
 const gl=glFor(side),klass=new Set(),img={getAttribute(){return this.src},src:'',alt:''};
 const h=hosts[side]={dataset:{},img,append(c){this.canvas=c;},classList:{add:n=>klass.add(n),remove:n=>klass.delete(n),contains:n=>klass.has(n)}};
 h.canvasFactory=()=>({clientWidth:260,clientHeight:360,width:0,height:0,setAttribute(){},getContext:()=>gl,toDataURL:()=> 'data:image/png;base64,QA'});
}
let canvasIndex=0;
const document={querySelector:k=>k==='#pFighter'?hosts.p:k==='#eFighter'?hosts.e:null,createElement:()=>hosts[canvasIndex++===0?'p':'e'].canvasFactory(),getElementById:()=>null};
const win={JAYOSportMotion:Sports,JAYOAnimeCues:{contact(layer,point,from,result,profile,reduce){cueCalls.push({result,kind:Cues.kind(result),point,from,reduce});}},JAYOInjury:I,JAYOCombatAssist:A,JAYOCounter:{returnLane:()=>null,end:()=>null},JAYOEvade:{trackingEnd(){}},JAYOTimingHUD:{clear(){}}};
const ctx=vm.createContext({window:win,document,performance:{now:()=>now},setTimeout,Response,DecompressionStream,Uint32Array,requestAnimationFrame(fn){raf.push(fn);return raf.length;},devicePixelRatio:1,matchMedia:()=>({matches:false}),Blob,TextDecoder,DataView,Uint8Array,console,createImageBitmap:async()=>({close(){}}),fetch:async url=>{const file=path.join(root,url.split('?')[0]);if(!fs.existsSync(file))return {ok:false};const b=fs.readFileSync(file);return new Response(b);}});
vm.runInContext(read('data.js'),ctx);
vm.runInContext(rigs,ctx);
const api=win.JAYORigs;
function step(ms=100){now+=ms;const pending=raf;raf=[];for(const f of pending)f(now);}
const play=api.play;api.play=(side,clip,freeze,timing)=>{playCalls.push({side,clip,freeze});return play(side,clip,freeze,timing);};
const health=api.health;api.health=(side,hp,region,severity)=>{uiCalls.push({side,hp,region,severity});return health(side,hp,region,severity);};
function $ (id){if(id==='#pFighter')return hosts.p;if(id==='#eFighter')return hosts.e;if(id==='#pFighter img')return hosts.p.img;if(id==='#eFighter img')return hosts.e.img;return elements[id]??=( {dataset:{},style:{setProperty(){}}});}
const diff=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const snap=side=>{assert(records[side].bones&&records[side].draws>0,'no rendered bone uniforms');return records[side].bones.slice();};
const effect=(kind,p,d,text)=>{fxCalls.push({kind,text});return {dataset:{},style:{setProperty(){}},remove(){}};};
const P={};
const ui=Function('window','TurnEngine','$','asset','pos','pulse','effect','fxElement','reduced','guardClip','formatDamage','setTimeout','p','e',reactionHelpers+'\n'+timingHelper+'\n'+presentation+'\n'+renderSync+';return {react,showInjury,syncFighterVisuals};')(win,T,$,a=>a.id,()=>({x:100,y:100}),(x,name)=>pulseCalls.push(name),effect,(kind,x,y,text)=>effect(kind,{x,y},0,text),()=>false,()=> 'Body_Shield',n=>String(n),()=>{},()=>P.p,()=>P.e);
const cosmeticHelpers=extract('const regionalChoreo=', 'function entrance(');
const execFinish=Function('deps', 'const {stageEl,trackingCue,ball,trackingClear,manual,timingStarted,window,aiTiming,TurnEngine,shot,base,radius,receiver,a,cp,banner,effect,reduced,p,e,guardClip,deflectSoccerBall,camera,burst,react,showInjury,formatDamage,resolve,signature,$,pulse,reactionTiming,evadeClip,from,pos,stillComing,keeper,save:savedPose,saves,playSave,bomb,quake,dodged,bombLanding,floorY,tp,volleyFrom,holdSavedBall,stayDown,dodgePast,path,sender}=deps;let save=savedPose;'+cosmeticHelpers+finish+'\nfinish();');
function terminal(shot,error,receiver,deflected){
 let actual;const before=cueCalls.length;
 execFinish({stillComing:()=>0,keeper:false,save:null,saves:()=>false,playSave(){},bomb:false,quake:false,dodged:false,bombLanding(){},floorY:100,tp:shot.profile,volleyFrom:{},holdSavedBall(){},stayDown(){},dodgePast(){},path:null,sender:receiver==='p'?'e':'p',from:{x:5,y:20},pos:()=>({x:100,y:100}),signature:null,$,pulse:(el,name)=>pulseCalls.push(name),reactionTiming:Function(timingHelper+';return reactionTiming')(),evadeClip:()=> 'Sidestep_Dodge',stageEl:{dataset:{}},trackingCue(){},ball:null,trackingClear(){},manual:false,timingStarted:false,window:win,aiTiming:error,TurnEngine:T,shot,base:{x:100,y:100},radius:80,receiver,a:(receiver==='p'?P.e:P.p).athlete,cp:{},banner(){},effect,reduced:()=>false,p:()=>P.p,e:()=>P.e,guardClip:()=> 'Body_Shield',deflectSoccerBall:async()=>{},camera(){},burst:null,react:ui.react,showInjury:ui.showInjury,formatDamage:n=>String(n),resolve:r=>actual=r});
 assert.equal(cueCalls.length,before+1,'each resolved contact needs exactly one cosmetic dispatch');
 const cue=cueCalls.at(-1);assert.equal(cue.result,actual);assert.equal(cue.kind,Cues.kind(actual));assert(Number.isFinite(cue.point.x)&&Number.isFinite(cue.point.y));
 return actual;
}
function contactShot(actor,target,region,{power=false,depth=0}={}){
 const move=actor.moves.find(m=>m.type==='Attack'&&!m.ultimate);
 const m=power?{...move,damage:Math.max(move.damage,100)}:move;
 const shot=T.trackingStart(m,target,{depth,random:()=>.1,placement:'left'}),p=shot.profile;
 const sep=(p.directRadius+p.outerRadius)/2;
 shot.t=p.contactMs-.01;shot.x=shot.y=0;shot.aimX=region==='arm'?sep:0;shot.aimY=region==='leg'?sep:region==='head'?-sep:0;
 T.trackingStep(shot,{x:0,y:0},p.contactMs);
 return {shot,move:m};
}
function sync(){ui.syncFighterVisuals(P.p,P.e);}
function applied(actor,target,move,contact){
 const ex=T.trackingExchangeStart(actor,target,move);T.trackingExchangeAdvance(ex,contact);
 const res=T.trackingExchangeResult(ex);T.apply(actor,target,move,res);
}
(async()=>{
 let contacts=0,sustained=0,visualChecks=0,negative=0,mechanical=0;
 // Exact match-local penalties at every rating/mode: caps, accumulation,
 // no roster mutation, no injury on misses, and movement/return mechanics.
 for(const [size,rules] of [[1,'rotation'],[3,'elimination'],[3,'rotation']])for(const id of ids){
  const f=mk(id,size,rules),base=mk(id,size,rules),op=mk(ids.find(x=>x!==id),size,rules);
  const move=op.moves.find(m=>m.type==='Attack'&&!m.ultimate),speed=T.trackingProfile(move,base,0).speed;
  T.applyInjury(f,'leg',10);assert(Math.abs(f.athlete.agility-(base.athlete.agility-3))<1e-8);assert.equal(f.athlete.volley,base.athlete.volley);
  assert(T.trackingProfile(move,f,0).speed<speed,'leg damage must slow actual dodge movement');
  T.applyInjury(f,'arm',20);assert(Math.abs(f.athlete.volley-(base.athlete.volley-6))<1e-8);assert(Math.abs(f.athlete.agility-(base.athlete.agility-3))<1e-8);
  T.applyInjury(f,'leg',100);T.applyInjury(f,'arm',100);assert.equal(T.injuryPenalties(f).agility,12);assert.equal(T.injuryPenalties(f).volley,12);
  let reducedReturn=false;
  for(const m of op.moves.filter(m=>m.type==='Attack'))for(const depth of [0,1,2])for(const q of [.01,.1,.3,.5,.7,.9,.99]){
   const a=T.trackingProfile(m,base,depth),b=T.trackingProfile(m,f,depth);
   const sep=a.directRadius+(a.outerRadius-a.directRadius)*q;
   const old=T.trackingGeometry(a,sep).cleanWindowMs,now=T.trackingGeometry(b,sep).cleanWindowMs;
   assert(now<=old,'arm injury cannot make return easier');if(now<old)reducedReturn=true;
  }
  assert(reducedReturn,'arm damage must narrow a real return timing window');
  T.applyInjury(f,'head',10);assert.equal(T.injuryPenalties(f).agility,12);assert.equal(T.injuryPenalties(f).volley,12);
  const fresh=mk(id,size,rules);assert.equal(fresh.athlete.agility,base.athlete.agility);assert.equal(fresh.athlete.volley,base.athlete.volley);assert.equal(T.injuryPenalties(fresh).agility,0);assert.equal(T.injuryPenalties(fresh).volley,0);
  mechanical++;
 }
 for(const roster of [ids,[...ids].reverse()]){
  P.p=mk(roster[0],1,'rotation');P.e=mk(roster[1],1,'rotation');
  await Promise.all([api.set('p',roster[0]),api.set('e',roster[1])]);
  for(const side of ['p','e']){
   const status=api.status(side);assert(status.ready,'actual GLB did not load');assert(status.retargeted && !status.correctives,'expected verified retargeted GLB without incompatible legacy JCM');
   for(const clip of [...Object.values(clips),'Knockdown','Idle'])assert(status.clips.includes(clip),'missing '+clip);
  }
  for(const [size,rules] of [[1,'rotation'],[3,'elimination'],[3,'rotation']])for(const side of ['p','e'])for(const region of Object.keys(clips)){
   P.p=mk(roster[0],size,rules);P.e=mk(roster[1],size,rules);const other=side==='p'?'e':'p',receiver=P[side],actor=P[other];
   api.reset();sync();step(500);step(100);
   const healthy=snap(side),before=playCalls.length;
   const {shot,move}=contactShot(actor,receiver,region);
   const contact=terminal(shot,null,side);
   assert.equal(contact.injuryRegion,region);assert(contact.damage>0);
   assert.deepEqual(playCalls.slice(before).map(x=>x.clip),[clips[region]],'one region-specific reaction per hit');
   assert.equal(hosts[side].dataset.lastImpact,region);
   step(500);const reaction=snap(side);assert(diff(reaction,healthy)>.015,'hit clip rendered no meaningful joint motion');visualChecks++;
   const baseAGI=receiver.athlete.agility,baseVOL=receiver.athlete.volley;
   applied(actor,receiver,move,contact);assert.equal(receiver.injury,region);
   if(region==='leg')assert(receiver.athlete.agility<baseAGI&&receiver.athlete.volley===baseVOL);
   if(region==='arm')assert(receiver.athlete.volley<baseVOL&&receiver.athlete.agility===baseAGI);
   sync();step(1400);step(600);contacts++;
   if(region==='leg'||region==='arm'){
    assert.equal(hosts[side].dataset.impairment,'true');assert.equal(hosts[side].dataset.injury,region);
    const injured=snap(side);assert(diff(injured,healthy)>.025,'injured idle pose disappeared');step(1500);assert(diff(snap(side),healthy)>.025,'injured idle did not persist');
    // A normal action may temporarily replace the injury pose, but it must return on idle.
    assert(api.play(side,receiver.athlete.sport==='soccer'?'Cannon_Shot':'Cover_Drive'));step(700);step(2000);step(500);assert(diff(snap(side),healthy)>.025,'injury cleared after attack');
    sustained++;
   }
   // Head/body fatigue at low health, or critical limb injury, must change idle transforms.
   receiver.hp=20;sync();api.reset();step(600);step(300);
   assert(diff(snap(side),healthy)>.04,'critical pose indistinguishable from healthy '+region);visualChecks++;
   if(region==='leg'){const first=snap(side);step(430);assert(diff(first,snap(side))>.025,'limp/hop is frozen');}
   assert(api.play(side,'Knockdown',true));step(700);assert(diff(snap(side),healthy)>.05,'knockdown pose missing');visualChecks++;
   P[side]=mk(roster[side==='p'?0:1],size,rules);api.reset();sync();step(700);assert.equal(hosts[side].dataset.impairment,'false');assert.equal(hosts[side].dataset.injury,'body');
  }
  // Special paths: successful return, natural miss, and amber deflection with real damage.
  for(const side of ['p','e']){
   const other=side==='p'?'e':'p';P.p=mk(roster[0],1,'rotation');P.e=mk(roster[1],1,'rotation');sync();
   for(const region of ['arm','head','leg']){
    const {shot}=contactShot(P[other],P[side],region,{power:true});
    const mid=(shot.contact.cleanWindowMs+shot.profile.windowMs)/4;
    assert(mid>shot.contact.cleanWindowMs/2,'test needs an amber window');
    const before=playCalls.length,impact=terminal(shot,mid,side);
    assert(impact.deflected&&impact.damage>0&&impact.injuryRegion===region,'damaging deflection expected');
    const names=playCalls.slice(before).map(x=>x.clip);
    const regional='Deflect_'+region[0].toUpperCase()+region.slice(1);
    assert.deepEqual(names,[regional],'damaging amber deflection must play exactly one correct regional variant');
    assert(api.verifyOne(side,regional).ok);
    contacts++;
   }
   const {shot}=contactShot(P[other],P[side],'arm');let before=playCalls.length,labels=fxCalls.filter(x=>x.kind==='injury-callout').length;
   const ret=terminal(shot,0,side);assert(ret.returned&&ret.damage===0&&ret.injuryRegion===null);assert.equal(playCalls.at(-1).clip,Sports.rally(P[side].athlete.sport,'control'),'live returned shot must enter correct sport capture stance');assert.equal(fxCalls.filter(x=>x.kind==='injury-callout').length,labels);assert(!playCalls.slice(before).some(x=>Object.values(clips).includes(x.clip)));negative++;
   const {shot:miss}=contactShot(P[other],P[side],'arm');miss.contact=null;miss.t=miss.profile.contactMs-.01;miss.aimX=miss.profile.interceptRadius+1;T.trackingStep(miss,{x:0,y:0},miss.profile.contactMs);
   before=playCalls.length;labels=fxCalls.filter(x=>x.kind==='injury-callout').length;const missed=terminal(miss,null,side);
   assert.equal(missed.zone,'miss');assert.equal(missed.damage,0);assert.equal(fxCalls.filter(x=>x.kind==='injury-callout').length,labels);assert(!playCalls.slice(before).some(x=>Object.values(clips).includes(x.clip)));negative++;
   // An actual keeper catch must not trigger an injury. No rig is necessary.
   const saved=P[side];P[side]=mk(R.find(x=>T.isKeeper(x)).id,1,'rotation');
   const keeperShot=contactShot(P[other],P[side],'arm').shot;
   before=playCalls.length;labels=fxCalls.filter(x=>x.kind==='injury-callout').length;
   const caught=terminal(keeperShot,0,side);assert(caught.caught&&caught.damage===0&&caught.injuryRegion===null);
   assert.equal(fxCalls.filter(x=>x.kind==='injury-callout').length,labels);assert(!playCalls.slice(before).some(x=>Object.values(clips).includes(x.clip)));negative++;
   P[side]=saved;
   // A successful first return followed by a damaging return impacts the
   // original attacker, not the first defender. Replay the real exchange.
   const actor=P[side],target=P[other],first=contactShot(actor,target,'arm'),ex=T.trackingExchangeStart(actor,target,first.move);
   const clean=T.trackingResolve(first.shot,0);assert(clean.returned);T.trackingExchangeAdvance(ex,clean);
   const back=T.trackingExchangeShot(ex,actor,target,()=>.1,'left'),q=back.profile,sep=(q.directRadius+q.outerRadius)/2;
   back.t=q.contactMs-.01;back.x=back.y=back.aimX=0;back.aimY=sep;T.trackingStep(back,{x:0,y:0},q.contactMs);
   before=playCalls.length;const hit=terminal(back,null,side);assert.equal(hit.injuryRegion,'leg');assert(hit.damage>0);assert.deepEqual(playCalls.slice(before).map(x=>x.clip),['Limp']);
   T.trackingExchangeAdvance(ex,hit);const result=T.trackingExchangeResult(ex),baseAGI=actor.athlete.agility;
   T.apply(actor,target,first.move,result);assert(actor.athlete.agility<baseAGI);assert.equal(T.injuryPenalties(target).agility,0);assert.equal(target.hp,100);contacts++;
  }
 }
 assert(contacts===64&&sustained===24&&visualChecks===144&&negative===12&&mechanical===6);
 console.log('PASS injury release gate:',contacts,'real damaging contacts; ',sustained,'persistent arm/leg + post-attack idle checks;',visualChecks,'rendered animation checks; ',negative,'zero-damage cases; both player sides, both actual Meshy-retargeted GLBs (no legacy JCM), all 3 modes; '+mechanical+' match-local agility/volley mechanics profiles; '+cueCalls.length+' live contact FX dispatches.');
})().catch(e=>{console.error(e);process.exitCode=1;});
