/* JAYO original signature VFX. Presentation only; no combat RNG or scores. */
(() => {
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
  const colors={thunder:{glow:'#7658ff',mid:'#53dfff',core:'#e8ffff'},king:{glow:'#ff743d',mid:'#ffcf52',core:'#fff5cf'},punt:{glow:'#ff4a1c',mid:'#ff9a2e',core:'#fff2c4'},blast:{glow:'#ff4d1a',mid:'#ff9a3d',core:'#fff6e4'},slice:{glow:'#2fae3c',mid:'#c9ff2e',core:'#fbffe2'},lasso:{glow:'#e0501c',mid:'#ff9a3c',core:'#fff1d6'},splash:{glow:'#0b63d8',mid:'#38b6ff',core:'#effbff'},spiral:{glow:'#2450d8',mid:'#8fc4ff',core:'#ffffff'},hurdle:{glow:'#0a8f4c',mid:'#5dffa0',core:'#f1fff7'}};
  let current=null;
  const noise=n=>{const v=Math.sin(n*12.9898+78.233)*43758.5453;return v-Math.floor(v);};
  function begin(stage,kind,side){
    current?.cancel();if(!colors[kind]||!stage)return null;
    const canvas=document.createElement('canvas');canvas.className='signature-energy-canvas';canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    const fx=stage.querySelector('#fx');if(!fx)return null;fx.appendChild(canvas);
    const c=colors[kind],blade=kind==='slice',lasso=kind==='lasso',wet=kind==='splash',spiral=kind==='spiral',gold=kind!=='thunder'&&kind!=='blast'&&!blade,punt=kind==='punt';stage.dataset.signature=kind;
    let phase='intro',start=performance.now(),duration=1000,point=null,body=null,positions=[],tails=[],strength=1,guarded=false,width=0,height=0,last=0,live=true;
    const tau=Math.PI*2;
    function stroke(points,color,line,alpha=1){if(points.length<2)return;ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=color;ctx.lineWidth=line;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.stroke();ctx.globalAlpha=1;}
    // The slice cuts the air: a curved blade, thick in the middle and sharp at both ends.
    function cut(a,b,bend,wide,alpha=1){
      const dx=b.x-a.x,dy=b.y-a.y,m={x:(a.x+b.x)/2-dy*bend,y:(a.y+b.y)/2+dx*bend},L=Math.hypot(dx,dy)||1,nx=-dy/L*wide,ny=dx/L*wide;
      for(const [color,k,o] of [[c.glow,1.9,.35],[c.mid,1,.8],[c.core,.38,.95]]){ctx.globalAlpha=clamp(alpha*o);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(m.x+nx*k,m.y+ny*k,b.x,b.y);ctx.quadraticCurveTo(m.x-nx*k,m.y-ny*k,a.x,a.y);ctx.fill();}
      ctx.globalAlpha=1;
    }
    function bolt(a,b,seed,scale=1,alpha=1){
      if(blade){cut(a,b,seed%2?.32:-.32,5.5*scale,alpha*.8);return;}
      const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,pts=[a];
      for(let i=1;i<7;i++){const q=i/7,j=(noise(seed+i)*2-1)*Math.min(24,L*.17)*Math.sin(Math.PI*q)*scale;pts.push({x:a.x+dx*q+nx*j,y:a.y+dy*q+ny*j});}pts.push(b);
      stroke(pts,c.glow,7*scale,.26*alpha);stroke(pts,c.mid,3.3*scale,.82*alpha);stroke(pts,c.core,1.1*scale,alpha);
      if(L>36){const p=pts[3],j=pts[5];stroke([p,{x:(p.x+j.x)/2+nx*L*.13,y:(p.y+j.y)/2+ny*L*.13},{x:j.x+nx*L*.22,y:j.y+ny*L*.22}],c.mid,1.2*scale,.6*alpha);}
    }
    function glow(p,r,a){if(r<=0)return;const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,c.core+'e8');g.addColorStop(.12,c.mid+'b0');g.addColorStop(.40,c.glow+'63');g.addColorStop(1,c.glow+'00');ctx.globalAlpha=clamp(a);ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.globalAlpha=1;}
    function ring(p,r,flat,rot,alpha=1,segment=1){if(r<=0)return;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(rot);ctx.beginPath();ctx.ellipse(0,0,r,Math.max(2,r*flat),0,0,tau*segment);ctx.globalAlpha=clamp(alpha*.5);ctx.strokeStyle=c.glow;ctx.lineWidth=7;ctx.stroke();ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=c.core;ctx.lineWidth=1.6;ctx.stroke();ctx.restore();}
    function rays(p,t,amount,alpha){for(let i=0;i<amount;i++){const a=tau*(i/amount+noise(i+5)*.13),r=28+noise(i+90)*100,inner=r*(.6+t*.6),outer=inner+14+noise(i+33)*36;stroke([{x:p.x+Math.cos(a)*inner,y:p.y+Math.sin(a)*inner},{x:p.x+Math.cos(a)*outer,y:p.y+Math.sin(a)*outer}],i%3?c.mid:c.core,i%3?1.2:2.3,alpha*(.35+noise(i)*.65));}}
    function intro(now,p){const q=clamp(p);const center={x:width*(side==='p'?.31:.69),y:height*.47},r=Math.min(width,height)*.35;ring(center,r*(.7+.3*q),.92,q*.6,.55,.88);rays(center,q,22,.28);for(let i=0;i<5;i++){const a=(i+.35)*tau/5+now*.00025;let end={x:center.x+Math.cos(a)*r*1.3,y:center.y+Math.sin(a)*r*1.3};if(gold){ring(center,r*(.63+i*.11),.54,now*.0005+i*.3,.18,.58);}else bolt({x:center.x+Math.cos(a)*r*.66,y:center.y+Math.sin(a)*r*.66},end,i+Math.floor(now/120)*23,.57,.68);}}
    function charge(now,q){
      const p=point?.(),b=body?.();if(!p||!b)return;const r=Math.min(width,height)*(.11+.12*q),a=.48+.47*q;
      glow(p,r*1.2,.88);ring(p,r,.36,now*.0015,a,.88);ring(p,r*.7,.63,-now*.0017,a,.68);
      const center={x:(p.x+b.x)/2,y:(p.y+b.y)/2};
      if(gold){for(let i=0;i<6;i++){const angle=now*.004+i*tau/6;let z={x:center.x+Math.cos(angle)*r*.9,y:center.y+Math.sin(angle)*r*.43};glow(z,10+q*7,.85);stroke([{x:z.x-Math.cos(angle)*20,y:z.y-Math.sin(angle)*9},z],c.mid,2,.8);}ring(center,r*1.25,.52,-.5,.62,.82);}
      else {for(let i=0;i<6;i++){const ang=i*tau/6+now*.0008,end={x:center.x+Math.cos(ang)*r*1.3,y:center.y+Math.sin(ang)*r*1.5};bolt(p,end,Math.floor(now/110)*31+i*7,.72+q*.26,a);}bolt(b,p,Math.floor(now/120)*77,1,a);}
      rays(center,q,17,a*.7);
    }
    // The giant punt burns: a fire halo the size of the ball, and flame tongues streaming off the side it came from.
    function fireball(p,trail,now,long=1){
      const r=p.r||14,q=trail[Math.max(0,trail.length-4)]||p,vx=p.x-q.x,vy=p.y-q.y,speed=Math.hypot(vx,vy),mix=clamp(speed/18);
      const back=Math.atan2(-vy*mix-(1-mix),-vx*mix),halo=ctx.createRadialGradient(p.x,p.y,r*.7,p.x,p.y,r*1.5);
      halo.addColorStop(0,c.core+'ff');halo.addColorStop(.38,c.mid+'d8');halo.addColorStop(.68,c.glow+'70');halo.addColorStop(1,c.glow+'00');
      ctx.fillStyle=halo;ctx.beginPath();ctx.arc(p.x,p.y,r*1.5,0,tau);ctx.fill();
      for(const [n,color,size,alpha] of [[9,c.glow,1.5,.55],[8,c.mid,1.05,.7],[6,c.core,.6,.75]]){
        ctx.fillStyle=color;ctx.globalAlpha=alpha;
        for(let k=0;k<n;k++){
          const off=((k+.5)/n-.5)*2.5,a=back+off,flick=.72+.28*Math.sin(now*.013+k*2.4+size*5),len=r*size*flick*(1-.52*Math.abs(off)/1.25)*(1+(long-1)*Math.max(0,1-Math.abs(off))),w=.2+.05*size;
          const tip={x:p.x+Math.cos(a)*r*.92+Math.cos(back+off*.35)*len,y:p.y+Math.sin(a)*r*.92+Math.sin(back+off*.35)*len};
          const l={x:p.x+Math.cos(a-w)*r*.95,y:p.y+Math.sin(a-w)*r*.95},m={x:p.x+Math.cos(a+w)*r*.95,y:p.y+Math.sin(a+w)*r*.95},bend=Math.sin(now*.009+k)*r*.1;
          ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.quadraticCurveTo((l.x+tip.x)/2+bend,(l.y+tip.y)/2,tip.x,tip.y);ctx.quadraticCurveTo((m.x+tip.x)/2+bend,(m.y+tip.y)/2,m.x,m.y);ctx.fill();
        }
      }
      ctx.globalAlpha=1;
    }
    // Water round a ball: a clear shell, a crest at the front, a tapering tail and round drops that fall away.
    function splash(p,trail,now,seed){
      const r=p.r||10,q=trail[Math.max(0,trail.length-4)]||p,back=Math.atan2(q.y-p.y,q.x-p.x);
      for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],c.glow,r*1.9*age,.34*age);stroke([trail[j-1],trail[j]],c.mid,r*1.1*age,.55*age);stroke([trail[j-1],trail[j]],c.core,r*.34*age,.75*age);}
      const shell=ctx.createRadialGradient(p.x,p.y,r*.8,p.x,p.y,r*1.6);shell.addColorStop(0,c.mid+'e0');shell.addColorStop(.5,c.glow+'90');shell.addColorStop(1,c.glow+'00');ctx.fillStyle=shell;ctx.beginPath();ctx.arc(p.x,p.y,r*1.6,0,tau);ctx.fill();
      ctx.globalAlpha=.95;ctx.strokeStyle=c.core;ctx.lineWidth=Math.max(1.4,r*.17);ctx.lineCap='round';ctx.beginPath();ctx.arc(p.x,p.y,r*1.22,back+Math.PI-1.05,back+Math.PI+1.05);ctx.stroke();
      for(let k=0;k<7;k++){const life=(now*.0021+noise(seed*9+k))%1,a=back+(noise(seed*7+k*3)-.5)*1.9,d=r*(1.1+life*2.6);ctx.globalAlpha=(1-life)*.95;ctx.fillStyle=k%2?c.core:c.mid;ctx.beginPath();ctx.arc(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d+life*life*r*1.2,r*(.26-.14*life),0,tau);ctx.fill();}
      ctx.globalAlpha=1;
    }
    function flight(now){
      for(let i=0;i<positions.length;i++){const p=positions[i],trail=tails[i]||[];if(!p)continue;
        // The giant punt burns: a fire halo that follows the ball's size, with flames streaming off it.
        if(punt){fireball(p,trail,now);continue;}
        // Slice, Nice: two crescents spin backwards round the ball, and it leaves one clean ribbon behind it.
        if(blade){
          for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],c.glow,(p.r||12)*1.3*age,.28*age);stroke([trail[j-1],trail[j]],c.mid,(p.r||12)*.5*age,.7*age);stroke([trail[j-1],trail[j]],c.core,1.6*age,.9*age);}
          const R=(p.r||12)*1.9;glow(p,R*1.25,.5);
          for(let k=0;k<2;k++){const a=-now*.012+k*Math.PI;cut({x:p.x+Math.cos(a)*R,y:p.y+Math.sin(a)*R*.8},{x:p.x+Math.cos(a+2.1)*R,y:p.y+Math.sin(a+2.1)*R*.8},-.36,R*.20,.95);}
          continue;
        }
        // Lasso Whip: loops of rope spin forward along the ball's path, tightest at the ball.
        if(lasso){
          const r=p.r||12,rope=[];for(let j=0;j<trail.length;j++){const age=(j+1)/trail.length,a=now*.022-(trail.length-j)*1.15;rope.push({x:trail[j].x+Math.cos(a)*r*(2.5-1.1*age),y:trail[j].y+Math.sin(a)*r*(2.5-1.1*age)});}
          for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],c.glow,r*1.2*age,.30*age);stroke([rope[j-1],rope[j]],c.mid,4.5*age,.75*age);stroke([rope[j-1],rope[j]],c.core,1.6*age,.95*age);}
          glow(p,r*2.4,.6);ring(p,r*1.75,.42,now*.012,.95,.8);ring(p,r*1.75,.42,now*.012+tau/4,.7,.8);continue;
        }
        // Splash Barrage: every ball still coming is wrapped in water, with drops thrown off behind it. A dodged one dries out and turns green.
        if(wet){
          if(p.dodged){for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],'#7dff3c',5*age,.5*age);}continue;}
          splash(p,trail,now,i);continue;
        }
        // Perfect Spiral: two thin grooves wind tightly round one dead straight line.
        if(spiral){
          const r=p.r||12,q=trail[Math.max(0,trail.length-4)]||p,L=Math.hypot(p.x-q.x,p.y-q.y)||1,nx=-(p.y-q.y)/L,ny=(p.x-q.x)/L;
          for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],c.glow,r*1.5*age,.32*age);stroke([trail[j-1],trail[j]],c.mid,r*.5*age,.6*age);}
          for(const phase of [0,Math.PI]){const wind=[],from=trail[0]||p,n=48;for(let k=0;k<=n;k++){const u=k/n,s=Math.sin(u*tau*3.5-now*.03+phase)*r*(.35+1.0*u);wind.push({x:from.x+(p.x-from.x)*u+nx*s,y:from.y+(p.y-from.y)*u+ny*s});}stroke(wind,c.mid,3.4,.7);stroke(wind,c.core,1.3,.95);}
          glow(p,r*2.2,.6);ring(p,r*1.5,.34,Math.atan2(ny,nx),.9,.9);continue;
        }
        // King's Six: every ball still coming is its own small fireball. A dodged one goes out and leaves a green streak, like its piece of the feet ring.
        if(gold){
          if(p.dodged){for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],'#7dff3c',5*age,.5*age);}continue;}
          for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],c.glow,(p.r||9)*1.5*age,.30*age);stroke([trail[j-1],trail[j]],c.mid,(p.r||9)*.7*age,.55*age);}
          fireball({x:p.x,y:p.y,r:(p.r||9)*1.12},trail,now+i*137,2.3);continue;
        }
        for(let j=1;j<trail.length;j++){const age=j/trail.length;stroke([trail[j-1],trail[j]],c.glow,16*age,.18*age);stroke([trail[j-1],trail[j]],c.mid,6*age,.66*age);stroke([trail[j-1],trail[j]],c.core,1.5*age,.8*age);}
        const big=Math.max(1,(p.r||0)/20);glow(p,36*big,.65);
        {for(let k=0;k<3;k++){const a=now*.006+k*tau/3;bolt(p,{x:p.x+Math.cos(a)*34*big,y:p.y+Math.sin(a)*28*big},i*13+k+Math.floor(now/90)*19,.53,.9);}}
      }
    }
    function impact(now,q){
      if(!point)return;const p=point,fall=1-q,r=Math.min(width,height)*(.12+q*.48)*strength;
      glow(p,r*(.9+q*.3),fall*(guarded?.40:.83));ring(p,r,.77,q*.8,fall,.98);ring(p,r*.65,.44,-.25,fall*.7,.85);
      for(let i=0;i<(gold?9:8);i++){const angle=tau*i/(gold?9:8)+noise(i+15)*.23,end={x:p.x+Math.cos(angle)*r*1.1,y:p.y+Math.sin(angle)*r*.85},inset={x:p.x+Math.cos(angle)*r*.12,y:p.y+Math.sin(angle)*r*.12};if(gold){stroke([inset,end],c.mid,3.1*fall+.7,fall*.9);stroke([inset,end],c.core,1,fall);}else bolt(inset,end,Math.floor(now/130)*31+i,.7,fall);}
      rays(p,q,24,fall*.9);
    }
    function frame(now){
      if(!live||!canvas.isConnected)return;
      if(now-last>=30){last=now;const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(1.5,window.devicePixelRatio||1);if(w&&h){if(w!==width||h!==height){width=w;height=h;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);const q=clamp((now-start)/duration);
        if(phase==='intro')intro(now,q);else if(phase==='charge')charge(now,q);else if(phase==='flight')flight(now);else if(phase==='impact'||phase==='fade'){impact(now,q);if(q>=1){session.cancel();return;}}
      }}requestAnimationFrame(frame);
    }
    const session={
      charge(getPoint,getBody,ms){phase='charge';start=performance.now();duration=ms;point=getPoint;body=getBody;},
      flight(points){if(phase!=='flight'){phase='flight';tails=[];}positions=points.map(z=>z?{x:z.x,y:z.y,r:z.r,dodged:z.dodged}:null);positions.forEach((z,i)=>{if(!z){tails[i]=[];return;}let list=tails[i]||(tails[i]=[]);list.push(z);if(list.length>9)list.shift();});},
      impact(pt,blocked=false,scale=1){phase='impact';start=performance.now();duration=700;point={...pt};guarded=blocked;strength=clamp(scale,.25,1);positions=[];tails=[];},
      fade(pt){phase='fade';start=performance.now();duration=300;point={...pt};strength=.33;guarded=true;},
      cancel(){live=false;canvas.remove();if(current===session){delete stage.dataset.signature;current=null;}}
    };
    current=session;requestAnimationFrame(frame);return session;
  }
  window.JAYOSignature={begin,cancel:()=>current?.cancel()};
})();
