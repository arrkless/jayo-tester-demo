'use strict';
// One world plane; the combat engine owns positions. This layer projects them
// into the current arena's camera without changing gameplay coordinates.
window.JAYORanges=(()=>{
 const COLORS=['#ff646e','#ffd551','#42e78e'],TAU=Math.PI*2,$=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
 const stage=$('#stage'),canvas=document.createElement('canvas'),bar=document.createElement('div'),bg=$('.arena-bg'),feet=.09;
 const control=$('#evadeControl'),stick=$('#evadeStick'),status=$('#evadeStatus');
 canvas.id='rangeFloor';canvas.setAttribute('aria-hidden','true');$('.vignette').after(canvas);
 bar.id='rangeBar';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','Tactical movement');
 bar.innerHTML='<div class="range-readout"><b id="rangeCurrent"></b><small id="rangePreview"></small></div><div class="range-pace" aria-label="Joystick push distance"><span data-pace="1"><i></i> STEP ⚡1</span><span data-pace="2"><i></i> SPRINT ⚡2</span></div>';
 // Tactical controls are part of the existing joystick, not an additional movement pad.
 control.prepend(bar);
 const compass=document.createElement('span');compass.className='position-compass';compass.setAttribute('aria-hidden','true');
 const directions=[[0,-1,'▲','CLOSER'],[1,-1,'↗',''],[1,0,'▶',''],[1,1,'↘',''],[0,1,'▼','FARTHER'],[-1,1,'↙',''],[-1,0,'◀',''],[-1,-1,'↖','']];
 compass.innerHTML=directions.map(([x,y,arrow,label],i)=>'<i data-sector="'+x+','+y+'" style="--sx:'+Math.sin(i*Math.PI/4).toFixed(4)+';--sy:'+(-Math.cos(i*Math.PI/4)).toFixed(4)+'">'+(label?'<small>'+label+'</small>':arrow)+'</i>').join('');
 stick.append(compass);
 const move=document.createElement('button');move.id='rangeMoveOnly';move.type='button';move.hidden=true;move.textContent='MOVE ONLY';move.setAttribute('aria-label','Move only: commit positioning and use turn');status.after(move);
 const cameraButton=document.createElement('button');cameraButton.id='rangeCamera';cameraButton.type='button';cameraButton.textContent='CAMERA · AUTO';cameraButton.setAttribute('aria-pressed','true');stage.append(cameraButton);
 let home,info=null,model=null,shown=null,from=null,started=0,ms=0,raf=0,last=0,auto=true,zoom=1,tx=0,ty=0,centerTransition=null,positionMotion=null;
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),same=(a,b)=>a&&b&&dist(a,b)<1e-6;
 const ease=t=>t*t*(3-2*t);
 const zone=d=>d<=TurnEngine.movement.CL+1e-6?0:d<=TurnEngine.movement.MD+1e-6?1:2;
 const targetSide=()=>model?.turn==='e'?'p':'e';
 function measure(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return false;
  stage.classList.remove('ranged');const cam=window.JAYORings.camera(true);
  const read=id=>{const el=$(id),s=getComputedStyle(el),H=parseFloat(s.height),W=parseFloat(s.width);return {H,W,x:el.offsetLeft+W/2,y:el.offsetTop+H*(1-feet)};};
  const p=read('#pFighter'),e=read('#eFighter');stage.classList.add('ranged');
  if(![p,e].every(f=>f.H>0&&f.W>0))return false;
  const P=cam.floor(p.x,p.y),E=cam.floor(e.x,e.y),center={x:(P.x+E.x)/2,z:(P.z+E.z)/2},L=dist(P,E);
  if(!Number.isFinite(L)||L<.001)return false;const basis={x:(E.x-P.x)/L,z:(E.z-P.z)/L};
  const cos=.8660254037844386,sin=-.5; // rotate approved symmetric starting axis onto arena's camera axis
  const angle=Math.atan2(basis.z,basis.x)-Math.atan2(sin,cos),a=Math.cos(angle),b=Math.sin(angle);
  const raw=(q,k)=>({x:center.x+k*(a*q.x-b*q.z),z:center.z+k*(b*q.x+a*q.z),y:0});
  // Fit the entire fixed arena within the floor and keep the original near/far face framing.
  const fits=k=>{for(let i=0;i<48;i++){const t=TAU*i/48,q=raw({x:8.2*Math.cos(t),z:8.2*Math.sin(t)},k),f=cam.flat(q);if(cam.depth(q)<2.5||f.x<w*.075||f.x>w*.925||f.y<Math.max(cam.horizon+20,h*.40)||f.y>h*.92)return false;}return true;};
  let lo=0,hi=L/6;for(let i=0;i<25;i++){const k=(lo+hi)/2;if(fits(k))lo=k;else hi=k;}
  const unit=Math.max(lo,.02),world=q=>raw(q,unit),baseScale=cam.flat({x:center.x,z:center.z,y:0}).scale;
  home={w,h,cam,world,unit,baseScale,p,e,baseH:(p.H+e.H)/2,shape:{p:p.W/p.H,e:e.W/e.H},rawW:parseFloat(bg.style.backgroundSize)||w,rawH:parseFloat(bg.style.backgroundSize.split(' ')[1])||h,rawTop:parseFloat(bg.style.backgroundPosition.split(' ')[1])||0};
  // groundArena supplies the uncropped art dimensions; avoid parsing a previous zoom after resize.
  if(stage.dataset.rangeBaseW){home.rawW=+stage.dataset.rangeBaseW;home.rawH=+stage.dataset.rangeBaseH;home.rawTop=+stage.dataset.rangeBaseTop;}
  return true;
 }
 function flat(q){return home.cam.flat(home.world(q));}
 function rawBox(side,q){const f=flat(q),H=clamp(home.baseH*f.scale/home.baseScale,home.h*.20,home.h*.62),W=H*home.shape[side];return {x:f.x,y:f.y,W,H};}
 function box(side,q){const k=rawBox(side,q);return {x:k.x*zoom+tx,y:k.y*zoom+ty,H:k.H*zoom,W:k.W*zoom};}
 function put(side,q){const b=box(side,q),s=stage.style,n='--r'+side;s.setProperty(n+'x',(b.x-b.W/2).toFixed(1)+'px');s.setProperty(n+'b',(home.h-b.y-b.H*feet).toFixed(1)+'px');s.setProperty(n+'w',b.W.toFixed(1)+'px');s.setProperty(n+'h',b.H.toFixed(1)+'px');}
 function cameraTarget(){
  const {w,h}=home,bs=['p','e'].map(s=>rawBox(s,shown[s]));if(info?.plan)bs.push(rawBox('p',info.plan.pos));
  const minX=Math.min(...bs.map(b=>b.x-b.W/2)),maxX=Math.max(...bs.map(b=>b.x+b.W/2)),minY=Math.min(...bs.map(b=>b.y-b.H*(1-feet))),maxY=Math.max(...bs.map(b=>b.y+b.H*feet));
  const gap=dist(shown.p,shown.e),cap=clamp(Math.min((w-18)/(maxX-minX),(h-26)/(maxY-minY)),1,1.4),z=auto&&!calm()?Math.min(cap,1+.4*ease(clamp((8.6-gap)/6.1,0,1))):1;
  const coord=(low,high,v)=>clamp(v/2-(low+high)*z/2,(1-z)*v,0);
  return {z,x:coord(minX,maxX,w),y:coord(minY,maxY,h)};
 }
 function setCamera(now,quick=false){
  const t=cameraTarget(),factor=quick||calm()?1:1-Math.exp(-Math.min(80,now-(last||now-16))/185);last=now;
  zoom=lerp(zoom,t.z,factor);tx=lerp(tx,t.x,factor);ty=lerp(ty,t.y,factor);
  if(Math.abs(zoom-t.z)<.001&&Math.abs(tx-t.x)<.2&&Math.abs(ty-t.y)<.2){zoom=t.z;tx=t.x;ty=t.y;}
  const w=home.w,h=home.h,rawW=home.rawW,rawH=home.rawH;
  bg.style.backgroundSize=(rawW*zoom)+'px '+(rawH*zoom)+'px';
  bg.style.backgroundPosition=((w-rawW)/2*zoom+tx)+'px '+(home.rawTop*zoom+ty)+'px';
  window.JAYOArena3D?.framing?.({zoom,x:tx,y:ty});
 }
 function sync(p,e,turn,quick=false,visual=null){
  if(!p?.arenaPos||!e?.arenaPos)return;const next={p:{...p.arenaPos},e:{...e.arenaPos},turn};
  if(model&&model.turn!==turn&&shown)centerTransition={from:{...shown[targetSide()]},at:performance.now()};
  const changed=!model||!same(next.p,model.p)||!same(next.e,model.e);model=next;
  if(!home&&!measure())return;
  if(quick||!shown){shown={p:next.p,e:next.e};from=null;positionMotion=null;ms=0;setCamera(performance.now(),true);put('p',shown.p);put('e',shown.e);}
  else if(changed){from={p:{...shown.p},e:{...shown.e}};started=performance.now();
   // The actual engine-approved plan, not screen-pixel velocity, chooses the gait.
   positionMotion=visual?.plan?.cost&&same(next[visual.side],visual.plan.pos)?visual:null;
   const plan=positionMotion?.plan;
   ms=calm()?0:plan?Math.round(clamp((plan.cost===2?590:390)+plan.travel*75+(plan.mode==='retreat'?60:0),440,920)):Math.round(clamp(390+Math.max(dist(from.p,next.p),dist(from.e,next.e))*200,560,1120));
   for(const side of ['p','e'])if(!same(from[side],next[side]))window.JAYORigs.clearMotion?.(side);
  }
  wake();
 }
 function layout(){if(!model)return;if(!measure())return;shown={p:{...model.p},e:{...model.e}};from=null;positionMotion=null;ms=0;zoom=1;tx=ty=0;setCamera(performance.now(),true);put('p',shown.p);put('e',shown.e);wake();}
 // Only planning owns the joystick while its shared combat controller is idle.
 const tactical=()=>!!info&&control.dataset.defensePhase==='idle'&&!document.querySelector('dialog[open]')&&!stage.dataset.win&&!stage.dataset.cine;
 function update(){
  bar.hidden=move.hidden=!info;control.dataset.positioning=String(!!info);
  cameraButton.hidden=!model;if(!info)return;
  const a=info.actor,p=info.plan,d=a.gap,z=zone(d);
  $('#rangeCurrent').textContent=TurnEngine.rangeTuning.names[z]+' · '+d.toFixed(1)+'u';$('#rangeCurrent').style.color=COLORS[z];
  $('#rangePreview').textContent=p?'→ '+TurnEngine.rangeTuning.names[zone(p.gap)]+' · '+p.cost+'⚡':'HOLD · 0⚡';
  $('#rangePreview').style.color=p?COLORS[zone(p.gap)]:'';
  bar.querySelectorAll('[data-pace]').forEach(b=>{const n=+b.dataset.pace,available=n<=a.energy&&n<=TurnEngine.maxSteps(a);b.classList.toggle('unavailable',!available);b.classList.toggle('on',p?.cost===n);b.setAttribute('aria-disabled',String(!available));});
  compass.querySelectorAll('[data-sector]').forEach(b=>{const [x,y]=b.dataset.sector.split(',').map(Number);b.classList.toggle('blocked',!TurnEngine.moveCandidate(a,info.target,x,y,info.pace));b.classList.toggle('on',!!p&&p.dx===x&&p.dy===y);});
  control.dataset.planned=String(!!p);control.dataset.movePace=String(p?.cost||0);move.disabled=!p;
  control.style.setProperty('--position-color',p?COLORS[zone(p.gap)]:COLORS[z]);
  if(control.dataset.defensePhase==='idle'){
   stick.setAttribute('aria-disabled','false');
   stick.setAttribute('aria-label','Positioning joystick. Push slightly for a step (1 energy) or to the outer ring for a sprint (2 energy). Drag up to close in, down to retreat, or sideways and diagonally. Tap the center or press Escape to hold. Keyboard: arrows or WASD to step, hold Shift to sprint.');
   status.textContent=p?(p.cost===2?'SPRINT SELECTED':'STEP SELECTED'):'POSITION';
  }
 }
 function open(state){
  if(!state&&touch){touch=null;stick.style.setProperty('--knob-x','0px');stick.style.setProperty('--knob-y','0px');}
  if(!state&&info&&control.dataset.defensePhase==='idle'){stick.setAttribute('aria-disabled','true');status.textContent='MOVE';}
  info=state;update();wake();
 }
 function loop(path,ctr,r){for(let i=0;i<=96;i++){const t=TAU*i/96,f=flat({x:ctr.x+r*Math.cos(t),z:ctr.z+r*Math.sin(t)}),x=f.x*zoom+tx,y=f.y*zoom+ty;i?path.lineTo(x,y):path.moveTo(x,y);}path.closePath();return path;}
 function render(){
  if(!home||!shown)return;const {w,h}=home,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const visible=!!info||!!from,show=visible&&!stage.dataset.win&&!stage.dataset.cine&&!window.JAYOOverhead?.active?.();canvas.style.opacity=show?'1':'0';if(!show)return;
  const target=shown[targetSide()],o={x:0,z:0},R=TurnEngine.movement.R,MIN=TurnEngine.movement.MIN,CL=TurnEngine.movement.CL,MD=TurnEngine.movement.MD;
  let ctr=target;if(centerTransition){const t=clamp((performance.now()-centerTransition.at)/360,0,1);ctr={x:lerp(centerTransition.from.x,target.x,ease(t)),z:lerp(centerTransition.from.z,target.z,ease(t))};if(t===1)centerTransition=null;}
  // Only the occupied range is illuminated. A planned move retains the current band
  // until the athlete crosses into a new band; the ghost marker previews the destination.
  const active=zone(dist(shown.p,shown.e));canvas.dataset.activeRange=TurnEngine.rangeTuning.names[active];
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
   c.strokeStyle=destination;c.lineWidth=2.5;c.setLineDash(info.plan.cost===2?[9,5]:[4,5]);c.stroke();c.setLineDash([]);
   if(length>rx*1.15){c.beginPath();c.moveTo(endX-Math.cos(ang-.55)*9,endY-Math.sin(ang-.55)*9);c.lineTo(endX,endY);c.lineTo(endX-Math.cos(ang+.55)*9,endY-Math.sin(ang+.55)*9);c.stroke();}
   // Static, high-contrast landing reticle; no extra filled range bands or flashing.
   c.beginPath();c.ellipse(x,y,rx+3,ry+2,0,0,TAU);c.fillStyle='#08121bd1';c.fill();c.strokeStyle=destination;c.lineWidth=2.6;c.stroke();
   c.beginPath();c.ellipse(x,y,rx-2,Math.max(2,ry-1),0,0,TAU);c.fillStyle=destination+'43';c.fill();c.strokeStyle='#f0fbffdf';c.lineWidth=1.1;c.stroke();
   c.beginPath();c.moveTo(x-5,y);c.lineTo(x+5,y);c.moveTo(x,y-3);c.lineTo(x,y+3);c.strokeStyle=destination;c.lineWidth=1.7;c.stroke();c.restore();
  }
 }
 function tick(now){
  raf=0;if(!model||!home)return;
  if(from){const t=ms?clamp((now-started)/ms,0,1):1,v=ease(t);
   for(const s of ['p','e']){const old=shown[s],to=model[s];shown[s]={x:lerp(from[s].x,to.x,v),z:lerp(from[s].z,to.z,v)};
    if(!same(from[s],to)){
     const b=rawBox(s,shown[s]),end=rawBox(s,to),start=rawBox(s,from[s]);
     if(positionMotion?.side===s&&window.JAYORigs.positionMove){
      const {cost,mode,travel}=positionMotion.plan;window.JAYORigs.positionMove(s,{x:end.x-start.x,y:end.y-start.y,pace:cost,mode,travel,progress:t});
     }else window.JAYORigs.move?.(s,(b.x-end.x)/Math.max(1,b.H*.27),(b.y-end.y)/Math.max(1,b.H*.20));
     if(t===1)window.JAYORigs.clearMotion?.(s);
    }
   }if(t===1){from=null;positionMotion=null;}
  }
  if(!window.JAYOOverhead?.active?.()&&!stage.dataset.win&&!stage.dataset.cine){setCamera(now);put('p',shown.p);put('e',shown.e);}
  render();
  const q=cameraTarget();if(from||centerTransition||(!stage.dataset.cine&&!stage.dataset.win&&!window.JAYOOverhead?.active?.()&&(Math.abs(zoom-q.z)>.001||Math.abs(tx-q.x)>.2||Math.abs(ty-q.y)>.2)))wake();
 }
 function wake(){if(!raf)raf=requestAnimationFrame(tick);}
 function wall(side){
  if(!home||!shown||dist(shown.p,shown.e)>2.55)return null;
  const a=flat(shown[side]),b=flat(shown[side==='p'?'e':'p']),dx=b.x-a.x,dy=(b.y-a.y)/.75,l=Math.hypot(dx,dy)||1;return {x:dx/l,y:dy/l};
 }
 move.addEventListener('click',()=>{if(tactical()&&info.plan)info.commit();});
 cameraButton.onclick=()=>{auto=!auto;cameraButton.textContent='CAMERA · '+(auto?'AUTO':'FIXED');cameraButton.setAttribute('aria-pressed',String(auto));wake();};
 // Direction is opponent-relative, not screen-relative: up always closes the gap
 // and down always retreats, even after circling behind the opponent.
 let touch=null;
 // Fractions of the physical stick radius/diameter, never screen pixels.
 // A modest push is a step, pushing past the marked ring is a sprint.
 // Hysteresis prevents rapidly switching pace when hovering near that ring.
 const PUSH={dead:.09,sprint:.26,release:.21,travel:.34};
 const canSprint=()=>info.actor.energy>=2&&TurnEngine.maxSteps(info.actor)>=2;
 const readPush=(dx,dy,width,wasSprint=false)=>{
  const r=Math.hypot(dx,dy);
  if(r<Math.max(7,width*PUSH.dead))return [0,0,1];
  const a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4;
  const pace=canSprint()&&r>=width*(wasSprint?PUSH.release:PUSH.sprint)?2:1;
  return [Math.round(Math.cos(a)),Math.round(Math.sin(a)),pace];
 };
 const preview=([x,y,requested=1],feedback=false)=>{
  if(!tactical())return;
  const pace=requested===2&&canSprint()?2:1,prev=info.plan;
  if((prev?.dx||0)===x&&(prev?.dy||0)===y&&info.pace===pace)return;
  // Direction and pace are applied atomically: no intermediate preview or cost.
  info.pick(x,y,pace);
  // Pulse once on entry into an actual legal sprint, never on rollback after cancel,
  // unavailable sprint, keyboard press, or repeated motion within the outer ring.
  if(feedback&&prev?.cost!==2&&info?.plan?.cost===2&&typeof navigator!=='undefined'&&typeof navigator.vibrate==='function'){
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
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,cx:r.left+r.width/2,cy:r.top+r.height/2,width:Math.min(r.width,r.height),initial:[p?.dx||0,p?.dy||0,info.pace],last:null,dragged:false};
  stick.setPointerCapture?.(e.pointerId);e.preventDefault();e.stopImmediatePropagation();
 },true);
 stick.addEventListener('pointermove',e=>{
  if(touch?.id!==e.pointerId)return;
  e.preventDefault();e.stopImmediatePropagation();if(!tactical())return;
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
  if(!touch.dragged&&Math.hypot(dx,dy)<Math.max(7,touch.width*PUSH.dead))return;
  touch.dragged=true;setKnob(dx,dy);const v=readPush(dx,dy,touch.width,touch.last?.[2]===2);
  if(!touch.last||v.some((n,i)=>n!==touch.last[i])){touch.last=v;preview(v,true);}
 },true);
 const release=e=>{
  if(touch?.id!==e.pointerId)return;
  const t=touch;touch=null;e.stopImmediatePropagation();
  if(!tactical())return;
  setKnob(0,0);
  if(e.type!=='pointerup'){preview(t.initial);return;}
  const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(t.dragged||Math.hypot(dx,dy)>=Math.max(7,t.width*PUSH.dead))preview(readPush(dx,dy,t.width,t.last?.[2]===2),true);
  else preview(readPush(e.clientX-t.cx,e.clientY-t.cy,t.width),true);
 };
 for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,release,true);
 window.addEventListener('blur',()=>{if(!touch)return;const t=touch;touch=null;if(tactical()){setKnob(0,0);preview(t.initial);}});
 window.addEventListener('keydown',e=>{
  if(!tactical()||e.defaultPrevented||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.isContentEditable)return;
  const dirs={q:[0,-1],e:[0,1],z:[-1,0],c:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0],escape:[0,0]};
  const dir=dirs[e.key.toLowerCase()];if(dir){e.preventDefault();preview([...dir,e.shiftKey&&dir.some(Boolean)?2:1]);}
 });
 return {COLORS,sync,layout,open,wall,duration:()=>ms,home:()=>home,get camera(){return {zoom,tx,ty}},project:q=>{const f=flat(q);return {x:f.x*zoom+tx,y:f.y*zoom+ty};}};
})();
