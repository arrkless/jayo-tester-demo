'use strict';
// Pure camera math; world-space positions are never mutated by the view.
const JAYOOrbit=(()=>{
 const TAU=2*Math.PI;
 const delta=(from,to)=>((to-from+Math.PI)%TAU+TAU)%TAU-Math.PI;
 const bearing=(p,e)=>Math.atan2(e.z-p.z,e.x-p.x);
 // Renderer convention: yaw rotates world x/z about the camera's floor pivot.
 const rotate=(q,yaw)=>({x:Math.cos(yaw)*q.x+Math.sin(yaw)*q.z,z:-Math.sin(yaw)*q.x+Math.cos(yaw)*q.z});
 const heading=(p,e,previous)=>previous+delta(previous,bearing(p,e));
 const follow=(p,e,previous,dt)=>{const d=heading(p,e,previous)-previous;return Math.abs(d)<.0005?previous+d:previous+d*(1-Math.exp(-Math.max(0,Math.min(80,dt))/160));};
 // Smooth gait acceleration and braking are inherited by the camera angle.
 const progress=t=>t*t*(3-2*t);
 return {delta,bearing,rotate,heading,follow,progress};
})();
if(typeof module==='object'&&module.exports)module.exports=JAYOOrbit;
