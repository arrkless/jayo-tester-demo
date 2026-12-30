'use strict';
// One world plane; the combat engine owns positions. This layer projects them
// into the current arena's camera without changing gameplay coordinates.
window.JAYORanges=(()=>{
 const COLORS=['#ff646e','#ffd551','#42e78e'],TAU=Math.PI*2,$=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
 const stage=$('#stage'),canvas=document.createElement('canvas'),bar=document.createElement('div'),bg=$('.arena-bg'),feet=.09;
 const control=$('#evadeControl'),stick=$('#evadeStick'),status=$('#evadeStatus');
 canvas.id='rangeFloor';canvas.setAttribute('aria-hidden','true');$('.vignette').after(canvas);
 bar.id='rangeBar';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','Tactical movement');
 bar.innerHTML='<div class="range-readout"><b id="rangeCurrent"></b><small id="rangePreview" aria-live="polite"></small></div>';
 // Tactical controls are part of the existing joystick, not an additional movement pad.
 control.prepend(bar);
 const move=document.createElement('button');move.id='rangeMoveOnly';move.type='button';move.hidden=true;move.textContent='MOVE ONLY';move.setAttribute('aria-label','Move only: commit positioning and use turn');status.after(move);
 const rangeStatus=document.createElement('div');rangeStatus.id='rangeStatus';rangeStatus.hidden=true;rangeStatus.setAttribute('role','status');stage.append(rangeStatus);
 const cameraButton=document.createElement('button');cameraButton.id='rangeCamera';cameraButton.type='button';cameraButton.textContent='CAMERA · LOCKED';cameraButton.setAttribute('aria-pressed','true');stage.append(cameraButton);
 let home,info=null,model=null,shown=null,from=null,started=0,ms=0,raf=0,last=0,auto=true,zoom=1,tx=0,ty=0,centerTransition=null,positionMotion=null,tracking=null,yaw=0,orbitLock=null,lockedFrame=null,dodgePan=0,panAt=0;
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),same=(a,b)=>a&&b&&dist(a,b)<1e-6;
 const ease=JAYOOrbit.progress;
 const arenaReady=()=>{const s=window.JAYOArena3D?.status?.();return !!s?.ready&&s.id===home?.arena;};
 const orbitReady=()=>auto&&arenaReady();
 const cameraUnlocked=()=>orbitLock===null&&!stage.dataset.cine&&!stage.dataset.win&&!window.JAYOOverhead?.active?.();
 const zone=d=>d<=TurnEngine.movement.CL+1e-6?0:d<=TurnEngine.movement.MD+1e-6?1:2;
 const targetSide=()=>model?.turn==='e'?'p':'e';
 function measure(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return false;
  stage.classList.remove('ranged');const cam=window.JAYORings.camera(true);
  const read=id=>{const el=$(id),s=getComputedStyle(el),H=parseFloat(s.height),W=parseFloat(s.width);return {H,W,x:el.offsetLeft+W/2,y:el.offsetTop+H*(1-feet)};};
  const p=read('#pFighter'),e=read('#eFighter');stage.classList.add('ranged');
  if(![p,e].every(f=>f.H>0&&f.W>0))return false;
  const P=cam.floor(p.x,p.y),E=cam.floor(e.x,e.y),center={x:(P.x+E.x)/2,z:(P.z+E.z)/2},L=dist(P,E);
  if(!Number.isFinite(L)||L<.001)return false;
  // Shared world-space pivot and floor scale; yaw changes only the view.
  // Ground scale governs character height as well as ranges (no oversized fighters).
  const raw=(q,k)=>({x:center.x+k*q.x,z:center.z+k*q.z,y:0});
  const baseScale=cam.flat({x:center.x,z:center.z,y:0}).scale;
  const fits=k=>{for(let i=0;i<48;i++){const t=TAU*i/48,q=raw({x:8.2*Math.cos(t),z:8.2*Math.sin(t)},k),f=cam.flat(q);if(cam.depth(q)<2.5||f.x<w*.055||f.x>w*.945||f.y<Math.max(cam.horizon+16,h*.38)||f.y>h*.94)return false;}return true;};
  let lo=0,hi=Math.max(L/6,w/(8.2*Math.max(baseScale,.01)));for(let i=0;i<28;i++){const k=(lo+hi)/2;if(fits(k))lo=k;else hi=k;}
  const unit=Math.max(lo,.02),world=q=>raw(JAYOOrbit.rotate(q,yaw),unit),arena=stage.dataset.arena||'sunstone';
  lockedFrame=null;home={w,h,cam,world,unit,arena,floorUnit:JAYOOrbit.floorUnit(arena,TurnEngine.movement.R),center,baseScale,p,e,baseH:(p.H+e.H)/2,shape:{p:p.W/p.H,e:e.W/e.H},rawW:parseFloat(bg.style.backgroundSize)||w,rawH:parseFloat(bg.style.backgroundSize.split(' ')[1])||h,rawTop:parseFloat(bg.style.backgroundPosition.split(' ')[1])||0};
  // groundArena supplies the uncropped art dimensions; avoid parsing a previous zoom after resize.
  if(stage.dataset.rangeBaseW){home.rawW=+stage.dataset.rangeBaseW;home.rawH=+stage.dataset.rangeBaseH;home.rawTop=+stage.dataset.rangeBaseTop;}
  return true;
 }
 function flat(q){return lockedFrame?JAYOOrbit.lockedFlat(q,yaw,lockedFrame):home.cam.flat(home.world(q));}
 function rawBox(side,q){const f=flat(q),H=clamp(4.0*(lockedFrame?.unit??home.unit)*f.scale,24,home.h*.52),W=H*home.shape[side];return {x:f.x,y:f.y,W,H};}
 function box(side,q){const k=rawBox(side,q);return {x:k.x*zoom+tx,y:k.y*zoom+ty,H:k.H*zoom,W:k.W*zoom};}
 function put(side,q){const b=box(side,q),s=stage.style,n='--r'+side;s.setProperty(n+'x',(b.x-b.W/2).toFixed(1)+'px');s.setProperty(n+'b',(home.h-b.y-b.H*feet).toFixed(1)+'px');s.setProperty(n+'w',b.W.toFixed(1)+'px');s.setProperty(n+'h',b.H.toFixed(1)+'px');}
 function cameraTarget(){
  if(lockedFrame)return {z:1,x:0,y:0};
  const {w,h}=home,bs=['p','e'].map(s=>rawBox(s,shown[s]));if(info?.plan)bs.push(rawBox('p',info.plan.pos));
  const minX=Math.min(...bs.map(b=>b.x-b.W/2)),maxX=Math.max(...bs.map(b=>b.x+b.W/2)),minY=Math.min(...bs.map(b=>b.y-b.H*(1-feet))),maxY=Math.max(...bs.map(b=>b.y+b.H*feet));
  const gap=dist(shown.p,shown.e),cap=clamp(Math.min((w-18)/(maxX-minX),(h-26)/(maxY-minY)),1,1.4),z=auto&&!calm()?Math.min(cap,1+.12*ease(clamp((8.6-gap)/6.1,0,1))):1;
  const coord=(low,high,v)=>clamp(v/2-(low+high)*z/2,(1-z)*v,0);
  return {z,x:coord(minX,maxX,w),y:coord(minY,maxY,h)};
 }
 function setCamera(now,quick=false){
  const dt=Math.min(80,now-(last||now-16));last=now;
  if(!arenaReady())yaw=0;
  else if(orbitReady()&&cameraUnlocked())yaw=quick||from||freeMoving||calm()?JAYOOrbit.heading(shown.p,shown.e,yaw,JAYOOrbit.DUEL_ANGLE):JAYOOrbit.follow(shown.p,shown.e,yaw,dt,JAYOOrbit.DUEL_ANGLE);
  // Use the actual mesh floor, and keep the player anchored regardless of distance.
  lockedFrame=arenaReady()?(auto?JAYOOrbit.lockedFrame(shown.p,yaw,home.w,home.h,home.floorUnit):JAYOOrbit.overviewFrame(home.w,home.h,home.floorUnit)):null;
  const t=cameraTarget(),factor=lockedFrame||quick||calm()?1:1-Math.exp(-dt/185);
  zoom=lerp(zoom,t.z,factor);tx=lerp(tx,t.x,factor);ty=lerp(ty,t.y,factor);
  if(Math.abs(zoom-t.z)<.001&&Math.abs(tx-t.x)<.2&&Math.abs(ty-t.y)<.2){zoom=t.z;tx=t.x;ty=t.y;}
  const w=home.w,h=home.h,rawW=home.rawW,rawH=home.rawH;
  bg.style.backgroundSize=(rawW*zoom)+'px '+(rawH*zoom)+'px';
  bg.style.backgroundPosition=((w-rawW)/2*zoom+tx)+'px '+(home.rawTop*zoom+ty)+'px';
  window.JAYOArena3D?.framing?.({zoom,x:tx,y:ty,yaw,center:lockedFrame?{x:0,z:0}:home.center,follow:lockedFrame,cutaway:auto&&!!lockedFrame,fighters:{p:shown.p,e:shown.e}});
 }
 // Defense-only lens shift. Keep world and shot math in the original locked
 // coordinate frame; only the visible layers move. Thus a dodge cannot steer the shot.
 function updateDodgePan(now,reset=false){
  const dt=panAt?now-panAt:16;panAt=now;
  let target=0;
  if(!reset&&auto&&lockedFrame&&orbitLock!==null&&tracking?.side==='p'&&!calm()&&!stage.dataset.win&&!window.JAYOOverhead?.active?.()){
   const p=box('p',tracking.pos),origin=box('p',shown.p),e=box('e',shown.e);
   target=JAYOOrbit.dodgePanTarget(p.x-origin.x,home.w,e.x,e.W/2);
  }
  const next=reset||calm()?0:JAYOOrbit.dodgePanStep(dodgePan,target,dt);
  if(next!==dodgePan){dodgePan=next;stage.style.setProperty('--dodge-pan',dodgePan.toFixed(3)+'px');window.JAYOArena3D?.panHorizontal?.(dodgePan);}
  return target!==dodgePan;
 }
 function sync(p,e,turn,quick=false,visual=null){
  if(!p?.arenaPos||!e?.arenaPos)return;
  const actualGap=dist(p.arenaPos,e.arenaPos),actualZone=zone(actualGap);rangeStatus.hidden=false;
  rangeStatus.textContent=TurnEngine.rangeTuning.names[actualZone]+' · '+actualGap.toFixed(1)+' U';rangeStatus.style.setProperty('--range-color',COLORS[actualZone]);
  const next={p:{...p.arenaPos},e:{...e.arenaPos},turn};if(quick)tracking=null;
  if(model&&model.turn!==turn&&shown)centerTransition={from:{...shown[targetSide()]},at:performance.now()};
  const changed=!model||!same(next.p,model.p)||!same(next.e,model.e);model=next;
  if(!home&&!measure())return;
  if(quick||!shown){shown={p:next.p,e:next.e};from=null;positionMotion=null;ms=0;if(!visual?.settled)setCamera(performance.now(),true);if(!visual?.continuous){put('p',shown.p);put('e',shown.e);}}
  else if(changed){from={p:{...shown.p},e:{...shown.e}};started=performance.now();
   // The actual engine-approved plan, not screen-pixel velocity, chooses the gait.
   positionMotion=visual?.plan?.cost&&same(next[visual.side],visual.plan.pos)?visual:null;
   const plan=positionMotion?.plan;
   ms=calm()?0:plan?Math.round(clamp((plan.step===2?590:390)+plan.travel*75+(plan.mode==='retreat'?60:0),440,920)):Math.round(clamp(390+Math.max(dist(from.p,next.p),dist(from.e,next.e))*200,560,1120));
   for(const side of ['p','e'])if(!same(from[side],next[side]))window.JAYORigs.clearMotion?.(side);
  }
  wake();
 }
 function resetCamera(){auto=true;home=null;lockedFrame=null;yaw=0;centerTransition=null;tracking=null;last=0;cameraButton.textContent='CAMERA · LOCKED';cameraButton.setAttribute('aria-pressed','true');}
 function layout(){if(!model)return;if(!measure())return;updateDodgePan(performance.now(),true);shown={p:{...model.p},e:{...model.e}};from=null;positionMotion=null;ms=0;zoom=1;tx=ty=0;setCamera(performance.now(),true);put('p',shown.p);put('e',shown.e);wake();}
 // Only planning owns the joystick while its shared combat controller is idle.
 const tactical=()=>!!info&&control.dataset.defensePhase==='idle'&&!document.querySelector('dialog[open]')&&!stage.dataset.win&&!stage.dataset.cine;
 let freeVector={x:0,y:0,pressure:0},freeLast=0,freeMoving=false,freeMotionX=0,freeMotionY=0,freeKeys=new Set(),freeShift=false;
 const freeHeld=()=>!!freeVector.pressure;
 function stopMotion(){
  const wasFree=!!info?.continuous||!!touch?.free;
  if(!wasFree)return;
  const id=touch?.free?touch.id:null;touch=null;freeKeys.clear();freeShift=false;freeVector={x:0,y:0,pressure:0};freeLast=0;
  if(freeMoving){(window.JAYORigs?.haltFree||window.JAYORigs?.clearMotion)?.('p');freeMoving=false;}
  freeMotionX=freeMotionY=0;setKnob(0,0);
  if(id!==null&&stick.hasPointerCapture?.(id)){try{stick.releasePointerCapture(id);}catch{}}
  if(control.dataset.defensePhase==='idle')info?.stop?.();
 }
 function freeInput(x,y,pressure){
  if(!tactical()||!info?.continuous)return;const n=Math.hypot(x,y);freeVector=n?{x:x/n,y:y/n,pressure:clamp(pressure,0,1)}:{x:0,y:0,pressure:0};
  if(!freeHeld()){freeLast=0;if(freeMoving){(window.JAYORigs?.haltFree||window.JAYORigs?.clearMotion)?.('p');freeMoving=false;freeMotionX=freeMotionY=0;}info.stop?.();}
  wake();
 }
 function freeTick(now){
  if(!freeHeld())return;
  if(info?.continuous&&TurnEngine.neutralMovementBudget(info.actor)<=1e-7){stopMotion();status.textContent='NO ENERGY';return;}
  if(!tactical()||!info?.continuous||!cameraUnlocked()){stopMotion();return;}
  const dt=freeLast?clamp((now-freeLast)/1000,0,.08):0;freeLast=now;if(!dt)return;
  const v=freeVector,d=JAYOOrbit.movementInput(v.x,v.y),moved=info.step(d.dx,d.dy,v.pressure,dt);
  if(moved){
   freeMoving=true;sync(info.actor,info.target,model.turn,true,{settled:true,continuous:true});
   if(orbitReady())yaw=JAYOOrbit.heading(shown.p,shown.e,yaw,JAYOOrbit.DUEL_ANGLE);
   if(window.JAYORigs?.freeLocomotion)window.JAYORigs.freeLocomotion('p',{dx:d.dx,dy:d.dy,travel:moved.travel,pressure:moved.pressure,seconds:dt});
   else{freeMotionX+=d.dx*moved.travel*.4;freeMotionY+=d.dy*moved.travel*.4;window.JAYORigs?.move?.('p',freeMotionX,freeMotionY);}
  }else if(freeMoving){(window.JAYORigs?.haltFree||window.JAYORigs?.clearMotion)?.('p');freeMoving=false;freeMotionX=freeMotionY=0;}
 }

 function update(){
  bar.hidden=move.hidden=!info||!!info.continuous;control.dataset.positioning=String(!!info);control.dataset.freeMotion=String(!!info?.continuous);
  cameraButton.hidden=!model;if(!info)return;
  if(info.continuous){
   control.dataset.planned='false';control.dataset.movePace='0';move.disabled=true;
   if(control.dataset.defensePhase==='idle'){stick.setAttribute('aria-disabled','false');stick.setAttribute('aria-label','Free movement: up advances, down retreats, left and right circle the opponent. Push farther to sprint. Release to stop. Arrows or WASD; Shift to sprint. Costs 1 energy per '+TurnEngine.neutralUnits(info.actor).toFixed(1)+' arena units traveled; no separate turn.');status.textContent='MOVE · 1⚡/'+TurnEngine.neutralUnits(info.actor).toFixed(1)+'U';}
   return;
  }
  const a=info.actor,p=info.plan,d=a.gap,z=zone(d);
  $('#rangeCurrent').textContent=TurnEngine.rangeTuning.names[z]+' · '+d.toFixed(1)+'u';$('#rangeCurrent').style.color=COLORS[z];
  $('#rangePreview').textContent=p?'→ '+TurnEngine.rangeTuning.names[zone(p.gap)]+' · '+p.cost+'⚡':'';
  $('#rangePreview').style.color=p?COLORS[zone(p.gap)]:'';
  control.dataset.planned=String(!!p);control.dataset.movePace=String(p?.step||0);move.disabled=!p;
  control.style.setProperty('--position-color',p?COLORS[zone(p.gap)]:COLORS[z]);
  if(control.dataset.defensePhase==='idle'){
   stick.setAttribute('aria-disabled','false');
   stick.setAttribute('aria-label','Positioning joystick. Push gently for a step or farther for a sprint. The preview shows the actual energy cost. Drag up to close in, down to retreat, or sideways and diagonally. Tap the center or press Escape to hold. Keyboard: arrows or WASD to step, hold Shift to sprint.');
   status.textContent=p?(p.step===2?'SPRINT SELECTED':'STEP SELECTED'):'POSITION';
  }
 }
 function open(state){
  if(info?.continuous&&(!state?.continuous||state.actor!==info.actor))stopMotion();
  if(!state&&touch){touch=null;stick.style.setProperty('--knob-x','0px');stick.style.setProperty('--knob-y','0px');}
  if(!state&&info&&control.dataset.defensePhase==='idle'){stick.setAttribute('aria-disabled','true');status.textContent='MOVE';}
  info=state;update();wake();
 }
 function loop(path,ctr,r){
  let pts=Array.from({length:96},(_,i)=>({x:ctr.x+r*Math.cos(TAU*i/96),z:ctr.z+r*Math.sin(TAU*i/96)}));
  // Clip the ground polygon before projection: the close follow camera may have
  // part of the arena behind its near plane, which must not wrap onto the screen.
  if(lockedFrame){const depth=q=>lockedFrame.A.d-JAYOOrbit.lockedWorld(q,yaw,lockedFrame).z,near=.4,a=pts;pts=[];for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length],dp=depth(p),dq=depth(q);if(dp>=near)pts.push(p);if((dp>=near)!==(dq>=near)){const t=(near-dp)/(dq-dp);pts.push({x:lerp(p.x,q.x,t),z:lerp(p.z,q.z,t)});}}}
  pts.forEach((p,i)=>{const f=flat(p),x=f.x*zoom+tx,y=f.y*zoom+ty;i?path.lineTo(x,y):path.moveTo(x,y);});if(pts.length)path.closePath();return path;
 }
 function render(){
  if(!home||!shown)return;const {w,h}=home,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.translate(dodgePan,0);
  const visible=!!model,show=visible&&!stage.dataset.win&&stage.dataset.cine!=='portrait'&&!window.JAYOOverhead?.active?.();canvas.style.opacity=show?'1':'0';if(!show)return;
  const target=tracking?.side===targetSide()?tracking.pos:shown[targetSide()],o={x:0,z:0},R=TurnEngine.movement.R,MIN=TurnEngine.movement.MIN,CL=TurnEngine.movement.CL,MD=TurnEngine.movement.MD;
  let ctr=target;if(centerTransition){const t=clamp((performance.now()-centerTransition.at)/360,0,1);ctr={x:lerp(centerTransition.from.x,target.x,ease(t)),z:lerp(centerTransition.from.z,target.z,ease(t))};if(t===1)centerTransition=null;}
  // Only the occupied range is illuminated. A planned move retains the current band
  // until the athlete crosses into a new band; the ghost marker previews the destination.
  const active=zone(dist(tracking?.side==='p'?tracking.pos:shown.p,tracking?.side==='e'?tracking.pos:shown.e));canvas.dataset.activeRange=TurnEngine.rangeTuning.names[active];
  canvas.dataset.previewRange=info?.plan?TurnEngine.rangeTuning.names[zone(info.plan.gap)]:'';
  c.save();c.clip(loop(new Path2D(),o,R));const band=(outer,inner,color)=>{const p=loop(new Path2D(),outer[0],outer[1]);if(inner)loop(p,inner[0],inner[1]);c.fillStyle=color;c.fill(p,'evenodd');};
  band([o,R],[ctr,MD],active===2?'#42e78e35':'#42e78e0b');
  band([ctr,MD],[ctr,CL],active===1?'#ffd55147':'#ffd5510e');
  band([ctr,CL],[ctr,MIN],active===0?'#ff646e50':'#ff646e12');
  band([ctr,MIN],null,'#e94a5d29');
  for(const [r,color,highlight] of [[MD,COLORS[active===2?2:1],active>=1],[CL,COLORS[active===1?1:0],active<=1],[MIN,COLORS[0],active===0]]){
   c.strokeStyle=color+(highlight?'e8':'65');c.lineWidth=highlight?2.2:1.15;c.stroke(loop(new Path2D(),ctr,r));
  }
  c.save();c.clip(loop(new Path2D(),ctr,MIN));c.strokeStyle='#ff72864a';c.lineWidth=1.2;c.beginPath();for(let x=-h;x<w;x+=14){c.moveTo(x,h);c.lineTo(x+h,0);}c.stroke();c.restore();c.restore();
  c.strokeStyle=active===2?'#42e78ee8':'#42e78e65';c.lineWidth=active===2?2.2:1.15;c.stroke(loop(new Path2D(),o,R));
  if(info?.plan){
   const a=flat(model.p),b=box('p',info.plan.pos),x=b.x,y=b.y,ax=a.x*zoom+tx,ay=a.y*zoom+ty,destination=COLORS[zone(info.plan.gap)];
   const rx=clamp(b.W*.20,17,31),ry=rx*.45,ang=Math.atan2(y-ay,x-ax),length=Math.hypot(x-ax,y-ay),endX=x-Math.cos(ang)*Math.min(length*.3,rx*.72),endY=y-Math.sin(ang)*Math.min(length*.3,rx*.72);
   c.save();c.lineCap='round';c.lineJoin='round';
   // Dark backing keeps the directional trail readable on every arena material.
   c.beginPath();c.moveTo(ax,ay);c.lineTo(endX,endY);c.strokeStyle='#08121bb8';c.lineWidth=5;c.stroke();
   c.strokeStyle=destination;c.lineWidth=2.5;c.setLineDash(info.plan.step===2?[9,5]:[4,5]);c.stroke();c.setLineDash([]);
   if(length>rx*1.15){c.beginPath();c.moveTo(endX-Math.cos(ang-.55)*9,endY-Math.sin(ang-.55)*9);c.lineTo(endX,endY);c.lineTo(endX-Math.cos(ang+.55)*9,endY-Math.sin(ang+.55)*9);c.stroke();}
   // Static, high-contrast landing reticle; no extra filled range bands or flashing.
   c.beginPath();c.ellipse(x,y,rx+3,ry+2,0,0,TAU);c.fillStyle='#08121bd1';c.fill();c.strokeStyle=destination;c.lineWidth=2.6;c.stroke();
   c.beginPath();c.ellipse(x,y,rx-2,Math.max(2,ry-1),0,0,TAU);c.fillStyle=destination+'43';c.fill();c.strokeStyle='#f0fbffdf';c.lineWidth=1.1;c.stroke();
   c.beginPath();c.moveTo(x-5,y);c.lineTo(x+5,y);c.moveTo(x,y-3);c.lineTo(x,y+3);c.strokeStyle=destination;c.lineWidth=1.7;c.stroke();c.restore();
  }
 }
 function tick(now){
  raf=0;if(!model||!home)return;
  freeTick(now);
  if(from){const t=ms?clamp((now-started)/ms,0,1):1,v=ease(t);
   for(const s of ['p','e']){const to=model[s];shown[s]={x:lerp(from[s].x,to.x,v),z:lerp(from[s].z,to.z,v)};}
   // The changing line between the actual fighters drives the camera, not stick input.
   // Update yaw before projecting either the athletes or the world-anchored floor.
   if(cameraUnlocked()&&orbitReady())yaw=JAYOOrbit.heading(shown.p,shown.e,yaw,JAYOOrbit.DUEL_ANGLE);
   for(const s of ['p','e']){const to=model[s];
    if(!same(from[s],to)){
     const b=rawBox(s,shown[s]),end=rawBox(s,to),start=rawBox(s,from[s]);
     if(positionMotion?.side===s&&window.JAYORigs.positionMove){
      const {step,mode,travel}=positionMotion.plan;window.JAYORigs.positionMove(s,{x:end.x-start.x,y:end.y-start.y,pace:step,mode,travel,progress:t});
     }else window.JAYORigs.move?.(s,(b.x-end.x)/Math.max(1,b.H*.27),(b.y-end.y)/Math.max(1,b.H*.20));
     if(t===1)window.JAYORigs.clearMotion?.(s);
    }
   }if(t===1){from=null;positionMotion=null;}
  }
  if(cameraUnlocked()){setCamera(now);put('p',shown.p);put('e',shown.e);}
  const panning=updateDodgePan(now);render();
  const q=cameraTarget();if(panning||freeHeld()||from||centerTransition||(cameraUnlocked()&&(Math.abs(zoom-q.z)>.001||Math.abs(tx-q.x)>.2||Math.abs(ty-q.y)>.2||(orbitReady()&&Math.abs(JAYOOrbit.delta(yaw,JAYOOrbit.bearing(shown.p,shown.e)+JAYOOrbit.DUEL_ANGLE))>.0005))))wake();
 }
 function wake(){if(!raf)raf=requestAnimationFrame(tick);}
 function wall(side){
  if(!home||!shown||dist(shown.p,shown.e)>2.55)return null;
  const a=flat(shown[side]),b=flat(shown[side==='p'?'e':'p']),dx=b.x-a.x,dy=(b.y-a.y)/.75,l=Math.hypot(dx,dy)||1;return {x:dx/l,y:dy/l};
 }
 move.addEventListener('click',()=>{if(tactical()&&info.plan)info.commit();});
 cameraButton.onclick=()=>{auto=!auto;cameraButton.textContent='CAMERA · '+(auto?'LOCKED':'WIDE');cameraButton.setAttribute('aria-pressed',String(auto));wake();};
 // Direction is opponent-relative, not screen-relative: up always closes the gap
 // and down always retreats, even after circling behind the opponent.
 let touch=null;
 // Fractions of the physical stick radius/diameter, never screen pixels.
 // A modest push is a step, pushing farther is a sprint.
 // Hysteresis prevents rapidly switching pace when hovering near that ring.
 const PUSH={dead:.09,sprint:.26,release:.21,travel:.34};
 const canSprint=(x,y)=>!!TurnEngine.moveCandidate(info.actor,info.target,x,y,2);
 const readPush=(dx,dy,width,wasSprint=false)=>{
  const r=Math.hypot(dx,dy);
  if(r<Math.max(7,width*PUSH.dead))return [0,0,1];
  const a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4;
  const x=Math.round(Math.cos(a)),y=Math.round(Math.sin(a));
  const pace=canSprint(x,y)&&r>=width*(wasSprint?PUSH.release:PUSH.sprint)?2:1;
  return [x,y,pace];
 };
 const preview=([x,y,requested=1],feedback=false)=>{
  if(!tactical())return;
  const pace=requested===2&&canSprint(x,y)?2:1,prev=info.plan;
  if((prev?.dx||0)===x&&(prev?.dy||0)===y&&info.pace===pace)return;
  // Direction and pace are applied atomically: no intermediate preview or cost.
  info.pick(x,y,pace);
  // Pulse once on entry into an actual legal sprint, never on rollback after cancel,
  // unavailable sprint, keyboard press, or repeated motion within the outer ring.
  if(feedback&&prev?.step!==2&&info?.plan?.step===2&&typeof navigator!=='undefined'&&typeof navigator.vibrate==='function'){
   try{navigator.vibrate(18);}catch{} // Optional hardware feature (not on iOS Safari).
  }
 };
 const setKnob=(x,y)=>{
  const r=Math.hypot(x,y)||1,k=Math.min(stick.clientWidth*PUSH.travel,r)/r;
  stick.style.setProperty('--knob-x',x*k+'px');stick.style.setProperty('--knob-y',y*k+'px');
 };
 stick.addEventListener('pointerdown',e=>{
  if(!tactical()||touch||e.button!==0)return;
  const r=stick.getBoundingClientRect(),p=info.plan;
  if(info.continuous){
   touch={free:true,id:e.pointerId,cx:r.left+r.width/2,cy:r.top+r.height/2,width:Math.min(r.width,r.height)};
   stick.setPointerCapture?.(e.pointerId);e.preventDefault();e.stopImmediatePropagation();freePointer(e);return;
  }
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,cx:r.left+r.width/2,cy:r.top+r.height/2,width:Math.min(r.width,r.height),initial:[p?.dx||0,p?.dy||0,info.pace],last:null,dragged:false};
  stick.setPointerCapture?.(e.pointerId);e.preventDefault();e.stopImmediatePropagation();
 },true);
 stick.addEventListener('pointermove',e=>{
  if(touch?.id!==e.pointerId)return;
  e.preventDefault();e.stopImmediatePropagation();if(!tactical())return;
  if(touch.free){freePointer(e);return;}
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
  if(!touch.dragged&&Math.hypot(dx,dy)<Math.max(7,touch.width*PUSH.dead))return;
  touch.dragged=true;setKnob(dx,dy);const v=readPush(dx,dy,touch.width,touch.last?.[2]===2);
  if(!touch.last||v.some((n,i)=>n!==touch.last[i])){touch.last=v;preview(v,true);}
 },true);
 const release=e=>{
  if(touch?.id!==e.pointerId)return;
  const t=touch;touch=null;e.stopImmediatePropagation();
  if(t.free){stopMotion();return;}
  if(!tactical())return;
  setKnob(0,0);
  if(e.type!=='pointerup'){preview(t.initial);return;}
  const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(t.dragged||Math.hypot(dx,dy)>=Math.max(7,t.width*PUSH.dead))preview(readPush(dx,dy,t.width,t.last?.[2]===2),true);
  else preview(readPush(e.clientX-t.cx,e.clientY-t.cy,t.width),true);
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,release,true);
 window.addEventListener('blur',()=>{if(info?.continuous){stopMotion();return;}if(!touch)return;const t=touch;touch=null;if(tactical()){setKnob(0,0);preview(t.initial);}});
 function freePointer(e){
  const dx=e.clientX-touch.cx,dy=e.clientY-touch.cy,r=Math.hypot(dx,dy),w=touch.width,dead=Math.max(7,w*PUSH.dead);
  setKnob(dx,dy);freeInput(dx,dy,r<=dead?0:clamp((r-dead)/(w*PUSH.travel-dead),.12,1));
 }
 const freeDirs={q:[0,-1],e:[0,1],z:[-1,0],c:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]};
 function freeKeyVector(){let x=0,y=0;for(const k of freeKeys){const d=freeDirs[k];if(d){x+=d[0];y+=d[1];}}freeInput(x,y,freeShift?1:.52);setKnob(x*stick.clientWidth*.2,y*stick.clientWidth*.2);}
 window.addEventListener('keyup',e=>{if(!info?.continuous)return;const k=e.key.toLowerCase();if(k==='shift')freeShift=false;else if(!freeKeys.delete(k))return;if(tactical())freeKeyVector();else stopMotion();});
 window.addEventListener('keydown',e=>{
  if(tactical()&&info.continuous&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&!e.target.isContentEditable){
   const k=e.key.toLowerCase();if(k==='escape'){e.preventDefault();stopMotion();return;}if(k==='shift'||freeDirs[k]){e.preventDefault();freeShift=!!e.shiftKey||k==='shift';if(freeDirs[k])freeKeys.add(k);freeKeyVector();}return;
  }
  if(!tactical()||e.defaultPrevented||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.isContentEditable)return;
  const dirs={q:[0,-1],e:[0,1],z:[-1,0],c:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0],escape:[0,0]};
  const dir=dirs[e.key.toLowerCase()];if(dir){e.preventDefault();preview([...dir,e.shiftKey&&dir.some(Boolean)?2:1]);}
 });
 if(typeof MutationObserver==="function")new MutationObserver(wake).observe(stage,{attributes:true,attributeFilter:["data-win","data-cine"]});
 return {COLORS,sync,layout,resetCamera,open,wall,stopMotion,screenVector:v=>JAYOOrbit.worldInput(v,yaw),lockOrbit(token,on=true){if(on)orbitLock=token;else if(token===null||orbitLock===token){orbitLock=null;if(token===null)updateDodgePan(performance.now(),true);}wake();},track(side,pos){tracking=pos?{side,pos}:null;if(tracking&&model){const d=dist(tracking.side==='p'?pos:model.p,tracking.side==='e'?pos:model.e),z=zone(d);rangeStatus.textContent=TurnEngine.rangeTuning.names[z]+' · '+d.toFixed(1)+' U';rangeStatus.style.setProperty('--range-color',COLORS[z]);}wake();},duration:()=>ms,home:()=>home,get dodgePan(){return dodgePan},get camera(){return {zoom,tx,ty,yaw,dodgePan,locked:!!lockedFrame&&auto,frame:lockedFrame}},project:q=>{if(!home)return null;const f=flat(q);return {x:f.x*zoom+tx,y:f.y*zoom+ty};}};
})();




