'use strict';
// Visual-only projection of the same projectile curve used for animation.
// No RNG, targeting prediction, combat state mutation, or gameplay timing.
const JAYOTrajectory=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function point(from,to,t,path,stageHeight){
  t=clamp(t,0,1);const u=1-Math.pow(1-t,1.12),wave=Math.sin(t*Math.PI);
  let x=from.x+(to.x-from.x)*u,y=from.y+(to.y-from.y)*u;
  // Bomb punt: up toward the camera between the two fighters, hang there, then fall ever faster onto the landing spot.
  if(path==='BOMB'||path==='METEOR'){
   const lift=t<.45?Math.sin(t/.45*Math.PI/2):1-Math.pow((t-.45)/.55,2.3);
   const mid=path==='METEOR'?.36:.45;
   x=from.x+(to.x-from.x)*(t<.45?mid*Math.sin(t/.45*Math.PI/2):mid+(1-mid)*Math.pow((t-.45)/.55,1.5));
   const ground=from.y+(to.y-from.y)*t,peak=stageHeight*(path==='METEOR'?.2:.24);y=ground+(Math.min(peak,ground)-ground)*lift;
  }
  if(path==='QUAKE')return quake(from,to,t,stageHeight);
  if(path==='HIGH ARC')y-=wave*Math.min(100,stageHeight*.18);
  if(path==='CURVE')y-=wave*42;
  if(path==='LOW SKIM')y+=wave*30;
  if(path==='BOUNCE'){const bounce=.78,ground=Math.max(from.y,to.y)+Math.min(40,stageHeight*.10);y=t<=bounce?from.y+(ground-from.y)*Math.pow(t/bounce,1.24):ground+(to.y-ground)*((t-bounce)/(1-bounce));}
  // Heavy topspin: climbs early, hangs, then dives at the opponent's feet.
  if(path==='TOPSPIN')y-=Math.sin(Math.PI*Math.pow(t,.72))*(1-t*t*t)*Math.min(120,stageHeight*.23);
  // 'DRIVEN', a headed volley, keeps the straight line: from the forehead flat down to the feet.
  return {x,y};
 }
 // Earthshaker Dunk: slammed into the court under the rim, up and out of the picture at the same speed, then down from above on the opponent.
 // It waits up there until both his feet are back on the ground. Looks only: the landing spot and time are the engine's.
 const SLAM=.07,FALL=.54;
 function quake(from,to,t,stageHeight){
  const floor=Math.max(from.y+20,to.y+stageHeight*.17),x0=from.x+(to.x-from.x)*.07,speed=(floor-from.y)/SLAM;
  if(t<SLAM)return {x:from.x+(x0-from.x)*t/SLAM,y:from.y+speed*t,phase:'slam'};
  if(t<FALL){const y=floor-speed*(t-SLAM);return {x:x0+(to.x-x0)*(t-SLAM)*.5,y,phase:y<-stageHeight*.2?'gone':'up'};}
  const k=(t-FALL)/(1-FALL),top=-stageHeight*.35;return {x:to.x+(from.x-to.x)*.16*(1-k),y:top+(to.y-top)*Math.pow(k,1.35),phase:'fall'};
 }
 // How big the bomb punt looks: 0 is its real size, 1 its biggest, at the top. It is back to real size before it lands. Looks only.
 function swell(t){t=clamp(t,0,1);if(t<.45)return Math.pow(Math.sin(t/.45*Math.PI/2),1.6);const k=(t-.45)/.45;return k>=1?0:Math.pow(Math.cos(k*Math.PI/2),1.6);}
 /* Curve Shot: past the camera at a shallow angle and only part of the way to it, out wide, then a hard hook into the opponent.
    bend.out is how far it swings past the opponent, bend.front how far it comes toward the viewer, in pixels. */
 const PASS=.40;
 function curlPoint(from,to,t,{out,front},most){
  const c1={x:from.x+(to.x-from.x)*.55,y:from.y+front},c2={x:to.x+out,y:to.y+(from.y-to.y)*.32+front*.3},v=1-t,a=v*v*v,b=3*v*v*t,c=3*v*t*t,d=t*t*t;
  const q=t<PASS?Math.sin(t/PASS*Math.PI/2):Math.pow(Math.cos((t-PASS)/(1-PASS)*Math.PI/2),2);
  return {x:a*from.x+b*c1.x+c*c2.x+d*to.x,y:a*from.y+b*c1.y+c*c2.y+d*to.y,grow:1+(most-1)*q};
 }
 /* Haaland's kicks: off the foot straight at the viewer, close to the lens, then curling away to the opponent. Looks only:
    it starts at `from`, ends exactly on `to` at t=1, and grow is 1 at both ends. most: how many times bigger it is at the lens. */
 const NEAR=.34;
 function lensPoint(from,to,t,{lens,most,bend}){
  t=clamp(t,0,1);if(bend)return curlPoint(from,to,t,bend,most);
  // How near it is, in distance, not in size: that is why it rushes up at the lens and shrinks quickly once it is past it.
  const q=t<NEAR?Math.sin(t/NEAR*Math.PI/2):Math.pow(Math.cos((t-NEAR)/(1-NEAR)*Math.PI/2),1.5),grow=1/(1-(1-1/most)*q),k=(grow-1)/(most-1),u=t*t*(3-2*t);
  return {x:(from.x+(to.x-from.x)*u)*(1-k)+lens.x*k,y:(from.y+(to.y-from.y)*u)*(1-k)+lens.y*k,grow};
 }
 function samples(from,to,progress,path,height,segments=24,curve=null){
  const start=clamp(path==='QUAKE'?Math.max(progress,FALL):progress,0,1); // only the fall is worth reading
  return Array.from({length:segments+1},(_,i)=>curve?lensPoint(from,to,start+(1-start)*i/segments,curve):point(from,to,start+(1-start)*i/segments,path,height));
 }
 function trace(ctx,points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();}
 function chevron(ctx,point,direction,size){
  const len=Math.hypot(direction.x,direction.y);if(len<.01)return;
  const ux=direction.x/len,uy=direction.y/len,nx=-uy,ny=ux;
  ctx.beginPath();ctx.moveTo(point.x-ux*size+nx*size*.68,point.y-uy*size+ny*size*.68);
  ctx.lineTo(point.x,point.y);
  ctx.lineTo(point.x-ux*size-nx*size*.68,point.y-uy*size-ny*size*.68);
  ctx.stroke();
 }
 function draw(canvas,{from,to,progress,path,width,height,locked,manual,dpr=1,curve=null}){
  if(!canvas||!width||!height)return;
  const ctx=canvas.getContext?.('2d');if(!ctx){canvas.hidden=true;return;}
  const ratio=clamp(dpr||1,1,2),w=Math.round(width*ratio),h=Math.round(height*ratio);
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  canvas.hidden=false;canvas.dataset.locked=String(locked);
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
  const pts=samples(from,to,progress,path,height,24,curve);
  let length=0;for(let i=1;i<pts.length;i++)length+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
  if(length<3)return;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.globalAlpha=manual?1:.68;
  const color=locked?'#e5fff5':'#74f6e9';
  ctx.setLineDash(locked?[]:[7,6]);
  ctx.strokeStyle='rgba(4,16,28,.88)';ctx.lineWidth=5.3;trace(ctx,pts);
  ctx.strokeStyle=color;ctx.lineWidth=locked?2.7:2.4;trace(ctx,pts);
  // Direction chevrons are spaced along the remaining predicted travel, not along
  // an ideal dodge path. They follow the same curve and vanish near impact.
  ctx.setLineDash([]);
  for(const i of length>100?[9,17]:length>34?[13]:[]){
   const p=pts[i],v={x:pts[i+1].x-pts[i-1].x,y:pts[i+1].y-pts[i-1].y};
   ctx.strokeStyle='rgba(4,16,28,.95)';ctx.lineWidth=5.1;chevron(ctx,p,v,7.5);
   ctx.strokeStyle=color;ctx.lineWidth=2.3;chevron(ctx,p,v,7.5);
  }
  ctx.restore();
 }
 function clear(canvas){if(!canvas)return;canvas.hidden=true;delete canvas.dataset.locked;const ctx=canvas.getContext?.('2d');if(ctx){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);}}
 return {NEAR,PASS,point,lensPoint,swell,samples,draw,clear};
})();
if(typeof window!=='undefined')window.JAYOTrajectory=JAYOTrajectory;
if(typeof module!=='undefined')module.exports=JAYOTrajectory;

