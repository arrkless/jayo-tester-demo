'use strict';
// Visual projection of the EXISTING attack geometry. Never mutates the shot,
// reads controls, runs a clock or computes the result.
const JAYOFloorTarget=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function sample({baseX,floorY,radius,aimX,aimY,outerRadius,directRadius,elapsed,windupMs,centerMs,locked,cleanWindowMs,canVolley,committed,reduced=false}){
  const travel=clamp((elapsed-windupMs)/Math.max(1,centerMs-windupMs),0,1);
  const green=!!canVolley&&!committed&&locked&&Math.abs(elapsed-centerMs)<=Math.max(0,cleanWindowMs)/2;
  const w=Math.max(0,radius*2*outerRadius),h=w*.43;
  return {x:baseX+aimX*radius,y:floorY+aimY*radius*.43,w,h,core:clamp(directRadius/Math.max(.001,outerRadius),0,1),ring:reduced?1:1+1.1*(1-travel),green,locked:!!locked};
 }
 function clear(el){if(el)el.hidden=true;}
 function draw(el,input){
  if(!el)return;const p=sample(input);
  if(![p.x,p.y,p.w,p.h,p.ring].every(Number.isFinite)){clear(el);return;}
  el.hidden=false;el.dataset.locked=String(p.locked);el.dataset.green=String(p.green);
  el.style.left=p.x+'px';el.style.top=p.y+'px';el.style.width=p.w+'px';el.style.height=p.h+'px';
  el.style.setProperty('--floor-core',String(p.core));el.style.setProperty('--floor-ring',String(p.ring));return p;
 }
 return {sample,draw,clear};
})();
if(typeof window!=='undefined')window.JAYOFloorTarget=JAYOFloorTarget;
if(typeof module==='object'&&module.exports)module.exports=JAYOFloorTarget;
