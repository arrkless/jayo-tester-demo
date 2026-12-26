'use strict';
// V116: draws a six-ball burst, and the volley that sends part of it back.
// Presentation only. TurnEngine.burstHits decides how many balls are still coming.
window.JAYOBurst=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
 function text(contact){
  const b=contact?.burst;if(!b)return null;
  if(contact.returned)return {banner:'VOLLEYED '+b.returned+' OF 6',label:'VOLLEY ×'+b.returned};
  if(contact.caught)return null;
  if(contact.deflected){const away=Math.max(1,b.incoming-contact.hitBalls);return contact.hitBalls?{banner:(contact.hitBalls<b.incoming?'DEFLECTED '+away+' · ':'')+contact.hitBalls+' HIT',label:contact.hitBalls+'/6 HIT'}:{banner:'DEFLECTED '+away,label:'DEFLECTED'};}
  if(!b.incoming)return {banner:contact.moved?'DODGED ALL 6':'ALL 6 MISSED',label:contact.moved?'DODGED':'MISS'};
  return {banner:b.dodged?b.dodged+' DODGED · '+contact.hitBalls+' HIT':'ALL 6 HIT',label:contact.hitBalls+'/6 HIT'};
 }
 // Shown beside the stick once the shot has locked on, so it must stay short.
 function prompt(incoming){
  if(!incoming)return 'REACH FOR 1 BALL';
  return (6-incoming)+' DODGED · '+incoming+' LEFT';
 }
 function begin({layer,first,from,count,path,flightMs,sender,stage,charge=0,trail=null}){
  const balls=[first];
  first.style.width=first.style.height=Math.min(24,Math.max(15,stage.clientWidth*.042))+'px';
  for(let i=1;i<count;i++){const n=first.cloneNode(false);layer.append(n);balls.push(n);}
  // Six small balls, always a gap between them. size is a ball's width.
  const size=Math.min(24,Math.max(15,stage.clientWidth*.042)),gap=size*1.42,away=balls.map(()=>0),last=balls.map(()=>({...from}));
  let previous=null,lastTrail=0,ended=false,state=null;
  // Where ball i is heading: dodged balls pass on the far side of the aim point from the athlete.
  function place(i,s){
   const {aim,body,t}=s,dx=aim.x-body.x,dy=aim.y-body.y,d=Math.hypot(dx,dy),fx=aim.x-from.x,fy=aim.y-from.y,fl=Math.hypot(fx,fy)||1;
   const flight={x:fx/fl,y:fy/fl};
   // Dead in line, there is no far side yet, so use the side of the flight path.
   const out=d>6?{x:dx/d,y:dy/d}:{x:-flight.y,y:flight.x},side={x:-out.y,y:out.x};
   const row=i%3-1,rank=i<3?-.5:.5,a=ease(away[i]);
   // Coming in, the ranks face along the flight, the same way they fan out below. Facing the athlete instead, the two could cancel and bunch the balls up.
   const near={x:aim.x-out.x*Math.min(d*.45,26)-flight.y*row*gap+flight.x*rank*gap,y:aim.y-out.y*Math.min(d*.45,26)+flight.x*row*gap+flight.y*rank*gap};
   const far={x:aim.x+out.x*(size*1.3+(i%3)*gap)+side.x*rank*size*1.8,y:aim.y+out.y*(size*1.3+(i%3)*gap)+side.y*rank*size*1.8};
   const target={x:near.x+(far.x-near.x)*a,y:near.y+(far.y-near.y)*a};
   const p=window.JAYOTrajectory.point(from,target,t,path,stage.clientHeight);
   // One bat contact, then the six spread quickly into two staggered ranks.
   const fan=count>1?Math.min(1,t/.16)*clamp((1-t)/.45,0,1):0;
   p.x+=(flight.x*rank*1.5-flight.y*row)*size*fan;p.y+=(flight.y*rank*1.5+flight.x*row)*size*fan;
   if(t>1&&a>0){
    // Past the athlete: keep going, but never back across the body.
    let vx=flight.x*fl,vy=flight.y*fl;const inward=-(vx*out.x+vy*out.y);if(inward>0){vx+=out.x*inward*1.15;vy+=out.y*inward*1.15;}
    const v=Math.hypot(vx,vy)||1,boost=Math.max(1,stage.clientWidth*.55/v);
    p.x+=vx*boost*(t-1)*a;p.y+=vy*boost*(t-1)*a;
   }
   return p;
  }
  function paint(s,only=null){
   const step=previous===null?0:Math.min(60,s.now-previous);previous=s.now;const points=[];
   const trailNow=trail&&s.t<1.4&&s.t-lastTrail>.075;if(trailNow)lastTrail=s.t;
   balls.forEach((n,i)=>{
    if(!n||only&&!only(i))return;
    const goal=i>=s.incoming?1:0;away[i]+=clamp(goal-away[i],-step/150,step/150);
    const p=place(i,s);n.style.left=p.x+'px';n.style.top=p.y+'px';
    n.dataset.burst=!s.locked?'':goal?'dodged':'incoming';
    n.style.setProperty('--spin',s.t*1080+i*53+'deg');n.style.opacity=String(goal?clamp(1-(s.t-1.12)/.3,0,1):1);
    window.JAYOBall?.draw(n,path,s.t,sender,charge);
    if(trailNow)trail(p,last[i],goal);last[i]=p;points[i]={x:p.x,y:p.y,r:size*.55,dodged:!!goal&&!!s.locked};
   });
   return points;
  }
  function drop(i){const n=balls[i];if(n){window.JAYOBall?.detach(n);n.remove();balls[i]=null;}}
  function clear(){balls.forEach((_,i)=>drop(i));}
  return {
   // state: {aim, body, t, now, incoming, locked}
   frame(s){state=s;return paint(s);},
   cancel(){ended=true;clear();},
   // The balls that reached the athlete stop here; the dodged ones carry on past and fade.
   end(incoming,still=false){
    if(ended)return;ended=true;
    if(!state||still){clear();return;}
    for(let i=0;i<Math.min(incoming,balls.length);i++)drop(i);
    if(!balls.some(Boolean))return;
    const base=state,start=performance.now();
    (function past(now){
     const t=base.t+Math.max(0,now-start)/flightMs;
     if(t>=1.42||!stage.isConnected){clear();return;}
     paint({...base,t,now:base.now+Math.max(0,now-start),incoming:0});requestAnimationFrame(past);
    })(start);
   },
   points:()=>last
  };
 }
 return {begin,text,prompt};
})();
