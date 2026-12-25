'use strict';
// Presentation only: classify the resolved impact relative to the moved
// athlete, not attack name, lane guess, intended aim, or an additional RNG roll.
const JAYOInjury=(()=>{
 const clips={body:'Body_Recoil',arm:'Arm_Grab',head:'Head_Clutch',leg:'Limp'};
 function regionForImpact(shot,contact){
  if(!shot||!contact||!(contact.damage>0)||contact.returned||contact.caught||contact.zone==='miss')return null;
  const {aimX,aimY,x,y,profile}=shot;
  if(![aimX,aimY,x,y].every(Number.isFinite)||!profile)return 'body';
  const dx=aimX-x,dy=aimY-y,core=Math.max(profile.directRadius??.12,(profile.outerRadius??.41)*.24);
  // The body core stays a body strike. Outside it, use the actual visible
  // upper/lower/lateral contact sectors. Vertical projection is 0.75 in app.js.
  if(Math.hypot(dx,dy)<=core)return 'body';
  if(Math.abs(dy)*.75>=Math.abs(dx)*.72)return dy<0?'head':'leg';
  return 'arm';
 }
 function clipForRegion(region){return clips[region]||clips.body;}
 function remember(actor,target,result){
  // Only the terminal damaging contact can set the lasting injury. Returned,
  // caught, dodged or zero-damage deflections leave previous injuries alone.
  const last=result?.tracking?.history?.at(-1);
  const region=Object.prototype.hasOwnProperty.call(clips,last?.injuryRegion)?last.injuryRegion:null;
  if(!region)return;
  if(result.damage>0&&last.receiver==='target')target.injury=region;
  if(result.counterDamage>0&&last.receiver==='actor')actor.injury=region;
 }
 return {regionForImpact,clipForRegion,remember};
})();
if(typeof window!=='undefined')window.JAYOInjury=JAYOInjury;
if(typeof module!=='undefined')module.exports=JAYOInjury;
