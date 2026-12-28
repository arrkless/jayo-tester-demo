'use strict';
/* Meteor Punt camera. Swings up until it looks down on the arena, the ball climbs at the lens, then it swings back
   before the landing mark locks. Looks only: positions on the floor, timing, hit area and dice are the engine's.
   Everything on the floor is taken off the normal picture, turned in 3D with the arena, and put back on the screen. */
window.JAYOOverhead=(()=>{
 const TILT=1.10,UP=620,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
 const $=s=>document.querySelector(s);
 let shot=null,raf=0;
 // 0 is the normal camera, 1 is overhead.
 function lift(now=performance.now()){
  if(!shot)return 0;const up=ease((now-shot.start)/UP);
  return shot.downAt&&now>shot.downAt?up*(1-ease((now-shot.downAt)/shot.downMs)):up;
 }
 // Floor point under a spot on the normal picture: x across, z towards the camera.
 function floor(x,y){const {A,k,left,top,CX}=JAYOArena3D.view();if(A.pitch)return JAYOOrbit.floorAt(A,k*A.f,left+k*CX,top+k*A.y,x,y);const z=A.f*A.h*k/Math.max(1,y-top-k*A.y);return {x:(x-left-k*CX)*z/(k*A.f),y:0,z:A.d-z};}
 function project(p,l=lift()){
  const {A,k,left,top,CX}=JAYOArena3D.view(),a=(A.pitch||0)+(TILT-(A.pitch||0))*l,c=Math.cos(a),s=Math.sin(a),r=p.z-A.pivot,Y=p.y*c-r*s,depth=A.d-(A.pivot+p.y*s+r*c),m=JAYOArena3D.pull(l);
  return {x:m.x+m.s*(left+k*(CX+A.f*p.x/depth)-m.cx),y:m.y+m.s*(top+k*(A.y+A.f*(A.h-Y)/depth)-m.cy),depth,scale:m.s*k*A.f/depth};
 }
 // The spot in the air that fills the given place on the overhead picture at the given distance.
 function lens(x,y,depth){
  const {A,k,left,top,CX}=JAYOArena3D.view(),m=JAYOArena3D.pull(1),X=(x-m.x)/m.s+m.cx,Yp=(y-m.y)/m.s+m.cy,c=Math.cos(TILT),s=Math.sin(TILT);
  const px=((X-left)/k-CX)*depth/A.f,py=A.h-((Yp-top)/k-A.y)*depth/A.f,pz=A.d-depth-A.pivot;
  return {x:px,y:py*c+pz*s,z:A.pivot+pz*c-py*s};
 }
 function place(side,l){
  const host=$(side==='p'?'#pFighter':'#eFighter'),sh=host.querySelector('.floor-shadow');if(!sh)return;
  const ex=parseFloat(host.style.getPropertyValue('--evade-x'))||0,ey=parseFloat(host.style.getPropertyValue('--evade-y'))||0;
  const f={x:sh.offsetLeft+sh.offsetWidth/2,y:sh.offsetTop+sh.offsetHeight/2},[ox,oy]=getComputedStyle(host).transformOrigin.split(' ').map(parseFloat),o={x:ox,y:oy},seen={x:host.offsetLeft+f.x+ex,y:host.offsetTop+f.y+ey},ground={x:seen.x,y:seen.y-ey*(1-.43/.75)};
  const w=floor(ground.x,ground.y),q=project(w,l),s=q.scale/project(w,0).scale,x=q.x+(seen.x-ground.x)*(1-l),y=q.y+(seen.y-ground.y)*(1-l);
  host.style.transform='translate('+(x-seen.x+(f.x-o.x)*(1-s))+'px,'+(y-seen.y+(f.y-o.y)*(1-s))+'px) scale('+s+')';
  sh.style.scale=mix(1,.75,l)+' '+mix(1,1.7,l);
 }
 function apply(now){
  const l=lift(now);window.JAYORigs.lift(l);JAYOArena3D.lift(l);place('p',l);place('e',l);
  $('#stage').dataset.overhead=l>.12?'true':'false';return l;
 }
 function frame(now){raf=0;if(!shot)return;apply(performance.now());if(shot.downAt&&performance.now()>shot.downAt+shot.downMs){stop();return;}raf=requestAnimationFrame(frame);}
 const available=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!!window.JAYOArena3D?.view?.()&&['p','e'].every(s=>JAYORigs.status(s).ready);
 // ground: where the receiver stands on the normal picture, measured before the camera moves.
 function begin(ground){stop();if(!available())return false;
  {const z=[ground.sender,ground.receiver].map(q=>floor(q.x,q.y).z);JAYOArena3D.frameFor(Math.min(...z),Math.max(...z));}
  shot={start:performance.now(),downAt:0,downMs:1,ground};raf=requestAnimationFrame(frame);return true;}
 function down(at,ms){if(shot&&!shot.downAt){shot.downAt=at;shot.downMs=ms;}}
 function stop(){
  cancelAnimationFrame(raf);raf=0;if(!shot)return;shot=null;window.JAYORigs.lift(0);window.JAYOArena3D.lift(0);
  for(const h of ['#pFighter','#eFighter']){const el=$(h);el.style.transform='';const s=el.querySelector('.floor-shadow');if(s)s.style.scale='';}
  $('#stage').dataset.overhead='false';
 }
 /* The ball's flight in 3D. PEAK of the way through it is right at the lens; it lands exactly on `to`, at its real size `own`.
    big is its size on screen at the lens. */
 const PEAK=.215;
 function flight({fromFloor,toFloor,to,own,big,t,l=lift()}){
  const W=$('#stage').clientWidth,H=$('#stage').clientHeight,a=floor(fromFloor.x,fromFloor.y),b=floor(toFloor.x,toFloor.y),base=project(b,0),{A,k,top}=JAYOArena3D.view(),D=own/base.scale;
  a.y=.35;const v=((to.y-top)/k-A.y)/A.f,angle=A.pitch||0;
  if(angle){ // Invert the lifted base screen ray at the receiver's ground depth.
   const {left,CX}=JAYOArena3D.view(),c=Math.cos(angle),s=Math.sin(angle),Y=A.h-v*base.depth,Z=A.d-base.depth-A.pivot;
   b.x=((to.x-left)/k-CX)*base.depth/A.f;b.y=Y*c+Z*s;b.z=A.pivot+Z*c-Y*s;
  }else b.y=A.h-v*base.depth;
  const near=D*k*A.f*JAYOArena3D.pull(1).s/big,q=lens(W*.5,H*.5,near);let p;
  if(t<PEAK){const u=t/PEAK,v=1-Math.pow(1-u,1.7);p={x:mix(a.x,q.x,v),y:mix(a.y,q.y,v),z:mix(a.z,q.z,v)};}
  else{const u=(t-PEAK)/(1-PEAK),v=ease(u*1.35),f=Math.pow(u,2.1);p={x:mix(q.x,b.x,v),y:mix(q.y,b.y,f),z:mix(q.z,b.z,v)};}
  const s=project(p,l);return {x:s.x,y:s.y,size:D*s.scale,hidden:s.depth<.35};
 }
 return {UP,PEAK,begin,down,stop,lift,flight,floor,project,active:()=>!!shot,ground:()=>shot?.ground||null};
})();
