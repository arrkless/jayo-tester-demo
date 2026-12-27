'use strict';
/* Range circles. The three distances of a battle (rangeTuning in turn.js) drawn on the arena floor around the opponent. CLOSE is a
   closed circle with a low wall: nobody can step inside it. Tap a circle, or its chip, to stand there; the step is paid for when you attack. Looks and input only: prices, reach and damage are the engine's.
   Everything is placed on the floor with the arena's own camera, so circles, feet and body size stay in one perspective. */
window.JAYORanges=(()=>{
 // Hot when close, cool when far. Red and green stay free for the dodge ring.
 const COLORS=['#ff9a2e','#ffe14a','#45d0ff'],TAU=Math.PI*2,$=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 // Radius of each circle, as a share of the MID distance the fighters start at, and how far round the opponent you stand (degrees).
 // Close up you stand beside the opponent rather than in front, so both faces stay visible.
 // The wall stands a little inside the CLOSE distance, so your feet are always outside it.
 const RADIUS=[.66,1,1.25],SIDE=[46,0,0],WALL=.51,MS=430,names=()=>TurnEngine.rangeTuning.names;
 const stage=$('#stage'),canvas=document.createElement('canvas'),bar=document.createElement('div');
 canvas.id='rangeFloor';canvas.setAttribute('aria-hidden','true');$('.vignette').after(canvas);
 bar.id='rangeBar';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','Your distance');
 bar.innerHTML=COLORS.map((c,i)=>'<button type="button" data-range="'+i+'" style="--c:'+c+'"><b></b><small></small></button>').join('');stage.append(bar);
 let home=null,at={p:null,e:null},range=1,shown=1,pick=null,live=false,anims=[],glow=0,raf=0,onPick=null,moving=0,ticked=0;
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Where the plain layout puts both fighters: that is MID.
 function measure(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return false;
  stage.classList.remove('ranged');
  const cam=window.JAYORings.camera(),read=(el,size)=>{const s=getComputedStyle(el),H=parseFloat(s.height),W=parseFloat(s.width),left=el.offsetLeft,bottom=h-el.offsetTop-H;return {H,W,x:left+W/2,y:h-bottom-H*FEET};};
  const p=read($('#pFighter')),e=read($('#eFighter'));stage.classList.add('ranged');
  if(![p,e].every(f=>f.H>0&&f.W>0))return false;
  const P=cam.floor(p.x,p.y),E=cam.floor(e.x,e.y);
  const depth=q=>cam.depth(q),R=Math.hypot(P.x-E.x,P.z-E.z),turn=Math.atan2(E.x-P.x,P.z-E.z),k=Math.log(p.H/e.H)/Math.log(Math.max(1.02,depth(E)/depth(P)));
  home={w,h,cam,P,E,R,turn,p,e,k,near:cam.floor(w/2,h*(w<760?.86:.9)).z,shape:{p:p.W/p.H,e:e.W/e.H}};return true;
 }
 const FEET=.09; // the feet stand this share of the body above the bottom of its box
 // Your spot on each circle. Far back it swings round the side instead of leaving the picture.
 function spot(r){
  if(r===1)return home.P;const {E,R,turn,near}=home,d=R*RADIUS[r],room=near-E.z;
  let a=r<1?Math.max(turn,SIDE[r]*Math.PI/180):turn*.8;if(d*Math.cos(a)>room)a=Math.acos(clamp(room/d,-1,1));
  const s={x:E.x-d*Math.sin(a),z:E.z+d*Math.cos(a),y:0},q=home.cam.flat(s),edge=home.w*(home.w<760?.2:.31);
  // Never under the edge of the screen.
  if(q.x<edge){const f=home.cam.floor(edge,q.y);s.x=f.x;}
  return s;
 }
 const size=q=>home.e.H*Math.pow(home.cam.depth(home.E)/home.cam.depth(q),home.k);
 function box(side,q){const H=size(q),W=H*home.shape[side],f=home.cam.flat(q);return {x:f.x-W/2,b:home.h-(f.y+H*FEET),W,H,cx:f.x,cy:f.y};}
 function put(side,q){
  const b=box(side,q),s=stage.style,n='--r'+side;s.setProperty(n+'x',b.x.toFixed(1)+'px');s.setProperty(n+'b',b.b.toFixed(1)+'px');s.setProperty(n+'w',b.W.toFixed(1)+'px');s.setProperty(n+'h',b.H.toFixed(1)+'px');
  at[side]=q;return b;
 }
 // Moves a fighter to a floor point: the new box is set at once and a short run plays from the old one.
 function glide(side,q,ms=MS){
  const old=at[side]&&box(side,at[side]),b=put(side,q);if(!old||calm()||Math.hypot(old.cx-b.cx,old.cy-b.cy)<2)return 0;
  const el=$(side==='p'?'#pFighter':'#eFighter'),dx=old.cx-b.cx,dy=(b.b-old.b),n=el.animate([{translate:dx+'px '+dy+'px',scale:String(old.H/b.H)},{translate:'0px 0px',scale:'1'}],{duration:ms,easing:'cubic-bezier(.3,.1,.2,1)',composite:'add'});
  const unit=Math.max(1,home.p.H*.27),begin=performance.now();let done=false;
  // The rig's own running legs, fed the way this fighter is really going.
  window.JAYORigs.clearMotion?.(side,dx/unit,dy/unit/.75);const run=()=>{if(done)return;const t=clamp((performance.now()-begin)/ms,0,1),k=1-Math.pow(1-t,2.4);window.JAYORigs.move?.(side,dx*(1-k)/unit,dy*(1-k)/unit/.75);if(t<1)requestAnimationFrame(run);};run();
  const end=()=>{if(done)return;done=true;window.JAYORigs.clearMotion?.(side);anims=anims.filter(x=>x!==n);};n.onfinish=n.oncancel=end;anims.push(n);
  moving=performance.now()+ms;return ms;
 }
 const settle=()=>{anims.forEach(a=>a.cancel());anims=[];};
 function layout(){const keep=live;settle();if(!measure()){stage.classList.remove('ranged');return;}put('e',home.E);put('p',spot(shown));live=keep;draw();}
 // Both fighters square up for a range, at the start of a battle or a turn.
 function set(r,quick=false){range=shown=r;pick=null;if(!home)return;if(quick){settle();put('e',home.E);put('p',spot(r));}else{glide('e',home.E);glide('p',spot(r));}update();}
 // Your own step, before it is paid for.
 function preview(r){if(!home||r===shown)return;shown=r;pick=r===range?null:r;glide('p',spot(r));glide('e',home.E);update();}
 // The opponent steps: they do the running, you hold your ground.
 function foe(r){
  if(!home)return 0;const P=at.p,d=home.R*RADIUS[r],a=Math.atan2(at.e.x-P.x,P.z-at.e.z),wide=r<range?mix(a,Math.max(a,SIDE[r]*Math.PI/180),.8):a;
  range=shown=r;const q={x:P.x+d*Math.sin(wide),z:P.z-d*Math.cos(wide),y:0},f=home.cam.flat(q),lim=home.w*(home.w<760?.84:.8);if(f.x>lim)q.x=home.cam.floor(lim,f.y).x;
  const ms=glide('e',q);update();return ms;
 }
 // Which way the other fighter's closed circle is, in the engine's movement units, while you stand at its edge. Null anywhere else.
 function wall(side){
  if(!home||shown!==0||!at.p||!at.e)return null;const me=at[side],it=at[side==='p'?'e':'p'],dx=it.x-me.x,dz=it.z-me.z,d=Math.hypot(dx,dz)||1,s=home.R*.05;
  const a=home.cam.flat({x:me.x-dz/d*s,z:me.z+dx/d*s,y:0}),b=home.cam.flat({x:me.x+dz/d*s,z:me.z-dx/d*s,y:0}),m=home.cam.flat(it),o=home.cam.flat(me);
  const tx=b.x-a.x,ty=(b.y-a.y)/.75,l=Math.hypot(tx,ty)||1;let x=-ty/l,y=tx/l;if(x*(m.x-o.x)+y*(m.y-o.y)/.75<0){x=-x;y=-y;}return {x,y};
 }
 // open: it is your turn and nothing is being aimed yet.
 function open(state){live=!!state;if(state){onPick=state.pick;if(home&&at.e!==home.E)set(range);} // square up again after the opponent has moved
  update(state);}
 let info=null;
 function update(state=info){
  info=state;bar.hidden=!live||!home;bar.dataset.moving=pick===null?'':'true';
  if(live&&state)[...bar.children].forEach((b,i)=>{
   const o=state.options[i],n=names()[i];b.querySelector('b').textContent=n;b.querySelector('small').textContent=i===range?(shown===i?'HERE':'STAY'):o.ok?o.cost+' ⚡':o.why;
   b.classList.toggle('on',i===shown);b.disabled=!o.ok;b.setAttribute('aria-pressed',String(i===shown));
   b.setAttribute('aria-label',n+(i===range?', where you are':o.ok?', step costs '+o.cost+' energy':', '+o.why.toLowerCase()));
  });
  wake();
 }
 const wake=()=>{if(!raf)raf=requestAnimationFrame(tick);};
 function tick(now){raf=0;const want=live&&!stage.dataset.win&&!stage.dataset.cine?1:0,was=glow;const dt=Math.min(120,now-(ticked||now-16));ticked=now;glow=calm()?want:glow+(want-glow)*(1-Math.exp(-dt/75));if(Math.abs(glow-want)<.01)glow=want;draw(now);if(glow!==was||now<moving+60)wake();else ticked=0;}
 const loop=(path,ctr,r,y=0)=>{for(let i=0;i<=72;i++){const t=i/72*TAU,q={x:ctr.x+Math.cos(t)*r,z:ctr.z+Math.sin(t)*r,y};
   // Points behind the camera would fold back into the picture.
   if(home.cam.depth(q)<2.2)q.z-=2.2-home.cam.depth(q);const f=home.cam.flat(q);i?path.lineTo(f.x,f.y):path.moveTo(f.x,f.y);}path.closePath();return path;};
 const drawn=r=>home.R*(r?RADIUS[r]:WALL);
 function draw(){
  if(!home)return;const dpr=Math.min(devicePixelRatio||1,2),{w,h}=home,W=Math.round(w*dpr),H=Math.round(h*dpr);if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
  canvas.style.opacity=glow.toFixed(2);if(!glow)return;
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.lineJoin='round';
  const ctr=home.E,px=clamp(h*.012,4,7),options=info?.options||[];
  c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
  // Your ground: the band from the next circle in to the one you stand on. At CLOSE you stand at the wall, so there is none.
  if(shown){const band=loop(loop(new Path2D(),ctr,drawn(shown)),ctr,drawn(shown-1));c.globalAlpha=.2;c.fillStyle=COLORS[shown];c.fill(band,'evenodd');}
  // Closed ground: dark, striped, with a low wall round it.
  const shut=loop(new Path2D(),ctr,drawn(0)),top=home.R*.075;c.save();c.clip(shut);c.globalAlpha=.42;c.fillStyle='#0a0f16';c.fillRect(0,0,w,h);
  c.globalAlpha=.3;c.strokeStyle=COLORS[0];c.lineWidth=px*.7;c.beginPath();for(let x=-h;x<w;x+=px*4){c.moveTo(x,h);c.lineTo(x+h,0);}c.stroke();c.restore();
  c.globalAlpha=shown===0?.5:.32;c.fillStyle=COLORS[0];c.fill(loop(loop(new Path2D(),ctr,drawn(0)),ctr,drawn(0),top),'evenodd');
  c.globalAlpha=.95;c.strokeStyle=COLORS[0];c.lineWidth=px*.45;c.stroke(loop(new Path2D(),ctr,drawn(0),top));
  for(let r=2;r>=0;r--){
   const on=r===shown,ok=on||options[r]?.ok;c.beginPath();loop(c,ctr,drawn(r));
   c.globalAlpha=ok?.55:.25;c.strokeStyle='#0a0f16';c.lineWidth=px*(on?1.9:1);c.stroke();
   if(on){c.globalAlpha=.28;c.strokeStyle=COLORS[r];c.lineWidth=px*3.6;c.stroke();}
   c.globalAlpha=ok?1:.4;c.strokeStyle=COLORS[r];c.lineWidth=px*(on?1.15:.5);if(!ok)c.setLineDash([px*1.6,px*1.6]);c.stroke();c.setLineDash([]);
   if(on){c.globalAlpha=.85;c.strokeStyle='#fff';c.lineWidth=px*.3;c.stroke();}
  }
  // A footprint on each circle you could step to, and one where you came from.
  for(let r=0;r<3;r++){if(r===shown||!options[r]?.ok)continue;const s=spot(r),f=home.cam.flat(s),u=home.p.H*.052;c.globalAlpha=1;c.beginPath();c.ellipse(f.x,f.y,u*1.5,u*.62,0,0,TAU);c.fillStyle=r===range?'#ffffffd0':COLORS[r];c.fill();c.lineWidth=px*.4;c.strokeStyle='#0a0f16';c.stroke();}
  c.restore();c.globalAlpha=1;
 }
 // A tap on the floor picks the circle nearest to it.
 function nearest(x,y){const q=home.cam.floor(x,Math.max(y,home.cam.horizon+6)),d=Math.hypot(q.x-home.E.x,q.z-home.E.z)/home.R;return RADIUS.reduce((b,v,i)=>Math.abs(v-d)<Math.abs(RADIUS[b]-d)?i:b,0);}
 function choose(r){if(live&&info?.options[r]?.ok&&r!==shown)onPick?.(r);}
 bar.addEventListener('click',e=>{const b=e.target.closest('[data-range]');if(b)choose(+b.dataset.range);});
 let down=null;const floorTap=e=>live&&home&&!e.target.closest('button,.evade-control,.hud,#rangeBar,.result,.practice-coach');
 stage.addEventListener('pointerdown',e=>{down=floorTap(e)?{x:e.clientX,y:e.clientY}:null;});
 stage.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>12||!floorTap(e))return;const r=stage.getBoundingClientRect(),y=e.clientY-r.top;if(y>home.cam.horizon+home.h*.12)choose(nearest(e.clientX-r.left,y));});
 // Q steps in, E steps back. Arrows and WASD already belong to aiming and dodging.
 window.addEventListener('keydown',e=>{if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!live||!/^[qe]$/i.test(e.key)||document.querySelector('dialog[open]'))return;const by=/q/i.test(e.key)?-1:1;choose(shown+by);});
 return {COLORS,layout,set,preview,foe,open,nearest,wall,get pick(){return pick;},get range(){return range;},home:()=>home,spot};
})();
