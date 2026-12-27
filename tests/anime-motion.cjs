'use strict';
// Actual GLB/JCM pose regression. Captures bone uniforms submitted by the
// production renderer. This proves pose changes and release preservation, not GPU pixels.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const Cues=require(path.join(root,'anime-cues.js')),Sports=require(path.join(root,'sport-motion.js'));
const rigs=read('rigs.js'),app=read('app.js'),css=read('rally.css'),html=read('index.html');
const ids=['men-soccer-erling-haaland','men-cricket-virat-kohli'];
if(process.env.JAYO_EXPECT_ENGINE_SHA)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'turn.js'))).digest('hex'),process.env.JAYO_EXPECT_ENGINE_SHA,'combat engine changed');
assert(app.includes('trackingOffset(receiver,shot.x,shot.y,base)'),'real incoming live contact must supply movement');
assert(app.includes('window.JAYORigs.move?.(side,x,y)'),'tracked offsets must reach skeleton');
assert(app.includes('from=launchOrigin(sender,shot.move,a,true);if(slash)slash.strike(from,base);else animeRelease'),'actual projectile releases from contact limb');
assert(app.includes("trackingOffset('p',0,0);trackingOffset('e',0,0)"),'reset both fighters');
assert(html.includes('rigs.js?v=')&&html.includes('rally.css?v=')&&html.includes('app.js?v='));
assert(css.includes('.anime-dash-trail')&&css.includes('.anime-release-slash')&&css.includes('prefers-reduced-motion:reduce'));
let now=0,raf=[],playCalls=[],pulseCalls=[],uiCalls=[],fxCalls=[];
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
const win={JAYOSportMotion:Sports};let reduced=false;
const ctx=vm.createContext({window:win,document,performance:{now:()=>now},setTimeout,Response,DecompressionStream,Uint32Array,requestAnimationFrame(fn){raf.push(fn);return raf.length;},devicePixelRatio:1,matchMedia:q=>({matches:q.includes("prefers-reduced-motion")&&reduced}),Blob,TextDecoder,DataView,Uint8Array,console,createImageBitmap:async()=>({close(){}}),fetch:async url=>{const file=path.join(root,url.split('?')[0]);if(!fs.existsSync(file))return {ok:false};const b=fs.readFileSync(file);return new Response(b);}});
vm.runInContext(read('data.js'),ctx);
vm.runInContext(rigs,ctx);
const api=win.JAYORigs;
function step(ms=100){now+=ms;const pending=raf;raf=[];for(const f of pending)f(now);}

const snap=side=>{assert(records[side].bones&&records[side].draws>0);return records[side].bones.slice();};
const diff=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
function clipFrame(side,clip,ms,reduce){
 reduced=reduce;api.play(side,clip,false);step(ms);return snap(side);
}
function idleFrame(side,move,reduce){
 reduced=reduce;api.reset();step(220);
 if(move)api.move(side,...move);
 step(80);return snap(side);
}
// Reconstruct real rest-joint positions so submitted skin matrices can be
// measured as anatomical ankle positions rather than arbitrary matrix diffs.
function rigBind(id){
 const file=id.includes('haaland')?'Erling_Haaland.glb.pack':'Virat_Kohli.glb.pack',b=require('node:zlib').gunzipSync(fs.readFileSync(path.join(root,'assets','rigs',file)));
 const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8'));
 const parents=new Map();gltf.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parents.set(c,i)));
 const mat=(n)=>{const [x,y,z,w]=n.rotation||[0,0,0,1],[a,b,c]=n.scale||[1,1,1],t=n.translation||[0,0,0];return [(1-2*y*y-2*z*z)*a,(2*x*y+2*w*z)*a,(2*x*z-2*w*y)*a,0,(2*x*y-2*w*z)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*w*x)*b,0,(2*x*z+2*w*y)*c,(2*y*z-2*w*x)*c,(1-2*x*x-2*y*y)*c,0,...t,1];};
 const mul=(a,b)=>Array.from({length:16},(_,i)=>{const j=Math.floor(i/4),k=i%4;return [0,1,2,3].reduce((s,l)=>s+a[l*4+k]*b[j*4+l],0);});
 function world(i){const local=mat(gltf.nodes[i]);return parents.has(i)?mul(world(parents.get(i)),local):local;}
 return ['foot.L','foot.R','thigh.L','thigh.R','shin.L','shin.R','chest','hand.R','upper_arm.R'].map(name=>{const i=gltf.nodes.findIndex(n=>n.name===name);return{joint:gltf.skins[0].joints.indexOf(i),p:world(i).slice(12,15)};});
}
function ankle(bones,j){
 const m=bones.slice(j.joint*16,j.joint*16+16),[x,y,z]=j.p;
 return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
}
function sprintSamples(side,id,dir){
 const bind=rigBind(id),az=side==='p'?(id.includes('haaland')?-.38:-2.31):.52;
 reduced=false;api.reset();step(220);const neutral=snap(side);
 const neutralFloor=Math.min(...bind.slice(0,2).map(j=>ankle(neutral,j)[1]));
 const lead=[],lift=[],floor=[],kneeL=[],kneeR=[],batReach=[],batScreen=[],batFloor=[],batLocal=[];
 const femurL=Math.hypot(...bind[4].p.map((p,i)=>p-bind[2].p[i])),femurR=Math.hypot(...bind[5].p.map((p,i)=>p-bind[3].p[i]));
 let x=0;api.clearMotion(side,x,0);
 for(let i=0;i<32;i++){
  x+=dir*.045;api.move(side,x,0);step(36);
  const bones=snap(side);
  const [a,b,hipL,hipR,knL,knR,chest,hand,shoulder]=bind.map(j=>ankle(bones,j));
  // Remove the torso's own rotation so a body turn alone cannot pass as
  // a bat-arm pump. The direction is in the chest's original coordinate frame.
  const cm=bones.slice(bind[6].joint*16,bind[6].joint*16+16),d=hand.map((v,j)=>v-shoulder[j]);
  batReach.push([0,1,2].map(k=>d.reduce((v,x,j)=>v+x*cm[k*4+j],0)));
  if(id.includes('kohli')){
   // Real lowest bat vertex from the Kohli mesh (hand.R weighted).
   const tip=ankle(bones,{joint:bind[7].joint,p:[-.38159606,.19295758,.53507179]});
   const grip=ankle(bones,bind[7]),r=tip.map((v,j)=>v-grip[j]);
   batScreen.push(r[0]*Math.cos(az)-r[2]*Math.sin(az));
   batFloor.push(tip[1]-neutralFloor);
   batLocal.push([0,1,2].map(k=>r.reduce((v,x,j)=>v+x*cm[k*4+j],0)));
  }
  kneeL.push((knL[1]-hipL[1])/femurL);kneeR.push((knR[1]-hipR[1])/femurR);
  lead.push((a[0]-b[0])*Math.cos(az)-(a[2]-b[2])*Math.sin(az));lift.push(a[1]-b[1]);
  floor.push(Math.min(a[1],b[1])-neutralFloor);
 }
 const m={leadMin:Math.min(...lead),leadMax:Math.max(...lead),liftMin:Math.min(...lift),liftMax:Math.max(...lift),floorMin:Math.min(...floor),floorMax:Math.max(...floor),peakKneeL:Math.max(...kneeL),peakKneeR:Math.max(...kneeR)};
 // The V105 fixed-step cycle took ~8 samples. At 80% cadence the
 // alternating same-leg peak must recur about every ten 36ms samples.
 const peaks=kneeL.flatMap((v,i)=>i>0&&i<kneeL.length-1&&v>.04&&v>kneeL[i-1]&&v>=kneeL[i+1]?[i]:[]);
 assert(peaks.length>=2,'must see repeated high-knee peaks');
 const intervals=peaks.slice(1).map((v,i)=>v-peaks[i]);
 assert(intervals.every(v=>v>=9&&v<=11),'sprint cadence must be 80% of V105: '+intervals);
 m.cycleSamples=intervals;
 if(id.includes('kohli')){
  const ranges=[0,1,2].map(k=>Math.max(...batReach.map(p=>p[k]))-Math.min(...batReach.map(p=>p[k])));
  m.batArmRange=ranges;
  const sweep=Math.max(...batScreen)-Math.min(...batScreen),low=Math.min(...batFloor);
  m.batTipScreenSweep=sweep;m.batTipFloor=low;
  m.batTipLocalRange=[0,1,2].map(k=>Math.max(...batLocal.map(p=>p[k]))-Math.min(...batLocal.map(p=>p[k])));
  assert(ranges[2]>.40&&ranges[2]<.95,'bat-carrying arm should pump wider than V106');
  assert(sweep>1.0,'wide visible left-right bat tip swing missing');
  assert(Math.min(...batScreen)<-.30&&Math.max(...batScreen)>.30,'tip must swing to both sides of the grip on screen');
  assert(low>.08,'bat tip must stay above the original support ankle height');
 }
 console.log('stride',side,id.split('-').at(-1),dir,JSON.stringify(m));
 assert(m.leadMin<-.35&&m.leadMax>.35,'long alternating screen-space stride missing');
 assert(m.liftMin<-.18&&m.liftMax>.18,'both legs must visibly lift');
 assert(m.peakKneeL>.04&&m.peakKneeR>.04,'both knees must peak above hip height');
 assert(m.floorMin>-.14&&m.floorMax<.20,'support ankle should remain near original floor');
 api.clearMotion(side,x,0);step(350);
}
(async()=>{
 let footChecks=0,attacks=0,dodges=0,directions=0,injuries=0,sprints=0,newClips=0,derivedContacts=0,exactSnaps=0,sportClips=0,sportSnaps=0;
 for(const roster of [ids,[...ids].reverse()]){
  await Promise.all([api.set('p',roster[0]),api.set('e',roster[1])]);
  for(const side of ['p','e']){
   api.health(side,100,'body',0);api.reset();step(300);
   const status=api.status(side);assert(status.ready&&status.correctives,'real GLB/JCM missing');
   const id=roster[side==='p'?0:1];
   if(id.includes('haaland')){
    assert.equal(status.foot,'left');assert(status.mirrorCoverage>.95,'reflected corrective coverage '+status.mirrorCoverage);
    const ankles=rigBind(id).slice(0,2);
    for(const clip of ['Cannon_Shot','Curve_Shot','Soccer_Power_Windup','Soccer_Curve_Windup','Soccer_Ultimate_Windup','Soccer_Rally_Return','Rally_Return','Ultimate_Attack']){
     const bones=clipFrame(side,clip,625,false),[l,r]=ankles.map(j=>ankle(bones,j));
     assert(l[1]>r[1]+.35&&l[2]>r[2]+.60,clip+' must visibly strike with left foot: '+[l,r]);footChecks++;
    }
    for(const clip of ['Soccer_Rally_Ready','Soccer_Rally_Control']){
     const bones=clipFrame(side,clip,300,false),[l,r]=ankles.map(j=>ankle(bones,j));
     assert(l[1]>r[1]+.02,clip+' left-foot trap not raised '+[l,r]);footChecks++;
    }
    console.log('Haaland left-foot corrective map coverage',status.mirrorCoverage);
   }else {assert.equal(status.battingHand,'right');assert.equal(status.bowlingArm,'right');assert.equal(status.mirrorCoverage,null);}

   for(const clip of ['Cannon_Shot','Curve_Shot','Rocket_Header','Six_Smash','Cover_Drive','Sweep_Strike'].filter(c=>status.clips.includes(c))){
    const original=clipFrame(side,clip,300,true),anime=clipFrame(side,clip,300,false);
    assert(diff(original,anime)>.005,clip+' anticipation not amplified: '+side);
    const releaseBase=clipFrame(side,clip,625,true),releaseAnime=clipFrame(side,clip,625,false);
    assert(diff(releaseBase,releaseAnime)<.00001,clip+' release pose must remain exact: '+side);
    // Simulate variable render cadence around release. The contact override
    // renders the exact authored pose even if the preceding frame was early.
    const timing=Cues.attackTiming(380);
    assert(api.play(side,clip,false,timing));step(347);const anticipation=snap(side);
    assert(api.contact(side));assert(diff(snap(side),releaseAnime)<.00001,'contact override changed the authored contact frame');
    assert(diff(anticipation,releaseAnime)>.005,'anticipation is not distinguishable from contact');
    exactSnaps++;
    assert(api.verifyOne(side,clip).ok);attacks++;
   }
   reduced=false;
   for(const clip of ['Sidestep_Dodge','Jump_Dodge','Duck_Dodge']){assert(api.verifyOne(side,clip).ok);dodges++;}
   const extras=['Forward_Run','Backpedal','Pivot_Plant','Brake_Stop','Backward_Dodge','Capture_Ready','Capture_Control','Rally_Return','Glancing_Deflect','Failed_Rally','Light_Fatigue','Recover_Energy','Arena_Entrance','Switch_Out','Switch_In','Victory','Defeat','Ultimate_Attack','Deflect_Head','Deflect_Arm','Deflect_Leg','Deflect_Body','Failed_Rally_Head','Failed_Rally_Arm','Failed_Rally_Leg','Failed_Rally_Body'];
   assert.equal(status.clips.length,{haaland:57,kohli:58}[roster[side==='p'?0:1].split('-').pop()],roster[side==='p'?0:1]+' clips');
   for(const clip of extras){assert(status.clips.includes(clip),clip+' missing');const result=api.verifyOne(side,clip);assert(result.ok,clip+': '+JSON.stringify(result));newClips++;}
   // Both derived attacks must preserve the exact underlying contact.
   for(const [derived,base] of [['Rally_Return',status.id?.includes('virat')?'Cover_Drive':(roster[side==='p'?0:1].includes('virat')?'Cover_Drive':'Cannon_Shot')],['Ultimate_Attack',roster[side==='p'?0:1].includes('virat')?'Six_Smash':'Cannon_Shot']]){
     const release=clipFrame(side,derived,625,false);assert(diff(release,clipFrame(side,base,625,true))<.00001,derived+' authored release changed');
     assert(api.play(side,derived,false,derived==='Rally_Return'?Cues.returnTiming():Cues.attackTiming(850)));
     if(derived==='Ultimate_Attack')step(812);
     assert(api.contact(side));assert(diff(snap(side),release)<.00001,derived+' live contact differed');exactSnaps++;derivedContacts++;
   }
   const sport=roster[side==='p'?0:1].includes('virat')?'cricket':'soccer';
   const catalog=Sports.library(sport),otherSports=Sports.library(sport==='soccer'?'cricket':'soccer');
   assert(catalog.every(c=>status.clips.includes(c.name)));assert(otherSports.every(c=>!status.clips.includes(c.name)));
   const neutral=idleFrame(side,null,false);
   for(const spec of catalog){
     assert(api.verifyOne(side,spec.name).ok,spec.name+' rig clip failed');sportClips++;
     if(spec.base){
       const baseRelease=clipFrame(side,spec.base,625,true),sportRelease=clipFrame(side,spec.name,625,false);
       assert(diff(baseRelease,sportRelease)<.00001,spec.name+' altered authored release');
       const baseline=clipFrame(side,spec.base,300,false),variation=clipFrame(side,spec.name,300,false);
       assert(diff(baseline,variation)>.012,spec.name+' missing sport-specific loading pose');
       assert(api.play(side,spec.name,false,spec.phase==='return'?Cues.returnTiming():Cues.attackTiming(460)));if(spec.phase!=='return')step(413);
       assert(api.contact(side));assert(diff(snap(side),baseRelease)<.00001,spec.name+' exact live contact not preserved');sportSnaps++;
     }else{
       const old=clipFrame(side,spec.phase==='ready'?'Capture_Ready':'Capture_Control',250,false);
       const fresh=clipFrame(side,spec.name,250,false);
       assert(diff(fresh,neutral)>.025&&diff(fresh,old)>.025,spec.name+' not a distinct sport pose');
     }
   }

   for(const clip of ['Capture_Ready','Capture_Control','Recover_Energy','Victory','Defeat','Forward_Run','Backpedal']){
     assert(diff(clipFrame(side,clip,180,false),neutral)>.005,clip+' must change bones');
   }
   for(const direction of [[.23,0],[-.23,0],[0,.23],[0,-.23],[.17,.17],[-.17,-.17]]){
    const moving=idleFrame(side,direction,false);
    assert(diff(moving,neutral)>.02,'direction not visually animated '+direction);
    const stationary=idleFrame(side,direction,true);
    assert(diff(stationary,neutral)<.0001,'reduced motion must retain idle');
    directions++;
   }
   const right=idleFrame(side,[.23,0],false),left=idleFrame(side,[-.23,0],false);
   assert(diff(right,left)>.08,'opposite movement should have distinct pose');
   for(const dir of [1,-1]){sprintSamples(side,roster[side==='p'?0:1],dir);sprints++;}
   api.health(side,20,'leg',1);
   reduced=false;api.reset();step(500);api.move(side,.25,0);step(100);
   assert(records[side].bones.every(Number.isFinite),'critical leg remains finite');
   assert(api.verifyInjury(side,'leg').ok);assert(api.verifyInjury(side,'arm').ok);injuries+=2;
  }
 }
 assert(footChecks===20);
 assert(attacks>=12&&directions===24&&dodges===12&&injuries===8&&sprints===8&&newClips===104&&derivedContacts===8&&exactSnaps===32&&sportClips===28&&sportSnaps===20);
 console.log('PASS anime motion: '+footChecks+' left-foot contact and trapping checks; '+attacks+' real attack anticipation/contact checks, '+dodges+' dodge clips, '+directions+' directional and reduced-motion checks, '+injuries+' limb pose checks; '+sprints+' full lateral run cycles; '+newClips+' choreography checks, '+exactSnaps+' original exact live contact-frame draws, '+sportClips+' sport-specific clip checks and '+sportSnaps+' exact sport contact draws; combat hash checked when requested.');
})().catch(e=>{console.error(e);process.exitCode=1;});
