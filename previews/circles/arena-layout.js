'use strict';
// V85 display-only duel framing. Gameplay distances and movement physics are unchanged.
const JAYOArenaLayout=(()=>{
 const ART_RATIO=1672/941,DEPTH_MULT=1.33,GAP_MULT=.8;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function project({width:w,height:h,mobile=false,hud=mobile?120:150,near=.70,far=.59,wide=false}){
  // Laptops: the health panels sit at the sides, so the camera comes closer and both fighters use the full height.
  if(wide){
   const bgHeight=Math.max(h,w/ART_RATIO,h*.9/near)*1.12,bgWidth=bgHeight*ART_RATIO,top=clamp(h*.9-near*bgHeight,h-bgHeight,0);
   const pFloor=Math.round(h-(top+near*bgHeight)),oldDepth=Math.max(0,h-(top+far*bgHeight)-pFloor);
   const pSize=Math.min(h*.78,h-pFloor-6),eSize=Math.min(h*.6,pSize*.8),eFloor=Math.round(Math.min(pFloor+oldDepth*DEPTH_MULT,h-eSize-6));
   return {bgWidth,bgHeight,top,pFloor,eFloor,pSize,eSize,oldP:pSize,oldE:eSize,priorGap:pSize-eSize,targetGap:pSize-eSize,oldDepth,newDepth:eFloor-pFloor};
  }
  const desired=h*(mobile?.86:.88),bgHeight=Math.max(h,w/ART_RATIO,desired/near),bgWidth=bgHeight*ART_RATIO;
  const top=clamp(desired-near*bgHeight,h-bgHeight,0);
  const pFloor=Math.round(h-(top+near*bgHeight));
  const oldEFloor=Math.round(h-(top+far*bgHeight));
  const pad=mobile?0:8,pMin=mobile?68:96,eMin=mobile?55:76;
  const pRoom=h-hud-pFloor-pad;
  const oldP=Math.max(pMin,mobile?pRoom:Math.min(h*.68,pRoom));
  const oldERoom=h-hud-oldEFloor-pad;
  const oldE=Math.max(eMin,mobile?Math.min(pRoom*.75,oldERoom):Math.min(h*.49,pRoom*.76,oldERoom));
  // Increase the painted depth gap by one third, except when the far model would
  // become too small or collide with the HUD on an unusually tight viewport.
  const oldDepth=Math.max(0,oldEFloor-pFloor);
  const requestedFloor=pFloor+oldDepth*DEPTH_MULT;
  const safeFloor=h-hud-pad-Math.max(eMin,oldE*.90);
  const eFloor=Math.round(Math.max(oldEFloor,Math.min(requestedFloor,safeFloor)));
  // Reduce the previous display-height gap by exactly 20%; let the far athlete
  // grow when possible and reduce the front athlete only where HUD space demands.
  const priorGap=Math.max(0,oldP-oldE),targetGap=priorGap*GAP_MULT;
  const eRoom=h-hud-eFloor-pad;
  const eSize=Math.max(eMin,Math.min(oldP-targetGap,eRoom));
  const pSize=Math.max(eMin,eSize+targetGap);
  return {bgWidth,bgHeight,top,pFloor,eFloor,pSize,eSize,oldP,oldE,priorGap,targetGap,oldDepth,newDepth:eFloor-pFloor};
 }
 return {project,DEPTH_MULT,GAP_MULT};
})();
if(typeof module==='object'&&module.exports)module.exports=JAYOArenaLayout;
