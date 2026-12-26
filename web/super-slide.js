/* Super Slide: Van Dijk's signature ultimate. Looks only: hit area, timing, damage and dice are the engine's.
   coil (freeze and glint) > slide (speed lines) > slash (huge crescent off his leg) > flight (the slash carries the ball) > hit or fade. */
(() => {
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,NAME='Super Slide',COIL=760;
 // Rim first, white last. The dark rim keeps the slash readable on pale stone as well as at night.
 const LAYERS=[['#3a0410',1.32,.62],['#ff1f3d',1.12,.95],['#ff8a3a',.74,.95],['#fff7e6',.42,1]];
 const rnd=n=>{const v=Math.sin(n*12.9898+78.233)*43758.5453;return v-Math.floor(v);};
 const ease=t=>1-Math.pow(1-clamp(t),3);
 let current=null;
 function begin(stage,side){
  current?.cancel();const fx=stage?.querySelector('#fx');if(!fx)return null;
  const canvas=document.createElement('canvas');canvas.className='super-slide-canvas';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');if(!ctx)return null;fx.appendChild(canvas);stage.dataset.signature='slash';
  const seed=Math.random()*99;
  let phase='coil',start=performance.now(),duration=COIL,foot=null,body=null,from=null,release=null,releasedAt=0,ball=null,dir={x:side==='e'?-1:1,y:.3},trail=[],hit=null,strength=1,guarded=false,through=false,W=0,H=0,live=true;
  // A crescent bulging along +x: outer arc out, flatter inner arc back.
  function crescent(p,r,width,angle,alpha,span=1.15,squash=1,sweep=1){
   if(r<2||alpha<=0)return;
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(squash,1);
   const a0=-span,a1=-span+2*span*clamp(sweep),n=26;
   for(const [color,k,o] of LAYERS){
    ctx.globalAlpha=clamp(alpha*o);ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,q=r+(k-.42)*width*.32*Math.sin(Math.PI*i/n);ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q);}
    for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n,q=r-width*k*Math.pow(Math.sin(Math.PI*i/n),.8);ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q);}
    ctx.closePath();ctx.fill();
   }ctx.restore();
  }
  // A thin blade: pointed at both ends.
  function blade(a,b,w,color,alpha){
   const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);if(l<1||alpha<=0)return;const nx=-dy/l*w/2,ny=dx/l*w/2,m={x:a.x+dx*.6,y:a.y+dy*.6};
   ctx.globalAlpha=clamp(alpha);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(m.x+nx,m.y+ny);ctx.lineTo(b.x,b.y);ctx.lineTo(m.x-nx,m.y-ny);ctx.closePath();ctx.fill();
  }
  function star(p,r,alpha){
   for(const [color,k] of [['#ff2947',1.25],['#fff7e6',.8]]){
    ctx.globalAlpha=clamp(alpha);ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<8;i++){const a=i*TAU/8+.12,q=(i%2?.09:i%4?.55:1)*r*k;ctx.lineTo(p.x+Math.cos(a)*q,p.y+Math.sin(a)*q);}ctx.closePath();ctx.fill();
   }
  }
  const size=()=>Math.min(W*.95,H);
  function speedLines(q,alpha){
   const a=Math.atan2(dir.y,dir.x),L=Math.hypot(W,H);
   for(let i=0;i<20;i++){
    const across=(rnd(i+seed)-.5)*H*1.5,u=((rnd(i*3+seed)+q*1.9)%1)*1.4-.7,len=L*(.12+.2*rnd(i+40)),c={x:W/2+Math.cos(a)*u*L-Math.sin(a)*across,y:H/2+Math.sin(a)*u*L+Math.cos(a)*across};
    const e={x:c.x+Math.cos(a)*len,y:c.y+Math.sin(a)*len};blade(c,e,i%4?2.4:4.6,i%3?'#fff3ea':'#ff3b52',alpha*(.35+.5*rnd(i+9)));
   }
  }
  function groundStreak(alpha){
   const p=foot?.();if(!p||!from)return;
   for(let i=0;i<6;i++){const o=(i-2.5)*size()*.012;blade({x:from.x,y:from.y+o*.4},{x:p.x,y:p.y+o},size()*(.030-.003*i),['#ff1f3d','#ff8a3a','#fff7e6'][i%3],alpha*.8);}
  }
  // The big one: a frozen crescent where the leg came through, gone well before the ball is reached.
  function bigSlash(now){
   if(!release)return;const t=(now-releasedAt)/430;if(t>=1)return;
   const a=Math.atan2(dir.y,dir.x),r=size()*(.30+.10*ease(t)),o=t<.35?1:1-(t-.35)/.65,c={x:release.x-Math.cos(a)*r*.70,y:release.y-Math.sin(a)*r*.70};
   crescent(c,r,size()*.135*(1-.55*t),a,o,1.35,.92,.35+ease(t*2.4)*.65);
   for(let i=0;i<7;i++){const b=a+(i/6-.5)*2.3,q=r*(1.02+.35*ease(t)*rnd(i+seed)),l=r*(.16+.2*rnd(i+5));blade({x:c.x+Math.cos(b)*q,y:c.y+Math.sin(b)*q},{x:c.x+Math.cos(b)*(q+l),y:c.y+Math.sin(b)*(q+l)},5,i%2?'#ff8a3a':'#fff7e6',o*.9);}
  }
  function wave(p,t,alpha){
   const a=Math.atan2(dir.y,dir.x),r=size()*.115,c={x:p.x-Math.cos(a)*r*.72,y:p.y-Math.sin(a)*r*.72};
   for(let i=0;i<trail.length;i++){const z=trail[i],k=(i+1)/(trail.length+1);crescent({x:z.x-Math.cos(a)*r*.72,y:z.y-Math.sin(a)*r*.72},r*(.7+.3*k),size()*.03*k,a,alpha*.20*k);}
   crescent(c,r,size()*.050,a,alpha,1.25);
  }
  function impact(now,q){
   const p=hit,fall=1-q,a=Math.atan2(dir.y,dir.x),L=size()*(guarded?.22:.52)*strength*(.55+.45*ease(q*4));
   if(q<.16&&!guarded){ctx.globalAlpha=.30*(1-q/.16);ctx.fillStyle='#fff4ea';ctx.fillRect(0,0,W,H);}
   // One cut straight through the target, square to the way the slash came in.
   for(const [turn,k] of guarded?[[1.2,1]]:[[1.15,1],[-.95,.62]]){
    const c={x:Math.cos(a+turn)*L*k,y:Math.sin(a+turn)*L*k},s={x:p.x-c.x,y:p.y-c.y},e={x:p.x+c.x,y:p.y+c.y},w=size()*.060*k*fall;
    blade(s,e,w*1.7,'#3a0410',fall*.6);blade(s,e,w*1.25,'#ff1f3d',fall);blade(s,e,w*.55,'#fff7e6',fall);
   }
   for(let i=0;i<12;i++){const b=a+(rnd(i+seed)-.5)*2.6,r=L*(.25+ease(q)*(.5+rnd(i+20))),l=L*.16*fall;blade({x:p.x+Math.cos(b)*r,y:p.y+Math.sin(b)*r},{x:p.x+Math.cos(b)*(r+l),y:p.y+Math.sin(b)*(r+l)},5,i%3?'#ff8a3a':'#fff7e6',fall);}
  }
  function frame(now){
   if(!live)return;if(!canvas.isConnected||(phase==='impact'||phase==='fade')&&now-start>=duration){session.cancel();return;}
   const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(1.5,window.devicePixelRatio||1);
   if(w&&h){
    if(w!==W||h!==H){W=w;H=h;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;ctx.clearRect(0,0,W,H);const q=clamp((now-start)/duration);
    if(phase==='coil'){
     const p=foot?.();
     if(p){const g=clamp((q-.34)/.42),s=Math.sin(Math.PI*g);if(g>0&&g<1){blade({x:p.x-size()*.34*s,y:p.y},{x:p.x+size()*.34*s,y:p.y},3,'#fff7e6',s);star(p,size()*.15*s,s);}
      for(let i=0;i<12;i++){const b=i*TAU/12+seed,u=1-((q*1.6+rnd(i))%1),r=size()*(.06+.24*u);blade({x:p.x+Math.cos(b)*(r+size()*.06),y:p.y+Math.sin(b)*(r+size()*.06)},{x:p.x+Math.cos(b)*r,y:p.y+Math.sin(b)*r},3,i%2?'#ff3b52':'#fff3ea',(1-u)*.8*q);}}
    }else if(phase==='slide'){speedLines(q*1.6,.75*Math.min(1,q*5));groundStreak(Math.min(1,q*3));}
    else if(phase==='flight'){const t=clamp((now-releasedAt)/320);if(t<1)groundStreak(.8*(1-t));if(ball)wave(ball,0,ball.t>.62?1-.55*clamp((ball.t-.62)/.2):1);bigSlash(now);}
    else if(phase==='impact'){impact(now,q);bigSlash(now);}
    else if(phase==='fade'){
     // Dodged: the slash stays with the ball as it flies past.
     const n=through?fx.querySelector('.projectile'):null,p=n?{x:parseFloat(n.style.left),y:parseFloat(n.style.top)}:null;
     if(p&&Number.isFinite(p.x+p.y)){const x=p.x-hit.x,y=p.y-hit.y,l=Math.hypot(x,y);if(l>3)dir={x:x/l,y:y/l};hit=p;}
     trail.length=0;wave(hit,1,.8*(1-q));
    }
   }
   ctx.globalAlpha=1;requestAnimationFrame(frame);
  }
  const session={
   coil(getFoot,ms){phase='coil';start=performance.now();duration=ms;foot=getFoot;},
   charge(getFoot,getBody,ms){phase='slide';start=performance.now();duration=ms;foot=getFoot;body=getBody;from=foot?.()||null;},
   strike(point,target){const x=target.x-point.x,y=target.y-point.y,l=Math.hypot(x,y)||1;dir={x:x/l,y:y/l};release={...point};releasedAt=performance.now();phase='flight';},
   flight(points,t=0){const p=points.find(Boolean);if(!p)return;if(!release)session.strike(p,{x:p.x+dir.x,y:p.y+dir.y});if(ball&&Math.hypot(p.x-ball.x,p.y-ball.y)>.5){trail.push(ball);if(trail.length>4)trail.shift();}ball={x:p.x,y:p.y,t};},
   impact(pt,blocked=false,scale=1){phase='impact';start=performance.now();duration=blocked?380:620;hit={...pt};guarded=blocked;strength=clamp(scale,.25,1);
    if(!blocked){stage.classList.remove('super-slide-shake');void stage.offsetWidth;stage.classList.add('super-slide-shake');setTimeout(()=>stage.classList.remove('super-slide-shake'),340);}},
   fade(pt,past=false){if(phase==='fade')return;phase='fade';through=past;start=performance.now();duration=past?300:170;hit={...pt};},
   cancel(){live=false;canvas.remove();if(current===session){delete stage.dataset.signature;current=null;}}
  };
  current=session;requestAnimationFrame(frame);return session;
 }
 // The slide itself: he springs back to make room, shoots in along the floor, skids on past the kick, then jogs back
 // before the ball can return. His leg is long, so on a narrow screen he kicks from further off: the slash always starts
 // about halfway to his opponent and has a distance to cover. A smaller scale is further from the camera.
 function move(host,own,target,stage,coilMs,windupMs){
  const W=stage.clientWidth,H=stage.clientHeight,sign=own.x<target.x?-1:1,gap=Math.abs(own.x-target.x),reach=host.clientHeight*.74,inner=x=>sign>0?x:W-x;
  const start=inner(target.x)+gap*.45,scale=clamp((W*.87-start)/reach,.62,.98),kick={x:sign*(start+reach*scale-inner(own.x)),y:0,s:scale};
  const coil={x:sign*(Math.min(W*.89,start+reach*scale+W*.17)-inner(own.x)),y:-H*.085,s:scale*.76},skid={x:kick.x-sign*gap*.10,y:H*.012,s:scale*1.03},total=coilMs+windupMs+900;
  const to=p=>'translate('+p.x+'px,'+p.y+'px) scale('+p.s+')';
  host.classList.remove('keeper-settle');
  return host.animate([{transform:'none',offset:0,easing:'cubic-bezier(.2,.7,.3,1)'},{transform:to(coil),offset:coilMs*.36/total,easing:'linear'},{transform:to(coil),offset:coilMs/total,easing:'cubic-bezier(.5,0,.7,.7)'},
   {transform:to(kick),offset:(coilMs+windupMs)/total,easing:'ease-out'},{transform:to(skid),offset:(coilMs+windupMs+280)/total,easing:'ease-in-out'},{transform:'none',offset:1}],{duration:total});
 }
 window.JAYOSuperSlide={NAME,COIL,begin,move,is:m=>m?.name===NAME,current:()=>current,cancel:()=>current?.cancel(),
  // Clip time against wall time: hold the coil, then whip through the slash (.625 s) exactly on release.
  coilTiming:[[0,0],[.26,.20],[COIL/1000+1,.215]],
  timing:ms=>[[0,.20],[ms*.00045,.36],[ms/1000,15/24],[ms/1000+.10,.74],[ms/1000+.36,.92],[ms/1000+.80,35/24]]};
})();
