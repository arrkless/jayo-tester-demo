'use strict';
// The movement stick stays live during a tracking shot. A stationary tap
// commits to the current timing window; assisted clean-green flicks can return directly.
window.JAYOCounter=(()=>{
 const control=document.getElementById('evadeControl'),button=document.getElementById('evadeStick'),label=document.getElementById('evadeStatus');
 let windowState=null;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function reset(){
  windowState=null;
  if(control.dataset.defensePhase==='counter'){control.dataset.defensePhase='idle';control.dataset.ready='false';button.setAttribute('aria-disabled','true');label.textContent='MOVE';}
  control.dataset.volley='idle';control.dataset.phase='';control.dataset.result='';control.style.setProperty('--counter-progress','0%');window.JAYOTimingHUD?.clear('rally');
 }
 function setKeeper(keeper){
  control.dataset.keeper=String(keeper);button.querySelector(".counter-symbol").textContent=keeper?"🧤":"↶";
  button.setAttribute("aria-label",keeper?"Move, or tap on green to catch":window.JAYOCombatAssist?.enabled!==false?"Hold and drag to move; flick on green to capture and return, or tap then swipe":"Drag to move; tap on green to capture and swipe to return");
 }
 function begin(start,duration,width,keeper=false){
  reset();setKeeper(keeper);windowState={start,ringStart:start,center:start+duration*.58,width,keeper,attempt:null,available:true};
  control.dataset.defensePhase='counter';control.dataset.ready='true';button.setAttribute('aria-disabled','false');label.textContent=keeper?'WAIT TO CATCH':'WAIT TO COUNTER';window.JAYOTimingHUD?.volleyFrame(windowState,start,'charging',label.textContent);
 }
 function beginVolley(start,centerMs,width,keeper=false,cleanWidth=width,onCommit=null,timeSource=null,assist=false){
  reset();setKeeper(keeper);
  const virtualNow=timeSource?timeSource(performance.now()):performance.now();
  windowState={start,ringStart:virtualNow,center:start+centerMs,width,cleanWidth:Math.min(width,cleanWidth),keeper,volley:true,attempt:null,available:true,onCommit,timeSource,assist};
  control.dataset.volley='active';control.dataset.phase='charging';button.setAttribute('aria-disabled','false');label.textContent=keeper?JAYOKeys.say('TAP GREEN TO CATCH','SPACE ON GREEN'):assist?JAYOKeys.say('FLICK ON GREEN','SPACE ON GREEN'):JAYOKeys.say('TAP GREEN TO CAPTURE','SPACE ON GREEN');window.JAYOTimingHUD?.volleyFrame(windowState,virtualNow,'charging',label.textContent);
 }
 function canTap(){return !!(windowState?.volley&&windowState.available&&windowState.attempt===null);}
 function setOpportunity(available,cleanWidth){
  const s=windowState;if(!s?.volley||s.attempt!==null)return;
  s.available=!!available;if(Number.isFinite(cleanWidth))s.cleanWidth=Math.min(s.width,cleanWidth);
  control.dataset.volley=s.available?'active':'idle';if(!s.available){control.dataset.phase='';label.textContent='MOVE · DODGE';}
 }
 function press(now,lane=null){
  const s=windowState;if(!s||s.attempt!==null||!s.available)return false;
  const dist=now-s.center;
  // A premature tap should not burn the only capture attempt before amber opens.
  if(s.volley&&s.assist&&Math.abs(dist)>s.width/2){label.textContent=dist<0?'WAIT FOR GREEN':'WINDOW CLOSED';return false;}
  if(s.onCommit&&s.onCommit()===false)return false;
  s.attempt=now-s.center;const clean=Math.abs(s.attempt)<=(s.cleanWidth??s.width)/2,amber=s.volley&&Math.abs(s.attempt)<=s.width/2;
  if(clean&&lane)s.returnLane=lane;
  control.dataset.phase='pressed';control.dataset.result=clean?'clean':amber?'deflect':'miss';
  if(s.volley)control.dataset.volley='active';
  button.setAttribute('aria-disabled','true');
  label.textContent=clean?(s.volley?(s.keeper?'CAUGHT':s.returnLane?'VOLLEY · '+s.returnLane.toUpperCase():JAYOKeys.say('CAPTURED · SWIPE NEXT','CAPTURED · ARROW NEXT')):'PERFECT TIMING'):amber?'DEFLECTED':!s.volley&&s.keeper&&Math.abs(s.attempt)<=s.width*.85?'GLANCING SAVE':s.attempt<0?'TOO EARLY':'TOO LATE';
  window.JAYOTimingHUD?.volleyFrame(s,now,clean?'clean':amber?'deflect':'miss',label.textContent,true);
  return true;
 }
 function captureTap(now=performance.now(),downAt=null){
  if(!canTap())return false;
  const s=windowState,toVirtual=t=>s.timeSource?s.timeSource(t):t;
  let stamp=toVirtual(now);
  // Assisted: recognize a short stationary tap that *starts* on green, even
  // when the finger lifts slightly late. Never backdate beyond the same tap.
  if(s.assist&&Number.isFinite(downAt)&&downAt<=now&&now-downAt<=380){
   const down=toVirtual(downAt);
   if(Math.abs(down-s.center)<Math.abs(stamp-s.center))stamp=down;
  }
  return press(stamp);
 }
 // A flick is a clean timing action, never an amber deflection or early attempt.
 function canFlick(realNow=performance.now()){
  const s=windowState;if(!canTap()||!s.assist||s.keeper)return false;
  const now=s.timeSource?s.timeSource(realNow):realNow;
  return Math.abs(now-s.center)<=(s.cleanWidth??s.width)/2;
 }
 function captureFlick(realNow,lane){
  if(!['left','right','forward','backward'].includes(lane)||!canFlick(realNow))return false;
  const s=windowState;return press(s.timeSource?s.timeSource(realNow):realNow,lane);
 }
 function returnLane(){return windowState?.returnLane??null;}
 // Pointer gestures in tracking are classified by JAYOEvade; this listener is
 // retained only for the legacy counter preview. Accessibility activation and
 // C key are single-click equivalents of a short stationary tap.
 button.addEventListener('pointerdown',e=>{if(windowState&&!windowState.volley){e.preventDefault();press(performance.now());}});
 button.addEventListener('click',e=>{if(e.detail===0&&windowState){if(windowState.volley)captureTap();else press(performance.now());}});
 window.addEventListener('keydown',e=>{if(windowState&&(e.key===' '||e.key.toLowerCase()==='c')&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();if(windowState.volley)window.JAYOEvade.volleyKey();else press(performance.now());}});
 function update(now){
  const s=windowState;if(!s||s.attempt!==null)return;
  window.JAYOEvade?.syncFlick?.(performance.now());
  if(!s.available){window.JAYOTimingHUD?.volleyFrame(s,now,'incoming','MOVE · DODGE');return;}
  const dist=now-s.center,progress=clamp((now-s.ringStart)/Math.max(1,s.center-s.ringStart),0,1);
  control.style.setProperty('--counter-progress',progress*100+'%');
  const perfect=Math.abs(dist)<=(s.cleanWidth??s.width)/2,near=s.volley?Math.abs(dist)<=s.width/2:s.keeper&&Math.abs(dist)<=s.width*.85;
  control.dataset.phase=perfect?'perfect':near?'near':dist>0?'late':'charging';
  label.textContent=perfect?(s.volley?(s.keeper?JAYOKeys.say('TAP NOW · CATCH','PRESS SPACE'):s.assist?JAYOKeys.say('FLICK NOW · RETURN','PRESS SPACE'):JAYOKeys.say('TAP NOW · CAPTURE','PRESS SPACE')):'TAP NOW!'):near?(s.volley?JAYOKeys.say('TAP TO DEFLECT','SPACE TO DEFLECT'):'GLANCING SAVE'):dist>0?'TOO LATE':s.volley?'MOVE TO RIM · WAIT FOR GREEN':s.keeper?'WAIT TO CATCH':'WAIT TO COUNTER';
  window.JAYOTimingHUD?.volleyFrame(s,now,control.dataset.phase,label.textContent);
 }
 function end(){const attempt=windowState?.attempt??null;reset();return attempt;}
 return {begin,beginVolley,canTap,captureTap,canFlick,captureFlick,returnLane,setOpportunity,update,end,reset,setKeeper};
})();
