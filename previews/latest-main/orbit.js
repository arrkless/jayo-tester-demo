'use strict';
// Pure camera math; world-space positions are never mutated by the view.
const JAYOOrbit=(()=>{
 const TAU=2*Math.PI,DUEL_ANGLE=Math.PI*14/36; // fixed diagonal: player foreground, opponent farther away
 const delta=(from,to)=>((to-from+Math.PI)%TAU+TAU)%TAU-Math.PI;
 const bearing=(p,e)=>Math.atan2(e.z-p.z,e.x-p.x);
 // Renderer convention: yaw rotates world x/z about the camera's floor pivot.
 const rotate=(q,yaw)=>({x:Math.cos(yaw)*q.x+Math.sin(yaw)*q.z,z:-Math.sin(yaw)*q.x+Math.cos(yaw)*q.z});
 const heading=(p,e,previous,offset=0)=>previous+delta(previous,bearing(p,e)+offset);
 const follow=(p,e,previous,dt,offset=0)=>{const d=heading(p,e,previous,offset)-previous;return Math.abs(d)<.0005?previous+d:previous+d*(1-Math.exp(-Math.max(0,Math.min(80,dt))/160));};
 // Smooth gait acceleration and braking are inherited by the camera angle.
 const progress=t=>t*t*(3-2*t);
 // Screen stick: up approaches, down retreats, horizontal orbits. Preserve magnitude.
 const movementInput=(x,y)=>({dx:x,dy:y});
 // During a locked attack, convert screen axes into the engine's fixed floor axes.
 const worldInput=(input,yaw)=>{const q=rotate({x:input.x,z:input.y},-yaw);return {x:q.x,y:q.z};};
 // Actual GLB floor meshes, measured from their normalized floor nodes. Keep a small foot clearance.
 const FLOOR_RADIUS=Object.freeze({sunstone:11.2,future:10.1,coliseum:10,jade:12.2,paradise:12});
 const FLOOR_CLEARANCE=.45;
 const floorUnit=(id,R=8.2)=>((FLOOR_RADIUS[id]??FLOOR_RADIUS.sunstone)-FLOOR_CLEARANCE)/R;
 // Player-relative camera. A fixed lens and target height; no distance-driven shrinking.
 // The off-axis principal point keeps the near fighter's feet fixed, including at the rim.
 const lockedFrame=(p,yaw,w,h,unit)=>{
  const q=rotate(p,yaw),shift={x:-q.x*unit,z:-q.z*unit};
  // Phones held sideways: lower camera, floor lower down, so the opponent stands below
  // the health panels instead of behind them. A thin strip only brings the athletes closer.
  const strip=w>h*3,side=!strip&&h<400&&w>h*1.5,d=14*unit,ch=(side?4.8:7.6)*unit,body=Math.min(h*(side?.46:strip?.48:.38),w*.33),f=d*body/(4*unit),left=w*.5,top=h*(side?.88:w<560?.70:.72)-f*ch/d;
  return {A:{f,h:ch,d,y:0,pivot:0},k:1,left,top,CX:0,shift,unit,body,width:w,height:h};
 };
 const overviewFrame=(w,h,unit)=>{
  const d=32*unit,ch=12*unit,f=Math.min(w*1.18,h*1.05);
  return {A:{f,h:ch,d,y:0,pivot:0},k:1,left:w*.5,top:h*.67-f*ch/d,CX:0,shift:{x:0,z:0},unit,body:4*unit*f/d};
 };
 const lockedWorld=(q,yaw,frame)=>{const r=rotate(q,yaw);return {x:r.x*frame.unit+frame.shift.x,z:r.z*frame.unit+frame.shift.z,y:0};};
 const lockedFlat=(q,yaw,frame)=>{const p=lockedWorld(q,yaw,frame),D=frame.A.d-p.z;return {x:frame.left+frame.A.f*p.x/D,y:frame.top+frame.A.f*frame.A.h/D,scale:frame.A.f/D};};
 // Screen-space horizontal camera truck: retain the original shot's projection.
 // Bound it so the opponent remains in frame and do not pan for depth-only movement.
 const dodgePanTarget=(dx,w,enemyX,enemyHalf=0)=>{
  const cap=w*.18,margin=w*.035,lo=Math.min(0,Math.max(-cap,margin+enemyHalf-enemyX)),hi=Math.max(0,Math.min(cap,w-margin-enemyHalf-enemyX));
  return Math.max(lo,Math.min(hi,-dx*.80));
 };
 const dodgePanStep=(from,to,dt)=>Math.abs(to-from)<.15?to:from+(to-from)*(1-Math.exp(-Math.max(0,Math.min(dt,100))/85));
 return {dodgePanTarget,dodgePanStep,DUEL_ANGLE,FLOOR_RADIUS,FLOOR_CLEARANCE,floorUnit,lockedFrame,overviewFrame,lockedWorld,lockedFlat,delta,bearing,rotate,heading,follow,progress,movementInput,worldInput};
})();
if(typeof module==='object'&&module.exports)module.exports=JAYOOrbit;

