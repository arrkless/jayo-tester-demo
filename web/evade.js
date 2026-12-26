'use strict';
// One bounded movement window per incoming attack. No movement outside that window.
window.JAYOEvade=(()=>{
 const control=document.getElementById('evadeControl'),stick=document.getElementById('evadeStick'),label=document.getElementById('evadeStatus'),fighter=document.getElementById('pFighter'),stage=document.getElementById('stage');
 let aiming=null,active=null,offset={x:0,y:0},vector={x:0,y:0},pointer=null,origin=null,dragging=false,keys=new Set(),raf=0,resolveWindow=null,tapAt=null,tapEligible=false,attackRaf=0;
 let thumb=null,flickSamples=[];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const assisted=window.JAYOCombatAssist?.enabled!==false,deadzone=assisted?10:7,tapDuration=assisted?380:220;
 const gestureDeadzone=()=>assisted&&aiming?.returnAim?6:deadzone;
 function position(x,y){offset={x,y};fighter.style.setProperty('--evade-x',x+'px');fighter.style.setProperty('--evade-y',y+'px');}
 // A key or a mouse can ask for full run at once; a thumb has to push the stick out first. During a shot, keys and
 // mouse therefore build up to full run over the time a thumb takes, so phone and laptop dodge the same distance.
 // Touch is never slowed, and letting go still stops at once.
 const rampMs=60,keyDelayMs=55;
 let source='touch',run={x:0,y:0},runAt=0;
 function settleRun(now=performance.now()){
  const dt=Math.max(0,now-runAt);runAt=Math.max(runAt,now);
  const dx=vector.x-run.x,dy=vector.y-run.y,gap=Math.hypot(dx,dy),f=source==='touch'||!Math.hypot(vector.x,vector.y)||gap<1e-6?1:Math.min(1,dt/rampMs/gap);
  run={x:run.x+dx*f,y:run.y+dy*f};
 }
 function input(x,y){const now=performance.now();settleRun(now);if(source==='key'&&(x||y)&&!Math.hypot(vector.x,vector.y))runAt=now+keyDelayMs;const len=Math.hypot(x,y)||1;vector={x:x/Math.max(1,len),y:y/Math.max(1,len)};if(active&&!active.tracking&&!active.engaged&&Math.hypot(vector.x,vector.y)>.2){active.engaged=true;position(offset.x+vector.x*active.radius*.16,offset.y+vector.y*active.radius*.12);}if(aiming){const lane=aimLane(vector);if(aiming.returnAim)label.textContent=lane?"RELEASE · "+lane.toUpperCase():JAYOKeys.say('SWIPE TO RETURN','ARROW TO RETURN');else if(aiming.chargeStart!==null)attackFeedback(performance.now());else label.textContent=JAYOKeys.say('DRAG & HOLD','HOLD AN ARROW');control.dataset.aimLane=lane||"";}const travel=Math.min(19,stick.clientWidth*.27);stick.style.setProperty('--knob-x',vector.x*travel+'px');stick.style.setProperty('--knob-y',vector.y*travel+'px');}
 function aimLane(v){if(Math.hypot(v.x,v.y)<(assisted&&aiming?.returnAim ? .16 : .24))return null;return Math.abs(v.x)>=Math.abs(v.y)?(v.x>0?'right':'left'):(v.y>0?'backward':'forward');}
 function clearCharge(){cancelAnimationFrame(attackRaf);attackRaf=0;control.dataset.attackPhase='';control.style.setProperty('--attack-progress','0%');if(aiming&&!aiming.returnAim){aiming.chargeStart=null;window.JAYOTimingHUD?.attackReady(TurnEngine.attackTimingProfile(aiming.athlete));}else window.JAYOTimingHUD?.clear('attack');}
 function attackFeedback(now){
  if(!aiming||aiming.returnAim||aiming.chargeStart===null)return;
  const t=TurnEngine.attackTimingTuning,error=now-aiming.chargeStart-t.centerMs,result=TurnEngine.attackTiming(error,0,aiming.athlete);
  control.style.setProperty('--attack-progress',clamp((now-aiming.chargeStart)/t.centerMs,0,1)*100+'%');
  control.dataset.attackPhase=result.quality;
  window.JAYOTimingHUD?.attackFrame(now,aiming.chargeStart,TurnEngine.attackTimingProfile(aiming.athlete),result.quality,error);
  label.textContent=result.quality==='perfect'?'RELEASE NOW!':result.quality==='good'?(error<0?'GOOD · HOLD':'GOOD · RELEASE'):error<0?'HOLD FOR GREEN':'LATE · RELEASE';
 }
 function startCharge(){
  if(!aiming||aiming.returnAim||aiming.chargeStart!==null)return;
  const action=aiming;action.chargeStart=performance.now();
  function tick(now){if(aiming!==action||action.chargeStart===null)return;attackFeedback(now);attackRaf=requestAnimationFrame(tick);}tick(action.chargeStart);
 }
 function endAim(lane=null,errorMs=null){if(!aiming)return;const action=aiming;aiming=null;stop();control.dataset.aimLane='';window.JAYOTimingHUD?.clear('return');if(lane&&!action.returnAim&&Number.isFinite(errorMs))window.JAYOTimingHUD?.attackResult(errorMs,TurnEngine.attackTimingProfile(action.athlete),TurnEngine.attackTiming(errorMs,0,action.athlete).quality);if(lane)action.fire(lane,errorMs);else action.cancel?.();}
 function aim(fire,cancel,athlete=null){reset();aiming={fire,cancel,athlete,chargeStart:null};control.dataset.defensePhase='aim';control.dataset.ready='true';control.dataset.aimLane='';stick.setAttribute('aria-disabled','false');stick.setAttribute('aria-label','Attack: drag toward a lane, hold until green and release; hold an arrow key to aim and release to shoot');label.textContent=JAYOKeys.say('DRAG & HOLD','HOLD AN ARROW');window.JAYOTimingHUD?.attackReady(TurnEngine.attackTimingProfile(athlete));}
 function aimReturn(timeoutMs=900,fallback='forward'){
  reset();
  return new Promise(resolve=>{
   let timer,settled=false;
   const complete=lane=>{if(settled)return;settled=true;clearTimeout(timer);resolve(lane);};
   const action={returnAim:true,fire:complete,cancel:()=>complete(fallback),onReset:()=>complete(null)};
   aiming=action;control.dataset.defensePhase='return-aim';control.dataset.ready='true';control.dataset.aimLane='';
   stick.setAttribute('aria-disabled','false');stick.setAttribute('aria-label','Captured volley: swipe in a direction and release to return, or use arrow keys');
   label.textContent=JAYOKeys.say('SWIPE TO RETURN','ARROW TO RETURN');window.JAYOTimingHUD?.returnReady();
   timer=setTimeout(()=>{if(aiming===action)endAim(fallback);},timeoutMs);
  });
 }
 function keyVector(){source='key';input(Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a')),Number(keys.has('ArrowDown')||keys.has('s'))-Number(keys.has('ArrowUp')||keys.has('w')));}
 // Slightly shorter thumb travel; preserve tap/drag separation and normalized max speed.
 const pointerTravel=.30,flickWindowMs=110;
 // Record recent thumb positions only during an eligible green window. The
 // flick is measured from the current held position, never the touch origin.
 function syncFlick(now=performance.now()){
  if(!assisted||!active?.tracking||pointer===null||!thumb||!window.JAYOCounter?.canFlick?.(now)){flickSamples=[];return;}
  flickSamples=flickSamples.filter(p=>now-p.t<=flickWindowMs);
  const last=flickSamples.at(-1);
  if(!last||last.t!==now||last.x!==thumb.x||last.y!==thumb.y)flickSamples.push({x:thumb.x,y:thumb.y,t:now});
 }
 function flick(e,now,r){
  syncFlick(now);
  if(!flickSamples.length)return false;
  const min=Math.max(12,Math.min(19,Math.min(r.width,r.height)*.15));
  let best=null,dist=0;
  for(const q of flickSamples){
   const dx=e.clientX-q.x,dy=e.clientY-q.y,mag=Math.hypot(dx,dy);
   if(mag>dist){dist=mag;best={dx,dy};}
  }
  if(dist<min||!best)return false;
  const {dx,dy}=best,lane=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'backward':'forward');
  return !!window.JAYOCounter?.captureFlick?.(now,lane);
 }
 function point(e){
  const r=stick.getBoundingClientRect(),now=performance.now();
  if(assisted&&active?.tracking&&flick(e,now,r))return true;
  thumb={x:e.clientX,y:e.clientY};
  const dx=e.clientX-origin.x,dy=e.clientY-origin.y;
  if(!dragging&&Math.hypot(dx,dy)<gestureDeadzone())return false;
  dragging=true;input(dx/(r.width*pointerTravel),dy/(r.height*pointerTravel));return false;
 }
 function press(e){if((!active&&!aiming)||pointer!==null)return;e.preventDefault();source=e.pointerType==='mouse'?'mouse':'touch';pointer=e.pointerId;origin={x:e.clientX,y:e.clientY};thumb={...origin};flickSamples=[];dragging=false;tapAt=performance.now();tapEligible=!!(active?.tracking&&window.JAYOCounter?.canTap());if(aiming&&!aiming.returnAim)startCharge();stick.setPointerCapture(pointer);}
 stick.addEventListener('pointerdown',press);
 // With a mouse or trackpad the drag can start anywhere on the battlefield.
 stage.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.target.closest('button,#practiceCoach,#result'))press(e);});
 stick.addEventListener('pointermove',e=>{if((active||aiming)&&e.pointerId===pointer){e.preventDefault();point(e);}});
 function release(e){
  if(e.pointerId!==pointer)return;
  const valid=e.type!=='pointercancel'&&e.type!=='lostpointercapture';
  if(valid&&origin&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){
   const changed=thumb&&Math.hypot(e.clientX-thumb.x,e.clientY-thumb.y)>0;
   if((!dragging&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>=gestureDeadzone())||(assisted&&active?.tracking&&changed)){
    if(point(e))return; // a final touch-up can complete a green flick
   }
  }
  const lane=aiming&&dragging?aimLane(vector):null;
  const error=aiming&&!aiming.returnAim&&aiming.chargeStart!==null?performance.now()-aiming.chargeStart-TurnEngine.attackTimingTuning.centerMs:null;
  const capture=valid&&active?.tracking&&(tapEligible||(assisted&&window.JAYOCounter?.canTap()))&&!dragging&&tapAt!==null&&performance.now()-tapAt<=tapDuration;
  const downAt=tapAt;pointer=null;origin=null;thumb=null;flickSamples=[];dragging=false;tapAt=null;tapEligible=false;input(0,0);
  if(aiming&&lane&&valid)endAim(lane,error);else if(aiming&&!aiming.returnAim){clearCharge();label.textContent=JAYOKeys.say('DRAG & HOLD','HOLD AN ARROW');}else if(capture)window.JAYOCounter?.captureTap(performance.now(),assisted?downAt:null);
 }
 stick.addEventListener('pointerup',release);stick.addEventListener('pointercancel',release);stick.addEventListener('lostpointercapture',release);
 window.addEventListener('keydown',e=>{const key=e.key.length===1?e.key.toLowerCase():e.key;if(aiming&&key==='Escape'){e.preventDefault();endAim();return;}if((!active&&!aiming)||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d'].includes(key)||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;e.preventDefault();if(e.metaKey||e.ctrlKey)return;keys.add(key);if(aiming&&!aiming.returnAim)startCharge();keyVector();});
 window.addEventListener('keyup',e=>{const key=e.key.length===1?e.key.toLowerCase():e.key;if(keys.has(key)){const lane=aiming?aimLane(vector):null,error=aiming&&!aiming.returnAim&&aiming.chargeStart!==null?performance.now()-aiming.chargeStart-TurnEngine.attackTimingTuning.centerMs:null;keys.delete(key);keyVector();if(aiming&&lane&&!keys.size)endAim(lane,error);else if(aiming&&!aiming.returnAim&&!keys.size){clearCharge();label.textContent=JAYOKeys.say('DRAG & HOLD','HOLD AN ARROW');}}});
 window.addEventListener('blur',()=>{keys.clear();pointer=null;origin=null;thumb=null;flickSamples=[];dragging=false;input(0,0);if(aiming&&!aiming.returnAim){clearCharge();label.textContent=JAYOKeys.say('DRAG & HOLD','HOLD AN ARROW');}});
 function stop(status='MOVE'){clearCharge();cancelAnimationFrame(raf);active=null;pointer=null;thumb=null;flickSamples=[];tapAt=null;tapEligible=false;keys.clear();input(0,0);control.dataset.defensePhase='idle';control.dataset.ready='false';stick.setAttribute('aria-disabled','true');label.textContent=status;control.style.setProperty('--evade-time','0%');}
 function reset(){const prior=aiming;aiming=null;prior?.onReset?.();control.dataset.aimLane='';stop();window.JAYOTimingHUD?.clear('return');if(resolveWindow){const r=resolveWindow;resolveWindow=null;r({distance:0,x:0,y:0,nx:0,ny:0});}position(0,0);}
 function begin(f,move,ms){
  reset();
  if(f.guard||f.energy<TurnEngine.activeEvadeCost){label.textContent=f.guard?'GUARD READY':'NEED 1 ENERGY';return new Promise(r=>setTimeout(()=>r({distance:0,x:0,y:0,nx:0,ny:0}),ms));}
  const bounds=stage.getBoundingClientRect(),radius=Math.min(88,bounds.width*.20,bounds.height*.23);
  const start=performance.now(),speed=radius*1.22*TurnEngine.activeMobility(f)/(ms/1000),max=radius*1.22,limit=max*TurnEngine.evadeEnergyLimit(f.energy,f);
  active={radius:radius*Math.min(1,TurnEngine.activeMobility(f)),engaged:false};control.dataset.defensePhase='evade';control.dataset.ready='true';stick.setAttribute('aria-disabled','false');label.textContent='EVADE 360° · TARGET '+Math.round(TurnEngine.activeClearance(move)*100)+'%';
  let last=start;
  return new Promise(resolve=>{resolveWindow=resolve;
   function tick(now){if(!active)return;const dt=Math.min(.05,(now-last)/1000);last=now;let x=offset.x+vector.x*speed*dt,y=offset.y+vector.y*speed*dt*.75;const len=Math.hypot(x,y/.75);if(len>limit){x*=limit/len;y*=limit/len;}position(x,y);
    const distance=Math.hypot(x,y/.75)/max;if(active.engaged)label.textContent=Math.round(distance*100)+' / '+Math.round(TurnEngine.activeClearance(move)*100)+'% · ⚡'+TurnEngine.evadeEnergyCost(distance,f);control.style.setProperty('--evade-time',clamp(1-(now-start)/ms,0,1)*100+'%');
    if(now-start>=ms){stop('DRAG · TAP');resolveWindow=null;resolve({distance,x,y,nx:x/max,ny:y/.75/max});return;}raf=requestAnimationFrame(tick);
   }raf=requestAnimationFrame(tick);
  });
 }
 function recover(){stop();fighter.classList.add('evade-recover');position(0,0);setTimeout(()=>fighter.classList.remove('evade-recover'),280);}
 function trackingBegin(){reset();active={tracking:true};control.dataset.defensePhase='evade';control.dataset.ready='true';stick.setAttribute('aria-disabled','false');stick.setAttribute('aria-label',assisted?'Hold and drag to move; flick on green to return':'Move in any direction to evade the tracking shot');label.textContent='MOVE · TRACKING';}
 // Space on a laptop: with a direction held it is the same as a flick, otherwise the same as a tap.
 function volleyKey(now=performance.now()){const lane=aimLane(vector);return !!(lane&&window.JAYOCounter?.captureFlick?.(now,lane))||!!window.JAYOCounter?.captureTap?.(now);}
 function trackingVector(){settleRun();return {...run};}
 function trackingStatus(locked,guide=null){label.textContent=guide|| (locked?'MOVE · DODGE':'MOVE');}
 function trackingEnd(){stop('CONTACT');}
 function returnShift(movement){const bounds=stage.getBoundingClientRect(),radius=Math.min(88,bounds.width*.20,bounds.height*.23)*1.22;position((movement?.nx||0)*radius,(movement?.ny||0)*radius*.75);setTimeout(recover,240);}
 return {begin,reset,recover,aim,aimReturn,returnShift,volleyKey,trackingBegin,trackingVector,trackingStatus,trackingEnd,syncFlick};
})();
