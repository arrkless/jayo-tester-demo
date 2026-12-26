'use strict';
// V87 — visual timing mirror. No additional clock controls gameplay:
// callers pass the exact attack/volley timestamps and engine thresholds.
window.JAYOTimingHUD=(()=>{
 const panel=document.getElementById('timingPanel'),mode=document.getElementById('timingMode'),status=document.getElementById('timingStatus');
 if(!panel||!mode||!status)return null;
 let kind='idle',hold=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const put=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
 function stopHold(){if(hold){clearTimeout(hold);hold=0;}}
 function paint({type,title,message,start=0,center=0,end=1,green=0,amber=0,now=0,phase='idle',available=false,marker=true,result=false}){
  stopHold();kind=type;
  const duration=Math.max(1,end-start),pct=t=>clamp((t-start)/duration,0,1)*100;
  const band=(name,radius)=>{
   const left=pct(center-radius),right=pct(center+radius);
   panel.style.setProperty('--'+name+'-left',left+'%');panel.style.setProperty('--'+name+'-width',Math.max(0,right-left)+'%');
  };
  band('timing-amber',amber);band('timing-green',green);
  panel.style.setProperty('--timing-progress',pct(now)+'%');panel.style.setProperty('--timing-center',pct(center)+'%');
  panel.dataset.kind=type;panel.dataset.phase=phase;panel.dataset.available=String(available);
  panel.dataset.marker=String(marker);panel.dataset.result=String(result);
  put(mode,title);put(status,message);
  if(result)hold=setTimeout(()=>{hold=0;idle();},550);
 }
 function idle(){paint({type:'idle',title:'TIMING',message:'READY',marker:false});}
 function clear(expected=null,force=false){
  if(expected&&kind!==expected)return;
  if(!force&&panel.dataset.result==='true')return;
  idle();
 }
 function attackSpec(profile){
  return {type:'attack',title:'ATTACK TIMING',start:0,center:profile.centerMs,end:profile.centerMs+profile.earlyLateRadiusMs+80,green:profile.perfectRadiusMs,amber:profile.goodRadiusMs,available:true};
 }
 function attackReady(profile){
  paint({...attackSpec(profile),now:0,phase:'ready',message:JAYOKeys.say('DRAG & HOLD · RELEASE ON GREEN','HOLD AN ARROW · LET GO ON GREEN')});
 }
 function attackFrame(now,start,profile,quality,error){
  const message=quality==='perfect'?'RELEASE NOW!':quality==='good'?(error<0?'GOOD · HOLD':'GOOD · RELEASE'):error<0?'HOLD FOR GREEN':'LATE · RELEASE';
  paint({...attackSpec(profile),now:now-start,phase:quality,message});
 }
 function attackResult(error,profile,quality){
  const message=quality==='perfect'?'PERFECT RELEASE':quality==='good'?'GOOD RELEASE':error<0?'EARLY RELEASE':'LATE RELEASE';
  paint({...attackSpec(profile),now:profile.centerMs+error,phase:quality,message,result:true});
 }
 function incoming(start,profile,now,canMove=true,contactShown=false,guide=null){
  paint({type:'rally',title:profile.depth?'RALLY TIMING':'VOLLEY TIMING',start,center:start+profile.centerMs,end:start+profile.totalMs,now,
    phase:'incoming',available:!!guide?.eligible,green:guide?.eligible?guide.geometry.cleanWindowMs/2:0,amber:guide?.eligible?profile.windowMs/2:0,message:guide?.message||(!canMove?'NEED ENERGY':contactShown?'MOVE · DODGE':'MOVE · WAIT FOR GREEN')});
 }
 function volleyFrame(s,now,phase,message,result=false){
  // width and cleanWidth are the same values used by captureTap/press;
  // the outer amber zone is intentionally larger than the clean green zone.
  const radius=s.width/2,clean=(s.cleanWidth??s.width)/2;
  paint({type:'rally',title:s.keeper?'CATCH TIMING':'RALLY TIMING',start:s.start,center:s.center,end:s.center+Math.ceil(s.width*.55),
    green:clean,amber:radius,now,available:s.available,phase,message,result});
 }
 function returnReady(){
  paint({type:'return',title:'RALLY RETURN',message:JAYOKeys.say('SWIPE TO AIM & RELEASE','ARROW TO RETURN'),phase:'ready',marker:false});
 }
 idle();
 return {idle,clear,attackReady,attackFrame,attackResult,incoming,volleyFrame,returnReady};
})();
