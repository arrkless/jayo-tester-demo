'use strict';
// V96 presentation/input clock only. No change to the authoritative engine's
// hit radii, green/amber thresholds, energy requirements or virtual time.
const JAYOCombatAssist=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 // Display effective (context/release-adjusted) accuracy, from 65%=1.00 to
 // 100%=1.25, extrapolated gently below 65% to a minimum of .78.
 const ballScale=acc=>clamp(1+( (Number.isFinite(+acc)?+acc:85)-65)*.25/35,.78,1.25);
 function clock(start,profile,enabled,rate=.45){
  const a=Math.max(0,profile.lockMs??profile.contactMs-70),b=Math.max(a,profile.centerMs+profile.windowMs/2),r=enabled?clamp(rate,.45,1):1;
  const realEnd=a+(b-a)/r;
  return {slowStart:a,slowEnd:b,rate:r,extraMs:realEnd-b,
   at(real){const t=Math.max(0,real-start);return start+(t<=a?t:t<realEnd?a+(t-a)*r:t-(realEnd-b));},
   slowed(real){const t=real-start;return r<1&&t>=a&&t<realEnd;}
  };
 }
 // Predict the contact zone after tracking lock; classification and cost remain authoritative.
 function rallyGuide(shot,engine){
  const g=shot.contact||engine.trackingGeometry(shot.profile,Math.hypot(shot.aimX-shot.x,shot.aimY-shot.y));
  const energy=shot.receiver.energy,moveCost=shot.contact?.movementCost??(shot.travel>=engine.trackingTuning.travelCostThreshold&&energy>=engine.trackingTuning.moveEnergyCost?engine.trackingTuning.moveEnergyCost:0);
  const eligible=(g.zone==='glancing'||g.intercept)&&energy-moveCost>=engine.trackingVolleyCost(shot);
  const message=energy-moveCost<engine.trackingVolleyCost(shot)?'NEED ENERGY FOR RALLY':eligible?engine.sixVolley(shot.move)&&!engine.isKeeper(shot.receiver.athlete)&&typeof window!=='undefined'&&window.JAYOBurst?window.JAYOBurst.prompt(engine.burstHits(shot.profile,g.separation??Math.hypot(shot.aimX-shot.x,shot.aimY-shot.y))):(engine.isKeeper(shot.receiver.athlete)?(typeof JAYOKeys==='undefined'?'RIM · TAP GREEN':JAYOKeys.say('RIM · TAP GREEN','RIM · SPACE ON GREEN')):(typeof JAYOKeys==='undefined'?'RIM · FLICK ON GREEN':JAYOKeys.say('RIM · FLICK ON GREEN','RIM · SPACE ON GREEN'))):g.zone==='direct'?'SLOW · MOVE TO RIM':'DODGE · MOVE BACK TO RIM';
  return {eligible,message,geometry:g};
 }
 function poseFor(f,penalties){
  const agi=penalties?.agility||0,vol=penalties?.volley||0,acc=penalties?.accuracy||0;
  // Retain the existing limb pose priority so an impaired gait never disappears
  // because of a head hit. Head_Clutch still plays immediately on head impact.
  const region=agi||vol?(agi>=vol?'leg':'arm'):acc>0?'head':(f.injury||'body');
  const severity=region==='leg'?agi/12:region==='arm'?vol/12:region==='head'?acc/20:0;
  return {region,severity:severity>0?Math.min(.8,.24+.56*severity):0};
 }
 const defenseMode=search=>new URLSearchParams(search||'').get('defense')==='classic'?'classic':'assist';
 const enabled=typeof location==='undefined'||defenseMode(location.search)==='assist';
 return {ballScale,clock,rallyGuide,poseFor,defenseMode,enabled};
})();
if(typeof window!=='undefined')window.JAYOCombatAssist=JAYOCombatAssist;
if(typeof module!=='undefined')module.exports=JAYOCombatAssist;
