'use strict';
// The ring at your feet, for dodging. It is a picture of the engine's own hit area: your feet are inside it exactly when
// the ball will hit you. Red means a hit, green with a check mark means you are clear. Never changes the shot or the result.
const JAYOFloorTarget=(()=>{
 // Feet move .75 as far up and down the screen as sideways (trackingOffset), so the ring uses the same shape.
 const FLOOR=.75;
 function sample({baseX,floorY,radius,aimX,aimY,outerRadius,locked,zone,sixLeft=null}){
  const w=Math.max(0,radius*2*outerRadius),safe=!!locked&&zone==='miss';
  // Six balls: the ring is cut into six, and each one you have dodged turns green.
  const dodged=safe?1:locked&&sixLeft!==null?Math.max(0,Math.min(1,(6-sixLeft)/6)):0;
  return {x:baseX+aimX*radius,y:floorY+aimY*radius*FLOOR,w,h:w*FLOOR,safe,dodged,split:!safe&&dodged>0,locked:!!locked};
 }
 function parts(el){
  if(document.getElementById('floorBack'))return;
  const make=id=>{const c=document.createElement('canvas');c.id=id;c.className='floor-ring';c.hidden=true;c.setAttribute('aria-hidden','true');return c;};
  const tick=document.createElement('div');tick.id='floorCheck';tick.className='floor-check';tick.hidden=true;tick.setAttribute('aria-hidden','true');tick.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg>';
  el.after(make('floorBack'),make('floorFront'),tick);
 }
 const extras=()=>typeof document==='undefined'?[]:['floorBack','floorFront','floorCheck'].map(id=>document.getElementById(id)).filter(Boolean);
 function clear(el){if(el)el.hidden=true;extras().forEach(n=>{n.hidden=true;});if(typeof window!=='undefined')window.JAYORings?.reset();}
 // shotY is how far the athlete has moved: the part of the ring nearer than their feet is drawn in front of their legs.
 function draw(el,input){
  if(!el)return;const p=sample(input);
  if(![p.x,p.y,p.w,p.h].every(Number.isFinite)){clear(el);return;}
  parts(el);el.hidden=false;el.dataset.locked=String(p.locked);el.dataset.safe=String(p.safe);
  const lift=input.lift||0,k=lift?1+(.43/FLOOR-1)*lift:1;
  // The falling ball's shadow sits in the middle of the ring.
  let at={x:p.x,y:p.y,w:p.w,h:p.h};if(lift){const g=window.JAYOOverhead,q=(x,y)=>g.project(g.floor(x,y),lift),cy=input.floorY+(p.y-input.floorY)*k,L=q(p.x-p.w/2,cy),R=q(p.x+p.w/2,cy),T=q(p.x,cy-p.h*k/2),B=q(p.x,cy+p.h*k/2);at={x:(L.x+R.x)/2,y:(T.y+B.y)/2,w:R.x-L.x,h:B.y-T.y};}
  el.style.left=at.x+'px';el.style.top=at.y+'px';el.style.width=at.w+'px';el.style.height=at.h+'px';
  const back=document.getElementById('floorBack'),front=document.getElementById('floorFront'),b=document.getElementById('floorCheck');back.hidden=front.hidden=false;
  const edge=window.JAYORings.floor(back,front,{...p,floorY:input.floorY,feetY:lift>.02?null:input.floorY+(input.shotY||0)*input.radius*FLOOR,pieces:input.sixLeft==null?0:6,lift,area:input.area||0,follow:input.follow??.6});
  b.hidden=!p.safe;b.style.left=edge.x+'px';b.style.top=Math.min(edge.y,(el.parentElement?.clientHeight||Infinity)-20)+'px';
  return p;
 }
 return {FLOOR,sample,draw,clear};
})();
if(typeof window!=='undefined')window.JAYOFloorTarget=JAYOFloorTarget;
if(typeof module==='object'&&module.exports)module.exports=JAYOFloorTarget;
