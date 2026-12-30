/* Presentation only. This module never changes the engine's aim, damage, clock or timing windows. */
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.JAYOApprovedCinematics=api;})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
 const kind=(a,m)=>a.sport==='golf'&&m.name==='Power Drive'?'meteor':a.id==='men-gridiron-tom-brady'&&m.name==='Deep Bomb'?'meteor':a.id==='men-basketball-stephen-curry'&&m.name==='Deep Three'?'high':a.id==='women-track-shacarri-richardson'&&m.name==='Finish-Line Flash'?'ribbon':a.id==='men-basketball-lebron-james'&&m.name==='Power Dunk'?'rim':a.sport==='cricket'&&a.role==='Batter'&&m.ultimate?'crown':null;
 function flight(k,from,to,t,h,calm=false){
  if(calm||!['meteor','high'].includes(k))return null;
  t=clamp(t);if(t===1)return {...to,scale:1,hidden:false};const top=-Math.max(30,h*.18),out=.34,back=.53;
  // Leave the playfield early; re-enter before the final capture opportunity.
  if(t<=out){const u=t/out;return {x:mix(from.x,to.x,.3*u),y:mix(from.y,top,1-(1-u)**2),scale:1,hidden:false};}
  if(t<back)return {x:mix(from.x,to.x,.3+.45*(t-out)/(back-out)),y:top,scale:1,hidden:true};
  const v=(t-back)/(1-back),scale=k==='meteor'?1+2.8*Math.sin(Math.PI*v):1;
  return {x:mix(from.x,to.x,.75+.25*v),y:mix(top,to.y,v**1.45),scale,hidden:false};
 }
 function timing(k,ms){if(k!=='rim')return null;const w=ms/1000;return [[0,0],[w*.22,.17],[w*.48,.35],[w*.84,.43],[w*.94,.51],[w,.625],[w+.1,.78],[w+.33,1.04],[w+.72,1.46]];}
 return {kind,flight,timing};
});
